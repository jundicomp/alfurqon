// Peran "Pengurus Yayasan" (v1.40.0): ketua, bendahara, & jajaran pengurus yayasan yg
// bukan admin. Hanya MELIHAT: cuma bisa membuka Dashboard yayasan / Rekapitulasi (+ profil sendiri &
// riwayat pembaruan), tidak bisa masuk ke unit, dan setiap penulisan ke Sheets ditolak
// (lihat postToSheet di services/googleSheets.js). Hak aksesnya sengaja tetap (tidak
// diatur lewat Manajemen Hak Akses) supaya tidak bisa terbuka tanpa sengaja.
export const PERAN_PENGURUS = 'Pengurus Yayasan';
export const HALAMAN_PENGURUS = ['dashboard-yayasan', 'profil-saya', 'changelog'];
export const ALAMAT_PENGURUS = ['/dashboard-yayasan', '/profil-saya', '/changelog', '/tanda-baru'];

export const isPengurus = (user) => String(user?.role || '').trim().toLowerCase() === PERAN_PENGURUS.toLowerCase();

// Dibaca langsung dari sesi tersimpan (dipakai di luar komponen React).
export function sesiPengurus() {
  try { return isPengurus(JSON.parse(localStorage.getItem('currentUser_v1'))); } catch { return false; }
}

export const PESAN_LIHAT_SAJA = 'Akun Pengurus Yayasan hanya untuk melihat data, tidak bisa mengubah atau menyimpan.';
