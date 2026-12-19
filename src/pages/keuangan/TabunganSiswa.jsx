import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import Page from '../../components/layout/Page';
import InfoCard from '../../components/common/InfoCard';
import { IconMoney, IconUsers } from '../../components/common/icons';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { fetchSheetBaruKeuangan, addToSheet, deleteFromSheet, addLogEntry } from '../../services/googleSheets';
import { formatRupiah, formatTanggalTampil, todayWIB, normalisasiTanggalUntukInput } from '../../db/helpers';
import { namaSekolahAtauDefault } from '../../components/brand/SchoolBrand';
import { printElementById } from '../../utils/exportTable';

// Tabungan Siswa (v1.36.0). Dana titipan siswa -- BUKAN pendapatan sekolah, jadi tidak
// masuk Laba Rugi / pemasukan; saldonya ditampilkan tersendiri sebagai "dana titipan".
// Sheet "<Unit> - Tabungan Siswa" baru ada setelah Apps Script Keuangan diperbarui.
const normal = (r, i) => ({
  no: r.No ?? i, tanggal: normalisasiTanggalUntukInput(r.Tanggal), nisn: String(r.NISN ?? '').trim(), nama: String(r['Nama Siswa'] ?? '').trim(),
  jenis: String(r.Jenis ?? '').trim() === 'Tarik' ? 'Tarik' : 'Setor', nominal: Number(r.Nominal) || 0,
  keterangan: String(r.Keterangan ?? '').trim(), petugas: String(r.Petugas ?? '').trim(),
});
const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

