// Panduan pengguna Aplikasi SPP Yayasan (PDF yang dibuka dari tombol "Panduan PDF" di aplikasi).
//   node panduan.mjs          -> dokumen/hasil/Panduan Aplikasi SPP Yayasan.pdf + salin ke public/panduan-spp-sekolah.pdf
//   node panduan.mjs --html   -> hanya HTML (dokumen/html/panduan.html)
// Gambar diambil dari dokumen/gambar/ (buat ulang dengan: node tangkap.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kaki, tanggalIndonesia, tulisDanCetak } from './cetak.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(DIR);
const VERSI = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const img = (nama, ket, kelas = '') => `<figure class="${kelas}"><img src="../gambar/${nama}.jpg"><figcaption>${ket}</figcaption></figure>`;
const langkah = (...xs) => `<ol class="lk">${xs.map(x => `<li>${x}</li>`).join('')}</ol>`;
const tips = (t, judul = 'Tips') => `<div class="tip"><b>${judul}</b> ${t}</div>`;
const awas = (t) => `<div class="tip awas"><b>Perhatian</b> ${t}</div>`;
const menu = (t) => `<span class="mn">${t}</span>`;

const BAB = [];
const bab = (judul, isi, siapa = '') => BAB.push({ judul, isi, siapa });

bab('Mengenal aplikasi', `
<p class="lead">Aplikasi SPP Yayasan dipakai bersama oleh pengurus yayasan dan sekolah-sekolah di bawahnya (TK, SD, SMP, SMA). Setiap sekolah mengelola datanya sendiri, sedangkan yayasan melihat rekap semua sekolah.</p>
<table class="t"><thead><tr><th>Peran</th><th>Bisa membuka</th><th>Pekerjaan utama</th></tr></thead><tbody>
<tr><td><b>Admin Yayasan</b><small>Ketua / bendahara yayasan</small></td><td>Semua unit</td><td>Dashboard (Rekapitulasi), Data Yayasan (Data Keluarga, Master Siswa), pengingat WA keluarga, Pengaturan Yayasan (akun, hak akses, koneksi &amp; backup), serta masuk ke unit mana pun.</td></tr>
<tr><td><b>Admin Unit</b><small>Admin TK / SD / SMP / SMA</small></td><td>Unitnya sendiri</td><td>Data siswa &amp; kelas, tarif dan tagihan, pembayaran, tunggakan, beasiswa, tabungan, laporan keuangan unit.</td></tr>
<tr><td><b>Kepala Sekolah</b></td><td>Unitnya sendiri</td><td>Melihat dashboard &amp; laporan, menyetujui beasiswa.</td></tr>
<tr><td><b>Bendahara / Staf TU</b></td><td>Unitnya sendiri</td><td>Mencatat pembayaran, mencetak kwitansi, menagih tunggakan.</td></tr>
</tbody></table>
<p>Menu yang terlihat menyesuaikan peran. Kalau sebuah menu tidak muncul, minta Admin mencentangnya di ${menu('Pengaturan Yayasan › Akun & Hak Akses')}.</p>
<h3>Masuk ke aplikasi</h3>
<div class="dua">${img('login', 'Halaman masuk')}
<div>${langkah('Buka alamat aplikasi di browser (Chrome, Edge, atau browser HP).', 'Isi <b>Username</b> dan <b>Password</b> dari Admin Yayasan, lalu klik <b>Masuk</b>.', 'Dua tanda hijau "Data siswa terhubung" dan "Data keuangan terhubung" berarti aplikasi tersambung ke Google Sheets sekolah.')}
${tips('Orang tua tidak perlu akun. Mereka memakai tautan <b>"Orang tua / wali murid? Cek tagihan di sini"</b> di bawah tombol Masuk (lihat bab Halaman orang tua).')}</div></div>
<h3>Bagian atas layar</h3>
<ul class="ul"><li><b>Pemilih unit</b> (mis. "Semua Unit" atau "Unit SD"): unit yang sedang dibuka. Admin unit melihat gembok karena hanya bisa membuka unitnya.</li>
<li><b>Lampu D dan K</b>: hijau berarti sambungan ke Data Induk (D) dan Keuangan (K) baik. Kalau merah, cek internet lalu klik ${menu('Muat Ulang')}.</li>
<li><b>Tur</b> menunjuk bagian penting di layar, <b>Panduan PDF</b> membuka dokumen ini, dan <b>Tahun Ajaran Aktif</b> menjadi acuan semua tagihan dan laporan.</li></ul>`);

