/* Widemp Notaris — logika inti (murni, tanpa DOM; bisa diuji di Node) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Core = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseIso = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const fmtDate = (s) => { const d = parseIso(s); return d ? `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}` : '-'; };
  const fmtDateLong = (s) => { const d = parseIso(s); return d ? `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}` : ''; };
  const daysBetween = (a, b) => Math.round((parseIso(b) - parseIso(a)) / 864e5);

  function fmtRp(n) {
    n = Math.round(Number(n) || 0);
    return (n < 0 ? '-' : '') + 'Rp ' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  const parseNum = (s) => Number(String(s == null ? '' : s).split(',')[0].replace(/[^\d]/g, '')) || 0;

  /* ---------- Terbilang ---------- */
  const SAT = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) {
    n = Math.floor(Math.abs(Number(n) || 0));
    if (n === 0) return 'nol';
    const t = (x) => {
      if (x < 12) return SAT[x];
      if (x < 20) return SAT[x - 10] + ' belas';
      if (x < 100) return SAT[Math.floor(x / 10)] + ' puluh' + (x % 10 ? ' ' + SAT[x % 10] : '');
      if (x < 200) return 'seratus' + (x - 100 ? ' ' + t(x - 100) : '');
      if (x < 1000) return SAT[Math.floor(x / 100)] + ' ratus' + (x % 100 ? ' ' + t(x % 100) : '');
      if (x < 2000) return 'seribu' + (x - 1000 ? ' ' + t(x - 1000) : '');
      return '';
    };
    const units = [[1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu']];
    let out = [], rest = n;
    for (const [v, w] of units) {
      if (rest >= v) {
        const q = Math.floor(rest / v);
        out.push(v === 1e3 && q === 1 ? 'seribu' : t3(q) + ' ' + w);
        rest %= v;
      }
    }
    if (rest) out.push(t(rest));
    return out.join(' ').replace(/\s+/g, ' ').trim();
    function t3(x) { return x < 1000 ? t(x) : terbilang(x); }
  }
  const rupiahHuruf = (n) => terbilang(n) + ' rupiah';

  /** "dua (2) Desember dua ribu dua puluh enam (2026)" */
  function tanggalHuruf(iso) {
    const d = parseIso(iso); if (!d) return '';
    return `${terbilang(d.getDate())} (${d.getDate()}) ${BULAN[d.getMonth()]} ${terbilang(d.getFullYear())} (${d.getFullYear()})`;
  }
  /** "dua belas Mei seribu sembilan ratus sembilan puluh (12-05-1990)" — gaya komparisi */
  function tanggalLahirHuruf(iso) {
    const d = parseIso(iso); if (!d) return '';
    return `${terbilang(d.getDate())} ${BULAN[d.getMonth()]} ${terbilang(d.getFullYear())} (${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()})`;
  }
  const hariDari = (iso) => { const d = parseIso(iso); return d ? HARI[d.getDay()] : ''; };
  /** "10.30" -> "pukul 10.30 WIB (sepuluh lewat tiga puluh menit Waktu Indonesia Barat)" */
  function jamHuruf(hhmm, zona = 'WIB') {
    const m = /^(\d{1,2})[.:](\d{2})$/.exec(String(hhmm || '').trim()); if (!m) return '';
    const h = +m[1], mi = +m[2];
    const nama = { WIB: 'Waktu Indonesia Barat', WITA: 'Waktu Indonesia Tengah', WIT: 'Waktu Indonesia Timur' }[zona] || zona;
    return `${pad(h)}.${pad(mi)} ${zona} (${terbilang(h)}${mi ? ' lewat ' + terbilang(mi) + ' menit' : ''} ${nama})`;
  }
  function usia(lahirIso, padaIso) {
    const a = parseIso(lahirIso), b = parseIso(padaIso || isoDate()); if (!a || !b) return null;
    let u = b.getFullYear() - a.getFullYear();
    if (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate())) u--;
    return u;
  }

  /* ---------- NIK ---------- */
  /** NIK: PPKKCC DDMMYY SSSS; tanggal +40 untuk perempuan */
  function parseNik(nik) {
    const s = String(nik || '').replace(/\D/g, '');
    if (s.length !== 16) return { valid: false, reason: 'NIK harus 16 digit' };
    let dd = +s.slice(6, 8); const mm = +s.slice(8, 10), yy = +s.slice(10, 12);
    const female = dd > 40; if (female) dd -= 40;
    if (dd < 1 || dd > 31 || mm < 1 || mm > 12) return { valid: false, reason: 'Kode tanggal lahir di NIK tidak wajar' };
    const nowYY = new Date().getFullYear() % 100;
    const year = (yy > nowYY ? 1900 : 2000) + yy;
    return { valid: true, female, birth: `${year}-${pad(mm)}-${pad(dd)}`, prov: s.slice(0, 2), kab: s.slice(0, 4), kec: s.slice(0, 6) };
  }

  /* ---------- Baca teks hasil OCR KTP ---------- */
  const fixDigits = (s) => String(s).replace(/[Oo]/g, '0').replace(/[IlL|!]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8').replace(/Z/g, '2').replace(/[Gb]/g, '6').replace(/\?/g, '7');
  const clean = (s) => String(s || '').replace(/^[\s:;.=\-–]+/, '').replace(/\s{2,}/g, ' ').trim();
  function normDate(s) {
    const m = /(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{4})/.exec(fixDigits(s));
    return m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : '';
  }
  function parseKtpText(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const out = {};
    const take = (re) => {
      for (let i = 0; i < lines.length; i++) {
        const m = re.exec(lines[i]);
        if (m) { const v = clean(lines[i].slice(m.index + m[0].length)); return v || clean(lines[i + 1] || ''); }
      }
      return '';
    };
    for (const l of lines) {
      if (!out.provinsi && /PROVINSI/i.test(l)) out.provinsi = clean(l.replace(/.*PROVINSI/i, ''));
      if (!out.kabupaten && /^(KABUPATEN|KOTA)\b/i.test(l)) out.kabupaten = clean(l).toUpperCase();
    }
    // NIK: rangkaian 16 karakter mirip angka
    const nikLine = lines.find((l) => /N\s*[I1l]\s*K/i.test(l)) || '';
    const cand = (nikLine + ' ' + lines.join(' ')).match(/[0-9OoIlLSsBZbG?|!]{14,18}/g) || [];
    for (const c of cand) { const d = fixDigits(c).replace(/\D/g, ''); if (d.length === 16) { out.nik = d; break; } }
    out.nama = take(/^Nama\b/i).replace(/[^A-Za-z.,'\s-]/g, '').trim().toUpperCase();
    const ttl = take(/Tempat\s*\/?\s*Tgl\.?\s*Lahir|Tempat.?Tgl|Lahir/i);
    if (ttl) {
      const ix = ttl.search(/\d/);
      out.tempatLahir = clean(ix > 0 ? ttl.slice(0, ix) : ttl).replace(/[,.\s]+$/, '').toUpperCase();
      out.tglLahir = normDate(ttl);
    }
    const jk = take(/Jenis\s*Kelamin/i);
    if (/PEREMPUAN|WANITA/i.test(jk)) out.jk = 'P'; else if (/LAKI/i.test(jk)) out.jk = 'L';
    const gol = /Gol\.?\s*Darah\s*:?\s*([ABO]{1,2})/i.exec(lines.join(' ')); if (gol) out.golDarah = gol[1];
    out.alamat = take(/^Alamat\b/i).toUpperCase();
    const rtrw = take(/RT\s*\/?\s*RW/i);
    const r = /(\d{1,3})\s*\/\s*(\d{1,3})/.exec(fixDigits(rtrw)); if (r) { out.rt = pad(r[1], 3); out.rw = pad(r[2], 3); }
    out.kelurahan = take(/Kel\s*\/?\s*Desa|Kelurahan|Desa/i).toUpperCase();
    out.kecamatan = take(/Kecamatan/i).toUpperCase();
    const ag = take(/Agama/i).toUpperCase();
    const agm = ['ISLAM', 'KRISTEN', 'KATOLIK', 'KATHOLIK', 'HINDU', 'BUDDHA', 'BUDHA', 'KONGHUCU', 'KHONGHUCU'].find((a) => ag.includes(a));
    if (agm) out.agama = agm;
    const st = take(/Status\s*Perkawinan|Perkawinan/i).toUpperCase();
    out.statusKawin = /BELUM/.test(st) ? 'BELUM KAWIN' : /CERAI\s*MATI/.test(st) ? 'CERAI MATI' : /CERAI/.test(st) ? 'CERAI HIDUP' : /KAWIN/.test(st) ? 'KAWIN' : '';
    out.pekerjaan = take(/Pekerjaan/i).toUpperCase();
    const wn = take(/Kewarganegaraan/i).toUpperCase(); out.kewarganegaraan = /WNA/.test(wn) ? 'WNA' : 'WNI';
    for (const k of Object.keys(out)) if (out[k] === '') delete out[k];
    return out;
  }
  /** NPWP 15/16 digit dari teks */
  function parseNpwpText(text) {
    const m = String(text || '').match(/(\d{2}[.\s]?\d{3}[.\s]?\d{3}[.\s]?\d[-\s]?\d{3}[.\s]?\d{3}|\d{16})/);
    return m ? { npwp: m[1].replace(/\s/g, '') } : {};
  }

  /** Cek silang data orang; kembalikan daftar peringatan (string) */
  function checkPerson(p) {
    const w = [];
    if (!p.nama) w.push('Nama belum diisi');
    if (p.jenis !== 'badan') {
      const n = parseNik(p.nik);
      if (!p.nik) w.push('NIK belum diisi');
      else if (!n.valid) w.push(n.reason);
      else {
        if (p.tglLahir && n.birth !== p.tglLahir) w.push(`Tanggal lahir (${fmtDate(p.tglLahir)}) tidak cocok dengan NIK (${fmtDate(n.birth)})`);
        if (p.jk && (p.jk === 'P') !== n.female) w.push('Jenis kelamin tidak cocok dengan NIK');
      }
      if (p.tglLahir) { const u = usia(p.tglLahir); if (u != null && u < 18) w.push(`Usia ${u} tahun — belum dewasa menurut UUJN (minimal 18 tahun atau sudah menikah)`); }
      if (p.kk && String(p.kk).replace(/\D/g, '').length !== 16) w.push('Nomor KK harus 16 digit');
    }
    return w;
  }

  /* ---------- Penyebutan pihak dalam akta ---------- */
  const titleCase = (s) => String(s || '').toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  function sebutan(p) {
    if (p.jenis === 'badan') return '';
    if (p.jk === 'P') return /BELUM/i.test(p.statusKawin || '') ? 'Nona' : 'Nyonya';
    return 'Tuan';
  }
  function alamatLengkap(p) {
    if (p.jenis === 'badan') return p.alamat || '';
    const parts = [];
    if (p.kabupaten) parts.push(titleCase(p.kabupaten));
    if (p.alamat) parts.push(titleCase(p.alamat));
    if (p.rt || p.rw) parts.push(`Rukun Tetangga ${p.rt || '-'}, Rukun Warga ${p.rw || '-'}`);
    if (p.kelurahan) parts.push(`${/^KEL/i.test(p.kabupaten || '') || /KOTA/i.test(p.kabupaten || '') ? 'Kelurahan' : 'Desa/Kelurahan'} ${titleCase(p.kelurahan)}`);
    if (p.kecamatan) parts.push(`Kecamatan ${titleCase(p.kecamatan)}`);
    return parts.join(', ');
  }
  /** Komparisi standar: identitas penghadap dalam satu kalimat */
  function komparisi(p) {
    if (!p) return '';
    if (p.jenis === 'badan') {
      return `${(p.nama || '').toUpperCase()}, berkedudukan di ${p.kedudukan || '-'}, yang anggaran dasarnya dimuat dalam akta tanggal ${fmtDateLong(p.aktaTgl) || '-'} Nomor ${p.aktaNo || '-'}, dibuat di hadapan ${p.aktaNotaris || '-'}, Notaris, yang telah mendapat pengesahan/persetujuan berdasarkan Keputusan Menteri Hukum Republik Indonesia Nomor ${p.skNo || '-'}`;
    }
    const wn = p.kewarganegaraan === 'WNA' ? 'Warga Negara Asing' : 'Warga Negara Indonesia';
    return `${sebutan(p)} ${(p.nama || '').toUpperCase()}, lahir di ${titleCase(p.tempatLahir || '-')}, pada tanggal ${tanggalLahirHuruf(p.tglLahir) || '-'}, ${wn}, ${titleCase(p.pekerjaan || '-')}, bertempat tinggal di ${alamatLengkap(p) || '-'}, pemegang Kartu Tanda Penduduk dengan Nomor Induk Kependudukan ${p.nik || '-'}`;
  }
  function personVars(p, aktaTgl) {
    if (!p) return {};
    return {
      nama: (p.nama || '').toUpperCase(), sebutan: sebutan(p), nik: p.nik || '', kk: p.kk || '', npwp: p.npwp || '',
      tempat_lahir: titleCase(p.tempatLahir), tgl_lahir: fmtDateLong(p.tglLahir), tgl_lahir_huruf: tanggalLahirHuruf(p.tglLahir),
      usia: usia(p.tglLahir, aktaTgl) ?? '', pekerjaan: titleCase(p.pekerjaan), alamat_lengkap: alamatLengkap(p), agama: titleCase(p.agama),
      status_kawin: titleCase(p.statusKawin), menikah: /^KAWIN/i.test(p.statusKawin || '') ? '1' : '', perempuan: p.jk === 'P' ? '1' : '',
      kewarganegaraan: p.kewarganegaraan === 'WNA' ? 'Warga Negara Asing' : 'Warga Negara Indonesia',
      komparisi: komparisi(p), kedudukan: p.kedudukan || '', telepon: p.telepon || '',
    };
  }

  /* ---------- Template akta ----------
     {{penjual.nama}} · {{harga}} · {{harga_huruf}} (otomatis terbilang) ·
     {{#each penjual}}...{{this.komparisi}}...{{/each}} · {{#if penjual.menikah}}...{{else}}...{{/if}} */
  function lookup(ctx, path) {
    let v = ctx;
    for (const k of path.split('.')) { if (v == null) return undefined; v = Array.isArray(v) && isNaN(k) ? (v[0] || {})[k] : v[k]; }
    return v;
  }
  function resolveVar(ctx, path) {
    let v = lookup(ctx, path);
    if (v === undefined && /_huruf$/.test(path)) {
      const base = lookup(ctx, path.replace(/_huruf$/, ''));
      if (base != null && base !== '') {
        const n = parseNum(base);
        return /harga|nilai|modal|uang|sewa|biaya|jumlah|rp/i.test(path) ? rupiahHuruf(n) : terbilang(n);
      }
    }
    if (Array.isArray(v)) return v.map((x) => (typeof x === 'object' ? x.nama : x)).join(', ');
    return v;
  }
  function renderTemplate(tpl, ctx, missing = new Set()) {
    let s = String(tpl || '');
    // each (tidak bersarang)
    s = s.replace(/\{\{#each\s+([\w.]+)\}\}\n?([\s\S]*?)\{\{\/each\}\}\n?/g, (m, key, body) => {
      const arr = lookup(ctx, key);
      const list = Array.isArray(arr) ? arr : arr ? [arr] : [];
      if (!list.length) return '';
      return list.map((item, i) => renderTemplate(body, Object.assign({}, ctx, { this: item, no: i + 1, no_huruf: terbilang(i + 1), terakhir: i === list.length - 1 ? '1' : '' }), missing)).join('');
    });
    // if / else (boleh bersarang sederhana: diproses dari dalam)
    let prev;
    do {
      prev = s;
      s = s.replace(/\{\{#if\s+(!?)([\w.]+)\}\}((?:(?!\{\{#if)[\s\S])*?)\{\{\/if\}\}/, (m, neg, key, body) => {
        const [yes, no = ''] = body.split('{{else}}');
        let v = lookup(ctx, key); if (Array.isArray(v)) v = v.length > 1 ? '1' : '';
        const truthy = !!v && v !== '0';
        return (neg ? !truthy : truthy) ? yes : no;
      });
    } while (s !== prev);
    s = s.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, key) => {
      const v = resolveVar(ctx, key);
      if (v == null || v === '') { missing.add(key); return '[' + key + ']'; }
      return String(v);
    });
    return s;
  }
  function buildContext({ akta, berkas, kantor, pihakByRole, fields }) {
    const ctx = Object.assign({}, fields || {});
    const tgl = (akta && akta.tanggal) || isoDate();
    for (const [role, list] of Object.entries(pihakByRole || {})) ctx[role] = list.map((p) => personVars(p, tgl));
    ctx.akta = {
      nomor: (akta && akta.nomor) || '___', tanggal: fmtDateLong(tgl), tanggal_huruf: tanggalHuruf(tgl), hari: hariDari(tgl),
      jam: (akta && akta.jam) || '', jam_huruf: jamHuruf(akta && akta.jam, (kantor && kantor.zona) || 'WIB'), judul: (akta && akta.judul) || '',
    };
    ctx.notaris = { nama: (kantor && kantor.namaNotaris) || '', gelar: (kantor && kantor.gelar) || '', kedudukan: (kantor && kantor.kedudukan) || '', wilayah: (kantor && kantor.wilayah) || '', alamat: (kantor && kantor.alamat) || '' };
    ctx.berkas = { nomor: (berkas && berkas.nomor) || '', judul: (berkas && berkas.judul) || '' };
    return ctx;
  }

  /* ---------- Penomoran ---------- */
  /** Akta notaris: nomor urut per bulan (mulai 1 tiap bulan). Akta PPAT: urut per tahun, format "n/tahun". */
  function nextAktaNumber(aktas, jenis, tanggal) {
    const ym = String(tanggal).slice(0, 7), y = String(tanggal).slice(0, 4);
    const final = aktas.filter((a) => !a.deleted && a.nomorUrut && (a.status === 'final' || a.status === 'batal'));
    if (jenis === 'ppat') {
      const n = final.filter((a) => a.kategori === 'ppat' && String(a.tanggal).slice(0, 4) === y).reduce((m, a) => Math.max(m, a.nomorUrut), 0) + 1;
      return { nomorUrut: n, nomor: `${n}/${y}` };
    }
    const n = final.filter((a) => a.kategori !== 'ppat' && String(a.tanggal).slice(0, 7) === ym).reduce((m, a) => Math.max(m, a.nomorUrut), 0) + 1;
    return { nomorUrut: n, nomor: String(n) };
  }
  /** Nomor urut repertorium: berurutan dalam satu tahun berdasarkan tanggal lalu nomor */
  function repertorium(aktas, tahun) {
    const list = aktas.filter((a) => !a.deleted && a.kategori !== 'ppat' && a.nomorUrut && (a.status === 'final' || a.status === 'batal') && String(a.tanggal).slice(0, 4) === String(tahun))
      .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)) || a.nomorUrut - b.nomorUrut || (a.finalAt || 0) - (b.finalAt || 0));
    return list.map((a, i) => Object.assign({}, a, { noRep: i + 1 }));
  }
  function nextBerkasNumber(berkas, tanggal) {
    const y = String(tanggal).slice(0, 4);
    const n = berkas.filter((b) => !b.deleted && String(b.nomor || '').endsWith('/' + y)).reduce((m, b) => Math.max(m, parseInt(b.nomor, 10) || 0), 0) + 1;
    return `${pad(n, 3)}/${y}`;
  }

  /* ---------- Jenis layanan, tahap, checklist ---------- */
  const STAGES = [
    { id: 'masuk', label: 'Masuk' },
    { id: 'dokumen', label: 'Kelengkapan dokumen' },
    { id: 'draf', label: 'Draf akta' },
    { id: 'review', label: 'Review notaris' },
    { id: 'ttd', label: 'Tanda tangan' },
    { id: 'instansi', label: 'Proses instansi' },
    { id: 'selesai', label: 'Selesai / serah klien' },
  ];
  const DOK = {
    ktp: 'KTP semua pihak', kk: 'Kartu Keluarga', npwp: 'NPWP', nikah: 'Akta/buku nikah', pasangan: 'Persetujuan suami/istri',
    sertifikat: 'Sertifikat asli', pbb: 'SPPT PBB 5 tahun terakhir + STTS', imb: 'PBG/IMB (jika ada bangunan)',
    ad: 'Akta pendirian & perubahan badan hukum', sk: 'SK Kemenkum', kuasa: 'Surat kuasa (jika diwakili)',
    waris: 'Surat keterangan waris', kematian: 'Akta kematian pewaris', domisili: 'Surat keterangan domisili usaha', namaBadan: 'Usulan 3 nama badan usaha',
    modal: 'Rincian modal & susunan pengurus', perjanjian: 'Draf/kesepakatan para pihak', foto: 'Pas foto pihak (opsional)',
  };
  const LAYANAN = [
    { id: 'ajb', label: 'Akta Jual Beli (PPAT)', kategori: 'ppat', dok: ['ktp', 'kk', 'npwp', 'nikah', 'pasangan', 'sertifikat', 'pbb', 'imb'], ppat: true, template: 'ajb' },
    { id: 'hibah', label: 'Akta Hibah (PPAT)', kategori: 'ppat', dok: ['ktp', 'kk', 'npwp', 'pasangan', 'sertifikat', 'pbb'], ppat: true },
    { id: 'aphb', label: 'Akta Pembagian Hak Bersama (PPAT)', kategori: 'ppat', dok: ['ktp', 'kk', 'npwp', 'waris', 'kematian', 'sertifikat', 'pbb'], ppat: true },
    { id: 'apht', label: 'APHT / SKMHT (PPAT)', kategori: 'ppat', dok: ['ktp', 'kk', 'npwp', 'pasangan', 'sertifikat', 'pbb'], ppat: true },
    { id: 'ppjb', label: 'Perjanjian Pengikatan Jual Beli', kategori: 'notaris', dok: ['ktp', 'kk', 'npwp', 'nikah', 'pasangan', 'sertifikat', 'pbb'], template: 'ppjb' },
    { id: 'kuasa', label: 'Kuasa Menjual', kategori: 'notaris', dok: ['ktp', 'kk', 'pasangan', 'sertifikat'], template: 'kuasa' },
    { id: 'sewa', label: 'Perjanjian Sewa Menyewa', kategori: 'notaris', dok: ['ktp', 'npwp', 'sertifikat', 'perjanjian'], template: 'sewa' },
    { id: 'cv', label: 'Pendirian CV', kategori: 'notaris', dok: ['ktp', 'npwp', 'namaBadan', 'modal', 'domisili'], ahu: true, template: 'cv' },
    { id: 'pt', label: 'Pendirian PT', kategori: 'notaris', dok: ['ktp', 'npwp', 'namaBadan', 'modal', 'domisili'], ahu: true },
    { id: 'perubahan', label: 'Perubahan Anggaran Dasar / Data', kategori: 'notaris', dok: ['ad', 'sk', 'ktp', 'npwp'], ahu: true },
    { id: 'waris', label: 'Keterangan Hak Waris / Wasiat', kategori: 'notaris', dok: ['ktp', 'kk', 'kematian', 'nikah'] },
    { id: 'legalisasi', label: 'Legalisasi / Waarmerking', kategori: 'notaris', dok: ['ktp', 'perjanjian'] },
    { id: 'lain', label: 'Akta lainnya', kategori: 'notaris', dok: ['ktp', 'perjanjian'] },
  ];
  const layanan = (id) => LAYANAN.find((l) => l.id === id) || LAYANAN[LAYANAN.length - 1];
  const PPAT_STEPS = [
    { id: 'cek', label: 'Pengecekan sertifikat', instansi: 'BPN' },
    { id: 'zona', label: 'Validasi PBB / ZNT', instansi: 'Bapenda' },
    { id: 'bphtb', label: 'Validasi BPHTB', instansi: 'Bapenda' },
    { id: 'pph', label: 'Validasi PPh penjual', instansi: 'KPP' },
    { id: 'ttd', label: 'Penandatanganan akta', instansi: 'Kantor' },
    { id: 'daftar', label: 'Pendaftaran / balik nama', instansi: 'BPN' },
    { id: 'serah', label: 'Sertifikat diserahkan', instansi: 'Kantor' },
  ];
  const ROLES = {
    notaris: { label: 'Notaris / PPAT', can: ['*'] },
    akta: { label: 'Staf akta', can: ['dash', 'berkas', 'pihak', 'akta', 'protokol', 'ppat.view'] },
    ppat: { label: 'Staf PPAT', can: ['dash', 'berkas', 'pihak', 'akta', 'ppat', 'protokol'] },
    keuangan: { label: 'Keuangan', can: ['dash', 'berkas'] },
  };
  const can = (user, perm) => !!user && (ROLES[user.peran] || { can: [] }).can.some((c) => c === '*' || c === perm || perm.startsWith(c + '.'));

  /* ---------- Sinkron: gabung per id, updatedAt terbaru menang ---------- */
  function mergeRecords(local, remote) {
    const L = new Map(local.map((r) => [r.id, r])), R = new Map(remote.map((r) => [r.id, r]));
    const out = []; let toLocal = 0, toRemote = 0;
    for (const id of new Set([...L.keys(), ...R.keys()])) {
      const l = L.get(id), r = R.get(id);
      if (l && !r) { out.push(l); toRemote++; }
      else if (r && !l) { out.push(r); toLocal++; }
      else if ((r.updatedAt || 0) > (l.updatedAt || 0)) { out.push(r); toLocal++; }
      else if ((l.updatedAt || 0) > (r.updatedAt || 0)) { out.push(l); toRemote++; }
      else out.push(l);
    }
    return { records: out, toLocal, toRemote };
  }

  return {
    BULAN, BLN, HARI, pad, uid, isoDate, parseIso, fmtDate, fmtDateLong, daysBetween, fmtRp, parseNum,
    terbilang, rupiahHuruf, tanggalHuruf, tanggalLahirHuruf, hariDari, jamHuruf, usia,
    parseNik, parseKtpText, parseNpwpText, checkPerson, titleCase, sebutan, alamatLengkap, komparisi, personVars,
    renderTemplate, buildContext, nextAktaNumber, repertorium, nextBerkasNumber,
    STAGES, DOK, LAYANAN, layanan, PPAT_STEPS, ROLES, can, mergeRecords,
  };
});
