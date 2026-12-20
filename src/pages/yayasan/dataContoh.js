import { postKeUnit, saveProfilYayasanToSheet, fetchMultiUnit } from '../../services/googleSheets';
import { BULAN_ID, todayWIB } from '../../db/helpers';

/**
 * DATA CONTOH FIKTIF untuk demo -- mengisi ke-4 unit sekaligus (profil, tahun ajaran,
 * kelas, siswa, tarif SPP, tagihan SPP sejak Juli s/d bulan ini, dan pembayaran).
 * Semua nama, NISN, dan angka di sini karangan, bukan data sungguhan.
 */
const NAMA_DEPAN = ['Aisyah', 'Budi', 'Citra', 'Dimas', 'Eka', 'Fajar', 'Gita', 'Hendra', 'Intan', 'Joko', 'Kirana', 'Lutfi', 'Mira', 'Nanda', 'Oki', 'Putri', 'Raka', 'Salsa', 'Tegar', 'Umi', 'Vino', 'Wulan', 'Yoga', 'Zahra'];
const NAMA_BELAKANG = ['Pratama', 'Lestari', 'Saputra', 'Rahmawati', 'Nugroho', 'Maharani', 'Wijaya', 'Permata', 'Hakim', 'Anggraini'];
const GURU = ['Ibu Sari', 'Bapak Anton', 'Ibu Dewi', 'Bapak Rudi', 'Ibu Lina', 'Bapak Hadi'];

const KONFIG = {
  tk: { nama: 'TK Contoh Harapan', spp: 250000, perKelas: 5, tingkat: ['TK A', 'TK B'], bayar: 0.93 },
  sd: { nama: 'SD Contoh Harapan', spp: 300000, perKelas: 4, tingkat: ['1', '2', '3', '4', '5', '6'], bayar: 0.88 },
  smp: { nama: 'SMP Contoh Harapan', spp: 400000, perKelas: 6, tingkat: ['7', '8', '9'], bayar: 0.81 },
  sma: { nama: 'SMA Contoh Harapan', spp: 500000, perKelas: 6, tingkat: ['10', '11', '12'], bayar: 0.74 },
};

const pad2 = (n) => String(n).padStart(2, '0');

// Data orang tua & keluarga contoh (sejak v1.34.0). Ditentukan dari nomor urut siswa,
// jadi bisa dihitung ulang utk data contoh yg sudah terisi. Siswa dgn (urut % 28) sama
// = satu keluarga -- kakak-adik tersebar di TK/SD/SMP/SMA.
const AYAH = ['Ahmad', 'Bambang', 'Cahyo', 'Darmawan', 'Edi', 'Firman', 'Gunawan'];
const IBU = ['Siti', 'Rina', 'Dewi', 'Yuni', 'Ani', 'Lilis', 'Nurul'];
const UMUR_AWAL = { tk: 4, sd: 6, smp: 12, sma: 15 };
export function dataKeluargaContoh(unitId, urut, kelasIdx, awalTA) {
  const f = urut % 28;
  const marga = NAMA_BELAKANG[f % NAMA_BELAKANG.length];
  const tahunLahir = awalTA - (UMUR_AWAL[unitId] ?? 6) - Math.max(0, kelasIdx);
  return {
    'Nama Ayah Kandung': `${AYAH[f % AYAH.length]} ${marga}`,
    'Nama Ibu Kandung': `${IBU[(f * 3) % IBU.length]} ${NAMA_BELAKANG[(f + 4) % NAMA_BELAKANG.length]}`,
    Pekerjaan: ['Wiraswasta', 'Karyawan Swasta', 'PNS', 'Pedagang', 'Petani'][f % 5],
    'No WA Orang Tua': '0812' + String(30000000 + f * 1237).padStart(8, '0'),
    'ID Keluarga': 'KEL-' + String(f + 1).padStart(4, '0'),
    // v1.39.0: NIK fiktif (16 angka) utk masuk halaman Cek Tagihan. Sebagian keluarga
    // diasuh wali (ayah sudah tiada): NIK Ayah kosong, ada Nama & NIK Wali.
    'NIK Ayah': f % 9 === 4 ? '' : '327301' + String(f + 1).padStart(4, '0') + '197501',
    'NIK Ibu': '327302' + String(f + 1).padStart(4, '0') + '197802',
    'Nama Wali': f % 9 === 4 ? 'H. ' + AYAH[(f + 2) % AYAH.length] + ' ' + marga : '',
    'NIK Wali': f % 9 === 4 ? '327303' + String(f + 1).padStart(4, '0') + '195503' : '',
    'Tanggal Lahir': `${tahunLahir}-${pad2(1 + (urut % 12))}-${pad2(1 + ((urut * 7) % 28))}`,
  };
}

