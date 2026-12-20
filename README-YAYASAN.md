# Platform SPP Yayasan (TK · SD · SMP · SMA)

Versi multi-unit dari aplikasi SPP: satu aplikasi untuk seluruh unit sekolah
yayasan, data tiap unit tersimpan terpisah, dan Admin Yayasan melihat rekap
semua unit di **Dashboard Yayasan**.

## Peran & akun

| Akun | Unit | Bisa membuka |
|---|---|---|
| Admin Yayasan | Semua (Yayasan) | Dashboard, Data Yayasan (Data Keluarga, Master Siswa), Pengaturan Yayasan (profil, akun & hak akses, koneksi & backup semua unit, riwayat aktivitas), dan **semua unit** (lewat pemilih unit di header) |
| Admin unit | TK / SD / SMP / SMA | Hanya unitnya sendiri (pemilih unit terkunci 🔒) |
| Pengurus Yayasan (ketua, bendahara, pengurus) | otomatis Semua | Hanya **Dashboard** (Rekapitulasi) + Profil Saya. Lihat saja: tidak bisa masuk unit dan tidak bisa menyimpan apa pun |

Akun demo (password `123456`): `demo` (Admin Yayasan), `demo-tk`, `demo-sd`,
`demo-smp`, `demo-sma`, `demo-pengurus` (Ketua/Pengurus Yayasan). Daftarnya ada di `src/config/masterAdmin.js`.

Akun sungguhan dibuat di **Pengaturan Yayasan › Akun & Hak Akses**, kolom **Akses Unit**.

## Setup Google Sheets (sekali saja)

1. Buat **2 Google Sheets baru**: "SPP Yayasan - Data Induk" dan "SPP Yayasan - Keuangan".
   Jangan pakai sheet demo SPP satu sekolah, supaya keduanya tidak tercampur.
2. Di masing-masing: Extensions › Apps Script, tempel isi
   `google-apps-script/Code.gs` (Data Induk) dan `google-apps-script/Code-Keuangan.gs` (Keuangan).
3. Ganti nilai `SECRET`, lalu Deploy › New deployment › Web app
   (Execute as: Me, Who has access: Anyone). Salin URL `/exec`.
4. Isi kedua URL & SECRET di `src/config/sheetsDefaults.js`, lalu push.

Tab-tab dibuat otomatis saat data pertama masuk, contoh: `SD - Data Siswa`,
`SMP - Tagihan SPP`. Sheet bersama (tanpa awalan): `Users`, `Roles`,
`Hak Akses`, `LogAktivitas`, `Profil Yayasan`.

### Opsional: spreadsheet terpisah per unit

Untuk yayasan besar, isi `spreadsheetId` unit di objek `UNITS` pada **kedua**
file Apps Script. ID diambil dari URL `docs.google.com/spreadsheets/d/<ID>/edit`.
Akun pemilik script harus punya akses edit ke spreadsheet tersebut. Unit yang
`spreadsheetId`-nya kosong tetap memakai tab berawalan di sheet utama.

Setiap kali kode `.gs` diubah: Deploy › Manage deployments › edit › New version.

## Menambah / mengurangi unit

Ubah daftar `UNITS` di `src/config/units.js` **dan** di kedua file Apps Script
(id harus sama, mis. `sd`), lalu deploy ulang Apps Script dan push aplikasi.

## Pengingat WhatsApp keluarga (sejak v1.38.1)

Login sebagai Admin Yayasan > **Data Keluarga** > **Pengingat WA Bulan Ini** > **Kirim berikutnya**.
WhatsApp (HP atau web.whatsapp.com) terbuka dengan pesan yang sudah terisi; tekan kirim, lalu kembali ke
aplikasi untuk keluarga berikutnya. Kakak-adik dengan ID Keluarga yang sama digabung satu pesan. Tanda
"sudah dikirim" per bulan disimpan di browser perangkat yang dipakai. Tidak ada layanan berbayar.

## Izin Apps Script (sejak v1.38.0)

Setelah menempel Code.gs dan Code-Keuangan.gs versi terbaru, jalankan sekali fungsi **izinkanAkses** dari
editor Apps Script masing-masing file (pilih fungsi > Run) dan setujui izin yang diminta Google. Izin ini
dipakai halaman orang tua (Data Induk mengambil tagihan dari Keuangan) dan Arsip Tahun Ajaran (Google Drive).

## Halaman orang tua yang aman (sejak v1.38.0)

Setelah Apps Script Data Induk & Keuangan versi terbaru di-deploy, cukup **login sekali** sebagai admin
mana pun: aplikasi otomatis menitipkan alamat Apps Script Keuangan ke Data Induk. Sejak itu halaman
`#/orang-tua` mencocokkan NIK ayah/ibu/wali (atau NISN anak sebagai cadangan) + tanggal lahir anak di server dan hanya menerima data keluarga itu. Sejak v1.39.0 Data Siswa punya kolom NIK Ayah, NIK Ibu, Nama Wali, NIK Wali (ditambahkan otomatis di akhir sheet setelah Code.gs diperbarui).

## Catatan

- Keuangan dikelola **per unit** (kas, buku besar, laporan masing-masing);
  Dashboard Yayasan merekap pemasukan, kepatuhan bayar SPP bulan berjalan,
  dan tunggakan (sisa tagihan yang sudah lewat jatuh tempo) dari semua unit.
- Belum termasuk (tahap berikutnya): Master Siswa Yayasan (ID siswa yayasan,
  pindah jenjang antar unit, diskon saudara), dan manajemen user oleh admin unit.
