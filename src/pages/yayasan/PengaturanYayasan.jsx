import HalamanBertab from '../../components/layout/HalamanBertab';
import ProfilYayasan from './ProfilYayasan';
import ManajemenUser from '../pengaturan/ManajemenUser';
import ManajemenHakAkses from '../pengaturan/ManajemenHakAkses';
import KoneksiSheets from '../pengaturan/KoneksiSheets';
import LogHistori from '../pengaturan/LogHistori';
import BackupData from '../pengaturan/BackupData';
import { useAuth } from '../../context/AuthContext';
import { UNITS } from '../../config/units';

// v1.41.0: Pengaturan Yayasan = satu halaman, empat tab. Isi tiap tab adalah halaman
// lama (ProfilYayasan, ManajemenUser, ...) yg digambar tanpa kerangka sendiri
// (DalamTabContext di Page.jsx); hak akses tetap memakai pageId lama masing2.
export default function PengaturanYayasan() {
  const { canAccess } = useAuth();
  const bolehAkun = canAccess('manajemen-user') || canAccess('hakakses');

  const tabs = [
    { id: 'profil', label: '🏛️ PROFIL YAYASAN', boleh: canAccess('profil-yayasan'), isi: <ProfilYayasan /> },
    { id: 'akun', label: '👥 AKUN & HAK AKSES', boleh: bolehAkun, isi: <><ManajemenUser /><ManajemenHakAkses /></> },
    { id: 'koneksi', label: '🔌 KONEKSI & BACKUP', boleh: canAccess('koneksi-sheets'), baru: 'pengaturan.backup-yayasan', isi: (
      <>
        <KoneksiSheets />
        <BackupData units={UNITS.map(u => u.id)} sertakanBersama judul="Backup Semua Unit"
          keterangan="Unduh salinan data TK, SD, SMP dan SMA sekaligus, ditambah akun, hak akses, profil yayasan dan log, dalam satu file Excel. Tiap lembar diberi nama unitnya, mis. 'SD - Data Siswa'." />
      </>
    ) },
    { id: 'riwayat', label: '📜 RIWAYAT AKTIVITAS', boleh: canAccess('log-histori'), isi: <LogHistori /> },
  ];

  return <HalamanBertab title="Pengaturan Yayasan" path="Pengaturan" tabs={tabs} />;
}
