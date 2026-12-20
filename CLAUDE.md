# CLAUDE.md — Aplikasi SPP Yayasan (spp-yayasan)

Panduan untuk Claude Code saat bekerja di repo ini. Baca sampai habis sebelum mengubah kode.

## Tentang pemilik & cara kerja

- Pemilik: **J** (Jundezain). Aplikasi ini **demo untuk dijual ke yayasan pendidikan**
  (TK · SD · SMP · SMA dalam satu yayasan).
- J **tidak mau mengedit kode sendiri**. Kerjakan perubahan sampai tuntas
  (edit, build, cek), jangan hanya memberi potongan kode untuk ditempel.
- Bahasa: Indonesia, santai, tidak kaku. Kurangi poin-poin kalau tidak perlu.
- Teks yang tampil ke pengguna (menu, pesan, changelog) ditulis untuk **pihak sekolah**,
  bukan istilah programmer.

## Stack & perintah

- React 19 + Vite 8, React Router (**HashRouter**), recharts, exceljs/xlsx, docx, html2canvas.
- Backend: **Google Apps Script** (web app) di atas **Google Sheets**. Tidak ada server sendiri.
- `npm run dev` (http://localhost:5173) · `npm run build` · `npm run lint` (oxlint) · `npm run preview`
- `vite.config.js` memakai `base: './'` (wajib, karena di-host di subfolder GitHub Pages).
  Jangan ganti ke `'/nama-repo/'`; dulu itu bikin halaman kosong.
- Deploy: push ke branch **main** → GitHub Actions → GitHub Pages.
  Folder `.github/` tidak bisa ditulis lewat sebagian tool; kalau workflow perlu diubah,
  tunjukkan isinya ke J.

## Login demo

Password semua `123456`: `demo` (Admin Yayasan, semua unit), `demo-tk`, `demo-sd`,
`demo-smp`, `demo-sma` (admin unit), `demo-pengurus` (Pengurus Yayasan, lihat saja). Didefinisikan di `src/config/masterAdmin.js`.

## Arsitektur multi-unit (inti aplikasi)

Yayasan adalah simpul utama; tiap sekolah adalah sub-pengelolaan di dalamnya.

- Daftar unit: `src/config/units.js` (`tk`, `sd`, `smp`, `sma`, + warna & tingkat kelas).
  **Harus sama persis** dengan objek `UNITS` di `google-apps-script/Code.gs` dan
  `Code-Keuangan.gs`.
- Unit aktif disimpan di localStorage `unitAktif_v1` (`src/services/unitAktif.js`).
  Nilai `'semua'` = tampilan yayasan. Ganti unit = set unit aktif lalu reload halaman;
  sesi login harus sudah tersimpan **sebelum** reload (bug lama: logout sendiri).
- Setiap request ke Apps Script membawa parameter `unit` (`src/services/googleSheets.js`:
  `unitParam`, `fetchMultiUnit`, `postKeUnit`).
- Di Sheets: tab per unit berawalan, mis. `SD - Data Siswa`, `SMP - Tagihan SPP`.
  Sheet bersama tanpa awalan: `Users`, `Roles`, `Hak Akses`, `LogAktivitas`, `Profil Yayasan`.
  Opsional `UNITS[unit].spreadsheetId` di Apps Script → unit itu pakai spreadsheet sendiri.
- Akun punya kolom **Unit** (`Semua (Yayasan)` / TK / SD / SMP / SMA). Admin unit hanya
  melihat unitnya (pemilih unit terkunci).
- Keuangan **per unit** (kas, buku besar, laporan sendiri). Dashboard Yayasan
  (`src/pages/yayasan/DashboardYayasan.jsx` + `rekapYayasan.js`) merekap semua unit.
- Tombol "isi data contoh" ada di `src/pages/yayasan/dataContoh.js` (±70 siswa demo).
- Navigasi: `src/components/layout/navConfig.js` (menu unit & menu yayasan berbeda).
- Tur aplikasi: `src/components/brand/AppTour.jsx`; panduan PDF: `public/panduan-spp-sekolah.pdf`.
- Penjelasan setup Sheets untuk pengguna: `README-YAYASAN.md`.
  (`README.md` adalah catatan lama dari versi SPP & Sarpras satu sekolah, sudah usang.)

## Aturan penting — jangan dilanggar

1. **`src/config/sheetsDefaults.js` berisi URL Apps Script & SECRET milik J.**
   Jangan dikosongkan, ditimpa, atau diganti URL lain kecuali J memintanya.
2. Mengubah file `.gs` tidak otomatis berlaku. Setelah edit, ingatkan J:
   Apps Script → Deploy → Manage deployments → edit → **New version**, dan tempel ulang kodenya.
3. Menambah/mengurangi unit = ubah `units.js` **dan** kedua file `.gs`.
4. Sarpras sudah dihapus dari aplikasi ini ("cukup SPP saja"). Jangan dihidupkan lagi.
5. Setiap rilis: naikkan `version` di `package.json` dan tambah entri **di paling atas**
   `src/data/changelog.js` dengan bahasa yang dimengerti pihak sekolah.
6. Jangan jalankan script yang tidak dikenal di folder project.
7. Sebelum bilang selesai: `npm run build` harus lolos, dan cek di browser
   (login `demo` lalu `demo-sd`) bahwa halaman yang diubah tampil benar.

## Folder `dokumen/`

Generator PDF dokumen penjualan **per unit TK/SD/SMP/SMA** (Rincian Fitur + diagram alur,
Perbandingan Demo vs Fitur Terbaru), terpisah dari aplikasi. Lihat `dokumen/README.md`.
Sejak v1.37.0 memakai Node saja (`node dokumen/buat.mjs`, PDF dicetak lewat Microsoft Edge);
Python tidak diperlukan lagi. Data 60 fitur + profil unit ada di `dokumen/fitur.mjs`; kalau
fitur aplikasi bertambah, perbarui `daftarFitur` dan `catatanDemo` di sana supaya dokumen
tidak bertentangan dengan demo.
`dokumen/hasil/` tidak di-commit (di-.gitignore) karena berisi dokumen penawaran.
Juga di sana: `bagan.mjs` (satu bagan besar A3 + PNG + HTML interaktif: yayasan, 4 unit, orang tua, pihak terkait, garis bernomor),
`alur.mjs` (Alur Kerja per unit: diagram swimlane per pelaku + tabel menu; baru Unit SD, nama menu
harus cocok dengan navConfig.js), `penawaran.mjs` (Konsep Platform + Penawaran, harga & kontak sengaja kosong; jangan
mengarang harga), `panduan.mjs` (Panduan Pengguna, otomatis menimpa `public/panduan-spp-sekolah.pdf`),
`tangkap.mjs` (gambar layar ke `dokumen/gambar/`, butuh `npm run dev`) yang memakai `tiruan-gas.mjs`:
Code.gs + Code-Keuangan.gs asli dijalankan di Node dengan Sheets tiruan berisi data contoh, sehingga
Sheets J tidak tersentuh. Kalau tampilan halaman berubah, ambil ulang gambar lalu cetak ulang panduan.

## Status & pekerjaan berikutnya

Sudah jalan: multi-unit tahap 1+2 (unit switcher, akun per unit, Dashboard Yayasan, Profil
Yayasan, data contoh), v1.32.0 (Rekap Tunggakan: tab Wajib Lunas & Wali Kelas, Kartu SPP
dengan tanggal bayar + cetak, penanda BARU), v1.32.1 (ikon menu + sidebar bisa diciutkan), v1.33.0 (Beasiswa lanjutan: potongan persen/rupiah, tanggal berakhir, riwayat per tahun ajaran, persetujuan, kuota, sumber dana, evaluasi, pengingat, tab Laporan, metode bayar "Bantuan Pihak Luar"), penanda BARU bernomor + halaman Daftar Tanda BARU, dan v1.34.0 (Sisi orang tua: kolom No WA & ID Keluarga, halaman #/orang-tua tanpa login, konfirmasi transfer + unggah bukti ke Drive, pengajuan beasiswa oleh ortu, tab Pengingat WA, menu Data Keluarga di yayasan), dan v1.35.0 (Master Siswa Yayasan: daftar lintas unit per NISN, Lanjut Jenjang TK>SD>SMP>SMA + beasiswa ikut, Diskon Saudara otomatis sebagai kategori beasiswa "Diskon Saudara (anak ke-2/ke-3 dst.)", tingkat kelas mengikuti unit), v1.37.0 (Dashboard Yayasan, Data Keluarga & Master Siswa langsung tampil dari data terakhir lewat cache sessionStorage `multiCache_v1:` di `fetchMultiUnit` + hook `src/hooks/useDataYayasan.js`; cache dibuang tiap POST & logout; halaman orang tua tidak di-cache; generator dokumen pindah ke Node + versi TK/SMP/SMA), dan v1.36.0 (Keuangan tambahan: tab Kegiatan & Layanan di Tagihan & Biaya dgn tarif tipe "Layanan Bulanan"/"Opsional" ditagih per peserta lewat sheet Tagihan Lain, menu Tabungan Siswa, tab Anggaran di Laporan Keuangan), dan v1.38.0 (Bayar Sekaligus Keluarga lintas unit di Data Keluarga + kwitansi gabungan, tanpa .gs baru; pengingat WA otomatis lewat Fonnte (DIBATALKAN di v1.38.1, lihat bawah); layanan aman halaman orang tua `aksi: ortu*` di Code.gs tanpa SECRET, ambil tagihan dari Keuangan lewat UrlFetch; ringkasan Dashboard Yayasan `sheet=REKAP` di kedua .gs; Arsip Tahun Ajaran = salinan ke file Sheets terpisah, data aktif tidak dihapus), dan v1.38.1 (keputusan J: WA manual saja, tanpa Fonnte. Panel otomatis diganti `PengingatManualCard` di Data Keluarga: "Kirim berikutnya" membuka wa.me, tanda sudah dikirim per bulan di localStorage `pengingatWaKeluarga_v1`. Kode Fonnte/Antrean WA di Code-Keuangan.gs dibiarkan tapi tidak dipakai: pemicunya hanya terpasang lewat aksi `aturPengingatWa` yang sudah tidak ada tombolnya; boleh dihapus kapan-kapan. Jangan hidupkan lagi WA otomatis kecuali J minta), v1.39.1 (menu samping akordeon: hanya grup halaman aktif yg terbuka), v1.40.0 (peran **Pengurus Yayasan** = lihat saja: `src/config/pengurus.js`, canAccess hanya `dashboard-yayasan`/profil-saya/changelog, App.jsx mengalihkan alamat lain, `postToSheet` menolak semua tulisan; tanpa .gs baru), v1.40.1 (keputusan J: Dashboard Pengurus DIGABUNG ke `DashboardYayasan.jsx`, menu bernama "Dashboard", judul isi "Rekapitulasi"; hitungan di `rekapPengurus.js` dari data mentah fetchMultiUnit. Ringkasan server `sheet=REKAP`/`fetchRekapYayasan` tidak dipakai lagi oleh dashboard. Menu Unit Sekolah memakai pageId `pilih-unit`), v1.40.2 (tabel rapat GLOBAL: CSS "Tabel rapat" di theme.css utk semua `table:has(> thead)` = lebar auto, th turun baris; `src/utils/rapikanTabel.js` (dipasang di main.jsx) memberi atribut `data-pendek` ke td <= 32 huruf (satu baris) dan `data-lebar` ke th kolom berteks panjang. Tabel tanpa thead, mis. kwitansi, tidak tersentuh), v1.40.3 (semua `th`: rata tengah horizontal+vertikal (!important, mengalahkan textAlign inline) dan KAPITAL, keputusan J), v1.41.0 (menu pengaturan disederhanakan, keputusan J: yayasan = grup "Data Yayasan" (keluarga, master-siswa) + satu menu `/pengaturan-yayasan` bertab profil/akun/koneksi/riwayat; unit = grup "Data Sekolah" (siswa, kelas, guru) + satu menu `/pengaturan-sekolah` bertab profil/tahun/backup. Kerangka tab `HalamanBertab.jsx`; halaman lama (ProfilYayasan, ManajemenUser, ...) dipakai ulang sbg isi tab lewat `DalamTabContext` (Page.jsx tidak menggambar judul). pageId hak akses TIDAK berubah. Alamat lama dialihkan (`Alihkan` di App.jsx). Backup bersama `BackupData.jsx` lewat sheet=MULTI: unit = 1 unit, yayasan = 4 unit + sheet bersama. Daftar Tanda BARU keluar dari menu, dibuka dari tulisan di kaki sidebar), v1.42.0 (keputusan J: Diskon Saudara pindah dari Master Siswa ke tab `saudara` di menu Beasiswa tiap unit (`BeasiswaSaudaraTab.jsx`; urutan anak dihitung lintas unit, Terapkan hanya menulis ke unit aktif). Persen SAMA SEYAYASAN, disimpan di kolom Profil Yayasan `Diskon Saudara Anak ke-2 (%)`/`ke-3 dst (%)` (Code.gs), hanya Admin Yayasan yg boleh ubah; sebelum deploy simpan ditahan, bawaan 10/15. ID Keluarga terisi sendiri saat simpan siswa bila NIK ortu cocok dgn saudara yg sudah ber-ID (`src/services/idKeluargaOtomatis.js`, dipakai ManualForm/EditSiswaModal/ExcelUpload). Data Keluarga: kotak "Kemungkinan bersaudara" (`kelompokKeluarga`, NIK atau nama ayah+ibu sama) + tombol Satukan, kotak "Cara kerja", kolom Anak ke-), dan v1.39.0 (halaman orang tua: masuk dengan NIK ayah/ibu/wali + tanggal lahir salah satu anak, semua anak yg mencantumkan NIK itu + kakak-adik ber-ID Keluarga sama tampil, didahului kartu data orang tua; NISN jadi cadangan; tautan petugas dihapus. Kolom baru di AKHIR Data Siswa: NIK Ayah, NIK Ibu, Nama Wali, NIK Wali. Logika cari keluarga ada 2 salinan: `cariKeluargaOrtu_` Code.gs & `cariKeluargaOrtu` orangTuaHelpers.js, ubah keduanya).
Dari 60 fitur rancangan Unit SD: **60 ada, 0 sebagian, 0 baru** (data di `dokumen/fitur.mjs`;
PDF 4 unit di `dokumen/hasil/` sudah dibuat ulang di v1.38.0).

### Cara kerja yang disepakati J (Des 2026)

- Kerjakan **per kelompok**, satu kelompok = satu rilis (naik versi minor: 1.33.0, 1.34.0, ...).
  Isi satu kelompok dikerjakan sekaligus sampai tuntas, build, cek browser, lalu tunggu J
  untuk commit & push.
- **Satu sesi Claude Code per kelompok** (hemat kuota; paket Pro). Mulai sesi dengan membaca
  bagian ini.
- Setiap rilis: TAMBAHKAN entri baru di paling bawah `RILIS_BARU` (isi juga `ke` = alamat tujuan utk halaman #/tanda-baru; semua tanda bernomor 1..N, termasuk menu/grup; hapus tanda hanya kalau J perintahkan, pakai `selesai: true`) di `src/config/fiturBaru.js`
  (jangan hapus rilis lama; J ingin penanda BARU menumpuk dan bernomor urut supaya jumlah
  fitur tambahan bisa dihitung). Perbarui status di `dokumen/fitur.mjs` (P → T, dan `catatanDemo`),
  jalankan `node dokumen/buat.mjs`, serta angka di atas.
- Kalau kolom sheet / file `.gs` berubah: tambah kolom di AKHIR (kompatibel mundur, pola yang
  sudah dipakai di Code.gs), dan ingatkan J deploy ulang Apps Script (New version).
- **Keputusan J (20 Des 2026): deploy ulang Apps Script dikerjakan SEKALIGUS DI AKHIR.**
  Kejar fitur tampilan (front) dulu. Perubahan .gs tetap ditulis di repo, tapi jangan
  menagih J untuk deploy di setiap rilis; cukup catat di daftar "Apps Script menunggu
  deploy" di bawah. Fitur yang butuh .gs baru harus tetap aman sebelum deploy (tampilkan
  pesan "belum tersedia", jangan error / jangan menulis data salah). Uji fitur seperti
  itu di browser dengan data tiruan (patch fetch), bukan menulis ke Sheets J.

### Apps Script menunggu deploy (kerjakan di akhir, satu kali)

Tempel ulang kedua file lalu Deploy > Manage deployments > edit > New version:
- `Code.gs` (Data Induk): kolom siswa No WA Orang Tua, ID Keluarga (v1.34.0).
- `Code-Keuangan.gs`: kolom beasiswa lanjutan (v1.33.0), sheet Konfirmasi Transfer +
  action uploadFile ke Drive (v1.34.0; setujui izin Drive saat pertama dipakai).
- `Code-Keuangan.gs` v1.36.0: sheet baru Tabungan Siswa & Anggaran (sebelum deploy, simpan ditahan:
  versi lama mengalihkan sheet tak dikenal ke Tarif!).
- v1.38.0, KEDUA file: REKAP (ringkasan Dashboard Yayasan), layanan aman orang tua (Code.gs, UrlFetch ke
  Keuangan), arsip tahun ajaran (kode WA otomatis ikut tertempel tapi tidak dipakai) (Code-Keuangan.gs). Setelah tempel,
  jalankan fungsi `izinkanAkses` SEKALI di editor tiap file (izin UrlFetch, pemicu, Drive), baru New version.
  Lalu login admin mana pun sekali (aplikasi mengirim `sinkronKoneksi` ke Data Induk; tanpa ini halaman ortu
  tetap pakai cara lama). (Token Fonnte tidak perlu lagi sejak v1.38.1.)
- v1.39.0 `Code.gs`: kolom NIK Ayah/NIK Ibu/Nama Wali/NIK Wali + masuk halaman orang tua dgn NIK. Setelah deploy:
  Data Keluarga > Lengkapi Data Contoh (mengisi NIK contoh).
- Logika tagihan di Code-Keuangan.gs (bagian "PERHITUNGAN TAGIHAN DI SERVER") adalah SALINAN dari
  beasiswaFields.js/tagihanHelpers.js/rekapYayasan.js; kalau aturan potongan berubah, ubah keduanya.
  Di v1.38.0 sudah diuji sama persis (4 unit + 144 pesan WA) dengan data acak lewat Node.
- v1.42.0 `Code.gs`: 2 kolom baru di sheet Profil Yayasan (`Diskon Saudara Anak ke-2 (%)`, `Diskon Saudara Anak ke-3 dst (%)`) utk persen Diskon Saudara seyayasan.
- Setelah deploy: login demo > Data Keluarga > Lengkapi Data Contoh.
- Sebelum deploy Keuangan, tombol Terapkan Diskon Saudara dan "Bawa beasiswa" di Lanjut Jenjang
  sengaja ditahan (butuh potongan persen). Cek versi: MULTI keuangan mengembalikan konfirmasiTransfer.
- Deploy GitHub Pages: Source sudah **GitHub Actions**, bukan "Deploy from a branch" (dulu
  itu menimpa hasil build dengan file mentah sehingga web kosong).
- Server lokal untuk cek browser: `.claude/launch.json` (nama `spp-dev`, port 5173).

### Urutan pekerjaan

1. **Beasiswa lanjutan** (SELESAI di v1.33.0; sisa: pengajuan oleh orang tua ikut kelompok 2, beasiswa ikut naik jenjang ikut kelompok 3). Halaman `src/pages/keuangan/BeasiswaPage.jsx`
   (+ `BeasiswaKategoriTab`, `BeasiswaSiswaTab`, `src/db/beasiswaFields.js`). Sheet
   `Beasiswa Kategori` & `Beasiswa Siswa` di `Code-Keuangan.gs`.
   - Disempurnakan: potongan **persen atau rupiah** (sekarang hanya rupiah, lihat
     `nominalEfektifTagihan`), **tanggal berakhir** (sekarang hanya Tanggal Mulai),
     **riwayat beasiswa per tahun ajaran**.
   - Baru: batas jumlah penerima, sumber dana (yayasan/donatur/BAZNAS/pemerintah), proses
     persetujuan (TU → kepala sekolah/yayasan), evaluasi berkala (mis. per semester),
     pengingat masa berlaku, rekap nilai beasiswa per kategori & bulan, laporan donatur
     (penerima, nilai tersalur, sisa dana), bantuan dari luar (PIP) dicatat sebagai
     pembayaran atas nama siswa.
   - Hati-hati: potongan beasiswa dipakai di tagihan, tunggakan (`src/hooks/useTunggakan.js`),
     Kartu SPP, dan laporan keuangan; semuanya harus tetap konsisten.
2. **Sisi orang tua** (SELESAI di v1.34.0; sisa: pengingat WA terjadwal otomatis, satu kali bayar untuk tagihan keluarga lintas unit). Perlu kolom baru di Data Siswa: **No WA orang tua** dan
   **ID keluarga** (belum ada sama sekali). Fitur: satu keluarga banyak anak (lintas unit),
   tagihan keluarga, pengingat WhatsApp, halaman cek tagihan orang tua (NISN + tanggal lahir;
   kolom tanggal lahir sudah ada), konfirmasi transfer (unggah bukti), pengajuan beasiswa
   oleh orang tua.
3. **Penghubung antar-unit / Master Siswa Yayasan** (SELESAI di v1.35.0, tanpa perubahan .gs; ID siswa yayasan = NISN, tidak ada kolom baru).
   ID siswa yayasan, kelulusan kelas 6 → SMP yayasan otomatis (proses lulus sudah ada di
   Kenaikan Kelas), diskon saudara otomatis, beasiswa ikut naik jenjang.
4. **Keuangan tambahan** (SELESAI di v1.36.0; bisa dicicil, masing-masing berdiri sendiri): tabungan siswa,
   biaya kegiatan per kelas, biaya layanan pilihan (catering/antar-jemput), anggaran &
   realisasi.
5. **Lain-lain** (SELESAI di v1.37.0 + v1.38.0: cache, ringkasan rekap di Apps Script, arsip tahun ajaran,
   pengingat WA otomatis, bayar keluarga sekali lintas unit, endpoint aman halaman orang tua).
   Panduan PDF (`public/panduan-spp-sekolah.pdf`, 16 bab multi-unit) serta Konsep Platform & Penawaran sudah
   dibuat ulang lewat generator di `dokumen/` (v1.38.0).

### Catatan keamanan halaman orang tua (v1.34.0, diperbaiki v1.38.0)

Sejak v1.38.0 halaman `#/orang-tua` memanggil Code.gs `aksi: ortuMasuk/ortuKonfirmasi/ortuBeasiswa`
(POST, tanpa SECRET; dicek ulang NISN + tanggal lahir tiap permintaan, salah 8x/15 menit dikunci) dan
hanya menerima data 1 keluarga. Kalau Apps Script belum versi baru / belum tersinkron, halaman jatuh ke
cara lama (SECRET + saring di browser). Catatan: SECRET aplikasi tetap ikut ter-bundle di JS publik
(`sheetsDefaults.js`), jadi untuk sekolah sungguhan login admin juga sebaiknya pindah ke server.
