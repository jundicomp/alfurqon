import { UNITS, unitBerikutnya } from '../config/units';
import { normalizeSheetSiswa } from './siswaFields';
import { normalizeSheetKelas } from './kelasFields';
import { normalizeSheetTahunAjaran } from './tahunAjaranFields';
import { normalizeSheetBeasiswaKategori, normalizeSheetBeasiswaSiswa, barisBerlaku } from './beasiswaFields';
import { parseTanggalFleksibel } from './helpers';

// Master Siswa Yayasan (v1.35.0). NISN dipakai sebagai nomor induk yayasan: siswa yg
// pindah TK -> SD -> SMP -> SMA tetap NISN-nya sama, jadi jejaknya bisa dirangkai.

export const AWALAN_DISKON_SAUDARA = 'Diskon Saudara';
export const KATEGORI_SAUDARA = { 2: 'Diskon Saudara (anak ke-2)', 3: 'Diskon Saudara (anak ke-3 dst.)' };
export const isDiskonSaudara = (namaKategori) => String(namaKategori || '').startsWith(AWALAN_DISKON_SAUDARA);

// Rapikan data mentah fetchMultiUnit (master + keuangan) per unit.
export function siapkanDataYayasan(m, k) {
  const perUnit = {};
  UNITS.forEach(u => {
    const mu = m?.[u.id] || {};
    const ku = k?.[u.id] || {};
    const ta = (mu.tahunAjaran || []).map(normalizeSheetTahunAjaran);
    perUnit[u.id] = {
      unit: u,
      siswaRaw: mu.siswa || [],
      siswa: (mu.siswa || []).map((r, i) => ({ ...normalizeSheetSiswa(r, i), unit: u, raw: r })),
      kelas: (mu.kelas || []).map(normalizeSheetKelas),
      taAktif: ta.find(t => t.aktif) || null,
      bKat: (ku.beasiswaKategori || []).map(normalizeSheetBeasiswaKategori),
      bKatRaw: ku.beasiswaKategori || [],
      bSis: (ku.beasiswaSiswa || []).map(normalizeSheetBeasiswaSiswa),
    };
  });
  return perUnit;
}

// Satu baris per NISN: unit-unit yg pernah/sedang diikuti (urut jenjang) + posisi terakhir.
export function masterSiswa(perUnit, nowMs) {
  const map = new Map();
  UNITS.forEach(u => perUnit[u.id].siswa.forEach(s => {
    const key = s.nisn || `${u.id}-${s.no}`;
    if (!map.has(key)) map.set(key, { nisn: s.nisn, jejak: [] });
    map.get(key).jejak.push(s);
  }));
  return [...map.values()].map(m => {
    const aktif = m.jejak.filter(s => s.status === 'Aktif');
    const sekarang = aktif[aktif.length - 1] || m.jejak[m.jejak.length - 1];
    const beasiswa = m.jejak.flatMap(s => perUnit[s.unit.id].bSis
      .filter(b => b.nisn === s.nisn && barisBerlaku(b, nowMs)).map(b => ({ ...b, unit: s.unit })));
    return {
      ...m, sekarang, nama: sekarang.nama, idKeluarga: m.jejak.map(s => s.idKeluarga).find(Boolean) || '',
      ganda: aktif.length > 1, // aktif di 2 unit sekaligus = perlu dicek
      beasiswa,
    };
  }).sort((a, b) => a.nama.localeCompare(b.nama));
}

// Siswa tingkat akhir sebuah unit yg perlu dilanjutkan ke unit berikutnya dalam yayasan.
// status 'siap' = sudah diluluskan di Kenaikan Kelas; 'belumLulus' = masih Aktif di tingkat
// akhir (diluluskan dulu di unitnya); 'sudah' = NISN-nya sudah ada di unit tujuan.
export function kandidatLanjutJenjang(perUnit, nowMs) {
  const hasil = [];
  UNITS.forEach(u => {
    const tujuan = unitBerikutnya(u.id);
    if (!tujuan) return;
    const akhir = u.tingkat[u.tingkat.length - 1];
    const nisnTujuan = new Set(perUnit[tujuan.id].siswa.map(s => s.nisn).filter(Boolean));
    perUnit[u.id].siswa
      .filter(s => s.kelasTingkat === akhir && (s.status === 'Lulus' || s.status === 'Aktif'))
      .forEach(s => {
        const status = s.nisn && nisnTujuan.has(s.nisn) ? 'sudah' : s.status === 'Lulus' ? 'siap' : 'belumLulus';
        const beasiswa = perUnit[u.id].bSis.filter(b => b.nisn === s.nisn && barisBerlaku(b, nowMs) && !isDiskonSaudara(b.kategoriBeasiswa));
        hasil.push({ ...s, asal: u, tujuan, statusLanjut: status, beasiswa });
      });
  });
  return hasil;
}

