import { HashRouter, Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';

// v1.41.0: alamat lama halaman pengaturan diarahkan ke tab yg sesuai di halaman baru,
// supaya tautan lama (Daftar Tanda BARU, tur, kebiasaan pengguna) tetap jalan.
function Alihkan({ ke, tab, peta }) {
  const [sp] = useSearchParams();
  const t = (peta && peta[sp.get('tab')]) || tab;
  return <Navigate to={`${ke}?tab=${t}`} replace />;
}
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginScreen from './components/auth/LoginScreen';
import AppShell from './components/layout/AppShell';
import Dashboard from './pages/Dashboard';
import DashboardSpp from './pages/spp/DashboardSpp';
import Pembayaran from './pages/spp/Pembayaran';
import DataSiswaSheets from './pages/pengaturan/DataSiswaSheets';
import DataKelas from './pages/pengaturan/DataKelas';
import DataGuru from './pages/pengaturan/DataGuru';
import PengaturanSekolah from './pages/pengaturan/PengaturanSekolah';
import PengaturanYayasan from './pages/yayasan/PengaturanYayasan';
import ProfilSaya from './pages/pengaturan/ProfilSaya';
import ChangelogPage from './pages/pengaturan/ChangelogPage';
import TandaBaruPage from './pages/pengaturan/TandaBaruPage';
import PortalOrangTua from './pages/orangtua/PortalOrangTua';
import DataKeluarga from './pages/yayasan/DataKeluarga';
import MasterSiswa from './pages/yayasan/MasterSiswa';
import TagihanBiaya from './pages/keuangan/TagihanBiaya';
import CekDataSistem from './pages/keuangan/CekDataSistem';
import PemasukanPengeluaran from './pages/keuangan/PemasukanPengeluaran';
import BeasiswaPage from './pages/keuangan/BeasiswaPage';
import TabunganSiswa from './pages/keuangan/TabunganSiswa';
import RekapTunggakan from './pages/keuangan/RekapTunggakan';
import LaporanKeuangan from './pages/keuangan/LaporanKeuangan';
import ComingSoon from './pages/ComingSoon';
import DashboardYayasan from './pages/yayasan/DashboardYayasan';
import PilihUnit from './pages/yayasan/PilihUnit';
import { isModeYayasan } from './services/unitAktif';
import { BrandSync } from './components/brand/SchoolBrand';
import { isPengurus, ALAMAT_PENGURUS } from './config/pengurus';

const PLACEHOLDER_PAGES = [];

function Gate() {
  const { currentUser } = useAuth();
  const { pathname } = useLocation();
  // Halaman orang tua (v1.34.0) dibuka tanpa login, terpisah dari tampilan petugas.
  if (pathname.startsWith('/orang-tua')) return <PortalOrangTua />;
  if (!currentUser) return <LoginScreen />;
  // Pengurus Yayasan (v1.40.0) hanya punya Dashboard (Rekapitulasi) + profil sendiri.
  if (isPengurus(currentUser) && !ALAMAT_PENGURUS.includes(pathname)) return <Navigate to="/dashboard-yayasan" replace />;

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/dashboard-yayasan" element={<DashboardYayasan />} />
        <Route path="/dashboard-pengurus" element={<Navigate to="/dashboard-yayasan" replace />} />
        <Route path="/pengaturan-yayasan" element={<PengaturanYayasan />} />
        <Route path="/profil-yayasan" element={<Alihkan ke="/pengaturan-yayasan" tab="profil" />} />
        <Route path="/keluarga" element={<DataKeluarga />} />
        <Route path="/master-siswa" element={<MasterSiswa />} />
        <Route path="/pilih-unit/:unitId" element={<PilihUnit />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/dashboard-spp" element={<DashboardSpp />} />
        <Route path="/spp" element={<Navigate to="/pembayaran" replace />} />
        <Route path="/siswa" element={<DataSiswaSheets />} />
        <Route path="/kelas" element={<DataKelas />} />
        <Route path="/guru" element={<DataGuru />} />
        <Route path="/pengaturan-sekolah" element={<PengaturanSekolah />} />
        <Route path="/profil" element={<Alihkan ke="/pengaturan-sekolah" tab="profil" peta={{ tahun: 'tahun' }} />} />
        <Route path="/pengaturan-sistem" element={<Alihkan ke="/pengaturan-sekolah" tab="backup" />} />
        <Route path="/manajemen-user" element={<Alihkan ke="/pengaturan-yayasan" tab="akun" />} />
        <Route path="/hakakses" element={<Alihkan ke="/pengaturan-yayasan" tab="akun" />} />
        <Route path="/koneksi-sheets" element={<Alihkan ke="/pengaturan-yayasan" tab="koneksi" />} />
        <Route path="/log-histori" element={<Alihkan ke="/pengaturan-yayasan" tab="riwayat" />} />
        <Route path="/profil-saya" element={<ProfilSaya />} />
        <Route path="/changelog" element={<ChangelogPage />} />
        <Route path="/tanda-baru" element={<TandaBaruPage />} />
        <Route path="/tagihan" element={<TagihanBiaya />} />
        <Route path="/bersihkan-duplikat" element={<CekDataSistem />} />
        <Route path="/pembayaran" element={<Pembayaran />} />
        <Route path="/pemasukan-pengeluaran" element={<PemasukanPengeluaran />} />
        <Route path="/beasiswa" element={<BeasiswaPage />} />
        <Route path="/tabungan" element={<TabunganSiswa />} />
        <Route path="/tunggakan" element={<RekapTunggakan />} />
        <Route path="/laporan-keuangan" element={<LaporanKeuangan />} />
        {PLACEHOLDER_PAGES.map(p => (
          <Route key={p.path} path={p.path} element={<ComingSoon pageId={p.pageId} title={p.title} path={p.menu} />} />
        ))}
        <Route path="*" element={<Navigate to={isModeYayasan() ? '/dashboard-yayasan' : '/dashboard'} replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <BrandSync />
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </AppProvider>
    </HashRouter>
  );
}