// Lengkapi data contoh yg SUDAH terisi (sebelum v1.34.0) dgn data orang tua & keluarga.
// Hanya menyentuh siswa contoh (NISN berpola TK1001, SD1011, ...), kolom lain tidak diubah.
// Tanggal lahir yg sudah terisi tidak ditimpa.
export async function lengkapiDataKeluargaContoh(units) {
  const ta = bulanBerjalan();
  const raw = await fetchMultiUnit(units.map(u => u.id), ['siswa']);
  let jumlah = 0;
  for (const u of units) {
    const c = KONFIG[u.id];
    if (!c) continue;
    const awalan = u.id.toUpperCase();
    const updates = (raw[u.id]?.siswa || []).map(r => {
      const nisn = String(r.NISN || '');
      const angka = nisn.slice(awalan.length);
      if (!nisn.startsWith(awalan) || !/^\d{4}$/.test(angka)) return null;
      const urut = Number(angka) - 1001;
      const patch = dataKeluargaContoh(u.id, urut, c.tingkat.indexOf(String(r['Kelas/Tingkat'])), ta.awalTA);
      if (r['Tanggal Lahir']) delete patch['Tanggal Lahir'];
      return { no: r.No, patch };
    }).filter(Boolean);
    if (updates.length) {
      await postKeUnit(u.id, { action: 'bulkUpdate', sheet: 'siswa', updates });
      jumlah += updates.length;
    }
  }
  return jumlah;
}

function bulanBerjalan() {
  const [y, m, d] = todayWIB().split('-').map(Number); // m: 1-12
  const awalTA = m >= 7 ? y : y - 1;
  const label = `${awalTA}/${awalTA + 1}`;
  const daftar = [];
  for (let i = 0; ; i++) {
    const mi = (6 + i) % 12; const th = mi >= 6 ? awalTA : awalTA + 1;
    daftar.push({ mi, th });
    if (mi === m - 1 && th === y) break;
    if (i > 11) break;
  }
  return { label, awalTA, daftar, hariIni: d, bulanIni: m - 1, tahunIni: y };
}

