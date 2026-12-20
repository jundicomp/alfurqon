# Platform SPP Yayasan (TK · SD · SMP · SMA)

Versi multi-unit dari aplikasi SPP: satu aplikasi untuk seluruh unit sekolah
yayasan, data tiap unit tersimpan terpisah, dan Admin Yayasan melihat rekap
semua unit di **Dashboard Yayasan**.

## Peran & akun

| Akun | Unit | Bisa membuka |
|---|---|---|
| Admin Yayasan | Semua (Yayasan) | Dashboard Yayasan, Profil Yayasan, Manajemen User & Hak Akses, Log Histori, dan **semua unit** (lewat pemilih unit di header) |
| Admin unit | TK / SD / SMP / SMA | Hanya unitnya sendiri (pemilih unit terkunci 🔒) |

Akun demo (password `123456`): `demo` (Admin Yayasan), `demo-tk`, `demo-sd`,
`demo-smp`, `demo-sma`. Daftarnya ada di `src/config/masterAdmin.js`.

Akun sungguhan dibuat di **Yayasan › Manajemen User**, kolom **Akses Unit**.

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

## Pengingat WhatsApp otomatis (sejak v1.38.0)

1. Daftar di [fonnte.com](https://fonnte.com), hubungkan nomor WhatsApp sekolah (scan QR), lalu salin **token**-nya.
2. Login sebagai Admin Yayasan > **Data Keluarga** > **Pengingat WA Otomatis** > tempel token, pilih tanggal kirim & jam mulai > **Aktifkan**.
3. Coba dulu dengan **Kirim Uji** ke nomor sendiri.

Setiap bulan pada tanggal itu Apps Script Keuangan menyusun daftar orang tua yang menunggak ke sheet
**Antrean WA**, lalu mengirimnya bertahap (maks. 30 pesan per jam, jam 07.00-21.00). Kakak-adik dengan
ID Keluarga yang sama digabung satu pesan. Riwayatnya bisa dilihat di panel yang sama.
Syarat: setelah menempel Code-Keuangan.gs versi terbaru, jalankan sekali fungsi **izinkanAkses** dari editor
Apps Script (pilih fungsi > Run) dan setujui izin yang diminta Google. Lakukan hal yang sama di Code.gs.

## Halaman orang tua yang aman (sejak v1.38.0)

Setelah Apps Script Data Induk & Keuangan versi terbaru di-deploy, cukup **login sekali** sebagai admin
mana pun: aplikasi otomatis menitipkan alamat Apps Script Keuangan ke Data Induk. Sejak itu halaman
`#/orang-tua` mencocokkan NISN + tanggal lahir di server dan hanya menerima data keluarga itu.

## Catatan

- Keuangan dikelola **per unit** (kas, buku besar, laporan masing-masing);
  Dashboard Yayasan merekap pemasukan, kepatuhan bayar SPP bulan berjalan,
  dan tunggakan (sisa tagihan yang sudah lewat jatuh tempo) dari semua unit.
- Belum termasuk (tahap berikutnya): Master Siswa Yayasan (ID siswa yayasan,
  pindah jenjang antar unit, diskon saudara), dan manajemen user oleh admin unit.
