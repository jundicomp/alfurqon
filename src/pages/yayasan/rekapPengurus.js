import { normalizeSheetTahunAjaran } from '../../db/tahunAjaranFields';
import { normalizeSheetTagihanSpp, normalizeSheetTagihanLain, hitungTerbayar } from '../../db/tagihanHelpers';
import { normalizeSheetPembayaran, METODE_BANTUAN_LUAR } from '../../db/pembayaranFields';
import { normalizeSheetPengeluaran } from '../../db/pengeluaranFields';
import { normalizeSheetPemasukanLain } from '../../db/pemasukanLainFields';
import { normalizeSheetBeasiswaKategori, normalizeSheetBeasiswaSiswa, nominalEfektifTagihan, bacaKeteranganPotongan, barisBerlaku } from '../../db/beasiswaFields';
import { pembayaranAsli } from '../../db/laporanHelpers';
import { siapkanDataYayasan, kandidatLanjutJenjang } from '../../db/masterSiswaHelpers';
import { BULAN_ID, BULAN_SHORT, parseTanggalFleksibel, normalisasiTanggalUntukInput, todayWIB } from '../../db/helpers';
import { UNITS, unitBerikutnya } from '../../config/units';

// Dashboard Pengurus (v1.40.0) -- ringkasan untuk ketua & jajaran pengurus yayasan.
// Aturan tagihan/tunggakan SAMA dgn rekapYayasan.js & Rekap Tunggakan (potongan beasiswa,
// pemutihan tidak dihitung sbg pemasukan). Semua dihitung di browser dari data mentah.

export const PERMINTAAN_PENGURUS = {
  master: ['siswa', 'tahunAjaran', 'profil'],
  keuangan: ['tagihanSpp', 'tagihanLain', 'pembayaran', 'beasiswaKategori', 'beasiswaSiswa', 'pengeluaran', 'pemasukanLain'],
};

const HARI = 86400000;
const tgl = (v) => parseTanggalFleksibel(normalisasiTanggalUntukInput(v));

// Tahun ajaran aktif unit -> { label, mulai, akhir } (Juli - Juni kalau kolom Mulai/Selesai kosong).
function tahunAjaranUnit(master, sekarang) {
  const ta = (master.tahunAjaran || []).map(normalizeSheetTahunAjaran).find(t => t.aktif);
  let y = parseInt(ta?.label, 10);
  if (!y) y = sekarang.getMonth() >= 6 ? sekarang.getFullYear() : sekarang.getFullYear() - 1;
  const m = parseTanggalFleksibel(ta?.mulai), s = parseTanggalFleksibel(ta?.selesai);
  return {
    label: ta?.label || `${y}/${y + 1}`,
    mulai: (m || new Date(y, 6, 1)).getTime(),
    akhir: (s ? s.getTime() : new Date(y + 1, 5, 30).getTime()) + HARI - 1,
    tahunMulai: m ? m.getFullYear() : y,
    bulanMulai: m ? m.getMonth() : 6,
  };
}

