import { formatRupiah, parseTanggalFleksibel } from './helpers';

// ---------------------------------------------------------------------------------
// KATEGORI BEASISWA
// Kolom baru (sejak v1.33.0) ditaruh di AKHIR -- kompatibel mundur: baris lama tanpa
// "Tipe Potongan" dianggap Rupiah (perilaku lama), tanpa Kuota = tidak dibatasi, dst.
// ---------------------------------------------------------------------------------
export const TIPE_POTONGAN = ['Rupiah', 'Persen'];
export const SUMBER_DANA_OPTIONS = ['Yayasan', 'Donatur', 'BAZNAS / Lembaga Zakat', 'Pemerintah', 'Lainnya'];
export const EVALUASI_OPTIONS = ['Tidak', 'Per Semester', 'Per Tahun'];

export const BEASISWA_KATEGORI_HEADERS = [
  'No', 'Nama Kategori', 'Keterangan', 'Potongan SPP (Rp)', 'Potongan Biaya Lain (Rp)',
  'Tipe Potongan', 'Sumber Dana', 'Nama Donatur', 'Dana Tersedia (Rp)', 'Kuota Penerima', 'Evaluasi',
];

export const BEASISWA_KATEGORI_FIELDS = [
  { key: 'Nama Kategori', label: 'Nama Kategori', type: 'text', required: true, placeholder: 'mis. Anak Yatim, Prestasi, Kurang Mampu, Anak Guru' },
  { key: 'Keterangan', label: 'Keterangan Manfaat', type: 'text', required: true, placeholder: 'mis. Gratis SPP penuh, atau potongan 50% SPP' },
  { key: 'Tipe Potongan', label: 'Bentuk Potongan', type: 'select', options: TIPE_POTONGAN, required: true },
  { key: 'Potongan SPP (Rp)', label: 'Potongan SPP (Rp atau %)', type: 'number', placeholder: 'Rupiah: mis. 100000 · Persen: mis. 50 (100 = gratis)' },
  { key: 'Potongan Biaya Lain (Rp)', label: 'Potongan Biaya Lain (Rp atau %)', type: 'number', placeholder: 'Rupiah: mis. 50000 · Persen: mis. 25' },
  { key: 'Sumber Dana', label: 'Sumber Dana', type: 'select', options: SUMBER_DANA_OPTIONS },
  { key: 'Nama Donatur', label: 'Nama Donatur / Lembaga', type: 'text', placeholder: 'opsional, mis. Bapak H. Ahmad, BAZNAS Kota' },
  { key: 'Dana Tersedia (Rp)', label: 'Dana Tersedia per Tahun Ajaran (Rp)', type: 'number', placeholder: 'opsional, untuk laporan sisa dana' },
  { key: 'Kuota Penerima', label: 'Kuota Penerima (siswa)', type: 'number', placeholder: 'kosongkan jika tidak dibatasi' },
  { key: 'Evaluasi', label: 'Evaluasi Berkala', type: 'select', options: EVALUASI_OPTIONS },
];

export function emptyBeasiswaKategoriRow() {
  return {
    'Nama Kategori': '', Keterangan: '', 'Potongan SPP (Rp)': '', 'Potongan Biaya Lain (Rp)': '',
    'Tipe Potongan': 'Rupiah', 'Sumber Dana': 'Yayasan', 'Nama Donatur': '', 'Dana Tersedia (Rp)': '', 'Kuota Penerima': '', Evaluasi: 'Tidak',
  };
}

export function normalizeSheetBeasiswaKategori(row, idx) {
  const tipe = String(row['Tipe Potongan'] ?? '').trim() === 'Persen' ? 'Persen' : 'Rupiah';
  return {
    id: 'BSK-' + (row['No'] ?? idx),
    no: row['No'],
    nama: String(row['Nama Kategori'] ?? '').trim(),
    keterangan: String(row['Keterangan'] ?? '').trim(),
    tipePotongan: tipe,
    potonganSpp: Number(row['Potongan SPP (Rp)']) || 0,
    potonganBiayaLain: Number(row['Potongan Biaya Lain (Rp)']) || 0,
    sumberDana: String(row['Sumber Dana'] ?? '').trim() || 'Yayasan',
    namaDonatur: String(row['Nama Donatur'] ?? '').trim(),
    danaTersedia: Number(row['Dana Tersedia (Rp)']) || 0,
    kuota: Number(row['Kuota Penerima']) || 0, // 0 = tidak dibatasi
    evaluasi: EVALUASI_OPTIONS.includes(String(row['Evaluasi'] ?? '').trim()) ? String(row['Evaluasi']).trim() : 'Tidak',
  };
}

// Label ringkas besaran potongan, mis. "SPP 50% · Lain 25%" atau "SPP Rp 100.000".
export function labelPotongan(k) {
  if (!k) return '-';
  const f = (v) => (k.tipePotongan === 'Persen' ? `${v}%` : formatRupiah(v));
  const bagian = [];
  if (k.potonganSpp) bagian.push(`SPP ${f(k.potonganSpp)}`);
  if (k.potonganBiayaLain) bagian.push(`Lain ${f(k.potonganBiayaLain)}`);
  return bagian.length ? bagian.join(' · ') : 'Tanpa potongan';
}

