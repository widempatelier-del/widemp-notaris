/* Widemp Notaris — halaman kerja */
window.AppViews = function (A) {
  'use strict';
  const { C, $, $$, esc, get, all, kantor, userName, save, log, can, toast, openSheet, closeSheet, formData, field, download, setTitle, rerender, Views } = A;
  const today = () => C.isoDate();
  const isN = () => A.S.user.peran === 'notaris';
  const stageIx = (id) => C.STAGES.findIndex((s) => s.id === id);
  const stageLabel = (id) => (C.STAGES.find((s) => s.id === id) || {}).label || id;
  const pname = (id) => { const p = get(id); return p ? p.nama : '(dihapus)'; };
  const userOpts = () => [['', '— pilih —']].concat(all('user').filter((u) => u.aktif !== false).map((u) => [u.id, u.nama]));
  const STATUS_AKTA = { draf: ['Draf', ''], review: ['Menunggu review', 'warn'], final: ['Final', 'ok'], batal: ['Batal', 'bad'] };
  const badgeAkta = (s) => `<span class="b ${STATUS_AKTA[s][1]}">${STATUS_AKTA[s][0]}</span>`;
  const PERAN = ['Penjual', 'Pembeli', 'Pasangan penjual', 'Pemberi kuasa', 'Penerima kuasa', 'Pemberi hibah', 'Penerima hibah', 'Penghadap', 'Pemilik', 'Penyewa', 'Sekutu aktif', 'Sekutu pasif', 'Ahli waris', 'Klien'];
  const lateBerkas = (b) => b.status === 'aktif' && b.tenggat && b.tenggat < today();
  const ppatLate = (b) => Object.entries(b.ppat || {}).filter(([, s]) => s.status === 'proses' && s.target && s.target < today());
  const docProgress = (b) => { const ks = Object.keys(b.dok || {}); return { done: ks.filter((k) => b.dok[k].ada).length, total: ks.length }; };
  function riwayat(b, teks) { b.riwayat = b.riwayat || []; b.riwayat.push({ at: Date.now(), by: A.S.user.id, teks }); }

  /* ---------- template ---------- */
  function templates() {
    const custom = all('template');
    const hidden = new Set(custom.map((t) => t.replaces).filter(Boolean));
    return window.DefaultTemplates.filter((t) => !hidden.has(t.id)).map((t) => Object.assign({ builtin: true }, t)).concat(custom);
  }
  const tplById = (id) => templates().find((t) => t.id === id) || all('template').find((t) => t.replaces === id) || window.DefaultTemplates.find((t) => t.id === id);

  /* ================= DASBOR ================= */
  Views.dash = function () {
    setTitle('Dasbor', can('berkas') ? `<a class="btn pri" href="#/berkas/baru">+ Berkas baru</a>` : '');
    const bs = all('berkas'), aktif = bs.filter((b) => b.status === 'aktif');
    const review = all('akta').filter((a) => a.status === 'review');
    const late = aktif.filter(lateBerkas);
    const pl = aktif.filter((b) => ppatLate(b).length);
    const counts = C.STAGES.map((s) => aktif.filter((b) => b.tahap === s.id).length);
    const colors = ['#c9b79c', '#b7834f', '#8a5a2b', '#d9a441', '#2f5d8a', '#5c7fa3', '#2f7a4f'];
    const tot = counts.reduce((a, b) => a + b, 0) || 1;
    // kepatuhan bulan ini
    const now = new Date(), ym = C.isoDate(now).slice(0, 7);
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1), pym = C.isoDate(prev).slice(0, 7), pLabel = C.BULAN[prev.getMonth()] + ' ' + prev.getFullYear();
    const aktaPrev = all('akta').filter((a) => (a.status === 'final' || a.status === 'batal') && String(a.tanggal).slice(0, 7) === pym);
    const KP = [
      { id: `wasiat-${pym}`, label: `Daftar akta wasiat ${pLabel} ke Daftar Pusat Wasiat`, due: `${ym}-05`, note: 'Minggu pertama bulan ini (nihil pun tetap dilaporkan)' },
      { id: `ppat-${pym}`, label: `Laporan bulanan PPAT ${pLabel}`, due: `${ym}-10`, note: `${aktaPrev.filter((a) => a.kategori === 'ppat').length} akta PPAT bulan lalu` },
      { id: `mpd-${pym}`, label: `Salinan daftar akta ${pLabel} ke MPD`, due: `${ym}-15`, note: `${aktaPrev.filter((a) => a.kategori !== 'ppat').length} akta notaris bulan lalu` },
    ];
    const kpDone = (id) => get('kp-' + id);
    const todo = [];
    if (isN()) review.forEach((a) => todo.push(`<a href="#/akta/${a.id}">Review draf: <b>${esc(a.judul)}</b></a> <span class="b warn">review</span>`));
    late.forEach((b) => todo.push(`<a href="#/berkas/${b.id}">${esc(b.nomor)} · ${esc(b.judul)}</a> <span class="b bad">lewat tenggat ${C.fmtDate(b.tenggat)}</span>`));
    pl.forEach((b) => ppatLate(b).forEach(([sid]) => todo.push(`<a href="#/berkas/${b.id}/ppat">${esc(b.nomor)} · ${esc((C.PPAT_STEPS.find((s) => s.id === sid) || {}).label)}</a> <span class="b bad">instansi terlambat</span>`)));
    aktif.filter((b) => stageIx(b.tahap) >= 2 && docProgress(b).done < docProgress(b).total).slice(0, 8).forEach((b) => todo.push(`<a href="#/berkas/${b.id}/dokumen">${esc(b.nomor)} · dokumen belum lengkap (${docProgress(b).done}/${docProgress(b).total})</a>`));
    const logs = all('log').filter((l) => !/^Masuk|^Keluar/.test(l.aksi)).sort((a, b) => b.at - a.at).slice(0, 8);
    $('#view').innerHTML = `<div class="grid g4">
      <div class="card kpi"><span>Berkas aktif</span><b>${aktif.length}</b></div>
      <div class="card kpi ${review.length ? 'warn' : ''}"><span>Draf menunggu review</span><b>${review.length}</b></div>
      <div class="card kpi ${late.length ? 'bad' : ''}"><span>Berkas lewat tenggat</span><b>${late.length}</b></div>
      <div class="card kpi ${pl.length ? 'bad' : ''}"><span>PPAT terlambat di instansi</span><b>${pl.length}</b></div></div>
      <div class="grid g2" style="margin-top:14px">
      <div class="card"><h3>Berkas aktif per tahap</h3><div class="bar">${counts.map((c, i) => (c ? `<i style="width:${(c / tot) * 100}%;background:${colors[i]}" title="${C.STAGES[i].label}: ${c}"></i>` : '')).join('')}</div>
        <table class="t small" style="margin-top:8px">${C.STAGES.map((s, i) => `<tr><td><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${colors[i]};margin-right:6px"></span>${s.label}</td><td class="right"><b>${counts[i]}</b></td></tr>`).join('')}</table></div>
      <div class="card"><h3>Kewajiban laporan bulan ini</h3><table class="t small">${KP.map((k) => { const d = kpDone(k.id); const over = !d && today() > k.due; return `<tr><td><label class="check"><input type="checkbox" data-kp="${k.id}" ${d ? 'checked' : ''} ${isN() || A.S.user.peran !== 'keuangan' ? '' : 'disabled'}> <span><b>${esc(k.label)}</b><br><span class="muted">${esc(k.note)}</span></span></label></td><td class="right nowrap">${d ? `<span class="b ok">Selesai</span><br><span class="muted">${esc(userName(d.by))}</span>` : `<span class="b ${over ? 'bad' : 'warn'}">${over ? 'Lewat ' : 'Batas '}${C.fmtDate(k.due)}</span>`}</td></tr>`; }).join('')}</table>
        <p class="small muted">Batas waktu mengikuti ketentuan umum; sesuaikan bila MPD/BPN setempat menetapkan lain.</p></div>
      <div class="card"><h3>Perlu tindakan</h3>${todo.length ? `<ul class="small" style="margin:0;padding-left:18px;line-height:2">${todo.slice(0, 14).map((t) => `<li>${t}</li>`).join('')}</ul>` : '<div class="empty">Tidak ada yang mendesak 👍</div>'}</div>
      <div class="card"><h3>Aktivitas terbaru</h3>${logs.length ? `<ul class="tl small">${logs.map((l) => `<li><b>${esc(userName(l.by))}</b> ${esc(l.aksi)} ${l.ref ? `<span class="muted">· ${esc(l.ref)}</span>` : ''}<div class="when">${A.ago(l.at)}</div></li>`).join('')}</ul>` : '<div class="empty">Belum ada aktivitas</div>'}</div></div>`;
    $$('[data-kp]').forEach((cb) => (cb.onchange = () => {
      const id = 'kp-' + cb.dataset.kp, k = KP.find((x) => x.id === cb.dataset.kp);
      if (cb.checked) { save({ id, type: 'kepatuhan', at: Date.now(), by: A.S.user.id }); log('Tandai selesai', k.label); }
      else { const r = get(id); if (r) A.remove(r); }
      rerender();
    }));
  };

  /* ================= BERKAS ================= */
  Views.berkas = function (id, tab) {
    if (id === 'baru') return newBerkas();
    if (id) return berkasDetail(get(id), tab || 'pihak');
    const mode = localStorage.getItem('wn_bview') || (window.innerWidth < 900 ? 'daftar' : 'papan');
    const st = localStorage.getItem('wn_bstat') || 'aktif';
    setTitle('Berkas', `<a class="btn pri" href="#/berkas/baru">+ Berkas baru</a>`);
    const q = (localStorage.getItem('wn_bq') || '').toLowerCase();
    let bs = all('berkas').filter((b) => st === 'semua' || b.status === st);
    if (q) bs = bs.filter((b) => (b.nomor + ' ' + b.judul + ' ' + (b.pihak || []).map((p) => pname(p.pihakId)).join(' ')).toLowerCase().includes(q));
    bs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const card = (b) => `<div class="kc ${lateBerkas(b) ? 'late' : ''}" data-go="${b.id}"><div class="mono">${esc(b.nomor)}</div><b>${esc(b.judul)}</b><div class="small muted">${esc(C.layanan(b.layanan).label)}</div><div class="row small" style="margin-top:4px"><span class="muted">${esc(userName(b.pic))}</span><span class="sp"></span>${b.tenggat ? `<span class="${lateBerkas(b) ? 'b bad' : 'muted'}">${C.fmtDate(b.tenggat)}</span>` : ''}</div></div>`;
    $('#view').innerHTML = `<div class="row noprint" style="margin-bottom:12px"><input class="in search" id="q" placeholder="Cari nomor, judul, nama pihak…" value="${esc(q)}">
      <select class="in" id="st" style="width:auto">${[['aktif', 'Aktif'], ['selesai', 'Selesai'], ['batal', 'Batal'], ['semua', 'Semua']].map(([v, l]) => `<option value="${v}" ${st === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span class="sp"></span><div class="tabs" style="margin:0;border:0"><button class="${mode === 'papan' ? 'on' : ''}" data-m="papan">Papan</button><button class="${mode === 'daftar' ? 'on' : ''}" data-m="daftar">Daftar</button></div></div>
      ${!bs.length ? '<div class="card empty">Belum ada berkas. Klik "+ Berkas baru".</div>' : mode === 'papan'
        ? `<div class="kanban">${C.STAGES.map((s) => { const list = bs.filter((b) => b.tahap === s.id); return `<div class="col"><h4>${s.label}<span>${list.length}</span></h4>${list.map(card).join('')}</div>`; }).join('')}</div>`
        : `<div class="card tw"><table class="t"><tr><th>Nomor</th><th>Judul</th><th>Layanan</th><th>Tahap</th><th>Dokumen</th><th>PIC</th><th>Tenggat</th></tr>${bs.map((b) => { const dp = docProgress(b); return `<tr class="click" data-go="${b.id}"><td class="mono nowrap">${esc(b.nomor)}</td><td><b>${esc(b.judul)}</b></td><td class="small">${esc(C.layanan(b.layanan).label)}</td><td><span class="b">${stageLabel(b.tahap)}</span></td><td class="small">${dp.done}/${dp.total}</td><td class="small">${esc(userName(b.pic))}</td><td class="nowrap">${b.tenggat ? `<span class="${lateBerkas(b) ? 'b bad' : ''}">${C.fmtDate(b.tenggat)}</span>` : '-'}</td></tr>`; }).join('')}</table></div>`}`;
    $('#q').oninput = (e) => { localStorage.setItem('wn_bq', e.target.value); clearTimeout(Views._qt); Views._qt = setTimeout(() => { rerender(); const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 350); };
    $('#st').onchange = (e) => { localStorage.setItem('wn_bstat', e.target.value); rerender(); };
    $$('[data-m]').forEach((b) => (b.onclick = () => { localStorage.setItem('wn_bview', b.dataset.m); rerender(); }));
    $$('[data-go]').forEach((el) => (el.onclick = () => (location.hash = '#/berkas/' + el.dataset.go)));
  };

  function newBerkas(prefill = {}) {
    setTitle('Berkas baru');
    $('#view').innerHTML = `<form class="card" id="fB" style="max-width:760px"><div class="fg">
      ${field('layanan', 'Jenis layanan', prefill.layanan || 'ajb', { type: 'select', options: C.LAYANAN.map((l) => [l.id, l.label]), cls: 'full' })}
      ${field('judul', 'Judul berkas', '', { ph: 'mis. AJB Budi → Siti, SHM 123/Sayang', cls: 'full' })}
      ${field('tanggal', 'Tanggal masuk', today(), { type: 'date' })}${field('tenggat', 'Target selesai', '', { type: 'date' })}
      ${field('pic', 'Penanggung jawab (PIC)', A.S.user.id, { type: 'select', options: userOpts() })}${field('telepon', 'No. WhatsApp klien (untuk kabar status)', '', { ph: '08…' })}
      ${field('catatan', 'Catatan', '', { type: 'textarea', cls: 'full' })}
      </div><div id="dokPrev" class="small muted"></div><hr><div class="row"><a class="btn" href="#/berkas">Batal</a><span class="sp"></span><button class="btn pri">Buat berkas</button></div></form>`;
    const f = $('#fB');
    const showDok = () => { const l = C.layanan(f.layanan.value); $('#dokPrev').innerHTML = `<b>Checklist dokumen otomatis:</b> ${l.dok.map((k) => C.DOK[k]).join(' · ')}${l.ppat ? '<br><b>Tracking PPAT</b> aktif untuk berkas ini.' : ''}`; };
    f.layanan.onchange = showDok; showDok();
    f.onsubmit = (e) => {
      e.preventDefault(); const d = formData(f);
      const l = C.layanan(d.layanan);
      if (!d.judul) d.judul = l.label;
      const b = { id: C.uid(), type: 'berkas', nomor: C.nextBerkasNumber(all('berkas'), d.tanggal), layanan: d.layanan, kategori: l.kategori, judul: d.judul, tanggal: d.tanggal, tenggat: d.tenggat, pic: d.pic, telepon: d.telepon, catatan: d.catatan, tahap: 'masuk', status: 'aktif', pihak: [], dok: {}, riwayat: [] };
      l.dok.forEach((k) => (b.dok[k] = { ada: false }));
      if (l.ppat) { b.ppat = {}; C.PPAT_STEPS.forEach((s) => (b.ppat[s.id] = { status: 'belum' })); }
      riwayat(b, 'Berkas dibuat'); save(b); log('Buat berkas', b.nomor + ' ' + b.judul);
      location.hash = '#/berkas/' + b.id;
    };
  }

  function berkasDetail(b, tab) {
    if (!b || b.deleted) { setTitle('Berkas'); $('#view').innerHTML = '<div class="card empty">Berkas tidak ditemukan.</div>'; return; }
    const l = C.layanan(b.layanan), si = stageIx(b.tahap);
    setTitle(b.judul, `<button class="btn" data-act="wa">Kabari klien (WA)</button><button class="btn" data-act="edit">Ubah</button>`);
    const tabs = [['pihak', `Pihak (${(b.pihak || []).length})`], ['dokumen', `Dokumen (${docProgress(b).done}/${docProgress(b).total})`], ['akta', `Akta (${all('akta').filter((a) => a.berkasId === b.id).length})`], ...(b.ppat ? [['ppat', 'Tracking PPAT']] : []), ['riwayat', 'Riwayat']];
    let body = '';
    if (tab === 'pihak') {
      body = `<div class="card"><h3>Para pihak<span class="sp"></span><button class="btn sm pri" data-act="pAdd">+ Tambah pihak</button></h3>
        ${(b.pihak || []).length ? `<table class="t"><tr><th>Peran</th><th>Nama</th><th>Identitas</th><th>Catatan data</th><th></th></tr>${b.pihak.map((bp, i) => { const p = get(bp.pihakId) || {}; const w = C.checkPerson(p); return `<tr><td><span class="b acc">${esc(bp.peran)}</span></td><td><a href="#/pihak/${bp.pihakId}?b=${b.id}"><b>${esc(p.nama || '(dihapus)')}</b></a></td><td class="small mono">${esc(p.jenis === 'badan' ? p.skNo || '' : p.nik || '')}</td><td class="small">${w.length ? `<span class="b warn">${w.length} perlu dicek</span>` : '<span class="b ok">OK</span>'}</td><td class="right"><button class="btn sm ghost" data-act="pDel" data-i="${i}">Lepas</button></td></tr>`; }).join('')}</table>` : '<div class="empty">Belum ada pihak. Tambahkan penjual, pembeli, penghadap, dll.</div>'}</div>`;
    }
    if (tab === 'dokumen') {
      const lamp = all('lampiran').filter((x) => x.berkasId === b.id);
      const row = (k, label) => { const ls = lamp.filter((x) => x.dok === k); const st = (b.dok[k] || {}); return `<tr><td style="width:32px"><input type="checkbox" data-dk="${k}" ${st.ada ? 'checked' : ''}></td><td><b>${esc(label)}</b>${st.ada && st.by ? `<div class="small muted">dicentang ${esc(userName(st.by))} · ${st.at ? A.ago(st.at) : ''}</div>` : ''}<div>${ls.map((x) => `<span class="chip"><a href="#" data-lv="${x.id}">📎 ${esc(x.nama)}</a></span>`).join('')}</div></td><td class="right"><button class="btn sm" data-up="${k}">Unggah</button></td></tr>`; };
      const other = lamp.filter((x) => !x.dok || !b.dok[x.dok]);
      body = `<div class="card"><h3>Checklist dokumen — ${esc(l.label)}</h3><table class="t">${Object.keys(b.dok).map((k) => row(k, C.DOK[k] || k)).join('')}</table>
        <hr><div class="row"><b>Dokumen lain</b><span class="sp"></span><button class="btn sm" data-up="_lain">Unggah</button><button class="btn sm" data-act="dokAdd">+ Item checklist</button></div><div>${other.map((x) => `<span class="chip"><a href="#" data-lv="${x.id}">📎 ${esc(x.nama)}</a></span>`).join('') || '<span class="small muted">—</span>'}</div>
        <p class="small muted">Foto/scan disimpan terenkripsi di perangkat dan Google Drive kantor.</p></div>`;
    }
    if (tab === 'akta') {
      const as = all('akta').filter((a) => a.berkasId === b.id);
      body = `<div class="card"><h3>Akta dalam berkas ini<span class="sp"></span><button class="btn sm pri" data-act="aNew">+ Buat draf akta</button></h3>${as.length ? `<table class="t"><tr><th>Judul</th><th>Template</th><th>Tanggal</th><th>Nomor</th><th>Status</th></tr>${as.map((a) => `<tr class="click" data-akta="${a.id}"><td><b>${esc(a.judul)}</b></td><td class="small">${esc((tplById(a.templateId) || {}).nama || '-')}</td><td>${C.fmtDate(a.tanggal)}</td><td class="mono">${esc(a.nomor || '-')}</td><td>${badgeAkta(a.status)}</td></tr>`).join('')}</table>` : '<div class="empty">Belum ada draf akta.</div>'}</div>`;
    }
    if (tab === 'ppat') {
      body = `<div class="card tw"><h3>Tracking PPAT per instansi</h3><table class="t"><tr><th>Tahap</th><th>Instansi</th><th>Status</th><th>Masuk</th><th>Target</th><th>Selesai</th><th>No. berkas instansi</th><th>Catatan</th></tr>
        ${C.PPAT_STEPS.map((s) => { const v = (b.ppat || {})[s.id] || {}; const late = v.status === 'proses' && v.target && v.target < today(); return `<tr data-ps="${s.id}"><td><b>${s.label}</b>${late ? ' <span class="b bad">terlambat</span>' : ''}</td><td class="small">${s.instansi}</td>
          <td><select class="in" data-k="status" style="width:110px">${[['belum', 'Belum'], ['proses', 'Proses'], ['selesai', 'Selesai'], ['na', 'Tidak perlu']].map(([k, t]) => `<option value="${k}" ${v.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
          <td><input class="in" type="date" data-k="masuk" value="${esc(v.masuk || '')}"></td><td><input class="in" type="date" data-k="target" value="${esc(v.target || '')}"></td><td><input class="in" type="date" data-k="selesai" value="${esc(v.selesai || '')}"></td>
          <td><input class="in" data-k="noReg" value="${esc(v.noReg || '')}" style="width:120px"></td><td><input class="in" data-k="catatan" value="${esc(v.catatan || '')}"></td></tr>`; }).join('')}</table>
        <p class="small muted">Perubahan tersimpan otomatis. Status "Proses" yang melewati target ditandai merah di dasbor.</p></div>`;
    }
    if (tab === 'riwayat') {
      body = `<div class="card"><h3>Riwayat berkas</h3><ul class="tl">${(b.riwayat || []).slice().reverse().map((r) => `<li>${esc(r.teks)}<div class="when">${esc(userName(r.by))} · ${new Date(r.at).toLocaleString('id-ID')}</div></li>`).join('')}</ul>
        <form class="row" id="fNote"><input class="in" name="t" placeholder="Tambah catatan ke riwayat…" style="flex:1"><button class="btn">Tambah</button></form></div>`;
    }
    $('#view').innerHTML = `<div class="card" style="margin-bottom:14px"><div class="row" style="margin-bottom:10px"><span class="mono muted">${esc(b.nomor)}</span><span class="b acc">${esc(l.label)}</span>${b.status !== 'aktif' ? `<span class="b ${b.status === 'selesai' ? 'ok' : 'bad'}">${b.status}</span>` : ''}<span class="sp"></span>
      <span class="small muted">PIC <b>${esc(userName(b.pic))}</b> · masuk ${C.fmtDate(b.tanggal)} · target ${b.tenggat ? `<span class="${lateBerkas(b) ? 'b bad' : ''}">${C.fmtDate(b.tenggat)}</span>` : '-'}</span></div>
      <div class="stepper">${C.STAGES.map((s, i) => `<div class="s ${i < si ? 'done' : i === si ? 'cur' : ''}" data-stage="${s.id}"><b>${i + 1}</b>${s.label}</div>`).join('')}</div>
      ${b.catatan ? `<p class="small" style="margin:10px 0 0">${esc(b.catatan)}</p>` : ''}</div>
      <div class="tabs">${tabs.map(([t, lb]) => `<button class="${t === tab ? 'on' : ''}" onclick="location.hash='#/berkas/${b.id}/${t}'">${lb}</button>`).join('')}</div>${body}`;
    const v = $('#view');
    $$('[data-stage]', v).forEach((el) => (el.onclick = () => moveStage(b, el.dataset.stage)));
    $$('[data-akta]', v).forEach((el) => (el.onclick = () => (location.hash = '#/akta/' + el.dataset.akta)));
    $$('[data-lv]', v).forEach((el) => (el.onclick = (e) => { e.preventDefault(); viewLampiran(get(el.dataset.lv)); }));
    $$('[data-dk]', v).forEach((cb) => (cb.onchange = () => { b.dok[cb.dataset.dk] = { ada: cb.checked, by: A.S.user.id, at: Date.now() }; save(b); rerender(); }));
    $$('[data-up]', v).forEach((btn) => (btn.onclick = () => pickFiles(async (files) => {
      for (const f of files) await A.addAttachment(f, { berkasId: b.id, dok: btn.dataset.up });
      if (b.dok[btn.dataset.up]) b.dok[btn.dataset.up] = { ada: true, by: A.S.user.id, at: Date.now() };
      riwayat(b, `Unggah ${files.length} dokumen: ${C.DOK[btn.dataset.up] || 'lainnya'}`); save(b); log('Unggah dokumen', b.nomor); rerender();
    })));
    $$('tr[data-ps]', v).forEach((tr) => $$('[data-k]', tr).forEach((inp) => (inp.onchange = () => {
      const sid = tr.dataset.ps; b.ppat[sid] = b.ppat[sid] || {}; const old = b.ppat[sid].status;
      b.ppat[sid][inp.dataset.k] = inp.value;
      if (inp.dataset.k === 'status' && inp.value === 'proses' && !b.ppat[sid].masuk) b.ppat[sid].masuk = today();
      if (inp.dataset.k === 'status' && inp.value === 'selesai' && !b.ppat[sid].selesai) b.ppat[sid].selesai = today();
      if (inp.dataset.k === 'status' && old !== inp.value) riwayat(b, `PPAT: ${(C.PPAT_STEPS.find((s) => s.id === sid) || {}).label} → ${inp.value}`);
      save(b); if (inp.dataset.k === 'status') rerender();
    })));
    const fNote = $('#fNote', v); if (fNote) fNote.onsubmit = (e) => { e.preventDefault(); const t = fNote.t.value.trim(); if (!t) return; riwayat(b, t); save(b); rerender(); };
    v.onclick = (e) => {
      const btn = e.target.closest('[data-act]'); if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'pAdd') addPihakToBerkas(b);
      if (act === 'pDel') { const bp = b.pihak[+btn.dataset.i]; if (confirm('Lepas pihak ini dari berkas? (data pihak tetap ada)')) { b.pihak.splice(+btn.dataset.i, 1); riwayat(b, `Lepas pihak ${pname(bp.pihakId)}`); save(b); rerender(); } }
      if (act === 'aNew') newAkta(b);
      if (act === 'dokAdd') { const t = prompt('Nama dokumen tambahan:'); if (t) { const k = 'x' + C.uid().slice(-5); C.DOK[k] = t; b.dokLabel = Object.assign({}, b.dokLabel, { [k]: t }); b.dok[k] = { ada: false }; save(b); rerender(); } }
    };
    $('#topAct').onclick = (e) => {
      const btn = e.target.closest('[data-act]'); if (!btn) return;
      if (btn.dataset.act === 'edit') editBerkas(b);
      if (btn.dataset.act === 'wa') waStatus(b);
    };
    Object.assign(C.DOK, b.dokLabel || {});
  }
  function moveStage(b, to) {
    if (b.tahap === to) return;
    openSheet('Pindah tahap', `<p>Pindahkan <b>${esc(b.nomor)}</b> dari <b>${stageLabel(b.tahap)}</b> ke <b>${stageLabel(to)}</b>?</p>${field('note', 'Catatan (opsional)', '')}
      ${to === 'selesai' ? '<label class="check"><input type="checkbox" name="close" checked> Tandai berkas selesai</label>' : ''}`, `<button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Pindahkan</button>`, (sh) => {
      $('#ok', sh).onclick = () => {
        const d = formData(sh); const from = b.tahap; b.tahap = to;
        if (to === 'selesai' && d.close) b.status = 'selesai';
        riwayat(b, `Tahap: ${stageLabel(from)} → ${stageLabel(to)}${d.note ? ' — ' + d.note : ''}`); save(b); log('Pindah tahap', `${b.nomor} → ${stageLabel(to)}`); closeSheet(); rerender();
      };
    });
  }
  function editBerkas(b) {
    openSheet('Ubah berkas', `<form id="f"><div class="fg">${field('judul', 'Judul', b.judul, { cls: 'full' })}${field('tenggat', 'Target selesai', b.tenggat, { type: 'date' })}${field('pic', 'PIC', b.pic, { type: 'select', options: userOpts() })}
      ${field('telepon', 'No. WhatsApp klien', b.telepon)}${field('status', 'Status', b.status, { type: 'select', options: [['aktif', 'Aktif'], ['selesai', 'Selesai'], ['batal', 'Batal']] })}${field('catatan', 'Catatan', b.catatan, { type: 'textarea', cls: 'full' })}</div></form>`,
      `<button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Simpan</button>`, (sh) => {
        $('#ok', sh).onclick = () => { const d = formData($('#f', sh)); if (d.status !== b.status) riwayat(b, `Status berkas → ${d.status}`); Object.assign(b, d); save(b); log('Ubah berkas', b.nomor); closeSheet(); rerender(); };
      });
  }
  function waStatus(b) {
    const k = kantor();
    const firstPhone = b.telepon || ((b.pihak || []).map((bp) => get(bp.pihakId)).find((p) => p && p.telepon) || {}).telepon || '';
    const ppatNow = b.ppat ? C.PPAT_STEPS.filter((s) => (b.ppat[s.id] || {}).status === 'proses').map((s) => `${s.label} (${s.instansi})`).join(', ') : '';
    const txt = `Yth. Bapak/Ibu,\nKabar berkas ${b.judul} (No. ${b.nomor}) di Kantor Notaris ${k.namaNotaris || ''}:\nTahap saat ini: ${stageLabel(b.tahap)}.${ppatNow ? '\nSedang diproses: ' + ppatNow + '.' : ''}${b.tenggat ? '\nPerkiraan selesai: ' + C.fmtDateLong(b.tenggat) + '.' : ''}\nTerima kasih.`;
    openSheet('Kabari klien lewat WhatsApp', `${field('hp', 'Nomor WhatsApp klien', firstPhone)}${field('txt', 'Pesan', txt, { type: 'textarea', rows: 8 })}<p class="small muted">Pesan dibuka di WhatsApp; data identitas tidak ikut terkirim.</p>`,
      `<button class="btn" data-close>Batal</button><button class="btn ok" id="go">Buka WhatsApp</button>`, (sh) => {
        $('#go', sh).onclick = () => {
          let hp = $('[name=hp]', sh).value.replace(/\D/g, ''); if (hp.startsWith('0')) hp = '62' + hp.slice(1);
          window.open(`https://wa.me/${hp}?text=${encodeURIComponent($('[name=txt]', sh).value)}`, '_blank');
          riwayat(b, 'Kabar status dikirim ke klien via WhatsApp'); save(b); closeSheet();
        };
      });
  }
  function addPihakToBerkas(b) {
    const ps = all('pihak').sort((a, c) => a.nama.localeCompare(c.nama));
    const tpl = tplById(C.layanan(b.layanan).template);
    const roles = (tpl ? tpl.roles.map((r) => r.label) : []).concat(PERAN.filter((p) => !(tpl ? tpl.roles.map((r) => r.label) : []).includes(p)));
    openSheet('Tambah pihak ke berkas', `<div class="f"><label>Cari pihak yang sudah ada</label><input class="in" id="pq" placeholder="Ketik nama / NIK…"></div><div id="pl" style="max-height:260px;overflow:auto"></div>
      ${field('peran', 'Peran dalam berkas', roles[0], { type: 'select', options: roles })}
      <hr><button class="btn" id="nb">+ Pihak baru (orang)</button> <button class="btn" id="nbb">+ Badan hukum baru</button>`, `<button class="btn" data-close>Tutup</button>`, (sh) => {
      const draw = () => { const q = $('#pq', sh).value.toLowerCase(); $('#pl', sh).innerHTML = ps.filter((p) => (p.nama + ' ' + (p.nik || '')).toLowerCase().includes(q)).slice(0, 40).map((p) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line2)"><b>${esc(p.nama)}</b><span class="small muted mono">${esc(p.nik || p.skNo || '')}</span><span class="sp"></span><button class="btn sm pri" data-pick="${p.id}">Pilih</button></div>`).join('') || '<div class="small muted">Tidak ada.</div>'; };
      $('#pq', sh).oninput = draw; draw();
      $('#pl', sh).onclick = (e) => { const x = e.target.closest('[data-pick]'); if (!x) return; attach(x.dataset.pick); };
      const attach = (pid) => { const peran = $('[name=peran]', sh).value; b.pihak = b.pihak || []; b.pihak.push({ pihakId: pid, peran }); riwayat(b, `Tambah pihak ${pname(pid)} sebagai ${peran}`); save(b); closeSheet(); rerender(); };
      $('#nb', sh).onclick = () => { localStorage.setItem('wn_attach', JSON.stringify({ berkasId: b.id, peran: $('[name=peran]', sh).value })); closeSheet(); location.hash = '#/pihak/baru/orang'; };
      $('#nbb', sh).onclick = () => { localStorage.setItem('wn_attach', JSON.stringify({ berkasId: b.id, peran: $('[name=peran]', sh).value })); closeSheet(); location.hash = '#/pihak/baru/badan'; };
    });
  }
  function pickFiles(cb, accept = 'image/*,application/pdf', capture) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = !capture; inp.accept = accept; if (capture) inp.setAttribute('capture', 'environment');
    inp.onchange = async () => { if (!inp.files.length) return; try { await cb(Array.from(inp.files)); } catch (e) { toast(e.message); } };
    inp.click();
  }
  async function viewLampiran(l) {
    if (!l) return;
    try {
      const blob = await A.attachmentBlob(l); const url = URL.createObjectURL(blob);
      const isImg = /^image\//.test(l.mime);
      openSheet(l.nama, isImg ? `<img src="${url}" style="max-width:100%;border-radius:8px">` : `<iframe src="${url}" style="width:100%;height:65vh;border:0"></iframe>`,
        `<span class="small muted" style="margin-right:auto">${esc(userName(l.by))} · ${A.ago(l.at)} · ${Math.round(l.size / 1024)} KB${l.driveId ? ' · ☁ di Drive' : ' · belum di Drive'}</span>${isN() ? '<button class="btn danger" id="del">Hapus</button>' : ''}<button class="btn" id="dl">Unduh</button>`, (sh) => {
          $('#dl', sh).onclick = () => download(blob, l.nama);
          const d = $('#del', sh); if (d) d.onclick = () => { if (confirm('Hapus lampiran ini?')) { A.remove(l); log('Hapus lampiran', l.nama); closeSheet(); rerender(); } };
          sheet_onclose(sh, () => URL.revokeObjectURL(url));
        });
    } catch (e) { toast(e.message); }
  }
  const sheet_onclose = (sh, fn) => sh.addEventListener('close', fn, { once: true });

  /* ================= PIHAK ================= */
  Views.pihak = function (id, sub) {
    if (id && id.startsWith('baru')) return editPihak(null, sub || 'orang');
    if (id) return editPihak(get(id.split('?')[0]));
    setTitle('Data Pihak', `<a class="btn" href="#/pihak/baru/badan">+ Badan hukum</a><a class="btn pri" href="#/pihak/baru/orang">+ Orang</a>`);
    const q = (localStorage.getItem('wn_pq') || '').toLowerCase();
    const ps = all('pihak').filter((p) => !q || (p.nama + ' ' + (p.nik || '') + ' ' + (p.npwp || '')).toLowerCase().includes(q)).sort((a, b) => a.nama.localeCompare(b.nama));
    const used = (pid) => all('berkas').filter((b) => (b.pihak || []).some((x) => x.pihakId === pid)).length;
    $('#view').innerHTML = `<div class="row" style="margin-bottom:12px"><input class="in search" id="q" placeholder="Cari nama, NIK, NPWP…" value="${esc(q)}"><span class="small muted">${ps.length} pihak</span></div>
      <div class="card tw">${ps.length ? `<table class="t"><tr><th>Nama</th><th>Jenis</th><th>NIK / SK</th><th>NPWP</th><th>Berkas</th><th>Cek data</th></tr>${ps.map((p) => { const w = C.checkPerson(p); return `<tr class="click" data-go="${p.id}"><td><b>${esc(p.nama)}</b><div class="small muted">${esc(p.jenis === 'badan' ? p.kedudukan || '' : C.titleCase(p.kabupaten || ''))}</div></td><td>${p.jenis === 'badan' ? '<span class="b info">Badan</span>' : '<span class="b">Orang</span>'}</td><td class="mono small">${esc(p.jenis === 'badan' ? p.skNo || '' : p.nik || '')}</td><td class="mono small">${esc(p.npwp || '-')}</td><td>${used(p.id)}</td><td>${w.length ? `<span class="b warn" title="${esc(w.join('\n'))}">${w.length} perlu dicek</span>` : '<span class="b ok">OK</span>'}</td></tr>`; }).join('')}</table>` : '<div class="empty">Belum ada data pihak.</div>'}</div>`;
    $('#q').oninput = (e) => { localStorage.setItem('wn_pq', e.target.value); clearTimeout(Views._pt); Views._pt = setTimeout(() => { rerender(); const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 350); };
    $$('[data-go]').forEach((el) => (el.onclick = () => (location.hash = '#/pihak/' + el.dataset.go)));
  };

  const ORANG_F = [
    ['nik', 'NIK', { attr: 'inputmode="numeric" maxlength="16"' }], ['nama', 'Nama lengkap'], ['tempatLahir', 'Tempat lahir'], ['tglLahir', 'Tanggal lahir', { type: 'date' }],
    ['jk', 'Jenis kelamin', { type: 'select', options: [['L', 'Laki-laki'], ['P', 'Perempuan']] }], ['statusKawin', 'Status perkawinan', { type: 'select', options: ['', 'BELUM KAWIN', 'KAWIN', 'CERAI HIDUP', 'CERAI MATI'] }],
    ['alamat', 'Alamat (jalan/kampung)', { cls: 'full' }], ['rt', 'RT'], ['rw', 'RW'], ['kelurahan', 'Kelurahan/Desa'], ['kecamatan', 'Kecamatan'], ['kabupaten', 'Kabupaten/Kota', { ph: 'KABUPATEN CIANJUR' }], ['provinsi', 'Provinsi'],
    ['agama', 'Agama'], ['pekerjaan', 'Pekerjaan'], ['kewarganegaraan', 'Kewarganegaraan', { type: 'select', options: ['WNI', 'WNA'] }],
    ['kk', 'Nomor KK', { attr: 'inputmode="numeric" maxlength="16"' }], ['npwp', 'NPWP'], ['telepon', 'Telepon/WA'], ['email', 'Email'],
  ];
  const BADAN_F = [['nama', 'Nama badan (mis. PT MAJU JAYA)', { cls: 'full' }], ['bentuk', 'Bentuk', { type: 'select', options: ['PT', 'CV', 'Yayasan', 'Koperasi', 'Firma', 'Perkumpulan', 'Lainnya'] }], ['kedudukan', 'Tempat kedudukan'],
    ['alamat', 'Alamat', { cls: 'full' }], ['aktaNo', 'Nomor akta pendirian/terakhir'], ['aktaTgl', 'Tanggal akta', { type: 'date' }], ['aktaNotaris', 'Dibuat di hadapan notaris', { cls: 'full' }],
    ['skNo', 'Nomor SK Kemenkum'], ['npwp', 'NPWP'], ['nib', 'NIB (OSS)'], ['telepon', 'Telepon']];

  function editPihak(p, jenis) {
    const isNew = !p; p = p || { jenis, kewarganegaraan: 'WNI' };
    const F = p.jenis === 'badan' ? BADAN_F : ORANG_F;
    setTitle(isNew ? (p.jenis === 'badan' ? 'Badan hukum baru' : 'Pihak baru') : p.nama);
    const lamp = isNew ? [] : all('lampiran').filter((l) => l.pihakId === p.id);
    const ktp = lamp.filter((l) => l.dok === 'ktp').sort((a, b) => b.at - a.at)[0];
    const pending = { file: null };
    const back = new URLSearchParams(location.hash.split('?')[1] || '').get('b');
    $('#view').innerHTML = `<div class="scan">
      <div class="card"><h3>${p.jenis === 'badan' ? 'Dokumen' : 'Foto KTP'}<span class="sp"></span></h3>
        <div class="scanimg" id="img"><div class="ph">${p.jenis === 'badan' ? 'Unggah akta/SK (opsional)' : 'Foto KTP dengan HP atau unggah hasil scan.<br><span class="small">Pastikan tegak, terang, tidak silau.</span>'}</div></div>
        <div class="prog" style="margin-top:8px"><i id="pg"></i></div>
        <div class="row" style="margin-top:10px">${p.jenis !== 'badan' ? `<button class="btn" data-act="cam">📷 Foto</button><button class="btn" data-act="upKtp">Unggah KTP</button><button class="btn acc" data-act="ocr" disabled>Baca otomatis</button>` : `<button class="btn" data-act="upDoc">Unggah dokumen</button>`}</div>
        ${p.jenis !== 'badan' ? `<div class="row" style="margin-top:6px"><button class="btn sm" data-act="ocrKk">Baca No. KK dari foto</button><button class="btn sm" data-act="ocrNpwp">Baca NPWP dari foto</button></div>` : ''}
        <div id="ocrMsg" class="small muted" style="margin-top:8px"></div>
        ${lamp.length ? `<hr><div class="small"><b>Lampiran:</b> ${lamp.map((l) => `<span class="chip"><a href="#" data-lv="${l.id}">📎 ${esc(l.dok || '')} ${esc(l.nama)}</a></span>`).join('')}</div>` : ''}</div>
      <div class="card"><h3>Data ${p.jenis === 'badan' ? 'badan hukum' : 'identitas'}</h3><div id="warn"></div>
        <form id="fP"><div class="fg">${F.map(([k, lb, o = {}]) => field(k, lb, p[k] || '', o)).join('')}</div>
        <div class="row"><a class="btn" href="${back ? '#/berkas/' + back : '#/pihak'}">Kembali</a>${!isNew && isN() ? '<button type="button" class="btn danger" data-act="del">Hapus</button>' : ''}<span class="sp"></span><button class="btn pri">Simpan</button></div></form>
        ${p.jenis !== 'badan' ? `<hr><div class="small"><b>Pratinjau komparisi:</b><div class="paper" id="komp" style="padding:14px 16px;font-size:13.5px;max-height:none;margin-top:6px"></div></div>` : ''}</div></div>`;
    const v = $('#view'), f = $('#fP', v);
    const showImg = (blob) => { const u = URL.createObjectURL(blob); $('#img', v).innerHTML = `<img src="${u}">`; };
    if (ktp) A.attachmentBlob(ktp).then(showImg).catch(() => {});
    const refresh = () => {
      const d = formData(f); const w = C.checkPerson(Object.assign({ jenis: p.jenis }, d));
      $('#warn', v).innerHTML = w.length ? `<div class="warnbox" style="margin-bottom:10px"><b>Periksa kembali:</b><ul>${w.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : (d.nama ? '<div class="okbox" style="margin-bottom:10px">Data konsisten (NIK, tanggal lahir, jenis kelamin cocok).</div>' : '');
      const k = $('#komp', v); if (k) k.textContent = C.komparisi(Object.assign({ jenis: p.jenis }, d));
    };
    f.oninput = refresh; f.onchange = refresh; refresh();
    // isi otomatis tgl lahir & jk dari NIK bila kosong
    if (f.nik) f.nik.onchange = () => { const n = C.parseNik(f.nik.value); if (n.valid) { if (!f.tglLahir.value) f.tglLahir.value = n.birth; f.jk.value = n.female ? 'P' : 'L'; } refresh(); };
    const ocrBtn = $('[data-act=ocr]', v);
    const setFile = (file) => { pending.file = file; showImg(file); if (ocrBtn) ocrBtn.disabled = false; $('#ocrMsg', v).textContent = 'Foto siap. Klik "Baca otomatis" untuk mengisi data.'; };
    if (ktp && ocrBtn) { ocrBtn.disabled = false; }
    const runOcr = async (kind) => {
      let file = pending.file;
      if (!file && ktp && kind === 'ktp') file = new File([await A.attachmentBlob(ktp)], 'ktp.jpg', { type: ktp.mime });
      if (!file) return pickFiles(async ([fl]) => { pending.kindFile = fl; await ocrFile(fl, kind); }, 'image/*');
      await ocrFile(file, kind);
    };
    const ocrFile = async (file, kind) => {
      const msg = $('#ocrMsg', v), pg = $('#pg', v); msg.textContent = 'Membaca dokumen di perangkat… (tanpa internet, foto tidak dikirim ke mana pun)';
      try {
        const text = await window.Ocr.read(file, (x) => (pg.style.width = Math.round(x * 100) + '%'));
        pg.style.width = '100%';
        let got = kind === 'ktp' ? C.parseKtpText(text) : kind === 'npwp' ? C.parseNpwpText(text) : {};
        if (kind === 'kk') { const m = text.replace(/[Oo]/g, '0').match(/\d{16}/g) || []; if (m[0]) got = { kk: m[0] }; }
        if (kind === 'ktp' && got.nik) { const n = C.parseNik(got.nik); if (n.valid) { if (!got.tglLahir) got.tglLahir = n.birth; if (!got.jk) got.jk = n.female ? 'P' : 'L'; } }
        const keys = Object.keys(got).filter((k) => f[k]);
        keys.forEach((k) => { f[k].value = got[k]; f[k].closest('.f').classList.add('changed'); });
        msg.innerHTML = keys.length ? `<b>${keys.length} kolom terisi</b> (ditandai kuning). Periksa satu per satu dengan foto sebelum menyimpan.` : 'Teks tidak terbaca jelas. Coba foto ulang lebih terang/tegak, atau ketik manual.';
        refresh(); log('Baca ' + kind.toUpperCase() + ' otomatis', f.nama.value);
      } catch (e) { msg.textContent = e.message; }
    };
    v.onclick = async (e) => {
      const lv = e.target.closest('[data-lv]'); if (lv) { e.preventDefault(); return viewLampiran(get(lv.dataset.lv)); }
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'cam') pickFiles(async ([fl]) => setFile(fl), 'image/*', true);
      if (act === 'upKtp') pickFiles(async ([fl]) => setFile(fl), 'image/*');
      if (act === 'upDoc') pickFiles(async (fs) => { if (isNew) return toast('Simpan dulu, lalu unggah dokumen'); for (const fl of fs) await A.addAttachment(fl, { pihakId: p.id, dok: 'dokumen' }); rerender(); });
      if (act === 'ocr') runOcr('ktp');
      if (act === 'ocrKk') pickFiles(async ([fl]) => { await ocrFile(fl, 'kk'); if (!isNew) await A.addAttachment(fl, { pihakId: p.id, dok: 'kk' }); }, 'image/*');
      if (act === 'ocrNpwp') pickFiles(async ([fl]) => { await ocrFile(fl, 'npwp'); if (!isNew) await A.addAttachment(fl, { pihakId: p.id, dok: 'npwp' }); }, 'image/*');
      if (act === 'del') {
        const used = all('berkas').filter((x) => (x.pihak || []).some((bp) => bp.pihakId === p.id));
        if (used.length) return toast(`Masih dipakai di ${used.length} berkas`);
        if (confirm('Hapus data pihak ini?')) { A.remove(p); log('Hapus pihak', p.nama); location.hash = '#/pihak'; }
      }
    };
    f.onsubmit = async (e) => {
      e.preventDefault(); const d = formData(f);
      if (!d.nama) return toast('Nama wajib diisi');
      if (p.jenis !== 'badan' && d.nik) { const dup = all('pihak').find((x) => x.id !== p.id && x.nik && x.nik === d.nik); if (dup) return toast('NIK sudah terdaftar atas nama ' + dup.nama); }
      d.nama = d.nama.toUpperCase();
      Object.assign(p, d); if (isNew) { p.id = C.uid(); p.type = 'pihak'; p.createdAt = Date.now(); p.consentAt = Date.now(); }
      save(p);
      if (pending.file) { await A.addAttachment(pending.file, { pihakId: p.id, dok: 'ktp' }); pending.file = null; }
      log((isNew ? 'Tambah' : 'Ubah') + ' data pihak', p.nama); toast('Tersimpan');
      const at = JSON.parse(localStorage.getItem('wn_attach') || 'null');
      if (isNew && at) { localStorage.removeItem('wn_attach'); const b = get(at.berkasId); if (b) { b.pihak = b.pihak || []; b.pihak.push({ pihakId: p.id, peran: at.peran }); riwayat(b, `Tambah pihak ${p.nama} sebagai ${at.peran}`); save(b); location.hash = '#/berkas/' + b.id + '/pihak'; return; } }
      if (back) location.hash = '#/berkas/' + back + '/pihak'; else if (isNew) location.hash = '#/pihak/' + p.id; else rerender();
    };
  }

  /* ================= AKTA ================= */
  Views.akta = function (id) {
    if (id) return aktaEditor(get(id));
    setTitle('Akta & Draf');
    const st = localStorage.getItem('wn_ast') || 'aktif';
    let as = all('akta').filter((a) => st === 'semua' || (st === 'aktif' ? a.status === 'draf' || a.status === 'review' : a.status === st));
    as.sort((a, b) => (a.status === 'review' ? -1 : 0) - (b.status === 'review' ? -1 : 0) || String(b.tanggal).localeCompare(String(a.tanggal)));
    $('#view').innerHTML = `<div class="row" style="margin-bottom:12px"><select class="in" id="st" style="width:auto">${[['aktif', 'Draf & review'], ['final', 'Final'], ['batal', 'Batal'], ['semua', 'Semua']].map(([v, l]) => `<option value="${v}" ${st === v ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="small muted">Buat draf baru dari halaman berkas → tab Akta.</span></div>
      <div class="card tw">${as.length ? `<table class="t"><tr><th>Judul</th><th>Berkas</th><th>Tanggal</th><th>Nomor</th><th>Status</th><th>Diubah</th></tr>${as.map((a) => { const b = get(a.berkasId) || {}; return `<tr class="click" data-go="${a.id}"><td><b>${esc(a.judul)}</b>${a.catatanReview && a.status === 'draf' ? '<div class="small" style="color:var(--warn)">↩ ada catatan notaris</div>' : ''}</td><td class="small mono">${esc(b.nomor || '-')}</td><td class="nowrap">${C.fmtDate(a.tanggal)}</td><td class="mono">${esc(a.nomor || '-')}</td><td>${badgeAkta(a.status)}</td><td class="small muted">${esc(userName(a.updatedBy))}</td></tr>`; }).join('')}</table>` : '<div class="empty">Tidak ada akta.</div>'}</div>`;
    $('#st').onchange = (e) => { localStorage.setItem('wn_ast', e.target.value); rerender(); };
    $$('[data-go]').forEach((el) => (el.onclick = () => (location.hash = '#/akta/' + el.dataset.go)));
  };
  function newAkta(b) {
    const ts = templates(); const def = C.layanan(b.layanan).template;
    openSheet('Buat draf akta', `${field('tpl', 'Template', def || ts[0].id, { type: 'select', options: ts.map((t) => [t.id, t.nama + (t.builtin ? '' : ' (kantor)')]) })}
      ${field('tanggal', 'Rencana tanggal penandatanganan', today(), { type: 'date' })}${field('jam', 'Jam', '10.00', { ph: '10.00' })}
      <p class="small muted">Pihak dalam berkas otomatis dipasangkan ke peran yang namanya sama. Bisa diubah di editor.</p>`, `<button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Buat draf</button>`, (sh) => {
      $('#ok', sh).onclick = () => {
        const d = formData(sh); const t = tplById(d.tpl); const k = kantor();
        const map = {};
        t.roles.forEach((r) => { map[r.key] = (b.pihak || []).filter((bp) => norm(bp.peran) === norm(r.label) || norm(bp.peran) === norm(r.key) || norm(r.label).startsWith(norm(bp.peran))).map((bp) => bp.pihakId); });
        const fields = {}; t.fields.forEach((fl) => { if (fl.def) fields[fl.key] = fl.def; });
        if (k.saksi1) fields.saksi1 = k.saksi1; if (k.saksi2) fields.saksi2 = k.saksi2;
        const a = { id: C.uid(), type: 'akta', berkasId: b.id, templateId: t.id, judul: t.nama, kategori: t.kategori, tanggal: d.tanggal, jam: d.jam, status: 'draf', map, fields };
        save(a); riwayat(b, `Buat draf akta: ${a.judul}`); if (stageIx(b.tahap) < 2) b.tahap = 'draf'; save(b); log('Buat draf akta', a.judul);
        closeSheet(); location.hash = '#/akta/' + a.id;
      };
    });
  }
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  const setPath = (o, path, v) => { const ks = path.split('.'); let x = o; ks.slice(0, -1).forEach((k) => { x[k] = x[k] && typeof x[k] === 'object' ? x[k] : {}; x = x[k]; }); x[ks[ks.length - 1]] = v; };
  function aktaContext(a, nomorToken) {
    const t = tplById(a.templateId) || { roles: [], fields: [] };
    const pihakByRole = {}; t.roles.forEach((r) => (pihakByRole[r.key] = (a.map[r.key] || []).map(get).filter(Boolean)));
    const nested = {}; Object.entries(a.fields || {}).forEach(([k, v]) => { const fl = t.fields.find((x) => x.key === k); setPath(nested, k, fl && fl.type === 'money' && v ? C.fmtRp(C.parseNum(v)) : v); });
    const ctx = C.buildContext({ akta: a, berkas: get(a.berkasId), kantor: kantor(), pihakByRole, fields: nested });
    // angka uang: _huruf dihitung dari nilai mentah
    Object.entries(a.fields || {}).forEach(([k, v]) => { const fl = t.fields.find((x) => x.key === k); if (fl && fl.type === 'money' && v) setPath(ctx, k + '_huruf', C.rupiahHuruf(C.parseNum(v))); });
    if (nomorToken) ctx.akta.nomor = '{{akta.nomor}}';
    return { t, ctx, pihakByRole };
  }
  function aktaText(a) {
    const missing = new Set();
    const { t, ctx } = aktaContext(a);
    const text = a.teks ? C.renderTemplate(a.teks, ctx, missing) : C.renderTemplate(t.body, ctx, missing);
    return { text, missing: [...missing].filter((m) => m !== 'akta.nomor' && !/_huruf$/.test(m)) };
  }
  const warnHtml = (missing, warns) => (missing.length || warns.length ? `<div class="warnbox" style="margin-bottom:10px">${missing.length ? `<b>${missing.length} isian masih kosong</b> (disorot kuning): ${missing.filter((m) => !/_huruf$/.test(m)).map(esc).join(', ')}<br>` : ''}${warns.length ? `<b>Periksa data pihak:</b><ul>${warns.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}</div>` : '<div class="okbox" style="margin-bottom:10px">Semua isian terisi dan data pihak konsisten.</div>');
  const paperHtml = (text) => esc(text).split('\n').map((l) => (/^#\s/.test(l) ? `<span class="h">${l.slice(2)}</span>` : l)).join('\n').replace(/\[([\w.]+)\]/g, '<mark>[$1]</mark>');

  function aktaEditor(a) {
    if (!a || a.deleted) { setTitle('Akta'); $('#view').innerHTML = '<div class="card empty">Akta tidak ditemukan.</div>'; return; }
    const { t } = aktaContext(a); const b = get(a.berkasId) || {};
    const locked = a.status === 'final' || a.status === 'batal' || (a.status === 'review' && !isN());
    const pool = (b.pihak || []).length ? b.pihak.map((bp) => bp.pihakId) : all('pihak').map((p) => p.id);
    const { text, missing } = aktaText(a);
    const warns = []; t.roles.forEach((r) => { const ids = a.map[r.key] || []; if (!ids.length && !r.optional) warns.push(`Peran "${r.label}" belum diisi`); ids.forEach((id) => C.checkPerson(get(id) || {}).forEach((w) => warns.push(`${pname(id)}: ${w}`))); });
    const acts = [];
    if (!locked) acts.push(a.teks ? `<button class="btn" data-act="reset">Isi ulang dari data</button>` : `<button class="btn" data-act="manual">Edit teks manual</button>`);
    acts.push(`<button class="btn" data-act="docx">Unduh Word</button><button class="btn" data-act="print">Cetak</button>`);
    if (a.status === 'draf' && !isN()) acts.push(`<button class="btn acc" data-act="ajukan">Ajukan review notaris</button>`);
    if ((a.status === 'draf' || a.status === 'review') && isN()) acts.push(`${a.status === 'review' ? '<button class="btn" data-act="kembali">Kembalikan ke staf</button>' : ''}<button class="btn ok" data-act="final">Setujui &amp; beri nomor</button>`);
    if (a.status === 'final' && isN()) acts.push(`<button class="btn danger" data-act="batal">Batalkan akta</button>`);
    setTitle(a.judul);
    $('#view').innerHTML = `<div class="row" style="margin-bottom:10px">${badgeAkta(a.status)}${a.nomor ? `<span class="b acc">Nomor ${esc(a.nomor)}</span>` : ''}<a class="small" href="#/berkas/${b.id}/akta">${esc(b.nomor || '')} · ${esc(b.judul || '')}</a><span class="sp"></span>${acts.join('')}</div>
      ${a.catatanReview && a.status === 'draf' ? `<div class="warnbox" style="margin-bottom:10px"><b>Catatan notaris:</b> ${esc(a.catatanReview)}</div>` : ''}
      ${a.status === 'final' ? `<div class="okbox" style="margin-bottom:10px">Disetujui ${esc(userName(a.finalBy))} · ${a.finalAt ? new Date(a.finalAt).toLocaleString('id-ID') : ''}. Akta final terkunci; untuk koreksi, batalkan lalu buat akta baru.</div>` : ''}
      <div class="grid" style="grid-template-columns:minmax(300px,420px) 1fr;align-items:start" id="ae">
      <form class="card" id="fA" style="position:sticky;top:70px;max-height:calc(100vh - 90px);overflow:auto"><fieldset ${locked ? 'disabled' : ''} style="border:0;padding:0;margin:0">
        <h3>Akta</h3>${field('judul', 'Judul akta', a.judul)}<div class="fg">${field('tanggal', 'Tanggal', a.tanggal, { type: 'date' })}${field('jam', 'Jam', a.jam, { ph: '10.00' })}</div>
        <h3 style="margin-top:6px">Para pihak</h3>
        ${t.roles.map((r) => `<div class="f"><label>${esc(r.label)}${r.optional ? ' <span class="muted">(opsional)</span>' : ''}</label><div>${(a.map[r.key] || []).map((id, i) => `<span class="chip">${esc(pname(id))} <a href="#" data-rm="${r.key}:${i}">✕</a></span>`).join('')}</div>
          <select class="in" data-role="${r.key}"><option value="">+ tambah…</option>${pool.filter((id) => get(id) && !(a.map[r.key] || []).includes(id)).map((id) => `<option value="${id}">${esc(pname(id))}</option>`).join('')}</select></div>`).join('')}
        <h3 style="margin-top:6px">Isian</h3>
        ${t.fields.map((fl) => field('f:' + fl.key, fl.label, (a.fields || {})[fl.key] || '', { type: fl.type === 'number' ? 'text' : 'text', attr: fl.type === 'money' || fl.type === 'number' ? 'inputmode="numeric"' : '', hint: fl.type === 'money' && (a.fields || {})[fl.key] ? C.rupiahHuruf(C.parseNum(a.fields[fl.key])) : '' })).join('')}
        </fieldset></form>
      <div><div id="aw">${warnHtml(missing, warns)}</div>
        ${a.teks && !locked ? `<div class="infobox small" style="margin-bottom:8px">Teks diedit manual — perubahan data pihak/isian tidak otomatis masuk. "{{akta.nomor}}" akan terisi saat disetujui.</div><textarea class="paperedit" id="manual">${esc(a.teks)}</textarea>` : `<div class="paper" id="paper">${paperHtml(text)}</div>`}</div></div>`;
    if (window.innerWidth < 900) $('#ae').style.gridTemplateColumns = '1fr';
    const v = $('#view'), f = $('#fA', v);
    let t0 = null;
    const persistForm = () => {
      clearTimeout(t0); t0 = setTimeout(() => {
        const d = formData(f); a.judul = d.judul; a.tanggal = d.tanggal; a.jam = d.jam; a.fields = a.fields || {};
        Object.keys(d).filter((k) => k.startsWith('f:')).forEach((k) => (a.fields[k.slice(2)] = d[k]));
        save(a); const r = aktaText(a); const p = $('#paper', v); if (p) p.innerHTML = paperHtml(r.text); $('#aw', v).innerHTML = warnHtml(r.missing, warns);
      }, 400);
    };
    if (!locked) f.oninput = persistForm;
    $$('[data-role]', v).forEach((s) => (s.onchange = () => { if (!s.value) return; a.map[s.dataset.role] = (a.map[s.dataset.role] || []).concat(s.value); save(a); rerender(); }));
    $$('[data-rm]', v).forEach((x) => (x.onclick = (e) => { e.preventDefault(); if (locked) return; const [k, i] = x.dataset.rm.split(':'); a.map[k].splice(+i, 1); save(a); rerender(); }));
    const man = $('#manual', v); if (man) man.oninput = () => { clearTimeout(t0); t0 = setTimeout(() => { a.teks = man.value; save(a); }, 500); };
    v.onclick = (e) => {
      const btn = e.target.closest('[data-act]'); if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'manual') { const { t: tt, ctx } = aktaContext(a, true); a.teks = C.renderTemplate(tt.body, ctx); save(a); log('Edit manual draf', a.judul); rerender(); }
      if (act === 'reset') { if (confirm('Buang teks manual dan isi ulang dari data & template?')) { delete a.teks; save(a); rerender(); } }
      if (act === 'docx') { const r = aktaText(a); download(window.Docx.build(r.text), `${a.nomor ? 'Akta ' + a.nomor.replace(/\//g, '-') : 'Draf'} - ${a.judul}.docx`.replace(/[\\/:*?"<>|]/g, '')); log('Unduh Word', a.judul); }
      if (act === 'print') printAkta(a);
      if (act === 'ajukan') { if (missing.length && !confirm(`${missing.length} isian masih kosong. Tetap ajukan?`)) return; a.status = 'review'; delete a.catatanReview; save(a); const bb = get(a.berkasId); if (bb) { riwayat(bb, `Draf "${a.judul}" diajukan ke notaris`); if (stageIx(bb.tahap) < 3) bb.tahap = 'review'; save(bb); } log('Ajukan review', a.judul); rerender(); }
      if (act === 'kembali') { const c = prompt('Catatan untuk staf (apa yang perlu diperbaiki):'); if (c == null) return; a.status = 'draf'; a.catatanReview = c; save(a); log('Kembalikan draf', a.judul); rerender(); }
      if (act === 'final') finalize(a, missing, warns);
      if (act === 'batal') { const c = prompt('Alasan pembatalan (tetap tercatat di repertorium):'); if (!c) return; a.status = 'batal'; a.alasanBatal = c; save(a); log('Batalkan akta', `${a.nomor} ${a.judul}`); rerender(); }
    };
  }
  function finalize(a, missing, warns) {
    if (!a.tanggal) return toast('Isi tanggal akta');
    const n = C.nextAktaNumber(all('akta'), a.kategori, a.tanggal);
    openSheet('Setujui & beri nomor', `<p>Akta <b>${esc(a.judul)}</b> akan dikunci dan diberi nomor:</p><div class="code">${a.kategori === 'ppat' ? 'Nomor ' : 'Nomor '}${esc(n.nomor)}</div>
      <p class="small muted">${a.kategori === 'ppat' ? 'Akta PPAT: nomor urut per tahun.' : 'Akta notaris: nomor urut per bulan ' + C.BULAN[C.parseIso(a.tanggal).getMonth()] + '.'} Tanggal akta ${C.fmtDateLong(a.tanggal)}.</p>
      ${missing.length || warns.length ? `<div class="warnbox">Masih ada ${missing.length} isian kosong dan ${warns.length} catatan data pihak.</div>` : ''}
      <p class="small">Nomor yang sudah diberikan tidak bisa dipakai ulang; jika akta batal, nomor tetap tercatat sebagai batal.</p>`,
      `<button class="btn" data-close>Batal</button><button class="btn ok" id="ok">Setujui</button>`, (sh) => {
        $('#ok', sh).onclick = () => {
          const fresh = C.nextAktaNumber(all('akta'), a.kategori, a.tanggal); // hitung ulang (bisa berubah setelah sinkron)
          Object.assign(a, fresh, { status: 'final', finalAt: Date.now(), finalBy: A.S.user.id }); delete a.catatanReview;
          if (a.teks) a.teks = a.teks; // nomor diisi saat render
          save(a); const b = get(a.berkasId); if (b) { riwayat(b, `Akta "${a.judul}" disetujui, Nomor ${a.nomor}`); if (stageIx(b.tahap) < 4) b.tahap = 'ttd'; save(b); }
          log('Setujui akta', `Nomor ${a.nomor} · ${a.judul}`); closeSheet(); rerender(); A.runSync(false);
        };
      });
  }
  function printAkta(a) {
    const r = aktaText(a); const w = window.open('', '_blank');
    w.document.write(`<html><head><title>${esc(a.judul)}</title><style>@page{size:215mm 330mm;margin:25mm 20mm 25mm 40mm}body{font-family:"Times New Roman",serif;font-size:12pt;line-height:1.75;text-align:justify;white-space:pre-wrap}.h{display:block;text-align:center;font-weight:bold}mark{background:#ff0}</style></head><body>${paperHtml(r.text)}</body></html>`);
    w.document.close(); setTimeout(() => w.print(), 300); log('Cetak akta', a.judul);
  }

  /* ================= TRACKING PPAT ================= */
  Views.ppat = function () {
    setTitle('Tracking PPAT');
    const bs = all('berkas').filter((b) => b.ppat && b.status === 'aktif').sort((a, b) => ppatLate(b).length - ppatLate(a).length);
    const dot = (s) => ({ selesai: 'var(--ok)', proses: 'var(--warn)', na: 'var(--line)' }[s] || '#d8d2c6');
    $('#view').innerHTML = `<div class="card tw">${bs.length ? `<table class="t"><tr><th>Berkas</th>${C.PPAT_STEPS.map((s) => `<th class="small" style="text-transform:none;letter-spacing:0">${s.label}<br><span class="muted">${s.instansi}</span></th>`).join('')}<th>Status</th></tr>
      ${bs.map((b) => { const late = ppatLate(b); return `<tr class="click" data-go="${b.id}"><td><span class="mono small muted">${esc(b.nomor)}</span><br><b>${esc(b.judul)}</b></td>${C.PPAT_STEPS.map((s) => { const v = b.ppat[s.id] || {}; const l = v.status === 'proses' && v.target && v.target < today(); return `<td><span title="${esc(v.status || 'belum')}" style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${l ? 'var(--bad)' : dot(v.status)}"></span>${v.status === 'proses' && v.target ? `<div class="small ${l ? '' : 'muted'}" style="${l ? 'color:var(--bad)' : ''}">${C.fmtDate(v.target)}</div>` : ''}</td>`; }).join('')}<td>${late.length ? '<span class="b bad">Terlambat</span>' : '<span class="b">Berjalan</span>'}</td></tr>`; }).join('')}</table>
      <p class="small muted"><span style="color:var(--ok)">●</span> selesai · <span style="color:var(--warn)">●</span> proses · <span style="color:var(--bad)">●</span> proses melewati target · <span style="color:#d8d2c6">●</span> belum</p>` : '<div class="empty">Tidak ada berkas PPAT aktif.</div>'}</div>`;
    $$('[data-go]').forEach((el) => (el.onclick = () => (location.hash = '#/berkas/' + el.dataset.go + '/ppat')));
  };

  /* ================= PROTOKOL ================= */
  Views.protokol = function (tab) {
    tab = tab || 'repertorium';
    const y = localStorage.getItem('wn_py') || String(new Date().getFullYear());
    const m = localStorage.getItem('wn_pm') || '';
    setTitle('Repertorium & Klapper', `<button class="btn" data-act="csv">Unduh CSV (Excel)</button><button class="btn pri" data-act="print">Cetak</button>`);
    const k = kantor();
    const names = (a) => { const t = tplById(a.templateId) || { roles: [] }; return t.roles.map((r) => (a.map[r.key] || []).map((id) => pname(id) + (r.key.startsWith('pasangan') ? ' (persetujuan)' : ''))).flat(); };
    let rows = [], head = [], title = '';
    if (tab === 'repertorium') {
      rows = C.repertorium(all('akta'), y).filter((a) => !m || String(a.tanggal).slice(5, 7) === m);
      title = `REPERTORIUM${m ? ' BULAN ' + C.BULAN[+m - 1].toUpperCase() : ''} TAHUN ${y}`;
      head = ['No. Urut', 'No. Bulanan', 'Tanggal', 'Sifat Akta', 'Nama Penghadap dan/atau yang Diwakili/Kuasa', 'Keterangan'];
      rows = rows.map((a) => [a.noRep, a.nomor, C.fmtDateLong(a.tanggal), a.judul, names(a).join('; '), a.status === 'batal' ? 'BATAL — ' + (a.alasanBatal || '') : '']);
    }
    if (tab === 'klapper') {
      const map = new Map();
      C.repertorium(all('akta'), y).filter((a) => a.status === 'final' && (!m || String(a.tanggal).slice(5, 7) === m)).forEach((a) => names(a).forEach((n) => { const key = n.replace(/ \(persetujuan\)$/, ''); if (!map.has(key)) map.set(key, []); map.get(key).push(a); }));
      title = `KLAPPER (DAFTAR NAMA PENGHADAP) TAHUN ${y}`;
      head = ['Huruf', 'Nama Penghadap', 'Sifat Akta', 'Tanggal', 'Nomor'];
      rows = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).flatMap(([n, list]) => list.map((a) => [n[0], n, a.judul, C.fmtDateLong(a.tanggal), a.nomor]));
    }
    if (tab === 'ppat') {
      const list = all('akta').filter((a) => a.kategori === 'ppat' && a.nomorUrut && (a.status === 'final' || a.status === 'batal') && String(a.tanggal).slice(0, 4) === y && (!m || String(a.tanggal).slice(5, 7) === m)).sort((a, b) => a.nomorUrut - b.nomorUrut);
      title = `DAFTAR AKTA PPAT${m ? ' BULAN ' + C.BULAN[+m - 1].toUpperCase() : ''} TAHUN ${y}`;
      head = ['No. Akta', 'Tanggal', 'Bentuk Perbuatan Hukum', 'Pihak yang Mengalihkan', 'Pihak yang Menerima', 'Hak & Nomor', 'Letak', 'Luas (m²)', 'Harga (Rp)', 'NOP', 'Ket.'];
      rows = list.map((a) => { const f = a.fields || {}; const r = (key) => (a.map[key] || []).map(pname).join('; '); const roles = Object.keys(a.map || {}); return [a.nomor, C.fmtDateLong(a.tanggal), a.judul.replace(/^Draf /, ''), r(roles[0]), r(roles[1]), `${f['objek.jenis_hak'] || ''} ${f['objek.nomor_hak'] || ''}`.trim(), [f['objek.desa'], f['objek.kecamatan']].filter(Boolean).join(', '), f['objek.luas'] || '', f.harga ? C.fmtRp(C.parseNum(f.harga)).replace('Rp ', '') : '', f['objek.nop'] || '', a.status === 'batal' ? 'BATAL' : '']; });
    }
    const years = [...new Set(all('akta').map((a) => String(a.tanggal).slice(0, 4)).concat([String(new Date().getFullYear())]))].filter((x) => /^\d{4}$/.test(x)).sort().reverse();
    $('#view').innerHTML = `<div class="tabs">${[['repertorium', 'Repertorium'], ['klapper', 'Klapper'], ['ppat', 'Daftar Akta PPAT']].map(([id, l]) => `<button class="${tab === id ? 'on' : ''}" onclick="location.hash='#/protokol/${id}'">${l}</button>`).join('')}</div>
      <div class="row noprint" style="margin-bottom:12px"><select class="in" id="py" style="width:auto">${years.map((x) => `<option ${x === y ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <select class="in" id="pm" style="width:auto"><option value="">Setahun penuh</option>${C.BULAN.map((b, i) => `<option value="${C.pad(i + 1)}" ${m === C.pad(i + 1) ? 'selected' : ''}>${b}</option>`).join('')}</select><span class="small muted">${rows.length} baris · hanya akta yang sudah diberi nomor</span></div>
      <div class="card tw"><div class="printhead"><b>${esc(title)}</b><br>${esc(k.namaNotaris || '')}, ${esc(k.gelar || '')} — Notaris${tab === 'ppat' ? '/PPAT' : ''} di ${esc(tab === 'ppat' ? k.wilayah || k.kedudukan : k.kedudukan || '')}</div>
      ${rows.length ? `<table class="t small"><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>` : '<div class="empty">Belum ada akta bernomor pada periode ini.</div>'}</div>
      <p class="small muted noprint">Format kolom mengikuti bentuk umum. Jika MPD/BPN setempat meminta format berbeda, sampaikan contohnya untuk disesuaikan pada fase berikutnya.</p>`;
    $('#py').onchange = (e) => { localStorage.setItem('wn_py', e.target.value); rerender(); };
    $('#pm').onchange = (e) => { localStorage.setItem('wn_pm', e.target.value); rerender(); };
    $('#topAct').onclick = (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'print') { log('Cetak ' + tab, title); window.print(); }
      if (b.dataset.act === 'csv') { const q = (s) => `"${String(s).replace(/"/g, '""')}"`; const csv = '﻿' + [[title], head, ...rows].map((r) => r.map(q).join(';')).join('\r\n'); download(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${title.replace(/\s+/g, '_')}.csv`); log('Unduh ' + tab, title); }
    };
  };

  /* ================= TEMPLATE ================= */
  Views.template = function (id) {
    if (id) return editTemplate(id);
    setTitle('Template Akta');
    const ts = templates();
    $('#view').innerHTML = `<div class="card tw"><table class="t"><tr><th>Nama</th><th>Kategori</th><th>Peran</th><th>Isian</th><th>Sumber</th><th></th></tr>${ts.map((t) => `<tr><td><b>${esc(t.nama)}</b></td><td>${t.kategori === 'ppat' ? '<span class="b info">PPAT</span>' : '<span class="b">Notaris</span>'}</td><td class="small">${t.roles.map((r) => esc(r.label)).join(', ')}</td><td>${t.fields.length}</td><td>${t.builtin ? '<span class="b">Bawaan</span>' : `<span class="b acc">Kantor</span><div class="small muted">${esc(userName(t.updatedBy))}</div>`}</td><td class="right"><a class="btn sm" href="#/template/${t.id}">${isN() ? (t.builtin ? 'Lihat / salin' : 'Ubah') : 'Lihat'}</a></td></tr>`).join('')}</table></div>
      <div class="card" style="margin-top:14px"><h3>Cara menulis template</h3><div class="small" style="line-height:1.9">
      <code>{{penjual.nama}}</code> nama pihak dengan peran <i>penjual</i> · <code>{{penjual.komparisi}}</code> identitas lengkap gaya akta · <code>{{#each penjual}}{{no}}. {{this.komparisi}};{{/each}}</code> untuk banyak pihak<br>
      <code>{{harga}}</code> isian · <code>{{harga_huruf}}</code> otomatis terbilang · <code>{{akta.tanggal_huruf}}</code> · <code>{{akta.hari}}</code> · <code>{{akta.jam_huruf}}</code> · <code>{{notaris.nama}}</code> · <code>{{notaris.kedudukan}}</code><br>
      <code>{{#if pasangan_penjual}} … {{else}} … {{/if}}</code> bagian bersyarat · baris diawali <code># </code> menjadi judul tengah tebal.<br>
      Field per pihak: nama, sebutan (Tuan/Nyonya/Nona), nik, kk, npwp, tempat_lahir, tgl_lahir, tgl_lahir_huruf, usia, pekerjaan, alamat_lengkap, agama, status_kawin, menikah, kewarganegaraan, komparisi.</div></div>`;
  };
  function editTemplate(id) {
    const t = tplById(id); if (!t) { $('#view').innerHTML = '<div class="card empty">Template tidak ditemukan.</div>'; return; }
    const ro = !isN() || t.builtin;
    setTitle(t.nama, isN() && t.builtin ? `<button class="btn pri" data-act="copy">Salin jadi template kantor</button>` : '');
    const rolesTxt = t.roles.map((r) => `${r.key} | ${r.label}${r.optional ? ' | opsional' : ''}`).join('\n');
    const fieldsTxt = t.fields.map((f) => `${f.key} | ${f.label} | ${f.type || 'text'}${f.def ? ' | ' + f.def : ''}`).join('\n');
    $('#view').innerHTML = `<form class="card" id="fT"><fieldset ${ro ? 'disabled' : ''} style="border:0;padding:0;margin:0"><div class="fg">${field('nama', 'Nama template', t.nama)}${field('kategori', 'Kategori', t.kategori, { type: 'select', options: [['notaris', 'Akta notaris (nomor per bulan)'], ['ppat', 'Akta PPAT (nomor per tahun)']] })}
      ${field('roles', 'Peran (satu per baris: kunci | label | opsional)', rolesTxt, { type: 'textarea', rows: 4 })}${field('fields', 'Isian (kunci | label | text/money/number | nilai awal)', fieldsTxt, { type: 'textarea', rows: 4 })}</div>
      ${field('body', 'Isi template', t.body, { type: 'textarea', rows: 26 })}</fieldset>
      <div class="row"><a class="btn" href="#/template">Kembali</a>${!ro ? '<button type="button" class="btn danger" data-act="del">Hapus</button><span class="sp"></span><button class="btn pri">Simpan</button>' : ''}</div></form>`;
    $('#fT textarea[name=body]').style.fontFamily = 'ui-monospace,Menlo,monospace'; $('#fT textarea[name=body]').style.fontSize = '12.5px';
    const parseLines = (s, mk) => s.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p[0]).map(mk);
    const f = $('#fT');
    f.onsubmit = (e) => {
      e.preventDefault(); const d = formData(f);
      Object.assign(t, { nama: d.nama, kategori: d.kategori, body: d.body,
        roles: parseLines(d.roles, ([key, label, o]) => ({ key, label: label || key, optional: /opsional/i.test(o || '') })),
        fields: parseLines(d.fields, ([key, label, type, def]) => ({ key, label: label || key, type: type || 'text', def })) });
      save(t); log('Ubah template', t.nama); toast('Template disimpan');
    };
    $('#view').onclick = (e) => { const b = e.target.closest('[data-act]'); if (b && b.dataset.act === 'del' && confirm('Hapus template kantor ini? Template bawaan akan muncul lagi.')) { A.remove(t); log('Hapus template', t.nama); location.hash = '#/template'; } };
    $('#topAct').onclick = (e) => {
      const b = e.target.closest('[data-act]'); if (!b || b.dataset.act !== 'copy') return;
      const c = JSON.parse(JSON.stringify(t)); delete c.builtin;
      Object.assign(c, { id: 'tpl-' + C.uid(), type: 'template', replaces: t.id, nama: t.nama + ' (kantor)' });
      save(c); log('Salin template', t.nama); location.hash = '#/template/' + c.id;
    };
  }
};
