import { useId, useMemo, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import { formatRupiah, BULAN_ID, BULAN_SHORT, parseTanggalFleksibel, formatTanggalTampil } from '../../db/helpers';
import { bulanTahunAjaran } from '../../db/laporanHelpers';
import { nominalEfektifTagihan, bacaKeteranganPotongan, tahunAjaranBaris } from '../../db/beasiswaFields';
import { METODE_BANTUAN_LUAR } from '../../db/pembayaranFields';
import { printElementById, exportToExcel } from '../../utils/exportTable';
import { namaSekolahAtauDefault } from '../../components/brand/SchoolBrand';

// Laporan Beasiswa (sejak v1.33.0): rekap nilai potongan per kategori & bulan, laporan
// untuk donatur (dana, tersalur, sisa), dan bantuan dari luar (PIP dll) yg dicatat
// sebagai pembayaran atas nama siswa. Hanya membaca data, tidak mengubah apa pun.
export default function BeasiswaLaporanTab() {
  const { allTagihan, tagihanTerbayar, pembayaran, beasiswaSiswa, beasiswaKategori, tahunAjaran, tahunAjaranAktif, profilSekolah } = useAppData();
  const [ta, setTa] = useState(tahunAjaranAktif?.label || '');
  const taDipilih = ta || tahunAjaranAktif?.label || '';
  const idRekap = 'print-rekap-bsw-' + useId().replace(/:/g, '');
  const idDonatur = 'print-donatur-bsw-' + useId().replace(/:/g, '');
  const [nowMs] = useState(() => Date.now());
  const namaSekolah = namaSekolahAtauDefault(profilSekolah);

  const bulanList = useMemo(() => (taDipilih ? bulanTahunAjaran(taDipilih) : []), [taDipilih]);

  // Setiap potongan beasiswa di tahun ajaran ini: { kategori, nilai, bulanIdx, nisn, namaSiswa }.
  const potonganList = useMemo(() => {
    if (!taDipilih) return [];
    const hasil = [];
    allTagihan.filter(t => t.tahunAjaran === taDipilih).forEach(t => {
      let kategori = null; let nilai = 0;
      const tersimpan = bacaKeteranganPotongan(t.keterangan);
      if (tersimpan) { kategori = tersimpan.kategori; nilai = tersimpan.nilai; }
      else {
        const terbayar = tagihanTerbayar(t.refType, t.no, t.nisn);
        const { potongan } = nominalEfektifTagihan(t, beasiswaSiswa, beasiswaKategori, nowMs, terbayar);
        if (potongan) { kategori = potongan.kategori.nama; nilai = potongan.nominalPotongan; }
      }
      if (!kategori || !nilai) return;
      let bulanIdx;
      if (t.refType === 'SPP') {
        bulanIdx = bulanList.findIndex(b => BULAN_ID[b.monthIdx] === t.bulan && b.calYear === Number(t.tahunKalender));
      } else {
        const d = parseTanggalFleksibel(t.jatuhTempo);
        bulanIdx = d ? bulanList.findIndex(b => b.monthIdx === d.getMonth() && b.calYear === d.getFullYear()) : -1;
      }
      hasil.push({ kategori, nilai, bulanIdx, nisn: t.nisn, namaSiswa: t.namaSiswa });
    });
    return hasil;
  }, [taDipilih, allTagihan, tagihanTerbayar, beasiswaSiswa, beasiswaKategori, nowMs, bulanList]);

  const rekap = useMemo(() => {
    const nama = Array.from(new Set([...beasiswaKategori.map(k => k.nama), ...potonganList.map(p => p.kategori)]));
    return nama.map(n => {
      const perBulan = Array(12).fill(0); let lainnya = 0;
      potonganList.filter(p => p.kategori === n).forEach(p => { if (p.bulanIdx >= 0) perBulan[p.bulanIdx] += p.nilai; else lainnya += p.nilai; });
      return { nama: n, perBulan, lainnya, total: perBulan.reduce((s, v) => s + v, 0) + lainnya };
    }).filter(r => r.total > 0 || beasiswaKategori.some(k => k.nama === r.nama));
  }, [beasiswaKategori, potonganList]);

  const totalPerBulan = Array.from({ length: 12 }, (_, i) => rekap.reduce((s, r) => s + r.perBulan[i], 0));
  const totalSemua = rekap.reduce((s, r) => s + r.total, 0);

  const donatur = useMemo(() => beasiswaKategori.map(k => {
    const penerima = beasiswaSiswa.filter(b => b.kategoriBeasiswa === k.nama && tahunAjaranBaris(b) === taDipilih && (b.status === 'Disetujui' || b.status === 'Berhenti'));
    const perSiswa = {};
    potonganList.filter(p => p.kategori === k.nama).forEach(p => { perSiswa[p.nisn] = (perSiswa[p.nisn] || { nama: p.namaSiswa, nilai: 0 }); perSiswa[p.nisn].nilai += p.nilai; });
    penerima.forEach(b => { if (!perSiswa[b.nisn]) perSiswa[b.nisn] = { nama: b.namaSiswa, nilai: 0 }; });
    const tersalur = Object.values(perSiswa).reduce((s, v) => s + v.nilai, 0);
    return { ...k, penerima: Object.entries(perSiswa).map(([nisn, v]) => ({ nisn, ...v })), tersalur, sisa: k.danaTersedia ? k.danaTersedia - tersalur : null };
  }), [beasiswaKategori, beasiswaSiswa, potonganList, taDipilih]);

  const bantuanLuar = useMemo(() => {
    if (!bulanList.length) return [];
    const awal = new Date(bulanList[0].calYear, 6, 1).getTime();
    const akhir = new Date(bulanList[11].calYear, 6, 1).getTime();
    return pembayaran.filter(p => p.metode === METODE_BANTUAN_LUAR).filter(p => {
      const d = parseTanggalFleksibel(p.tanggalBayar); return d && d.getTime() >= awal && d.getTime() < akhir;
    });
  }, [pembayaran, bulanList]);
  const totalBantuan = bantuanLuar.reduce((s, p) => s + p.nominal, 0);

  function excelRekap() {
    const headers = ['Kategori', ...bulanList.map(b => `${BULAN_SHORT[b.monthIdx]} ${b.calYear}`), 'Total'];
    const rows = rekap.map(r => ({ Kategori: r.nama, ...Object.fromEntries(bulanList.map((b, i) => [`${BULAN_SHORT[b.monthIdx]} ${b.calYear}`, r.perBulan[i]])), Total: r.total }));
    exportToExcel(headers, rows, `Rekap Nilai Beasiswa ${taDipilih.replace('/', '-')}`, [namaSekolah, 'Rekap Nilai Beasiswa', `Tahun Ajaran ${taDipilih}`], { Kategori: 'Total', Total: totalSemua });
  }

  const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };
  const kecil = { fontSize: 11.5, whiteSpace: 'nowrap', textAlign: 'right' };

  return (
    <>
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <b style={{ fontSize: 13 }}>Tahun Ajaran</b>
          <select value={taDipilih} onChange={e => setTa(e.target.value)} style={sel}>
            {tahunAjaran.map(t => <option key={t.id} value={t.label}>{t.label}{t.aktif ? ' (aktif)' : ''}</option>)}
          </select>
          <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>Total nilai beasiswa: <b style={{ color: 'var(--green-dark)' }}>{formatRupiah(totalSemua)}</b> · Bantuan dari luar: <b style={{ color: 'var(--green-dark)' }}>{formatRupiah(totalBantuan)}</b></span>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div><h3>📊 Rekap Nilai Beasiswa</h3><p>Total potongan yang diberikan per kategori dan per bulan.</p></div>
          <div className="no-print" style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-sm" onClick={excelRekap} disabled={!rekap.length}>📊 Excel</button>
            <button className="btn btn-sm" onClick={() => printElementById(idRekap)} disabled={!rekap.length}>🖨️ Cetak</button>
          </div>
        </div>
        <div className="card-body" style={{ overflowX: 'auto' }}>
          <div id={idRekap}>
            <div className="only-print" style={{ textAlign: 'center', marginBottom: 12 }}><b>{namaSekolah}</b><div>Rekap Nilai Beasiswa · Tahun Ajaran {taDipilih}</div></div>
            {rekap.length === 0 ? <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada kategori atau potongan beasiswa.</p> : (
              <table style={{ width: '100%', fontSize: 12 }}>
                <thead><tr><th>Kategori</th>{bulanList.map(b => <th key={b.label} style={{ textAlign: 'right' }}>{BULAN_SHORT[b.monthIdx]}</th>)}<th style={{ textAlign: 'right' }}>Total</th></tr></thead>
                <tbody>
                  {rekap.map(r => (
                    <tr key={r.nama}><td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.nama}</td>{r.perBulan.map((v, i) => <td key={i} style={kecil}>{v ? Math.round(v).toLocaleString('id-ID') : '-'}</td>)}<td style={{ ...kecil, fontWeight: 800 }}>{formatRupiah(r.total)}</td></tr>
                  ))}
                  <tr><td style={{ fontWeight: 800 }}>Total</td>{totalPerBulan.map((v, i) => <td key={i} style={{ ...kecil, fontWeight: 700 }}>{v ? Math.round(v).toLocaleString('id-ID') : '-'}</td>)}<td style={{ ...kecil, fontWeight: 800 }}>{formatRupiah(totalSemua)}</td></tr>
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div><h3>🤝 Laporan untuk Donatur</h3><p>Per sumber dana: penerima, nilai yang sudah tersalur, dan sisa dana.</p></div>
          <button className="btn btn-sm no-print" onClick={() => printElementById(idDonatur)} disabled={!donatur.length}>🖨️ Cetak</button>
        </div>
        <div className="card-body">
          <div id={idDonatur}>
            <div className="only-print" style={{ textAlign: 'center', marginBottom: 12 }}><b>{namaSekolah}</b><div>Laporan Penyaluran Beasiswa · Tahun Ajaran {taDipilih}</div></div>
            {donatur.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada kategori beasiswa.</p>}
            {donatur.map(k => (
              <div key={k.id} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 14, marginBottom: 14, breakInside: 'avoid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  <div><b style={{ fontSize: 14, color: 'var(--green-dark)' }}>{k.nama}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>Sumber dana: {k.sumberDana}{k.namaDonatur ? ` · ${k.namaDonatur}` : ''}</div></div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 12.5, textAlign: 'right' }}>
                    <div><div style={{ color: 'var(--muted)' }}>Dana</div><b>{k.danaTersedia ? formatRupiah(k.danaTersedia) : '-'}</b></div>
                    <div><div style={{ color: 'var(--muted)' }}>Tersalur</div><b>{formatRupiah(k.tersalur)}</b></div>
                    <div><div style={{ color: 'var(--muted)' }}>Sisa</div><b style={{ color: k.sisa !== null && k.sisa < 0 ? 'var(--red)' : 'var(--green-dark)' }}>{k.sisa !== null ? formatRupiah(k.sisa) : '-'}</b></div>
                  </div>
                </div>
                {k.penerima.length === 0 ? <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>Belum ada penerima di tahun ajaran ini.</div> : (
                  <table style={{ width: '100%', fontSize: 12.5 }}>
                    <thead><tr><th style={{ width: 36 }}>No</th><th>Nama Siswa</th><th>NISN</th><th style={{ textAlign: 'right' }}>Nilai Diterima</th></tr></thead>
                    <tbody>{k.penerima.map((p, i) => <tr key={p.nisn}><td>{i + 1}</td><td>{p.nama}</td><td>{p.nisn}</td><td style={{ textAlign: 'right' }}>{formatRupiah(p.nilai)}</td></tr>)}</tbody>
                  </table>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div><h3>🏛️ Bantuan dari Luar</h3><p>Bantuan seperti PIP/KIP yang dicatat sebagai pembayaran atas nama siswa (pilih metode "{METODE_BANTUAN_LUAR}" saat mencatat pembayaran).</p></div>
        </div>
        <div className="card-body">
          {bantuanLuar.length === 0 ? <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada bantuan dari luar yang dicatat di tahun ajaran ini.</p> : (
            <table style={{ width: '100%', fontSize: 12.5 }}>
              <thead><tr><th>Tanggal</th><th>Nama Siswa</th><th>Untuk Tagihan</th><th>Keterangan</th><th style={{ textAlign: 'right' }}>Nominal</th></tr></thead>
              <tbody>
                {bantuanLuar.map(p => <tr key={p.id}><td>{formatTanggalTampil(p.tanggalBayar)}</td><td>{p.namaSiswa}</td><td>{p.jenis}</td><td>{p.keterangan || '-'}</td><td style={{ textAlign: 'right' }}>{formatRupiah(p.nominal)}</td></tr>)}
                <tr><td colSpan={4} style={{ textAlign: 'right', fontWeight: 700 }}>Total</td><td style={{ textAlign: 'right', fontWeight: 800 }}>{formatRupiah(totalBantuan)}</td></tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