bab('Pindah unit & Dashboard', `
<p class="lead">Admin Yayasan memulai dari menu <b>Dashboard</b>, berjudul <b>Rekapitulasi</b>: ringkasan seluruh sekolah dalam satu halaman.</p>
${img('dashboard-yayasan', 'Dashboard yayasan (Rekapitulasi): angka utama, peringatan, perbandingan unit, dan tren')}
<ul class="ul"><li><b>Angka utama</b>, <b>Peringatan</b>, dan <b>Perlu Keputusan</b>: hal yang perlu perhatian pengurus langsung terlihat.</li>
<li><b>Perbandingan unit</b>, tren 12 bulan, umur tunggakan, anggaran, beasiswa, dan arah jangka panjang.</li>
<li>Klik <b>Buka →</b> untuk masuk ke unit. <b>Excel</b> mengunduh rekap, <b>Cetak Rekapitulasi</b> untuk rapat pengurus. Akun Pengurus Yayasan hanya bisa melihat halaman ini.</li></ul>
<div class="dua">${img('pilih-unit', 'Pemilih unit di bagian atas')}
<div><h3 style="margin-top:0">Pindah ke unit lain</h3>${langkah('Klik tombol <b>Semua Unit</b> di bagian atas.', 'Pilih unit (TK, SD, SMP, atau SMA). Halaman dimuat ulang dan menu berganti menjadi menu sekolah.', 'Untuk kembali ke tampilan yayasan, pilih <b>Semua Unit</b> lagi.')}
${tips('Data tampil dari salinan terakhir lebih dulu supaya cepat, lalu diperbarui otomatis. Jam "Data pukul" di kanan atas menunjukkan kapan data terakhir diambil.')}</div></div>`, 'Admin Yayasan');

bab('Persiapan awal tahun ajaran', `
<p class="lead">Dikerjakan sekali setiap awal tahun ajaran, di masing-masing unit. Urutannya penting karena tagihan dibuat dari data siswa dan tarif.</p>
${langkah(`${menu('Pengaturan Sekolah')}: isi tab <b>Profil Sekolah</b>, lalu di tab <b>Tahun Ajaran</b> tambahkan tahun ajaran baru dan tandai ★ sebagai aktif.`,
  `${menu('Data Sekolah › Kelas & Rombel')}: buat kelas dan rombel (mis. 1A, 1B) beserta wali kelasnya. Data guru ada di ${menu('Data Sekolah › Guru & Staff')}.`,
  `${menu('Data Sekolah › Data Siswa')}: tambah siswa satu per satu (<b>+ Tambah Siswa</b>) atau sekaligus dengan <b>Upload Excel</b>. Isi juga <b>No WA</b> dan <b>NIK orang tua</b>: ID Keluarga terisi sendiri bila NIK-nya sama dengan saudaranya.`,
  `${menu('Keuangan › Tagihan & Biaya › Tarif')}: tentukan tarif SPP per kelas dan biaya lain (seragam, buku, kegiatan, layanan).`,
  `${menu('Keuangan › Beasiswa')}: daftarkan kategori beasiswa dan siswa penerimanya (lihat bab Beasiswa).`)}
${img('siswa', 'Data Siswa: tab Data Siswa, Rombel, Kenaikan Kelas, Riwayat Siswa, dan Portofolio')}
${tips('Tab <b>Kenaikan Kelas</b> menaikkan satu kelas sekaligus di akhir tahun. Siswa kelas akhir ditandai lulus, lalu bisa didaftarkan ke jenjang berikutnya di yayasan lewat Master Siswa › Lanjut Jenjang.')}
${tips('Menu <b>Cek Data dan Sistem</b> memeriksa NISN kosong atau kembar dan kejanggalan data keuangan. Jalankan setelah mengunggah data dari Excel.', 'Cek dulu')}`, 'Admin Unit');

bab('Tarif & penerbitan tagihan', `
<p class="lead">Tagihan SPP diterbitkan per bulan. Biaya lain (seragam, buku, ujian) diterbitkan sekali dan bisa dicicil.</p>
${img('tagihan', 'Tagihan & Biaya: Penerbitan SPP, Penerbitan Lain, Kegiatan & Layanan, Tarif')}
<div class="dua"><div><h3 style="margin-top:0">Menerbitkan SPP bulanan</h3>${langkah('Buka tab <b>Penerbitan SPP</b>. Bagian atas menampilkan tarif SPP tiap kelas.', 'Pada jadwal penerbitan, klik <b>Terbitkan</b> di bulan yang dituju.', 'Tagihan dibuat untuk semua siswa aktif. Potongan beasiswa langsung dihitung otomatis.')}</div>
<div><h3 style="margin-top:0">Kegiatan &amp; layanan pilihan</h3>${langkah('Buat tarif dengan tipe <b>Layanan Bulanan</b> (catering, antar-jemput) atau <b>Opsional</b> (study tour, ekskul).', 'Di tab <b>Kegiatan &amp; Layanan</b>, centang siswa pesertanya. Saring per kelas atau rombel agar cepat.', 'Klik <b>Terbitkan Tagihan</b>. Hanya peserta yang ditagih.')}</div></div>
${tips('Tagihan yang sudah terbit tidak dibuat dobel walaupun tombol Terbitkan diklik lagi. Status bulan berubah menjadi "Sudah Terbit".')}`, 'Admin Unit');

