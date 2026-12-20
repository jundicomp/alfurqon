import { TINGKAT_OPTIONS } from './kelasFields';
// Urutan & nama key HARUS sama persis dengan header di Google Sheets / Code.gs.
// "Status" & "Jenis Pendaftaran" SENGAJA ditaruh di AKHIR (bukan disisip di tengah)
// supaya kompatibel mundur dgn data siswa yang sudah ada -- baris lama otomatis
// dianggap Status="Aktif" & Jenis Pendaftaran="Siswa Baru" (lihat normalizeSheetSiswa).
export const SISWA_HEADERS = [
  'No', 'Kabupaten/Kota', 'NPSN', 'NSM', 'Jenjang', 'Kelas/Tingkat',
  'Nama Lengkap', 'NISN', 'NIK', 'Tempat Lahir', 'Tanggal Lahir',
  'Jenis Kelamin', 'Alamat', 'Nama Ayah Kandung', 'Nama Ibu Kandung', 'Pekerjaan',
  'Status', 'Jenis Pendaftaran',
  // Sejak v1.34.0 (sisi orang tua). 'Rombel' ada di sheet di antara keduanya, diisi lewat menu Rombel.
  'No WA Orang Tua', 'ID Keluarga',
  // Sejak v1.39.0: NIK orang tua/wali = kunci masuk halaman Cek Tagihan orang tua.
  'NIK Ayah', 'NIK Ibu', 'Nama Wali', 'NIK Wali',
];

export const STATUS_SISWA_OPTIONS = ['Aktif', 'Lulus', 'Pindah', 'Berhenti'];
export const JENIS_PENDAFTARAN_OPTIONS = ['Siswa Baru', 'Pindahan', 'Lanjutan Yayasan'];

// Field utk form (semua header KECUALI "No", yang otomatis dari Sheet)
export const SISWA_FIELDS = [
  { key: 'Kabupaten/Kota', label: 'Kabupaten / Kota', type: 'text' },
  { key: 'NPSN', label: 'NPSN', type: 'text' },
  { key: 'NSM', label: 'NSM', type: 'text' },
  { key: 'Jenjang', label: 'Jenjang', type: 'select', options: ['TK', 'SD', 'SMP', 'SMA'] },
  { key: 'Kelas/Tingkat', label: 'Kelas / Tingkat', type: 'select', options: TINGKAT_OPTIONS },
  { key: 'Nama Lengkap', label: 'Nama Lengkap', type: 'text', required: true },
  { key: 'NISN', label: 'NISN', type: 'text' },
  { key: 'NIK', label: 'NIK', type: 'text' },
  { key: 'Tempat Lahir', label: 'Tempat Lahir', type: 'text' },
  { key: 'Tanggal Lahir', label: 'Tanggal Lahir', type: 'date' },
  { key: 'Jenis Kelamin', label: 'Jenis Kelamin', type: 'select', options: ['Laki-laki', 'Perempuan'] },
  { key: 'Alamat', label: 'Alamat', type: 'textarea' },
  { key: 'Nama Ayah Kandung', label: 'Nama Ayah Kandung', type: 'text' },
  { key: 'Nama Ibu Kandung', label: 'Nama Ibu Kandung', type: 'text' },
  { key: 'Pekerjaan', label: 'Pekerjaan (Orang Tua)', type: 'text' },
  { key: 'No WA Orang Tua', label: 'No. WhatsApp Orang Tua', type: 'text', placeholder: 'mis. 081234567890' },
  { key: 'ID Keluarga', label: 'ID Keluarga', type: 'text', placeholder: 'kosongkan: terisi sendiri bila NIK ortu sama dgn saudaranya' },
  { key: 'NIK Ayah', label: 'NIK Ayah', type: 'text', placeholder: '16 angka, untuk masuk Cek Tagihan' },
  { key: 'NIK Ibu', label: 'NIK Ibu', type: 'text', placeholder: '16 angka, untuk masuk Cek Tagihan' },
  { key: 'Nama Wali', label: 'Nama Wali (bila diasuh wali)', type: 'text', placeholder: 'mis. kakek/nenek/paman' },
  { key: 'NIK Wali', label: 'NIK Wali', type: 'text', placeholder: '16 angka, bila ada wali' },
  { key: 'Status', label: 'Status Siswa', type: 'select', options: STATUS_SISWA_OPTIONS, required: true },
  { key: 'Jenis Pendaftaran', label: 'Jenis Pendaftaran', type: 'select', options: JENIS_PENDAFTARAN_OPTIONS, required: true },
];

