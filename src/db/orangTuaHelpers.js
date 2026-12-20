// Fungsi bersama utk fitur sisi orang tua (v1.34.0): nomor WhatsApp, pesan pengingat,
// tagihan per siswa dari data mentah (bisa lintas unit), dan referensi tagihan yg
// disimpan di Konfirmasi Transfer.
import { normalizeSheetTagihanSpp, normalizeSheetTagihanLain, hitungTerbayar, statusTagihan } from './tagihanHelpers';
import { normalizeSheetPembayaran } from './pembayaranFields';
import { normalizeSheetBeasiswaKategori, normalizeSheetBeasiswaSiswa, nominalEfektifTagihan } from './beasiswaFields';
import { formatRupiah, parseTanggalFleksibel } from './helpers';

// "0812-3456 7890" / "+62 812..." / "812..." -> "6281234567890"; '' kalau tidak valid.
export function normalisasiWa(no) {
  let d = String(no || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d.length >= 10 && d.length <= 15 ? d : '';
}

export function linkWa(no, pesan) {
  const n = normalisasiWa(no);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(pesan)}` : '';
}

// Alamat halaman Cek Tagihan utk orang tua (dari alamat aplikasi yg sedang dibuka).
export function urlPortalOrangTua() {
  if (typeof window === 'undefined') return '';
  return window.location.origin + window.location.pathname + '#/orang-tua';
}

// Data keuangan mentah 1 unit (hasil fetch) -> sudah dinormalisasi.
export function siapkanKeuangan(raw = {}) {
  return {
    tagihan: [
      ...(raw.tagihanSpp || []).map(normalizeSheetTagihanSpp),
      ...(raw.tagihanLain || []).map(normalizeSheetTagihanLain),
    ],
    pembayaran: (raw.pembayaran || []).map(normalizeSheetPembayaran),
    bKat: (raw.beasiswaKategori || []).map(normalizeSheetBeasiswaKategori),
    bSis: (raw.beasiswaSiswa || []).map(normalizeSheetBeasiswaSiswa),
  };
}

// Semua tagihan 1 siswa (sudah memperhitungkan potongan beasiswa & pembayaran), urut
// jatuh tempo. keu: hasil siapkanKeuangan() ATAU objek {tagihan, pembayaran, bKat, bSis}.
export function tagihanSiswa(keu, nisn, cutoffMs = Date.now()) {
  return keu.tagihan.filter(t => t.nisn === nisn).map(t => {
    const terbayar = hitungTerbayar(keu.pembayaran, t.refType, t.no, t.nisn);
    const { nominalEfektif } = nominalEfektifTagihan(t, keu.bSis, keu.bKat, cutoffMs, terbayar);
    const jt = parseTanggalFleksibel(t.jatuhTempo);
    const sisa = Math.max(0, nominalEfektif - terbayar);
    return {
      refType: t.refType, no: t.no, label: t.label, tahunAjaran: t.tahunAjaran,
      nominalAsli: t.nominal, nominal: nominalEfektif, terbayar, sisa,
      jatuhTempo: t.jatuhTempo, jatuhTempoMs: jt ? jt.getTime() : null,
      lewatTempo: sisa > 0 && !!jt && jt.getTime() < cutoffMs,
      status: statusTagihan(nominalEfektif, terbayar),
    };
  }).sort((a, b) => (a.jatuhTempoMs ?? 0) - (b.jatuhTempoMs ?? 0));
}

// "SPP:12,LAIN:4" <-> [{refType:'SPP', no:'12'}, ...]
export const refTagihan = (items) => items.map(i => `${i.refType}:${i.no}`).join(',');
export const bacaRefTagihan = (s) => String(s || '').split(',').map(x => x.trim()).filter(Boolean)
  .map(x => { const [refType, no] = x.split(':'); return { refType, no }; });

// Pesan WhatsApp pengingat tagihan. anak: [{ nama, keterangan (mis. "Kelas 3A · SD"), items }]
// items: tagihan yg masih bersisa (hasil tagihanSiswa().filter(sisa > 0)).
export function pesanPengingat({ namaOrtu, namaSekolah, anak, link }) {
  const baris = [];
  baris.push(`Yth. ${namaOrtu ? 'Bapak/Ibu ' + namaOrtu : 'Bapak/Ibu orang tua/wali murid'},`);
  baris.push('');
  baris.push(`Kami dari ${namaSekolah || 'sekolah'} menginformasikan tagihan yang belum lunas:`);
  let total = 0;
  anak.forEach(a => {
    const sub = a.items.reduce((s, i) => s + i.sisa, 0);
    total += sub;
    baris.push('');
    baris.push(`*${a.nama}*${a.keterangan ? ' (' + a.keterangan + ')' : ''}`);
    a.items.forEach(i => baris.push(`- ${i.label}: ${formatRupiah(i.sisa)}`));
    if (anak.length > 1) baris.push(`  Subtotal: ${formatRupiah(sub)}`);
  });
  baris.push('');
  baris.push(`*Total: ${formatRupiah(total)}*`);
  if (link) {
    baris.push('');
    baris.push(`Rincian tagihan dan konfirmasi transfer bisa dilihat di: ${link}`);
    baris.push('(masuk dengan NISN dan tanggal lahir anak)');
  }
  baris.push('');
  baris.push('Mohon abaikan pesan ini bila sudah melakukan pembayaran. Terima kasih.');
  return baris.join('\n');
}

// Baca file (gambar/PDF) jadi base64 utk dikirim ke Apps Script. Gambar besar diperkecil
// dulu (sisi terpanjang maks 1600px, JPEG) supaya cepat terkirim lewat HP.
export async function bacaFileUntukUnggah(file) {
  const keBase64 = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(new Error('Gagal membaca file.'));
    r.readAsDataURL(blob);
  });
  if (file.type.startsWith('image/') && file.size > 400000) {
    try {
      const bmp = await createImageBitmap(file);
      const skala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
      if (blob) return { nama: file.name.replace(/\.\w+$/, '') + '.jpg', mimeType: 'image/jpeg', dataBase64: await keBase64(blob) };
    } catch { /* pakai file asli */ }
  }
  return { nama: file.name, mimeType: file.type || 'application/octet-stream', dataBase64: await keBase64(file) };
}

// v1.39.0 -- cari keluarga utk halaman Cek Tagihan (cara cadangan di browser; aturannya SAMA
// dgn cariKeluargaOrtu_ di Code.gs). kred: { nik, lahir } atau { nisn, lahir }.
// semua: siswa ter-normalisasi + .unit. keTanggal: ubah tanggal sheet -> 'YYYY-MM-DD'.
// Hasil: { anak, target, ortu } atau null.
export const bersihNik = (v) => String(v ?? '').replace(/\D/g, '');
const PERAN_NIK = [['nikAyah', 'Ayah', 'namaAyah'], ['nikIbu', 'Ibu', 'namaIbu'], ['nikWali', 'Wali', 'namaWali']];
export function cariKeluargaOrtu(semua, kred, keTanggal) {
  const nik = bersihNik(kred.nik), nisn = String(kred.nisn || '').trim();
  const dasar = nik ? semua.filter(s => PERAN_NIK.some(p => s[p[0]] === nik)) : semua.filter(s => s.nisn === nisn);
  const target = dasar.find(s => keTanggal(s.tanggalLahir) === kred.lahir);
  if (!target) return null;
  const inti = nik ? dasar : [target];
  const idKel = new Set(inti.map(s => s.idKeluarga).filter(Boolean));
  const anak = semua.filter(s => s === target || (s.status === 'Aktif' && (inti.includes(s) || idKel.has(s.idKeluarga))));
  const ortu = { peran: '', nama: '', ayah: target.namaAyah, ibu: target.namaIbu, wali: target.namaWali, wa: target.noWaOrtu };
  if (nik) {
    const p = PERAN_NIK.find(p => target[p[0]] === nik) || PERAN_NIK.find(p => dasar.some(s => s[p[0]] === nik));
    const sumber = dasar.find(s => s[p[0]] === nik && s[p[2]]) || target;
    ortu.peran = p[1]; ortu.nama = sumber[p[2]];
  }
  return { anak, target, ortu };
}

// Samarkan angka panjang utk ditampilkan (NIK/No WA): 3201********0003.
export const samarkan = (v, depan = 4, belakang = 4) => {
  const s = String(v || '');
  return s.length <= depan + belakang ? s : s.slice(0, depan) + '•'.repeat(s.length - depan - belakang) + s.slice(-belakang);
};