export async function isiDataContoh(units, onProgress = () => {}) {
  const ta = bulanBerjalan();
  const langkah = 1 + units.length * 7;
  let selesai = 0;
  const step = async (teks, fn) => { onProgress(teks, selesai / langkah); await fn(); selesai++; onProgress(teks, selesai / langkah); };

  await step('Profil yayasan', () => saveProfilYayasanToSheet({
    'Nama Yayasan': 'Yayasan Pendidikan Contoh', 'Ketua Yayasan': 'Bapak Ketua Contoh',
    Alamat: 'Jl. Pendidikan No. 1, Kota Contoh', Telepon: '0000-000000', Email: 'info@yayasan-contoh.sch.id', Logo: '',
  }, false));

  let urut = 0;
  for (const u of units) {
    const c = KONFIG[u.id];
    if (!c) continue;
    const L = u.label;
    await step(`${L}: profil sekolah`, () => postKeUnit(u.id, { action: 'add', sheet: 'profil', row: { No: 1, 'Nama Sekolah': c.nama, NPSN: '1000000' + urut, Alamat: 'Jl. Pendidikan No. 1, Kota Contoh', 'Kepala Sekolah': 'Kepala ' + c.nama } }));
    await step(`${L}: tahun ajaran`, () => postKeUnit(u.id, { action: 'add', sheet: 'tahunAjaran', row: { Label: ta.label, Mulai: `${ta.awalTA}-07-01`, Selesai: `${ta.awalTA + 1}-06-30`, Aktif: 'TRUE' } }));

    const kelas = c.tingkat.map((t, i) => ({ 'Nama Kelas': `${t}${u.id === 'tk' ? '' : 'A'}`.trim(), Tingkat: t, 'Wali Kelas': GURU[i % GURU.length], Ruang: `${L}-${i + 1}`, Kapasitas: 28 }));
    await step(`${L}: kelas`, () => postKeUnit(u.id, { action: 'bulkAdd', sheet: 'kelas', rows: kelas }));

    const siswa = [];
    kelas.forEach((k) => {
      for (let j = 0; j < c.perKelas; j++) {
        const nama = `${NAMA_DEPAN[urut % NAMA_DEPAN.length]} ${NAMA_BELAKANG[(urut * 3) % NAMA_BELAKANG.length]}`;
        siswa.push({
          'Nama Lengkap': nama, NISN: `${u.id.toUpperCase()}${String(1001 + urut)}`, Jenjang: L,
          'Kelas/Tingkat': k.Tingkat, Rombel: k['Nama Kelas'], 'Jenis Kelamin': urut % 2 ? 'Laki-laki' : 'Perempuan',
          'Tempat Lahir': 'Kota Contoh', Alamat: `Jl. Contoh No. ${urut + 1}`, Status: 'Aktif', 'Jenis Pendaftaran': 'Siswa Baru',
          ...dataKeluargaContoh(u.id, urut, c.tingkat.indexOf(k.Tingkat), ta.awalTA),
        });
        urut++;
      }
    });
    await step(`${L}: ${siswa.length} siswa`, () => postKeUnit(u.id, { action: 'bulkAdd', sheet: 'siswa', rows: siswa }));

    await step(`${L}: tarif SPP`, () => postKeUnit(u.id, { action: 'add', sheet: 'tarif', row: { 'Tahun Ajaran': ta.label, Jenis: 'SPP', Tipe: 'Bulanan (SPP)', Nominal: c.spp, Wajib: 'Ya', 'Kelas/Tingkat': 'Semua Kelas', 'Nominal Tetap': 'Ya' } }, 'keuangan'));
    // Contoh biaya untuk tab Kegiatan & Layanan (v1.36.0): ditagihkan hanya ke peserta.
    await step(`${L}: tarif kegiatan & layanan`, () => postKeUnit(u.id, { action: 'bulkAdd', sheet: 'tarif', rows: [
      { 'Tahun Ajaran': ta.label, Jenis: 'Catering', Tipe: 'Layanan Bulanan', Nominal: 250000, Wajib: 'Tidak', 'Kelas/Tingkat': 'Semua Kelas', 'Nominal Tetap': 'Ya' },
      { 'Tahun Ajaran': ta.label, Jenis: `Study Tour ${/^\d+$/.test(c.tingkat[c.tingkat.length - 1]) ? 'Kelas ' : ''}${c.tingkat[c.tingkat.length - 1]}`, Tipe: 'Opsional', Nominal: 750000, Wajib: 'Tidak', 'Kelas/Tingkat': c.tingkat[c.tingkat.length - 1], 'Nominal Tetap': 'Tidak' },
    ] }, 'keuangan'));

    const tagihan = [];
    siswa.forEach(s => ta.daftar.forEach(b => tagihan.push({
      NISN: s.NISN, 'Nama Siswa': s['Nama Lengkap'], 'Tahun Ajaran': ta.label, Bulan: BULAN_ID[b.mi], 'Tahun Kalender': b.th,
      Nominal: c.spp, 'Jatuh Tempo': `${b.th}-${pad2(b.mi + 1)}-10`, Keterangan: '', 'Nominal Tetap': 'Ya',
    })));
    await step(`${L}: ${tagihan.length} tagihan SPP`, () => postKeUnit(u.id, { action: 'bulkAdd', sheet: 'tagihanSpp', rows: tagihan }, 'keuangan'));

    // Pembayaran: pola tetap per unit (tingkat kepatuhan berbeda-beda), tanggal <= hari ini.
    const pembayaran = [];
    tagihan.forEach((t, i) => {
      const acak = ((i * 37 + urut) % 100) / 100;
      if (acak >= c.bayar) return;
      const bi = BULAN_ID.indexOf(t.Bulan);
      const bulanIni = bi === ta.bulanIni && t['Tahun Kalender'] === ta.tahunIni;
      const hari = Math.max(1, Math.min(1 + (i % 9), bulanIni ? ta.hariIni : 28));
      pembayaran.push({
        RefType: 'SPP', RefNo: i + 1, NISN: t.NISN, 'Nama Siswa': t['Nama Siswa'], Jenis: `SPP ${t.Bulan} ${t['Tahun Kalender']}`,
        Nominal: c.spp, 'Tanggal Bayar': `${t['Tahun Kalender']}-${pad2(bi + 1)}-${pad2(hari)}`, Metode: i % 3 ? 'Tunai' : 'Transfer', Keterangan: '', Akun: 'Kas',
      });
    });
    await step(`${L}: ${pembayaran.length} pembayaran`, () => postKeUnit(u.id, { action: 'bulkAdd', sheet: 'pembayaran', rows: pembayaran }, 'keuangan'));
  }
  onProgress('Selesai', 1);
}
