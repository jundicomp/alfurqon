// Data fitur per unit (pengganti gen.py + dict OV di comp.py).
// Ubah fitur di sini lalu jalankan `node buat.mjs` (lihat README.md).
// Status: T = Tersedia, P = Pengembangan.
// Status di dokumen Perbandingan: 'a' = ada, 's' = sebagian, 'n' = belum (lihat CATATAN_DEMO).
export const T = 't', P = 'p';

// Profil tiap unit -- harus sejalan dengan src/config/units.js.
export const PROFIL = {
  tk: { kode: 'TK', nama: 'Taman Kanak-kanak', warna: '#E07B24', tingkat: 'TK A dan TK B', rombel: 'A1, B1', naik: 'TK A naik ke TK B', akhir: 'TK B', lanjut: 'SD', dana: 'dana BOP', kegiatan: 'Wisata edukasi, pentas akhir tahun TK B' },
  sd: { kode: 'SD', nama: 'Sekolah Dasar', warna: '#C0392B', tingkat: 'kelas 1–6', rombel: '1A, 1B', naik: 'kelas 1–5 naik sekaligus', akhir: 'kelas 6', lanjut: 'SMP', dana: 'dana BOS', kegiatan: 'Study tour, perpisahan kelas 6' },
  smp: { kode: 'SMP', nama: 'Sekolah Menengah Pertama', warna: '#1E4FA0', tingkat: 'kelas 7–9', rombel: '7A, 7B', naik: 'kelas 7–8 naik sekaligus', akhir: 'kelas 9', lanjut: 'SMA', dana: 'dana BOS', kegiatan: 'Study tour, perkemahan, perpisahan kelas 9' },
  sma: { kode: 'SMA', nama: 'Sekolah Menengah Atas', warna: '#5F6B73', tingkat: 'kelas 10–12', rombel: '10-1, 10-2', naik: 'kelas 10–11 naik sekaligus', akhir: 'kelas 12', lanjut: null, dana: 'dana BOS', kegiatan: 'Study tour, praktikum, perpisahan kelas 12' },
};

const r = (id, f, d, s = T) => ({ id, f, d, s });

