import { UNITS } from '../config/units';
import { fetchMultiUnit, isConfigured } from './googleSheets';

// v1.42.0: ID Keluarga terisi sendiri saat siswa disimpan (tambah manual, edit, unggah Excel).
// Aturannya sengaja KETAT supaya tidak pernah salah gabung tanpa diperiksa orang:
//  - hanya siswa yg ID Keluarga-nya masih kosong;
//  - hanya lewat NIK ayah / ibu / wali (minimal 8 angka) yg SAMA dgn siswa lain (unit mana pun)
//    yg SUDAH punya ID Keluarga, dan semua kecocokan menunjuk ke SATU ID yg sama.
// Kasus lain (cocok nama orang tua saja, atau saudaranya belum punya ID) ditangkap oleh kotak
// "Kemungkinan bersaudara" di Data Keluarga, di mana petugas yg memutuskan.
// Gagal mengambil data = baris dikirim apa adanya; penyimpanan siswa tidak pernah terhalang.
const nik = (v) => String(v ?? '').replace(/\D/g, '');
const nikRow = (r) => [r['NIK Ayah'], r['NIK Ibu'], r['NIK Wali']].map(nik).filter(n => n.length >= 8);

export async function lengkapiIdKeluarga(rows) {
  const perlu = rows.filter(r => !String(r['ID Keluarga'] ?? '').trim() && nikRow(r).length);
  if (!perlu.length || !isConfigured('master')) return { rows, terisi: [] };
  let data;
  try { data = await fetchMultiUnit(UNITS.map(u => u.id), ['siswa'], 'master'); } catch { return { rows, terisi: [] }; }

  const idPerNik = new Map(); // nik -> Set(id)
  UNITS.forEach(u => (data?.[u.id]?.siswa || []).forEach(s => {
    const id = String(s['ID Keluarga'] ?? '').trim().toUpperCase();
    if (!id) return;
    nikRow(s).forEach(n => { if (!idPerNik.has(n)) idPerNik.set(n, new Set()); idPerNik.get(n).add(id); });
  }));

  const terisi = [];
  const hasil = rows.map(r => {
    if (String(r['ID Keluarga'] ?? '').trim()) return r;
    const ids = new Set(nikRow(r).flatMap(n => [...(idPerNik.get(n) || [])]));
    if (ids.size !== 1) return r;
    const id = [...ids][0];
    terisi.push({ nama: r['Nama Lengkap'] || '', id });
    return { ...r, 'ID Keluarga': id };
  });
  return { rows: hasil, terisi };
}

export function pesanIdKeluarga(terisi) {
  if (!terisi.length) return '';
  return terisi.length === 1
    ? ` ID Keluarga ${terisi[0].id} diisi otomatis (NIK orang tua sama dengan saudaranya).`
    : ` ${terisi.length} siswa otomatis mendapat ID Keluarga (NIK orang tua sama dengan saudaranya).`;
}