export function emptySiswaRow() {
  const row = {};
  SISWA_FIELDS.forEach(f => { row[f.key] = ''; });
  row['Status'] = 'Aktif';
  row['Jenis Pendaftaran'] = 'Siswa Baru';
  return row;
}

// Ubah baris mentah dari Google Sheets (header bhs Indonesia apa adanya)
// jadi objek dgn field konsisten yg dipakai di seluruh aplikasi (Dashboard, SPP Peserta Didik, dst).
export function normalizeSheetSiswa(row, idx) {
  return {
    id: 'SISWA-' + (row['No'] ?? idx),
    no: row['No'],
    nama: String(row['Nama Lengkap'] ?? '').trim(),
    nisn: String(row['NISN'] ?? '').trim(),
    nik: String(row['NIK'] ?? '').trim(),
    kelasTingkat: String(row['Kelas/Tingkat'] ?? '').trim(),
    rombel: String(row['Rombel'] ?? '').trim(), // ruang kelas spesifik (mis. "1A") di dalam Kelas/Tingkat
    jenisKelamin: String(row['Jenis Kelamin'] ?? '').trim(),
    tempatLahir: String(row['Tempat Lahir'] ?? '').trim(),
    tanggalLahir: String(row['Tanggal Lahir'] ?? '').trim(),
    alamat: String(row['Alamat'] ?? '').trim(),
    namaAyah: String(row['Nama Ayah Kandung'] ?? '').trim(),
    namaIbu: String(row['Nama Ibu Kandung'] ?? '').trim(),
    pekerjaan: String(row['Pekerjaan'] ?? '').trim(),
    npsn: String(row['NPSN'] ?? '').trim(),
    nsm: String(row['NSM'] ?? '').trim(),
    jenjang: String(row['Jenjang'] ?? '').trim(),
    kabupatenKota: String(row['Kabupaten/Kota'] ?? '').trim(),
    // Baris lama (sebelum kolom ini ada) otomatis dianggap Aktif & Siswa Baru --
    // perilaku lama (semua ikut tertagih) tetap jalan persis sama.
    status: String(row['Status'] ?? '').trim() || 'Aktif',
    jenisPendaftaran: String(row['Jenis Pendaftaran'] ?? '').trim() || 'Siswa Baru',
    noWaOrtu: String(row['No WA Orang Tua'] ?? '').trim(),
    idKeluarga: String(row['ID Keluarga'] ?? '').trim().toUpperCase(),
    nikAyah: String(row['NIK Ayah'] ?? '').replace(/\D/g, ''),
    nikIbu: String(row['NIK Ibu'] ?? '').replace(/\D/g, ''),
    namaWali: String(row['Nama Wali'] ?? '').trim(),
    nikWali: String(row['NIK Wali'] ?? '').replace(/\D/g, ''),
  };
}

// Cocokkan header file Excel yg diupload user (bisa beda kapitalisasi/spasi)
// dengan header baku di atas.
export function normalizeHeaderKey(rawHeader) {
  const target = String(rawHeader || '').trim().toLowerCase().replace(/\s+/g, '');
  const found = SISWA_HEADERS.find(h => h.toLowerCase().replace(/\s+/g, '') === target);
  return found || null;
}