export function daftarFitur(u) {
  const lulus = u.lanjut
    ? r('lulus', `Kelulusan ke ${u.lanjut} yayasan`, `Siswa ${u.akhir} yang lulus langsung didaftarkan ke ${u.lanjut} yayasan tanpa daftar ulang.`)
    : r('lulus', 'Kelulusan & data alumni', 'Siswa kelas 12 ditandai lulus sekaligus; biodata dan riwayat pembayarannya tetap tersimpan.');
  const S = [
    { no: '1', jud: 'Data Siswa', desc: `Mengelola seluruh data siswa ${u.kode} dalam satu tempat, dari pendaftaran sampai lulus.`, ico: '🎒', rows: [
      r('biodata', 'Biodata lengkap siswa', 'Nama, NISN, NIK, tempat & tanggal lahir, alamat, serta status siswa (aktif, pindah, lulus).'),
      r('input', 'Input data mudah', 'Diisi satu per satu, atau sekaligus banyak menggunakan file Excel.'),
      r('rombel', 'Pembagian kelas & rombel', `Siswa dikelompokkan per tingkat (${u.tingkat}) dan rombongan belajar (${u.rombel}, dst.).`),
      r('naik', 'Kenaikan kelas sekaligus', 'Seluruh siswa dinaikkan kelasnya dalam satu langkah; riwayat kelas tetap tersimpan.'),
      r('ganda', 'Pemeriksaan data ganda', 'Tanda otomatis jika ada siswa terdaftar dua kali atau NISN yang sama.'),
      lulus,
      r('kartu', 'Kartu SPP siswa', 'Kartu digital berisi catatan pembayaran setahun, bisa dikirim ke orang tua.'),
      r('wajib', 'Daftar siswa wajib lunas', 'Daftar siswa yang perlu melunasi tunggakan sebelum ujian atau pembagian rapor.')] },
    { no: '2', jud: 'Data Guru', desc: 'Mengelola data guru, staf, dan pengguna aplikasi.', ico: '👩‍🏫', rows: [
      r('guru', 'Data guru & staf', 'Nama, NIP/NUPTK, jabatan, mata pelajaran, dan status kepegawaian.'),
      r('wali', 'Wali kelas', 'Setiap rombongan belajar memiliki wali kelas yang tercatat.'),
      r('akun', 'Akun pengguna', 'Kepala sekolah, bendahara, staf TU, dan kasir memiliki akun masing-masing.'),
      r('hak', 'Pengaturan hak akses', 'Sekolah menentukan menu yang boleh dibuka tiap jabatan, mis. kasir hanya mencatat pembayaran.'),
      r('log', 'Catatan aktivitas', 'Setiap perubahan data tercatat: siapa yang mengubah dan kapan.'),
      r('lapwali', 'Laporan wali kelas', 'Wali kelas dapat melihat siswa di kelasnya yang belum membayar.')] },
    { no: '3', jud: 'Data Orang Tua', desc: 'Menghubungkan sekolah dengan orang tua atau wali siswa.', ico: '👨‍👩‍👧', rows: [
      r('ortu', 'Data orang tua', 'Nama ayah dan ibu beserta pekerjaannya.'),
      r('keluarga', 'Satu keluarga, banyak anak', 'Satu data orang tua terhubung ke beberapa anak, termasuk di unit lain milik yayasan.'),
      r('tagkel', 'Tagihan keluarga', 'Tagihan semua anak dijumlahkan sehingga orang tua cukup membayar sekali.'),
      r('wa', 'Pengingat lewat WhatsApp', 'Pesan pengingat lengkap dengan rincian tagihan, dikirim ke WhatsApp orang tua.'),
      r('portal', 'Halaman khusus orang tua', 'Orang tua mengecek tagihan dan riwayat bayar semua anaknya sekaligus dengan NIK orang tua/wali + tanggal lahir anak.')] },
  ];
  const K = [
    ['a', 'Pemasukan', [
      r('spp', 'Pembayaran SPP', 'Mencatat pembayaran SPP bulanan, tunai maupun transfer.'),
      r('kwitansi', 'Kwitansi otomatis', 'Setiap pembayaran menghasilkan kwitansi yang bisa dicetak atau dikirim sebagai gambar.'),
      r('cicil', 'Bayar beberapa bulan / cicilan', 'Pembayaran sekaligus untuk beberapa bulan, atau dicicil.'),
      r('lain', 'Pemasukan lain', `Dana di luar SPP seperti donasi, bantuan, atau ${u.dana}.`),
      r('rekap', 'Rekap harian & bulanan', 'Jumlah uang masuk hari ini dan bulan ini.'),
      r('tabungan', 'Tabungan siswa', 'Mencatat setoran dan penarikan tabungan siswa.'),
      r('konfirmasi', 'Konfirmasi transfer', 'Orang tua mengirim bukti transfer, bendahara memeriksa lalu mencatatnya.')]],
    ['b', 'Biaya-biaya', [
      r('tarif', 'Daftar tarif', 'Besaran SPP dan biaya lain (uang pangkal, buku, seragam) diatur per tingkat.'),
      r('terbit', 'Penerbitan tagihan', 'Tagihan SPP diterbitkan setiap bulan untuk seluruh siswa.'),
      r('bertahap', 'Biaya yang bisa dicicil', 'Misalnya uang pangkal dapat dibayar bertahap.'),
      r('tunggakan', 'Daftar tunggakan', 'Siswa yang belum membayar, jumlahnya, dan sudah berapa lama.'),
      r('hapus', 'Penghapusan tunggakan', 'Tunggakan dapat dihapus dengan alasan yang tercatat.'),
      r('keluar', 'Pengeluaran sekolah', 'Mencatat biaya operasional seperti listrik, alat tulis, dan honor.'),
      r('kegiatan', 'Biaya kegiatan per kelas', `${u.kegiatan}, dsb. hanya ditagihkan ke kelas yang ikut.`),
      r('layanan', 'Biaya layanan pilihan', 'Catering, antar-jemput, dan ekstrakurikuler hanya untuk siswa peserta.')]],
    ['c', 'Laporan Keuangan', [
      r('labarugi', 'Laba rugi', 'Perbandingan seluruh pemasukan dan pengeluaran sekolah.'),
      r('bukubesar', 'Buku besar', 'Catatan rinci keluar-masuk uang per akun.'),
      r('aruskas', 'Arus kas', 'Aliran uang masuk dan keluar dari waktu ke waktu.'),
      r('neraca', 'Neraca', 'Gambaran harta dan kewajiban sekolah.'),
      r('rekaptung', 'Rekap tunggakan', 'Total tunggakan per kelas dan per siswa.'),
      r('unduh', 'Unduh laporan', 'Ekspor laporan ke Excel atau PDF.'),
      r('anggaran', 'Anggaran & realisasi', 'Perbandingan rencana anggaran dengan pemakaian di tahun ajaran berjalan.'),
      r('keyayasan', 'Laporan ke yayasan', `Laporan ${u.kode} otomatis masuk ke rekap yayasan tanpa dikirim manual.`)]],
  ];
  const B = [
    ['a', 'Jenis Beasiswa', [
      r('kategori', 'Kategori beasiswa', 'Misalnya Anak Yatim, Prestasi, Kurang Mampu, atau Anak Guru/Karyawan.'),
      r('potongan', 'Besaran potongan', 'Dalam persen atau nominal, untuk SPP maupun biaya lain.'),
      r('berlaku', 'Masa berlaku', 'Per tahun ajaran atau untuk periode tertentu.'),
      r('kuota', 'Batas jumlah penerima', 'Misalnya beasiswa prestasi untuk maksimal 10 siswa.'),
      r('sumber', 'Sumber dana', 'Dari yayasan, donatur, BAZNAS, atau pemerintah.')]],
    ['b', 'Penerima Beasiswa', [
      r('penetapan', 'Penetapan penerima', 'Siswa didaftarkan ke kategori beasiswa yang sesuai.'),
      r('otomatis', 'Potongan otomatis', 'Saat tagihan diterbitkan, potongan langsung diterapkan tanpa hitung manual.'),
      r('riwayat', 'Riwayat beasiswa', 'Catatan beasiswa yang pernah diterima setiap siswa.'),
      r('ajuortu', 'Pengajuan oleh orang tua', 'Orang tua mengajukan dan mengunggah dokumen (SKTM, rapor, sertifikat).'),
      r('setuju', 'Proses persetujuan', 'Diperiksa TU, lalu disetujui kepala sekolah atau yayasan.'),
      r('evaluasi', 'Evaluasi berkala', 'Misalnya beasiswa prestasi ditinjau ulang setiap semester.'),
      r('ingat', 'Pengingat masa berlaku', 'Pemberitahuan saat beasiswa siswa akan berakhir.')]],
    ['c', 'Laporan Beasiswa', [
      r('semua', 'Terhitung di semua laporan', 'Potongan beasiswa tercermin di tagihan, tunggakan, dan laporan keuangan.'),
      r('rekapbea', 'Rekap nilai beasiswa', 'Total nilai per kategori dan per bulan.'),
      r('donatur', 'Laporan untuk donatur', 'Daftar penerima, nilai yang disalurkan, dan sisa dana.'),
      r('luar', 'Bantuan dari luar', 'Bantuan seperti PIP dicatat sebagai pembayaran atas nama siswa.'),
      r('saudara', 'Diskon saudara otomatis', 'Untuk siswa yang memiliki kakak/adik di unit lain yayasan.'),
      u.lanjut
        ? r('ikut', 'Beasiswa ikut naik jenjang', `Tetap berlaku saat siswa pindah dari ${u.kode} ke ${u.lanjut} yayasan.`)
        : r('ikut', 'Beasiswa ikut naik jenjang', 'Beasiswa siswa dari SMP yayasan ikut tersalin saat masuk SMA.')]],
  ];
  return { S, K, B };
}

