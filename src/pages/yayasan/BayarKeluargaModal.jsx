import { useId, useMemo, useState } from 'react';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppContext';
import { postKeUnit, addLogEntry } from '../../services/googleSheets';
import { formatRupiah, todayWIB, formatTanggalTampil } from '../../db/helpers';
import { METODE_BAYAR_OPTIONS, SARAN_AKUN_PER_METODE } from '../../db/pembayaranFields';
import { akunAktivaOptions } from '../../db/akunBukuBesarFields';
import { printElementById } from '../../utils/exportTable';

// Bayar Sekaligus Keluarga (v1.38.0): orang tua membayar SATU kali untuk tagihan semua
// anaknya, walaupun anak-anaknya sekolah di unit berbeda. Uangnya tetap dicatat ke
// buku keuangan unit masing-masing (1 baris Pembayaran per tagihan), jadi laporan tiap
// sekolah tetap benar. Kalau jumlah yg diterima kurang dari total pilihan, uang dibagi
// ke tagihan yg jatuh temponya paling lama dulu.
const kunci = (a, i) => `${a.unit.id}|${a.nisn}|${i.refType}:${i.no}`;

function bagiPembayaran(baris, diterima) {
  let sisaUang = diterima;
  return [...baris].sort((x, y) => (x.item.jatuhTempoMs ?? 0) - (y.item.jatuhTempoMs ?? 0)).map(b => {
    const bayar = Math.max(0, Math.min(b.item.sisa, sisaUang));
    sisaUang -= bayar;
    return { ...b, bayar };
  }).filter(b => b.bayar > 0);
}

