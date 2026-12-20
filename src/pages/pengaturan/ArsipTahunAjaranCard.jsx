import { useEffect, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { aksiKeuangan, addLogEntry } from '../../services/googleSheets';
import { getUnitAktif } from '../../services/unitAktif';
import BadgeBaru from '../../components/common/BadgeBaru';

// Arsip Tahun Ajaran (v1.38.0): menyalin tagihan, pembayaran, beasiswa & anggaran satu tahun
// ajaran ke file Google Sheets tersendiri (folder Drive "Arsip Tahun Ajaran"). Data di
// aplikasi TIDAK dihapus, jadi saldo kas & laporan tetap utuh.
export default function ArsipTahunAjaranCard() {
  const { tahunAjaran, toast } = useAppData();
  const { currentUser } = useAuth();
  const unit = getUnitAktif();
  const [daftar, setDaftar] = useState(undefined); // undefined = memuat, null = belum tersedia
  const [pilih, setPilih] = useState('');
  const [proses, setProses] = useState(false);

  useEffect(() => {
    aksiKeuangan('daftarArsip').then(j => setDaftar((j.daftar || []).filter(a => a.unit === unit).reverse())).catch(() => setDaftar(null));
  }, [unit]);

  const pilihan = (tahunAjaran || []).map(t => String(t['Label'] ?? t.label ?? '')).filter(Boolean);

  async function buat() {
    if (!pilih) return;
    if (!window.confirm(`Buat arsip Tahun Ajaran ${pilih}? Datanya disalin ke file Google Sheets baru; data di aplikasi tidak berubah.`)) return;
    setProses(true);
    try {
      const j = await aksiKeuangan('arsipTahunAjaran', { unitArsip: unit, tahunAjaran: pilih });
      setDaftar(d => [j.arsip, ...(d || [])]);
      await addLogEntry({ username: currentUser?.username, namaUser: currentUser?.nama, aksi: 'Arsip Tahun Ajaran', modul: 'Tahun Ajaran', detail: `Arsip ${pilih}: ${j.arsip.url}` });
      toast(`Arsip ${pilih} selesai dibuat.`);
    } catch (err) { toast(err.message, 'error'); } finally { setProses(false); }
  }

  return (
    <div className="card" style={{ marginTop: 18 }}>
      <div className="card-head">
        <div>
          <h3>🗄️ Arsip Tahun Ajaran <BadgeBaru id="ta.arsip" /></h3>
          <p>Simpan salinan tagihan, pembayaran, beasiswa, dan anggaran satu tahun ajaran ke file Google Sheets tersendiri di Google Drive sekolah.</p>
        </div>
      </div>
      <div className="card-body" style={{ display: 'grid', gap: 12 }}>
        {daftar === undefined && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat...</p>}
        {daftar === null && (
          <p style={{ fontSize: 13, background: 'var(--gold-soft)', color: '#8a5b00', padding: '10px 12px', borderRadius: 8 }}>
            Fitur ini aktif setelah Apps Script Keuangan diperbarui ke versi terbaru (deploy ulang).
          </p>
        )}
        {Array.isArray(daftar) && <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <select value={pilih} onChange={e => setPilih(e.target.value)} style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 }}>
              <option value="">— pilih tahun ajaran —</option>
              {pilihan.map(t => <option key={t}>{t}</option>)}
            </select>
            <button className="btn btn-primary btn-sm" disabled={!pilih || proses} onClick={buat}>{proses ? 'Membuat arsip...' : '🗄️ Buat Arsip'}</button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--muted)', margin: 0 }}>Data di aplikasi tidak dihapus, sehingga saldo kas dan laporan keuangan tetap utuh. Arsip bisa dibuat ulang kapan saja.</p>
          {daftar.length > 0 && (
            <table style={{ width: '100%', fontSize: 12.5 }}>
              <thead><tr><th>Tahun Ajaran</th><th>Dibuat</th><th>Isi</th><th></th></tr></thead>
              <tbody>
                {daftar.map(a => (
                  <tr key={a.url}>
                    <td>{a.tahunAjaran}</td>
                    <td>{a.waktu}</td>
                    <td>{a.jumlah.tagihanSpp} tagihan SPP · {a.jumlah.tagihanLain} tagihan lain · {a.jumlah.pembayaran} pembayaran</td>
                    <td><a href={a.url} target="_blank" rel="noopener noreferrer">Buka file ↗</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>}
      </div>
    </div>
  );
}