// Status di versi demo yang berbeda dari "ada", plus keterangannya (dokumen Perbandingan).
export function catatanDemo(u) {
  return {
    ortu: ['a', 'Nama ayah, ibu, dan pekerjaan sudah ada di data siswa.'],
    lulus: u.lanjut
      ? ['a', `Master Siswa > Lanjut Jenjang: lulusan ${u.akhir} didaftarkan ke ${u.lanjut} yayasan tanpa isi data ulang.`]
      : ['a', 'Kenaikan Kelas > proses lulus: siswa kelas 12 ditandai lulus, datanya tetap tersimpan.'],
    saudara: ['a', 'Beasiswa > Diskon Saudara: potongan persen (sama seyayasan) untuk anak ke-2 dan ke-3 dst.; urutan anak dihitung lintas unit dari ID Keluarga, yang terisi sendiri dari NIK orang tua.'],
    ikut: ['a', 'Beasiswa yang masih berlaku ikut tersalin saat siswa didaftarkan ke jenjang berikutnya.'],
    setuju: ['a', 'Pengajuan oleh TU atau orang tua, disetujui atau ditolak Kepala Sekolah.'],
    potongan: ['a', 'Potongan bisa dalam rupiah atau persen, untuk SPP maupun biaya lain.'],
    berlaku: ['a', 'Tanggal mulai dan tanggal berakhir; tercatat per tahun ajaran.'],
    riwayat: ['a', 'Semua catatan beasiswa per tahun ajaran, termasuk yang sudah berhenti.'],
    keyayasan: ['a', 'Sudah berjalan lewat Rekapitulasi di Dashboard yayasan, bisa dibuka admin yayasan maupun ketua/pengurus yang hanya melihat.'],
    unduh: ['a', 'Ekspor Excel dan cetak/simpan PDF dari browser.'],
    kwitansi: ['a', 'Kwitansi bisa dicetak atau disimpan sebagai gambar.'],
    hak: ['a', 'Menu per jabatan diatur di Manajemen Hak Akses; ada juga peran Pengurus Yayasan yang hanya bisa melihat.'],
    kartu: ['a', 'Kartu 12 bulan dengan tanggal bayar; bisa dicetak atau dikirim sebagai gambar.'],
    wajib: ['a', 'Rekap Tunggakan > Wajib Lunas: per rombel, siap cetak dengan kolom paraf.'],
    wa: ['a', 'Pesan pengingat sudah terisi lengkap, dikirim sekali klik dari WhatsApp sekolah; Data Keluarga menggabungkan kakak-adik dan menandai yang sudah dikirim bulan ini.'],
    tagkel: ['a', 'Data Keluarga > Bayar Sekaligus: satu kali bayar untuk semua anak lintas unit, otomatis dicatat ke sekolah masing-masing, kwitansi gabungan.'],
    tabungan: ['a', 'Menu Tabungan Siswa: setor, tarik, saldo per siswa, dan buku tabungan yang bisa dicetak.'],
    kegiatan: ['a', 'Tagihan & Biaya > Kegiatan & Layanan: biaya ditagihkan hanya ke siswa peserta, bisa disaring per kelas/rombel.'],
    layanan: ['a', 'Tarif tipe Layanan Bulanan (catering, antar-jemput) ditagih per bulan ke pelanggan saja.'],
    anggaran: ['a', 'Laporan Keuangan > Anggaran: rencana per kategori dibanding pemasukan/pengeluaran tahun ajaran.'],
    lapwali: ['a', 'Rekap Tunggakan > Wali Kelas: ringkasan per rombel dan rincian siswa.'],
  };
}