export default function BayarKeluargaModal({ keluarga, namaSekolah, onClose, onSelesai }) {
  const { currentUser } = useAuth();
  const { profilYayasan } = useAppData();
  const idCetak = 'kwitansi-keluarga-' + useId().replace(/:/g, '');
  const semuaBaris = useMemo(() => keluarga.anak.flatMap(a => a.itemsSisa.map(item => ({ anak: a, item, k: kunci(a, item) }))), [keluarga]);
  const [dipilih, setDipilih] = useState(() => new Set(semuaBaris.filter(b => b.item.lewatTempo).map(b => b.k)));
  const [diterimaInput, setDiterimaInput] = useState('');
  const [tanggal, setTanggal] = useState(todayWIB());
  const [metode, setMetode] = useState(METODE_BAYAR_OPTIONS[0]);
  const [akun, setAkun] = useState(SARAN_AKUN_PER_METODE[METODE_BAYAR_OPTIONS[0]] || 'Kas');
  const [proses, setProses] = useState('');
  const [galat, setGalat] = useState('');
  const [hasil, setHasil] = useState(null); // baris yg sudah tersimpan -> kwitansi gabungan

  const terpilih = semuaBaris.filter(b => dipilih.has(b.k));
  const totalPilihan = terpilih.reduce((s, b) => s + b.item.sisa, 0);
  const diterima = diterimaInput === '' ? totalPilihan : Math.max(0, Number(diterimaInput) || 0);
  const alokasi = bagiPembayaran(terpilih, Math.min(diterima, totalPilihan));
  const totalDicatat = alokasi.reduce((s, b) => s + b.bayar, 0);
  const lebih = Math.max(0, diterima - totalPilihan);

  function toggle(k) {
    const s = new Set(dipilih);
    if (s.has(k)) s.delete(k); else s.add(k);
    setDipilih(s);
  }
  const pilihSemua = (on) => setDipilih(on ? new Set(semuaBaris.map(b => b.k)) : new Set());

  async function simpan() {
    setGalat('');
    if (!alokasi.length) { setGalat('Pilih tagihan dan isi jumlah yang diterima.'); return; }
    if (!tanggal) { setGalat('Isi tanggal bayar.'); return; }
    const perUnit = {};
    alokasi.forEach(b => (perUnit[b.anak.unit.id] ||= []).push(b));
    const ringkas = Object.values(perUnit).map(bs => `${bs[0].anak.unit.label} ${formatRupiah(bs.reduce((s, b) => s + b.bayar, 0))}`).join(', ');
    if (!window.confirm(`Catat pembayaran keluarga ${keluarga.id} sebesar ${formatRupiah(totalDicatat)}?\n\nDibagi ke: ${ringkas}`)) return;
    const tersimpan = [];
    try {
      for (const [unit, bs] of Object.entries(perUnit)) {
        setProses(`Menyimpan ke ${bs[0].anak.unit.label}...`);
        const rows = bs.map(b => ({
          RefType: b.item.refType, RefNo: b.item.no, NISN: b.anak.nisn, 'Nama Siswa': b.anak.nama,
          Jenis: b.item.label, Nominal: b.bayar, 'Tanggal Bayar': tanggal, Metode: metode, Akun: akun,
          Keterangan: `Bayar Sekaligus Keluarga ${keluarga.id} (total ${formatRupiah(totalDicatat)})${b.bayar < b.item.sisa ? ' — sebagian' : ''}`,
        }));
        await postKeUnit(unit, { action: 'bulkAdd', sheet: 'pembayaran', rows }, 'keuangan');
        tersimpan.push(...bs);
      }
      await addLogEntry({
        username: currentUser?.username, namaUser: currentUser?.nama, aksi: 'Catat Pembayaran', modul: 'Data Keluarga',
        detail: `Bayar Sekaligus Keluarga ${keluarga.id} - ${alokasi.length} tagihan (${ringkas}) - ${formatRupiah(totalDicatat)}`,
      });
      setHasil(tersimpan);
      onSelesai?.();
    } catch (err) {
      setGalat(tersimpan.length
        ? `Sebagian sudah tersimpan (${[...new Set(tersimpan.map(b => b.anak.unit.label))].join(', ')}), sisanya gagal: ${err.message}. Periksa Riwayat Pembayaran unit sebelum mencoba lagi.`
        : err.message);
      if (tersimpan.length) setHasil(tersimpan);
    } finally { setProses(''); }
  }

  if (hasil) {
    const total = hasil.reduce((s, b) => s + b.bayar, 0);
    const perAnak = keluarga.anak.map(a => ({ a, bs: hasil.filter(b => b.anak === a) })).filter(x => x.bs.length);
    return (
      <Modal title="Kwitansi Pembayaran Keluarga" subtitle={keluarga.id} onClose={onClose} wide actions={<>
        <button className="btn" onClick={onClose}>Tutup</button>
        <button className="btn btn-primary" onClick={() => printElementById(idCetak)}>🖨️ Cetak Kwitansi</button>
      </>}>
        {galat && <p style={{ color: 'var(--red)', fontSize: 12.5, marginBottom: 10 }}>{galat}</p>}
        <div id={idCetak} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 22, background: '#fff', color: '#000', fontSize: 13 }}>
          <div style={{ textAlign: 'center', borderBottom: '2px solid var(--green-dark)', paddingBottom: 10, marginBottom: 14 }}>
            <b style={{ fontSize: 16 }}>{profilYayasan?.nama || 'Yayasan'}</b>
            <div style={{ fontWeight: 700, marginTop: 4 }}>KWITANSI PEMBAYARAN KELUARGA</div>
          </div>
          <table style={{ width: '100%', marginBottom: 12 }}><tbody>
            <tr><td style={{ width: 150, color: '#555' }}>ID Keluarga</td><td>: {keluarga.id}</td></tr>
            <tr><td style={{ color: '#555' }}>Orang tua</td><td>: {keluarga.ayah || '-'} / {keluarga.ibu || '-'}</td></tr>
            <tr><td style={{ color: '#555' }}>Tanggal bayar</td><td>: {formatTanggalTampil(tanggal)}</td></tr>
            <tr><td style={{ color: '#555' }}>Metode</td><td>: {metode} ({akun})</td></tr>
          </tbody></table>
          {perAnak.map(({ a, bs }) => (
            <div key={a.unit.id + a.nisn} style={{ marginBottom: 10 }}>
              <b>{a.nama}</b> — {namaSekolah[a.unit.id] || a.unit.nama}, kelas {a.rombel || a.kelasTingkat || '-'}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 4 }}><tbody>
                {bs.map(b => (
                  <tr key={b.k}>
                    <td style={{ border: '1px solid #999', padding: '3px 6px' }}>{b.item.label}{b.bayar < b.item.sisa ? ' (sebagian)' : ''}</td>
                    <td style={{ border: '1px solid #999', padding: '3px 6px', textAlign: 'right', width: 140 }}>{formatRupiah(b.bayar)}</td>
                  </tr>
                ))}
              </tbody></table>
            </div>
          ))}
          <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--green-soft)', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 11.5, color: '#555' }}>Jumlah dibayar</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--green-dark)' }}>{formatRupiah(total)}</div>
          </div>
          <p style={{ fontSize: 11.5, color: '#555', marginTop: 10 }}>Pembayaran dicatat di buku keuangan masing-masing sekolah.</p>
          <div style={{ marginTop: 18, textAlign: 'right' }}>
            <div>Diterima oleh,</div><div style={{ height: 40 }} /><b style={{ textDecoration: 'underline' }}>{currentUser?.nama || 'PETUGAS'}</b>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="💳 Bayar Sekaligus Keluarga" subtitle={`${keluarga.id} · ${keluarga.ayah || keluarga.ibu || ''} · ${keluarga.anak.length} anak`} onClose={onClose} wide actions={<>
      <button className="btn" onClick={onClose} disabled={!!proses}>Batal</button>
      <button className="btn btn-primary" onClick={simpan} disabled={!!proses || !alokasi.length}>{proses || `Simpan Pembayaran (${formatRupiah(totalDicatat)})`}</button>
    </>}>
      <p style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 10 }}>
        Satu kali bayar untuk semua anak. Uangnya otomatis dicatat ke buku keuangan sekolah masing-masing anak.
      </p>
      {semuaBaris.length === 0 ? <p style={{ fontSize: 13 }}>Tidak ada tagihan yang belum lunas.</p> : <>
        <div style={{ display: 'flex', gap: 8, fontSize: 12, marginBottom: 6 }}>
          <button type="button" className="btn btn-sm" onClick={() => pilihSemua(true)}>Pilih semua</button>
          <button type="button" className="btn btn-sm" onClick={() => pilihSemua(false)}>Kosongkan</button>
        </div>
        <div className="table-scroll" style={{ maxHeight: 280, overflowY: 'auto', marginBottom: 12 }}>
          <table style={{ width: '100%', fontSize: 12.5 }}>
            <thead><tr><th style={{ width: 30 }}></th><th>Anak</th><th>Tagihan</th><th>Jatuh tempo</th><th style={{ textAlign: 'right' }}>Sisa</th><th style={{ textAlign: 'right' }}>Dicatat</th></tr></thead>
            <tbody>
              {semuaBaris.map(b => {
                const al = alokasi.find(x => x.k === b.k);
                return (
                  <tr key={b.k}>
                    <td style={{ textAlign: 'center' }}><input type="checkbox" checked={dipilih.has(b.k)} onChange={() => toggle(b.k)} style={{ width: 15, height: 15 }} /></td>
                    <td>{b.anak.nama} <span style={{ background: b.anak.unit.soft, color: b.anak.unit.warna, fontWeight: 800, fontSize: 10.5, padding: '1px 6px', borderRadius: 999 }}>{b.anak.unit.label}</span></td>
                    <td>{b.item.label}</td>
                    <td style={{ color: b.item.lewatTempo ? 'var(--red)' : 'inherit' }}>{b.item.jatuhTempo ? formatTanggalTampil(b.item.jatuhTempo) : '-'}</td>
                    <td style={{ textAlign: 'right' }}>{formatRupiah(b.item.sisa)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: al ? (al.bayar < b.item.sisa ? '#8a5b00' : 'var(--green-dark)') : 'var(--muted)' }}>{al ? formatRupiah(al.bayar) : '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="form-grid">
          <div className="field">
            <label>Jumlah diterima (Rp)</label>
            <input type="number" value={diterimaInput} placeholder={String(totalPilihan)} onChange={e => setDiterimaInput(e.target.value)} />
          </div>
          <div className="field"><label>Tanggal bayar</label><input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} /></div>
          <div className="field">
            <label>Metode</label>
            <select value={metode} onChange={e => { setMetode(e.target.value); setAkun(SARAN_AKUN_PER_METODE[e.target.value] || 'Kas'); }}>
              {METODE_BAYAR_OPTIONS.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Akun penerima</label>
            <select value={akun} onChange={e => setAkun(e.target.value)}>
              {akunAktivaOptions([]).map(a => <option key={a}>{a}</option>)}
            </select>
          </div>
        </div>
        <div style={{ fontSize: 12.5, marginTop: 10, display: 'grid', gap: 3 }}>
          <div>Total tagihan dipilih: <b>{formatRupiah(totalPilihan)}</b></div>
          {diterima < totalPilihan && <div style={{ color: '#8a5b00' }}>Jumlah diterima kurang {formatRupiah(totalPilihan - diterima)}; dibagi ke tagihan yang jatuh temponya paling lama dulu.</div>}
          {lebih > 0 && <div style={{ color: 'var(--red)' }}>Jumlah diterima lebih {formatRupiah(lebih)} dari total tagihan dipilih. Kelebihan tidak dicatat; pilih tagihan lain atau kembalikan ke orang tua.</div>}
        </div>
      </>}
      {galat && <p style={{ color: 'var(--red)', fontSize: 12.5, marginTop: 8 }}>{galat}</p>}
    </Modal>
  );
}
