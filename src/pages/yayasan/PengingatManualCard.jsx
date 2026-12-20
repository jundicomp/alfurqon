import { useState } from 'react';
import { formatRupiah, todayWIB, formatTanggalTampil } from '../../db/helpers';
import BadgeBaru from '../../components/common/BadgeBaru';

// Pengingat WhatsApp keluarga, dikirim MANUAL (v1.38.1, pengganti pengiriman otomatis lewat
// Fonnte). Petugas menekan "Kirim berikutnya": WhatsApp terbuka dgn pesan gabungan kakak-adik
// lintas unit yg sudah terisi, petugas tinggal menekan kirim. Tanda "sudah dikirim" per bulan
// disimpan di browser ini (localStorage), dipegang oleh DataKeluarga supaya tombol Kirim WA di
// Daftar Keluarga ikut menandai.
export default function PengingatManualCard({ keluarga, linkKeluarga, terkirim, tandai, ulangi }) {
  const [buka, setBuka] = useState(false);
  const bulan = todayWIB().slice(0, 7);
  const sudah = (k) => String(terkirim[k.id] || '').startsWith(bulan);
  const menunggak = keluarga.filter(k => k.tunggakan > 0).map(k => ({ ...k, url: linkKeluarga(k) }));
  const bisa = menunggak.filter(k => k.url);
  const tanpaWa = menunggak.length - bisa.length;
  const jumlahSudah = bisa.filter(sudah).length;
  const berikut = bisa.find(k => !sudah(k));
  const namaBulan = new Date(bulan + '-15').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>📲 Pengingat WA Bulan Ini <BadgeBaru id="yayasan.wa-otomatis" /></h3>
          <p>Kirim pengingat ke orang tua yang menunggak satu per satu. Klik <b>Kirim berikutnya</b>: WhatsApp terbuka dengan pesan yang sudah terisi (kakak-adik di unit mana pun digabung satu pesan), tekan kirim, lalu kembali ke sini untuk keluarga berikutnya.</p>
        </div>
        <button className="btn btn-sm" onClick={() => setBuka(!buka)}>{buka ? 'Tutup daftar ▲' : 'Lihat daftar ▼'}</button>
      </div>
      <div className="card-body" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13 }}>
          <span>Keluarga menunggak: <b>{menunggak.length}</b></span>
          <span>Sudah dikirim {namaBulan}: <b style={{ color: 'var(--green)' }}>{jumlahSudah}</b></span>
          <span>Belum dikirim: <b style={{ color: 'var(--red)' }}>{bisa.length - jumlahSudah}</b></span>
          {tanpaWa > 0 && <span style={{ color: '#8a5b00' }}>Belum punya No WA: <b>{tanpaWa}</b></span>}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {berikut
            ? <a className="btn btn-primary" href={berikut.url} target="_blank" rel="noopener noreferrer" onClick={() => tandai(berikut.id)}>
                ▶️ Kirim berikutnya: {berikut.ayah || berikut.ibu || berikut.id} · {formatRupiah(berikut.tunggakan)}
              </a>
            : <span style={{ fontSize: 13, color: 'var(--green)', fontWeight: 700 }}>
                {menunggak.length ? `✅ Semua keluarga yang punya No WA sudah dikirimi pengingat ${namaBulan}.` : '✅ Tidak ada keluarga yang menunggak.'}
              </span>}
          {jumlahSudah > 0 && <button className="btn btn-sm" onClick={() => confirm('Hapus tanda "sudah dikirim" bulan ini? Daftar kirim mulai lagi dari awal.') && ulangi()}>↺ Ulangi dari awal</button>}
        </div>
        {tanpaWa > 0 && <p style={{ fontSize: 12.5, color: '#8a5b00', margin: 0 }}>Keluarga tanpa No WA dilewati. Isi kolom "No. WhatsApp Orang Tua" di Data Siswa unitnya.</p>}
        {buka && (
          <table style={{ width: '100%', fontSize: 12.5 }}>
            <thead><tr><th>Keluarga</th><th>Orang tua</th><th>No WA</th><th style={{ textAlign: 'right' }}>Tunggakan</th><th>Status bulan ini</th><th></th></tr></thead>
            <tbody>
              {menunggak.map(k => (
                <tr key={k.id}>
                  <td><b>{k.id}</b> <span style={{ color: 'var(--muted)' }}>· {k.anak.length} anak</span></td>
                  <td>{k.ayah || k.ibu || '-'}</td>
                  <td>{k.wa || <span style={{ color: 'var(--red)' }}>belum diisi</span>}</td>
                  <td style={{ textAlign: 'right', color: 'var(--red)', fontWeight: 700 }}>{formatRupiah(k.tunggakan)}</td>
                  <td>{sudah(k) ? <span className="badge badge-green">Dikirim {formatTanggalTampil(terkirim[k.id])}</span> : <span className="badge badge-gold">Belum</span>}</td>
                  <td style={{ textAlign: 'right' }}>
                    {k.url
                      ? <a className="btn btn-sm" href={k.url} target="_blank" rel="noopener noreferrer" onClick={() => tandai(k.id)}>📲 {sudah(k) ? 'Kirim lagi' : 'Kirim WA'}</a>
                      : <button className="btn btn-sm" disabled>📲 Kirim WA</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
