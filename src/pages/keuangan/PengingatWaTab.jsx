import { useMemo, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import useTunggakan from '../../hooks/useTunggakan';
import { formatRupiah, todayWIB, formatTanggalTampil } from '../../db/helpers';
import { pesanPengingat, linkWa, urlPortalOrangTua } from '../../db/orangTuaHelpers';
import { namaSekolahAtauDefault } from '../../components/brand/SchoolBrand';

// Pengingat tagihan lewat WhatsApp (v1.34.0). Tidak ada pengiriman otomatis: tombol
// "Kirim WA" membuka WhatsApp (HP/WA Web) dgn pesan yg sudah terisi, petugas tinggal
// menekan kirim. Kakak-adik di unit yg sama (ID Keluarga sama) digabung jadi 1 pesan.
// Catatan "sudah dikirim" disimpan di browser ini saja (localStorage).
const KUNCI = 'pengingatWa_v1';
const bacaCatatan = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || '{}'); } catch { return {}; } };

export default function PengingatWaTab() {
  const { profilSekolah, kelas } = useAppData();
  const { tunggakanSemua, siswaByNisn, dataSiap } = useTunggakan();
  const [catatan, setCatatan] = useState(bacaCatatan);
  const [filterKelas, setFilterKelas] = useState('');
  const [sembunyikanTerkirim, setSembunyikanTerkirim] = useState(false);
  const [minimal, setMinimal] = useState('');
  const namaSekolah = namaSekolahAtauDefault(profilSekolah);
  const link = urlPortalOrangTua();

  const grup = useMemo(() => {
    const map = new Map();
    tunggakanSemua.filter(t => t.statusSiswa === 'Aktif').forEach(t => {
      const s = siswaByNisn?.[t.nisn];
      const kunci = s?.idKeluarga ? 'KEL:' + s.idKeluarga : 'NISN:' + t.nisn;
      if (!map.has(kunci)) map.set(kunci, { kunci, anak: new Map(), wa: '', ortu: '', total: 0 });
      const g = map.get(kunci);
      if (!g.anak.has(t.nisn)) g.anak.set(t.nisn, { nama: t.namaSiswa, kelas: t.rombel || t.kelasTingkat, kelasTingkat: t.kelasTingkat, items: [] });
      g.anak.get(t.nisn).items.push(t);
      g.total += t.sisa;
      if (!g.wa && s?.noWaOrtu) g.wa = s.noWaOrtu;
      if (!g.ortu) g.ortu = s?.namaAyah || s?.namaIbu || '';
    });
    return [...map.values()].map(g => {
      const anak = [...g.anak.values()];
      const pesan = pesanPengingat({ namaOrtu: g.ortu, namaSekolah, anak: anak.map(a => ({ nama: a.nama, keterangan: a.kelas ? 'Kelas ' + a.kelas : '', items: a.items })), link });
      return { ...g, anak, pesan, url: linkWa(g.wa, pesan) };
    }).sort((a, b) => b.total - a.total);
  }, [tunggakanSemua, siswaByNisn, namaSekolah, link]);

  const daftarKelas = useMemo(() => [...new Set((kelas || []).map(k => String(k.tingkat || '')).filter(Boolean))], [kelas]);
  const tampil = grup.filter(g =>
    (!filterKelas || g.anak.some(a => String(a.kelasTingkat) === filterKelas))
    && (!sembunyikanTerkirim || catatan[g.kunci] !== todayWIB())
    && (!minimal || g.total >= Number(minimal)));
  const tanpaWa = grup.filter(g => !g.url).length;

  function tandai(kunci) {
    const baru = { ...catatan, [kunci]: todayWIB() };
    setCatatan(baru);
    localStorage.setItem(KUNCI, JSON.stringify(baru));
  }

  const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>📲 Pengingat Tagihan lewat WhatsApp</h3>
          <p>Klik "Kirim WA" untuk membuka WhatsApp dengan pesan yang sudah terisi, lalu tekan kirim. Kakak-adik di sekolah ini digabung satu pesan. Untuk kakak-adik yang bersekolah di unit berbeda, Admin Yayasan bisa mengirim satu pesan gabungan dari menu Data Keluarga.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
          <select value={filterKelas} onChange={e => setFilterKelas(e.target.value)} style={sel}>
            <option value="">Semua kelas</option>
            {daftarKelas.map(k => <option key={k} value={k}>Kelas {k}</option>)}
          </select>
          <input type="number" placeholder="Minimal Rp" value={minimal} onChange={e => setMinimal(e.target.value)} style={{ ...sel, width: 120 }} />
          <label style={{ display: 'flex', gap: 5, alignItems: 'center' }}><input type="checkbox" checked={sembunyikanTerkirim} onChange={e => setSembunyikanTerkirim(e.target.checked)} style={{ width: 'auto' }} /> Sembunyikan yang sudah dikirim hari ini</label>
        </div>
      </div>
      <div className="card-body">
        {!dataSiap && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat data...</p>}
        {dataSiap && tanpaWa > 0 && (
          <p style={{ fontSize: 12.5, color: '#8a5b00', background: 'var(--gold-soft)', padding: '8px 12px', borderRadius: 8, marginBottom: 12 }}>
            {tanpaWa} orang tua belum punya No. WhatsApp yang valid. Isi kolom "No. WhatsApp Orang Tua" di Data Siswa.
          </p>
        )}
        {dataSiap && tampil.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Tidak ada tunggakan yang perlu diingatkan.</p>}
        <div style={{ display: 'grid', gap: 10 }}>
          {tampil.map(g => {
            const terkirim = catatan[g.kunci];
            return (
              <div key={g.kunci} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '12px 14px', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', background: terkirim === todayWIB() ? '#f3faf5' : '#fff' }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ fontWeight: 700, color: 'var(--green-dark)' }}>
                    {g.anak.map(a => `${a.nama}${a.kelas ? ' (' + a.kelas + ')' : ''}`).join(', ')}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                    Ortu: {g.ortu || '-'} · WA: {g.wa || <span style={{ color: 'var(--red)' }}>belum diisi</span>}
                    {terkirim && <> · <span style={{ color: 'var(--green)' }}>terakhir dikirim {formatTanggalTampil(terkirim)}</span></>}
                  </div>
                  <div style={{ fontSize: 12, marginTop: 3 }}>{g.anak.flatMap(a => a.items).map(i => i.label).join(', ')}</div>
                </div>
                <b style={{ color: 'var(--red)', minWidth: 110, textAlign: 'right' }}>{formatRupiah(g.total)}</b>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-sm" title="Salin isi pesan" onClick={() => navigator.clipboard?.writeText(g.pesan)}>📋</button>
                  {g.url
                    ? <a className="btn btn-sm btn-primary" href={g.url} target="_blank" rel="noopener noreferrer" onClick={() => tandai(g.kunci)}>📲 Kirim WA</a>
                    : <button className="btn btn-sm" disabled>📲 Kirim WA</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
