# Dokumen Aplikasi SPP Yayasan

Folder ini **bukan bagian dari aplikasi** (tidak ikut di-build Vite). Isinya script
pembuat PDF dokumen penjualan & rincian fitur **per unit (TK, SD, SMP, SMA)**.

| File | Isi |
|---|---|
| `fitur.mjs` | Profil tiap unit (`PROFIL`: tingkat kelas, jenjang lanjutan, warna) + daftar 60 fitur (bagian 1–5, status Tersedia/Pengembangan) + `catatanDemo` (status ada/sebagian di dokumen Perbandingan). |
| `buat.mjs` | Membuat HTML (folder `html/`) lalu mencetak PDF ke `hasil/` lewat Microsoft Edge yang sudah ada di Windows. Berisi juga 3 diagram SVG (struktur yayasan → unit, alur kerja tahunan, alur pembayaran). |
| `hasil/` | PDF jadi (tidak di-commit). Konsep & Penawaran dibuat di sesi lama; script-nya tidak tersimpan. |

## Cara pakai

Tidak perlu Python atau `npm install`; cukup Node dan Microsoft Edge (atau Chrome).

```bash
cd dokumen
node buat.mjs            # 8 PDF: Rincian Fitur + Perbandingan untuk TK, SD, SMP, SMA
node buat.mjs sd         # unit tertentu saja
node buat.mjs --html     # hanya HTML, tanpa PDF
```

Ubah fitur → edit `daftarFitur` di `fitur.mjs`; status demo yang "sebagian" → `catatanDemo`.
Kalau Edge ada di lokasi lain, isi variabel lingkungan `EDGE_PATH`.
Setelah render, cek jumlah halaman & tata letak: tidak boleh ada halaman yang hampir kosong
atau tabel yang terpotong 1 baris ke halaman berikutnya.