// Besar potongan (Rupiah) utk 1 tagihan bernilai nominalPenuh. refType 'SPP' | 'LAIN'.
export function hitungPotongan(kategori, refType, nominalPenuh) {
  if (!kategori) return 0;
  const nilai = refType === 'SPP' ? kategori.potonganSpp : kategori.potonganBiayaLain;
  if (!nilai) return 0;
  const pot = kategori.tipePotongan === 'Persen' ? Math.round(nominalPenuh * Math.min(nilai, 100) / 100) : nilai;
  return Math.max(0, Math.min(pot, nominalPenuh));
}

// Teks keterangan yg DITULIS ke tagihan saat terbit dgn potongan. Formatnya dipakai lagi
// oleh nominalEfektifTagihan (cegah potongan ganda) & rekap nilai beasiswa -- jangan diubah.
export function keteranganPotongan(kategori, nilaiPotongan) {
  return `Potongan Beasiswa: ${kategori.nama} (${formatRupiah(nilaiPotongan)})`;
}

// Baca balik keterangan di atas -> { kategori, nilai } (dipakai Rekap Nilai Beasiswa).
export function bacaKeteranganPotongan(keterangan) {
  const m = String(keterangan || '').match(/Potongan Beasiswa:\s*(.+?)\s*\((?:Rp\s*)?([\d.]+)/);
  if (!m) return null;
  return { kategori: m[1].trim(), nilai: Number(m[2].replace(/\./g, '')) || 0 };
}

// ---------------------------------------------------------------------------------
// PENERIMA BEASISWA
// Satu siswa bisa punya BEBERAPA baris (riwayat per tahun ajaran). Yang dipakai utk
// potongan hanya baris yg Status-nya Disetujui dan masa berlakunya mencakup tanggal itu.
// Baris lama (sebelum kolom Status ada) dianggap Disetujui -- perilaku lama tetap sama.
// ---------------------------------------------------------------------------------
export const STATUS_BEASISWA = ['Diajukan', 'Disetujui', 'Ditolak', 'Berhenti'];

export const BEASISWA_SISWA_HEADERS = [
  'No', 'NISN', 'Nama Siswa', 'Kategori Beasiswa', 'Tanggal Mulai', 'Keterangan',
  'Tanggal Berakhir', 'Status', 'Tahun Ajaran', 'Diproses Oleh', 'Evaluasi Terakhir',
];

export function emptyBeasiswaSiswaRow() {
  return { NISN: '', 'Nama Siswa': '', 'Kategori Beasiswa': '', 'Tanggal Mulai': '', Keterangan: '', 'Tanggal Berakhir': '', Status: 'Diajukan', 'Tahun Ajaran': '', 'Diproses Oleh': '', 'Evaluasi Terakhir': '' };
}

export function normalizeSheetBeasiswaSiswa(row, idx) {
  const status = String(row['Status'] ?? '').trim();
  return {
    id: 'BSS-' + (row['No'] ?? idx),
    no: row['No'],
    nisn: String(row['NISN'] ?? '').trim(),
    namaSiswa: String(row['Nama Siswa'] ?? '').trim(),
    kategoriBeasiswa: String(row['Kategori Beasiswa'] ?? '').trim(),
    tanggalMulai: String(row['Tanggal Mulai'] ?? '').trim(),
    keterangan: String(row['Keterangan'] ?? '').trim(),
    tanggalBerakhir: String(row['Tanggal Berakhir'] ?? '').trim(),
    status: STATUS_BEASISWA.includes(status) ? status : 'Disetujui',
    tahunAjaran: String(row['Tahun Ajaran'] ?? '').trim(),
    diprosesOleh: String(row['Diproses Oleh'] ?? '').trim(),
    evaluasiTerakhir: String(row['Evaluasi Terakhir'] ?? '').trim(),
  };
}

// Bentuk kembali 1 baris Sheet LENGKAP dari objek ter-normalisasi (update di Apps Script
// menimpa SEMUA kolom, jadi kolom yg tidak dikirim akan jadi kosong).
export function barisSheetBeasiswaSiswa(b, patch = {}) {
  return {
    No: b.no, NISN: b.nisn, 'Nama Siswa': b.namaSiswa, 'Kategori Beasiswa': b.kategoriBeasiswa,
    'Tanggal Mulai': b.tanggalMulai, Keterangan: b.keterangan, 'Tanggal Berakhir': b.tanggalBerakhir,
    Status: b.status, 'Tahun Ajaran': b.tahunAjaran, 'Diproses Oleh': b.diprosesOleh, 'Evaluasi Terakhir': b.evaluasiTerakhir,
    ...patch,
  };
}

const ms = (t) => { const d = parseTanggalFleksibel(t); return d ? d.getTime() : null; };
const AKHIR_HARI = 86399999;

// Apakah baris penerima ini berlaku pada titik waktu tMs?
export function barisBerlaku(b, tMs) {
  if (b.status !== 'Disetujui') return false;
  const mulai = ms(b.tanggalMulai);
  if (mulai !== null && tMs < mulai) return false;
  const akhir = ms(b.tanggalBerakhir);
  if (akhir !== null && tMs > akhir + AKHIR_HARI) return false;
  return true;
}

// Baris + kategori beasiswa yg berlaku utk 1 siswa pada tMs, atau null.
export function beasiswaBerlaku(nisn, beasiswaSiswa, beasiswaKategori, tMs) {
  const kandidat = beasiswaSiswa.filter(b => b.nisn === nisn && barisBerlaku(b, tMs));
  for (let i = kandidat.length - 1; i >= 0; i--) { // baris terbaru diutamakan
    const kategori = beasiswaKategori.find(k => k.nama === kandidat[i].kategoriBeasiswa);
    if (kategori) return { baris: kandidat[i], kategori };
  }
  return null;
}

// Dipakai BERSAMA oleh form Pembayaran, Kartu SPP, dan semua perhitungan piutang/status.
export function cekBeasiswaAktif(nisn, beasiswaSiswa, beasiswaKategori, cutoffMs) {
  return beasiswaBerlaku(nisn, beasiswaSiswa, beasiswaKategori, cutoffMs)?.kategori || null;
}

// Nominal FINAL saat tagihan DITERBITKAN (sebelum barisnya ada di Sheet) -- dipakai oleh
// Penerbitan SPP, Bayar Sekaligus, dan Penerbitan Biaya Lain supaya cara hitungnya sama.
// refType default 'SPP'. Hasil potongan: { nama, nilai, kategori } atau null.
export function nominalSppSaatTerbit(nisn, nominalPenuh, tanggalAwalBulanTagihanMs, beasiswaSiswa, beasiswaKategori, _parseTanggal, refType = 'SPP') {
  const hit = beasiswaBerlaku(nisn, beasiswaSiswa, beasiswaKategori, tanggalAwalBulanTagihanMs);
  if (!hit) return { nominal: nominalPenuh, potongan: null };
  const nilai = hitungPotongan(hit.kategori, refType, nominalPenuh);
  if (!nilai) return { nominal: nominalPenuh, potongan: null };
  return { nominal: nominalPenuh - nilai, potongan: { ...hit.kategori, nilai } };
}

export function nominalEfektifTagihan(tagihan, beasiswaSiswa, beasiswaKategori, cutoffMs, terbayar = 0) {
  // Beasiswa berlaku MAJU saja -- tagihan yg sudah pernah dibayar tidak dipotong lagi.
  if (terbayar > 0) return { nominalEfektif: tagihan.nominal, potongan: null };
  // Cegah POTONGAN GANDA: tagihan yg sudah dipotong saat terbit nominalnya sudah final.
  if (tagihan.keterangan && tagihan.keterangan.includes('Potongan Beasiswa')) {
    return { nominalEfektif: tagihan.nominal, potongan: null };
  }
  const kategori = cekBeasiswaAktif(tagihan.nisn, beasiswaSiswa, beasiswaKategori, cutoffMs);
  if (!kategori) return { nominalEfektif: tagihan.nominal, potongan: null };
  const nominalPotongan = hitungPotongan(kategori, tagihan.refType === 'SPP' ? 'SPP' : 'LAIN', tagihan.nominal);
  if (!nominalPotongan) return { nominalEfektif: tagihan.nominal, potongan: null };
  return { nominalEfektif: tagihan.nominal - nominalPotongan, potongan: { kategori, nominalPotongan } };
}

// ---- Evaluasi berkala & masa berlaku ----
const BULAN_EVALUASI = { 'Per Semester': 6, 'Per Tahun': 12 };

// Tanggal evaluasi berikutnya (Date) atau null kalau kategori tidak dievaluasi.
export function jadwalEvaluasi(b, kategori) {
  const bulan = kategori ? BULAN_EVALUASI[kategori.evaluasi] : null;
  if (!bulan) return null;
  const dasar = parseTanggalFleksibel(b.evaluasiTerakhir) || parseTanggalFleksibel(b.tanggalMulai);
  if (!dasar) return null;
  const d = new Date(dasar);
  d.setMonth(d.getMonth() + bulan);
  return d;
}

// Sisa hari sampai Tanggal Berakhir (negatif = sudah lewat), null kalau tidak ada.
export function sisaHariBerlaku(b, nowMs) {
  const akhir = ms(b.tanggalBerakhir);
  if (akhir === null) return null;
  return Math.floor((akhir - nowMs) / 86400000);
}

// Tahun ajaran baris penerima: kolom Tahun Ajaran, atau ditebak dari Tanggal Mulai (Juli).
export function tahunAjaranBaris(b) {
  if (b.tahunAjaran) return b.tahunAjaran;
  const d = parseTanggalFleksibel(b.tanggalMulai);
  if (!d) return '-';
  const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}/${y + 1}`;
}
