import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { fetchSheetBaruKeuangan, addToSheet, updateInSheet, deleteFromSheet, addLogEntry } from '../../services/googleSheets';
import { formatRupiah, parseTanggalFleksibel, normalisasiTanggalUntukInput } from '../../db/helpers';
import { KATEGORI_PENGELUARAN_OPTIONS } from '../../db/pengeluaranFields';
import { KATEGORI_PEMASUKAN_LAIN_OPTIONS } from '../../db/pemasukanLainFields';
import { printElementById } from '../../utils/exportTable';

// Anggaran & Realisasi (v1.36.0). Anggaran disimpan di sheet "<Unit> - Anggaran" (baru ada
// setelah Apps Script Keuangan diperbarui). Realisasi dihitung otomatis dari data yg sudah
// ada, dalam rentang tahun ajaran (Juli - Juni):
//   Pemasukan  : SPP & Biaya Lain dari Pembayaran, kategori lain dari Pemasukan Lain.
//   Pengeluaran: per kategori dari Pengeluaran.
const KATEGORI_PEMASUKAN_ANGGARAN = ['SPP', 'Biaya Lain (pangkal, kegiatan, layanan)', ...KATEGORI_PEMASUKAN_LAIN_OPTIONS];

const normal = (r, i) => ({
  no: r.No ?? i, tahunAjaran: String(r['Tahun Ajaran'] ?? '').trim(), jenis: String(r.Jenis ?? '').trim() === 'Pemasukan' ? 'Pemasukan' : 'Pengeluaran',
  kategori: String(r.Kategori ?? '').trim(), nominal: Number(r.Nominal) || 0, keterangan: String(r.Keterangan ?? '').trim(),
});
const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

// Rentang tahun ajaran: kolom Mulai/Selesai kalau ada, kalau tidak dari label "2026/2027".
function rentangTA(ta) {
  const m = parseTanggalFleksibel(ta?.mulai), s = parseTanggalFleksibel(ta?.selesai);
  if (m && s) return [m.getTime(), s.getTime() + 86399999];
  const y = parseInt(ta?.label, 10);
  if (!y) return null;
  return [new Date(y, 6, 1).getTime(), new Date(y + 1, 5, 30, 23, 59, 59).getTime()];
}

function hitungRealisasi({ pembayaran, pemasukanLain, pengeluaran }, rentang) {
  const masuk = (t) => { const d = parseTanggalFleksibel(normalisasiTanggalUntukInput(t)); return !!d && !!rentang && d.getTime() >= rentang[0] && d.getTime() <= rentang[1]; };
  const hasil = { Pemasukan: {}, Pengeluaran: {} };
  const tambah = (jenis, k, v) => { hasil[jenis][k] = (hasil[jenis][k] || 0) + v; };
  pembayaran.filter(p => masuk(p.tanggalBayar)).forEach(p => tambah('Pemasukan', p.refType === 'SPP' ? 'SPP' : KATEGORI_PEMASUKAN_ANGGARAN[1], p.nominal));
  pemasukanLain.filter(p => masuk(p.tanggal)).forEach(p => tambah('Pemasukan', p.kategori || 'Lain-lain', p.nominal));
  pengeluaran.filter(p => masuk(p.tanggal)).forEach(p => tambah('Pengeluaran', p.kategori || 'Lain-lain', p.nominal));
  return hasil;
}

