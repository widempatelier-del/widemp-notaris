/* Brankas data: enkripsi AES-GCM 256 + penyimpanan IndexedDB.
   Kunci data acak (dataKey) dibungkus 2x: oleh kata sandi kantor dan oleh kode pemulihan.
   Header (salt + kunci terbungkus) ikut disimpan di Drive agar perangkat lain bisa membuka. */
(function () {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u8) => { let s = ''; const a = new Uint8Array(u8); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
  const ITER = 210000;

  async function kdf(secret, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function encWith(key, bytes) { const iv = rnd(12); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes); return { iv: b64(iv), ct: b64(new Uint8Array(ct)) }; }
  async function decWith(key, o) { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.ct))); }

  function recoveryCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = rnd(24);
    return Array.from(r, (x) => A[x % A.length]).join('').replace(/(.{4})(?=.)/g, '$1-');
  }
  const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');

  let dataKey = null; // CryptoKey aktif (hanya di memori)

  /** Buat kantor baru: kembalikan { header, recovery } */
  async function create(password) {
    const raw = rnd(32);
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
    const recovery = recoveryCode();
    const saltPw = rnd(16), saltRc = rnd(16);
    const header = {
      v: 1, kantorId: Date.now().toString(36) + b64(rnd(6)).replace(/[^a-z0-9]/gi, ''),
      saltPw: b64(saltPw), wrapPw: await encWith(await kdf(password, saltPw), raw),
      saltRc: b64(saltRc), wrapRc: await encWith(await kdf(normCode(recovery), saltRc), raw),
    };
    dataKey = key;
    return { header, recovery };
  }
  async function unlockRaw(header, secret, which) {
    const raw = which === 'rc'
      ? await decWith(await kdf(normCode(secret), unb64(header.saltRc)), header.wrapRc)
      : await decWith(await kdf(secret, unb64(header.saltPw)), header.wrapPw);
    return raw;
  }
  /** Buka dengan kata sandi (atau kode pemulihan bila which='rc'); gagal = throw */
  async function unlock(header, secret, which) {
    let raw;
    try { raw = await unlockRaw(header, secret, which); } catch (e) { throw new Error(which === 'rc' ? 'Kode pemulihan salah' : 'Kata sandi kantor salah'); }
    dataKey = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
    return raw;
  }
  /** Ganti kata sandi: butuh kunci mentah (dari unlock) */
  async function rewrap(header, raw, newPassword) {
    const saltPw = rnd(16);
    return Object.assign({}, header, { saltPw: b64(saltPw), wrapPw: await encWith(await kdf(newPassword, saltPw), raw), changedAt: Date.now() });
  }
  async function openRaw(raw) { dataKey = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  /* Ingat di perangkat ini: kunci data dibungkus kunci perangkat yang tidak bisa diekspor (disimpan di IndexedDB) */
  async function deviceWrap(raw) {
    const dk = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const w = await encWith(dk, raw);
    await put('kv', 'devwrap', { dk, w });
  }
  async function deviceUnwrap() {
    const o = await get('kv', 'devwrap'); if (!o) return null;
    try { return await decWith(o.dk, o.w); } catch (e) { return null; }
  }
  const lock = () => { dataKey = null; };
  const isOpen = () => !!dataKey;
  async function encryptJson(obj) { return encWith(dataKey, enc.encode(JSON.stringify(obj))); }
  async function decryptJson(o) { return JSON.parse(dec.decode(await decWith(dataKey, o))); }
  async function encryptBytes(u8) { return encWith(dataKey, u8); }
  async function decryptBytes(o) { return decWith(dataKey, o); }
  async function sha(s) { return b64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))); }

  /* ---------- IndexedDB: kv sederhana ---------- */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('widemp-notaris', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('files'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out ? out.result : undefined); t.onerror = () => rej(t.error); });
  }
  const get = (store, k) => tx(store, 'readonly', (s) => s.get(k));
  const put = (store, k, v) => tx(store, 'readwrite', (s) => s.put(v, k));
  const del = (store, k) => tx(store, 'readwrite', (s) => s.delete(k));
  const keys = (store) => tx(store, 'readonly', (s) => s.getAllKeys());

  window.Vault = { create, unlock, openRaw, deviceWrap, deviceUnwrap, rewrap, lock, isOpen, encryptJson, decryptJson, encryptBytes, decryptBytes, sha, b64, unb64, normCode, get, put, del, keys };
})();
