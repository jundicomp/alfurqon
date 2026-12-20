// Dokumen penjualan tingkat yayasan (pengganti script lama yang hilang):
//   - "Konsep Platform SPP Yayasan.pdf"   : penjelasan konsep & cara kerja platform
//   - "Penawaran Aplikasi SPP Yayasan.pdf": proposal penawaran (harga dikosongkan untuk diisi)
//   node penawaran.mjs          -> keduanya ke dokumen/hasil/
//   node penawaran.mjs --html   -> hanya HTML
// Gambar dari dokumen/gambar/ (node tangkap.mjs). Angka fitur dari dokumen/fitur.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kaki, tanggalIndonesia, tulisDanCetak } from './cetak.mjs';
import { PROFIL, daftarFitur, catatanDemo } from './fitur.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(DIR);
const VERSI = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const DEMO = 'jundicomp.github.io/demoyayasan';
const hanyaHtml = process.argv.includes('--html');

// jumlah fitur rancangan yang sudah ada di demo (sama untuk semua unit)
const F = daftarFitur(PROFIL.sd), OV = catatanDemo(PROFIL.sd);
const semuaFitur = [...F.S.flatMap(s => s.rows), ...F.K.flatMap(g => g[2]), ...F.B.flatMap(g => g[2])];
const adaDiDemo = semuaFitur.filter(x => (OV[x.id]?.[0] ?? (x.s === 't' ? 'a' : 'n')) === 'a').length;

const G = '#123D22', G2 = '#1C7A3C', GOLD = '#F0B429';
const UNIT = [['TK', '#E07B24', '#FBEEE2'], ['SD', '#C0392B', '#F9E5E3'], ['SMP', '#1E4FA0', '#E5ECF8'], ['SMA', '#5f6b73', '#ECEFF1']];
const img = (n, ket, kelas = '') => `<figure class="${kelas}"><img src="../gambar/${n}.jpg"><figcaption>${ket}</figcaption></figure>`;

// ---------------------------------------------------------------- diagram alur platform (SVG)
function diagram() {
  const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${o.f || 11}" font-weight="${o.w || 600}" fill="${o.c || G}">${s}</text>`;
  const kotak = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r || 10}" fill="${o.fill || '#fff'}" stroke="${o.stroke || '#cfdcd2'}" stroke-width="${o.sw || 1.3}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
  const panah = (x1, y1, x2, y2, c = '#8a978e') => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="1.6" fill="none" marker-end="url(#ah)"/>`;
  let b = '';
  b += kotak(215, 8, 270, 54, { fill: G, stroke: G }) + t(350, 31, 'Admin Yayasan', { c: '#fff', f: 14, w: 800 }) + t(350, 49, 'Ketua / bendahara · bisa membuka semua unit', { c: '#cfe3d5', f: 9.5, w: 500 });
  b += panah(350, 62, 350, 84, GOLD);
  b += kotak(10, 86, 680, 258, { fill: '#FFFBF0', stroke: GOLD, dash: '6 4', r: 14 }) + `<rect x="250" y="78" width="200" height="18" rx="9" fill="${GOLD}"/>` + t(350, 91, 'Area akses Admin Yayasan: semua unit', { f: 9, w: 800 });
  UNIT.forEach(([u, c, bg], i) => {
    const x = 24 + i * 166;
    b += kotak(x, 106, 152, 36, { stroke: c }) + `<circle cx="${x + 18}" cy="124" r="10" fill="${c}"/>` + t(x + 86, 121, 'Admin ' + u, { f: 11, w: 800 }) + t(x + 86, 135, 'hanya unit ' + u, { f: 8.5, w: 500, c: '#6b7a70' });
    b += panah(x + 76, 142, x + 76, 158, c);
    b += kotak(x, 160, 152, 98, { fill: bg, stroke: c }) + `<rect x="${x}" y="160" width="152" height="24" rx="10" fill="${c}"/><rect x="${x}" y="172" width="152" height="12" fill="${c}"/>` + t(x + 10, 177, 'Unit ' + u, { a: 'start', c: '#fff', f: 11.5, w: 800 });
    ['Siswa, kelas & guru', 'Tarif & tagihan', 'Pembayaran & kwitansi', 'Tunggakan & beasiswa', 'Laporan keuangan unit'].forEach((s, j) => { b += `<rect x="${x + 10}" y="${193 + j * 13}" width="6" height="6" rx="1" fill="${G2}"/>` + t(x + 21, 199 + j * 13, s, { a: 'start', f: 8.8, w: 500 }); });
    b += panah(x + 76, 258, x + 76, 274, c);
    b += kotak(x, 276, 152, 56) + t(x + 76, 294, 'Google Sheets ' + u, { f: 10.5, w: 800 }) + `<rect x="${x + 14}" y="303" width="56" height="16" rx="8" fill="#EEF6F0"/><rect x="${x + 76}" y="303" width="62" height="16" rx="8" fill="#EEF6F0"/>` + t(x + 42, 314.5, 'Data Induk', { f: 8 }) + t(x + 107, 314.5, 'Keuangan', { f: 8 });
  });
  b += `<path d="M100 344 V360 H600 V344 M266 344 V360 M432 344 V360" stroke="#8a978e" stroke-width="1.4" fill="none"/>`;
  b += panah(120, 360, 120, 378) + panah(350, 360, 350, 378) + panah(580, 360, 580, 378);
  const bawah = [[10, 'Dashboard Yayasan', 'Rekap siswa, pemasukan, tunggakan', 'seluruh unit dalam satu layar'], [240, 'Master Siswa & Keluarga', 'TK → SD → SMP → SMA tanpa input ulang,', 'diskon saudara, bayar sekaligus'], [470, 'Orang tua & WhatsApp', 'Cek tagihan dari HP, konfirmasi transfer,', 'pengingat WA gabungan per keluarga']];
  bawah.forEach(([x, j, s1, s2]) => { b += kotak(x, 380, 220, 62, { stroke: G2, sw: 1.6 }) + t(x + 110, 401, j, { f: 12, w: 800 }) + t(x + 110, 417, s1, { f: 8.8, w: 500, c: '#4a5a50' }) + t(x + 110, 430, s2, { f: 8.8, w: 500, c: '#4a5a50' }); });
  return `<svg viewBox="0 0 700 450" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Segoe UI, Arial, sans-serif"><defs><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="context-stroke"/></marker></defs>${b}</svg>`;
}