export function rekapPengurusUnit(master = {}, keuangan = {}, anggaranRows = null, sekarang = new Date(todayWIB() + 'T12:00:00')) {
  const now = sekarang.getTime();
  const ta = tahunAjaranUnit(master, sekarang);
  const dalamTA = (d) => !!d && d.getTime() >= ta.mulai && d.getTime() <= ta.akhir;

  const tagihan = [
    ...(keuangan.tagihanSpp || []).map(normalizeSheetTagihanSpp),
    ...(keuangan.tagihanLain || []).map(normalizeSheetTagihanLain),
  ];
  const pembayaran = (keuangan.pembayaran || []).map(normalizeSheetPembayaran);
  const asli = pembayaranAsli(pembayaran);
  const bKat = (keuangan.beasiswaKategori || []).map(normalizeSheetBeasiswaKategori);
  const bSis = (keuangan.beasiswaSiswa || []).map(normalizeSheetBeasiswaSiswa);
  const pengeluaran = (keuangan.pengeluaran || []).map(normalizeSheetPengeluaran);
  const pemLain = (keuangan.pemasukanLain || []).map(normalizeSheetPemasukanLain);

  // 12 bulan tahun ajaran
  const bulan = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(ta.tahunMulai, ta.bulanMulai + i, 1);
    return { m: d.getMonth(), y: d.getFullYear(), label: `${BULAN_SHORT[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`, lewat: d.getTime() <= now, tagihan: 0, terbayar: 0, pemasukan: 0, pengeluaran: 0 };
  });
  const keBulan = (d) => d && bulan.find(b => b.m === d.getMonth() && b.y === d.getFullYear());

  const bulanIni = { m: sekarang.getMonth(), y: sekarang.getFullYear() };
  const lalu = new Date(sekarang.getFullYear(), sekarang.getMonth() - 1, 1);
  const bulanLalu = { m: lalu.getMonth(), y: lalu.getFullYear() };
  const spp = { ini: { t: 0, b: 0 }, lalu: { t: 0, b: 0 } };

  let tertagihTA = 0, terbayarTA = 0, tunggakan = 0, potonganTA = 0;
  const umur = { a: 0, b: 0, c: 0 }; // <=30 hari, 31-90 hari, >90 hari (nilai)
  const umurSiswa = new Map(); // nisn -> umur tunggakan tertua (hari)
  const potonganKategori = {};

  tagihan.forEach(t => {
    const terbayar = hitungTerbayar(pembayaran, t.refType, t.no, t.nisn);
    const { nominalEfektif, potongan } = nominalEfektifTagihan(t, bSis, bKat, now, terbayar);
    const jt = tgl(t.jatuhTempo);
    const masuk = Math.min(terbayar, nominalEfektif);

    if (t.refType === 'SPP') {
      const bi = BULAN_ID.indexOf(String(t.bulan)), th = Number(t.tahunKalender);
      if (bi === bulanIni.m && th === bulanIni.y) { spp.ini.t += nominalEfektif; spp.ini.b += masuk; }
      if (bi === bulanLalu.m && th === bulanLalu.y) { spp.lalu.t += nominalEfektif; spp.lalu.b += masuk; }
    }
    if (dalamTA(jt)) {
      const b = keBulan(jt);
      if (b) { b.tagihan += nominalEfektif; b.terbayar += masuk; }
      if (jt.getTime() <= now) { tertagihTA += nominalEfektif; terbayarTA += masuk; }
      const pot = bacaKeteranganPotongan(t.keterangan) || (potongan ? { kategori: potongan.kategori.nama, nilai: potongan.nominalPotongan } : null);
      if (pot && pot.nilai > 0) { potonganTA += pot.nilai; potonganKategori[pot.kategori] = (potonganKategori[pot.kategori] || 0) + pot.nilai; }
    }
    const sisa = nominalEfektif - terbayar;
    if (sisa > 0 && jt && jt.getTime() < now) {
      tunggakan += sisa;
      const hari = Math.floor((now - jt.getTime()) / HARI);
      umur[hari <= 30 ? 'a' : hari <= 90 ? 'b' : 'c'] += sisa;
      umurSiswa.set(t.nisn, Math.max(umurSiswa.get(t.nisn) || 0, hari));
    }
  });

  let pemasukanTA = 0, pengeluaranTA = 0, bantuanLuar = 0;
  const pengeluaranKategori = {};
  asli.forEach(p => {
    const d = tgl(p.tanggalBayar);
    if (!dalamTA(d)) return;
    pemasukanTA += p.nominal;
    const b = keBulan(d); if (b) b.pemasukan += p.nominal;
    if (p.metode === METODE_BANTUAN_LUAR) bantuanLuar += p.nominal;
  });
  pemLain.forEach(p => {
    const d = tgl(p.tanggal);
    if (!dalamTA(d)) return;
    pemasukanTA += p.nominal;
    const b = keBulan(d); if (b) b.pemasukan += p.nominal;
  });
  pengeluaran.forEach(p => {
    const d = tgl(p.tanggal);
    if (!dalamTA(d)) return;
    pengeluaranTA += p.nominal;
    const b = keBulan(d); if (b) b.pengeluaran += p.nominal;
    const k = p.kategori || 'Lain-lain';
    pengeluaranKategori[k] = (pengeluaranKategori[k] || 0) + p.nominal;
  });

  // Pemasukan bulan ini & bulan lalu (uang yg benar-benar diterima)
  const masukBulan = (x) => asli.filter(p => { const d = tgl(p.tanggalBayar); return d && d.getMonth() === x.m && d.getFullYear() === x.y; }).reduce((s, p) => s + p.nominal, 0)
    + pemLain.filter(p => { const d = tgl(p.tanggal); return d && d.getMonth() === x.m && d.getFullYear() === x.y; }).reduce((s, p) => s + p.nominal, 0);

  // Anggaran (sheet baru v1.36.0; null = Apps Script belum diperbarui / belum diisi)
  let anggaran = null;
  if (Array.isArray(anggaranRows)) {
    const rows = anggaranRows.filter(r => String(r['Tahun Ajaran'] ?? '').trim() === ta.label)
      .map(r => ({ jenis: String(r.Jenis ?? '').trim() === 'Pemasukan' ? 'Pemasukan' : 'Pengeluaran', kategori: String(r.Kategori ?? '').trim(), nominal: Number(r.Nominal) || 0 }));
    const per = {};
    rows.filter(r => r.jenis === 'Pengeluaran').forEach(r => { per[r.kategori] = (per[r.kategori] || 0) + r.nominal; });
    anggaran = {
      ada: rows.length > 0,
      pemasukan: rows.filter(r => r.jenis === 'Pemasukan').reduce((s, r) => s + r.nominal, 0),
      pengeluaran: rows.filter(r => r.jenis === 'Pengeluaran').reduce((s, r) => s + r.nominal, 0),
      lewat: Object.entries(per).filter(([k, v]) => v > 0 && (pengeluaranKategori[k] || 0) > v)
        .map(([k, v]) => ({ kategori: k, anggaran: v, realisasi: pengeluaranKategori[k] })),
    };
  }

  const penerima = new Set(bSis.filter(b => barisBerlaku(b, now)).map(b => b.nisn));
  const pengajuan = bSis.filter(b => b.status === 'Diajukan');

  return {
    tahunAjaran: ta.label,
    tertagihTA, terbayarTA, kepatuhanTA: tertagihTA > 0 ? terbayarTA / tertagihTA : null,
    kepatuhanIni: spp.ini.t > 0 ? spp.ini.b / spp.ini.t : null,
    kepatuhanLalu: spp.lalu.t > 0 ? spp.lalu.b / spp.lalu.t : null,
    pemasukanIni: masukBulan(bulanIni), pemasukanLalu: masukBulan(bulanLalu),
    pemasukanTA, pengeluaranTA, bulan,
    tunggakan, umur, penunggak: umurSiswa.size,
    penunggakLama: [...umurSiswa.values()].filter(h => h > 90).length,
    beasiswa: { penerima: penerima.size, potonganTA, bantuanLuar, perKategori: potonganKategori, pengajuan: pengajuan.length, kuotaPenuh: bKat.filter(k => k.kuota > 0 && bSis.filter(b => b.kategoriBeasiswa === k.nama && barisBerlaku(b, now)).length >= k.kuota).map(k => k.nama) },
    anggaran,
  };
}

