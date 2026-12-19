// Penanda "BARU" di menu, tab, dan tombol -- supaya pihak sekolah bisa membedakan
// fitur lama dengan tambahan pembaruan, dan bisa MENGHITUNG berapa fitur yg sudah ditambah.
//
// Daftar ini MENUMPUK: setiap rilis, TAMBAHKAN entri baru di PALING BAWAH RILIS_BARU
// (jangan hapus/ganti rilis sebelumnya). Setiap fitur otomatis dapat nomor urut tetap
// (1, 2, 3, ...) sesuai urutan di sini, tampil sebagai "BARU 1", "BARU 2", dst.
//  - fitur:    tempat fitur itu sendiri (tab/tombol), diberi nomor.
//  - penunjuk: menu/grup yg mengarah ke fitur itu, tampil "BARU" tanpa nomor (atau titik
//              merah saat menu diciutkan). Id: 'grup.<id>', 'menu.<pageId>', 'tab.<pageId>.<tabId>'.
// Untuk menyembunyikan semua penanda: TAMPILKAN_LABEL_BARU = false.
export const TAMPILKAN_LABEL_BARU = true;

export const RILIS_BARU = [
  {
    versi: '1.32.0',
    fitur: [
      { id: 'tab.tunggakan.wajib', nama: 'Daftar siswa wajib lunas' },
      { id: 'tab.tunggakan.wali', nama: 'Laporan wali kelas' },
      { id: 'kartu-spp.cetak', nama: 'Kartu SPP: tanggal bayar & cetak' },
    ],
    penunjuk: ['grup.keuangan', 'menu.tunggakan', 'grup.spp', 'menu.pembayaran', 'tab.pembayaran.siswa'],
  },
  {
    versi: '1.33.0',
    fitur: [
      { id: 'tab.beasiswa.kategori', nama: 'Beasiswa: potongan persen, sumber dana, kuota, evaluasi' },
      { id: 'tab.beasiswa.siswa', nama: 'Beasiswa: tanggal berakhir, riwayat, persetujuan, pengingat' },
      { id: 'tab.beasiswa.laporan', nama: 'Laporan beasiswa: rekap, donatur, bantuan luar' },
    ],
    penunjuk: ['grup.keuangan', 'menu.beasiswa'],
  },
];

export const VERSI_FITUR_BARU = RILIS_BARU[RILIS_BARU.length - 1].versi;

// id fitur -> { nomor, versi, nama }
const NOMOR = new Map();
const PENUNJUK = new Map(); // id penunjuk -> versi terbaru yg menunjuknya
RILIS_BARU.forEach(r => {
  r.fitur.forEach(f => NOMOR.set(f.id, { nomor: NOMOR.size + 1, versi: r.versi, nama: f.nama }));
  r.penunjuk.forEach(p => PENUNJUK.set(p, r.versi));
});

export const JUMLAH_FITUR_BARU = NOMOR.size;

export function isBaru(id) {
  return TAMPILKAN_LABEL_BARU && (NOMOR.has(id) || PENUNJUK.has(id));
}

// { nomor, versi, nama } utk fitur bernomor; { versi } utk penunjuk; null kalau bukan.
export function infoBaru(id) {
  if (!TAMPILKAN_LABEL_BARU) return null;
  if (NOMOR.has(id)) return NOMOR.get(id);
  if (PENUNJUK.has(id)) return { versi: PENUNJUK.get(id) };
  return null;
}