bab('Mencatat pembayaran & kwitansi', `
<p class="lead">Menu ${menu('SPP › Pembayaran')} adalah meja kasir: melihat tagihan siswa, mencatat pembayaran, dan mencetak kwitansi.</p>
${img('pembayaran-siswa', 'Tab Data Siswa: cari siswa untuk melihat Kartu SPP dan Kartu Biaya Lain beserta tanggal bayarnya', 'tinggi')}
<h3>Mencatat pembayaran</h3>
${langkah('Buka tab <b>Pembayaran</b>, klik <b>➕ Catat Pembayaran</b>.', 'Ketik nama atau NISN siswa, pilih siswanya.', 'Centang bulan SPP atau biaya yang dibayar. Untuk cicilan, ubah nominalnya.', 'Pilih metode (Tunai, Transfer Bank, QRIS, dll.) dan akun penerima (Kas atau Bank), lalu klik <b>Lanjut ke Konfirmasi</b> dan <b>Simpan Pembayaran</b>.', 'Kwitansi muncul otomatis: klik <b>🖨️ Cetak</b> atau <b>📤</b> untuk mengirimnya sebagai gambar ke WhatsApp orang tua.')}
<div class="dua"><div>${tips('Orang tua yang membayar beberapa bulan sekaligus: pakai tombol <b>🗓️ Bayar Sekaligus</b> di tab Pembayaran. Untuk kakak-adik beda sekolah, pakai Bayar Sekaligus di Data Keluarga (bab berikutnya).', 'Banyak bulan')}</div>
<div>${tips('Tab <b>Konfirmasi Transfer</b> berisi bukti transfer yang dikirim orang tua dari halaman orang tua. Periksa mutasi rekening, lalu klik <b>Terima</b> agar pembayaran tercatat otomatis, atau <b>Tolak</b> dengan alasannya.', 'Transfer dari orang tua')}</div></div>`, 'Bendahara / TU');

bab('Rekap tunggakan & penagihan', `
<p class="lead">${menu('Keuangan › Rekap Tunggakan')} menampilkan tagihan yang sudah lewat jatuh tempo dan belum lunas.</p>
${img('tunggakan', 'Rekap Tunggakan: Daftar Tunggakan, Wajib Lunas, Wali Kelas, dan Pengingat WA')}
<ul class="ul"><li><b>Daftar Tunggakan</b>: per siswa dan per tagihan, lengkap dengan lama keterlambatan. Bisa diurutkan dan diunduh ke Excel.</li>
<li><b>Wajib Lunas</b>: daftar siswa yang harus melunasi sebelum ujian atau pengambilan rapor, per rombel, siap cetak dengan kolom paraf.</li>
<li><b>Wali Kelas</b>: ringkasan per rombel untuk dibagikan ke wali kelas.</li>
<li><b>Pengingat WA</b>: menyusun pesan tagihan per orang tua dan mengirimnya lewat tombol <b>Kirim WA</b> (WhatsApp di HP/komputer petugas).</li>
<li><b>Putihkan</b>: menghapus tunggakan yang dibebaskan (dengan alasan). Tercatat di laporan sebagai pemutihan, bukan pemasukan.</li></ul>
${tips('Untuk kakak-adik yang bersekolah di unit berbeda, Admin Yayasan bisa mengirim satu pesan gabungan dari Data Keluarga › Pengingat WA Bulan Ini.')}`, 'Bendahara / TU');