// Data siswa lintas unit: siswa aktif, baru, lanjutan yayasan, keluar, & lanjut jenjang.
export function rekapSiswaPengurus(master, keuangan, sekarang = new Date(todayWIB() + 'T12:00:00')) {
  const perUnit = siapkanDataYayasan(master, keuangan);
  const kandidat = kandidatLanjutJenjang(perUnit, sekarang.getTime());
  const hasil = {};
  UNITS.forEach(u => {
    const s = perUnit[u.id].siswa;
    const aktif = s.filter(x => x.status === 'Aktif');
    const k = kandidat.filter(x => x.asal.id === u.id && x.statusLanjut !== 'belumLulus');
    hasil[u.id] = {
      aktif: aktif.length,
      baru: aktif.filter(x => x.jenisPendaftaran === 'Siswa Baru' || x.jenisPendaftaran === 'Pindahan').length,
      lanjutan: aktif.filter(x => x.jenisPendaftaran === 'Lanjutan Yayasan').length,
      keluar: s.filter(x => x.status === 'Pindah' || x.status === 'Berhenti').length,
      lulus: k.length,
      lanjut: k.filter(x => x.statusLanjut === 'sudah').length,
      tujuan: unitBerikutnya(u.id) || null,
    };
  });
  return hasil;
}

// Status warna per unit: hijau / kuning / merah.
export function statusUnit(r) {
  if (r.kepatuhanTA === null) return 'abu';
  if (r.kepatuhanTA < 0.75 || r.umur.c > 0 && r.umur.c > r.tertagihTA * 0.1) return 'merah';
  if (r.kepatuhanTA < 0.9 || r.umur.c > 0) return 'kuning';
  return 'hijau';
}
