// Dokumen "Alur Kerja Aplikasi SPP - Unit X": alur lengkap per proses, dengan diagram jalur
// per pelaku (swimlane) + tabel langkah (siapa, menu mana, hasilnya apa).
//   node alur.mjs            -> Unit SD (contoh)
//   node alur.mjs tk smp sma -> unit lain
//   node alur.mjs sd --html  -> hanya HTML
// Nama menu/tab mengikuti aplikasi (navConfig.js + tab tiap halaman); cocokkan lagi kalau menu berubah.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { kaki, tanggalIndonesia, tulisDanCetak } from './cetak.mjs';
import { PROFIL } from './fitur.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const VERSI = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'package.json'), 'utf8')).version;
const G = '#123D22', G2 = '#1C7A3C', GOLD = '#F0B429', RED = '#C0392B';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------------------------------------------------------------- pelaku (jalur)
const PELAKU = {
  ortu: ['Orang Tua', '#E07B24', '#FDF1E6'],
  tu: ['Bendahara / TU', '#B9790E', '#FCF4E2'],
  admin: ['Admin Unit', G2, '#EAF5ED'],
  wali: ['Wali Kelas', '#1E4FA0', '#E8EEF9'],
  kepsek: ['Kepala Sekolah', '#6B4FA0', '#F0ECF8'],
  yayasan: ['Admin Yayasan', G, '#E6ECE8'],
  app: ['Aplikasi', '#5F6B73', '#EEF1F3'],
};
const chip = (k) => `<span class="chip" style="background:${PELAKU[k][1]}">${PELAKU[k][0]}</span>`;

// ---------------------------------------------------------------- mesin diagram swimlane
// lanes: kunci PELAKU; n: jumlah kolom; langkah: {k, lane, col, t:'judul\nbaris2', jenis:'kotak'|'tanya'|'ujung'}
// garis: [dari, ke, label?, {pts, warna, putus, lx, ly}]
function swimlane(lanes, n, langkah, garis, judulLane = {}) {
  const W = 700, LW = 92, X0 = LW + 8, LH = 70, BH = 48;
  const colW = (W - X0) / n, BW = colW - 18;
  let b = '';
  lanes.forEach((k, i) => {
    const [nama, warna, latar] = PELAKU[k];
    const y = i * LH;
    b += `<rect x="0" y="${y}" width="${W}" height="${LH - 6}" rx="8" fill="${latar}"/><rect x="0" y="${y}" width="${LW}" height="${LH - 6}" rx="8" fill="${warna}"/>`;
    const baris = (judulLane[k] || nama).split('\n');
    baris.forEach((t, j) => { b += `<text x="${LW / 2}" y="${y + (LH - 6) / 2 + 4 + (j - (baris.length - 1) / 2) * 13}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff">${esc(t)}</text>`; });
  });
  const pos = {};
  langkah.forEach(s => {
    const li = lanes.indexOf(s.lane);
    if (li < 0) throw new Error('lane tidak ada: ' + s.lane);
    const x = X0 + s.col * colW + 9, y = li * LH + (LH - 6 - BH) / 2;
    pos[s.k] = { x, y, w: BW, h: BH, cx: x + BW / 2, cy: y + BH / 2, s };
  });
  // garis dulu (di bawah kotak)
  const R = p => [p.x + p.w, p.cy], L = p => [p.x, p.cy], T = p => [p.cx, p.y], Bo = p => [p.cx, p.y + p.h];
  garis.forEach(([a, z, lab, o = {}]) => {
    const A = pos[a], Z = pos[z];
    if (!A || !Z) throw new Error('garis: ' + a + '->' + z);
    let pts = o.pts;
    if (!pts) {
      if (A.s.lane === Z.s.lane) pts = Z.x > A.x ? [R(A), L(Z)] : [Bo(A), [A.cx, A.y + A.h + 9], [Z.cx, A.y + A.h + 9], Bo(Z)];
      else if (Math.abs(Z.cx - A.cx) < 2) pts = Z.y > A.y ? [Bo(A), T(Z)] : [T(A), Bo(Z)];
      else if (Z.x > A.x) { const mx = A.x + A.w + 9; pts = [R(A), [mx, A.cy], [mx, Z.cy], L(Z)]; }
      else pts = Z.y > A.y ? [Bo(A), [A.cx, Z.cy], R(Z)] : [T(A), [A.cx, Z.cy], R(Z)];
    } else {
      const jangkar = (p) => ({ R, L, T, B: Bo })[p[0]](pos[p.slice(1)]);
      pts = pts.map(p => typeof p === 'string' ? jangkar(p) : (typeof p[0] === 'string' ? [jangkar(p[0])[0], jangkar(p[1])[1]] : p));
    }
    const warna = o.warna || '#6f7d74';
    const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
    b += `<path d="${d}" fill="none" stroke="${warna}" stroke-width="1.5"${o.putus ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#ah)" stroke-linejoin="round"/>`;
    if (lab) {
      const [x1, y1] = pts[0], [x2, y2] = pts[1];
      const lx = o.lx ?? (x1 + x2) / 2 + (x1 === x2 ? 5 : 0), ly = o.ly ?? (y1 === y2 ? y1 - 4 : (y1 + y2) / 2);
      b += `<text x="${lx}" y="${ly}" text-anchor="${x1 === x2 && o.lx === undefined ? 'start' : 'middle'}" font-size="8.6" font-weight="800" fill="${warna}">${esc(lab)}</text>`;
    }
  });
  Object.values(pos).forEach(({ x, y, w, h, cx, cy, s }) => {
    const warna = PELAKU[s.lane][1];
    if (s.jenis === 'tanya') b += `<polygon points="${cx},${y - 3} ${x + w + 2},${cy} ${cx},${y + h + 3} ${x - 2},${cy}" fill="#FFF7E0" stroke="${GOLD}" stroke-width="1.5"/>`;
    else if (s.jenis === 'ujung') b += `<rect x="${x}" y="${y + 4}" width="${w}" height="${h - 8}" rx="${(h - 8) / 2}" fill="${warna}"/>`;
    else b += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#fff" stroke="${warna}" stroke-width="1.3"/>`;
    if (s.no) b += `<circle cx="${x + 2}" cy="${y + 2}" r="8" fill="${warna}" stroke="#fff" stroke-width="1.5"/><text x="${x + 2}" y="${y + 5.2}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff">${s.no}</text>`;
    const baris = s.t.split('\n');
    const warnaT = s.jenis === 'ujung' ? '#fff' : G;
    baris.forEach((t, j) => {
      const fs1 = j === 0 ? (s.jenis === 'tanya' ? 8.6 : 8.9) : 7.9;
      b += `<text x="${cx}" y="${cy + 3.5 + (j - (baris.length - 1) / 2) * 11.5}" text-anchor="middle" font-size="${fs1}" font-weight="${j === 0 ? 800 : 500}" fill="${j === 0 ? warnaT : (s.jenis === 'ujung' ? '#f1f1f1' : '#4a5a50')}">${esc(t)}</text>`;
    });
  });
  const H = lanes.length * LH;
  return `<svg viewBox="0 -6 ${W} ${H + 6}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Segoe UI, Arial, sans-serif"><defs><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="context-stroke"/></marker></defs>${b}</svg>`;
}

