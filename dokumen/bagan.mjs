// "Bagan Alur Lengkap Aplikasi SPP Yayasan": satu bagan besar (A3 mendatar) yang menghubungkan
// Yayasan, Unit TK/SD/SMP/SMA, orang tua, dan pihak terkait (Sheets, Drive, bank, WhatsApp, donatur).
// Halaman 2 = keterangan tiap nomor garis + perbedaan antar unit. Juga membuat PNG untuk dibagikan.
//   node bagan.mjs          -> PDF + PNG di hasil/
//   node bagan.mjs --html   -> hanya HTML
// Nama menu mengikuti navConfig.js; cocokkan lagi kalau menu berubah.
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cariEdge, tanggalIndonesia, tulisDanCetak } from './cetak.mjs';
import { PROFIL } from './fitur.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const VERSI = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'package.json'), 'utf8')).version;
const G = '#123D22', G2 = '#1C7A3C', GOLD = '#F0B429', ORTU = '#E07B24', ABU = '#5F6B73', TEKS = '#1f2d24', SAMAR = '#5d6b62';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const JUDUL = 'Bagan Alur Lengkap Aplikasi SPP Yayasan';

// ---------------------------------------------------------------- alat gambar
const W = 1680, H = 1188, X0 = 60, X1 = 1620, LBL = 190; // area isi pita: X0+LBL+15 .. X1
const txt = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 11}" font-weight="${o.b || 400}" fill="${o.c || TEKS}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''}${o.halo ? ' stroke="#fff" stroke-width="4" paint-order="stroke"' : ''}>${esc(t)}</text>`;
const panah = (pts, warna, o = {}) => `<polyline class="hit" points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="transparent" stroke-width="14"/><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${warna}" stroke-width="${o.w || 2}"${o.putus ? ' stroke-dasharray="6 4"' : ''} marker-end="url(#ah)"${o.dua ? ' marker-start="url(#ah)"' : ''} stroke-linejoin="round"/>`;
const nomor = (x, y, n, warna = GOLD, tk = G) => `<circle cx="${x}" cy="${y}" r="12" fill="${warna}" stroke="#fff" stroke-width="2.5"/>${txt(x, y + 4.5, n, { s: 12, b: 800, c: tk, a: 'middle' })}`;

// penanda untuk versi interaktif: kotak (node) dan garis bernomor (kon)
const NODES = {};
const kon = (k, isi, unit) => `<g class="kon" data-k="${k}"${unit ? ` data-unit="${unit}"` : ''}>${isi}</g>`;
const node = (id, info, isi) => { NODES[id] = info; return `<g class="node" data-node="${id}" data-k="${info.k.join(',')}"${info.unit ? ` data-unit="${info.unit}"` : ''}>${isi}</g>`; };

function pita(y, h, judul, sub, warna, latar) {
  let b = `<rect x="${X0}" y="${y}" width="${X1 - X0}" height="${h}" rx="14" fill="${latar}"/>`;
  b += `<rect x="${X0}" y="${y}" width="${LBL}" height="${h}" rx="14" fill="${warna}"/>`;
  const cy = y + h / 2 - (sub.length * 15) / 2;
  b += txt(X0 + 18, cy, judul, { s: 17, b: 800, c: '#fff' });
  sub.forEach((t, i) => { b += txt(X0 + 18, cy + 22 + i * 15, t, { s: 11, c: '#fff' }); });
  return b;
}

function kartu(x, y, w, h, judul, baris, warna, o = {}) {
  let b = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#fff" stroke="${warna}" stroke-opacity=".45" stroke-width="1.4"/>`;
  b += `<rect x="${x}" y="${y + 10}" width="4" height="${h - 20}" rx="2" fill="${warna}"/>`;
  b += txt(x + 16, y + (o.ty || 24), judul, { s: o.ts || 13.5, b: 800, c: warna === GOLD ? G : warna });
  const kol = o.kolom || [baris];
  kol.forEach((bs, k) => bs.forEach((t, i) => { b += txt(x + 16 + k * (w / kol.length), y + (o.by || 46) + i * (o.step || 18), '• ' + t, { s: o.s || 11.2, c: '#33443a' }); }));
  return b;
}

// ---------------------------------------------------------------- bagan halaman 1
function bagan() {
  let b = '';
  // judul
  b += txt(X0, 46, JUDUL, { s: 28, b: 800, c: G });
  b += txt(X0, 70, 'Yayasan, Unit TK · SD · SMP · SMA, orang tua, dan pihak terkait dalam satu gambar. Angka pada garis dijelaskan di halaman 2.', { s: 13, c: SAMAR });
  b += txt(X1, 46, `Versi aplikasi ${VERSI}`, { s: 12, b: 700, c: G2, a: 'end' });
  b += txt(X1, 66, tanggalIndonesia(), { s: 11, c: SAMAR, a: 'end' });

  // ---- pita YAYASAN
  const YY = 92, YH = 172;
  b += pita(YY, YH, 'YAYASAN', ['Admin Yayasan', 'melihat & mengatur', 'semua unit'], G, '#E6ECE8');
  const cx0 = X0 + LBL + 15, cw = (X1 - cx0 - 3 * 14) / 4;
  const kartuY = [
    ['Dashboard', ['Rekapitulasi 4 unit, siap cetak rapat', 'Peringatan & perlu keputusan', 'Perbandingan unit & tren 12 bulan', 'Akun Pengurus: lihat saja']],
    ['Data Keluarga', ['Kakak-adik lintas unit, ID otomatis dari NIK', 'Pengingat WA Bulan Ini, 1 pesan/keluarga', 'Bayar Sekaligus + kwitansi gabungan', 'Dibagi otomatis ke buku tiap unit']],
    ['Master Siswa', ['Semua siswa yayasan per NISN', 'Lanjut Jenjang TK › SD › SMP › SMA', 'Diskon saudara memakai urutan anak', 'Beasiswa ikut saat naik jenjang']],
    ['Pengaturan Yayasan', ['Profil Yayasan & persen diskon saudara', 'Akun & Hak Akses semua unit', 'Riwayat Aktivitas semua perubahan', 'Koneksi & Backup semua unit']],
  ];
  const infoY = [
    ['y-dash', [2], 'Yayasan › Dashboard (Rekapitulasi)'],
    ['y-kel', [6], 'Data Yayasan › Data Keluarga (Kemungkinan bersaudara, Pengingat WA, Bayar Sekaligus)'],
    ['y-master', [1, 3], 'Data Yayasan › Master Siswa (Semua Siswa, Lanjut Jenjang)'],
    ['y-atur', [1, 12], 'Pengaturan Yayasan › Profil, Akun & Hak Akses, Koneksi & Backup, Riwayat Aktivitas'],
  ];
  kartuY.forEach(([j, bs], i) => { const [id, k, menu] = infoY[i]; b += node(id, { judul: j, baris: bs, menu, k, pelaku: 'Admin Yayasan' }, kartu(cx0 + i * (cw + 14), YY + 14, cw, YH - 28, j, bs, G, { by: 50, step: 19.5 })); });

  // ---- UNIT (4 kolom)
  const UY = 322, UH = 436, UW = 360, UG = (X1 - X0 - 4 * UW) / 3;
  const KODE = ['tk', 'sd', 'smp', 'sma'], unit = KODE.map(k => PROFIL[k]);
  const K_LANGKAH = [[1, 12], [4], [5, 7, 8], [4, 9], [10], [3]];
  const MENU_LANGKAH = [
    'Pengaturan Sekolah › Profil & Tahun Ajaran; Data Sekolah › Kelas & Rombel, Guru & Staff, Data Siswa; Keuangan › Tagihan & Biaya › Tarif; Keuangan › Beasiswa',
    'Keuangan › Tagihan & Biaya › Penerbitan SPP, Penerbitan Lain, Kegiatan & Layanan',
    'SPP › Pembayaran (Data Siswa, Pembayaran, Invoice, Konfirmasi Transfer)',
    'Keuangan › Rekap Tunggakan (Daftar Tunggakan, Wajib Lunas, Wali Kelas, Pengingat WA)',
    'Keuangan › Tabungan Siswa, Pemasukan & Pengeluaran Lain, Laporan Keuangan (Buku Besar, Cashflow, Rekapitulasi, Laba Rugi, Neraca, Anggaran)',
    'Data Sekolah › Data Siswa › Kenaikan Kelas; Pengaturan Sekolah › Tahun Ajaran › Arsip; Data Yayasan › Master Siswa › Lanjut Jenjang',
  ];
  const PELAKU_LANGKAH = ['Admin Unit', 'Admin Unit', 'Bendahara / TU', 'Bendahara / TU, Wali Kelas', 'Bendahara / TU, Kepala Sekolah', 'Admin Unit, Admin Yayasan'];
  const ux = (i) => X0 + i * (UW + UG);
  const sy = (i) => UY + 92 + i * 58, SH = 46, BX = 36, BW = 306;
  const langkah = (u) => [
    ['Persiapan tahun ajaran', 'Data siswa & rombel · tarif · kategori beasiswa'],
    ['Terbitkan tagihan', 'SPP tiap bulan · biaya lain · kegiatan & layanan'],
    ['Terima pembayaran', 'Loket + kwitansi · Konfirmasi Transfer'],
    ['Tunggakan & penagihan', 'Pengingat WA · rekap Wali Kelas · Wajib Lunas'],
    ['Kas & laporan bulanan', 'Tabungan · pemasukan/pengeluaran · laporan'],
    ['Kenaikan & kelulusan', `${u.naik.replace(' sekaligus', '')} · ${u.akhir} lulus ${u.lanjut ? 'ke ' + u.lanjut : '(alumni)'}`],
  ];
  unit.forEach((u, i) => {
    const x = ux(i), w = u.warna;
    b += `<rect x="${x}" y="${UY}" width="${UW}" height="${UH}" rx="14" fill="${w}" fill-opacity=".07" stroke="${w}" stroke-opacity=".4" stroke-width="1.4"/>`;
    b += node('u-' + KODE[i], { judul: 'Unit ' + u.kode + ' · ' + u.nama, baris: [`Tingkat: ${u.tingkat} (rombel mis. ${u.rombel})`, `Kenaikan: ${u.naik}`, `Lulus: ${u.akhir}${u.lanjut ? ', lanjut ke ' + u.lanjut + ' yayasan' : ' (alumni)'}`, 'Keuangan sendiri: kas, buku besar, laporan', 'Admin unit hanya melihat data unit ini'], k: [1, 2, 3, 4, 5, 12], unit: KODE[i], warna: w, pelaku: 'Admin Unit, Bendahara / TU, Kepala Sekolah, Wali Kelas' },
      `<rect x="${x}" y="${UY}" width="${UW}" height="58" rx="14" fill="${w}"/><rect x="${x}" y="${UY + 40}" width="${UW}" height="18" fill="${w}"/>` + txt(x + 18, UY + 28, 'UNIT ' + u.kode, { s: 19, b: 800, c: '#fff' }) + txt(x + 18, UY + 47, `${u.nama} · ${u.tingkat}`, { s: 11.5, c: '#fff' }));
    b += txt(x + 18, UY + 78, 'Admin Unit · Bendahara/TU · Kepala Sekolah · Wali Kelas', { s: 10.5, b: 600, c: SAMAR });
    langkah(u).forEach(([j, s], k) => {
      const y = sy(k);
      b += node(`u-${KODE[i]}-${k + 1}`, { judul: `Unit ${u.kode} · langkah ${k + 1}: ${j}`, baris: s.split(' · '), menu: MENU_LANGKAH[k], k: K_LANGKAH[k], unit: KODE[i], warna: w, pelaku: PELAKU_LANGKAH[k] },
        `<rect x="${x + BX}" y="${y}" width="${BW}" height="${SH}" rx="9" fill="#fff" stroke="${w}" stroke-width="1.3"/>` + `<circle cx="${x + BX + 20}" cy="${y + SH / 2}" r="11" fill="${w}"/>${txt(x + BX + 20, y + SH / 2 + 4, k + 1, { s: 11, b: 800, c: '#fff', a: 'middle' })}` + txt(x + BX + 40, y + 19, j, { s: 12.5, b: 800 }) + txt(x + BX + 40, y + 35, s, { s: 10.2, c: SAMAR }));
      if (k < 5) b += panah([[x + BX + BW / 2, y + SH], [x + BX + BW / 2, y + 58 - 1]], w, { w: 1.6 });
    });
    // putaran tiap bulan: 5 -> 2
    const lx = x + 18;
    b += panah([[x + BX, sy(4) + SH / 2], [lx, sy(4) + SH / 2], [lx, sy(1) + SH / 2], [x + BX - 1, sy(1) + SH / 2]], w, { putus: true, w: 1.6 });
    b += txt(lx + 4, (sy(1) + sy(4)) / 2 + SH / 2, 'tiap bulan', { s: 9.5, b: 700, c: w, a: 'middle', rot: -90, halo: true });
    // lanjut jenjang -> unit berikutnya
    if (i < 3) {
      const gx = x + UW + UG / 2, y5 = sy(5) + SH / 2, y0 = sy(0) + SH / 2;
      b += kon(3, panah([[x + BX + BW, y5], [gx, y5], [gx, y0], [ux(i + 1) + BX - 1, y0]], G, { w: 2.2 }) + nomor(gx, (y0 + y5) / 2, 3), KODE[i] + ' ' + KODE[i + 1]);
    }
  });

  // ---- koridor Yayasan <-> Unit (1 turun, 2 naik)
  unit.forEach((u, i) => {
    const c = ux(i) + UW / 2;
    b += kon(1, panah([[c - 50, YY + YH], [c - 50, UY - 1]], G, { w: 2.2 }) + nomor(c - 50, (YY + YH + UY) / 2, 1) + txt(c - 68, (YY + YH + UY) / 2 + 4, 'akun & data', { s: 10, c: SAMAR, a: 'end' }), KODE[i]);
    b += kon(2, panah([[c + 50, UY], [c + 50, YY + YH + 1]], ABU, { w: 2.2, putus: true }) + nomor(c + 50, (YY + YH + UY) / 2, 2) + txt(c + 68, (YY + YH + UY) / 2 + 4, 'rekap', { s: 10, c: SAMAR }), KODE[i]);
  });

  // ---- pita ORANG TUA
  const OY = 815, OH = 132;
  b += pita(OY, OH, 'ORANG TUA', ['/ wali murid', 'lewat HP, tanpa akun', 'halaman Cek Tagihan'], ORTU, '#FDF1E6');
  const kw = 214, kg = 14, kx = (i) => cx0 + i * (kw + kg);
  const kartuO = [
    ['Konfirmasi Transfer', ['Pilih tagihan, isi nominal', 'Unggah foto bukti', 'Status menunggu/diterima']],
    ['Bayar', ['Tunai / QRIS di loket', 'Transfer ke rekening sekolah', 'Bisa dicicil']],
    ['Terima WhatsApp', ['Pengingat tunggakan', 'Kwitansi (gambar)', 'Tautan Cek Tagihan']],
    ['Ajukan Beasiswa', ['Pilih kategori + alasan', 'Diputuskan Kepala Sekolah', 'Status terlihat di halaman']],
    ['Cek Tagihan', ['Masuk: NIK + tgl lahir anak', 'Semua anak sekaligus', 'Riwayat bayar & sisa']],
    ['Tagihan Keluarga', ['Kakak-adik beda unit', 'Satu pesan WA gabungan', 'Satu kali Bayar Sekaligus']],
  ];
  const infoO = [['o-konf', [5, 7, 8], 'Halaman Cek Tagihan › Konfirmasi Transfer'], ['o-bayar', [5, 8], 'Loket sekolah / rekening sekolah'], ['o-wa', [4, 6, 9], 'WhatsApp di HP orang tua'], ['o-beas', [5, 10], 'Halaman Cek Tagihan › Ajukan Beasiswa'], ['o-cek', [4, 11], 'Halaman Cek Tagihan (#/orang-tua)'], ['o-kel', [6], 'Halaman Cek Tagihan; Yayasan › Data Keluarga']];
  kartuO.forEach(([j, bs], i) => { const [id, k, menu] = infoO[i]; b += node(id, { judul: 'Orang tua · ' + j, baris: bs, menu, k, warna: ORTU, pelaku: 'Orang tua / wali murid' }, kartu(kx(i), OY + 14, kw, OH - 28, j, bs, ORTU, { ts: 12.8, s: 10.6, step: 16.5, by: 45 })); });

  // ---- koridor Unit <-> Orang tua (4 turun, 5 naik)
  unit.forEach((u, i) => {
    const c = ux(i) + UW / 2, m = (UY + UH + OY) / 2;
    b += kon(4, panah([[c - 50, UY + UH], [c - 50, OY - 1]], u.warna, { w: 2.2 }) + nomor(c - 50, m, 4) + txt(c - 68, m + 4, 'tagihan, WA, kwitansi', { s: 10, c: SAMAR, a: 'end' }), KODE[i]);
    b += kon(5, panah([[c + 50, OY], [c + 50, UY + UH + 1]], ORTU, { w: 2.2 }) + nomor(c + 50, m, 5) + txt(c + 68, m + 4, 'bayar, konfirmasi', { s: 10, c: SAMAR }), KODE[i]);
  });

  // ---- pita SISTEM & PIHAK TERKAIT
  const TY = 995, TH = 132;
  b += pita(TY, TH, 'TERKAIT', ['sistem & pihak luar', 'yang terhubung', 'ke aplikasi'], ABU, '#EEF1F3');
  const kartuT = [
    ['Google Drive', ['Foto bukti transfer', 'Arsip tahun ajaran', '(file Sheets terpisah)']],
    ['Rekening Bank Sekolah', ['Menerima transfer', 'Mutasi dicocokkan TU', 'di Konfirmasi Transfer']],
    ['WhatsApp', ['Dikirim manual (wa.me)', 'dari HP petugas', 'Tanpa biaya layanan']],
    ['Donatur & Pemerintah', ['Yayasan, donatur, BAZNAS', 'PIP: Bantuan Pihak Luar', 'Laporan Donatur']],
  ];
  const infoT = [['t-drive', [7, 12], 'Google Drive milik sekolah/yayasan'], ['t-bank', [8], 'Rekening sekolah; dicocokkan di SPP › Pembayaran › Konfirmasi Transfer'], ['t-wa', [9], 'Tombol Kirim WA (wa.me) di Rekap Tunggakan › Pengingat WA dan Data Keluarga'], ['t-donatur', [10], 'Keuangan › Beasiswa › Kategori Beasiswa (sumber dana), Laporan']];
  kartuT.forEach(([j, bs], i) => { const [id, k, menu] = infoT[i]; b += node(id, { judul: j, baris: bs, menu, k, warna: ABU }, kartu(kx(i), TY + 14, kw, TH - 28, j, bs, ABU, { ts: 12.8, s: 10.6, step: 16.5, by: 45 })); });
  const sx = kx(4), sw = X1 - sx;
  const kolS = [['Apps Script: penghubung aplikasi', 'Layanan aman halaman orang tua', 'Dikunci 15 menit bila 8x salah'], ['Sheets: Data Induk & Keuangan', 'Tab per unit, mis. "SD - Data Siswa"', 'Excel: impor siswa & unduh laporan']];
  b += node('t-sheets', { judul: 'Google Sheets + Apps Script', baris: [...kolS[0], ...kolS[1]], menu: 'Pengaturan Yayasan › Koneksi & Backup', k: [11, 12], warna: G2 }, kartu(sx, TY + 14, sw, TH - 28, 'Google Sheets + Apps Script (penyimpan data sekolah)', [], G2, {
    ts: 12.8, s: 10.6, step: 16.5, by: 45,
    kolom: kolS,
  }));
  b += kon(10, nomor(kx(3) + kw - 16, TY + 14, 10));

  // ---- koridor Orang tua <-> Terkait
  const cm = (OY + OH + TY) / 2, ck = (i) => kx(i) + kw / 2;
  b += kon(7, panah([[ck(0), OY + OH - 14], [ck(0), TY + 13]], ABU, { w: 2 }) + nomor(ck(0) + 26, cm, 7));
  b += kon(8, panah([[ck(1), OY + OH - 14], [ck(1), TY + 13]], ABU, { w: 2 }) + nomor(ck(1) + 26, cm, 8));
  b += kon(9, panah([[ck(2), TY + 14], [ck(2), OY + OH - 13]], ABU, { w: 2 }) + nomor(ck(2) + 26, cm, 9));
  b += kon(11, panah([[ck(4), OY + OH - 13], [ck(4), TY + 13]], G2, { w: 2, dua: true }) + nomor(ck(4) + 26, cm, 11));

  // ---- rel kiri: Yayasan <-> Orang tua (6)
  const rl = 34, ry1 = YY + YH / 2, ry2 = OY + OH / 2;
  b += kon(6, panah([[X0, ry1], [rl, ry1], [rl, ry2], [X0 - 1, ry2]], ORTU, { w: 2.2, dua: true }) + nomor(rl, (ry1 + ry2) / 2 + 60, 6) + txt(rl + 4, (ry1 + ry2) / 2 - 60, 'WA keluarga · Bayar Sekaligus', { s: 10.5, b: 700, c: ORTU, a: 'middle', rot: -90, halo: true }));

  // ---- rel kanan: semua menu <-> Sheets (12)
  const rr = 1648, sy1 = TY + TH / 2, uyM = UY + UH / 2;
  b += kon(12, panah([[X1, sy1], [rr, sy1], [rr, ry1], [X1 + 1, ry1]], G2, { w: 2.2, dua: true }) + panah([[rr, uyM], [X1 + 1, uyM]], G2, { w: 2.2 }) + nomor(rr, (uyM + sy1) / 2 + 40, 12, G2, '#fff') + txt(rr + 4, (ry1 + uyM) / 2, 'simpan & baca data', { s: 10.5, b: 700, c: G2, a: 'middle', rot: -90, halo: true }));

  // ---- keterangan bawah
  const ky = 1160;
  b += `<line x1="${X0}" y1="${ky - 5}" x2="${X0 + 34}" y2="${ky - 5}" stroke="${G}" stroke-width="2.2" marker-end="url(#ah)"/>` + txt(X0 + 44, ky, 'data / perintah dikirim', { s: 11, c: SAMAR });
  b += `<line x1="${X0 + 210}" y1="${ky - 5}" x2="${X0 + 244}" y2="${ky - 5}" stroke="${ABU}" stroke-width="2.2" stroke-dasharray="6 4" marker-end="url(#ah)"/>` + txt(X0 + 254, ky, 'berjalan otomatis / berulang', { s: 11, c: SAMAR });
  b += nomor(X0 + 465, ky - 5, 1) + txt(X0 + 484, ky, 'nomor koneksi, lihat keterangan di halaman 2', { s: 11, c: SAMAR });
  b += txt(X1, ky, 'Langkah 1–6 di tiap unit sama; yang berbeda hanya tingkat kelas & jenjang lanjutannya.', { s: 11, c: SAMAR, a: 'end' });

  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Segoe UI, Arial, sans-serif"><defs><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="context-stroke"/></marker></defs><rect width="${W}" height="${H}" fill="#fff"/>${b}</svg>`;
}

// ---------------------------------------------------------------- halaman 2: keterangan
const KONEKSI = [
  ['Yayasan → Unit', 'Akun petugas tiap unit dan menu yang boleh dibuka; persen Diskon Saudara seyayasan; siswa yang naik dari jenjang sebelumnya.', 'Pengaturan Yayasan › Akun & Hak Akses; Beasiswa › Diskon Saudara; Master Siswa › Lanjut Jenjang', 'Admin Yayasan'],
  ['Unit → Yayasan', 'Rekap siswa, tagihan, terbayar, dan tunggakan tiap unit, tanpa perlu mengirim laporan manual.', 'Dashboard (Rekapitulasi)', 'otomatis'],
  ['Unit → unit berikutnya', 'Lulusan TK B ke SD, kelas 6 ke SMP, kelas 9 ke SMA tanpa ketik ulang; beasiswa yang masih berlaku bisa ikut.', 'Data Siswa › Kenaikan Kelas (unit), lalu Master Siswa › Lanjut Jenjang', 'Admin Unit, Admin Yayasan'],
  ['Unit → Orang tua', 'Tagihan muncul di halaman Cek Tagihan; pengingat tunggakan; kwitansi pembayaran.', 'Tagihan & Biaya; Rekap Tunggakan › Pengingat WA; kwitansi di Pembayaran', 'Admin Unit, Bendahara / TU'],
  ['Orang tua → Unit', 'Bayar di loket, konfirmasi transfer dengan bukti, dan pengajuan beasiswa.', 'SPP › Pembayaran (+ Konfirmasi Transfer); Beasiswa › Siswa Penerima', 'Bendahara / TU, Kepala Sekolah'],
  ['Yayasan ↔ Orang tua', 'Satu pesan WA untuk keluarga yang anaknya di beberapa unit; satu pembayaran untuk semua anak dengan kwitansi gabungan.', 'Data Keluarga › Pengingat WA Bulan Ini, Bayar Sekaligus', 'Admin Yayasan'],
  ['Orang tua → Google Drive', 'Foto bukti transfer tersimpan di Drive sekolah dan bisa dibuka bendahara.', 'Halaman Cek Tagihan › Konfirmasi Transfer', 'Orang tua'],
  ['Orang tua → Bank → Unit', 'Uang transfer masuk ke rekening sekolah; bendahara mencocokkan dengan mutasi lalu Terima atau Tolak.', 'SPP › Pembayaran › Konfirmasi Transfer', 'Bendahara / TU'],
  ['WhatsApp → Orang tua', 'Pesan dikirim manual lewat wa.me dari HP petugas: pesan sudah terisi, tinggal tekan kirim. Tanpa biaya layanan.', 'Rekap Tunggakan › Pengingat WA; Data Keluarga', 'Bendahara / TU, Admin Yayasan'],
  ['Donatur & pemerintah → Unit', 'Dana beasiswa dari yayasan, donatur, atau BAZNAS dicatat per kategori; bantuan seperti PIP dicatat sebagai pembayaran metode "Bantuan Pihak Luar"; laporan donatur untuk pemberi dana.', 'Beasiswa › Kategori Beasiswa (sumber dana, kuota), Laporan', 'Bendahara / TU, Kepala Sekolah'],
  ['Halaman orang tua ↔ Apps Script', 'Setiap kali masuk dicek NIK ayah/ibu/wali (atau NISN anak) + tanggal lahir anak; yang dikirim hanya data keluarga itu, NIK tidak pernah dikirim balik.', '(otomatis)', '-'],
  ['Semua menu ↔ Google Sheets', 'Setiap simpan dan tampil data lewat Apps Script ke Google Sheets milik yayasan (tab per unit). Arsip tahun ajaran disalin ke file terpisah di Drive.', 'Pengaturan Koneksi; Profil Sekolah & Tahun Ajaran › Arsip', 'Admin Yayasan'],
];

function halaman2() {
  const baris = KONEKSI.map(([dk, apa, menu, siapa], i) => `<tr><td class="no"><span>${i + 1}</span></td><td><b>${esc(dk)}</b></td><td>${esc(apa)}</td><td class="menu">${esc(menu)}</td><td>${esc(siapa)}</td></tr>`).join('');
  const u = ['tk', 'sd', 'smp', 'sma'].map(k => PROFIL[k]);
  const r = (lbl, f) => `<tr><td><b>${lbl}</b></td>${u.map(x => `<td>${esc(f(x))}</td>`).join('')}</tr>`;
  const beda = `<table class="beda"><thead><tr><th></th>${u.map(x => `<th style="background:${x.warna}">Unit ${x.kode}</th>`).join('')}</tr></thead><tbody>
    ${r('Tingkat kelas', x => x.tingkat)}${r('Contoh rombel', x => x.rombel)}${r('Kenaikan kelas', x => x.naik)}${r('Yang lulus', x => x.akhir)}${r('Lanjut ke', x => x.lanjut ? x.lanjut + ' yayasan' : 'alumni (tidak ada jenjang berikutnya)')}</tbody></table>`;
  return `<section><h1>Keterangan nomor pada bagan</h1>
  <p class="lead">Setiap angka di bagan halaman 1 adalah satu hubungan antar bagian. Tabel ini menjelaskan apa yang mengalir, di menu mana dikerjakan, dan siapa pelakunya.</p>
  <table class="kon"><thead><tr><th>No</th><th>Dari → ke</th><th>Yang mengalir</th><th>Di menu</th><th>Pelaku</th></tr></thead><tbody>${baris}</tbody></table>
  <div class="dua"><div><h2>Yang sama dan yang berbeda antar unit</h2>
  <p>Keempat unit memakai aplikasi, menu, dan urutan kerja yang sama (langkah 1–6 di bagan). Yang berbeda hanya:</p>${beda}</div>
  <div class="catat"><h2>Catatan</h2><ul>
  <li>Keuangan tiap unit terpisah: kas, buku besar, dan laporan sendiri. Yayasan melihat gabungannya di Dashboard (Rekapitulasi).</li>
  <li>Admin unit hanya melihat data unitnya; Admin Yayasan bisa membuka semua unit.</li>
  <li>Siswa TK yang belum punya NISN bisa diisi nomor induk sekolah di kolom NISN (harus unik), karena nomor ini dipakai orang tua untuk masuk dan untuk Lanjut Jenjang.</li>
  <li>Alur rinci per unit (siapa mengerjakan apa, langkah demi langkah) ada di dokumen <i>Alur Kerja Aplikasi SPP - Unit …</i>.</li>
  </ul></div></div></section>`;
}

const CSS = `
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:${TEKS};font-size:10pt;line-height:1.45;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hal1{height:279mm;display:flex;align-items:center;justify-content:center}.hal1 svg{height:279mm;width:auto}
section{page-break-before:always;padding:4mm 6mm}
h1{color:${G};font-size:22pt;margin:0 0 2mm}h2{color:${G};font-size:13pt;margin:0 0 2mm}
.lead{color:${SAMAR};margin:0 0 4mm}
table{border-collapse:collapse;width:100%}
.kon th{background:${G};color:#fff;text-align:left;padding:2.2mm 3mm;font-size:9.5pt}
.kon td{padding:1.8mm 3mm;border-bottom:1px solid #dde6e0;vertical-align:top;font-size:9.4pt}
.kon tr:nth-child(even) td{background:#f6f9f7}
.kon td.no span{display:inline-block;width:7mm;height:7mm;line-height:7mm;border-radius:50%;background:${GOLD};color:${G};font-weight:800;text-align:center}
.kon td.menu{color:${G2};font-weight:600}
.kon th:nth-child(1){width:11mm}.kon th:nth-child(2){width:52mm}.kon th:nth-child(4){width:88mm}.kon th:nth-child(5){width:48mm}
.dua{display:grid;grid-template-columns:1.25fr 1fr;gap:8mm;margin-top:6mm}
.beda th{color:#fff;padding:2mm 3mm;font-size:9.5pt;text-align:left}.beda th:first-child{background:#fff}
.beda td{padding:1.6mm 3mm;border-bottom:1px solid #dde6e0;font-size:9.4pt}
.catat{background:#FFF8E1;border-left:4px solid ${GOLD};border-radius:8px;padding:4mm 5mm}.catat ul{margin:0;padding-left:5mm}.catat li{margin-bottom:1.5mm}
`;

function html(svg) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${JUDUL}</title><style>@page{size:A3 landscape;margin:9mm}${CSS}</style></head><body><div class="hal1">${svg}</div>${halaman2()}</body></html>`;
}

// ---------------------------------------------------------------- versi interaktif (HTML)
const SKRIP = `
const svg = document.querySelector('#bagan svg'), panel = document.getElementById('panel'), wrap = document.getElementById('bagan');
let filter = '', putar = null, konAktif = 0;
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const unitOk = (el, u) => !u || !el.dataset.unit || el.dataset.unit.split(' ').includes(u);
function reset() { svg.classList.remove('dim'); svg.querySelectorAll('.on').forEach(e => e.classList.remove('on')); }
function sorot(ks, u, id) {
  reset(); svg.classList.add('dim'); u = u || filter;
  svg.querySelectorAll('.kon').forEach(g => { if (ks.includes(+g.dataset.k) && unitOk(g, u)) g.classList.add('on'); });
  svg.querySelectorAll('.node').forEach(n => {
    const nk = n.dataset.k.split(',').map(Number);
    if (n.dataset.node === id || (nk.some(k => ks.includes(k)) && unitOk(n, u))) n.classList.add('on');
  });
}
const lencana = k => '<span class="lencana">' + k + '</span>';
const daftarKon = ks => '<ul class="daftar">' + ks.map(k => '<li data-k="' + k + '">' + lencana(k) + '<span><b>' + esc(D.kon[k - 1][0]) + '</b><br><small>' + esc(D.kon[k - 1][1].split(';')[0]) + '</small></span></li>').join('') + '</ul>';
function awal() {
  konAktif = 0;
  panel.innerHTML = '<h2>Cara membaca bagan</h2><p>Bagan ini menunjukkan bagaimana yayasan, keempat unit sekolah, orang tua, dan pihak luar saling terhubung di Aplikasi SPP Yayasan.</p>'
    + '<div class="tips">👆 <b>Klik kotak</b> untuk melihat isinya dan apa saja yang terhubung. <b>Klik angka</b> pada garis untuk melihat apa yang mengalir. Tekan <b>▶ Putar alur</b> untuk penjelasan otomatis 1–12. Seret bagan untuk menggeser saat diperbesar.</div>'
    + '<h3>12 hubungan</h3>' + daftarKon(D.kon.map((_, i) => i + 1));
}
function pilihKon(k) {
  konAktif = k; sorot([k]);
  const [dk, apa, menu, siapa] = D.kon[k - 1];
  panel.innerHTML = '<div style="display:flex;gap:10px;align-items:center">' + lencana(k) + '<h2>' + esc(dk) + '</h2></div>'
    + '<h3>Yang mengalir</h3><p>' + esc(apa) + '</p><h3>Di menu</h3><div class="menu">' + esc(menu) + '</div><h3>Pelaku</h3><p>' + esc(siapa) + '</p>'
    + '<div class="navkon"><button data-nav="-1">◀ Sebelumnya</button><span style="align-self:center;font-size:12px;color:#5d6b62">' + k + ' / 12</span><button data-nav="1">Berikutnya ▶</button></div>';
}
function pilihNode(id) {
  konAktif = 0; const n = D.nodes[id]; sorot(n.k, n.unit, id);
  panel.innerHTML = (n.unit ? '<span class="pita" style="background:' + D.unit[n.unit].warna + '">Unit ' + D.unit[n.unit].kode + '</span>' : '')
    + '<h2>' + esc(n.judul) + '</h2>' + (n.pelaku ? '<p><b>Pelaku:</b> ' + esc(n.pelaku) + '</p>' : '')
    + '<ul>' + n.baris.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>'
    + (n.menu ? '<h3>Di menu</h3><div class="menu">' + esc(n.menu) + '</div>' : '')
    + '<h3>Terhubung lewat</h3>' + daftarKon(n.k);
}
const tPutar = document.getElementById('putar');
function stopPutar() { clearInterval(putar); putar = null; tPutar.classList.remove('aktif'); tPutar.textContent = '▶ Putar alur'; }
tPutar.onclick = () => {
  if (putar) return stopPutar();
  let k = konAktif || 0; const maju = () => { k = k % 12 + 1; pilihKon(k); };
  maju(); putar = setInterval(maju, 4500);
  tPutar.classList.add('aktif'); tPutar.textContent = '⏸ Berhenti';
};
panel.addEventListener('click', e => {
  const li = e.target.closest('[data-k]'); if (li) { stopPutar(); return pilihKon(+li.dataset.k); }
  const nv = e.target.closest('[data-nav]'); if (nv) { stopPutar(); pilihKon((konAktif - 1 + +nv.dataset.nav + 12) % 12 + 1); }
});
let geser = null, pindah = false;
svg.addEventListener('click', e => {
  if (pindah) return; stopPutar();
  const k = e.target.closest('.kon'), n = e.target.closest('.node');
  if (k) pilihKon(+k.dataset.k); else if (n) pilihNode(n.dataset.node); else { reset(); awal(); }
});
document.querySelectorAll('button.unit').forEach(b => b.onclick = () => {
  filter = b.dataset.f; document.querySelectorAll('button.unit').forEach(x => x.classList.toggle('aktif', x === b));
  svg.querySelectorAll('[data-unit]').forEach(el => el.classList.toggle('off', !!filter && !unitOk(el, filter)));
  stopPutar(); if (filter) pilihNode('u-' + filter); else { reset(); awal(); }
});
const ZOOM = [1, 1.4, 1.8, 2.5]; let zi = 0;
document.querySelectorAll('[data-z]').forEach(b => b.onclick = () => {
  const d = +b.dataset.z; zi = d === 0 ? 0 : Math.max(0, Math.min(ZOOM.length - 1, zi + d));
  svg.style.width = ZOOM[zi] * 100 + '%'; document.getElementById('zl').textContent = Math.round(ZOOM[zi] * 100) + '%';
});
wrap.addEventListener('mousedown', e => { geser = { x: e.clientX, y: e.clientY, l: wrap.scrollLeft, t: wrap.scrollTop }; pindah = false; });
window.addEventListener('mousemove', e => {
  if (!geser) return; const dx = e.clientX - geser.x, dy = e.clientY - geser.y;
  if (Math.abs(dx) + Math.abs(dy) > 5) { pindah = true; wrap.classList.add('geser'); }
  wrap.scrollLeft = geser.l - dx; wrap.scrollTop = geser.t - dy;
});
window.addEventListener('mouseup', () => { geser = null; wrap.classList.remove('geser'); setTimeout(() => { pindah = false; }, 0); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { stopPutar(); reset(); awal(); }
  if (konAktif && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { stopPutar(); pilihKon((konAktif - 1 + (e.key === 'ArrowRight' ? 1 : -1) + 12) % 12 + 1); }
});
awal();
`;

const CSS_INTERAKTIF = `
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:${TEKS};display:flex;flex-direction:column;background:#f3f6f4}
header{background:${G};color:#fff;padding:10px 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header h1{font-size:17px;margin:0 auto 0 0;font-weight:800}header h1 small{display:block;font-weight:400;font-size:11.5px;opacity:.8}
.grup{display:flex;gap:4px;align-items:center;background:rgba(255,255,255,.08);padding:4px;border-radius:10px}
.grup span{font-size:11px;opacity:.75;padding:0 6px}
button,a.btn{font:inherit;font-size:12.5px;font-weight:700;border:0;border-radius:7px;padding:6px 11px;cursor:pointer;background:rgba(255,255,255,.12);color:#fff;text-decoration:none}
button:hover,a.btn:hover{background:rgba(255,255,255,.22)}
button.unit.aktif{background:var(--w,#fff);color:${G}}button.unit[data-f].aktif:not([data-f=""]){color:#fff;box-shadow:0 0 0 2px #fff inset}
#putar.aktif{background:${GOLD};color:${G}}
main{flex:1;display:flex;min-height:0}
#bagan{flex:1;overflow:auto;padding:12px;cursor:grab}#bagan.geser{cursor:grabbing;user-select:none}
#bagan svg{display:block;width:100%;height:auto;margin:0 auto;border-radius:12px;box-shadow:0 2px 12px rgba(0,0,0,.08)}
#bagan svg .node,#bagan svg .kon{cursor:pointer;transition:opacity .25s}
#bagan svg.dim .node:not(.on),#bagan svg.dim .kon:not(.on){opacity:.13}
#bagan svg .off{opacity:.07!important;pointer-events:none}
#bagan svg .node:hover>rect:first-child{stroke-width:2.8;stroke-opacity:1}
#bagan svg .node.on>rect:first-child{stroke-width:3.2;stroke-opacity:1;filter:drop-shadow(0 3px 6px rgba(0,0,0,.18))}
#bagan svg .kon:hover polyline:not(.hit){stroke-width:3.2}
#bagan svg .kon.on polyline:not(.hit){stroke-dasharray:9 6;stroke-width:3.4;animation:alir .7s linear infinite}
#bagan svg .kon.on circle{stroke:${G};stroke-width:3}
@keyframes alir{to{stroke-dashoffset:-15}}
aside{width:380px;flex:none;background:#fff;border-left:1px solid #dde6e0;overflow:auto;padding:18px 20px}
aside h2{font-size:18px;color:${G};margin:4px 0 6px;line-height:1.3}aside h3{font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:${SAMAR};margin:16px 0 6px}
aside p,aside li{font-size:13.5px;line-height:1.55}aside ul{padding-left:18px;margin:0}
.lencana{display:inline-flex;width:28px;height:28px;border-radius:50%;background:${GOLD};color:${G};font-weight:800;align-items:center;justify-content:center;font-size:13px;flex:none}
.pita{display:inline-block;font-size:11px;font-weight:800;color:#fff;border-radius:20px;padding:3px 10px}
.menu{background:#EAF5ED;border-left:3px solid ${G2};padding:8px 10px;border-radius:6px;color:${G2};font-weight:600;font-size:13px}
.daftar{list-style:none;padding:0!important}.daftar li{display:flex;gap:10px;align-items:center;padding:7px 8px;border-radius:8px;cursor:pointer;line-height:1.35}.daftar li:hover{background:#f1f5f2}
.daftar small{color:${SAMAR}}
.navkon{display:flex;justify-content:space-between;margin-top:18px}.navkon button{background:#EEF1F3;color:${TEKS}}
.tips{background:#FFF8E1;border-left:3px solid ${GOLD};border-radius:6px;padding:8px 12px;font-size:13px;line-height:1.5}
@media(max-width:900px){main{flex-direction:column}aside{width:auto;border-left:0;border-top:1px solid #dde6e0;max-height:45vh}}
`;

function interaktif(svg) {
  const data = JSON.stringify({ nodes: NODES, kon: KONEKSI, unit: Object.fromEntries(['tk', 'sd', 'smp', 'sma'].map(k => [k, { kode: PROFIL[k].kode, warna: PROFIL[k].warna }])) }).replace(/</g, '\\u003c');
  const tombolUnit = ['tk', 'sd', 'smp', 'sma'].map(k => `<button class="unit" data-f="${k}" style="--w:${PROFIL[k].warna}">${PROFIL[k].kode}</button>`).join('');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${JUDUL} (interaktif)</title><style>${CSS_INTERAKTIF}</style></head><body>
<header><h1>Bagan Alur Lengkap Aplikasi SPP Yayasan<small>Klik kotak atau angka untuk melihat hubungannya · versi aplikasi ${VERSI}</small></h1>
<div class="grup"><span>Tampilkan</span><button class="unit aktif" data-f="">Semua</button>${tombolUnit}</div>
<div class="grup"><button id="putar">▶ Putar alur</button></div>
<div class="grup"><span>Ukuran</span><button data-z="-1">−</button><button data-z="0" id="zl">100%</button><button data-z="1">+</button></div>
<a class="btn" href="${encodeURIComponent(JUDUL)}.pdf" target="_blank">📄 PDF</a></header>
<main><div id="bagan">${svg}</div><aside id="panel"></aside></main>
<script>const D = ${data};${SKRIP}</script></body></html>`;
}

// ---------------------------------------------------------------- jalankan
const hanyaHtml = process.argv.includes('--html');
const svg = bagan();
const pdf = tulisDanCetak(DIR, 'bagan.html', html(svg), path.join(DIR, 'hasil', JUDUL + '.pdf'), hanyaHtml);
console.log('OK ', hanyaHtml ? 'html/bagan.html' : path.relative(DIR, pdf));
const htmlInteraktif = path.join(DIR, 'hasil', JUDUL + '.html');
fs.writeFileSync(htmlInteraktif, interaktif(svg), 'utf8');
console.log('OK ', path.relative(DIR, htmlInteraktif));
// PNG (resolusi 2x) untuk dibagikan lewat WA
fs.writeFileSync(path.join(DIR, 'html', 'bagan-png.html'), `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}svg{display:block;width:${W}px;height:${H}px}</style></head><body>${svg}</body></html>`, 'utf8');
if (!hanyaHtml) {
  const png = path.join(DIR, 'hasil', JUDUL + '.png');
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'dok-png-'));
  try {
    execFileSync(cariEdge(), ['--headless', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${profil}`, '--force-device-scale-factor=2', `--window-size=${W},${H}`, `--screenshot=${png}`, pathToFileURL(path.join(DIR, 'html', 'bagan-png.html')).href], { stdio: 'ignore', timeout: 120000 });
  } finally { fs.rmSync(profil, { recursive: true, force: true }); }
  console.log('OK ', path.relative(DIR, png));
}
