import { useId, useMemo, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import useTunggakan, { kelompokkanPerSiswa, ringkasRincian } from '../../hooks/useTunggakan';
import { formatRupiah, todayWIB, parseTanggalFleksibel, formatTanggal } from '../../db/helpers';
import { printElementById, exportToExcel } from '../../utils/exportTable';
import { namaSekolahAtauDefault } from '../../components/brand/SchoolBrand';

const KEPERLUAN_OPTIONS = ['Ujian Tengah Semester', 'Ujian Akhir Semester', 'Pembagian Rapor', 'Kenaikan Kelas', 'Kelulusan'];

// Daftar Siswa Wajib Lunas -- siswa AKTIF yg masih punya tunggakan s/d tanggal batas
// tertentu, dikelompokkan per rombel. Dicetak & dibagikan ke wali kelas/panitia ujian
// sebelum ujian atau pembagian rapor. Tidak mengubah data apa pun (laporan saja).
export default function WajibLunasTab() {
  const { profilSekolah, kelas } = useAppData();
  const { tagihanBersisa, dataSiap } = useTunggakan();
  const printId = 'print-wajib-lunas-' + useId().replace(/:/g, '');

  const [keperluan, setKeperluan] = useState('Ujian Akhir Semester');
  const [batasTanggal, setBatasTanggal] = useState(todayWIB());
  const [filterKelas, setFilterKelas] = useState('');
  const [minimal, setMinimal] = useState('');

  const daftarKelas = useMemo(() => Array.from(new Set(kelas.map(k => k.tingkat).filter(Boolean))).sort(), [kelas]);

  const waliByRombel = useMemo(() => {
    const map = {};
    kelas.forEach(k => { map[`${k.tingkat}|${k.namaKelas}`] = k.waliKelas; });
    return map;
  }, [kelas]);

  const perSiswa = useMemo(() => {
    const batas = parseTanggalFleksibel(batasTanggal);
    const batasMs = batas ? batas.getTime() + 86399999 : Date.now(); // s/d akhir hari batas
    const rows = tagihanBersisa.filter(t =>
      t.statusSiswa === 'Aktif' &&
      t.jatuhTempoMs !== null && t.jatuhTempoMs <= batasMs &&
      (!filterKelas || t.kelasTingkat === filterKelas)
    );
    const min = Number(minimal) || 0;
    return kelompokkanPerSiswa(rows)
      .filter(g => g.total > min)
      .sort((a, b) => (a.kelasTingkat || '').localeCompare(b.kelasTingkat || '', 'id', { numeric: true })
        || (a.rombel || '').localeCompare(b.rombel || '', 'id', { numeric: true })
        || a.nama.localeCompare(b.nama, 'id'));
  }, [tagihanBersisa, batasTanggal, filterKelas, minimal]);

  const perRombel = useMemo(() => {
    const map = new Map();
    perSiswa.forEach(g => {
      const key = `${g.kelasTingkat}|${g.rombel}`;
      if (!map.has(key)) map.set(key, { key, kelasTingkat: g.kelasTingkat, rombel: g.rombel, wali: waliByRombel[key] || '', siswa: [] });
      map.get(key).siswa.push(g);
    });
    return Array.from(map.values());
  }, [perSiswa, waliByRombel]);

  const totalSemua = perSiswa.reduce((s, g) => s + g.total, 0);
  const namaSekolah = namaSekolahAtauDefault(profilSekolah);
  const batasLabel = (() => { const d = parseTanggalFleksibel(batasTanggal); return d ? formatTanggal(d) : batasTanggal; })();

  function exportExcel() {
    const headers = ['Nama Siswa', 'NISN', 'Kelas', 'Rombel', 'Wali Kelas', 'Rincian Tunggakan', 'Total Tunggakan'];
    const rows = perSiswa.map(g => ({
      'Nama Siswa': g.nama, NISN: g.nisn, Kelas: g.kelasTingkat || '-', Rombel: g.rombel || '-',
      'Wali Kelas': waliByRombel[`${g.kelasTingkat}|${g.rombel}`] || '-',
      'Rincian Tunggakan': ringkasRincian(g.items), 'Total Tunggakan': g.total,
    }));
    exportToExcel(headers, rows, `Wajib Lunas - ${keperluan}`,
      [namaSekolah, `Daftar Siswa Wajib Lunas — ${keperluan}`, `Tunggakan s/d ${batasLabel}`],
      { 'Nama Siswa': `Total: ${rows.length} siswa`, 'Total Tunggakan': totalSemua });
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>📝 Daftar Siswa Wajib Lunas</h3>
          <p>Siswa aktif yang perlu melunasi tunggakan sebelum ujian, pembagian rapor, atau kegiatan lain.</p>
        </div>
        <div className="no-print" style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-sm" onClick={exportExcel} disabled={perSiswa.length === 0}>📊 Excel</button>
          <button className="btn btn-sm btn-primary" onClick={() => printElementById(printId)} disabled={perSiswa.length === 0}>🖨️ Cetak</button>
        </div>
      </div>
      <div className="card-body">
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12, marginBottom: 16, padding: '12px 14px', background: '#F6F8F5', borderRadius: 8 }}>
          <div className="field">
            <label>Keperluan</label>
            <input list="wajib-lunas-keperluan" value={keperluan} onChange={e => setKeperluan(e.target.value)} placeholder="mis. Ujian Akhir Semester" />
            <datalist id="wajib-lunas-keperluan">{KEPERLUAN_OPTIONS.map(k => <option key={k} value={k} />)}</datalist>
          </div>
          <div className="field">
            <label>Tunggakan s/d tanggal</label>
            <input type="date" value={batasTanggal} onChange={e => setBatasTanggal(e.target.value)} />
          </div>
          <div className="field">
            <label>Kelas</label>
            <select value={filterKelas} onChange={e => setFilterKelas(e.target.value)}>
              <option value="">Semua kelas</option>
              {daftarKelas.map(k => <option key={k} value={k}>Kelas {k}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Tunggakan lebih dari (Rp)</label>
            <input type="number" min="0" value={minimal} onChange={e => setMinimal(e.target.value)} placeholder="0" />
          </div>
        </div>

        {!dataSiap && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat data...</p>}
        {dataSiap && perSiswa.length === 0 && (
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>Tidak ada siswa yang wajib melunasi tunggakan untuk pilihan ini. 🎉</p>
        )}

        {dataSiap && perSiswa.length > 0 && (
          <div id={printId}>
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>{namaSekolah}</h2>
              <div style={{ fontWeight: 700, fontSize: 14 }}>DAFTAR SISWA WAJIB MELUNASI TUNGGAKAN</div>
              <div style={{ fontSize: 13, marginTop: 2 }}>Sebelum: <b>{keperluan || '-'}</b></div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                Tunggakan yang jatuh tempo s/d {batasLabel} · {perSiswa.length} siswa · total {formatRupiah(totalSemua)}
              </div>
            </div>

            {perRombel.map(r => (
              <div key={r.key} style={{ marginBottom: 20, breakInside: 'avoid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--green-dark)', marginBottom: 6 }}>
                  <span>Kelas {r.kelasTingkat || '-'} · Rombel {r.rombel || 'belum ditentukan'}</span>
                  <span style={{ fontWeight: 600, color: 'var(--muted)' }}>Wali Kelas: {r.wali || '-'}</span>
                </div>
                <table style={{ width: '100%', fontSize: 12.5 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}>No</th><th>Nama Siswa</th><th>NISN</th><th>Rincian Tunggakan</th>
                      <th style={{ textAlign: 'right' }}>Total</th><th className="kolom-paraf" style={{ width: 90 }}>Paraf Lunas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.siswa.map((g, i) => (
                      <tr key={g.nisn}>
                        <td>{i + 1}</td>
                        <td style={{ fontWeight: 600 }}>{g.nama}</td>
                        <td>{g.nisn || '-'}</td>
                        <td style={{ fontSize: 11.5 }}>{ringkasRincian(g.items)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--red)', whiteSpace: 'nowrap' }}>{formatRupiah(g.total)}</td>
                        <td></td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'right', color: 'var(--muted)' }}>Jumlah rombel ini</td>
                      <td style={{ textAlign: 'right', fontWeight: 800, whiteSpace: 'nowrap' }}>{formatRupiah(r.siswa.reduce((s, g) => s + g.total, 0))}</td>
                      <td></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28, fontSize: 13 }}>
              <div style={{ textAlign: 'center' }}>
                <div>Mengetahui,</div><div>Kepala Sekolah</div>
                <div style={{ height: 56 }} />
                <div style={{ fontWeight: 700 }}>{profilSekolah?.kepalaSekolah || '( ........................ )'}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div>{batasLabel}</div><div>Bendahara</div>
                <div style={{ height: 56 }} />
                <div style={{ fontWeight: 700 }}>( ........................ )</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