export default function TabunganSiswa() {
  const { siswa, toast, profilSekolah } = useAppData();
  const { currentUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [cari, setCari] = useState('');
  const [fKelas, setFKelas] = useState('');
  const [hanyaPenabung, setHanyaPenabung] = useState(true);
  const [form, setForm] = useState({ nisn: '', jenis: 'Setor', nominal: '', tanggal: todayWIB(), keterangan: '' });
  const [simpan, setSimpan] = useState(false);
  const [buka, setBuka] = useState(null); // NISN yg buku tabungannya dibuka
  const idCetak = 'cetak-tabungan-' + useId().replace(/:/g, '');

  const muat = useCallback(async () => {
    setError('');
    try {
      const { siap, rows } = await fetchSheetBaruKeuangan('tabungan');
      setData({ siap, transaksi: rows.map(normal) });
    } catch (err) { setError(err.message); setData({ siap: false, transaksi: [] }); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const transaksi = useMemo(() => data?.transaksi || [], [data]);
  const saldo = useMemo(() => {
    const m = new Map();
    transaksi.forEach(t => m.set(t.nisn, (m.get(t.nisn) || 0) + (t.jenis === 'Setor' ? t.nominal : -t.nominal)));
    return m;
  }, [transaksi]);
  const bulanIni = todayWIB().slice(0, 7);
  const stat = {
    total: [...saldo.values()].reduce((a, b) => a + b, 0),
    penabung: [...saldo.values()].filter(v => v > 0).length,
    setor: transaksi.filter(t => t.jenis === 'Setor' && t.tanggal.startsWith(bulanIni)).reduce((a, t) => a + t.nominal, 0),
    tarik: transaksi.filter(t => t.jenis === 'Tarik' && t.tanggal.startsWith(bulanIni)).reduce((a, t) => a + t.nominal, 0),
  };

  const siswaAktif = useMemo(() => siswa.filter(s => (s.status || 'Aktif') === 'Aktif').sort((a, b) => a.nama.localeCompare(b.nama)), [siswa]);
  const kelasOpsi = [...new Set(siswaAktif.map(s => s.rombel || s.kelasTingkat).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  const daftar = siswaAktif.filter(s => (!fKelas || (s.rombel || s.kelasTingkat) === fKelas) && (!hanyaPenabung || saldo.has(s.nisn))
    && (!cari.trim() || s.nama.toLowerCase().includes(cari.trim().toLowerCase()) || s.nisn.includes(cari.trim())));
  const siswaForm = siswaAktif.find(s => s.nisn === form.nisn);
  const saldoForm = saldo.get(form.nisn) || 0;

  async function catat(e) {
    e.preventDefault();
    const nominal = Number(form.nominal) || 0;
    if (!siswaForm || nominal <= 0) { toast('Pilih siswa dan isi nominal.', 'error'); return; }
    if (form.jenis === 'Tarik' && nominal > saldoForm) { toast(`Saldo ${siswaForm.nama} hanya ${formatRupiah(saldoForm)}.`, 'error'); return; }
    setSimpan(true);
    try {
      await addToSheet('tabungan', { Tanggal: form.tanggal, NISN: siswaForm.nisn, 'Nama Siswa': siswaForm.nama, Jenis: form.jenis, Nominal: nominal, Keterangan: form.keterangan, Petugas: currentUser?.nama || '' }, 'keuangan');
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: `${form.jenis} Tabungan`, modul: 'Tabungan Siswa', detail: `${siswaForm.nisn} ${siswaForm.nama} - ${formatRupiah(nominal)}` });
      toast(`${form.jenis === 'Setor' ? 'Setoran' : 'Penarikan'} ${formatRupiah(nominal)} untuk ${siswaForm.nama} tercatat.`);
      setForm(f => ({ ...f, nominal: '', keterangan: '' }));
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setSimpan(false); }
  }

  async function hapus(t) {
    if (!window.confirm(`Hapus transaksi ${t.jenis} ${formatRupiah(t.nominal)} tanggal ${formatTanggalTampil(t.tanggal)}? Saldo ${t.nama} akan dihitung ulang.`)) return;
    try {
      await deleteFromSheet('tabungan', t.no, 'keuangan');
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: 'Hapus Transaksi Tabungan', modul: 'Tabungan Siswa', detail: `${t.nisn} ${t.nama} - ${t.jenis} ${formatRupiah(t.nominal)}` });
      await muat();
    } catch (err) { toast(err.message, 'error'); }
  }

  const sBuka = buka && siswaAktif.find(s => s.nisn === buka);
  const riwayat = buka ? transaksi.filter(t => t.nisn === buka).sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.no - b.no) : [];
  const riwayatSaldo = riwayat.reduce((arr, t) => [...arr, { ...t, saldo: (arr.at(-1)?.saldo || 0) + (t.jenis === 'Setor' ? t.nominal : -t.nominal) }], []);
  const siap = data?.siap;

  return (
    <Page pageId="tabungan" title="Tabungan Siswa" path="Keuangan / Tabungan Siswa">
      {data && !siap && (
        <div className="card" style={{ background: 'var(--gold-soft)', marginBottom: 16 }}>
          <div className="card-body" style={{ fontSize: 12.5, color: '#8a5b00' }}>
            Fitur Tabungan Siswa aktif setelah Apps Script Keuangan diperbarui ke versi terbaru (sheet "Tabungan Siswa").
            Sampai saat itu setoran dan penarikan belum bisa dicatat.
          </div>
        </div>
      )}
      {error && <div className="card"><div className="card-body" style={{ fontSize: 13, color: 'var(--red)' }}>{error}</div></div>}

      <div className="info-grid" style={{ marginBottom: 16 }}>
        <InfoCard icon={IconMoney} color="c-green" value={formatRupiah(stat.total)} label="Total Saldo Tabungan (dana titipan)" valueFontSize={17} />
        <InfoCard icon={IconUsers} color="c-blue" value={stat.penabung} label="Siswa Punya Saldo" />
        <InfoCard icon={IconMoney} color="c-purple" value={formatRupiah(stat.setor)} label="Setoran Bulan Ini" valueFontSize={17} />
        <InfoCard icon={IconMoney} color="c-red" value={formatRupiah(stat.tarik)} label="Penarikan Bulan Ini" valueFontSize={17} />
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head"><div><h3>🐷 Catat Setoran / Penarikan</h3><p>Tabungan adalah dana titipan siswa, tidak dihitung sebagai pemasukan sekolah.</p></div></div>
        <form className="card-body" onSubmit={catat} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end', fontSize: 13 }}>
          <label style={{ display: 'grid', gap: 4 }}>Siswa
            <select value={form.nisn} onChange={e => setForm(f => ({ ...f, nisn: e.target.value }))} style={{ ...sel, minWidth: 240 }} disabled={!siap}>
              <option value="">— pilih siswa —</option>
              {siswaAktif.map(s => <option key={s.id} value={s.nisn}>{s.nama} · {s.rombel || s.kelasTingkat}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Jenis
            <select value={form.jenis} onChange={e => setForm(f => ({ ...f, jenis: e.target.value }))} style={sel} disabled={!siap}>
              <option>Setor</option><option>Tarik</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Nominal (Rp)
            <input type="number" min="0" value={form.nominal} onChange={e => setForm(f => ({ ...f, nominal: e.target.value }))} style={{ ...sel, width: 130 }} disabled={!siap} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Tanggal
            <input type="date" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} style={sel} disabled={!siap} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>Keterangan
            <input type="text" value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="opsional" style={sel} disabled={!siap} />
          </label>
          <button className="btn btn-primary btn-sm" type="submit" disabled={!siap || simpan}>{simpan ? 'Menyimpan...' : 'Simpan'}</button>
          {siswaForm && <span style={{ fontSize: 12.5 }}>Saldo {siswaForm.nama}: <b>{formatRupiah(saldoForm)}</b></span>}
        </form>
      </div>

      <div className="card">
        <div className="card-head">
          <div><h3>Saldo per Siswa</h3><p>Klik nama siswa untuk membuka buku tabungannya.</p></div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
            <input type="text" placeholder="Cari nama / NISN..." value={cari} onChange={e => setCari(e.target.value)} style={sel} />
            <select value={fKelas} onChange={e => setFKelas(e.target.value)} style={sel}><option value="">Semua kelas</option>{kelasOpsi.map(k => <option key={k}>{k}</option>)}</select>
            <label style={{ display: 'flex', gap: 5, alignItems: 'center' }}><input type="checkbox" checked={hanyaPenabung} onChange={e => setHanyaPenabung(e.target.checked)} style={{ width: 'auto' }} /> Hanya yang menabung</label>
          </div>
        </div>
        <div className="card-body table-scroll">
          {!data && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat...</p>}
          {data && daftar.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>{hanyaPenabung ? 'Belum ada siswa yang menabung.' : 'Tidak ada siswa yang cocok.'}</p>}
          {daftar.length > 0 && (
            <table style={{ fontSize: 12.5 }}>
              <thead><tr><th>Nama</th><th>NISN</th><th>Kelas</th><th>Transaksi</th><th style={{ textAlign: 'right' }}>Saldo</th></tr></thead>
              <tbody>{daftar.map(s => (
                <tr key={s.id} onClick={() => setBuka(s.nisn)} style={{ cursor: 'pointer' }}>
                  <td><b style={{ color: 'var(--green-dark)' }}>{s.nama}</b></td><td>{s.nisn}</td><td>{s.rombel || s.kelasTingkat}</td>
                  <td>{transaksi.filter(t => t.nisn === s.nisn).length}</td>
                  <td style={{ textAlign: 'right' }}><b>{formatRupiah(saldo.get(s.nisn) || 0)}</b></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
      </div>

      {sBuka && (
        <div className="modal-backdrop" onClick={() => setBuka(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', display: 'grid', placeItems: 'center', zIndex: 50, padding: 16 }}>
          <div className="card" onClick={e => e.stopPropagation()} style={{ width: 'min(720px, 100%)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="card-head no-print">
              <div><h3>📒 Buku Tabungan</h3><p>{sBuka.nama} · {sBuka.rombel || sBuka.kelasTingkat}</p></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-sm" onClick={() => printElementById(idCetak)}>🖨️ Cetak</button>
                <button className="btn btn-sm" onClick={() => setBuka(null)}>Tutup</button>
              </div>
            </div>
            <div className="card-body" id={idCetak}>
              <div className="only-print" style={{ marginBottom: 10 }}>
                <b>{namaSekolahAtauDefault(profilSekolah)}</b> — Buku Tabungan Siswa<br />{sBuka.nama} · NISN {sBuka.nisn} · {sBuka.rombel || sBuka.kelasTingkat}
              </div>
              <table style={{ fontSize: 12.5 }}>
                <thead><tr><th>Tanggal</th><th>Keterangan</th><th style={{ textAlign: 'right' }}>Setor</th><th style={{ textAlign: 'right' }}>Tarik</th><th style={{ textAlign: 'right' }}>Saldo</th><th className="no-print"></th></tr></thead>
                <tbody>
                  {riwayatSaldo.map(t => (
                    <tr key={t.no}>
                      <td>{formatTanggalTampil(t.tanggal)}</td><td>{t.keterangan || '-'}{t.petugas && <span style={{ color: 'var(--muted)', fontSize: 11 }}> · {t.petugas}</span>}</td>
                      <td style={{ textAlign: 'right' }}>{t.jenis === 'Setor' ? formatRupiah(t.nominal) : ''}</td>
                      <td style={{ textAlign: 'right' }}>{t.jenis === 'Tarik' ? formatRupiah(t.nominal) : ''}</td>
                      <td style={{ textAlign: 'right' }}><b>{formatRupiah(t.saldo)}</b></td>
                      <td className="no-print"><button className="btn btn-sm" onClick={() => hapus(t)} title="Hapus transaksi salah catat">🗑</button></td>
                    </tr>
                  ))}
                  {riwayatSaldo.length === 0 && <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>Belum ada transaksi.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Page>
  );
}