bab('Beasiswa & keringanan', `
<p class="lead">Potongan beasiswa otomatis mengurangi tagihan siswa penerima di semua tempat: tagihan, tunggakan, Kartu SPP, dan laporan.</p>
${img('beasiswa', 'Beasiswa: Kategori Beasiswa, Siswa Penerima, dan Laporan')}
${langkah('Tab <b>Kategori Beasiswa</b>: klik <b>+ Baru</b>. Isi nama, potongan SPP dan biaya lain (dalam <b>Rupiah</b> atau <b>Persen</b>; 100% = gratis), sumber dana (Yayasan, Donatur, BAZNAS, Pemerintah), dana tersedia, kuota penerima, dan jadwal evaluasi.',
  'Tab <b>Siswa Penerima</b>: klik <b>+ Tambah Penerima</b>, pilih siswa, kategori, tanggal mulai dan (bila ada) tanggal berakhir.',
  'Pengajuan dari TU atau orang tua berstatus <b>Diajukan</b>. Kepala Sekolah menekan <b>Setujui</b> atau <b>Tolak</b>. Potongan baru berlaku setelah disetujui.',
  'Saat jadwal evaluasi tiba, klik <b>Evaluasi</b>: pilih <b>Lanjutkan Beasiswa</b> atau <b>Tidak Lanjut</b>. Aplikasi mengingatkan beasiswa yang hampir habis masa berlakunya.')}
${tips('Tab <b>Laporan</b> merekap nilai beasiswa per kategori dan per bulan, serta laporan untuk donatur: penerima, dana tersalur, dan sisa dana. Bantuan dari luar (mis. PIP) dicatat sebagai pembayaran dengan metode <b>Bantuan Pihak Luar</b>.')}`, 'Admin Unit · Kepala Sekolah');

bab('Tabungan siswa', `
<p class="lead">${menu('Keuangan › Tabungan Siswa')} mencatat setoran dan penarikan tabungan siswa. Tabungan adalah titipan, jadi tidak dihitung sebagai pemasukan sekolah.</p>
${img('tabungan', 'Tabungan Siswa: catat setoran / penarikan dan saldo per siswa')}
${langkah('Pada <b>Catat Setoran / Penarikan</b>, pilih siswa, jenis (<b>Setor</b> atau <b>Tarik</b>), nominal, tanggal, lalu <b>Simpan</b>.', 'Tabel <b>Saldo per Siswa</b> langsung berubah. Penarikan melebihi saldo ditolak.', 'Klik nama siswa untuk membuka <b>buku tabungan</b>-nya yang bisa dicetak.')}`, 'Bendahara / TU');

bab('Laporan keuangan', `
<p class="lead">${menu('Keuangan › Laporan Keuangan')} disusun otomatis dari pembayaran, pemasukan, dan pengeluaran unit.</p>
${img('laporan', 'Laporan Keuangan: Buku Besar, Cashflow, Rekapitulasi, Laba Rugi, Neraca, Anggaran')}
<ul class="ul"><li><b>Buku Besar</b>: mutasi tiap akun (Kas, Bank, dll.) dengan saldo berjalan.</li>
<li><b>Cashflow</b>, <b>Rekapitulasi</b>, <b>Laba Rugi</b>, <b>Neraca</b>: laporan bulanan dan tahunan yang siap dicetak atau diunduh ke Excel.</li>
<li><b>Anggaran</b>: rencana pemasukan dan pengeluaran per kategori untuk satu tahun ajaran, dibandingkan dengan realisasinya.</li></ul>
${tips(`Pemasukan di luar tagihan siswa (sumbangan, sewa kantin) dan pengeluaran sekolah (gaji, listrik, ATK) dicatat di ${menu('Keuangan › Pemasukan & Pengeluaran Lain')}.`)}`, 'Admin Unit · Kepala Sekolah');

bab('Data Keluarga & Bayar Sekaligus', `
<p class="lead">${menu('Data Yayasan › Data Keluarga')} mengelompokkan kakak-adik yang bersekolah di unit mana pun, berdasarkan <b>ID Keluarga</b> yang sama. Satu keluarga cukup satu tagihan, satu pesan WA, dan bisa sekali bayar; uangnya tetap tercatat di sekolah masing-masing.</p>
${img('keluarga', 'Data Keluarga: ringkasan, pengingat WA bulan ini, dan daftar keluarga dengan tunggakan gabungan')}
<ul class="ul"><li><b>ID Keluarga terisi sendiri</b> saat siswa disimpan bila NIK ayah/ibu/wali sama dengan saudaranya yang sudah ber-ID.</li>
<li><b>Kemungkinan bersaudara</b>: siswa yang tampaknya satu keluarga (NIK sama, atau nama ayah &amp; ibu sama) tetapi belum disatukan. Periksa, lalu klik <b>Satukan</b>. <b>Buat ID Keluarga Otomatis</b> menyatukan semuanya sekaligus.</li>
<li>Urutan anak (anak ke-1 = tertua) dipakai Diskon Saudara.</li>
<li>Saring <b>Menunggak</b> atau <b>Lebih dari 1 anak</b>. <b>Tagihan Keluarga</b> mencetak rincian gabungan, <b>Kirim WA</b> mengirim tagihan ke orang tua.</li></ul>
<div class="dua">${img('keluarga-bayar', 'Bayar Sekaligus untuk semua anak dalam satu keluarga')}
<div><h3 style="margin-top:0">Bayar Sekaligus lintas unit</h3>${langkah('Klik <b>Bayar Sekaligus</b> pada keluarga tersebut.', 'Centang tagihan yang dibayar (yang sudah lewat jatuh tempo tercentang otomatis).', 'Bila uang yang diterima kurang dari total, isi <b>Jumlah diterima</b>. Uang dibagikan ke tagihan dengan jatuh tempo paling lama lebih dulu.', 'Pilih metode &amp; akun, klik <b>Simpan Pembayaran</b>. Pembayaran tercatat di buku keuangan masing-masing sekolah, lalu kwitansi gabungan siap dicetak.')}</div></div>`, 'Admin Yayasan');

