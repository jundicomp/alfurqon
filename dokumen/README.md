# Dokumen Aplikasi SPP Yayasan

Folder ini **bukan bagian dari aplikasi** (tidak ikut di-build Vite). Isinya script
pembuat PDF dokumen penjualan & rincian fitur **per unit (TK, SD, SMP, SMA)**, dokumen
penjualan tingkat yayasan (Konsep & Penawaran), dan buku Panduan Pengguna.

| File | Isi |
|---|---|
| `fitur.mjs` | Profil tiap unit (`PROFIL`: tingkat kelas, jenjang lanjutan, warna) + daftar 60 fitur (bagian 1–5, status Tersedia/Pengembangan) + `catatanDemo` (status ada/sebagian di dokumen Perbandingan). |
| `buat.mjs` | Membuat HTML (folder `html/`) lalu mencetak PDF ke `hasil/` lewat Microsoft Edge yang sudah ada di Windows. Berisi juga 3 diagram SVG (struktur yayasan → unit, alur kerja tahunan, alur pembayaran). |
| `cetak.mjs` | Bagian bersama: cari Edge, cetak HTML ke PDF, nomor halaman, tanggal. |
| `penawaran.mjs` | `Konsep Platform SPP Yayasan.pdf` + `Penawaran Aplikasi SPP Yayasan.pdf` (harga, WhatsApp & email sengaja dikosongkan untuk diisi tangan). |
| `bagan.mjs` | `Bagan Alur Lengkap Aplikasi SPP Yayasan.pdf` + `.png` + `.html` (interaktif: klik kotak/angka, filter unit, putar alur): satu bagan besar A3 (yayasan, 4 unit, orang tua, pihak terkait) dengan garis bernomor + halaman keterangan. PNG untuk dibagikan lewat WA. |
| `alur.mjs` | `Alur Kerja Aplikasi SPP - Unit X.pdf`: peta alur + kalender kerja, 9 alur proses (diagram per pelaku + tabel siapa/menu/hasil), dan rutinitas per pelaku. Default Unit SD. |
| `panduan.mjs` | `Panduan Aplikasi SPP Yayasan.pdf` (16 bab, untuk staf sekolah) dan langsung menyalinnya ke `public/panduan-spp-sekolah.pdf` (tombol Panduan PDF di aplikasi). |
| `tangkap.mjs` | Mengambil gambar layar aplikasi ke `gambar/` dengan data contoh fiktif. |
| `tiruan-gas.mjs` | Tiruan Google Sheets di memori: menjalankan `Code.gs` & `Code-Keuangan.gs` asli di Node, diisi data contoh. Dipakai `tangkap.mjs`; **tidak menyentuh Sheets sungguhan**. |
| `gambar/` | Gambar layar yang dipakai Panduan, Konsep & Penawaran (di-commit supaya PDF bisa dibuat ulang tanpa memotret lagi). |
| `hasil/` | PDF jadi (tidak di-commit). |

## Cara pakai

Tidak perlu Python atau `npm install`; cukup Node dan Microsoft Edge (atau Chrome).

```bash
cd dokumen
node buat.mjs            # 8 PDF: Rincian Fitur + Perbandingan untuk TK, SD, SMP, SMA
node buat.mjs sd         # unit tertentu saja
node buat.mjs --html     # hanya HTML, tanpa PDF
node bagan.mjs           # Bagan besar semua bagian (PDF A3 + PNG + HTML interaktif)
node alur.mjs            # Alur Kerja Unit SD (tambah: node alur.mjs tk smp sma)
node penawaran.mjs       # Konsep Platform + Penawaran (tingkat yayasan)
node panduan.mjs         # Panduan Pengguna, sekaligus menimpa public/panduan-spp-sekolah.pdf
```

Memperbarui gambar layar (setelah tampilan aplikasi berubah):

```bash
npm run dev              # di folder aplikasi, biarkan berjalan (http://localhost:5173)
cd dokumen
node tangkap.mjs         # semua gambar; atau: node tangkap.mjs keluarga
```

`tangkap.mjs` membuka Edge tersembunyi, mengisi tiruan Sheets dengan data contoh, lalu login
`demo` / `demo-sd` dan memotret tiap halaman. Permintaan ke Apps Script dialihkan ke tiruan,
jadi data di Google Sheets milik yayasan tidak dibaca maupun diubah.

Ubah fitur → edit `daftarFitur` di `fitur.mjs`; status demo yang "sebagian" → `catatanDemo`.
Gambar di `gambar/` dirujuk lewat nama file; kalau nama/isi halaman berubah, perbarui juga
teks di `panduan.mjs` / `penawaran.mjs`.
Kalau Edge ada di lokasi lain, isi variabel lingkungan `EDGE_PATH`.
Setelah render, cek jumlah halaman & tata letak: tidak boleh ada halaman yang hampir kosong
atau tabel yang terpotong 1 baris ke halaman berikutnya.
