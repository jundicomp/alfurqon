import { UNITS } from '../../config/units';
import { isModeYayasan } from '../../services/unitAktif';
// Sumber tunggal struktur menu untuk navigasi Tablet (icon-rail) dan Mobile
// (bottom-nav). Sidebar desktop TIDAK memakai file ini (sengaja dibiarkan
// seperti semula supaya tidak ada risiko regresi pada menu yang sudah
// berjalan baik) -- tapi struktur & pageId di bawah harus tetap disamakan
// persis dengan src/components/layout/Sidebar.jsx setiap kali menu berubah.

const NAV_UNIT = [
  { id: 'dashboard', type: 'link', to: '/dashboard', pageId: 'dashboard', label: 'Dashboard', icon: '🏠' },
  {
    id: 'spp', type: 'group', label: 'SPP', groupLabel: '🎓 SPP', icon: '🎓',
    items: [
      { to: '/dashboard-spp', pageId: 'dashboard-spp', label: 'Dashboard SPP' },
      { to: '/pembayaran', pageId: 'pembayaran', label: 'Pembayaran' },
    ],
  },
  {
    id: 'keuangan', type: 'group', label: 'Keuangan', groupLabel: '💰 KEUANGAN', icon: '💰',
    items: [
      { to: '/tagihan', pageId: 'tagihan', label: 'Tagihan & Biaya' },
      { to: '/bersihkan-duplikat', pageId: 'bersihkan-duplikat', label: 'Cek Data dan Sistem' },
      { to: '/pemasukan-pengeluaran', pageId: 'pemasukan-pengeluaran', label: 'Pemasukan & Pengeluaran Lain' },
      { to: '/tunggakan', pageId: 'tunggakan', label: 'Rekap Tunggakan' },
      { to: '/beasiswa', pageId: 'beasiswa', label: 'Beasiswa' },
      { to: '/tabungan', pageId: 'tabungan', label: 'Tabungan Siswa' },
      { to: '/laporan-keuangan', pageId: 'laporan-keuangan', label: 'Laporan Keuangan' },
    ],
  },
  {
    id: 'data-sekolah', type: 'group', label: 'Data', groupLabel: '📂 DATA SEKOLAH', icon: '📂',
    items: [
      { to: '/siswa', pageId: 'siswa', label: 'Data Siswa' },
      { to: '/kelas', pageId: 'kelas', label: 'Kelas & Rombel' },
      { to: '/guru', pageId: 'guru', label: 'Guru & Staff' },
    ],
  },
  // v1.41.0: Pengaturan jadi satu halaman bertab; terlihat kalau salah satu tabnya boleh dibuka.
  { id: 'pengaturan', type: 'link', to: '/pengaturan-sekolah', pageIds: ['profil', 'pengaturan-sistem'], label: 'Pengaturan', mobileLabel: 'Atur', icon: '⚙️' },
];

// Apakah user punya akses ke setidaknya 1 halaman di dalam node ini (dipakai
// untuk sembunyikan icon/tombol grup yang seluruh isinya tidak bisa diakses).
export function groupHasAccess(node, canAccess) {
  if (node.type === 'link') return node.pageIds ? node.pageIds.some((p) => canAccess(p)) : canAccess(node.pageId);
  // 'changelog' (Daftar Tanda BARU) tidak dihitung: grup yg isinya cuma itu (mis. akun
  // Pengurus Yayasan, v1.40.0) tidak perlu ditampilkan.
  if (node.items) return node.items.some((it) => it.pageId !== 'changelog' && canAccess(it.pageId));
  if (node.subgroups) return node.subgroups.some((sg) => sg.items.some((it) => canAccess(it.pageId)));
  return false;
}

// ---- Multi-unit yayasan ----
const NAV_YAYASAN = [
  { id: 'dashboard', type: 'link', to: '/dashboard-yayasan', pageId: 'dashboard-yayasan', label: 'Dashboard', icon: '🏛️' },
  {
    id: 'unit', type: 'group', label: 'Unit', groupLabel: '🏫 UNIT SEKOLAH', icon: '🏫',
    items: UNITS.map(u => ({ to: `/pilih-unit/${u.id}`, pageId: 'pilih-unit', label: `Unit ${u.label}` })),
  },
  {
    id: 'yayasan', type: 'group', label: 'Data', groupLabel: '📂 DATA YAYASAN', icon: '📂',
    items: [
      { to: '/keluarga', pageId: 'keluarga', label: 'Data Keluarga' },
      { to: '/master-siswa', pageId: 'master-siswa', label: 'Master Siswa' },
    ],
  },
  { id: 'pengaturan', type: 'link', to: '/pengaturan-yayasan', pageIds: ['profil-yayasan', 'manajemen-user', 'hakakses', 'koneksi-sheets', 'log-histori'], label: 'Pengaturan', mobileLabel: 'Atur', icon: '⚙️' },
];

export const NAV_STRUCTURE = isModeYayasan() ? NAV_YAYASAN : NAV_UNIT;