const CSS = `*{box-sizing:border-box}
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#1f2d24;font-size:10pt;line-height:1.55;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cover,.tutup{height:262mm;background:${G};color:#fff;border-radius:6mm;padding:24mm 18mm;display:grid;grid-template-rows:auto 1fr auto;position:relative;overflow:hidden}
.cover{page-break-after:always}.cover:before{content:"";position:absolute;right:-40mm;top:-40mm;width:120mm;height:120mm;border-radius:50%;background:${G2};opacity:.55}
.cover>*,.tutup>*{position:relative;z-index:1}
.badge{display:inline-block;background:${GOLD};color:${G};font-weight:800;border-radius:2mm;padding:1.5mm 4mm;font-size:10pt}
.eyebrow{color:${GOLD};font-weight:800;letter-spacing:.12em;font-size:10pt}
.cover h1{font-size:40pt;line-height:1.05;margin:8mm 0 5mm}.cover h1 span{color:${GOLD}}.cover .lead{font-size:13pt;color:#fff;opacity:.92;max-width:140mm}
.units{display:flex;gap:3mm;margin-top:9mm}.units b{padding:2.5mm 6mm;border-radius:3mm;font-size:13pt}
.cover ol{list-style:none;padding:0;margin:0;columns:2;column-gap:10mm;font-size:10.5pt}.cover li{margin:0 0 2.2mm;display:flex;gap:3mm;break-inside:avoid}.cover li b{color:${GOLD}}
.cover .kecil,.tutup .kecil{font-size:9pt;opacity:.72;margin-top:6mm}
.kepada{display:flex;justify-content:space-between;border-top:1px solid rgba(255,255,255,.25);padding-top:5mm;font-size:9.5pt}.kepada span{opacity:.7;display:block;margin-bottom:2mm}.kepada i{display:block;width:85mm;border-bottom:1px dashed rgba(255,255,255,.5);height:6mm}
section{page-break-before:always}section.lanjut{page-break-before:auto;margin-top:8mm}
.sh{display:flex;align-items:center;gap:4mm;margin-bottom:4mm}.num{width:11mm;height:11mm;border-radius:3mm;background:${GOLD};color:${G};display:grid;place-items:center;font-size:16pt;font-weight:800}
h2{margin:0;font-size:21pt;color:${G};line-height:1.15}.eb{color:${G2};font-weight:800;letter-spacing:.12em;font-size:9pt;margin-bottom:1mm}
h3{color:${G2};font-size:12.5pt;margin:6mm 0 2.5mm}
.lead{font-size:11pt;color:#2c3e33;margin:0 0 5mm}
figure{margin:0 0 4mm;page-break-inside:avoid}figure img{width:100%;max-height:112mm;object-fit:cover;object-position:top;border:1px solid #d5e2d8;border-radius:3mm;display:block}
figure.kecil img{max-height:58mm}figure.sedang img{max-height:92mm}figure.hp{width:62mm;margin:0 auto 4mm}figure.hp img{max-height:none}
figcaption{font-size:8.5pt;color:#6b7a70;text-align:center;margin-top:1.5mm}
.dg{border:1px solid #d5e2d8;border-radius:4mm;padding:5mm;background:#F7FAF7;margin-bottom:4mm}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4mm}
.kartu{background:#EEF6F0;border-radius:3mm;padding:4mm 5mm;page-break-inside:avoid}.kartu b{display:block;color:${G};font-size:11pt;margin-bottom:1mm}.kartu p{margin:0;font-size:9.5pt;color:#3d4d43}
.kartu.merah{background:#FBECEA}.kartu.merah b{color:#A93226}
.garis{border-left:3px solid ${G2};padding:1mm 0 1mm 4mm;page-break-inside:avoid}.garis b{display:block;color:${G};font-size:10.5pt}.garis p{margin:.5mm 0 0;font-size:9.4pt;color:#4a5a50}
.solusi{background:${G};color:#fff;border-radius:4mm;padding:6mm 7mm;margin-top:6mm}.solusi b{color:${GOLD};font-size:12pt;display:block;margin-bottom:1.5mm}
table.t{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #d5e2d8;border-radius:3mm;overflow:hidden;margin:0 0 4mm}
table.t th{background:${G};color:#fff;text-align:left;padding:2.6mm 3.5mm;font-size:9.3pt}table.t td{padding:2.6mm 3.5mm;border-top:1px solid #e4ece6;vertical-align:top}
table.t td small{display:block;color:#6b7a70;font-size:8.5pt}table.t tr:nth-child(even) td{background:#F8FBF8}table.t tr.tot td{background:#EEF6F0;font-weight:800;color:${G}}
.rp{color:#B9790E;font-weight:800;white-space:nowrap;text-align:right}.rp i{display:inline-block;width:30mm;border-bottom:1px dashed #d9b15a}
.cek{list-style:none;padding:0;margin:0}.cek li{padding:2.2mm 0 2.2mm 8mm;border-bottom:1px solid #e4ece6;position:relative}.cek li:before{content:"✓";position:absolute;left:1mm;color:${G2};font-weight:900}
.tahap{display:flex;gap:5mm;align-items:flex-start;border:1px solid #d5e2d8;border-radius:3mm;padding:4mm 5mm;margin-bottom:3mm;page-break-inside:avoid}
.tahap .n{width:10mm;height:10mm;border-radius:50%;background:${G};color:${GOLD};display:grid;place-items:center;font-weight:800;flex-shrink:0}.tahap b{color:${G};font-size:11pt}.tahap p{margin:.5mm 0 0;font-size:9.5pt;color:#4a5a50}
.tahap .w{margin-left:auto;background:#FCEFC7;color:#8a5b00;font-weight:800;font-size:8.8pt;border-radius:2mm;padding:1mm 3mm;white-space:nowrap}
.tahap.ok .n{background:${G2};color:#fff}.tahap.ok .w{background:#DDF0E2;color:${G2}}
.note{background:#FFF7E0;border-left:3px solid ${GOLD};border-radius:2mm;padding:3mm 4mm;font-size:9.4pt;margin-top:4mm;page-break-inside:avoid}.note b{color:#8a5b00}
.kecilabu{font-size:8.6pt;color:#6b7a70}
.demo{display:grid;grid-template-columns:2fr 1fr 1fr;gap:3mm;margin:6mm 0}.demo div{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);border-radius:3mm;padding:4mm 5mm}.demo span{display:block;font-size:9pt;opacity:.75}.demo b{color:${GOLD};font-size:13pt}
.akun{display:flex;flex-wrap:wrap;gap:2mm;font-size:9.5pt;opacity:.9}.akun code{background:rgba(255,255,255,.12);border-radius:1.5mm;padding:.5mm 2mm}
.kontak{border-top:1px solid rgba(255,255,255,.25);padding-top:5mm;font-size:11pt;line-height:1.9}.kontak b{color:${GOLD};display:block;margin-bottom:2mm}.kontak i{display:inline-block;width:60mm;border-bottom:1px dashed rgba(255,255,255,.5)}`;

