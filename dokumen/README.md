# Dokumen Aplikasi SPP Yayasan

Folder ini **bukan bagian dari aplikasi** (tidak ikut di-build Vite). Isinya script
pembuat PDF dokumen penjualan & rincian fitur.

| File | Isi |
|---|---|
| `gen.py` | Data 60 fitur Unit SD (bagian 1–5, status Tersedia/Pengembangan) + layout PDF "Rincian Fitur". Menghasilkan `fitur.html`. |
| `diag.py` | 3 diagram SVG: struktur yayasan → unit, alur kerja tahunan Unit SD, swimlane alur pembayaran. Dipakai `gen.py`. |
| `comp.py` | PDF "Perbandingan Demo vs Fitur Terbaru". Mengambil data fitur dari `gen.py`; status demo yang berbeda dari daftar fitur ada di dict `OV`. Menghasilkan `comp.html`. |
| `buat-pdf.cjs` | Render HTML → PDF A4 (Playwright/Chromium) ke folder `hasil/`. |
| `hasil/` | PDF/PNG jadi. Konsep & Penawaran dibuat di sesi lama; script-nya tidak tersimpan, jadi perlu dibuat ulang kalau mau direvisi. |

## Cara pakai (sekali setup)

```bash
cd dokumen
npm install
npx playwright install chromium
npm run semua        # = python gen.py && python comp.py && node buat-pdf.cjs
```

Butuh Python 3 dan Node. Ubah fitur → edit list `S`, `K`, `B` di `gen.py`, lalu `npm run semua`.
Setelah render, cek jumlah halaman & tata letak: tidak boleh ada halaman yang hampir kosong
atau tabel yang terpotong 1 baris ke halaman berikutnya.
