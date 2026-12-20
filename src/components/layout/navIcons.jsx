// Ikon garis untuk menu sidebar (satu warna, ikut warna teks). Ukurannya diatur CSS:
// kecil saat sidebar lebar, lebih besar saat sidebar diciutkan (lihat .sidebar.ciut).
const P = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const NavIcon = {
  burger: <svg {...P}><path d="M4 6h16M4 12h16M4 18h16" /></svg>,
  back: <svg {...P}><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>,
  home: <svg {...P}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h5v-6h4v6h5V9.5" /></svg>,
  yayasan: <svg {...P}><path d="M3 21h18" /><path d="M4 10h16" /><path d="M12 3 3 8v2h18V8z" /><path d="M6 10v8M10 10v8M14 10v8M18 10v8" /></svg>,
  chart: <svg {...P}><path d="M3 3v18h18" /><rect x="7" y="12" width="3" height="6" rx="1" /><rect x="12" y="8" width="3" height="10" rx="1" /><rect x="17" y="5" width="3" height="13" rx="1" /></svg>,
  wallet: <svg {...P}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /><path d="M16 15h2" /></svg>,
  invoice: <svg {...P}><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6" /><path d="M9 13h6M9 17h6" /></svg>,
  check: <svg {...P}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /><path d="m8 11 2 2 4-4" /></svg>,
  arus: <svg {...P}><path d="M7 4v16" /><path d="m3 8 4-4 4 4" /><path d="M17 20V4" /><path d="m21 16-4 4-4-4" /></svg>,
  tunggakan: <svg {...P}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5" /><path d="M9 2h6" /></svg>,
  tabungan: <svg {...P}><path d="M19 10c0-3.3-3.1-6-7-6s-7 2.7-7 6c0 2 1.1 3.7 2.8 4.8L8 19h3l.5-2h1l.5 2h3l.2-4.2c1.7-1.1 2.8-2.8 2.8-4.8z" /><path d="M10 3.5 12 2l2 1.5" /><circle cx="9.5" cy="9.5" r=".6" /></svg>,
  beasiswa: <svg {...P}><path d="M22 10 12 5 2 10l10 5z" /><path d="M6 12v5c3 2 9 2 12 0v-5" /><path d="M22 10v6" /></svg>,
  laporan: <svg {...P}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /><path d="M9 8h7M9 12h5" /></svg>,
  sekolah: <svg {...P}><path d="M3 21h18" /><path d="M5 21V10l7-5 7 5v11" /><path d="M10 21v-5h4v5" /><path d="M12 5V2l3 1.5L12 5" /></svg>,
  kelas: <svg {...P}><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M7 20h10M12 16v4" /><path d="M7 9h6M7 12h4" /></svg>,
  guru: <svg {...P}><circle cx="12" cy="7" r="4" /><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" /><path d="m12 14-1.5 3 1.5 3 1.5-3z" /></svg>,
  siswa: <svg {...P}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7" /><path d="M21.5 20v-1a5 5 0 0 0-3.5-4.8" /></svg>,
  sistem: <svg {...P}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>,
  profilYayasan: <svg {...P}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2.5" /><path d="M5.5 17a3.5 3.5 0 0 1 7 0" /><path d="M15 9h3M15 13h3" /></svg>,
  user: <svg {...P}><circle cx="9" cy="7" r="4" /><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" /><path d="M19 8v6M22 11h-6" /></svg>,
  akses: <svg {...P}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>,
  log: <svg {...P}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 3" /></svg>,
  pengurus: <svg {...P}><path d="M3 3v18h18" /><path d="m7 15 4-4 3 3 5-6" /><circle cx="19" cy="8" r="1.5" /></svg>,
  koneksi: <svg {...P}><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>,
};
