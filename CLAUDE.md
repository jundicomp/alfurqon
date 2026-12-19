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
`demo-smp`, `demo-sma` (admin unit). Didefinisikan di `src/config/masterAdmin.js`.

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

Generator PDF dokumen penjualan (Rincian Fitur Unit SD, diagram alur, Perbandingan Demo vs
Fitur Terbaru), terpisah dari aplikasi. Lihat `dokumen/README.md`. Data 60 fitur Unit SD
ada di `dokumen/gen.py`; kalau fitur aplikasi bertambah, perbarui status di sana juga
(dan dict `OV` di `dokumen/comp.py`) supaya dokumen tidak bertentangan dengan demo.
`dokumen/hasil/` tidak di-commit (di-.gitignore) karena berisi dokumen penawaran.

## Status & pekerjaan berikutnya

Sudah jalan: multi-unit tahap 1+2 (unit switcher, akun per unit, Dashboard Yayasan, Profil
Yayasan, data contoh) + v1.32.0 (Wajib Lunas, Laporan Wali Kelas, Kartu SPP dilengkapi). Dari 60 fitur rancangan Unit SD: 36 ada di demo, 4 sebagian, 20 baru
(detail per fitur di `dokumen/hasil/Perbandingan Demo vs Fitur Terbaru - Unit SD.pdf`).

Kandidat pekerjaan (tanya J dulu mana yang didahulukan):
- **Sisi orang tua**: satu keluarga banyak anak lintas unit, tagihan keluarga, pengingat
  WhatsApp, halaman cek tagihan orang tua (NISN + tanggal lahir).
- **Master Siswa Yayasan (tahap 3)**: ID siswa yayasan, kelulusan kelas 6 → SMP yayasan
  otomatis, diskon saudara, beasiswa ikut naik jenjang.
- **Beasiswa lanjutan**: potongan persen, masa berlaku/tanggal berakhir, riwayat per tahun,
  batas penerima, sumber dana, pengajuan & persetujuan, laporan donatur.
- **Keuangan**: tabungan siswa, konfirmasi transfer, biaya kegiatan per kelas, layanan
  pilihan (catering/antar-jemput), anggaran vs realisasi.
- **Performa Dashboard Yayasan** saat data besar (4 unit × 2 Sheets): ringkasan dihitung di
  Apps Script, cache, fetch paralel, arsip tahun lama.
- Dokumen versi TK / SMP / SMA (pola sama dengan Unit SD).