// tabel langkah: [no, pelaku, apa, menu, hasil]
const tabelLangkah = (rows) => `<table class="t"><thead><tr><th style="width:7mm">No</th><th style="width:27mm">Siapa</th><th>Yang dilakukan</th><th style="width:44mm">Di menu</th><th style="width:46mm">Hasilnya</th></tr></thead><tbody>
${rows.map(([no, p, apa, menu, hasil]) => `<tr><td class="no">${no}</td><td>${chip(p)}</td><td>${apa}</td><td class="menu">${menu}</td><td>${hasil}</td></tr>`).join('\n')}</tbody></table>`;
const catatan = (t, j = 'Catatan') => `<div class="note"><b>${j}:</b> ${t}</div>`;

// ================================================================ isi alur (per unit)
const sebelum = (u) => { const k = Object.keys(PROFIL); return PROFIL[k[k.findIndex(x => PROFIL[x] === u) - 1]]; };
function isi(u) {
  const S = u.kode, lulus = u.akhir, lanjut = u.lanjut;
  const A = [];
  const alur = (judul, lead, diagram, tabel, tambahan = '') => A.push({ judul, lead, diagram, tabel, tambahan });

  // 1. Persiapan awal tahun ajaran
  alur('Persiapan awal tahun ajaran', `Dikerjakan sekali di awal tahun ajaran (biasanya Juni–Juli), sebelum tagihan pertama terbit. Urutannya penting: tagihan dibuat dari data siswa dan tarif.`,
    swimlane(['yayasan', 'admin', 'app'], 7, [
      { k: 'a', lane: 'yayasan', col: 0, t: 'Akun &\nhak akses', no: 1 },
      { k: 'b', lane: 'admin', col: 1, t: 'Profil &\ntahun ajaran ★', no: 2 },
      { k: 'c', lane: 'admin', col: 2, t: 'Guru, kelas\n& rombel', no: 3 },
      { k: 'd', lane: 'admin', col: 3, t: 'Data siswa\nNo WA, ID Kel.', no: 4 },
      { k: 'e', lane: 'admin', col: 4, t: 'Cek Data\ndan Sistem', no: 5 },
      { k: 'f', lane: 'admin', col: 5, t: 'Tarif SPP\n& biaya lain', no: 6 },
      { k: 'g', lane: 'admin', col: 6, t: 'Beasiswa\n& penerima', no: 7 },
      { k: 'h', lane: 'app', col: 3, t: 'Tersimpan di\nSheets ' + S },
      { k: 'i', lane: 'app', col: 6, t: 'Siap terbit\ntagihan', jenis: 'ujung' },
    ], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g'], ['d', 'h', '', { putus: true }], ['g', 'i']]),
    tabelLangkah([
      [1, 'yayasan', `Membuat akun Admin ${S}, Bendahara/TU, dan Kepala Sekolah dengan Unit = ${S}; mengatur menu yang boleh dibuka tiap jabatan.`, 'Pengaturan Yayasan › Akun & Hak Akses', `Petugas ${S} hanya melihat data Unit ${S}.`],
      [2, 'admin', 'Mengisi profil sekolah (nama, alamat, logo, kepala sekolah), menambah tahun ajaran baru lalu menandainya ★ aktif.', 'Pengaturan Sekolah › Profil Sekolah, Tahun Ajaran', 'Kop kwitansi & laporan terisi; tahun ajaran aktif jadi acuan tagihan.'],
      [3, 'admin', `Mendata guru & staf, lalu membuat kelas (${u.tingkat}) dan rombel (${u.rombel}, dst.) beserta wali kelasnya.`, 'Data Sekolah › Guru & Staff, Kelas & Rombel', 'Struktur kelas siap dipakai untuk tarif dan tagihan.'],
      [4, 'admin', 'Memasukkan siswa satu per satu atau sekaligus dari Excel. Lengkapi No WA, NIK orang tua (ID Keluarga terisi sendiri), dan tanggal lahir.', 'Data Sekolah › Data Siswa (+ Tambah Siswa / Upload Excel)', 'Siswa aktif terdaftar; orang tua bisa masuk ke halaman Cek Tagihan.'],
      [5, 'admin', 'Memeriksa NISN kosong atau kembar dan data ganda setelah unggah Excel.', 'Keuangan › Cek Data dan Sistem', 'Data bersih sebelum ditagih.'],
      [6, 'admin', 'Menentukan tarif SPP per kelas, biaya lain (seragam, buku, ujian), serta kegiatan & layanan pilihan (catering, antar-jemput, study tour).', 'Keuangan › Tagihan & Biaya › Tarif', 'Nominal tagihan tiap kelas tersedia.'],
      [7, 'admin', 'Membuat kategori beasiswa (potongan persen/rupiah, sumber dana, kuota) dan mendaftarkan penerima.', 'Keuangan › Beasiswa', 'Potongan otomatis ikut saat tagihan terbit.'],
    ]),
    catatan(`Siswa yang naik dari ${sebelum(u)?.kode || 'jenjang sebelumnya'} yayasan tidak perlu diketik ulang: Admin Yayasan mendaftarkannya lewat Master Siswa › Lanjut Jenjang (lihat alur Akhir tahun ajaran).`));

  // 2. Penerbitan tagihan
  alur('Penerbitan tagihan', `SPP diterbitkan tiap awal bulan. Biaya lain diterbitkan sekali (bisa dicicil), sedangkan kegiatan & layanan hanya ditagihkan ke siswa pesertanya.`,
    swimlane(['admin', 'app', 'ortu'], 6, [
      { k: 'a', lane: 'admin', col: 0, t: 'Awal bulan', jenis: 'ujung' },
      { k: 'b', lane: 'admin', col: 1, t: 'Terbitkan SPP\nbulan ini', no: 1 },
      { k: 'c', lane: 'app', col: 2, t: 'Tagihan siswa\n− beasiswa', no: 2 },
      { k: 'd', lane: 'admin', col: 3, t: 'Biaya lain,\nkegiatan, layanan', no: 3 },
      { k: 'e', lane: 'app', col: 4, t: 'Tagihan peserta\nterbit', no: 4 },
      { k: 'f', lane: 'ortu', col: 5, t: 'Terlihat di\nHP orang tua', no: 5 },
    ], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['c', 'f', '', { pts: ['Bc', ['Bc', 'Lf'], 'Lf'], putus: true }]]),
    tabelLangkah([
      [1, 'admin', 'Membuka jadwal penerbitan, lalu klik Terbitkan pada bulan berjalan.', 'Keuangan › Tagihan & Biaya › Penerbitan SPP', 'Status bulan berubah "Sudah Terbit".'],
      [2, 'app', 'Membuat tagihan SPP untuk semua siswa aktif sesuai tarif kelasnya, dikurangi potongan beasiswa dan diskon saudara. Tagihan yang sudah ada tidak dibuat dobel.', '(otomatis)', 'Tagihan muncul di Pembayaran, Kartu SPP, Rekap Tunggakan.'],
      [3, 'admin', 'Menerbitkan biaya lain (seragam, buku, ujian) atau memilih peserta kegiatan & layanan, lalu Terbitkan Tagihan.', 'Tagihan & Biaya › Penerbitan Lain / Kegiatan & Layanan', 'Hanya siswa yang dipilih yang ditagih.'],
      [4, 'app', 'Menyimpan tagihan peserta; layanan bulanan bisa memakai "Peserta sebelumnya" di bulan berikutnya.', '(otomatis)', 'Tagihan lain siap dibayar atau dicicil.'],
      [5, 'ortu', 'Orang tua bisa melihat semua tagihan anak (termasuk kakak/adik di unit lain) kapan saja.', 'Halaman Cek Tagihan (#/orang-tua)', 'Berkurang pertanyaan "sudah bayar bulan apa saja?".'],
    ]),
    catatan('Siswa yang pindah/berhenti diubah statusnya di Data Siswa sebelum menerbitkan, supaya tidak ikut ditagih. Penerbitan sengaja tidak otomatis agar tidak salah tagih.'));

  // 3. Pembayaran di loket
  alur('Pembayaran di loket (tunai / transfer langsung)', `Alur harian bendahara saat orang tua atau siswa membayar di sekolah.`,
    swimlane(['ortu', 'tu', 'app'], 7, [
      { k: 'a', lane: 'ortu', col: 0, t: 'Datang\nmembayar', jenis: 'ujung' },
      { k: 'b', lane: 'tu', col: 1, t: 'Cari siswa\n(nama / NISN)', no: 1 },
      { k: 'c', lane: 'tu', col: 2, t: 'Pilih bulan\n/ biaya, cicilan', no: 2 },
      { k: 'd', lane: 'tu', col: 3, t: 'Metode &\nakun Kas/Bank', no: 3 },
      { k: 'e', lane: 'app', col: 4, t: 'Sisa tagihan\n& kas berubah', no: 4 },
      { k: 'f', lane: 'tu', col: 5, t: 'Cetak / kirim\nkwitansi', no: 5 },
      { k: 'g', lane: 'ortu', col: 6, t: 'Terima\nkwitansi', jenis: 'ujung' },
    ], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g']]),
    tabelLangkah([
      [1, 'tu', 'Mencari siswa untuk melihat Kartu SPP dan Kartu Biaya Lain beserta tanggal bayarnya, lalu klik ➕ Catat Pembayaran.', 'SPP › Pembayaran › Data Siswa / Pembayaran', 'Tagihan yang belum lunas tampil.'],
      [2, 'tu', 'Mencentang bulan SPP atau biaya yang dibayar. Untuk cicilan, ubah nominalnya. Banyak bulan sekaligus: 🗓️ Bayar Sekaligus.', 'Form Catat Pembayaran', 'Potongan beasiswa sudah terhitung.'],
      [3, 'tu', 'Memilih metode (Tunai, Transfer Bank, QRIS, Bantuan Pihak Luar) dan akun penerima, Lanjut ke Konfirmasi, Simpan Pembayaran.', 'Form Catat Pembayaran', 'Pembayaran tersimpan.'],
      [4, 'app', 'Mengurangi sisa tagihan, mencatat ke buku besar akun yang dipilih, dan mencatat siapa yang memasukkan.', '(otomatis)', 'Kartu SPP, tunggakan, laporan, dan Dashboard yayasan ikut berubah.'],
      [5, 'tu', 'Mencetak kwitansi atau mengirimnya sebagai gambar ke WhatsApp orang tua.', 'Kwitansi (🖨️ Cetak / 📤)', 'Orang tua memegang bukti bayar.'],
    ]),
    catatan('Salah input? Akun Admin bisa mengedit atau menghapus pembayaran di Riwayat Pembayaran (dengan konfirmasi password); sisa tagihan dihitung ulang dan perubahan tercatat di Riwayat Aktivitas. Rekap harian ada di daftar "Pembayaran Hari Ini".'));

  // 4. Transfer + konfirmasi online
  alur('Transfer & konfirmasi dari orang tua', `Orang tua membayar lewat transfer bank lalu mengirim bukti dari HP, tanpa datang ke sekolah.`,
    swimlane(['ortu', 'app', 'tu'], 7, [
      { k: 'a', lane: 'ortu', col: 0, t: 'Masuk NIK\n+ tgl lahir', no: 1 },
      { k: 'b', lane: 'ortu', col: 1, t: 'Transfer ke\nrek. sekolah', no: 2 },
      { k: 'c', lane: 'ortu', col: 2, t: 'Konfirmasi +\nfoto bukti', no: 3 },
      { k: 'd', lane: 'app', col: 3, t: 'Masuk daftar\n"Menunggu"', no: 4 },
      { k: 'e', lane: 'tu', col: 4, t: 'Cocok dengan\nmutasi?', jenis: 'tanya', no: 5 },
      { k: 'f', lane: 'app', col: 5, t: 'Terima →\ntercatat', no: 6 },
      { k: 'g', lane: 'tu', col: 6, t: 'Tolak +\nalasan', no: 7 },
      { k: 'h', lane: 'ortu', col: 6, t: 'Lunas', jenis: 'ujung' },
    ], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f', 'Ya', { pts: ['Te', ['Te', 'Lf'], 'Lf'] }], ['e', 'g', 'Tidak', { warna: RED }], ['f', 'h']]),
    tabelLangkah([
      [1, 'ortu', 'Membuka tautan Cek Tagihan, mengisi NIK ayah/ibu/wali dan tanggal lahir salah satu anak (atau NISN anak bila NIK belum didata).', 'Halaman Cek Tagihan (#/orang-tua)', 'Tagihan semua anak dalam satu keluarga tampil.'],
      [2, 'ortu', 'Mentransfer sesuai tagihan ke rekening sekolah.', '(bank orang tua)', '-'],
      [3, 'ortu', 'Klik Konfirmasi Transfer, pilih tagihan, isi nominal, tanggal, bank pengirim, unggah foto bukti.', 'Halaman Cek Tagihan', 'Bukti tersimpan di Google Drive sekolah.'],
      [4, 'app', 'Konfirmasi masuk ke daftar sekolah dengan status Menunggu.', 'SPP › Pembayaran › Konfirmasi Transfer', 'Bendahara tahu ada transfer baru.'],
      [5, 'tu', 'Mencocokkan dengan mutasi rekening sekolah.', 'Konfirmasi Transfer', '-'],
      [6, 'app', 'Jika diterima: pembayaran tercatat otomatis seperti di loket, sisa tagihan berkurang.', 'tombol Terima', 'Status Diterima; kwitansi bisa dikirim ke orang tua.'],
      [7, 'tu', 'Jika tidak sesuai: tolak dengan alasan, lalu hubungi orang tua.', 'tombol Tolak', 'Tagihan tetap terbuka.'],
    ]),
    catatan('Halaman orang tua hanya mengirim data keluarga itu sendiri; salah memasukkan NISN/tanggal lahir 8 kali dikunci 15 menit.', 'Keamanan'));

  // 5. Tunggakan & penagihan
  alur('Tunggakan & penagihan', `Tagihan yang lewat jatuh tempo otomatis masuk Rekap Tunggakan. Penagihan dilakukan bertahap, dari pengingat WhatsApp sampai daftar wajib lunas.`,
    swimlane(['app', 'tu', 'wali', 'ortu', 'admin'], 7, [
      { k: 'a', lane: 'app', col: 0, t: 'Lewat jatuh\ntempo', jenis: 'ujung' },
      { k: 'b', lane: 'app', col: 1, t: 'Daftar\nTunggakan', no: 1 },
      { k: 'c', lane: 'tu', col: 2, t: 'Kirim\npengingat WA', no: 2 },
      { k: 'd', lane: 'wali', col: 3, t: 'Rekap per\nrombel', no: 3 },
      { k: 'e', lane: 'ortu', col: 4, t: 'Membayar?', jenis: 'tanya', no: 4 },
      { k: 'f', lane: 'ortu', col: 6, t: 'Ke alur\nbayar', jenis: 'ujung' },
      { k: 'g', lane: 'tu', col: 5, t: 'Wajib Lunas\nsebelum ujian', no: 5 },
      { k: 'h', lane: 'admin', col: 6, t: 'Keringanan /\nPutihkan', no: 6 },
    ], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f', 'Ya'], ['e', 'g', 'Belum', { warna: RED, pts: ['Te', ['Te', 'Lg'], 'Lg'] }], ['g', 'h', '', { warna: RED }]]),
    tabelLangkah([
      [1, 'app', 'Mengumpulkan semua tagihan lewat jatuh tempo per siswa beserta lama keterlambatan.', 'Keuangan › Rekap Tunggakan › Daftar Tunggakan', 'Bisa diurutkan dan diunduh ke Excel.'],
      [2, 'tu', 'Mengirim pengingat lewat tombol Kirim WA (pesan sudah terisi, kakak-adik di sekolah ini digabung).', 'Rekap Tunggakan › Pengingat WA', 'Orang tua menerima rincian + tautan Cek Tagihan.'],
      [3, 'wali', 'Menerima rekap tunggakan rombelnya untuk pendekatan ke orang tua.', 'Rekap Tunggakan › Wali Kelas (cetak)', 'Wali kelas ikut membantu menagih.'],
      [4, 'ortu', 'Membayar di loket atau transfer + konfirmasi.', 'Alur Pembayaran / Transfer', 'Tunggakan hilang dari daftar.'],
      [5, 'tu', 'Menjelang ujian atau pembagian rapor, mencetak daftar siswa wajib lunas per rombel dengan kolom paraf.', 'Rekap Tunggakan › Wajib Lunas', 'Daftar untuk panitia ujian / wali kelas.'],
      [6, 'admin', 'Siswa tidak mampu diarahkan ke beasiswa/keringanan. Tunggakan yang dibebaskan diputihkan dengan alasan.', 'Beasiswa / tombol Putihkan', 'Pemutihan tercatat terpisah, bukan pemasukan.'],
    ]),
    catatan('Kakak-adik yang bersekolah di unit berbeda sebaiknya diingatkan sekali saja dari Data Keluarga › Pengingat WA Bulan Ini (Admin Yayasan), lihat alur Keluarga lintas unit.'));

  // 6. Beasiswa
  alur('Beasiswa & keringanan', `Dari pengajuan sampai potongan berlaku dan dievaluasi. Potongan otomatis dipakai di tagihan, tunggakan, Kartu SPP, dan laporan.`,
    swimlane(['ortu', 'tu', 'kepsek', 'app'], 7, [
      { k: 'a', lane: 'ortu', col: 0, t: 'Ajukan dari\nhalaman ortu', no: 1 },
      { k: 'b', lane: 'tu', col: 0, t: 'Usulan TU\n+ penerima', no: 1 },
      { k: 'c', lane: 'app', col: 1, t: 'Status\n"Diajukan"', no: 2 },
      { k: 'd', lane: 'kepsek', col: 2, t: 'Setujui?', jenis: 'tanya', no: 3 },
      { k: 'e', lane: 'app', col: 3, t: 'Potongan\nberlaku, kuota', no: 4 },
      { k: 'f', lane: 'kepsek', col: 4, t: 'Evaluasi\nper semester', no: 5 },
      { k: 'g', lane: 'app', col: 5, t: 'Lanjut/henti\n+ pengingat', no: 6 },
      { k: 'h', lane: 'tu', col: 6, t: 'Laporan\ndonatur', no: 7 },
      { k: 'x', lane: 'tu', col: 3, t: 'Ditolak', jenis: 'ujung' },
    ], [['a', 'c'], ['b', 'c'], ['c', 'd'], ['d', 'e', 'Ya'], ['d', 'x', 'Tidak', { warna: RED, pts: ['Td', ['Td', 'Lx'], 'Lx'] }], ['e', 'f'], ['f', 'g'], ['g', 'h']]),
    tabelLangkah([
      [1, 'ortu', 'Orang tua klik Ajukan Beasiswa, memilih kategori, menulis alasan. Atau TU menambah penerima atas usulan sekolah.', 'Halaman Cek Tagihan / Keuangan › Beasiswa › Siswa Penerima', 'Pengajuan tercatat.'],
      [2, 'app', 'Menandai pengajuan sebagai Diajukan; potongan belum berlaku.', '(otomatis)', '-'],
      [3, 'kepsek', 'Memeriksa lalu menekan Setujui atau Tolak.', 'Beasiswa › Siswa Penerima', 'Keputusan tercatat beserta waktunya.'],
      [4, 'app', 'Memotong tagihan mulai tanggal mulai sampai tanggal berakhir (persen atau rupiah), selama kuota kategori belum penuh.', '(otomatis)', 'Tagihan, tunggakan, Kartu SPP menyesuaikan.'],
      [5, 'kepsek', 'Saat jadwal evaluasi tiba: Lanjutkan Beasiswa atau Tidak Lanjut.', 'Beasiswa › Siswa Penerima › Evaluasi', 'Riwayat beasiswa per tahun ajaran tersimpan.'],
      [6, 'app', 'Mengingatkan beasiswa yang hampir habis masa berlakunya.', '(otomatis)', 'Tidak ada potongan yang terlewat/kelebihan.'],
      [7, 'tu', 'Mencetak rekap nilai beasiswa per kategori & bulan, dan laporan donatur (penerima, tersalur, sisa dana).', 'Beasiswa › Laporan', 'Pertanggungjawaban ke donatur/BAZNAS.'],
    ]),
    catatan(`Bantuan dari luar (mis. PIP) yang dibayarkan atas nama siswa dicatat sebagai pembayaran dengan metode "Bantuan Pihak Luar". Diskon saudara diterapkan di Beasiswa › Diskon Saudara; persennya sama untuk seluruh yayasan dan diatur Admin Yayasan.`));

  // 7. Tabungan + tutup bulan
  alur('Tabungan, kas sekolah & tutup bulan', `Kegiatan rutin bendahara di luar SPP, dan laporan yang disusun di akhir bulan.`,
    swimlane(['tu', 'app', 'kepsek', 'yayasan'], 7, [
      { k: 'a', lane: 'tu', col: 0, t: 'Setor / tarik\ntabungan', no: 1 },
      { k: 'b', lane: 'tu', col: 1, t: 'Pemasukan &\npengeluaran', no: 2 },
      { k: 'c', lane: 'app', col: 2, t: 'Buku besar\n& cashflow', no: 3 },
      { k: 'd', lane: 'app', col: 3, t: 'Laba rugi\n& neraca', no: 4 },
      { k: 'e', lane: 'kepsek', col: 4, t: 'Anggaran vs\nrealisasi', no: 5 },
      { k: 'f', lane: 'kepsek', col: 5, t: 'Periksa &\ncetak laporan', no: 6 },
      { k: 'g', lane: 'yayasan', col: 6, t: 'Dashboard\nYayasan', no: 7 },
      { k: 's', lane: 'app', col: 0, t: 'Saldo & buku\ntabungan' },
    ], [['a', 's'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g']]),
    tabelLangkah([
      [1, 'tu', 'Mencatat setoran/penarikan tabungan siswa. Penarikan melebihi saldo ditolak; buku tabungan bisa dicetak.', 'Keuangan › Tabungan Siswa', 'Tabungan = titipan, tidak dihitung pemasukan sekolah.'],
      [2, 'tu', 'Mencatat pemasukan di luar tagihan (sumbangan, sewa kantin) dan pengeluaran (gaji, listrik, ATK).', 'Keuangan › Pemasukan & Pengeluaran Lain', 'Semua uang masuk/keluar tercatat.'],
      [3, 'app', 'Menyusun mutasi tiap akun (Kas, Bank) dan arus kas dari pembayaran, pemasukan, pengeluaran.', 'Laporan Keuangan › Buku Besar, Cashflow, Rekapitulasi', 'Saldo berjalan selalu terbaru.'],
      [4, 'app', 'Menyusun laba rugi dan neraca bulanan/tahunan.', 'Laporan Keuangan › Laba Rugi, Neraca', 'Siap cetak / unduh Excel.'],
      [5, 'kepsek', 'Membandingkan rencana anggaran tahun ajaran dengan realisasinya per kategori.', 'Laporan Keuangan › Anggaran', 'Pos yang melebihi anggaran terlihat.'],
      [6, 'kepsek', 'Memeriksa dan menandatangani laporan bulanan.', 'Laporan Keuangan', 'Laporan bulanan sekolah.'],
      [7, 'yayasan', `Melihat rekap Unit ${S} bersama unit lain tanpa menunggu laporan dikirim.`, 'Yayasan › Dashboard (Rekapitulasi)', 'Kepatuhan bayar & tunggakan antar unit terpantau.'],
    ]));

  // 8. Keluarga lintas unit
  alur('Keluarga lintas unit', `Untuk siswa ${S} yang punya kakak/adik di unit lain yayasan. Dikerjakan Admin Yayasan, hasilnya tercatat di buku tiap sekolah.`,
    swimlane(['admin', 'yayasan', 'ortu', 'app'], 7, [
      { k: 'a', lane: 'admin', col: 0, t: 'Isi ID Kel.\n& No WA', no: 1 },
      { k: 'b', lane: 'yayasan', col: 1, t: 'ID Keluarga\notomatis', no: 2 },
      { k: 'c', lane: 'yayasan', col: 2, t: 'Diskon\nsaudara', no: 3 },
      { k: 'd', lane: 'yayasan', col: 3, t: 'Pengingat WA\nbulan ini', no: 4 },
      { k: 'e', lane: 'ortu', col: 4, t: '1 pesan untuk\nsemua anak', no: 5 },
      { k: 'f', lane: 'yayasan', col: 5, t: 'Bayar\nSekaligus', no: 6 },
      { k: 'g', lane: 'app', col: 6, t: 'Tercatat di\nbuku tiap unit', no: 7 },
    ], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g']]),
    tabelLangkah([
      [1, 'admin', 'Mengisi No WA dan NIK ayah/ibu/wali di data siswa. ID Keluarga terisi sendiri bila NIK sama dengan saudaranya.', 'Data Sekolah › Data Siswa', 'Siswa terhubung ke keluarganya.'],
      [2, 'yayasan', 'Memeriksa kotak Kemungkinan bersaudara (NIK atau nama orang tua sama di unit mana pun), lalu Satukan.', 'Data Yayasan › Data Keluarga', 'Tunggakan keluarga tergabung.'],
      [3, 'admin', 'Menerapkan potongan anak ke-2, ke-3 dst. (persen seyayasan) untuk siswa unitnya.', 'Keuangan › Beasiswa › Diskon Saudara', 'Tercatat sebagai beasiswa "Diskon Saudara".'],
      [4, 'yayasan', 'Klik ▶️ Kirim berikutnya sampai semua keluarga menunggak dikirimi; status per bulan tersimpan.', 'Data Keluarga › Pengingat WA Bulan Ini', 'Satu keluarga satu pesan, tidak dobel.'],
      [5, 'ortu', 'Menerima rincian semua anak + tautan Cek Tagihan.', 'WhatsApp', '-'],
      [6, 'yayasan', 'Menerima satu pembayaran untuk semua anak; bila kurang, dibagi ke tagihan paling lama dulu.', 'Data Keluarga › Bayar Sekaligus', 'Kwitansi gabungan.'],
      [7, 'app', `Membagi pembayaran ke buku keuangan unit masing-masing anak (termasuk Unit ${S}).`, '(otomatis)', 'Laporan tiap sekolah tetap benar.'],
    ]));

  // 9. Akhir tahun ajaran
  alur('Akhir tahun ajaran', `Menutup tahun ajaran dan menyiapkan tahun berikutnya (biasanya Mei–Juli).`,
    swimlane(['tu', 'admin', 'yayasan', 'app'], 7, [
      { k: 'a', lane: 'tu', col: 0, t: 'Wajib lunas\nujian & rapor', no: 1 },
      { k: 'b', lane: 'admin', col: 1, t: 'Kenaikan\n' + u.naik.replace(' naik sekaligus', '').replace(' naik ke ', '→'), no: 2 },
      { k: 'c', lane: 'admin', col: 2, t: lulus[0].toUpperCase() + lulus.slice(1) + '\nlulus', no: 3 },
      { k: 'd', lane: 'yayasan', col: 3, t: lanjut ? 'Lanjut\nke ' + lanjut : 'Data alumni\ntersimpan', no: 4 },
      { k: 'e', lane: 'admin', col: 4, t: 'Laporan\ntahunan', no: 5 },
      { k: 'f', lane: 'app', col: 5, t: 'Arsip tahun\najaran (Drive)', no: 6 },
      { k: 'g', lane: 'admin', col: 6, t: 'TA baru ★\n→ Persiapan', no: 7 },
    ], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g']]),
    tabelLangkah([
      [1, 'tu', 'Mencetak daftar wajib lunas sebelum ujian akhir dan pembagian rapor.', 'Rekap Tunggakan › Wajib Lunas', 'Tunggakan ditekan sebelum tutup tahun.'],
      [2, 'admin', `Memproses naik kelas / tinggal kelas / pindah / berhenti untuk banyak siswa sekaligus (${u.naik}).`, 'Data Sekolah › Data Siswa › Kenaikan Kelas', 'Riwayat kelas tiap tahun tersimpan, tidak ditimpa.'],
      [3, 'admin', `Siswa ${lulus} diproses lulus.`, 'Data Siswa › Kenaikan Kelas', 'Status Lulus; riwayat bayar tetap ada.'],
      [4, 'yayasan', lanjut ? `Mendaftarkan lulusan ${lulus} yang melanjutkan ke ${lanjut} yayasan tanpa ketik ulang; beasiswa yang masih berlaku bisa ikut dibawa.` : 'Data alumni dan riwayat pembayaran tetap tersimpan.', lanjut ? 'Yayasan › Master Siswa › Lanjut Jenjang' : 'Master Siswa', lanjut ? `Siswa langsung terdaftar di Unit ${lanjut}.` : '-'],
      [5, 'admin', 'Mencetak laporan tahunan: laba rugi, neraca, arus kas, anggaran vs realisasi, laporan beasiswa.', 'Keuangan › Laporan Keuangan, Beasiswa › Laporan', 'Laporan pertanggungjawaban tahunan.'],
      [6, 'app', 'Menyalin tagihan, pembayaran, beasiswa, dan anggaran tahun itu ke file Google Sheets tersendiri; data aktif tidak dihapus.', 'Pengaturan Sekolah › Tahun Ajaran › Arsip Tahun Ajaran', 'Arsip aman di Drive sekolah.'],
      [7, 'admin', 'Menambah tahun ajaran baru, menandai ★ aktif, memperbarui tarif, lalu kembali ke alur Persiapan.', 'Pengaturan Sekolah › Tahun Ajaran', 'Siap menerbitkan SPP Juli.'],
    ]));
  return A;
}

// ---------------------------------------------------------------- kalender & rutinitas
function kalender(u) {
  const bulan = ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'];
  const baris = [
    ['Terbit SPP & kegiatan bulanan', G2, [0, 11]],
    ['Bayar, tagih, pengingat WA', '#B9790E', [0, 11]],
    ['Tutup bulan & laporan', '#5F6B73', [0, 11]],
    ['Persiapan TA & biaya awal tahun', '#E07B24', [0, 0]],
    ['Evaluasi beasiswa semester', '#6B4FA0', [5, 5], [11, 11]],
    ['Wajib lunas (ujian / rapor)', RED, [4, 5], [9, 11]],
    ['Kenaikan, kelulusan, lanjut jenjang, arsip', G, [10, 11]],
  ];
  const X0 = 190, CW = (700 - X0) / 12, RH = 30;
  let b = bulan.map((m, i) => `<text x="${X0 + i * CW + CW / 2}" y="12" text-anchor="middle" font-size="10" font-weight="800" fill="${G}">${m}</text>`).join('');
  baris.forEach(([nama, warna, ...rentang], r) => {
    const y = 22 + r * RH;
    b += `<rect x="0" y="${y}" width="700" height="${RH - 4}" rx="6" fill="${r % 2 ? '#fff' : '#F6F9F6'}"/>`;
    b += `<text x="8" y="${y + 17}" font-size="9.8" font-weight="700" fill="${G}">${esc(nama)}</text>`;
    rentang.forEach(([a, z]) => { b += `<rect x="${X0 + a * CW + 3}" y="${y + 5}" width="${(z - a + 1) * CW - 6}" height="${RH - 14}" rx="8" fill="${warna}"/>`; });
  });
  return `<svg viewBox="0 0 700 ${22 + baris.length * RH}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Segoe UI, Arial, sans-serif">${b}</svg>`;
}

const rutinitas = () => `<table class="t rut"><thead><tr><th style="width:24mm">Kapan</th><th>Bendahara / TU</th><th>Admin Unit &amp; Kepala Sekolah</th><th>Admin Yayasan</th></tr></thead><tbody>
<tr><td><b>Setiap hari</b></td><td>Catat pembayaran &amp; kwitansi; periksa Konfirmasi Transfer; cocokkan "Pembayaran Hari Ini" dengan uang di kas.</td><td>Setujui pengajuan beasiswa yang masuk.</td><td>-</td></tr>
<tr><td><b>Setiap minggu</b></td><td>Kirim pengingat WA ke yang menunggak; catat setoran tabungan &amp; pengeluaran.</td><td>Lihat Dashboard &amp; Rekap Tunggakan; bagikan rekap Wali Kelas.</td><td>Pantau Dashboard Yayasan.</td></tr>
<tr><td><b>Awal bulan</b></td><td>-</td><td>Terbitkan SPP bulan ini dan layanan bulanan (catering, antar-jemput).</td><td>Kirim Pengingat WA Bulan Ini untuk keluarga lintas unit.</td></tr>
<tr><td><b>Akhir bulan</b></td><td>Pastikan semua pemasukan/pengeluaran tercatat.</td><td>Periksa buku besar, laba rugi, neraca, anggaran; cetak laporan bulanan.</td><td>Bandingkan kepatuhan bayar antar unit.</td></tr>
<tr><td><b>Per semester</b></td><td>Cetak Wajib Lunas sebelum ujian/rapor.</td><td>Evaluasi beasiswa; laporan donatur.</td><td>Tinjau diskon saudara &amp; beasiswa yayasan.</td></tr>
<tr><td><b>Akhir tahun</b></td><td>Tagih sisa tunggakan.</td><td>Kenaikan kelas, kelulusan, laporan tahunan, arsip, tahun ajaran baru, tarif baru.</td><td>Lanjut jenjang lulusan ke unit berikutnya.</td></tr>
</tbody></table>`;

// ---------------------------------------------------------------- HTML
const CSS = `*{box-sizing:border-box}
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#1f2d24;font-size:9.4pt;line-height:1.5;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cover{height:262mm;border-radius:6mm;padding:22mm 18mm;color:#fff;display:grid;grid-template-rows:auto 1fr auto;position:relative;overflow:hidden;page-break-after:always}
.cover:before{content:"";position:absolute;right:-40mm;top:-40mm;width:120mm;height:120mm;border-radius:50%;background:rgba(255,255,255,.12)}
.cover>*{position:relative}
.eyebrow{font-weight:800;letter-spacing:.12em;font-size:10pt;color:${GOLD}}
.cover h1{font-size:36pt;line-height:1.08;margin:6mm 0 5mm}.cover h1 span{color:${GOLD}}
.cover .lead{font-size:12.5pt;color:#fff;opacity:.92;max-width:140mm}
.cover ol{list-style:none;padding:0;margin:0;columns:2;column-gap:10mm;font-size:10.5pt}.cover li{margin:0 0 2.2mm;display:flex;gap:3mm;break-inside:avoid}.cover li b{color:${GOLD};min-width:6mm}
.cover .kecil{font-size:9pt;opacity:.75;margin-top:6mm}
section{page-break-before:always}
.sh{display:flex;align-items:center;gap:4mm;margin-bottom:2mm}.num{width:10mm;height:10mm;border-radius:3mm;background:${GOLD};color:${G};display:grid;place-items:center;font-size:15pt;font-weight:800;flex-shrink:0}
h2{margin:0;font-size:19pt;color:${G};line-height:1.15}
h3{color:${G2};font-size:12pt;margin:5mm 0 2mm}
p.lead{font-size:10.2pt;color:#2c3e33;margin:0 0 3.5mm}
.dg{border:1px solid #d5e2d8;border-radius:3mm;padding:3mm;margin-bottom:3.5mm;page-break-inside:avoid}
table.t{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #d5e2d8;border-radius:3mm;overflow:hidden;font-size:8.6pt;line-height:1.4}
table.t th{background:${G};color:#fff;text-align:left;padding:2mm 2.5mm;font-size:8.4pt}
table.t td{padding:1.8mm 2.5mm;border-top:1px solid #e4ece6;vertical-align:top}
table.t tr:nth-child(even) td{background:#F8FBF8}
table.t td.no{font-weight:800;color:${G};text-align:center}
table.t td.menu{color:${G2};font-weight:600}
table.rut{font-size:9pt}
.chip{display:inline-block;color:#fff;font-weight:800;font-size:7.6pt;border-radius:2mm;padding:.6mm 2mm;white-space:nowrap}
.note{background:#FFF7E0;border-left:3px solid ${GOLD};border-radius:2mm;padding:2.5mm 3.5mm;font-size:8.8pt;margin-top:3mm;page-break-inside:avoid}.note b{color:#8a5b00}
.legend{display:flex;flex-wrap:wrap;gap:2mm;margin:2mm 0 4mm}
.simbol{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;font-size:8.8pt;margin-top:3mm}.simbol div{border:1px solid #d5e2d8;border-radius:2.5mm;padding:2.5mm 3mm}`;

function html(u) {
  const A = isi(u);
  const judul = `Alur Kerja Aplikasi SPP - Unit ${u.kode}`;
  const daftar = ['Peta alur & kalender kerja', ...A.map(a => a.judul), 'Rutinitas per pelaku'];
  const bagian = A.map((a, i) => `<section><div class="sh"><div class="num">${i + 2}</div><h2>${a.judul}</h2></div>
<p class="lead">${a.lead}</p><div class="dg">${a.diagram}</div>${a.tabel}${a.tambahan}</section>`).join('\n');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${judul}</title><style>@page{size:A4;margin:13mm 13mm 15mm;${kaki(judul)}}@page:first{@bottom-center{content:none}}${CSS}</style></head><body>
<div class="cover" style="background:linear-gradient(150deg,${G} 0%,${G} 55%,${u.warna} 140%)"><div class="eyebrow">ALUR KERJA · UNIT ${u.kode}</div>
<div style="align-self:center"><h1>Alur Kerja<br><span>Unit ${u.kode}</span></h1><div class="lead">Siapa mengerjakan apa, di menu mana, dan apa hasilnya: dari persiapan tahun ajaran, penerbitan tagihan, pembayaran, penagihan, beasiswa, sampai tutup tahun di ${u.nama} dalam Aplikasi SPP Yayasan.</div></div>
<div><div class="eyebrow" style="margin-bottom:3mm">ISI DOKUMEN</div><ol>${daftar.map((d, i) => `<li><b>${i + 1}</b>${d}</li>`).join('')}</ol><div class="kecil">Versi aplikasi ${VERSI} · ${tanggalIndonesia()} · Tingkat kelas: ${u.tingkat}.</div></div></div>
<section><div class="sh"><div class="num">1</div><h2>Peta alur &amp; kalender kerja</h2></div>
<p class="lead">Satu tahun ajaran di Unit ${u.kode} berjalan dalam tiga lapis: <b>persiapan</b> di awal tahun, <b>siklus bulanan</b> (terbit tagihan → bayar → tagih → laporan) yang berulang 12 kali, dan <b>tutup tahun</b>. Setiap alur di dokumen ini digambar per pelaku:</p>
<div class="legend">${Object.keys(PELAKU).map(chip).join('')}</div>
<div class="dg">${swimlane(['admin', 'tu', 'ortu', 'app', 'yayasan'], 7, [
    { k: 'a', lane: 'admin', col: 0, t: 'Persiapan\ntahun ajaran', no: 1 },
    { k: 'b', lane: 'admin', col: 1, t: 'Terbit\ntagihan', no: 2 },
    { k: 'c', lane: 'ortu', col: 2, t: 'Bayar loket\n/ transfer', no: 3 },
    { k: 'd', lane: 'tu', col: 3, t: 'Catat bayar\n& kwitansi', no: 4 },
    { k: 'e', lane: 'app', col: 4, t: 'Tunggakan &\npengingat WA', no: 5 },
    { k: 'f', lane: 'tu', col: 5, t: 'Tutup bulan\n& laporan', no: 6 },
    { k: 'g', lane: 'yayasan', col: 6, t: 'Rekap\nyayasan', no: 7 },
    { k: 'h', lane: 'admin', col: 6, t: 'Tutup tahun\najaran', no: 8 },
  ], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g'], ['e', 'c', 'belum bayar', { warna: RED, putus: true, pts: ['Le', ['Bc', 'Le'], 'Bc'] }], ['g', 'h', 'Juni', { putus: true }]])}</div>
<h3>Kalender kerja satu tahun ajaran</h3>
<div class="dg">${kalender(u)}</div>
<div class="simbol"><div><b>Kotak bernomor</b>: langkah yang dikerjakan pelaku di jalur itu; nomornya sama dengan baris tabel.</div><div><b>Belah ketupat</b>: titik keputusan (mis. "Cocok dengan mutasi?").</div><div><b>Kapsul</b>: awal atau akhir alur. Garis putus-putus: terjadi otomatis/berulang.</div></div>
</section>
${bagian}
<section><div class="sh"><div class="num">${A.length + 2}</div><h2>Rutinitas per pelaku</h2></div>
<p class="lead">Ringkasan pekerjaan berulang di Unit ${u.kode}, untuk ditempel di ruang TU atau dibagikan saat pelatihan.</p>
${rutinitas()}
<div class="note"><b>Hak akses:</b> menu yang terlihat tiap jabatan diatur Admin di Pengaturan Yayasan › Akun & Hak Akses, jadi pembagian tugas di atas bisa disesuaikan dengan jumlah petugas sekolah. Setiap tambah, ubah, dan hapus data tercatat di Log Histori.</div>
</section>
</body></html>`;
}

const args = process.argv.slice(2);
const hanyaHtml = args.includes('--html');
const pilih = args.filter(a => !a.startsWith('--'));
for (const kode of (pilih.length ? pilih : ['sd'])) {
  const u = PROFIL[kode];
  if (!u) { console.error('Unit tidak dikenal: ' + kode); continue; }
  const pdf = tulisDanCetak(DIR, `alur-${kode}.html`, html(u), path.join(DIR, 'hasil', `Alur Kerja Aplikasi SPP - Unit ${u.kode}.pdf`), hanyaHtml);
  console.log('OK  ' + (pdf ? 'hasil/' + path.basename(pdf) : `html/alur-${kode}.html`));
}