bab('Pengingat WhatsApp keluarga', `
<p class="lead">Pengingat tagihan dikirim dari WhatsApp sekolah sendiri, satu keluarga satu pesan. Kakak-adik di unit mana pun digabung, jadi orang tua tidak menerima pesan berkali-kali.</p>
${img('keluarga-wa', 'Data Keluarga › Pengingat WA Bulan Ini: tombol Kirim berikutnya dan daftar status kirim')}
<h3>Mengirim pengingat bulanan</h3>
${langkah('Buka WhatsApp sekolah di HP, atau di komputer lewat <b>web.whatsapp.com</b>.', 'Di Data Keluarga › <b>Pengingat WA Bulan Ini</b>, klik <b>▶️ Kirim berikutnya</b>. WhatsApp terbuka dengan pesan yang sudah terisi: rincian tunggakan tiap anak dan tautan Cek Tagihan.', 'Tekan kirim di WhatsApp, lalu kembali ke aplikasi. Keluarga tadi tertanda <b>Dikirim</b> dan tombol pindah ke keluarga berikutnya.', 'Ulangi sampai muncul tulisan semua keluarga sudah dikirimi pengingat bulan ini.')}
<ul class="ul"><li><b>Lihat daftar</b> menampilkan semua keluarga yang menunggak beserta status bulan ini (Belum / Dikirim tanggal sekian).</li>
<li>Keluarga yang belum punya No WA dilewati; isi nomornya di Data Siswa unitnya.</li>
<li>Tanda "sudah dikirim" disimpan di komputer/HP yang dipakai. Sebaiknya pengingat dikirim dari perangkat yang sama setiap bulan. <b>Ulangi dari awal</b> menghapus tanda bulan ini.</li></ul>
${tips('Di tiap unit, menu Rekap Tunggakan › Pengingat WA juga bisa dipakai bendahara sekolah untuk mengirim pengingat siswa di sekolahnya saja.')}`, 'Admin Yayasan');

bab('Master Siswa, lanjut jenjang & diskon saudara', `
<p class="lead">${menu('Data Yayasan › Master Siswa')} adalah daftar semua siswa yayasan dengan jejaknya dari TK sampai SMA (berdasarkan NISN).</p>
${img('master-siswa', 'Master Siswa Yayasan: Semua Siswa dan Lanjut Jenjang')}
<div class="dua"><div><h3 style="margin-top:0">Lanjut Jenjang</h3>${langkah('Setelah kenaikan kelas, siswa kelas akhir (TK B, kelas 6, kelas 9) berstatus lulus.', 'Di tab <b>Lanjut Jenjang</b>, pilih unit asal, centang siswa yang melanjutkan di yayasan.', 'Klik daftarkan: data siswa dan orang tua tersalin ke unit tujuan tanpa ketik ulang. Beasiswa yang masih berlaku bisa ikut dibawa.')}</div>
<div><h3 style="margin-top:0">Diskon Saudara</h3>${langkah('Di unit, buka ${menu(\'Keuangan › Beasiswa › Diskon Saudara\')}. Tampil anak ke-2, ke-3, dst. dari keluarga yang punya anak di unit itu; urutan dihitung dari semua unit.', 'Persen potongan berlaku sama di seluruh yayasan dan hanya bisa diubah Admin Yayasan (<b>Ubah persen</b>).', 'Klik <b>Terapkan di Unit</b>. Potongan dicatat sebagai beasiswa kategori "Diskon Saudara" sehingga otomatis mengurangi tagihan.')}</div></div>
${img('beasiswa-saudara', 'Beasiswa › Diskon Saudara di unit: persen seyayasan dan urutan anak lintas unit')}`, 'Admin Yayasan');