const unitBadges = `<div class="units">${UNIT.map(([u, c]) => `<b style="background:${c}">${u}</b>`).join('')}</div>`;
const sec = (eb, judul, isi, kelas = '') => `<section class="${kelas}"><div class="eb">${eb}</div><h2 style="margin-bottom:5mm">${judul}</h2>${isi}</section>`;
const nsec = (n, judul, isi) => `<section><div class="sh"><div class="num">${n}</div><h2>${judul}</h2></div>${isi}</section>`;

// ================================================================ KONSEP
function konsep() {
  const bab = [];
  const B = (j, isi) => bab.push([j, isi]);
  B('Ringkasan Konsep', `<p class="lead">Satu platform untuk satu yayasan: TK, SD, SMP, dan SMA dikelola dalam <b>satu aplikasi</b> dengan <b>satu alamat web</b>, tetapi <b>data tiap unit tetap terpisah</b>.</p>
<div class="g2"><div class="kartu merah"><b>Kalau dipisah total (4 aplikasi)</b><p>Yayasan login ke 4 tempat berbeda, rekap keuangan dikerjakan manual, pembaruan fitur dipasang 4 kali, siswa pindah jenjang didaftarkan ulang.</p></div>
<div class="kartu merah"><b>Kalau digabung mentah (1 database)</b><p>Data cepat membengkak, aplikasi melambat, admin SD bisa melihat keuangan SMA, tarif dan kelas tiap jenjang bercampur.</p></div></div>
<h3>Yang dipilih: platform digabung, data dipisah per unit</h3>
<table class="t"><tbody>
<tr><td style="width:42mm"><b>Satu aplikasi</b></td><td>Satu login, pemilih unit di bagian atas, pembaruan fitur cukup sekali untuk semua sekolah.</td></tr>
<tr><td><b>Data per unit</b></td><td>Setiap unit punya tab data sendiri (mis. "SD - Data Siswa") di Google Sheets yayasan, atau file Sheets terpisah per unit bila diinginkan.</td></tr>
<tr><td><b>Hak akses berlapis</b></td><td>Admin unit terkunci di unitnya; Admin Yayasan bisa membuka semua unit. Menu dan tab diatur per jabatan.</td></tr>
<tr><td><b>Rekap otomatis</b></td><td>Dashboard Yayasan menggabungkan ringkasan 4 unit; ringkasannya dihitung di server sehingga tetap cepat walau data bertambah.</td></tr>
<tr><td><b>Penghubung antar-unit</b></td><td>Master Siswa (TK → SD → SMP → SMA tanpa input ulang), Data Keluarga (kakak-adik lintas unit), diskon saudara otomatis.</td></tr>
<tr><td><b>Sisi orang tua</b></td><td>Halaman cek tagihan tanpa akun, konfirmasi transfer dengan bukti, pengajuan beasiswa, dan pengingat WhatsApp per keluarga.</td></tr>
</tbody></table>
<div class="note"><b>Status:</b> konsep ini sudah berjalan di aplikasi demo versi ${VERSI}. Seluruh ${semuaFitur.length} fitur rancangan per unit (${adaDiDemo} dari ${semuaFitur.length}) sudah dapat dicoba.</div>`);
  B('Alur Platform', `<div class="dg">${diagram()}</div>
<p>Admin Yayasan berada di lapisan atas dan dapat berpindah ke unit mana saja. Empat admin sekolah masing-masing hanya bekerja di unitnya. Setiap unit menyimpan data induk (siswa, kelas, guru) dan keuangan (tarif, tagihan, pembayaran, beasiswa) secara terpisah, lalu ringkasannya dibaca bersama untuk Dashboard Yayasan, Master Siswa, Data Keluarga, dan halaman orang tua.</p>`);
  B('Peran & Hak Akses', `<table class="t"><thead><tr><th>Peran</th><th>Unit yang bisa dibuka</th><th>Yang bisa dilakukan</th></tr></thead><tbody>
<tr><td><b>Admin Yayasan</b><small>Ketua / bendahara yayasan</small></td><td>Semua unit</td><td>Dashboard Yayasan, Master Siswa, Data Keluarga, pengingat WA keluarga, kelola akun &amp; hak akses, membuka dan mengoreksi data unit mana pun.</td></tr>
<tr><td><b>Admin Unit</b><small>Admin TK / SD / SMP / SMA</small></td><td>Unitnya sendiri</td><td>Data siswa, kelas &amp; guru; tarif &amp; penerbitan tagihan; pembayaran; tunggakan; beasiswa; tabungan; laporan unit; kelola user di unitnya.</td></tr>
<tr><td><b>Kepala Sekolah</b></td><td>Unitnya sendiri</td><td>Dashboard &amp; laporan unit, persetujuan beasiswa.</td></tr>
<tr><td><b>Bendahara / Staf TU</b></td><td>Unitnya sendiri</td><td>Mencatat pembayaran, mencetak kwitansi, memeriksa konfirmasi transfer, menagih tunggakan.</td></tr>
<tr><td><b>Orang tua</b></td><td>Data keluarganya</td><td>Tanpa akun: masuk dengan NIK orang tua/wali + tanggal lahir anak, melihat tagihan semua anak, konfirmasi transfer, ajukan beasiswa.</td></tr></tbody></table>
<h3>Tingkat kelas per unit</h3><div class="g3" style="grid-template-columns:repeat(4,1fr)">${Object.values(PROFIL).map(p => `<div class="kartu" style="background:#fff;border:2px solid ${p.warna};text-align:center"><b style="color:${p.warna};font-size:16pt">${p.kode}</b><p>${p.tingkat}</p></div>`).join('')}</div>
<p>Setiap unit memiliki tingkat kelas, tarif, jadwal penerbitan tagihan, nomor kwitansi, dan aturan beasiswa sendiri. Tahun ajaran bisa diseragamkan dari yayasan.</p>`);
  B('Dashboard Yayasan', `${img('dashboard-yayasan', 'Dashboard Yayasan (data contoh fiktif)')}
<table class="t"><tbody><tr><td style="width:42mm"><b>Kartu ringkasan</b></td><td>Total siswa aktif, pemasukan bulan berjalan, total tunggakan, dan tingkat kepatuhan bayar SPP.</td></tr>
<tr><td><b>Tagihan vs terbayar</b></td><td>Perbandingan per unit, sehingga unit yang tertinggal langsung terlihat.</td></tr>
<tr><td><b>Tren pemasukan</b></td><td>Pergerakan pemasukan 6 bulan terakhir per unit.</td></tr>
<tr><td><b>Ringkasan per unit</b></td><td>Siswa, tagihan, terbayar, kepatuhan, tunggakan; tombol Buka untuk masuk ke unit, unduh Excel.</td></tr></tbody></table>`);
  B('Pemilih Unit & Tampilan Admin Unit', `${img('pilih-unit', 'Admin Yayasan berpindah unit lewat tombol unit di bagian atas')}
${img('dashboard-unit', 'Admin SD hanya melihat data Unit SD; pemilih unit terkunci (ikon gembok)')}
<p>Untuk Admin Yayasan, pilihan <b>Semua Unit</b> menampilkan rekap yayasan, sedangkan memilih satu unit membuka menu lengkap sekolah tersebut. Untuk admin unit, pemilih unit terkunci sehingga data unit lain dan Dashboard Yayasan tidak dapat dibuka.</p>`);
  B('Master Siswa & Data Keluarga', `${img('keluarga', 'Data Keluarga: kakak-adik lintas unit dengan tunggakan gabungan')}
<table class="t"><tbody><tr><td style="width:42mm"><b>ID siswa yayasan</b></td><td>NISN dipakai sebagai nomor siswa di seluruh yayasan; Master Siswa menampilkan jejak tiap siswa dari TK sampai SMA.</td></tr>
<tr><td><b>Lanjut jenjang</b></td><td>Lulusan TK B, kelas 6, dan kelas 9 didaftarkan ke unit berikutnya tanpa input ulang; beasiswa yang masih berlaku ikut dibawa.</td></tr>
<tr><td><b>Diskon saudara</b></td><td>Anak ke-2, ke-3 dst. dalam satu ID Keluarga mendapat potongan persen otomatis.</td></tr>
<tr><td><b>Bayar sekaligus</b></td><td>Satu kali bayar untuk semua anak lintas unit; tercatat ke buku keuangan sekolah masing-masing, kwitansi gabungan.</td></tr></tbody></table>`);
  B('Sisi Orang Tua & Pengingat WhatsApp', `<div class="g2" style="grid-template-columns:62mm 1fr;align-items:start">${img('orang-tua', 'Halaman orang tua di HP', 'hp')}
<div><ul class="cek"><li><b>Cek tagihan tanpa akun</b>: NIK ayah/ibu/wali + tanggal lahir anak; tagihan semua anak tampil sekaligus.</li>
<li><b>Aman</b>: dicocokkan di server, HP orang tua hanya menerima data keluarganya; salah 8 kali dikunci 15 menit.</li>
<li><b>Konfirmasi transfer</b>: orang tua mengunggah bukti; bendahara cukup klik Terima dan pembayaran tercatat otomatis.</li>
<li><b>Ajukan beasiswa</b>: masuk ke daftar pengajuan sekolah untuk disetujui Kepala Sekolah.</li>
<li><b>Pengingat WhatsApp</b>: dikirim dari nomor WA sekolah sendiri tanpa biaya tambahan; pesan sudah terisi, kakak-adik digabung satu pesan, dan aplikasi menandai keluarga yang sudah dikirimi bulan ini.</li></ul></div></div>`);
  B('Struktur Data & Keuangan', `<table class="t"><thead><tr><th>Google Sheets</th><th>Isi</th><th>Pembagian</th></tr></thead><tbody>
<tr><td><b>Data bersama</b></td><td>Akun pengguna, jabatan &amp; hak akses, log aktivitas, profil yayasan, antrean pesan WA</td><td>1 untuk yayasan</td></tr>
<tr><td><b>Data Induk</b></td><td>Siswa (termasuk No WA orang tua &amp; ID Keluarga), kelas &amp; rombel, guru, profil sekolah, tahun ajaran</td><td>tab per unit</td></tr>
<tr><td><b>Keuangan</b></td><td>Tarif, tagihan SPP &amp; lain, pembayaran, pemasukan/pengeluaran, beasiswa, tabungan, anggaran, konfirmasi transfer</td><td>tab per unit</td></tr>
<tr><td><b>Arsip</b></td><td>Salinan satu tahun ajaran (tagihan, pembayaran, beasiswa, anggaran) di Google Drive</td><td>file per arsip</td></tr></tbody></table>
<p>Aplikasi hanya memuat data unit yang sedang dibuka. Dashboard Yayasan membaca ringkasan yang dihitung di server, sehingga tetap ringan meskipun data bertambah setiap bulan.</p>
<h3>Pengelolaan keuangan: per unit</h3>
<div class="g2"><div class="kartu"><b>Setiap unit</b><p>Kas/rekening sendiri; buku besar, arus kas, laba rugi, neraca, dan anggaran dibuat per unit.</p></div>
<div class="kartu"><b>Yayasan</b><p>Menerima rekap semua unit di Dashboard Yayasan dan bisa membuka laporan unit mana pun.</p></div></div>
<div class="note"><b>Bisa disesuaikan:</b> bila yayasan memakai rekening terpusat, akun penerima di tiap unit cukup diarahkan ke rekening yayasan saat implementasi.</div>`);
  B('Tahapan Pengembangan', `${[['Fondasi multi-unit', 'Konfigurasi unit, pemilih unit, hak akses per unit, akun Admin Yayasan &amp; Admin Unit.'],
    ['Dashboard Yayasan', 'Kartu ringkasan, grafik tagihan vs terbayar, tren pemasukan, ringkasan per unit, unduh Excel.'],
    ['Master Siswa &amp; keluarga', 'Lanjut jenjang, diskon saudara, Data Keluarga, bayar sekaligus lintas unit.'],
    ['Sisi orang tua &amp; keuangan lanjutan', 'Halaman orang tua yang aman, konfirmasi transfer, pengingat WA keluarga, beasiswa lanjutan, tabungan, kegiatan &amp; layanan, anggaran, arsip tahun ajaran.']]
    .map(([j, p], i) => `<div class="tahap ok"><div class="n">${i + 1}</div><div><b>${j}</b><p>${p}</p></div><div class="w">Selesai</div></div>`).join('')}
<div class="tahap"><div class="n">5</div><div><b>Penerapan di yayasan</b><p>Penyesuaian unit, tarif &amp; pola keuangan, migrasi data dari Excel, pelatihan admin, pendampingan bulan pertama.</p></div><div class="w">Saat implementasi</div></div>
<p class="kecilabu" style="margin-top:6mm">Seluruh angka, nama siswa, dan nama yayasan pada dokumen ini adalah data contoh fiktif untuk keperluan ilustrasi.</p>`);
  const toc = bab.map(([j], i) => `<li><b>${i + 1}</b>${j}</li>`).join('');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Konsep Platform SPP Yayasan</title><style>@page{size:A4;margin:15mm 15mm 16mm;${kaki('Konsep Platform SPP Yayasan')}}@page:first{@bottom-center{content:none}}${CSS}</style></head><body>
<div class="cover"><div><span class="badge">Konsep Produk</span></div>
<div style="align-self:center"><h1>Platform SPP<br><span>Yayasan</span></h1><div class="lead">Satu aplikasi untuk TK, SD, SMP &amp; SMA. Data tiap unit tetap terpisah, rekap yayasan otomatis.</div>${unitBadges}</div>
<div><div class="eyebrow" style="margin-bottom:3mm">ISI DOKUMEN</div><ol>${toc}</ol><div class="kecil">Versi aplikasi ${VERSI} · ${tanggalIndonesia()} · Tampilan memakai data contoh fiktif.</div></div></div>
${bab.map(([j, isi], i) => nsec(i + 1, j, isi)).join('\n')}
</body></html>`;
}

// ================================================================ PENAWARAN
function penawaran() {
  const fiturUnit = [['Pembayaran &amp; kwitansi', 'Catat tunai/transfer/QRIS, cetak kwitansi atau kirim sebagai gambar.'], ['Penerbitan tagihan', 'Tarif per kelas, SPP bulanan, biaya lain yang bisa dicicil, kegiatan &amp; layanan pilihan.'],
    ['Rekap tunggakan', 'Lama keterlambatan, daftar wajib lunas, laporan wali kelas, pemutihan.'], ['Beasiswa &amp; keringanan', 'Potongan persen/rupiah otomatis, persetujuan, kuota, sumber dana, laporan donatur.'],
    ['Laporan keuangan', 'Buku besar, arus kas, laba rugi, neraca, anggaran &amp; realisasi.'], ['Data siswa &amp; kelas', 'Input manual atau upload Excel, rombel, kenaikan kelas, kartu SPP.'],
    ['Tabungan siswa', 'Setor, tarik, saldo, dan buku tabungan yang bisa dicetak.'], ['Hak akses &amp; riwayat', 'Menu per jabatan; setiap perubahan data tercatat: siapa, kapan, apa.']];
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Penawaran Aplikasi SPP Yayasan</title><style>@page{size:A4;margin:15mm 15mm 16mm;${kaki('Penawaran Aplikasi SPP Yayasan · Jundezain')}}@page:first{@bottom-center{content:none}}${CSS}</style></head><body>
<div class="cover"><div class="eyebrow">JUNDEZAIN · PENAWARAN</div>
<div style="align-self:center"><h1>Aplikasi SPP<br><span>Yayasan</span></h1><div class="lead">Kelola pembayaran sekolah TK, SD, SMP &amp; SMA dalam satu platform: rekap yayasan otomatis, orang tua bisa cek tagihan dari HP, pengingat WhatsApp cukup sekali klik.</div>${unitBadges}</div>
<div class="kepada"><div><span>Ditujukan kepada</span><i></i></div><div style="text-align:right"><span>Tanggal</span>${tanggalIndonesia()}</div></div></div>
${sec('LATAR BELAKANG', 'Tantangan yang sering dihadapi yayasan', `<p class="lead">Yayasan dengan beberapa jenjang sekolah biasanya mengelola keuangan siswa di banyak tempat sekaligus: buku kas tiap unit, file Excel bendahara, dan kwitansi tulis tangan.</p>
<div class="g2"><div class="kartu merah"><b>Rekap yayasan memakan waktu</b><p>Laporan TK, SD, SMP, dan SMA dikumpulkan dan dijumlahkan manual setiap bulan.</p></div>
<div class="kartu merah"><b>Tunggakan baru ketahuan belakangan</b><p>Siswa yang menunggak tidak terpantau sampai menumpuk di akhir semester.</p></div>
<div class="kartu merah"><b>Data siswa diinput berulang</b><p>Anak lulus TK lalu masuk SD di yayasan yang sama tetap didaftarkan ulang dari nol.</p></div>
<div class="kartu merah"><b>Orang tua sering bertanya</b><p>"Sudah bayar bulan apa saja?" dijawab satu per satu; bukti transfer tercecer di chat.</p></div></div>
<div class="solusi"><b>Solusi kami</b>Satu aplikasi SPP untuk seluruh unit yayasan. Setiap sekolah mengelola datanya sendiri, pengurus yayasan melihat rekap semua unit secara langsung, dan orang tua bisa mengecek serta mengonfirmasi pembayaran sendiri dari HP.</div>`)}
${sec('GAMBARAN SOLUSI', 'Satu platform untuk seluruh unit', `<div class="dg">${diagram()}</div>
<div class="g3"><div class="kartu"><b>Admin Yayasan</b><p>Melihat semua unit dan rekap keuangan yayasan dalam satu layar.</p></div><div class="kartu"><b>Admin tiap sekolah</b><p>TK, SD, SMP, SMA bekerja di unitnya masing-masing, tidak saling melihat data.</p></div><div class="kartu"><b>Data tetap milik yayasan</b><p>Tersimpan di Google Sheets &amp; Drive yayasan sendiri, bisa diunduh kapan saja.</p></div></div>`)}
${sec('UNTUK PENGURUS YAYASAN', 'Dashboard Yayasan', `${img('dashboard-yayasan', 'Contoh tampilan Dashboard Yayasan (data ilustrasi)', 'sedang')}
<ul class="cek"><li>Total siswa, pemasukan, tagihan, dan tunggakan seluruh unit dalam satu layar</li><li>Tingkat kepatuhan bayar antar unit: unit yang tertinggal langsung terlihat</li><li>Tren pemasukan 6 bulan terakhir per unit; rekap siap diunduh ke Excel</li></ul>
<h3>Master Siswa Yayasan</h3>${img('master-siswa', 'Satu data siswa dari TK sampai SMA: lanjut jenjang tanpa input ulang, diskon saudara otomatis', 'kecil')}`)}
${sec('UNTUK ADMIN UNIT', 'Fitur untuk setiap sekolah', `${img('tagihan', 'Contoh tampilan Tagihan &amp; Biaya di tingkat unit (data ilustrasi)')}
<div class="g2">${fiturUnit.map(([j, p]) => `<div class="garis"><b>${j}</b><p>${p}</p></div>`).join('')}</div>`)}
${sec('KELUARGA &amp; ORANG TUA', 'Satu keluarga, satu tagihan, satu pengingat', `<div class="g2" style="grid-template-columns:62mm 1fr;align-items:start">${img('orang-tua', 'Halaman orang tua di HP', 'hp')}
<div><ul class="cek"><li><b>Cek tagihan dari HP</b> tanpa akun: cukup NIK orang tua + tanggal lahir anak; semua anak di unit mana pun tampil sekaligus.</li>
<li><b>Konfirmasi transfer</b> dengan foto bukti; bendahara klik Terima, pembayaran tercatat otomatis.</li>
<li><b>Ajukan beasiswa</b> langsung dari HP, disetujui Kepala Sekolah di aplikasi.</li>
<li><b>Bayar sekaligus</b> untuk semua anak lintas unit, dengan satu kwitansi gabungan.</li>
<li><b>Pengingat WhatsApp sekali klik</b> dari nomor sekolah sendiri: pesan tagihan sudah terisi, kakak-adik digabung satu pesan.</li></ul></div></div>`)}
${sec('KENAPA AMAN', 'Keamanan, kepemilikan data &amp; kemudahan', `<div class="g2"><div class="kartu"><b>Data milik yayasan</b><p>Seluruh data disimpan di Google Sheets &amp; Drive akun yayasan, bukan di server kami. Bebas diunduh, dicadangkan, atau dipindahkan.</p></div>
<div class="kartu"><b>Hak akses berlapis</b><p>Admin unit hanya bisa membuka unitnya. Menu dan tab diatur per jabatan.</p></div>
<div class="kartu"><b>Halaman orang tua yang aman</b><p>Pencocokan NIK + tanggal lahir dilakukan di server; HP orang tua hanya menerima data keluarganya. Percobaan salah berulang dikunci sementara.</p></div>
<div class="kartu"><b>Tercatat &amp; bisa ditelusuri</b><p>Log aktivitas mencatat setiap tambah, ubah, dan hapus data beserta pelakunya.</p></div>
<div class="kartu"><b>Tanpa instalasi</b><p>Dibuka lewat browser di laptop, tablet, maupun HP. Dilengkapi tur aplikasi dan buku panduan PDF.</p></div>
<div class="kartu"><b>Arsip tahun ajaran</b><p>Data tiap tahun ajaran bisa disalin ke file arsip terpisah tanpa mengganggu saldo dan laporan.</p></div></div>`)}
${sec('PROSES KERJA', 'Tahapan implementasi', `${[['Konsultasi &amp; konfigurasi', 'Menyesuaikan unit, kelas, tarif, beasiswa, dan pola pengelolaan keuangan yayasan.', 'Minggu 1'], ['Migrasi data', 'Memindahkan data siswa, orang tua, dan saldo tunggakan dari Excel atau catatan lama.', 'Minggu 2'], ['Pelatihan', 'Pelatihan admin yayasan dan admin tiap unit, disertai buku panduan.', 'Minggu 3'], ['Mulai digunakan', 'Aktivasi halaman orang tua &amp; pengingat WhatsApp, pendampingan di bulan pertama.', 'Minggu 4']]
    .map(([j, p, w], i) => `<div class="tahap"><div class="n">${i + 1}</div><div><b>${j}</b><p>${p}</p></div><div class="w">${w}</div></div>`).join('')}
<p class="kecilabu">Jadwal di atas adalah perkiraan dan dapat disesuaikan dengan jumlah unit, jumlah siswa, dan kesiapan data yayasan.</p>`)}
${sec('PENAWARAN HARGA', 'Investasi', `<table class="t"><thead><tr><th style="width:52mm">Komponen</th><th>Keterangan</th><th style="width:42mm;text-align:right">Biaya</th></tr></thead><tbody>
<tr><td><b>Pembuatan &amp; konfigurasi platform</b></td><td>Aplikasi multi-unit TK, SD, SMP, SMA, Dashboard Yayasan, Master Siswa &amp; Data Keluarga, halaman orang tua, penyesuaian tarif &amp; kelas</td><td class="rp">Rp <i></i></td></tr>
<tr><td><b>Migrasi data awal</b></td><td>Impor data siswa, orang tua, dan saldo tunggakan awal seluruh unit</td><td class="rp">Rp <i></i></td></tr>
<tr><td><b>Pelatihan &amp; pendampingan</b></td><td>Pelatihan admin yayasan &amp; admin unit, pendampingan bulan pertama</td><td class="rp">Rp <i></i></td></tr>
<tr class="tot"><td>Total investasi awal</td><td></td><td class="rp">Rp <i></i></td></tr>
<tr><td><b>Pemeliharaan (opsional)</b></td><td>Bantuan teknis, perbaikan, dan pembaruan fitur</td><td class="rp">Rp <i style="width:22mm"></i> / bln</td></tr></tbody></table>
<h3>Ketentuan</h3><ul><li>Pembayaran: ...... % di muka, sisanya setelah aplikasi mulai digunakan.</li><li>Garansi perbaikan kesalahan aplikasi selama ...... bulan sejak serah terima.</li><li>Penawaran berlaku 30 hari sejak tanggal dokumen.</li>
<li>Tidak ada biaya server bulanan: data disimpan di Google Drive milik yayasan.</li><li>Pengingat WhatsApp dikirim dari nomor WhatsApp sekolah sendiri, tanpa biaya layanan tambahan.</li></ul>`)}
<section><div class="tutup"><div><div class="eyebrow">COBA LANGSUNG</div><h2 style="color:#fff;font-size:24pt;margin:3mm 0">Lihat demonya sekarang</h2><p style="opacity:.9">Silakan mencoba versi demo aplikasi kami, tanpa perlu mendaftar. Demo sudah berisi empat unit (TK, SD, SMP, SMA) dan Dashboard Yayasan.</p>
<div class="demo"><div><span>Alamat demo</span><b>${DEMO}</b></div><div><span>Username</span><b>demo</b></div><div><span>Password</span><b>123456</b></div></div>
<div class="akun">Akun admin per unit: <code>demo-tk</code><code>demo-sd</code><code>demo-smp</code><code>demo-sma</code> (password sama). Halaman orang tua: tautan "Orang tua / wali murid? Cek tagihan di sini" di halaman masuk.</div></div>
<div></div>
<div class="kontak"><b>Hubungi kami</b>Jundezain<br>jundezain.my.id<br>WhatsApp: <i></i><br>Email: <i></i></div></div></section>
</body></html>`;
}

for (const [nama, buat, judul] of [['konsep.html', konsep, 'Konsep Platform SPP Yayasan'], ['penawaran.html', penawaran, 'Penawaran Aplikasi SPP Yayasan']]) {
  const pdf = tulisDanCetak(DIR, nama, buat(), path.join(DIR, 'hasil', judul + '.pdf'), hanyaHtml);
  console.log('OK  ' + (pdf ? 'hasil/' + path.basename(pdf) : 'html/' + nama));
}