// Baris Data Siswa baru di unit tujuan: salin semua kolom, ganti kelas & status.
export function barisSiswaLanjutan(s, unitTujuan, rombel) {
  const baris = { ...s.raw };
  delete baris.No;
  return {
    ...baris,
    'Kelas/Tingkat': unitTujuan.tingkat[0],
    Rombel: rombel || '',
    Jenjang: unitTujuan.label,
    Status: 'Aktif',
    'Jenis Pendaftaran': 'Lanjutan Yayasan',
  };
}

// Kategori beasiswa yg perlu disalin ke unit tujuan (yg namanya belum ada di sana).
export function kategoriPerluDisalin(namaKategori, perUnit, asalId, tujuanId) {
  if (perUnit[tujuanId].bKat.some(k => k.nama === namaKategori)) return null;
  const raw = perUnit[asalId].bKatRaw.find(r => String(r['Nama Kategori'] ?? '').trim() === namaKategori);
  if (!raw) return null;
  const baris = { ...raw };
  delete baris.No;
  return baris;
}

const tglMs = (t) => { const d = parseTanggalFleksibel(t); return d ? d.getTime() : null; };

// Rencana Diskon Saudara. Anak diurutkan dari yg tertua (tanggal lahir; kalau kosong, jenjang
// lebih tinggi dianggap lebih tua). Anak ke-1 bayar penuh, ke-2 dapat persen2, ke-3 dst persen3.
// Siswa yg sudah punya beasiswa lain yg berlaku dilewati (potongan tidak digabung).
// Hasil: { keluarga: [{id, anak:[{...s, urutan, target, aksi}]}], hentikan: [baris beasiswa] }
export function rencanaDiskonSaudara(perUnit, { persen2, persen3 }, nowMs) {
  const urutUnit = (id) => UNITS.findIndex(u => u.id === id);
  const map = new Map();
  UNITS.forEach(u => perUnit[u.id].siswa.filter(s => s.status === 'Aktif' && s.idKeluarga).forEach(s => {
    if (!map.has(s.idKeluarga)) map.set(s.idKeluarga, []);
    map.get(s.idKeluarga).push(s);
  }));

  const dipakai = new Set(); // "unit|No" baris diskon yg tetap dipakai
  const keluarga = [];
  [...map.entries()].filter(([, anak]) => anak.length > 1).forEach(([id, anak]) => {
    const urut = [...anak].sort((a, b) => {
      const ta = tglMs(a.tanggalLahir), tb = tglMs(b.tanggalLahir);
      if (ta !== null && tb !== null && ta !== tb) return ta - tb;
      if ((ta === null) !== (tb === null)) return ta === null ? 1 : -1;
      return urutUnit(b.unit.id) - urutUnit(a.unit.id) || a.nama.localeCompare(b.nama);
    });
    keluarga.push({
      id,
      anak: urut.map((s, i) => {
        const urutan = i + 1;
        const persen = urutan === 1 ? 0 : urutan === 2 ? persen2 : persen3;
        const target = persen > 0 ? KATEGORI_SAUDARA[urutan === 2 ? 2 : 3] : null;
        const berlaku = perUnit[s.unit.id].bSis.filter(b => b.nisn === s.nisn && barisBerlaku(b, nowMs));
        const lain = berlaku.filter(b => !isDiskonSaudara(b.kategoriBeasiswa));
        const sama = berlaku.find(b => b.kategoriBeasiswa === target);
        let aksi = 'penuh';
        if (target && lain.length) aksi = 'lewati';
        else if (target && sama) { aksi = 'tetap'; dipakai.add(`${s.unit.id}|${sama.no}`); }
        else if (target) aksi = 'tambah';
        return { ...s, urutan, persen, target, aksi, beasiswaLain: lain.map(b => b.kategoriBeasiswa).join(', ') };
      }),
    });
  });

  // Diskon saudara yg masih berjalan tapi tidak lagi berhak (kakak lulus, pindah, dll.)
  const hentikan = [];
  UNITS.forEach(u => perUnit[u.id].bSis
    .filter(b => isDiskonSaudara(b.kategoriBeasiswa) && barisBerlaku(b, nowMs) && !dipakai.has(`${u.id}|${b.no}`))
    .forEach(b => hentikan.push({ ...b, unit: u })));

  keluarga.sort((a, b) => b.anak.length - a.anak.length || a.id.localeCompare(b.id));
  return { keluarga, hentikan };
}

// Baris kategori Diskon Saudara (lengkap semua kolom, karena update menimpa seluruh baris).
export function barisKategoriSaudara(urutan, persen, no) {
  return {
    ...(no !== undefined ? { No: no } : {}),
    'Nama Kategori': KATEGORI_SAUDARA[urutan],
    Keterangan: `Potongan ${persen}% SPP untuk anak ke-${urutan === 2 ? '2' : '3 dan seterusnya'} yang bersekolah di yayasan (dibuat otomatis)`,
    'Potongan SPP (Rp)': persen, 'Potongan Biaya Lain (Rp)': 0, 'Tipe Potongan': 'Persen',
    'Sumber Dana': 'Yayasan', 'Nama Donatur': '', 'Dana Tersedia (Rp)': '', 'Kuota Penerima': '', Evaluasi: 'Per Tahun',
  };
}
