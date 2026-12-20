import HalamanBertab from '../../components/layout/HalamanBertab';
import ProfilSekolahForm from './ProfilSekolahForm';
import TahunAjaranTab from './TahunAjaranTab';
import BackupData from './BackupData';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppContext';
import { isConfigured } from '../../services/googleSheets';
import { getUnitAktif } from '../../services/unitAktif';

// v1.41.0: menggantikan "Profil Sekolah & Tahun Ajaran" + "Pengaturan Sistem" di unit.
// Hak akses tetap memakai pageId lama (profil / pengaturan-sistem), jadi pengaturan
// Hak Akses yg sudah tersimpan di Sheets tetap berlaku.
export default function PengaturanSekolah() {
  const { canAccess } = useAuth();
  const { tahunAjaranAktif } = useAppData();

  const tabs = [
    { id: 'profil', label: '🏫 PROFIL SEKOLAH', boleh: canAccess('profil') && canAccess('profil', 'profil'), isi: <div className="card"><div className="card-body" style={{ padding: 20 }}><ProfilSekolahForm /></div></div> },
    { id: 'tahun', label: '📅 TAHUN AJARAN', boleh: canAccess('profil') && canAccess('profil', 'tahun'), isi: (
      <>
        {tahunAjaranAktif && (
          <div className="card"><div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 18 }}>📅</span>
            <div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Tahun Ajaran Aktif Saat Ini</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--green-dark)' }}>{tahunAjaranAktif.label}</div>
            </div>
          </div></div>
        )}
        <div className="card"><div className="card-body" style={{ padding: 20 }}><TahunAjaranTab /></div></div>
      </>
    ) },
    { id: 'backup', label: '💾 BACKUP', boleh: canAccess('pengaturan-sistem'), baru: 'pengaturan.sekolah', isi: (
      <BackupData units={[getUnitAktif()]} judul="Backup Data Sekolah"
        keterangan="Unduh salinan seluruh data sekolah ini (siswa, kelas, guru, tagihan, pembayaran, beasiswa, tabungan, dll.) dalam satu file Excel." />
    ) },
  ];

  return (
    <HalamanBertab title="Pengaturan Sekolah" path="Pengaturan" tabs={tabs}
      atas={!isConfigured() && (
        <div className="card"><div className="card-body" style={{ fontSize: 13, color: 'var(--muted)' }}>
          ℹ️ Belum tersambung ke Google Sheets. Minta <strong>Admin Yayasan</strong> mengatur koneksi dulu.
        </div></div>
      )} />
  );
}