bab('Halaman orang tua', `
<p class="lead">Orang tua mengecek tagihan dari HP tanpa akun. Bagikan alamat aplikasi + <b>#/orang-tua</b>, atau tautan di halaman masuk.</p>
<div class="hp">${img('orang-tua-masuk', 'Masuk dengan NIK orang tua + tanggal lahir anak')}${img('orang-tua', 'Data orang tua, lalu tagihan semua anak')}</div>
${langkah('Orang tua mengisi <b>NIK</b> ayah, ibu, atau wali dan <b>tanggal lahir</b> salah satu anak, lalu klik <b>Lihat Tagihan</b>. NIK diisi sekolah di Data Siswa (kolom NIK Ayah, NIK Ibu, NIK Wali).', 'Tampil data singkat orang tua, daftar semua anak yang mencantumkan NIK itu (juga kakak-adik ber-ID Keluarga sama) di unit mana pun, sisa tagihan tiap anak, dan totalnya. Rinciannya ada di bawah.', '<b>Konfirmasi Transfer</b>: orang tua memilih tagihan, mengisi nominal, tanggal, bank, dan mengunggah foto bukti. Masuk ke tab Konfirmasi Transfer di sekolah untuk diperiksa.', '<b>Ajukan Beasiswa</b>: orang tua memilih kategori dan menulis alasannya. Pengajuan masuk ke Beasiswa sekolah dengan status Diajukan.')}
${tips('Data dicocokkan di server: HP orang tua hanya menerima data keluarganya sendiri. Salah memasukkan NIK/NISN atau tanggal lahir 8 kali akan dikunci 15 menit. NIK belum didata? Orang tua bisa memakai tautan <b>Masuk dengan NISN anak</b>.', 'Keamanan')}`, 'Orang tua');

bab('Pengguna, hak akses & catatan aktivitas', `
<p class="lead">Admin mengatur siapa boleh membuka apa.</p>
${img('hakakses', 'Pengaturan Yayasan › Akun & Hak Akses: daftar akun dan menu yang boleh dibuka tiap jabatan')}
${langkah(`${menu('Pengaturan Yayasan › Akun & Hak Akses')}, bagian akun: tambah akun, pilih jabatan (Admin, Kepala Sekolah, Bendahara/TU, Staf TU) dan <b>Unit</b> (Semua (Yayasan), TK, SD, SMP, atau SMA).`, `Bagian <b>Manajemen Hak Akses</b> di tab yang sama: centang menu yang boleh dibuka tiap jabatan. Klik + di samping menu untuk mengatur sampai tingkat tab. Klik <b>Terapkan</b> untuk menyimpan.`, `${menu('Pengaturan Yayasan › Riwayat Aktivitas')}: setiap tambah, ubah, dan hapus data tercatat lengkap dengan pelaku dan waktunya.`, `${menu('Pengaturan Yayasan › Koneksi & Backup')}: status sambungan Google Sheets dan <b>Backup Semua Unit</b> ke satu file Excel. Backup satu sekolah ada di ${menu('Pengaturan Sekolah › Backup')}.`)}`, 'Admin');

bab('Akhir tahun ajaran & arsip', `
<p class="lead">Di akhir tahun ajaran, naikkan kelas siswa lalu buat tahun ajaran baru. Data tahun lama bisa diarsipkan.</p>
${img('tahun-ajaran', 'Pengaturan Sekolah › Tahun Ajaran: daftar tahun ajaran dan Arsip Tahun Ajaran')}
${langkah('Data Siswa › <b>Kenaikan Kelas</b>: naikkan siswa per kelas. Siswa kelas akhir menjadi lulus.', 'Master Siswa › <b>Lanjut Jenjang</b> (Admin Yayasan): daftarkan lulusan ke unit berikutnya di yayasan.', 'Pengaturan Sekolah › Tahun Ajaran › <b>Tambah Tahun Ajaran</b>, lalu tandai ★ sebagai aktif.', 'Terbitkan tagihan tahun ajaran baru (bab Tarif &amp; penerbitan tagihan).')}
${tips('<b>Arsip Tahun Ajaran</b> menyalin tagihan, pembayaran, beasiswa, dan anggaran satu tahun ajaran ke file Google Sheets tersendiri di Google Drive sekolah. Data di aplikasi tidak dihapus, sehingga saldo kas dan laporan tetap utuh. Arsip yang sama bisa dibuat ulang kapan saja.', 'Arsip')}`, 'Admin Unit');

