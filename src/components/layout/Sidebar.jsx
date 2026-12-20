import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppContext';
import pkg from '../../../package.json';
import { LogoBawaan, namaSekolahAtauDefault } from '../brand/SchoolBrand';
import { UNITS, isUnitSekolah } from '../../config/units';
import { isModeYayasan } from '../../services/unitAktif';
import BadgeBaru from '../common/BadgeBaru';
import { infoBaru, JUMLAH_FITUR_BARU, TAMPILKAN_LABEL_BARU } from '../../config/fiturBaru';
import { NavIcon } from './navIcons';
import { isPengurus } from '../../config/pengurus';

const KUNCI_CIUT = 'sidebarCiut_v1';

const Arrow = () => (
  <svg className="nav-group-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M9 6l6 6-6 6" /></svg>
);

// __BUILD_TIME__ ditanam Vite saat "npm run build" dijalankan (lihat vite.config.js) --
// bukan variabel biasa, jadi TIDAK BOLEH dihapus meski terlihat "undefined" di editor.
function formatWaktuBuild(isoString) {
  try {
    const d = new Date(isoString);
    const formatter = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false,
    });
    return formatter.format(d) + ' WIB';
  } catch {
    return '-';
  }
}

// Saat sidebar diciutkan, judul grup disembunyikan & semua isi grup selalu tampil
// (sebagai deretan ikon, dipisah garis tipis) -- diatur lewat CSS .sidebar.ciut.
function NavGroup({ id, label, baru, children, sub, open, onToggle }) {
  return (
    <div className={`nav-group ${sub ? 'nav-subgroup' : ''} ${open ? 'open' : ''}`} data-tour={sub ? undefined : `nav-${id}`}>
      <div className="nav-group-header" onClick={() => onToggle(id)}>
        <span>{label}{baru && <BadgeBaru id={baru} />}</span>
        <Arrow />
      </div>
      <div className="nav-group-items">{children}</div>
    </div>
  );
}