export default function AnggaranTab() {
  const { pembayaran, pemasukanLain, pengeluaran, tahunAjaran, tahunAjaranAktif, toast, profilSekolah } = useAppData();
  const { currentUser } = useAuth();
  const [data, setData] = useState(null);
  const [taLabel, setTaLabel] = useState(tahunAjaranAktif?.label || '');
  const [form, setForm] = useState(null); // { jenis, kategori, nominal, keterangan, no? }
  const [simpan, setSimpan] = useState(false);

  const muat = useCallback(async () => {
    try {
      const { siap, rows } = await fetchSheetBaruKeuangan('anggaran');
      setData({ siap, rows: rows.map(normal) });
    } catch (err) { toast(err.message, 'error'); setData({ siap: false, rows: [] }); }
  }, [toast]);
  useEffect(() => { muat(); }, [muat]);

  const taDipilih = taLabel || tahunAjaranAktif?.label || '';
  const realisasi = useMemo(() => {
    const ta = (tahunAjaran || []).find(t => t.label === taDipilih) || (tahunAjaranAktif?.label === taDipilih ? tahunAjaranAktif : { label: taDipilih });
    return hitungRealisasi({ pembayaran, pemasukanLain, pengeluaran }, rentangTA(ta));
  }, [pembayaran, pemasukanLain, pengeluaran, tahunAjaran, tahunAjaranAktif, taDipilih]);
  const anggaran = (data?.rows || []).filter(r => r.tahunAjaran === taDipilih);

  function barisJenis(jenis) {
    const dasar = jenis === 'Pemasukan' ? KATEGORI_PEMASUKAN_ANGGARAN : KATEGORI_PENGELUARAN_OPTIONS;
    const semua = [...new Set([...dasar, ...anggaran.filter(a => a.jenis === jenis).map(a => a.kategori), ...Object.keys(realisasi[jenis])])];
    return semua.map(k => {
      const rows = anggaran.filter(a => a.jenis === jenis && a.kategori === k);
      const rencana = rows.reduce((s, a) => s + a.nominal, 0);
      const real = realisasi[jenis][k] || 0;
      return { kategori: k, rows, rencana, real, persen: rencana ? Math.round(real / rencana * 100) : null };
    }).filter(b => b.rencana || b.real);
  }

  async function simpanForm(e) {
    e.preventDefault();
    const nominal = Number(form.nominal) || 0;
    if (!form.kategori || nominal <= 0) { toast('Pilih kategori dan isi nominal.', 'error'); return; }
    setSimpan(true);
    const row = { 'Tahun Ajaran': taDipilih, Jenis: form.jenis, Kategori: form.kategori, Nominal: nominal, Keterangan: form.keterangan || '' };
    try {
      if (form.no !== undefined) await updateInSheet('anggaran', { No: form.no, ...row }, 'keuangan');
      else await addToSheet('anggaran', row, 'keuangan');
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: form.no !== undefined ? 'Ubah Anggaran' : 'Tambah Anggaran', modul: 'Laporan Keuangan', detail: `${taDipilih} ${form.jenis} ${form.kategori}: ${formatRupiah(nominal)}` });
      setForm(null);
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setSimpan(false); }
  }

  async function hapus(a) {
    if (!window.confirm(`Hapus anggaran ${a.kategori} ${formatRupiah(a.nominal)}?`)) return;
    try { await deleteFromSheet('anggaran', a.no, 'keuangan'); await muat(); } catch (err) { toast(err.message, 'error'); }
  }

  const siap = data?.siap;
  const taOpsi = [...new Set([...(tahunAjaran || []).map(t => t.label), tahunAjaranAktif?.label].filter(Boolean))];

  function tabel(jenis) {
    const baris = barisJenis(jenis);
    const tot = baris.reduce((s, b) => ({ r: s.r + b.rencana, x: s.x + b.real }), { r: 0, x: 0 });
    const pengeluaranJenis = jenis === 'Pengeluaran';
    return (
      <div style={{ marginBottom: 18 }}>
        <h4 style={{ margin: '4px 0 8px', color: 'var(--green-dark)' }}>{pengeluaranJenis ? '📤 Pengeluaran' : '📥 Pemasukan'}</h4>
        <div className="table-scroll">
          <table style={{ fontSize: 12.5 }}>
            <thead><tr><th>Kategori</th><th style={{ textAlign: 'right' }}>Anggaran</th><th style={{ textAlign: 'right' }}>Realisasi</th><th style={{ textAlign: 'right' }}>Selisih</th><th style={{ width: 170 }}>Capaian</th><th className="no-print"></th></tr></thead>
            <tbody>
              {baris.map(b => {
                const lebih = b.rencana && b.real > b.rencana;
                const warna = !b.rencana ? 'var(--muted)' : pengeluaranJenis ? (lebih ? 'var(--red)' : 'var(--green)') : (b.real >= b.rencana ? 'var(--green)' : 'var(--gold, #c98a00)');
                return (
                  <tr key={b.kategori}>
                    <td>{b.kategori}{b.rows.some(r => r.keterangan) && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{b.rows.map(r => r.keterangan).filter(Boolean).join('; ')}</div>}</td>
                    <td style={{ textAlign: 'right' }}>{b.rencana ? formatRupiah(b.rencana) : <span style={{ color: 'var(--muted)' }}>belum diisi</span>}</td>
                    <td style={{ textAlign: 'right' }}>{formatRupiah(b.real)}</td>
                    <td style={{ textAlign: 'right', color: warna }}>{b.rencana ? formatRupiah(b.rencana - b.real) : '-'}</td>
                    <td>{b.persen !== null && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}><div style={{ width: Math.min(100, b.persen) + '%', height: '100%', background: warna }} /></div>
                        <span style={{ fontSize: 11.5, color: warna, fontWeight: 700, minWidth: 38 }}>{b.persen}%</span>
                      </div>)}</td>
                    <td className="no-print" style={{ whiteSpace: 'nowrap' }}>
                      {siap && (b.rows.length === 1
                        ? <><button className="btn btn-sm" onClick={() => setForm({ ...b.rows[0], nominal: String(b.rows[0].nominal) })}>✏️</button> <button className="btn btn-sm" onClick={() => hapus(b.rows[0])}>🗑</button></>
                        : b.rows.length === 0 && <button className="btn btn-sm" onClick={() => setForm({ jenis, kategori: b.kategori, nominal: '', keterangan: '' })}>+ Anggaran</button>)}
                    </td>
                  </tr>
                );
              })}
              <tr style={{ fontWeight: 700, background: 'var(--gold-soft)' }}>
                <td>Jumlah</td><td style={{ textAlign: 'right' }}>{formatRupiah(tot.r)}</td><td style={{ textAlign: 'right' }}>{formatRupiah(tot.x)}</td>
                <td style={{ textAlign: 'right' }}>{tot.r ? formatRupiah(tot.r - tot.x) : '-'}</td><td>{tot.r ? Math.round(tot.x / tot.r * 100) + '%' : ''}</td><td className="no-print"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const kategoriForm = form?.jenis === 'Pemasukan' ? KATEGORI_PEMASUKAN_ANGGARAN : KATEGORI_PENGELUARAN_OPTIONS;

  return (
    <div className="card">
      <div className="card-head no-print">
        <div><h3>🎯 Anggaran & Realisasi</h3><p>Rencana anggaran tahun ajaran dibandingkan dengan pemasukan dan pengeluaran yang sudah tercatat (Juli – Juni).</p></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 12.5 }}>
          <select value={taDipilih} onChange={e => setTaLabel(e.target.value)} style={sel}>{taOpsi.map(t => <option key={t}>{t}</option>)}</select>
          <button className="btn btn-sm btn-primary" disabled={!siap} onClick={() => setForm({ jenis: 'Pengeluaran', kategori: '', nominal: '', keterangan: '' })}>+ Tambah Anggaran</button>
          <button className="btn btn-sm" onClick={() => printElementById('cetak-anggaran')}>🖨️ Cetak</button>
        </div>
      </div>
      <div className="card-body">
        {data && !siap && <p style={{ fontSize: 12.5, color: '#8a5b00', background: 'var(--gold-soft)', padding: '8px 12px', borderRadius: 8 }}>
          Kolom realisasi sudah dihitung dari data yang ada. Mengisi anggaran baru bisa dilakukan setelah Apps Script Keuangan diperbarui ke versi terbaru (sheet "Anggaran").</p>}
        {form && (
          <form onSubmit={simpanForm} className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end', fontSize: 13, border: '1px solid var(--border)', borderRadius: 10, padding: 12, marginBottom: 14 }}>
            <label style={{ display: 'grid', gap: 4 }}>Jenis
              <select value={form.jenis} onChange={e => setForm(f => ({ ...f, jenis: e.target.value, kategori: '' }))} style={sel} disabled={form.no !== undefined}><option>Pengeluaran</option><option>Pemasukan</option></select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Kategori
              <select value={form.kategori} onChange={e => setForm(f => ({ ...f, kategori: e.target.value }))} style={{ ...sel, minWidth: 220 }} disabled={form.no !== undefined}>
                <option value="">— pilih —</option>{kategoriForm.map(k => <option key={k}>{k}</option>)}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Nominal setahun (Rp)
              <input type="number" min="0" value={form.nominal} onChange={e => setForm(f => ({ ...f, nominal: e.target.value }))} style={{ ...sel, width: 150 }} />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Keterangan
              <input type="text" value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="opsional" style={sel} />
            </label>
            <button className="btn btn-primary btn-sm" disabled={simpan}>{simpan ? 'Menyimpan...' : 'Simpan'}</button>
            <button type="button" className="btn btn-sm" onClick={() => setForm(null)}>Batal</button>
          </form>
        )}
        <div id="cetak-anggaran">
          <div className="only-print" style={{ marginBottom: 10 }}><b>{profilSekolah?.nama || ''}</b> — Anggaran & Realisasi Tahun Ajaran {taDipilih}</div>
          {!data ? <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat...</p> : <>{tabel('Pemasukan')}{tabel('Pengeluaran')}</>}
        </div>
      </div>
    </div>
  );
}