bab('Tanya jawab singkat', `
<dl class="qa">
<dt>Lampu D atau K berwarna merah.</dt><dd>Sambungan ke Google Sheets terputus sesaat. Periksa internet, lalu klik Muat Ulang. Kalau tetap merah, hubungi admin untuk memeriksa Pengaturan Yayasan › Koneksi &amp; Backup.</dd>
<dt>Data yang baru saya simpan belum muncul di Dashboard yayasan.</dt><dd>Klik <b>Muat Ulang</b> di Dashboard. Ringkasan diperbarui setiap kali dibuka, dan jam "Data pukul" menunjukkan waktu pengambilannya.</dd>
<dt>Kakak-adik tidak muncul sebagai satu keluarga.</dt><dd>Lihat kotak <b>Kemungkinan bersaudara</b> di Data Keluarga lalu klik Satukan, atau samakan kolom <b>ID Keluarga</b> di Data Siswa. Paling mudah: isi NIK orang tua, ID akan terisi sendiri.</dd>
<dt>Orang tua tidak menerima pengingat WA.</dt><dd>Periksa No WA Orang Tua di Data Siswa (format 08… atau 62…) dan pastikan pesan benar-benar sudah ditekan kirim di WhatsApp. Status di Pengingat WA Bulan Ini hanya menandai bahwa WhatsApp sudah dibuka untuk keluarga itu.</dd>
<dt>Potongan beasiswa belum mengurangi tagihan.</dt><dd>Status penerima harus <b>Disetujui</b> dan tanggal tagihan berada di antara tanggal mulai dan tanggal berakhir beasiswa.</dd>
<dt>Saya salah mencatat pembayaran.</dt><dd>Di tab Pembayaran, bagian <b>Riwayat Pembayaran</b>, Admin bisa menghapus transaksi yang salah (🗑️) lalu mencatatnya ulang. Penghapusan tercatat di Log Histori.</dd>
<dt>Apakah data aman dan milik siapa?</dt><dd>Seluruh data tersimpan di Google Sheets dan Google Drive milik yayasan sendiri, dan bisa diunduh kapan saja.</dd>
</dl>`);

const CSS = `*{box-sizing:border-box}
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#1f2d24;font-size:9.8pt;line-height:1.55;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cover{height:267mm;background:#123D22;color:#fff;border-radius:6mm;padding:22mm 18mm;display:grid;grid-template-rows:auto 1fr auto;page-break-after:always;position:relative;overflow:hidden}
.cover:before{content:"";position:absolute;right:-40mm;top:-40mm;width:120mm;height:120mm;border-radius:50%;background:#1C7A3C;opacity:.55}
.cover:after{content:"";position:absolute;right:-20mm;bottom:-45mm;width:70mm;height:70mm;border-radius:50%;background:#F0B429;opacity:.18}
.cover>*{position:relative;z-index:1}.cover .top{font-weight:800;letter-spacing:.12em;color:#F0B429;font-size:10pt}
.cover h1{font-size:38pt;line-height:1.05;margin:0 0 5mm}.cover h1 span{color:#F0B429}.cover .lead{font-size:12.5pt;color:#fff;opacity:.9;max-width:135mm}
.units{display:flex;gap:3mm;margin-top:8mm}.units b{padding:2.5mm 6mm;border-radius:3mm;font-size:13pt}
.cover ol{list-style:none;padding:0;margin:0;columns:2;column-gap:10mm;font-size:10pt}.cover li{margin:0 0 2mm;break-inside:avoid;display:flex;gap:2mm}.cover li b{color:#F0B429;flex:0 0 7mm}
.cover .ver{margin-top:6mm;font-size:9pt;opacity:.7}
section{page-break-before:always}
.sh{display:flex;align-items:center;gap:4mm;margin-bottom:4mm}
.num{width:12mm;height:12mm;border-radius:3mm;background:#F0B429;color:#123D22;display:grid;place-items:center;font-size:17pt;font-weight:800;flex-shrink:0}
.sh h2{margin:0;font-size:19pt;color:#123D22;line-height:1.15}.sh .sp{margin-left:auto;background:#EEF6F0;color:#1C7A3C;font-weight:700;font-size:8.5pt;padding:1mm 3mm;border-radius:10mm;white-space:nowrap}
.lead{font-size:11pt;color:#2c3e33;margin:0 0 4mm}
h3{color:#1C7A3C;font-size:12pt;margin:5mm 0 2mm;page-break-after:avoid}
figure{margin:0 0 4mm;page-break-inside:avoid}figure img{width:100%;max-height:118mm;object-fit:cover;object-position:top;border:1px solid #d5e2d8;border-radius:3mm;display:block}
figure.tinggi img{max-height:122mm}
figcaption{font-size:8.3pt;color:#6b7a70;text-align:center;margin-top:1.5mm}
.dua{display:grid;grid-template-columns:1fr 1fr;gap:6mm;align-items:start;margin-top:2mm}.dua figure img{max-height:80mm}
.hp{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin:0 18mm 3mm}.hp figure img{max-height:120mm}
ol.lk{counter-reset:n;list-style:none;padding:0;margin:0 0 3mm}ol.lk li{counter-increment:n;position:relative;padding:0 0 0 9mm;margin:0 0 2mm;page-break-inside:avoid}
ol.lk li:before{content:counter(n);position:absolute;left:0;top:.2mm;width:6mm;height:6mm;border-radius:50%;background:#123D22;color:#F0B429;font-weight:800;font-size:8.5pt;display:grid;place-items:center}
ul.ul{margin:0 0 3mm;padding-left:5mm}ul.ul li{margin:0 0 1.5mm}
.tip{background:#EEF6F0;border-left:3px solid #1C7A3C;border-radius:2mm;padding:2.5mm 4mm;margin:2mm 0 3mm;font-size:9.3pt;page-break-inside:avoid}.tip b:first-child{color:#1C7A3C;margin-right:1mm}
.tip.awas{background:#FFF7E0;border-color:#F0B429}.tip.awas b:first-child{color:#8a5b00}
.mn{background:#F3F5F2;border:1px solid #dde5df;border-radius:1.5mm;padding:0 1.5mm;font-weight:600;white-space:nowrap;font-size:9pt}
table.t{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #d5e2d8;border-radius:3mm;overflow:hidden;margin:0 0 4mm}
table.t th{background:#123D22;color:#fff;text-align:left;padding:2.4mm 3mm;font-size:9pt}table.t td{padding:2.2mm 3mm;border-top:1px solid #e4ece6;vertical-align:top}
table.t td small{display:block;color:#6b7a70;font-size:8.3pt}table.t tr:nth-child(even) td{background:#F8FBF8}
dl.qa dt{font-weight:700;color:#123D22;margin:4mm 0 1mm}dl.qa dd{margin:0;padding-left:4mm;border-left:2px solid #d5e2d8}
.akhir{margin-top:8mm;background:#123D22;color:#fff;border-radius:4mm;padding:6mm 7mm}.akhir b{color:#F0B429}`;

