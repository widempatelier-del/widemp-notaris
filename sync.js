/* Sinkron Google Drive (scope drive.file). Isi file di Drive selalu terenkripsi:
   { app, schema, header, payload: {iv, ct} }  — header berisi salt + kunci terbungkus (tanpa kata sandi). */
(function () {
  'use strict';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const FOLDER_NAME = 'Widemp Notaris';
  const FILE_NAME = 'notaris-data.wnx';
  const SCHEMA = 1;
  const LS = window.localStorage;
  const K = { client: 'wn_client_id', on: 'wn_drive_on', folder: 'wn_folder_id', file: 'wn_file_id', last: 'wn_last_sync', ver: 'wn_remote_ver', att: 'wn_att_dir' };
  const D = 'https://www.googleapis.com/drive/v3/files', U = 'https://www.googleapis.com/upload/drive/v3/files';

  let tokenClient = null, tokenClientFor = '', token = null, tokenExp = 0, gsiPromise = null;
  try { const t = LS.getItem('wn_tok'), e = Number(LS.getItem('wn_tok_exp')) || 0; if (t && Date.now() < e) { token = t; tokenExp = e; } } catch (err) { /* abaikan */ }
  const keepToken = () => { try { if (token) { LS.setItem('wn_tok', token); LS.setItem('wn_tok_exp', String(tokenExp)); } else { LS.removeItem('wn_tok'); LS.removeItem('wn_tok_exp'); } } catch (err) { /* abaikan */ } };
  const clientId = () => (LS.getItem(K.client) || '').trim();
  const isConnected = () => LS.getItem(K.on) === '1' && !!clientId();
  const hasToken = () => !!token && Date.now() < tokenExp;
  const lastSync = () => Number(LS.getItem(K.last)) || 0;

  function loadGsi() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve();
    if (gsiPromise) return gsiPromise;
    gsiPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(); s.onerror = () => { gsiPromise = null; rej(new Error('Tidak bisa memuat login Google (periksa internet)')); };
      document.head.appendChild(s);
    });
    return gsiPromise;
  }
  async function getToken(interactive) {
    if (hasToken()) return token;
    if (!interactive) throw new Error('Perlu login');
    const id = clientId(); if (!id) throw new Error('Client ID Google belum diisi');
    await loadGsi();
    return new Promise((res, rej) => {
      if (!tokenClient || tokenClientFor !== id) { tokenClient = window.google.accounts.oauth2.initTokenClient({ client_id: id, scope: SCOPE, callback: () => {} }); tokenClientFor = id; }
      tokenClient.callback = (r) => {
        if (r.error) return rej(new Error(r.error === 'access_denied' ? 'Izin ditolak' : 'Perlu login: ' + r.error));
        token = r.access_token; tokenExp = Date.now() + ((Number(r.expires_in) || 3600) - 90) * 1000; keepToken(); res(token);
      };
      tokenClient.error_callback = (e) => rej(new Error('Perlu login (' + ((e && e.type) || 'popup') + ')'));
      tokenClient.requestAccessToken({ prompt: '' });
    });
  }
  async function api(url, opts = {}) {
    const res = await fetch(url, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {}) }));
    if (res.status === 401) { token = null; tokenExp = 0; keepToken(); throw new Error('Perlu login'); }
    if (!res.ok) { let msg = ''; try { msg = (await res.json()).error.message; } catch (e) { /* abaikan */ } const err = new Error(msg || 'Drive error ' + res.status); err.status = res.status; throw err; }
    return res;
  }
  const j = async (url, opts) => (await api(url, opts)).json();

  async function ensure(name, mime, parent, cacheKey) {
    const cached = LS.getItem(cacheKey);
    if (cached) {
      try { const m = await j(`${D}/${cached}?fields=id,trashed`); if (!m.trashed) return cached; } catch (e) { if (e.status !== 404) throw e; }
      LS.removeItem(cacheKey);
    }
    const q = `name='${name}' and mimeType='${mime}' and trashed=false` + (parent ? ` and '${parent}' in parents` : '');
    const find = async () => (await j(`${D}?q=${encodeURIComponent(q)}&orderBy=createdTime&fields=files(id,createdTime)&spaces=drive`)).files || [];
    let files = await find();
    if (!files.length) {
      const body = { name, mimeType: mime }; if (parent) body.parents = [parent];
      const mine = await j(`${D}?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      files = await find();
      if (files.length && files[0].id !== mine.id) { try { await api(`${D}/${mine.id}`, { method: 'DELETE' }); } catch (e) { /* abaikan */ } }
      if (!files.length) files = [mine];
    }
    LS.setItem(cacheKey, files[0].id);
    return files[0].id;
  }
  async function dataFileId() {
    const f = LS.getItem(K.file); if (f && LS.getItem(K.folder)) return f;
    const folderId = await ensure(FOLDER_NAME, 'application/vnd.google-apps.folder', null, K.folder);
    return ensure(FILE_NAME, 'application/octet-stream', folderId, K.file);
  }
  async function download(fileId) {
    const txt = await (await api(`${D}/${fileId}?alt=media`)).text();
    if (!txt.trim()) return null;
    const data = JSON.parse(txt);
    if ((data.schema || 1) > SCHEMA) throw new Error('Data di Drive dibuat versi aplikasi yang lebih baru — perbarui aplikasi');
    return data;
  }
  const upload = (fileId, payload) => api(`${U}/${fileId}?uploadType=media&fields=version`, { method: 'PATCH', headers: { 'Content-Type': 'application/octet-stream' }, body: JSON.stringify(payload) });

  async function connect() { await getToken(true); LS.setItem(K.on, '1'); }
  function disconnect() { [K.on, K.folder, K.file, K.last, K.ver, K.att].forEach((k) => LS.removeItem(k)); token = null; tokenExp = 0; keepToken(); }

  /** Ambil header kantor dari Drive (untuk perangkat baru). null = belum ada data kantor di Drive ini. */
  async function fetchHeader() {
    await getToken(true);
    const fileId = await dataFileId();
    const remote = await download(fileId);
    return remote ? remote.header : null;
  }

  /** getLocal(): array record; applyMerged(array); header: header kantor; opts.dirty */
  async function sync(getLocal, applyMerged, header, interactive, opts = {}) {
    await getToken(!!interactive);
    let fileId = await dataFileId();
    for (let attempt = 0; attempt < 4; attempt++) {
      let v1, remote;
      try {
        if (!opts.dirty) {
          v1 = (await j(`${D}/${fileId}?fields=version`)).version;
          if (v1 && v1 === LS.getItem(K.ver)) { LS.setItem(K.last, String(Date.now())); return { toLocal: 0, toRemote: 0, skipped: true }; }
        } else v1 = (await j(`${D}/${fileId}?fields=version`)).version;
        remote = await download(fileId);
      } catch (e) {
        if (e.status === 404 && attempt === 0) { [K.file, K.folder, K.ver].forEach((k) => LS.removeItem(k)); fileId = await dataFileId(); continue; }
        throw e;
      }
      let remoteRecords = [];
      let useHeader = header, newHeaderFromRemote = null, pushHeader = !remote;
      if (remote) {
        if (remote.header && remote.header.kantorId !== header.kantorId) throw new Error('Drive ini berisi data kantor lain — gunakan akun Google kantor yang benar');
        // header terbaru (mis. kata sandi diganti di perangkat lain) dipakai
        const rc = (remote.header && remote.header.changedAt) || 0, lc = header.changedAt || 0;
        if (rc > lc) { useHeader = remote.header; newHeaderFromRemote = remote.header; }
        else if (lc > rc) pushHeader = true;
        remoteRecords = await window.Vault.decryptJson(remote.payload);
      }
      const m = window.Core.mergeRecords(getLocal(), remoteRecords);
      if (m.toLocal || newHeaderFromRemote) await applyMerged(m.records, newHeaderFromRemote);
      const remoteHeader = useHeader;
      if (m.toRemote || pushHeader) {
        const v2 = (await j(`${D}/${fileId}?fields=version`)).version;
        if (v2 !== v1) { opts = Object.assign({}, opts, { dirty: true }); continue; }
        const payload = await window.Vault.encryptJson(m.records);
        const res = await upload(fileId, { app: 'widemp-notaris', schema: SCHEMA, savedAt: Date.now(), header: remoteHeader, payload });
        try { const nv = (await res.json()).version; if (nv) LS.setItem(K.ver, String(nv)); else LS.removeItem(K.ver); } catch (e) { LS.removeItem(K.ver); }
      } else LS.setItem(K.ver, String(v1));
      LS.setItem(K.last, String(Date.now()));
      return { toLocal: m.toLocal, toRemote: m.toRemote };
    }
    throw new Error('Sinkron bentrok, coba lagi');
  }

  /* ---------- Lampiran terenkripsi: Widemp Notaris/Lampiran/<id>.wna ---------- */
  async function attDir() {
    const root = await ensure(FOLDER_NAME, 'application/vnd.google-apps.folder', null, K.folder);
    return ensure('Lampiran', 'application/vnd.google-apps.folder', root, K.att);
  }
  async function putAttachment(id, encObj) {
    await getToken(false);
    const dir = await attDir();
    const meta = await j(`${D}?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: id + '.wna', parents: [dir], mimeType: 'application/octet-stream' }) });
    await api(`${U}/${meta.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/octet-stream' }, body: JSON.stringify(encObj) });
    return meta.id;
  }
  async function getAttachment(id, driveId) {
    await getToken(false);
    let fid = driveId;
    if (!fid) {
      const dir = await attDir();
      const q = `name='${id}.wna' and '${dir}' in parents and trashed=false`;
      const f = ((await j(`${D}?q=${encodeURIComponent(q)}&fields=files(id)&spaces=drive`)).files || [])[0];
      if (!f) throw new Error('Lampiran belum ada di Drive');
      fid = f.id;
    }
    return JSON.parse(await (await api(`${D}/${fid}?alt=media`)).text());
  }

  let lastRefresh = 0;
  function refreshToken() {
    if (hasToken() || !isConnected() || Date.now() - lastRefresh < 60000) return Promise.resolve(token);
    lastRefresh = Date.now(); return getToken(false).catch(() => null);
  }
  const warmup = () => (isConnected() ? loadGsi().catch(() => {}) : Promise.resolve());

  window.DriveSync = { K, clientId, isConnected, hasToken, lastSync, connect, disconnect, sync, fetchHeader, putAttachment, getAttachment, refreshToken, warmup, getToken };
})();
