export const KELAS_HEADERS = ['No', 'Nama Kelas', 'Tingkat', 'Wali Kelas', 'Ruang', 'Kapasitas'];

import { tingkatUnit } from '../config/units';
import { getUnitAktif } from '../services/unitAktif';

// Tingkat mengikuti unit aktif (TK A/B, 1-6, 7-9, 10-12). Ganti unit = reload halaman,
// jadi cukup dibaca sekali saat aplikasi dimuat.
export const TINGKAT_OPTIONS = tingkatUnit(getUnitAktif());

// waliKelasOptions diisi dinamis dari data Guru asli (lihat DataKelas.jsx)
export function buildKelasFields(waliKelasOptions) {
  return [
    { key: 'Nama Kelas', label: 'Nama Kelas', type: 'text', required: true, placeholder: 'mis. Kelas 1A' },
    { key: 'Tingkat', label: 'Tingkat', type: 'select', options: TINGKAT_OPTIONS, required: true },
    { key: 'Wali Kelas', label: 'Wali Kelas', type: 'select', options: waliKelasOptions },
    { key: 'Ruang', label: 'Ruang', type: 'text', placeholder: 'mis. Ruang 1A' },
    { key: 'Kapasitas', label: 'Kapasitas', type: 'number', placeholder: 'mis. 28' },
  ];
}

export function emptyKelasRow() {
  return { 'Nama Kelas': '', 'Tingkat': '', 'Wali Kelas': '', 'Ruang': '', 'Kapasitas': '' };
}

export function normalizeSheetKelas(row, idx) {
  return {
    id: 'KELAS-' + (row['No'] ?? idx),
    no: row['No'],
    namaKelas: String(row['Nama Kelas'] ?? '').trim(),
    tingkat: String(row['Tingkat'] ?? '').trim(),
    waliKelas: String(row['Wali Kelas'] ?? '').trim(),
    ruang: String(row['Ruang'] ?? '').trim(),
    kapasitas: row['Kapasitas'],
  };
}
