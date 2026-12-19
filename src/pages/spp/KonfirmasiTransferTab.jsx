import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { fetchKonfirmasiTransferFromSheet, updateKonfirmasiTransferInSheet, bulkAddPembayaranToSheet, addLogEntry } from '../../services/googleSheets';
import { formatRupiah, formatTanggalTampil, todayWIB } from '../../db/helpers';
import { nominalEfektifTagihan } from '../../db/beasiswaFields';
import { akunAktivaOptions } from '../../db/akunBukuBesarFields';
import { bacaRefTagihan, linkWa } from '../../db/orangTuaHelpers';
import { namaSekolahAtauDefault } from '../../components/brand/SchoolBrand';

// Konfirmasi transfer dari orang tua (v1.34.0). Orang tua mengirim dari halaman Cek
// Tagihan (#/orang-tua) beserta bukti; petugas memeriksa di sini. "Terima" langsung
// mencatat pembayaran (metode Transfer Bank) ke tagihan yg dipilih orang tua, urut dari
// yg paling lama, sebesar nominal yg ditransfer. Tagihan baru berubah status setelah ini.
const STATUS_BADGE = { Menunggu: 'badge-gold', Diterima: 'badge-green', Ditolak: 'badge-red' };

export default function KonfirmasiTransferTab() {
  const { allTagihan, tagihanTerbayar, beasiswaSiswa, beasiswaKategori, akun, refreshPembayaran, profilSekolah, toast } = useAppData();
  const { currentUser } = useAuth();
  const [rows, setRows] = useState(null);
  const [galat, setGalat] = useState('');
  const [filter, setFilter] = useState('Menunggu');
  const [akunPenerima, setAkunPenerima] = useState('Kas');
  const [proses, setProses] = useState(null);
  const namaSekolah = namaSekolahAtauDefault(profilSekolah);

  const muat = useCallback(async () => {
    setGalat('');
    try {
      const data = await fetchKonfirmasiTransferFromSheet();
      // Apps Script lama (belum diperbarui) mengirim sheet lain utk nama sheet yg belum
      // dikenalnya -- tandanya kolom 'Ref Tagihan' tidak ada.
      if (data.length > 0 && !data.some(r => 'Ref Tagihan' in r)) throw new Error('sheet Konfirmasi Transfer belum tersedia');
      setRows(data);
    }
    catch (err) { setGalat(err.message); setRows([]); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const daftar = useMemo(() => (rows || []).map(r => ({ ...r, status: r.Status || 'Menunggu' }))
    .filter(r => !filter || r.status === filter).reverse(), [rows, filter]);
  const jumlahMenunggu = (rows || []).filter(r => (r.Status || 'Menunggu') === 'Menunggu').length;

  // Bagi nominal transfer ke tagihan yg dipilih orang tua, sebesar sisa masing-masing.
  function rencanaPembayaran(r) {
    let sisaUang = Number(r.Nominal) || 0;
    const rencana = [];
    bacaRefTagihan(r['Ref Tagihan']).forEach(ref => {
      const t = allTagihan.find(x => x.refType === ref.refType && String(x.no) === String(ref.no) && x.nisn === String(r.NISN));
      if (!t || sisaUang <= 0) return;
      const terbayar = tagihanTerbayar(t.refType, t.no, t.nisn);
      const { nominalEfektif } = nominalEfektifTagihan(t, beasiswaSiswa, beasiswaKategori, Date.now(), terbayar);
      const bayar = Math.min(Math.max(0, nominalEfektif - terbayar), sisaUang);
      if (bayar > 0) { rencana.push({ t, bayar }); sisaUang -= bayar; }
    });
    return { rencana, lebih: sisaUang };
  }

  async function terima(r) {
    const { rencana, lebih } = rencanaPembayaran(r);
    if (!rencana.length) { toast('Tagihan yang dipilih sudah lunas atau tidak ditemukan. Gunakan "Tolak" dengan catatan.', 'error'); return; }
    const ringkas = rencana.map(x => `${x.t.label}: ${formatRupiah(x.bayar)}`).join('\n');
    if (!window.confirm(`Terima transfer ${formatRupiah(Number(r.Nominal))} dari ${r['Nama Siswa']}?\n\nPembayaran yang dicatat:\n${ringkas}${lebih > 0 ? `\n\nKelebihan ${formatRupiah(lebih)} tidak dicatat (catat manual bila perlu).` : ''}`)) return;
    setProses(r.No);
    try {
      await bulkAddPembayaranToSheet(rencana.map(x => ({
        RefType: x.t.refType, RefNo: x.t.no, NISN: x.t.nisn, 'Nama Siswa': x.t.namaSiswa, Jenis: x.t.label,
        Nominal: x.bayar, 'Tanggal Bayar': r['Tanggal Transfer'] || todayWIB(), Metode: 'Transfer Bank', Akun: akunPenerima,
        Keterangan: `Konfirmasi transfer orang tua #${r.No} (${r['Bank / Pengirim']})`,
      })));
      await updateKonfirmasiTransferInSheet({ ...r, Status: 'Diterima', 'Diproses Oleh': currentUser?.nama || '', Catatan: lebih > 0 ? `Kelebihan ${formatRupiah(lebih)}` : r.Catatan || '' });
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: 'Terima Konfirmasi Transfer', modul: 'Pembayaran & Invoice', detail: `${r.NISN} ${r['Nama Siswa']} - ${formatRupiah(Number(r.Nominal))} (${rencana.length} tagihan)` });
      toast('Transfer diterima dan pembayaran dicatat.');
      await Promise.all([muat(), refreshPembayaran()]);
    } catch (err) { toast(err.message, 'error'); } finally { setProses(null); }
  }

  async function tolak(r) {
    const alasan = window.prompt(`Alasan menolak konfirmasi dari ${r['Nama Siswa']} (akan terlihat petugas):`, 'Dana belum masuk ke rekening sekolah');
    if (alasan === null) return;
    setProses(r.No);
    try {
      await updateKonfirmasiTransferInSheet({ ...r, Status: 'Ditolak', Catatan: alasan, 'Diproses Oleh': currentUser?.nama || '' });
      toast('Konfirmasi ditolak.');
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setProses(null); }
  }

  function pesanBalasan(r) {
    if (r.status === 'Diterima') return `Terima kasih Bapak/Ibu, transfer ${formatRupiah(Number(r.Nominal))} untuk ${r['Nama Siswa']} (${r['Rincian Tagihan']}) sudah kami terima dan dicatat. — ${namaSekolah}`;
    if (r.status === 'Ditolak') return `Mohon maaf Bapak/Ibu, konfirmasi transfer ${formatRupiah(Number(r.Nominal))} untuk ${r['Nama Siswa']} belum dapat kami terima: ${r.Catatan || '-'}. Silakan hubungi tata usaha. — ${namaSekolah}`;
    return '';
  }

  const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>💸 Konfirmasi Transfer dari Orang Tua {jumlahMenunggu > 0 && <span className="badge badge-gold">{jumlahMenunggu} menunggu</span>}</h3>
          <p>Dikirim orang tua lewat halaman Cek Tagihan. Periksa bukti dan mutasi rekening, lalu Terima (pembayaran tercatat otomatis) atau Tolak.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
          <select value={filter} onChange={e => setFilter(e.target.value)} style={sel}>
            <option value="">Semua</option>
            {Object.keys(STATUS_BADGE).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <label>Masuk ke akun&nbsp;
            <select value={akunPenerima} onChange={e => setAkunPenerima(e.target.value)} style={sel}>
              {akunAktivaOptions(akun || []).map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <button className="btn btn-sm" onClick={muat}>↻ Muat Ulang</button>
        </div>
      </div>
      <div className="card-body">
        {galat && <p style={{ fontSize: 13, color: 'var(--red)' }}>Gagal memuat: {galat}. Pastikan Apps Script Keuangan sudah diperbarui ke versi terbaru.</p>}
        {rows === null && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat...</p>}
        {rows && daftar.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Tidak ada konfirmasi {filter ? `berstatus "${filter}"` : ''}.</p>}
        <div style={{ display: 'grid', gap: 10 }}>
          {daftar.map(r => {
            const balasan = pesanBalasan(r);
            const wa = balasan ? linkWa(r['No WA'], balasan) : '';
            return (
              <div key={r.No} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '12px 14px', display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ fontWeight: 700, color: 'var(--green-dark)' }}>
                    {r['Nama Siswa']} <span style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 400 }}>· {r.NISN}</span>
                    <span className={`badge ${STATUS_BADGE[r.status] || 'badge-muted'}`} style={{ marginLeft: 8 }}>{r.status}</span>
                  </div>
                  <div style={{ fontSize: 12.5, marginTop: 3 }}>{r['Rincian Tagihan']}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                    Transfer {formatTanggalTampil(r['Tanggal Transfer'])} · {r['Bank / Pengirim']} · dikirim {r.Waktu}{r['No WA'] ? ` · WA ${r['No WA']}` : ''}
                    {r['Diproses Oleh'] && ` · diproses ${r['Diproses Oleh']}`}{r.Catatan && ` · ${r.Catatan}`}
                  </div>
                </div>
                <b style={{ fontSize: 15, minWidth: 110, textAlign: 'right' }}>{formatRupiah(Number(r.Nominal) || 0)}</b>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {r.Bukti && <a className="btn btn-sm" href={r.Bukti} target="_blank" rel="noopener noreferrer">🧾 Bukti</a>}
                  {r.status === 'Menunggu' && <>
                    <button className="btn btn-sm btn-primary" disabled={proses === r.No} onClick={() => terima(r)}>{proses === r.No ? '...' : '✔ Terima'}</button>
                    <button className="btn btn-sm" disabled={proses === r.No} onClick={() => tolak(r)}>✖ Tolak</button>
                  </>}
                  {wa && <a className="btn btn-sm" href={wa} target="_blank" rel="noopener noreferrer" title="Kabari orang tua lewat WhatsApp">📲 Kabari</a>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
