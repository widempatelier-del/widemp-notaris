/* Pembaca dokumen di perangkat (Tesseract.js, bahasa Indonesia).
   Pustaka & data bahasa ikut di folder lib/ sehingga bisa dipakai tanpa internet. Foto tidak dikirim ke mana pun. */
(function () {
  'use strict';
  const BASE = new URL('lib/', document.baseURI).href;
  const LIB = BASE + 'tesseract.min.js';
  let libP = null, workerP = null;
  function loadLib() {
    if (window.Tesseract) return Promise.resolve();
    if (libP) return libP;
    libP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = LIB; s.async = true;
      s.onload = () => res(); s.onerror = () => { libP = null; rej(new Error('Pembaca dokumen gagal dimuat (folder lib/ tidak lengkap)')); };
      document.head.appendChild(s);
    });
    return libP;
  }
  async function worker(onProgress) {
    await loadLib();
    if (!workerP) workerP = window.Tesseract.createWorker('ind', 1, { workerPath: BASE + 'worker.min.js', corePath: BASE + 'tesseract-core-lstm.js', langPath: BASE, gzip: true, workerBlobURL: false, logger: (m) => onProgress && m.status === 'recognizing text' && onProgress(m.progress) });
    return workerP;
  }
  function loadImage(file) {
    return new Promise((res, rej) => { const url = URL.createObjectURL(file); const im = new Image(); im.onload = () => { URL.revokeObjectURL(url); res(im); }; im.onerror = () => rej(new Error('Gambar tidak bisa dibaca')); im.src = url; });
  }
  /** Perkecil gambar untuk disimpan (JPEG), kembalikan Blob */
  async function compress(file, maxW = 1400, q = 0.72) {
    if (!/^image\//.test(file.type)) return file;
    const im = await loadImage(file);
    const s = Math.min(1, maxW / Math.max(im.width, im.height));
    const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', q));
  }
  /** Siapkan gambar untuk OCR: lebar ~1800px, abu-abu, kontras dinaikkan */
  async function prep(file) {
    const im = await loadImage(file);
    const s = 1800 / Math.max(im.width, im.height);
    const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      let y = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      y = Math.max(0, Math.min(255, (y - 128) * 1.6 + 140));
      p[i] = p[i + 1] = p[i + 2] = y;
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  async function read(file, onProgress) {
    if (!/^image\//.test(file.type)) throw new Error('Pembaca otomatis hanya untuk foto/gambar (JPG/PNG)');
    const w = await worker(onProgress);
    const r = await w.recognize(await prep(file));
    return r.data.text || '';
  }
  window.Ocr = { read, compress };
})();
