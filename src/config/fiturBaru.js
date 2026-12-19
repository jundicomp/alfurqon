// Penanda "BARU" di menu, tab, dan tombol -- supaya pihak sekolah bisa membedakan
// fitur lama dengan tambahan di rilis terbaru.
//
// Cara pakai tiap rilis:
//  - Ganti VERSI_FITUR_BARU dan isi FITUR_BARU dengan id tempat yang mau ditandai.
//  - Id yang dikenal: 'grup.<id grup>', 'menu.<pageId>', 'tab.<pageId>.<tabId>',
//    atau id bebas utk tombol/bagian tertentu (mis. 'kartu-spp.cetak').
//  - Untuk menyembunyikan semua penanda: TAMPILKAN_LABEL_BARU = false.
export const TAMPILKAN_LABEL_BARU = true;
export const VERSI_FITUR_BARU = '1.32.0';

const FITUR_BARU = new Set([
  'grup.keuangan',
  'menu.tunggakan',
  'tab.tunggakan.wajib',
  'tab.tunggakan.wali',
  'grup.spp',
  'menu.pembayaran',
  'tab.pembayaran.siswa',
  'kartu-spp.cetak',
]);

export function isBaru(id) {
  return TAMPILKAN_LABEL_BARU && FITUR_BARU.has(id);
}
