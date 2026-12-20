// Penanda "BARU" bernomor di menu, grup, tab, dan tombol -- supaya pihak sekolah bisa
// membedakan fitur lama dengan tambahan, dan J bisa menyebut "BARU nomor sekian" saat
// diagnosa/perbaikan.
//
// ATURAN (permintaan J):
//  - SETIAP tanda dapat nomor urut 1, 2, 3, ... sesuai urutan di daftar ini, termasuk
//    tanda di menu & grup.
//  - Daftar ini MENUMPUK. Setiap rilis, TAMBAHKAN entri baru di PALING BAWAH. Jangan hapus
//    atau ubah urutan yg lama supaya nomornya tetap.
//  - Tanda hanya dihapus kalau J memerintahkan (setelah dikoreksi). Untuk itu isi
//    `selesai: true` pada tanda tsb, BUKAN dihapus dari daftar, supaya nomor yg lain tetap.
//  - Id: 'grup.<id grup>', 'menu.<alamat menu>', 'tab.<pageId>.<tabId>', atau id bebas
//    (mis. 'kartu-spp.cetak'). Id yg sudah ada di rilis sebelumnya tidak perlu diulang.
//  - ke: alamat tujuan saat tanda diklik di halaman Daftar Tanda BARU (#/tanda-baru);
//    '?tab=<tabId>' membuka tab tsb. petunjuk: keterangan tambahan (opsional).
// Untuk menyembunyikan SEMUA penanda sekaligus: TAMPILKAN_LABEL_BARU = false.
export const TAMPILKAN_LABEL_BARU = true;

