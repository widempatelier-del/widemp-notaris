/* Template akta bawaan. Notaris bisa menyalin & mengubahnya di menu Template.
   Variabel: {{peran.field}}, {{#each peran}}..{{this.field}}..{{/each}}, {{#if x}}..{{else}}..{{/if}},
   angka otomatis jadi huruf dengan akhiran _huruf, mis. {{harga_huruf}}. Baris diawali "# " = judul tengah tebal. */
(function (root) {
  'use strict';
  const PEMBUKA = `Nomor : {{akta.nomor}}.

Pada hari ini, {{akta.hari}}, tanggal {{akta.tanggal_huruf}}, pukul {{akta.jam_huruf}}.
Berhadapan dengan saya, {{notaris.nama}}, {{notaris.gelar}}, Notaris di {{notaris.kedudukan}}, dengan dihadiri oleh saksi-saksi yang saya, Notaris, kenal dan akan disebutkan pada bagian akhir akta ini:`;

  const PENUTUP = `Para penghadap telah dikenal oleh saya, Notaris, dari identitasnya yang diperlihatkan kepada saya, Notaris.

DEMIKIANLAH AKTA INI
Dibuat sebagai minuta dan dilangsungkan di {{notaris.kedudukan}}, pada hari dan tanggal serta jam sebagaimana disebutkan pada bagian awal akta ini, dengan dihadiri oleh:
1. {{saksi1}}, pegawai kantor Notaris, bertempat tinggal di {{notaris.kedudukan}};
2. {{saksi2}}, pegawai kantor Notaris, bertempat tinggal di {{notaris.kedudukan}};
keduanya sebagai saksi-saksi.
Segera setelah akta ini dibacakan oleh saya, Notaris, kepada para penghadap dan saksi-saksi, maka akta ini ditandatangani oleh para penghadap, saksi-saksi dan saya, Notaris.
Dilangsungkan tanpa perubahan.
Minuta akta ini telah ditandatangani dengan sempurna.`;

  const SAKSI = [
    { key: 'saksi1', label: 'Saksi 1 (nama lengkap)' },
    { key: 'saksi2', label: 'Saksi 2 (nama lengkap)' },
  ];
  const OBJEK = [
    { key: 'objek.jenis_hak', label: 'Jenis hak (Hak Milik/HGB)', def: 'Hak Milik' },
    { key: 'objek.nomor_hak', label: 'Nomor hak / sertifikat' },
    { key: 'objek.desa', label: 'Desa/Kelurahan objek' },
    { key: 'objek.kecamatan', label: 'Kecamatan objek' },
    { key: 'objek.kabupaten', label: 'Kabupaten/Kota objek' },
    { key: 'objek.surat_ukur', label: 'Surat Ukur (nomor & tanggal)' },
    { key: 'objek.luas', label: 'Luas tanah (m²)', type: 'number' },
    { key: 'objek.nib', label: 'NIB' },
    { key: 'objek.nop', label: 'NOP PBB' },
    { key: 'objek.atas_nama', label: 'Tercatat atas nama' },
    { key: 'objek.letak', label: 'Letak / alamat objek' },
  ];

  const T = [
    {
      id: 'ppjb', nama: 'Perjanjian Pengikatan Jual Beli', layanan: 'ppjb', kategori: 'notaris',
      roles: [{ key: 'penjual', label: 'Pihak Penjual' }, { key: 'pembeli', label: 'Pihak Pembeli' }, { key: 'pasangan_penjual', label: 'Pasangan Penjual (persetujuan)', optional: true }],
      fields: OBJEK.concat([
        { key: 'harga', label: 'Harga jual (Rp)', type: 'money' },
        { key: 'uang_muka', label: 'Uang muka dibayar (Rp)', type: 'money' },
        { key: 'sisa', label: 'Sisa pembayaran (Rp)', type: 'money' },
        { key: 'batas_lunas', label: 'Batas pelunasan (tanggal, huruf)' },
      ], SAKSI),
      body: `# PERJANJIAN PENGIKATAN JUAL BELI
${PEMBUKA}
{{#each penjual}}
{{no}}. {{this.komparisi}};
{{/each}}
{{#if pasangan_penjual}}- Menurut keterangannya dalam hal ini bertindak dengan persetujuan dari isteri/suaminya, yaitu {{#each pasangan_penjual}}{{this.komparisi}}{{/each}}, yang turut hadir di hadapan saya, Notaris, dan turut menandatangani akta ini;
{{/if}}- untuk selanjutnya disebut "PIHAK PERTAMA" atau "PENJUAL".
{{#each pembeli}}
{{no}}. {{this.komparisi}};
{{/each}}
- untuk selanjutnya disebut "PIHAK KEDUA" atau "PEMBELI".
Para penghadap menerangkan terlebih dahulu bahwa PIHAK PERTAMA adalah pemilik sah atas sebidang tanah {{objek.jenis_hak}} Nomor {{objek.nomor_hak}}/{{objek.desa}}, terletak di Desa/Kelurahan {{objek.desa}}, Kecamatan {{objek.kecamatan}}, {{objek.kabupaten}}, sebagaimana diuraikan dalam Surat Ukur {{objek.surat_ukur}}, seluas {{objek.luas}} m² ({{objek.luas_huruf}} meter persegi), dengan Nomor Identifikasi Bidang Tanah (NIB) {{objek.nib}}, tercatat atas nama {{objek.atas_nama}}, setempat dikenal sebagai {{objek.letak}}, dengan Nomor Objek Pajak (NOP) {{objek.nop}}.
Selanjutnya para penghadap menerangkan bahwa PIHAK PERTAMA berjanji dan mengikatkan diri untuk menjual kepada PIHAK KEDUA, dan PIHAK KEDUA berjanji dan mengikatkan diri untuk membeli dari PIHAK PERTAMA, tanah tersebut di atas dengan syarat-syarat dan ketentuan sebagai berikut:
# Pasal 1
Harga jual beli atas tanah tersebut disepakati sebesar {{harga}} ({{harga_huruf}}).
# Pasal 2
PIHAK KEDUA telah membayar uang muka sebesar {{uang_muka}} ({{uang_muka_huruf}}) kepada PIHAK PERTAMA, dan akta ini berlaku pula sebagai tanda penerimaan (kwitansi) yang sah atas pembayaran tersebut. Sisa pembayaran sebesar {{sisa}} ({{sisa_huruf}}) akan dibayar paling lambat tanggal {{batas_lunas}}.
# Pasal 3
Setelah harga dibayar lunas, PIHAK PERTAMA wajib menghadap Pejabat Pembuat Akta Tanah yang berwenang untuk menandatangani Akta Jual Beli atas tanah tersebut.
# Pasal 4
PIHAK PERTAMA menjamin bahwa tanah tersebut tidak dalam sengketa, tidak dijaminkan, dan tidak dalam sitaan.
# Pasal 5
Mengenai perjanjian ini dan segala akibatnya, para pihak memilih tempat kedudukan hukum yang umum dan tetap di Kepaniteraan Pengadilan Negeri {{objek.kabupaten}}.
${PENUTUP}`,
    },
    {
      id: 'kuasa', nama: 'Kuasa Menjual', layanan: 'kuasa', kategori: 'notaris',
      roles: [{ key: 'pemberi', label: 'Pemberi Kuasa' }, { key: 'penerima', label: 'Penerima Kuasa' }, { key: 'pasangan_pemberi', label: 'Pasangan Pemberi Kuasa', optional: true }],
      fields: OBJEK.concat([{ key: 'harga_minimal', label: 'Harga minimal (Rp, opsional)', type: 'money' }], SAKSI),
      body: `# KUASA MENJUAL
${PEMBUKA}
{{#each pemberi}}
{{no}}. {{this.komparisi}};
{{/each}}
{{#if pasangan_pemberi}}- dalam hal ini bertindak dengan persetujuan isteri/suaminya, {{#each pasangan_pemberi}}{{this.komparisi}}{{/each}};
{{/if}}- untuk selanjutnya disebut "PEMBERI KUASA".
Penghadap menerangkan dengan akta ini memberi kuasa kepada:
{{#each penerima}}
{{no}}. {{this.komparisi}};
{{/each}}
- untuk selanjutnya disebut "PENERIMA KUASA".
# KHUSUS
Untuk dan atas nama PEMBERI KUASA menjual, melepaskan, atau dengan cara lain mengalihkan hak kepada siapa pun juga, termasuk kepada PENERIMA KUASA sendiri, atas sebidang tanah {{objek.jenis_hak}} Nomor {{objek.nomor_hak}}/{{objek.desa}}, terletak di Desa/Kelurahan {{objek.desa}}, Kecamatan {{objek.kecamatan}}, {{objek.kabupaten}}, seluas {{objek.luas}} m² ({{objek.luas_huruf}} meter persegi), NIB {{objek.nib}}, tercatat atas nama {{objek.atas_nama}}{{#if harga_minimal}}, dengan harga tidak kurang dari {{harga_minimal}} ({{harga_minimal_huruf}}){{/if}}.
Untuk keperluan tersebut PENERIMA KUASA dikuasakan menghadap pejabat dan instansi yang berwenang, menandatangani akta jual beli dan surat-surat lain, menerima harga penjualan dan memberikan tanda terimanya, serta melakukan segala tindakan yang diperlukan, tidak ada yang dikecualikan.
Kuasa ini diberikan dengan hak substitusi dan tidak dapat ditarik kembali serta tidak berakhir karena sebab-sebab sebagaimana dimaksud dalam Pasal 1813 Kitab Undang-Undang Hukum Perdata.
${PENUTUP}`,
    },
    {
      id: 'sewa', nama: 'Perjanjian Sewa Menyewa', layanan: 'sewa', kategori: 'notaris',
      roles: [{ key: 'pemilik', label: 'Pihak Yang Menyewakan' }, { key: 'penyewa', label: 'Pihak Penyewa' }],
      fields: [
        { key: 'objek.uraian', label: 'Uraian objek sewa (bangunan/ruko/tanah)' },
        { key: 'objek.letak', label: 'Letak / alamat objek' },
        { key: 'objek.bukti_hak', label: 'Bukti hak (mis. SHM No. ...)' },
        { key: 'jangka', label: 'Jangka waktu (tahun)', type: 'number' },
        { key: 'mulai', label: 'Mulai sewa (tanggal, huruf)' },
        { key: 'berakhir', label: 'Berakhir sewa (tanggal, huruf)' },
        { key: 'harga_sewa', label: 'Harga sewa seluruhnya (Rp)', type: 'money' },
        { key: 'cara_bayar', label: 'Cara pembayaran', def: 'dibayar lunas pada saat penandatanganan akta ini' },
      ].concat(SAKSI),
      body: `# PERJANJIAN SEWA MENYEWA
${PEMBUKA}
{{#each pemilik}}
{{no}}. {{this.komparisi}};
{{/each}}
- untuk selanjutnya disebut "PIHAK PERTAMA" atau "YANG MENYEWAKAN".
{{#each penyewa}}
{{no}}. {{this.komparisi}};
{{/each}}
- untuk selanjutnya disebut "PIHAK KEDUA" atau "PENYEWA".
Para penghadap menerangkan bahwa PIHAK PERTAMA menyewakan kepada PIHAK KEDUA, dan PIHAK KEDUA menyewa dari PIHAK PERTAMA, {{objek.uraian}}, terletak di {{objek.letak}}, berdasarkan {{objek.bukti_hak}}, dengan ketentuan sebagai berikut:
# Pasal 1 — Jangka Waktu
Sewa menyewa ini berlangsung selama {{jangka}} ({{jangka_huruf}}) tahun, terhitung mulai tanggal {{mulai}} dan berakhir pada tanggal {{berakhir}}.
# Pasal 2 — Harga Sewa
Harga sewa untuk seluruh jangka waktu tersebut adalah sebesar {{harga_sewa}} ({{harga_sewa_huruf}}), {{cara_bayar}}.
# Pasal 3 — Pemakaian
PIHAK KEDUA wajib memakai objek sewa dengan baik, tidak mengubah konstruksi tanpa izin tertulis PIHAK PERTAMA, dan tidak menyewakan kembali kepada pihak lain.
# Pasal 4 — Biaya
Biaya listrik, air, telepon dan keamanan selama masa sewa ditanggung oleh PIHAK KEDUA. Pajak Bumi dan Bangunan ditanggung oleh PIHAK PERTAMA.
# Pasal 5 — Berakhirnya Sewa
Pada saat sewa berakhir, PIHAK KEDUA wajib menyerahkan kembali objek sewa dalam keadaan baik dan kosong kepada PIHAK PERTAMA.
# Pasal 6 — Domisili
Mengenai perjanjian ini dan segala akibatnya, para pihak memilih tempat kedudukan hukum yang umum dan tetap di Kepaniteraan Pengadilan Negeri setempat.
${PENUTUP}`,
    },
    {
      id: 'cv', nama: 'Pendirian Persekutuan Komanditer (CV)', layanan: 'cv', kategori: 'notaris',
      roles: [{ key: 'aktif', label: 'Sekutu Aktif (Pengurus)' }, { key: 'pasif', label: 'Sekutu Komanditer (Pasif)' }],
      fields: [
        { key: 'nama_cv', label: 'Nama CV (tanpa "CV")' },
        { key: 'kedudukan_cv', label: 'Tempat kedudukan' },
        { key: 'alamat_cv', label: 'Alamat kantor' },
        { key: 'maksud', label: 'Maksud dan tujuan / bidang usaha' },
        { key: 'modal_aktif', label: 'Modal sekutu aktif (Rp)', type: 'money' },
        { key: 'modal_pasif', label: 'Modal sekutu komanditer (Rp)', type: 'money' },
      ].concat(SAKSI),
      body: `# PENDIRIAN PERSEKUTUAN KOMANDITER
# CV {{nama_cv}}
${PEMBUKA}
{{#each aktif}}
{{no}}. {{this.komparisi}};
{{/each}}
{{#each pasif}}
- {{this.komparisi}};
{{/each}}
Para penghadap menerangkan dengan ini telah sepakat untuk mendirikan suatu Persekutuan Komanditer dengan anggaran dasar sebagai berikut:
# Pasal 1 — Nama dan Tempat Kedudukan
Persekutuan ini bernama Persekutuan Komanditer CV {{nama_cv}}, berkedudukan di {{kedudukan_cv}}, beralamat di {{alamat_cv}}.
# Pasal 2 — Waktu
Persekutuan ini didirikan untuk jangka waktu yang tidak ditentukan lamanya, dimulai pada tanggal akta ini.
# Pasal 3 — Maksud dan Tujuan
Maksud dan tujuan persekutuan ini ialah berusaha dalam bidang {{maksud}}.
# Pasal 4 — Modal
Modal persekutuan dimasukkan oleh para sekutu sebagai berikut: sekutu pengurus sebesar {{modal_aktif}} ({{modal_aktif_huruf}}) dan sekutu komanditer sebesar {{modal_pasif}} ({{modal_pasif_huruf}}).
# Pasal 5 — Pengurusan
Persekutuan diurus dan diwakili oleh {{#each aktif}}{{this.sebutan}} {{this.nama}}{{#if !terakhir}}, {{/if}}{{/each}} selaku Direktur, yang berhak bertindak untuk dan atas nama persekutuan. Sekutu komanditer tidak turut mengurus persekutuan.
# Pasal 6 — Keuntungan dan Kerugian
Keuntungan dan kerugian persekutuan dibagi di antara para sekutu menurut perbandingan modal yang dimasukkan, dengan ketentuan sekutu komanditer hanya menanggung kerugian sebesar modal yang dimasukkannya.
# Pasal 7 — Pembukuan
Tahun buku persekutuan berjalan dari tanggal satu Januari sampai dengan tanggal tiga puluh satu Desember.
${PENUTUP}`,
    },
    {
      id: 'ajb', nama: 'Draf Akta Jual Beli (PPAT)', layanan: 'ajb', kategori: 'ppat',
      roles: [{ key: 'penjual', label: 'Penjual (Pihak Pertama)' }, { key: 'pembeli', label: 'Pembeli (Pihak Kedua)' }, { key: 'pasangan_penjual', label: 'Pasangan Penjual (persetujuan)', optional: true }],
      fields: OBJEK.concat([
        { key: 'objek.bangunan', label: 'Bangunan di atasnya (kosongkan jika tidak ada)' },
        { key: 'harga', label: 'Harga transaksi (Rp)', type: 'money' },
      ], SAKSI),
      body: `# AKTA JUAL BELI
Nomor : {{akta.nomor}}.
Lembar Pertama/Kedua
Pada hari ini, {{akta.hari}}, tanggal {{akta.tanggal_huruf}}, hadir di hadapan saya, {{notaris.nama}}, {{notaris.gelar}}, yang berdasarkan Surat Keputusan Menteri Agraria dan Tata Ruang/Kepala Badan Pertanahan Nasional diangkat sebagai Pejabat Pembuat Akta Tanah, yang selanjutnya disebut PPAT, dengan daerah kerja {{notaris.wilayah}} dan berkantor di {{notaris.alamat}}, dengan dihadiri oleh saksi-saksi yang saya kenal dan akan disebut pada bagian akhir akta ini:
I. {{#each penjual}}{{this.komparisi}};
{{/each}}{{#if pasangan_penjual}}- yang dalam melakukan tindakan hukum dalam akta ini telah mendapat persetujuan dari isteri/suaminya, {{#each pasangan_penjual}}{{this.komparisi}}{{/each}};
{{/if}}- selaku Penjual, untuk selanjutnya disebut PIHAK PERTAMA;
II. {{#each pembeli}}{{this.komparisi}};
{{/each}}- selaku Pembeli, untuk selanjutnya disebut PIHAK KEDUA.
Para penghadap dikenal oleh saya/diperkenalkan kepada saya oleh saksi-saksi.
PIHAK PERTAMA menerangkan dengan akta ini menjual kepada PIHAK KEDUA dan PIHAK KEDUA menerangkan dengan akta ini membeli dari PIHAK PERTAMA:
- {{objek.jenis_hak}} Nomor {{objek.nomor_hak}}/{{objek.desa}} atas sebidang tanah sebagaimana diuraikan dalam Surat Ukur {{objek.surat_ukur}}, seluas {{objek.luas}} m² ({{objek.luas_huruf}} meter persegi), dengan Nomor Identifikasi Bidang Tanah (NIB) {{objek.nib}} dan Nomor Objek Pajak (NOP) {{objek.nop}}{{#if objek.bangunan}}, berikut {{objek.bangunan}} yang berdiri di atasnya{{/if}};
- terletak di Desa/Kelurahan {{objek.desa}}, Kecamatan {{objek.kecamatan}}, {{objek.kabupaten}}, setempat dikenal sebagai {{objek.letak}}.
Jual beli ini dilakukan dengan harga {{harga}} ({{harga_huruf}}).
PIHAK PERTAMA mengaku telah menerima sepenuhnya uang tersebut di atas dari PIHAK KEDUA dan untuk penerimaan uang tersebut akta ini berlaku pula sebagai tanda penerimaan yang sah (kwitansi).
[Pasal 1 s.d. Pasal 9 mengikuti blanko/format resmi Akta Jual Beli yang berlaku — salin dari format kantor sebelum dicetak.]
Demikianlah akta ini dibuat di hadapan para pihak dan saksi-saksi:
1. {{saksi1}};
2. {{saksi2}};
sebagai saksi-saksi, dan setelah dibacakan serta dijelaskan, maka sebagai bukti kebenaran pernyataan yang dikemukakan oleh PIHAK PERTAMA dan PIHAK KEDUA tersebut di atas, akta ini ditandatangani/dibubuhi cap ibu jari oleh PIHAK PERTAMA, PIHAK KEDUA, para saksi dan saya, PPAT.`,
    },
  ];
  root.DefaultTemplates = T;
})(typeof self !== 'undefined' ? self : this);