// icon: elemen ikon; label: teks menu (juga jadi tooltip saat sidebar ciut);
// baru: id penanda BARU (lihat config/fiturBaru.js); bawaannya 'menu.<alamat>'.
function Item({ to, icon, label, baru: baruProp, canAccess, tour, ciut }) {
  if (canAccess === false) return null;
  const baru = baruProp || 'menu.' + to.replace(/^\//, '');
  return (
    <NavLink to={to} data-tour={tour} title={ciut ? label : undefined} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
      <span className="nav-ico">
        {icon}
        {ciut && infoBaru(baru) && <span className="badge-baru-dot" title={`BARU ${infoBaru(baru).nomor}`}>{infoBaru(baru).nomor}</span>}
      </span>
      <span className="nav-label">{label}{baru && <BadgeBaru id={baru} />}</span>
    </NavLink>
  );
}

// Menu bergaya "akordeon" (v1.39.1): hanya grup yg berisi halaman aktif yg terbuka; pindah
// halaman = grup lain otomatis tertutup. Grup tetap bisa dibuka/tutup manual lewat judulnya.
const GRUP_MENU = {
  spp: ['/dashboard-spp', '/pembayaran'],
  keuangan: ['/tagihan', '/bersihkan-duplikat', '/pemasukan-pengeluaran', '/tunggakan', '/beasiswa', '/tabungan', '/laporan-keuangan'],
  'pgt-modul': ['/profil', '/kelas', '/guru', '/siswa'],
  'pgt-system': ['/pengaturan-sistem', '/tanda-baru'],
  yayasan: ['/profil-yayasan', '/keluarga', '/master-siswa', '/manajemen-user', '/hakakses', '/log-histori', '/koneksi-sheets', '/tanda-baru'],
};
const INDUK_SUB = { 'pgt-modul': 'pengaturan', 'pgt-system': 'pengaturan' };
function grupDari(path, modeYayasan) {
  const cocok = (id) => GRUP_MENU[id].some(p => path === p || path.startsWith(p + '/'));
  // Di tampilan yayasan, daftar Unit Sekolah yg terbuka kalau halaman aktif bukan menu Yayasan.
  if (modeYayasan) return { top: cocok('yayasan') ? 'yayasan' : 'unit', sub: null };
  const id = ['spp', 'keuangan', 'pgt-modul', 'pgt-system'].find(cocok);
  return id ? { top: INDUK_SUB[id] || id, sub: INDUK_SUB[id] ? id : null } : { top: null, sub: null };
}

function UnitChip({ unit }) {
  return <span className="nav-unit-chip" style={{ background: unit.warna }}>{unit.label}</span>;
}

export default function Sidebar() {
  const { canAccess, currentUser } = useAuth();
  const { profilSekolah, unitInfo } = useAppData();
  const modeYayasan = isModeYayasan();
  const akunYayasan = !isUnitSekolah(currentUser?.unit);
  const pengurus = isPengurus(currentUser);
  const { pathname } = useLocation();
  const [buka, setBuka] = useState(() => grupDari(pathname, modeYayasan));
  const [jejak, setJejak] = useState(pathname);
  if (jejak !== pathname) { setJejak(pathname); setBuka(grupDari(pathname, modeYayasan)); }
  const toggle = (id) => setBuka(b => (id in INDUK_SUB ? { ...b, sub: b.sub === id ? null : id } : { top: b.top === id ? null : id, sub: b.sub }));
  const terbuka = (id) => (id in INDUK_SUB ? buka.sub === id : buka.top === id);

  const [ciut, setCiut] = useState(() => {
    try { return localStorage.getItem(KUNCI_CIUT) === '1'; } catch { return false; }
  });
  function gantiCiut() {
    setCiut(c => {
      const baru = !c;
      try { localStorage.setItem(KUNCI_CIUT, baru ? '1' : '0'); } catch { /* abaikan */ }
      return baru;
    });
  }


  return (
    <aside className={`sidebar ${ciut ? 'ciut' : ''}`}>
      <div className="sidebar-head" data-tour="brand">
        {profilSekolah?.logo ? (
          <img src={profilSekolah.logo} alt="Logo Sekolah" width="38" height="38" style={{ objectFit: 'contain', borderRadius: 8, flexShrink: 0 }} />
        ) : (
          <LogoBawaan nama={profilSekolah?.nama} size={38} />
        )}
        <div className="brand-text">
          <div className="brand-name">{namaSekolahAtauDefault(profilSekolah)}</div>
          <div className="brand-sub">{modeYayasan ? 'Platform SPP Yayasan' : `Unit ${unitInfo?.label || ''} · Aplikasi SPP`}</div>
        </div>
        <button
          type="button"
          className="sidebar-burger"
          onClick={gantiCiut}
          title={ciut ? 'Lebarkan menu' : 'Ciutkan menu'}
          aria-label={ciut ? 'Lebarkan menu' : 'Ciutkan menu'}
        >{NavIcon.burger}</button>
      </div>

      {modeYayasan ? (
      <nav className="sidebar-nav">
        <Item ciut={ciut} to="/dashboard-yayasan" tour="nav-dashboard" icon={NavIcon.yayasan} label="Dashboard Yayasan" canAccess={canAccess('dashboard-yayasan')} />
        <Item ciut={ciut} to="/dashboard-pengurus" tour={pengurus ? 'nav-dashboard' : undefined} icon={NavIcon.pengurus} label="Dashboard Pengurus" canAccess={canAccess('dashboard-pengurus')} />
        {pengurus && <Item ciut={ciut} to="/profil-saya" icon={NavIcon.user} label="Profil Saya" baru="-" canAccess />}
        {!pengurus && <>
        <NavGroup id="unit" label="🏫 UNIT SEKOLAH" open={terbuka('unit')} onToggle={toggle}>
          {UNITS.map(u => (
            <Item ciut={ciut} key={u.id} to={`/pilih-unit/${u.id}`} icon={<UnitChip unit={u} />} label={`Unit ${u.label}`} canAccess={canAccess('dashboard-yayasan')} />
          ))}
        </NavGroup>
        <NavGroup id="yayasan" label="⚙️ YAYASAN" open={terbuka('yayasan')} onToggle={toggle}>
          <Item ciut={ciut} to="/profil-yayasan" icon={NavIcon.profilYayasan} label="Profil Yayasan" canAccess={canAccess('profil-yayasan')} />
          <Item ciut={ciut} to="/keluarga" icon={NavIcon.siswa} label="Data Keluarga" canAccess={canAccess('keluarga')} />
          <Item ciut={ciut} to="/master-siswa" icon={NavIcon.siswa} label="Master Siswa" canAccess={canAccess('master-siswa')} />
          <Item ciut={ciut} to="/manajemen-user" icon={NavIcon.user} label="Manajemen User" canAccess={canAccess('manajemen-user')} />
          <Item ciut={ciut} to="/hakakses" icon={NavIcon.akses} label="Manajemen Hak Akses" canAccess={canAccess('hakakses')} />
          <Item ciut={ciut} to="/log-histori" icon={NavIcon.log} label="Log Histori" canAccess={canAccess('log-histori')} />
          <Item ciut={ciut} to="/koneksi-sheets" icon={NavIcon.koneksi} label="Pengaturan Koneksi" canAccess={canAccess('koneksi-sheets')} />
          <Item ciut={ciut} to="/tanda-baru" icon={NavIcon.check} label="Daftar Tanda BARU" canAccess={canAccess('changelog')} />
        </NavGroup>
        </>}
      </nav>
      ) : (
      <nav className="sidebar-nav">
        {akunYayasan && <Item ciut={ciut} to="/pilih-unit/semua" icon={NavIcon.back} label="Kembali ke Yayasan" canAccess />}
        <Item ciut={ciut} to="/dashboard" tour="nav-dashboard" icon={NavIcon.home} label="Dashboard" canAccess={canAccess('dashboard')} />

        <NavGroup id="spp" label="🎓 SPP" baru="grup.spp" open={terbuka('spp')} onToggle={toggle}>
          <Item ciut={ciut} to="/dashboard-spp" icon={NavIcon.chart} label="Dashboard SPP" canAccess={canAccess('dashboard-spp')} />
          <Item ciut={ciut} to="/pembayaran" icon={NavIcon.wallet} label="Pembayaran" baru="menu.pembayaran" canAccess={canAccess('pembayaran')} />
        </NavGroup>

        <NavGroup id="keuangan" label="💰 KEUANGAN" baru="grup.keuangan" open={terbuka('keuangan')} onToggle={toggle}>
          <Item ciut={ciut} to="/tagihan" icon={NavIcon.invoice} label="Tagihan & Biaya" canAccess={canAccess('tagihan')} />
          <Item ciut={ciut} to="/bersihkan-duplikat" icon={NavIcon.check} label="Cek Data dan Sistem" canAccess={canAccess('bersihkan-duplikat')} />
          <Item ciut={ciut} to="/pemasukan-pengeluaran" icon={NavIcon.arus} label="Pemasukan & Pengeluaran Lain" canAccess={canAccess('pemasukan-pengeluaran')} />
          <Item ciut={ciut} to="/tunggakan" icon={NavIcon.tunggakan} label="Rekap Tunggakan" baru="menu.tunggakan" canAccess={canAccess('tunggakan')} />
          <Item ciut={ciut} to="/beasiswa" icon={NavIcon.beasiswa} label="Beasiswa" canAccess={canAccess('beasiswa')} />
          <Item ciut={ciut} to="/tabungan" icon={NavIcon.tabungan} label="Tabungan Siswa" canAccess={canAccess('tabungan')} />
          <Item ciut={ciut} to="/laporan-keuangan" icon={NavIcon.laporan} label="Laporan Keuangan" canAccess={canAccess('laporan-keuangan')} />
        </NavGroup>

        <NavGroup id="pengaturan" label="⚙️ PENGATURAN" open={terbuka('pengaturan')} onToggle={toggle}>
          <NavGroup id="pgt-modul" label="🧩 MODUL" sub open={terbuka('pgt-modul')} onToggle={toggle}>
            <Item ciut={ciut} to="/profil" icon={NavIcon.sekolah} label="Profil Sekolah & Tahun Ajaran" canAccess={canAccess('profil')} />
            <Item ciut={ciut} to="/kelas" icon={NavIcon.kelas} label="Data Kelas & Rombel" canAccess={canAccess('kelas')} />
            <Item ciut={ciut} to="/guru" icon={NavIcon.guru} label="Data Guru & Staff" canAccess={canAccess('guru')} />
            <Item ciut={ciut} to="/siswa" icon={NavIcon.siswa} label="Data Siswa" canAccess={canAccess('siswa')} />
          </NavGroup>
          <NavGroup id="pgt-system" label="🖥️ SYSTEM" sub open={terbuka('pgt-system')} onToggle={toggle}>
            <Item ciut={ciut} to="/pengaturan-sistem" icon={NavIcon.sistem} label="Pengaturan Sistem" canAccess={canAccess('pengaturan-sistem')} />
            <Item ciut={ciut} to="/tanda-baru" icon={NavIcon.check} label="Daftar Tanda BARU" canAccess={canAccess('changelog')} />
          </NavGroup>
        </NavGroup>
      </nav>
      )}

      <div className="sidebar-foot">
        {!ciut && TAMPILKAN_LABEL_BARU && JUMLAH_FITUR_BARU > 0 && (
          <NavLink to="/tanda-baru" title="Lihat daftar tanda BARU dan langsung buka tempatnya" style={{ display: "block", marginBottom: 6, color: "inherit", textDecoration: "underline", textUnderlineOffset: 2 }}>Total tanda BARU: <b style={{ color: "#ff8a80" }}>{JUMLAH_FITUR_BARU}</b> · lihat daftar</NavLink>
        )}
        {!ciut && 'Jundicomp © 2026'}
        <div style={{ fontSize: 10.5, opacity: .7, marginTop: ciut ? 0 : 3 }}>
          {canAccess('changelog') ? (
            <NavLink to="/changelog" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 }} title="Lihat riwayat pembaruan aplikasi">
              v{pkg.version}
            </NavLink>
          ) : (
            <span>v{pkg.version}</span>
          )}{!ciut && <> · {formatWaktuBuild(typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : null)}</>}
        </div>
      </div>
    </aside>
  );
}