export const RILIS_BARU = [
  {
    versi: '1.32.0',
    tanda: [
      { id: 'grup.spp', nama: 'Grup menu SPP', ke: '/pembayaran', petunjuk: 'Grup SPP di menu samping' },
      { id: 'menu.pembayaran', nama: 'Menu Pembayaran', ke: '/pembayaran' },
      { id: 'tab.pembayaran.siswa', nama: 'Tab Data Siswa (Kartu SPP)', ke: '/pembayaran?tab=siswa' },
      { id: 'kartu-spp.cetak', nama: 'Kartu SPP: tanggal bayar & tombol cetak', ke: '/pembayaran?tab=siswa', petunjuk: 'Cari & pilih satu siswa, kartunya muncul di bawah' },
      { id: 'grup.keuangan', nama: 'Grup menu Keuangan', ke: '/tunggakan', petunjuk: 'Grup Keuangan di menu samping' },
      { id: 'menu.tunggakan', nama: 'Menu Rekap Tunggakan', ke: '/tunggakan' },
      { id: 'tab.tunggakan.wajib', nama: 'Tab Wajib Lunas', ke: '/tunggakan?tab=wajib' },
      { id: 'tab.tunggakan.wali', nama: 'Tab Laporan Wali Kelas', ke: '/tunggakan?tab=wali' },
    ],
  },
  {
    versi: '1.33.0',
    tanda: [
      { id: 'menu.beasiswa', nama: 'Menu Beasiswa', ke: '/beasiswa' },
      { id: 'tab.beasiswa.kategori', nama: 'Tab Kategori Beasiswa: potongan persen, sumber dana, kuota, evaluasi', ke: '/beasiswa?tab=kategori' },
      { id: 'tab.beasiswa.siswa', nama: 'Tab Siswa Penerima: tanggal berakhir, riwayat, persetujuan, pengingat', ke: '/beasiswa?tab=siswa' },
      { id: 'tab.beasiswa.laporan', nama: 'Tab Laporan Beasiswa: rekap, donatur, bantuan luar', ke: '/beasiswa?tab=laporan' },
    ],
  },
  {
    versi: '1.34.0',
    tanda: [
      { id: 'login.orang-tua', nama: 'Halaman Cek Tagihan untuk orang tua, tanpa akun', ke: '/orang-tua', petunjuk: 'Tautannya ada di layar login; bisa dibagikan ke orang tua' },
      { id: 'tab.pembayaran.konfirmasi', nama: 'Tab Konfirmasi Transfer dari orang tua', ke: '/pembayaran?tab=konfirmasi' },
      { id: 'tab.tunggakan.wa', nama: 'Tab Pengingat WA', ke: '/tunggakan?tab=wa' },
      { id: 'menu.keluarga', nama: 'Menu Data Keluarga (kakak-adik lintas unit, tagihan keluarga)', ke: '/keluarga', petunjuk: 'Ada di tampilan Yayasan' },
      { id: 'form-siswa.ortu', nama: 'Kolom No. WhatsApp Orang Tua & ID Keluarga di Data Siswa', ke: '/siswa', petunjuk: 'Buka/edit salah satu siswa' },
    ],
  },
  {
    versi: '1.35.0',
    tanda: [
      { id: 'menu.master-siswa', nama: 'Menu Master Siswa Yayasan', ke: '/master-siswa', petunjuk: 'Ada di tampilan Yayasan' },
      { id: 'tab.master.siswa', nama: 'Tab Semua Siswa: daftar lintas unit dan jejak TK sampai SMA', ke: '/master-siswa?tab=siswa' },
      { id: 'tab.master.jenjang', nama: 'Tab Lanjut Jenjang: lulusan langsung didaftarkan ke unit berikutnya', ke: '/master-siswa?tab=jenjang' },
      { id: 'master.beasiswa-ikut', nama: 'Pilihan: beasiswa ikut naik jenjang', ke: '/master-siswa?tab=jenjang' },
      { id: 'tab.master.saudara', nama: 'Tab Diskon Saudara otomatis (sejak v1.42.0 di menu Beasiswa tiap unit)', ke: '/beasiswa?tab=saudara', petunjuk: 'Buka di salah satu unit' },
      { id: 'master.kenaikan-info', nama: 'Petunjuk Lanjut Jenjang di Kenaikan Kelas', ke: '/siswa?tab=kenaikan', petunjuk: 'Buka di salah satu unit (TK, SD, atau SMP)' },
    ],
  },
  {
    versi: '1.36.0',
    tanda: [
      { id: 'tab.tagihan.peserta', nama: 'Tab Kegiatan & Layanan: tagihan hanya untuk siswa peserta (study tour, catering, antar-jemput)', ke: '/tagihan?tab=peserta' },
      { id: 'menu.tabungan', nama: 'Menu Tabungan Siswa (setor, tarik, buku tabungan)', ke: '/tabungan' },
      { id: 'tab.laporan.anggaran', nama: 'Tab Anggaran & Realisasi di Laporan Keuangan', ke: '/laporan-keuangan?tab=anggaran' },
    ],
  },
  {
    versi: '1.37.0',
    tanda: [
      { id: 'yayasan.data-cepat', nama: 'Dashboard Yayasan langsung tampil dari data terakhir (label Data pukul ... + Muat Ulang)', ke: '/dashboard-yayasan' },
    ],
  },
  {
    versi: '1.38.0',
    tanda: [
      { id: 'keluarga.bayar-sekaligus', nama: 'Bayar Sekaligus Keluarga: satu kali bayar untuk semua anak lintas unit + kwitansi gabungan', ke: '/keluarga' },
      { id: 'yayasan.wa-otomatis', nama: 'Pengingat WA Bulan Ini: kirim manual satu per satu ke keluarga yang menunggak, dengan tanda sudah dikirim', ke: '/keluarga' },
      { id: 'ta.arsip', nama: 'Arsip Tahun Ajaran ke file Google Sheets tersendiri', ke: '/pengaturan-sekolah?tab=tahun', petunjuk: 'Buka di salah satu unit' },
    ],
  },
  {
    versi: '1.39.0',
    tanda: [
      { id: 'ortu.nik', nama: 'Cek Tagihan orang tua: masuk dengan NIK ayah/ibu/wali, semua anak tampil sekaligus didahului data orang tua', ke: '/orang-tua' },
      { id: 'form-siswa.nik', nama: 'Kolom NIK Ayah, NIK Ibu, Nama Wali, dan NIK Wali di Data Siswa', ke: '/siswa', petunjuk: 'Buka/edit salah satu siswa' },
    ],
  },
  {
    versi: '1.40.0',
    tanda: [
      { id: 'menu.dashboard-pengurus', nama: 'Rekapitulasi di Dashboard: angka utama, peringatan, perlu keputusan, perbandingan unit, tren, umur tunggakan, anggaran, beasiswa, arah jangka panjang', ke: '/dashboard-yayasan' },
      { id: 'pengurus.dashboard', nama: 'Peran Pengurus Yayasan: akun ketua/pengurus yang hanya bisa melihat', ke: '/pengaturan-yayasan?tab=akun', petunjuk: 'Pilih Role "Pengurus Yayasan" saat menambah akun' },
      { id: 'pengurus.cetak', nama: 'Cetak Rekapitulasi untuk rapat pengurus (bisa disimpan sebagai PDF)', ke: '/dashboard-yayasan' },
      { id: 'login.pengurus', nama: 'Akun demo-pengurus untuk mencoba tampilan pengurus', ke: '/dashboard-yayasan' },
    ],
  },
  {
    versi: '1.41.0',
    tanda: [
      { id: 'menu.pengaturan-yayasan', nama: 'Pengaturan Yayasan jadi satu halaman bertab: Profil, Akun & Hak Akses, Koneksi & Backup, Riwayat Aktivitas', ke: '/pengaturan-yayasan' },
      { id: 'pengaturan.backup-yayasan', nama: 'Backup semua unit (TK, SD, SMP, SMA) sekaligus dalam satu file Excel', ke: '/pengaturan-yayasan?tab=koneksi' },
      { id: 'menu.pengaturan-sekolah', nama: 'Pengaturan Sekolah jadi satu halaman bertab: Profil Sekolah, Tahun Ajaran, Backup', ke: '/pengaturan-sekolah', petunjuk: 'Buka di salah satu unit' },
      { id: 'grup.data-sekolah', nama: 'Kelompok menu Data Sekolah: Data Siswa, Kelas & Rombel, Guru & Staff', ke: '/siswa', petunjuk: 'Buka di salah satu unit' },
      { id: 'pengaturan.sekolah', nama: 'Backup data sekolah kini lengkap: beasiswa, tabungan, anggaran, buku besar ikut tersimpan', ke: '/pengaturan-sekolah?tab=backup', petunjuk: 'Buka di salah satu unit' },
    ],
  },  {
    versi: '1.42.0',
    tanda: [
      { id: 'keluarga.kandidat', nama: 'Kotak "Kemungkinan bersaudara" di Data Keluarga: kakak-adik yang belum disatukan, tinggal tekan Satukan', ke: '/keluarga' },
      { id: 'keluarga.cara-kerja', nama: 'Penjelasan cara kerja Data Keluarga (4 langkah) di halaman itu sendiri', ke: '/keluarga' },
      { id: 'siswa.id-keluarga-otomatis', nama: 'ID Keluarga terisi sendiri saat siswa disimpan bila NIK orang tuanya sama dengan saudaranya', ke: '/siswa', petunjuk: 'Buka di salah satu unit, tambah atau edit siswa' },
      { id: 'beasiswa.persen-yayasan', nama: 'Persen Diskon Saudara berlaku sama di seluruh yayasan (diubah oleh Admin Yayasan)', ke: '/beasiswa?tab=saudara', petunjuk: 'Buka di salah satu unit' },
    ],
  },
];

export const VERSI_FITUR_BARU = RILIS_BARU[RILIS_BARU.length - 1].versi;

// id -> { nomor, versi, nama, selesai }
const TANDA = new Map();
RILIS_BARU.forEach(r => r.tanda.forEach(t => {
  if (!TANDA.has(t.id)) TANDA.set(t.id, { id: t.id, nomor: TANDA.size + 1, versi: r.versi, nama: t.nama, ke: t.ke || '', petunjuk: t.petunjuk || '', selesai: !!t.selesai });
}));

export const JUMLAH_FITUR_BARU = [...TANDA.values()].filter(t => !t.selesai).length;

// Semua tanda (yg belum selesai) berurutan dari nomor 1 -- utk halaman Daftar Tanda BARU.
export function daftarTandaBaru() {
  return TAMPILKAN_LABEL_BARU ? [...TANDA.values()].filter(t => !t.selesai) : [];
}

export function infoBaru(id) {
  if (!TAMPILKAN_LABEL_BARU) return null;
  const t = TANDA.get(id);
  return t && !t.selesai ? t : null;
}

export function isBaru(id) {
  return !!infoBaru(id);
}
