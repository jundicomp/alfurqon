import { useMemo } from 'react';
import { useAppData } from '../context/AppContext';
import { statusTagihan } from '../db/tagihanHelpers';
import { nominalEfektifTagihan } from '../db/beasiswaFields';
import { parseTanggalFleksibel } from '../db/helpers';

const SEHARI = 1000 * 60 * 60 * 24;

// Hari keterlambatan relatif thd tanggal acuan (default: sekarang). 0 = belum lewat.
export function hariTerlambat(jatuhTempo, acuanMs = Date.now()) {
  const d = parseTanggalFleksibel(jatuhTempo);
  if (!d) return 0;
  const diff = Math.floor((acuanMs - d) / SEHARI);
  return diff > 0 ? diff : 0;
}

// Semua tagihan yg MASIH punya sisa (setelah beasiswa & pembayaran), lengkap dgn info
// siswa (status, kelas, rombel). Dipakai bersama oleh tab Daftar Tunggakan, Wajib Lunas,
// dan Laporan Wali Kelas di halaman Rekap Tunggakan supaya angkanya selalu sama.
export default function useTunggakan() {
  const { allTagihan, tagihanTerbayar, siswa, beasiswaSiswa, beasiswaKategori, tagihanSppLoaded, tagihanLainLoaded } = useAppData();

  const siswaByNisn = useMemo(() => {
    const map = {};
    siswa.forEach(s => { map[s.nisn] = s; });
    return map;
  }, [siswa]);

  const tagihanBersisa = useMemo(() => {
    const cutoffMs = Date.now();
    return allTagihan
      .map(t => {
        const terbayar = tagihanTerbayar(t.refType, t.no, t.nisn);
        const { nominalEfektif, potongan } = nominalEfektifTagihan(t, beasiswaSiswa, beasiswaKategori, cutoffMs, terbayar);
        const s = siswaByNisn[t.nisn];
        return {
          ...t,
          nominalAsli: t.nominal, nominal: nominalEfektif, potonganBeasiswa: potongan, terbayar,
          sisa: nominalEfektif - terbayar,
          terlambat: hariTerlambat(t.jatuhTempo),
          jatuhTempoMs: parseTanggalFleksibel(t.jatuhTempo)?.getTime() ?? null,
          statusSiswa: s?.status || 'Aktif',
          kelasTingkat: s?.kelasTingkat || '',
          rombel: s?.rombel || '',
          status: statusTagihan(nominalEfektif, terbayar),
        };
      })
      .filter(t => t.sisa > 0);
  }, [allTagihan, tagihanTerbayar, beasiswaSiswa, beasiswaKategori, siswaByNisn]);

  // Benar-benar menunggak: sisa ada DAN sudah lewat jatuh tempo hari ini.
  const tunggakanSemua = useMemo(() => tagihanBersisa.filter(t => t.terlambat > 0), [tagihanBersisa]);

  return { tagihanBersisa, tunggakanSemua, siswaByNisn, dataSiap: tagihanSppLoaded || tagihanLainLoaded };
}

// Kelompokkan baris tunggakan per siswa: { nisn, nama, kelasTingkat, rombel, items, total }.
export function kelompokkanPerSiswa(rows) {
  const map = new Map();
  rows.forEach(t => {
    if (!map.has(t.nisn)) {
      map.set(t.nisn, { nisn: t.nisn, nama: t.namaSiswa, kelasTingkat: t.kelasTingkat, rombel: t.rombel, statusSiswa: t.statusSiswa, items: [], total: 0 });
    }
    const g = map.get(t.nisn);
    g.items.push(t);
    g.total += t.sisa;
  });
  return Array.from(map.values());
}

// "SPP Jul, Agu 2026 · Uang Buku" -- ringkas utk kolom rincian di laporan cetak.
export function ringkasRincian(items) {
  const spp = items.filter(t => t.refType === 'SPP').sort((a, b) => (a.jatuhTempoMs ?? 0) - (b.jatuhTempoMs ?? 0));
  const lain = items.filter(t => t.refType !== 'SPP');
  const bagian = [];
  if (spp.length) bagian.push('SPP ' + spp.map(t => `${String(t.bulan || '').slice(0, 3)} ${t.tahunKalender || ''}`.trim()).join(', '));
  lain.forEach(t => bagian.push(t.label));
  return bagian.join(' · ');
}
