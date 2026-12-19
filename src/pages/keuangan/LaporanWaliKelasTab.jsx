import { useEffect, useId, useMemo, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import useTunggakan, { kelompokkanPerSiswa, ringkasRincian } from '../../hooks/useTunggakan';
import { formatRupiah, formatTanggal, todayWIB, parseTanggalFleksibel } from '../../db/helpers';
import { printElementById, exportToExcel } from '../../utils/exportTable';
import { namaSekolahAtauDefault } from '../../components/brand/SchoolBrand';

const samaNama = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// Laporan Wali Kelas -- ringkasan semua rombel (siapa wali kelasnya, berapa siswa yg
// menunggak), dan rincian per rombel: daftar SEMUA siswa aktif + status bayarnya.
// Kalau yg login namanya sama dgn wali kelas sebuah rombel, rombel itu langsung terbuka.
export default function LaporanWaliKelasTab() {
  const { siswa, kelas, profilSekolah } = useAppData();
  const { currentUser } = useAuth();
  const { tunggakanSemua, dataSiap } = useTunggakan();
  const printId = 'print-wali-kelas-' + useId().replace(/:/g, '');
  const [rombelDipilih, setRombelDipilih] = useState(''); // id kelas (rombel) | ''

  const rombelSaya = useMemo(() => kelas.find(k => k.waliKelas && samaNama(k.waliKelas, currentUser?.nama)), [kelas, currentUser]);
  useEffect(() => { if (rombelSaya) setRombelDipilih(rombelSaya.id); }, [rombelSaya]);

  const siswaAktif = useMemo(() => siswa.filter(s => (s.status || 'Aktif') === 'Aktif'), [siswa]);

  const tunggakanPerNisn = useMemo(() => {
    const map = {};
    kelompokkanPerSiswa(tunggakanSemua.filter(t => t.statusSiswa === 'Aktif')).forEach(g => { map[g.nisn] = g; });
    return map;
  }, [tunggakanSemua]);

  const ringkasanRombel = useMemo(() => {
    return [...kelas]
      .sort((a, b) => (a.tingkat || '').localeCompare(b.tingkat || '', 'id', { numeric: true }) || (a.namaKelas || '').localeCompare(b.namaKelas || '', 'id', { numeric: true }))
      .map(k => {
        const anggota = siswaAktif.filter(s => s.kelasTingkat === k.tingkat && s.rombel === k.namaKelas);
        const menunggak = anggota.filter(s => tunggakanPerNisn[s.nisn]);
        return {
          ...k, jumlahSiswa: anggota.length, jumlahMenunggak: menunggak.length,
          totalTunggakan: menunggak.reduce((s, x) => s + tunggakanPerNisn[x.nisn].total, 0),
        };
      });
  }, [kelas, siswaAktif, tunggakanPerNisn]);

  const rombel = kelas.find(k => k.id === rombelDipilih) || null;

  const detail = useMemo(() => {
    if (!rombel) return [];
    return siswaAktif
      .filter(s => s.kelasTingkat === rombel.tingkat && s.rombel === rombel.namaKelas)
      .map(s => {
        const g = tunggakanPerNisn[s.nisn];
        const bulanSpp = g ? g.items.filter(t => t.refType === 'SPP').length : 0;
        return { ...s, tunggakan: g?.total || 0, bulanSpp, rincian: g ? ringkasRincian(g.items) : '' };
      })
      .sort((a, b) => b.tunggakan - a.tunggakan || a.nama.localeCompare(b.nama, 'id'));
  }, [rombel, siswaAktif, tunggakanPerNisn]);

  const jumlahMenunggak = detail.filter(d => d.tunggakan > 0).length;
  const totalTunggakan = detail.reduce((s, d) => s + d.tunggakan, 0);
  const namaSekolah = namaSekolahAtauDefault(profilSekolah);
  const hariIni = formatTanggal(parseTanggalFleksibel(todayWIB()));
  const judulRombel = rombel ? `Kelas ${rombel.tingkat} · Rombel ${rombel.namaKelas}` : '';

  function exportExcel() {
    const headers = ['Nama Siswa', 'NISN', 'Status Bayar', 'Bulan SPP Belum Dibayar', 'Rincian Tunggakan', 'Total Tunggakan'];
    const rows = detail.map(d => ({
      'Nama Siswa': d.nama, NISN: d.nisn || '-', 'Status Bayar': d.tunggakan > 0 ? 'Menunggak' : 'Lancar',
      'Bulan SPP Belum Dibayar': d.bulanSpp, 'Rincian Tunggakan': d.rincian || '-', 'Total Tunggakan': d.tunggakan,
    }));
    exportToExcel(headers, rows, `Laporan Wali Kelas - ${judulRombel}`,
      [namaSekolah, 'Laporan Wali Kelas', `${judulRombel} · Wali Kelas: ${rombel?.waliKelas || '-'}`, `Per ${hariIni}`],
      { 'Nama Siswa': `Total: ${rows.length} siswa`, 'Total Tunggakan': totalTunggakan });
  }

  return (
    <>
      <div className="card">
        <div className="card-head">
          <div>
            <h3>👩‍🏫 Ringkasan per Wali Kelas</h3>
            <p>Jumlah siswa yang masih menunggak di tiap rombel. Klik "Lihat" untuk rincian siswanya.</p>
          </div>
        </div>
        <div className="card-body">
          {!dataSiap && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat data...</p>}
          {dataSiap && kelas.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada data rombel. Isi dulu di menu Data Kelas &amp; Rombel.</p>}
          {dataSiap && kelas.length > 0 && (
            <table style={{ width: '100%', fontSize: 13 }}>
              <thead>
                <tr>
                  <th>Rombel</th><th>Wali Kelas</th><th style={{ textAlign: 'center' }}>Siswa</th>
                  <th style={{ textAlign: 'center' }}>Menunggak</th><th style={{ textAlign: 'right' }}>Total Tunggakan</th><th></th>
                </tr>
              </thead>
              <tbody>
                {ringkasanRombel.map(k => (
                  <tr key={k.id} style={k.id === rombelDipilih ? { background: 'var(--green-soft)' } : undefined}>
                    <td style={{ fontWeight: 600 }}>Kelas {k.tingkat} · {k.namaKelas}</td>
                    <td>{k.waliKelas || <span style={{ color: 'var(--muted)', fontStyle: 'italic' }}>belum ditentukan</span>}{rombelSaya?.id === k.id && <span className="badge badge-green" style={{ marginLeft: 6 }}>Anda</span>}</td>
                    <td style={{ textAlign: 'center' }}>{k.jumlahSiswa}</td>
                    <td style={{ textAlign: 'center' }}>
                      {k.jumlahMenunggak > 0 ? <span className="badge badge-red">{k.jumlahMenunggak} siswa</span> : <span className="badge badge-green">Lancar</span>}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: k.totalTunggakan ? 'var(--red)' : 'var(--muted)' }}>{formatRupiah(k.totalTunggakan)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-sm" onClick={() => setRombelDipilih(k.id)}>Lihat</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {rombel && (
        <div className="card">
          <div className="card-head">
            <div>
              <h3>📋 Laporan Wali Kelas — {judulRombel}</h3>
              <p>{detail.length} siswa · {jumlahMenunggak} menunggak · total {formatRupiah(totalTunggakan)}</p>
            </div>
            <div className="no-print" style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-sm" onClick={exportExcel} disabled={detail.length === 0}>📊 Excel</button>
              <button className="btn btn-sm btn-primary" onClick={() => printElementById(printId)} disabled={detail.length === 0}>🖨️ Cetak</button>
            </div>
          </div>
          <div className="card-body">
            {detail.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada siswa aktif di rombel ini.</p>}
            {detail.length > 0 && (
              <div id={printId}>
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>{namaSekolah}</h2>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>LAPORAN PEMBAYARAN UNTUK WALI KELAS</div>
                  <div style={{ fontSize: 13, marginTop: 2 }}>{judulRombel} · Wali Kelas: <b>{rombel.waliKelas || '-'}</b></div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>Keadaan per {hariIni} (tunggakan = tagihan yang sudah lewat jatuh tempo)</div>
                </div>
                <table style={{ width: '100%', fontSize: 12.5 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}>No</th><th>Nama Siswa</th><th>NISN</th><th>Status</th>
                      <th>Rincian Tunggakan</th><th style={{ textAlign: 'right' }}>Tunggakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.map((d, i) => (
                      <tr key={d.id}>
                        <td>{i + 1}</td>
                        <td style={{ fontWeight: 600 }}>{d.nama}</td>
                        <td>{d.nisn || '-'}</td>
                        <td>{d.tunggakan > 0 ? <span className="badge badge-red">Menunggak</span> : <span className="badge badge-green">Lancar</span>}</td>
                        <td style={{ fontSize: 11.5 }}>{d.rincian || '-'}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap', color: d.tunggakan ? 'var(--red)' : 'var(--muted)' }}>{formatRupiah(d.tunggakan)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'right', color: 'var(--muted)' }}>Total tunggakan rombel</td>
                      <td style={{ textAlign: 'right', fontWeight: 800, whiteSpace: 'nowrap' }}>{formatRupiah(totalTunggakan)}</td>
                    </tr>
                  </tbody>
                </table>
                <div style={{ marginTop: 26, display: 'flex', justifyContent: 'flex-end', fontSize: 13 }}>
                  <div style={{ textAlign: 'center' }}>
                    <div>{hariIni}</div><div>Wali Kelas</div>
                    <div style={{ height: 56 }} />
                    <div style={{ fontWeight: 700 }}>{rombel.waliKelas || '( ........................ )'}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
