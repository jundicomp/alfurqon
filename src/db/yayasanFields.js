export const YAYASAN_FIELDS = [
  { key: 'Nama Yayasan', label: 'Nama Yayasan', type: 'text', required: true },
  { key: 'Ketua Yayasan', label: 'Ketua Yayasan', type: 'text' },
  { key: 'Alamat', label: 'Alamat', type: 'text' },
  { key: 'Telepon', label: 'Telepon', type: 'text' },
  { key: 'Email', label: 'Email', type: 'email' },
];

// v1.42.0: kolom persen Diskon Saudara (seyayasan). Sebelum Code.gs versi baru di-deploy,
// kolomnya tidak ada di data (adaKolomDiskon=false) -> pakai bawaan & tombol simpan ditahan.
export const KOLOM_DISKON2 = 'Diskon Saudara Anak ke-2 (%)';
export const KOLOM_DISKON3 = 'Diskon Saudara Anak ke-3 dst (%)';
export const DISKON_BAWAAN = { persen2: 10, persen3: 15 };
const angkaPersen = (v, bawaan) => (v === '' || v === undefined || v === null || isNaN(Number(v)) ? bawaan : Math.min(100, Math.max(0, Number(v))));

export function normalizeSheetYayasan(row) {
  return {
    baris: row, // baris asli: update Sheets menimpa seluruh baris, jadi kolom lain harus ikut dikirim
    adaKolomDiskon: KOLOM_DISKON2 in row,
    diskon2: angkaPersen(row[KOLOM_DISKON2], DISKON_BAWAAN.persen2),
    diskon3: angkaPersen(row[KOLOM_DISKON3], DISKON_BAWAAN.persen3),
    nama: String(row['Nama Yayasan'] ?? '').trim(),
    ketua: String(row['Ketua Yayasan'] ?? '').trim(),
    alamat: String(row['Alamat'] ?? '').trim(),
    telepon: String(row['Telepon'] ?? '').trim(),
    email: String(row['Email'] ?? '').trim(),
    logo: row['Logo'] ? String(row['Logo']) : null,
  };
}
