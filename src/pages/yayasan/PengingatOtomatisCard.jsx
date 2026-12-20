import { useCallback, useEffect, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import { fetchStatusWa, aksiKeuangan, getSheetsConfig } from '../../services/googleSheets';
import { urlPortalOrangTua } from '../../db/orangTuaHelpers';
import { formatRupiah } from '../../db/helpers';
import BadgeBaru from '../../components/common/BadgeBaru';

// Pengingat WhatsApp terjadwal otomatis (v1.38.0). Pesan dikirim oleh Apps Script Keuangan
// lewat layanan WA gateway Fonnte, tanpa petugas membuka aplikasi. Aplikasi hanya mengatur
// jadwal & token, dan menampilkan antrean/riwayat kirim (sheet "Antrean WA").
const WARNA_STATUS = { Menunggu: 'badge-gold', Terkirim: 'badge-green', Gagal: 'badge-red', Dilewati: 'badge-blue', Dibatalkan: 'badge-blue' };

export default function PengingatOtomatisCard() {
  const { toast } = useAppData();
  const [buka, setBuka] = useState(false);
  const [status, setStatus] = useState(undefined); // undefined = memuat, null = belum tersedia
  const [form, setForm] = useState(null);
  const [token, setToken] = useState('');
  const [noUji, setNoUji] = useState('');
  const [proses, setProses] = useState('');
  const [filter, setFilter] = useState('');

  const pakai = (st) => {
    setStatus(st);
    if (st) setForm({ aktif: st.pengaturan.aktif, tanggal: st.pengaturan.tanggal, jam: st.pengaturan.jam, minimal: st.pengaturan.minimal });
  };
  const muat = useCallback(async () => {
    try { pakai(await fetchStatusWa()); } catch (err) { setStatus(null); toast(err.message, 'error'); }
  }, [toast]);
  useEffect(() => { if (buka && status === undefined) muat(); }, [buka, status, muat]);

  async function jalankan(label, action, body, pesanSukses) {
    setProses(label);
    try {
      const json = await aksiKeuangan(action, body);
      if (json.data) pakai(json.data);
      toast(typeof pesanSukses === 'function' ? pesanSukses(json) : pesanSukses);
    } catch (err) { toast(err.message, 'error'); } finally { setProses(''); }
  }

  function simpan(aktif = form.aktif) {
    const master = getSheetsConfig('master');
    jalankan('Menyimpan...', 'aturPengingatWa', {
      ...form, aktif, token: token.trim() || undefined,
      linkPortal: urlPortalOrangTua(), masterUrl: master.url, masterSecret: master.secret,
    }, aktif ? 'Pengingat otomatis aktif.' : 'Pengaturan disimpan.');
    setToken('');
  }

  const p = status?.pengaturan;
  const antrean = (status?.antrean || []).filter(r => !filter || r.Status === filter);
  const hitung = (st) => (status?.antrean || []).filter(r => r.Status === st).length;
  const inp = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

  return (
    <div className="card" style={{ marginBottom: 18 }}>
      <div className="card-head" style={{ cursor: 'pointer' }} onClick={() => setBuka(!buka)}>
        <div>
          <h3>📲 Pengingat WA Otomatis <BadgeBaru id="yayasan.wa-otomatis" /></h3>
          <p>Tiap bulan pada tanggal yang dipilih, orang tua yang menunggak otomatis dikirimi WhatsApp. Kakak-adik di unit mana pun digabung satu pesan.</p>
        </div>
        <button className="btn btn-sm" type="button">{buka ? 'Tutup ▲' : 'Atur ▼'}</button>
      </div>
      {buka && (
        <div className="card-body" style={{ display: 'grid', gap: 14 }}>
          {status === undefined && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat pengaturan...</p>}
          {status === null && (
            <p style={{ fontSize: 13, background: 'var(--gold-soft)', color: '#8a5b00', padding: '10px 12px', borderRadius: 8 }}>
              Fitur ini aktif setelah Apps Script Keuangan diperbarui ke versi terbaru (deploy ulang). Sebelum itu, pengingat tetap bisa
              dikirim manual lewat tombol 📲 Kirim WA di daftar keluarga atau tab Pengingat WA di tiap unit.
            </p>
          )}
          {p && form && <>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 13 }}>
              <span className={`badge ${p.aktif ? 'badge-green' : 'badge-blue'}`}>{p.aktif ? '● Aktif' : '○ Tidak aktif'}</span>
              <span style={{ color: 'var(--muted)' }}>Token Fonnte: {p.adaToken ? 'tersimpan' : <b style={{ color: 'var(--red)' }}>belum diisi</b>}</span>
              {p.periodeTerakhir && <span style={{ color: 'var(--muted)' }}>· Antrean terakhir disusun: {p.periodeTerakhir}</span>}
              {p.aktif && !p.pemicu && <span style={{ color: 'var(--red)' }}>· Jadwal belum terpasang, simpan ulang pengaturan.</span>}
            </div>

            <div className="form-grid">
              <div className="field">
                <label>Token Fonnte</label>
                <input type="password" value={token} onChange={e => setToken(e.target.value)} placeholder={p.adaToken ? '•••••• (kosongkan bila tidak diganti)' : 'tempel token dari fonnte.com'} autoComplete="off" />
              </div>
              <div className="field">
                <label>Tanggal kirim tiap bulan</label>
                <select value={form.tanggal} onChange={e => setForm({ ...form, tanggal: Number(e.target.value) })}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map(t => <option key={t} value={t}>Tanggal {t}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Mulai jam</label>
                <select value={form.jam} onChange={e => setForm({ ...form, jam: Number(e.target.value) })}>
                  {Array.from({ length: 14 }, (_, i) => i + 7).map(j => <option key={j} value={j}>{String(j).padStart(2, '0')}.00 WIB</option>)}
                </select>
              </div>
              <div className="field">
                <label>Hanya jika tunggakan minimal (Rp)</label>
                <input type="number" value={form.minimal} onChange={e => setForm({ ...form, minimal: e.target.value })} placeholder="0 = semua yang menunggak" />
              </div>
            </div>
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '-4px 0 0' }}>
              Pesan dikirim bertahap (paling banyak 30 per jam, jam 07.00–21.00) agar nomor WhatsApp sekolah tidak diblokir.
              Token didapat dari akun <a href="https://fonnte.com" target="_blank" rel="noopener noreferrer">fonnte.com</a> yang terhubung ke nomor WhatsApp sekolah.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-sm" disabled={!!proses} onClick={() => simpan()}>💾 Simpan</button>
              {p.aktif
                ? <button className="btn btn-sm" disabled={!!proses} onClick={() => simpan(false)}>⏸️ Matikan</button>
                : <button className="btn btn-sm" disabled={!!proses || (!p.adaToken && !token.trim())} onClick={() => simpan(true)}>▶️ Aktifkan</button>}
              <span style={{ flex: 1 }} />
              <input type="text" value={noUji} onChange={e => setNoUji(e.target.value)} placeholder="No WA untuk uji" style={{ ...inp, width: 150 }} />
              <button className="btn btn-sm" disabled={!!proses || !p.adaToken || !noUji.trim()} onClick={() => jalankan('Mengirim uji...', 'ujiWa', { nomor: noUji }, 'Pesan uji terkirim. Cek WhatsApp nomor tersebut.')}>✉️ Kirim Uji</button>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
                <b style={{ fontSize: 13.5 }}>Antrean & riwayat kirim</b>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>Menunggu {hitung('Menunggu')} · Terkirim {hitung('Terkirim')} · Gagal {hitung('Gagal')} · Tanpa No WA {hitung('Dilewati')}</span>
                <span style={{ flex: 1 }} />
                <select value={filter} onChange={e => setFilter(e.target.value)} style={inp}>
                  <option value="">Semua status</option>
                  {Object.keys(WARNA_STATUS).map(s => <option key={s}>{s}</option>)}
                </select>
                <button className="btn btn-sm" disabled={!!proses} title="Susun daftar penerima bulan ini sekarang juga, tanpa menunggu tanggal kirim"
                  onClick={() => jalankan('Menyusun antrean...', 'buatAntreanWa', {}, (j) => `${j.jumlah} pesan baru masuk antrean.`)}>📝 Susun Sekarang</button>
                <button className="btn btn-sm" disabled={!!proses || !p.adaToken || !hitung('Menunggu')}
                  onClick={() => jalankan('Mengirim...', 'kirimAntreanWa', {}, (j) => `Terkirim ${j.hasil.terkirim}, gagal ${j.hasil.gagal}.`)}>🚀 Kirim Sekarang</button>
                <button className="btn btn-sm" disabled={!!proses || !hitung('Menunggu')}
                  onClick={() => window.confirm('Batalkan semua pesan yang masih menunggu?') && jalankan('Membatalkan...', 'batalkanAntreanWa', {}, (j) => `${j.jumlah} pesan dibatalkan.`)}>✖ Batalkan</button>
                <button className="btn btn-sm" disabled={!!proses} onClick={muat} title="Muat ulang">↻</button>
              </div>
              {proses && <p style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>{proses}</p>}
              {antrean.length === 0
                ? <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada pesan di antrean.</p>
                : (
                  <div className="table-scroll" style={{ maxHeight: 320, overflowY: 'auto' }}>
                    <table style={{ width: '100%', fontSize: 12.5 }}>
                      <thead><tr><th>Bulan</th><th>Orang tua</th><th>Anak</th><th>No WA</th><th style={{ textAlign: 'right' }}>Tunggakan</th><th>Status</th><th>Keterangan</th></tr></thead>
                      <tbody>
                        {antrean.map(r => (
                          <tr key={r.No} title={r.Pesan}>
                            <td>{r.Periode}</td>
                            <td>{r['Nama Orang Tua'] || '-'}</td>
                            <td>{r.Anak}</td>
                            <td>{r['No WA'] || '-'}</td>
                            <td style={{ textAlign: 'right' }}>{formatRupiah(Number(r.Total) || 0)}</td>
                            <td><span className={`badge ${WARNA_STATUS[r.Status] || 'badge-blue'}`}>{r.Status}</span></td>
                            <td style={{ color: 'var(--muted)' }}>{[r['Waktu Kirim'], r.Catatan].filter(Boolean).join(' · ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
            </div>
          </>}
        </div>
      )}
    </div>
  );
}
