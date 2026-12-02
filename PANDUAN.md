# Widemp Notaris — Panduan Pemasangan (Fase 1)

Isi Fase 1:
- Kantor terenkripsi dengan kode pemulihan
- Pengguna dan peran (notaris, staf akta, staf PPAT, keuangan), masuk dengan PIN, kunci otomatis
- Berkas: papan per tahap, checklist dokumen, lampiran, riwayat
- Data pihak dengan baca KTP otomatis **offline**, plus cek silang NIK, tanggal lahir, dan jenis kelamin
- 5 template akta, isi otomatis dari data pihak, ekspor Word (kertas F4)
- Alur review notaris → setujui → nomor akta otomatis (notaris: per bulan; PPAT: per tahun)
- Repertorium, klapper, dan daftar akta PPAT (cetak / CSV untuk Excel)
- Tracking PPAT per instansi, dasbor, pengingat laporan bulanan, log audit
- Sinkron Google Drive (terenkripsi) dan file cadangan

Invoice, kwitansi, dan keuangan menyusul di Fase 2.

---

## Langkah 1 — Hosting di GitHub Pages

1. Di akun GitHub (mis. `widempatelier-del`), buat repository baru bernama **`widemp-notaris`**, pilih **Public**.
2. Unggah **semua file dan folder** dari zip ini, **termasuk folder `lib/`** (berisi pembaca KTP offline ±9 MB).
3. Buka **Settings → Pages**, lalu pilih *Deploy from a branch* → **main** → **/(root)** → **Save**.
4. Setelah 1–2 menit, aplikasi bisa dibuka di `https://widempatelier-del.github.io/widemp-notaris/`

> Repository hanya berisi **kode**. Data kantor notaris tidak pernah masuk ke GitHub.

## Langkah 2 — Client ID Google (untuk sinkron antarperangkat)

Jika sudah punya Client ID untuk Widemp Keuangan dengan origin `https://widempatelier-del.github.io`, Client ID itu **bisa dipakai juga** karena origin-nya sama.

Jika belum punya:
1. Buka https://console.cloud.google.com, buat proyek, lalu aktifkan **Google Drive API**.
2. Buka **Google Auth Platform**: pilih *External*, lalu tambahkan email Google kantor notaris di **Test users**.
3. Buka **Clients → Create client → Web application**, lalu tambahkan **Authorized JavaScript origins**: `https://widempatelier-del.github.io`
4. Salin Client ID-nya.

> Izin yang diminta hanya `drive.file`: aplikasi hanya bisa melihat file yang dibuatnya sendiri.
> Untuk dijual ke banyak kantor, tambahkan email Google tiap kantor di *Test users* (maksimal 100). Bisa juga ajukan verifikasi aplikasi ke Google supaya batas itu hilang.

## Langkah 3 — Perangkat pertama (komputer notaris)

1. Buka alamat aplikasi, lalu pilih **Buat kantor baru**.
2. Isi data notaris, **kata sandi kantor** (min. 8 karakter), dan **PIN** notaris.
3. **Cetak kode pemulihan** dan simpan di brankas. Tanpa kata sandi dan tanpa kode ini, data tidak bisa dibuka oleh siapa pun.
4. Buka **Pengaturan → Profil kantor**, lalu isi saksi tetap, SK, dan data lain.
5. Buka **Pengaturan → Pengguna & peran**, lalu tambahkan staf beserta PIN awalnya.
6. Buka **Pengaturan → Sinkron Drive**, tempel Client ID, lalu klik **Hubungkan**. Gunakan **akun Google kantor**.

## Langkah 4 — Perangkat lain (PC staf, HP notaris)

1. Buka alamat aplikasi, lalu pilih **Gabung kantor yang sudah ada**.
2. Isi Client ID yang sama, lalu login dengan **akun Google kantor yang sama**.
3. Masukkan **kata sandi kantor**. Centang "Ingat di perangkat ini" supaya selanjutnya cukup memakai PIN.
4. Staf memilih namanya, lalu masuk dengan PIN.

Untuk memasang sebagai aplikasi:

| Perangkat | Cara |
|---|---|
| Windows (Chrome/Edge) | Klik ikon **Install** di kolom alamat |
| Android (Chrome) | Menu ⋮ → **Install app** |
| iPhone (Safari) | Tombol **Bagikan** → **Tambah ke Layar Utama** |

---

## Cara kerja data

- Semua data tersimpan **terenkripsi** di perangkat, lalu dikirim ke Drive (folder **Widemp Notaris**) bila online. File di Drive juga terenkripsi.
- Saat offline aplikasi tetap bisa dipakai, termasuk baca KTP. Perubahan terkirim saat internet kembali.
- Bila dua perangkat mengubah **data yang sama**, perubahan terakhir yang dipakai.
- **Staf berhenti**: di Pengaturan → Pengguna, hilangkan centang "Aktif". Di perangkat mana pun, ia tidak bisa masuk lagi setelah sinkron.
- **Cadangan**: Pengaturan → Keamanan & cadangan → *Unduh cadangan (.wnx)*. Simpan berkala di flashdisk atau hard disk kantor.

## Batasan Fase 1

- Baca KTP berjalan di perangkat. Hasil terbaik didapat dari foto tegak, terang, dan tidak silau. Selalu periksa kolom yang ditandai kuning.
- Template AJB/APHB/APHT harus mengikuti blanko resmi BPN. Template bawaan AJB baru berupa draf dan bagian pasal-pasalnya perlu disalin dari format kantor.
- Format repertorium dan laporan mengikuti bentuk umum. Jika MPD/BPN setempat meminta format lain, kirimkan contohnya.
- Minuta tetap dibuat, dibacakan, dan ditandatangani secara fisik. Aplikasi ini hanya alat bantu administrasi.