function html() {
  const toc = BAB.map((b, i) => `<li><b>${i + 1}</b>${b.judul}</li>`).join('');
  const isi = BAB.map((b, i) => `<section><div class="sh"><div class="num">${i + 1}</div><h2>${b.judul}</h2>${b.siapa ? `<span class="sp">${b.siapa}</span>` : ''}</div>${b.isi}</section>`).join('\n');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Panduan Aplikasi SPP Yayasan</title><style>@page{size:A4;margin:14mm 14mm 16mm;${kaki('Panduan Aplikasi SPP Yayasan')}}@page:first{@bottom-center{content:none}}${CSS}</style></head><body>
<div class="cover"><div class="top">PANDUAN PENGGUNA</div>
<div style="align-self:center"><h1>Aplikasi SPP<br><span>Yayasan</span></h1><div class="lead">Langkah demi langkah untuk pengurus yayasan, admin sekolah, bendahara, dan staf TU: dari data siswa, tagihan, pembayaran, sampai laporan dan pengingat WhatsApp.</div>
<div class="units"><b style="background:#E07B24">TK</b><b style="background:#C0392B">SD</b><b style="background:#1E4FA0">SMP</b><b style="background:#5f6b73">SMA</b></div></div>
<div><div class="top" style="margin-bottom:3mm">ISI PANDUAN</div><ol>${toc}</ol><div class="ver">Versi aplikasi ${VERSI} · ${tanggalIndonesia()} · Gambar memakai data contoh fiktif.</div></div></div>
${isi}
<div class="akhir"><b>Butuh bantuan?</b> Klik <b>Tur</b> di bagian atas aplikasi untuk tur singkat, atau hubungi admin yayasan Anda.</div>
</body></html>`;
}

const hanyaHtml = process.argv.includes('--html');
const pdf = tulisDanCetak(DIR, 'panduan.html', html(), path.join(DIR, 'hasil', 'Panduan Aplikasi SPP Yayasan.pdf'), hanyaHtml);
if (pdf) {
  fs.copyFileSync(pdf, path.join(ROOT, 'public', 'panduan-spp-sekolah.pdf'));
  console.log('OK  hasil/' + path.basename(pdf) + '  (disalin ke public/panduan-spp-sekolah.pdf)');
} else console.log('OK  html/panduan.html');
