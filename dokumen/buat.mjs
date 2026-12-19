// Pembuat dokumen penjualan per unit (pengganti gen.py, diag.py, comp.py, buat-pdf.cjs).
// Tidak butuh Python maupun paket npm: HTML ditulis Node, PDF dicetak Microsoft Edge (headless).
//   node buat.mjs              -> semua unit (TK, SD, SMP, SMA), dua dokumen per unit
//   node buat.mjs sd smp       -> unit tertentu saja
//   node buat.mjs --html       -> hanya HTML (tanpa PDF)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PROFIL, T, daftarFitur, catatanDemo } from './fitur.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const HASIL = path.join(DIR, 'hasil');
const HTML_DIR = path.join(DIR, 'html');

// ---------------------------------------------------------------- diagram SVG
const G = '#123D22', G2 = '#1C7A3C', GOLD = '#F0B429', SOFT = '#EEF6F0', LINE = '#8a978e', RED = '#C0392B';
const esc = (t) => String(t).replace(/&/g, '&amp;');
function box(x, y, w, h, title, sub = '', o = {}) {
  const { fill = '#fff', stroke = '#cfdcd2', tc = G, sc = '#5b6b60', r = 10, sw = 1.2, ts = 13, ss = 10.5, bold = true, num = null, numfill = G } = o;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const cy = y + h / 2 - (sub ? 8 : 0);
  let tx = x + w / 2;
  if (num !== null) {
    s += `<circle cx="${x + 16}" cy="${y + h / 2}" r="10" fill="${numfill}"/><text x="${x + 16}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${numfill === G ? GOLD : '#fff'}">${num}</text>`;
    tx = x + 30 + (w - 30) / 2;
  }
  s += `<text x="${tx}" y="${cy + 4.5}" text-anchor="middle" font-size="${ts}" font-weight="${bold ? 800 : 600}" fill="${tc}">${esc(title)}</text>`;
  if (sub) sub.split('\n').forEach((l, i) => { s += `<text x="${tx}" y="${cy + 20 + i * 13}" text-anchor="middle" font-size="${ss}" fill="${sc}">${esc(l)}</text>`; });
  return s;
}
function arrow(pts, color = LINE, w = 1.6, dash = null, head = true) {
  const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}${head ? ' marker-end="url(#ah)"' : ''} stroke-linejoin="round"/>`;
}
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Segoe UI, Arial, sans-serif"><defs><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="context-stroke"/></marker></defs>${body}</svg>`;
const label = (x, y, t, size = 10, color = '#5b6b60', anchor = 'middle', weight = 600) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(t)}</text>`;

function struktur(u) {
  let b = box(150, 10, 400, 70, 'APLIKASI SPP YAYASAN', 'Admin Yayasan · Dashboard Yayasan · Master Siswa\nAkun & Hak Akses · Laporan Konsolidasi', { fill: G, stroke: G, tc: GOLD, sc: '#d7e8dc', ts: 16 });
  const xs = [20, 190, 360, 530], units = Object.values(PROFIL);
  xs.forEach(x => { b += arrow([[350, 80], [350, 100], [x + 75, 100], [x + 75, 126]], G2, 1.6); });
  let cxAktif = 265;
  xs.forEach((x, i) => {
    const p = units[i], hl = p.kode === u.kode;
    if (hl) cxAktif = x + 75;
    b += box(x, 128, 150, 62, `Unit ${p.kode}`, hl ? 'dibahas di dokumen ini' : 'dokumen tersendiri', { fill: hl ? p.warna : '#fff', stroke: p.warna, tc: hl ? '#fff' : p.warna, sc: hl ? '#fde3df' : '#7b877f', sw: hl ? 2.4 : 1.6, ts: 14 });
  });
  b += `<rect x="20" y="222" width="660" height="128" rx="14" fill="#FBF3F2" stroke="${u.warna}" stroke-width="1.2" stroke-dasharray="5 4"/>`;
  b += label(36, 242, `ISI UNIT ${u.kode}`, 10.5, u.warna, 'start', 800);
  b += arrow([[cxAktif, 190], [cxAktif, 222]], u.warna, 1.6, null, false);
  const mods = [['1', 'Data Siswa'], ['2', 'Data Guru'], ['3', 'Data Orang Tua'], ['4', 'Data Keuangan'], ['5', 'Beasiswa']];
  [34, 164, 294, 424, 554].forEach((x, i) => { b += box(x, 256, 118, 52, mods[i][1], '', { stroke: '#e7c3bd', ts: 10.8, num: mods[i][0] }); });
  b += label(350, 334, 'Setiap modul diuraikan pada tabel fitur 1 – 5 di halaman berikutnya', 10, '#7b877f');
  b += box(150, 378, 190, 58, `Google Sheets Unit ${u.kode}`, 'Data Induk + Keuangan', { fill: SOFT, stroke: '#c5dccb', ts: 12 });
  b += box(380, 378, 190, 58, 'Rekap ke Yayasan', 'otomatis, tanpa kirim manual', { fill: SOFT, stroke: '#c5dccb', ts: 12 });
  b += arrow([[245, 350], [245, 376]], G2);
  b += arrow([[340, 407], [378, 407]], G2);
  b += arrow([[570, 407], [693, 407], [693, 45], [552, 45]], G2, 1.6, '6 4');
  b += label(475, 452, '↑ dilaporkan ke Aplikasi Yayasan', 9.5, G2, 'middle', 700);
  return svg(700, 462, b);
}

function nbox(x, y, w, h, num, t, sub, col, fill = '#fff') {
  let b = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}" stroke="#cfdcd2" stroke-width="1.2"/>`;
  b += `<circle cx="${x + 12}" cy="${y}" r="10" fill="${col}" stroke="#fff" stroke-width="2"/><text x="${x + 12}" y="${y + 3.8}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff">${num}</text>`;
  b += label(x + w / 2, y + h / 2 + (sub ? -2 : 4), t, 11, G, 'middle', 800);
  if (sub) b += label(x + w / 2, y + h / 2 + 13, sub, 9.2, '#5b6b60', 'middle', 500);
  return b;
}
const bar = (y, txt, sub, col) => `<rect x="0" y="${y}" width="700" height="28" rx="8" fill="${col}"/>` + label(14, y + 18.5, txt, 11.5, '#fff', 'start', 800) + label(686, y + 18.5, sub, 9.5, '#e8f1ea', 'end', 600);

function workflow(u) {
  let b = bar(0, 'A.  PERSIAPAN AWAL', 'sekali setiap awal tahun ajaran', G);
  const A = [['1', 'Profil sekolah', '& tahun ajaran'], ['2', 'Kelas & rombel', '& wali kelas'], ['3', 'Data siswa', '& orang tua'], ['4', 'Tarif biaya', 'SPP & biaya lain'], ['5', 'Beasiswa', 'penerima & potongan']];
  let w = 124, gap = 20, y = 46;
  A.forEach(([n, t, s], i) => { const x = i * (w + gap); b += nbox(x, y, w, 54, n, t, s, G); if (i < 4) b += arrow([[x + w, y + 27], [x + w + gap - 2, y + 27]], G); });
  b += arrow([[350, 100], [350, 122]], G2, 1.8);
  b += bar(126, 'B.  SIKLUS BULANAN', 'diulang setiap bulan', G2);
  y = 172; w = 104;
  [[0, '6', 'Terbitkan', 'tagihan bulan ini'], [118, '7', 'Orang tua', 'membayar'], [236, '8', 'Catat bayar', '+ kwitansi']].forEach(([x, n, t, s]) => { b += nbox(x, y, w, 54, n, t, s, G2); });
  b += arrow([[104, y + 27], [116, y + 27]], G2) + arrow([[222, y + 27], [234, y + 27]], G2);
  const dcx = 409;
  b += `<polygon points="${dcx},${y - 4} ${dcx + 55},${y + 27} ${dcx},${y + 58} ${dcx - 55},${y + 27}" fill="#FFF7E0" stroke="${GOLD}" stroke-width="1.6"/>`;
  b += label(dcx, y + 25, 'Lunas?', 11, G, 'middle', 800) + label(dcx, y + 38, 'cek tunggakan', 8.5, '#7b5a10', 'middle', 600);
  b += arrow([[340, y + 27], [352, y + 27]], G2);
  const x9 = 478, x10 = 596;
  b += nbox(x9, y, w, 54, '9', 'Laporan', 'bulanan', G2) + nbox(x10, y, w, 54, '10', 'Rekap ke', 'Yayasan', G2, SOFT);
  b += arrow([[dcx + 55, y + 27], [x9 - 2, y + 27]], G2) + label(dcx + 62, y + 19, 'Ya', 9, G2, 'middle', 800);
  b += arrow([[x9 + w, y + 27], [x10 - 2, y + 27]], G2);
  const py = y + 82;
  b += arrow([[dcx, y + 58], [dcx, py - 2]], RED) + label(dcx + 6, y + 72, 'Tidak', 9.5, RED, 'start', 800);
  b += `<rect x="${dcx - 62}" y="${py}" width="124" height="40" rx="9" fill="#FBE9E7" stroke="#e7b3ab" stroke-width="1.2"/>`;
  b += label(dcx, py + 17, 'Pengingat WhatsApp', 9.8, RED, 'middle', 800) + label(dcx, py + 31, 'ke orang tua', 9, '#8a3a2e', 'middle', 500);
  b += arrow([[dcx - 62, py + 20], [170, py + 20], [170, y + 56]], RED);
  const ly = py + 60;
  b += arrow([[x10 + 52, y + 54], [x10 + 52, ly], [52, ly], [52, y + 56]], G2, 1.4, '5 4');
  b += label(300, ly + 14, '↻ kembali ke langkah 6 pada bulan berikutnya', 9.5, G2, 'middle', 700);
  const cy = ly + 30;
  b += arrow([[350, ly + 18], [350, cy - 2]], '#B9790E', 1.8);
  b += bar(cy, 'C.  AKHIR TAHUN AJARAN', 'tutup tahun & siapkan tahun berikutnya', '#B9790E');
  const C = [['11', 'Kenaikan kelas', u.naik], ['12', `Kelulusan ${u.akhir}`, u.lanjut ? `lanjut ke ${u.lanjut} yayasan` : 'data alumni tersimpan'], ['13', 'Laporan tahunan', 'laba rugi, neraca, arus kas'], ['14', 'Tahun ajaran baru', 'kembali ke tahap A']];
  w = 160; gap = 20; y = cy + 46;
  C.forEach(([n, t, s], i) => { const x = i * (w + gap); b += nbox(x, y, w, 54, n, t, s, '#B9790E'); if (i < 3) b += arrow([[x + w, y + 27], [x + w + gap - 2, y + 27]], '#B9790E'); });
  return svg(700, y + 62, b);
}

function swim() {
  const lanes = [['Orang Tua', '#FDF0E4', '#E07B24'], ['Kasir / Bendahara', '#FBE9E7', RED], ['Aplikasi', '#EEF6F0', G2], ['Yayasan', '#EEF1F3', '#5F6B73']];
  let b = ''; const LH = 86, top = 4, lw = 100;
  lanes.forEach(([n, bg, c], i) => {
    const y = top + i * LH;
    b += `<rect x="0" y="${y}" width="700" height="${LH - 6}" rx="8" fill="${bg}"/><rect x="0" y="${y}" width="${lw}" height="${LH - 6}" rx="8" fill="${c}"/>`;
    const parts = n.split(' / ');
    parts.forEach((pt, j) => { b += label(lw / 2, y + (LH - 6) / 2 + 4 + (j - (parts.length - 1) / 2) * 14, pt + (j < parts.length - 1 ? ' /' : ''), 11, '#fff', 'middle', 800); });
  });
  const W = 88, H = 52, X0 = 110, DX = 98, it = {};
  const B = (k, col, lane, t, s) => { const x = X0 + col * DX, y = top + lane * LH + 14; it[k] = [x, y]; return box(x, y, W, H, t, s, { ts: 10, ss: 8.6, sw: 1.1 }); };
  b += B('a', 0, 0, 'Terima tagihan', '+ pengingat WA') + B('b', 1, 0, 'Bayar', 'tunai / transfer') + B('c', 2, 1, 'Cari siswa', 'nama / NISN') + B('d', 3, 1, 'Catat', 'pembayaran');
  b += B('e', 4, 2, 'Hitung sisa', '& tunggakan') + B('f', 5, 2, 'Buat kwitansi', 'cetak / gambar') + B('g', 5, 0, 'Terima kwitansi', 'bukti bayar') + B('h', 5, 3, 'Dashboard', 'terupdate');
  const R = k => [it[k][0] + W, it[k][1] + H / 2], L = k => [it[k][0], it[k][1] + H / 2], Tp = k => [it[k][0] + W / 2, it[k][1]], Bo = k => [it[k][0] + W / 2, it[k][1] + H];
  const A = pts => arrow(pts, '#6f7d74', 1.5);
  b += A([R('a'), [L('b')[0] - 2, L('b')[1]]]);
  b += A([R('b'), [R('b')[0] + 3, R('b')[1]], [R('b')[0] + 3, L('c')[1]], [L('c')[0] - 2, L('c')[1]]]);
  b += A([R('c'), [L('d')[0] - 2, L('d')[1]]]);
  b += A([R('d'), [R('d')[0] + 3, R('d')[1]], [R('d')[0] + 3, L('e')[1]], [L('e')[0] - 2, L('e')[1]]]);
  b += A([R('e'), [L('f')[0] - 2, L('f')[1]]]);
  b += A([Tp('f'), [Bo('g')[0], Bo('g')[1] + 2]]);
  b += A([Bo('f'), [Tp('h')[0], Tp('h')[1] - 2]]);
  return svg(700, top + 4 * LH, b);
}

// ---------------------------------------------------------------- dokumen Rincian Fitur
const kaki = (teks) => `@bottom-center{content:"${teks} · " counter(page) "/" counter(pages);font-size:7.5px;color:#8a978e;font-family:Arial}`;
const CSS_FITUR = `*{box-sizing:border-box}
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#1f2d24;font-size:9.6pt;line-height:1.5;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cover{height:267mm;background:#123D22;color:#fff;border-radius:6mm;padding:20mm 17mm;display:grid;grid-template-rows:auto 1fr auto;page-break-after:always;position:relative;overflow:hidden}
.cover:before{content:"";position:absolute;right:-40mm;top:-40mm;width:120mm;height:120mm;border-radius:50%;background:#1C7A3C;opacity:.55}
.cover:after{content:"";position:absolute;right:20mm;bottom:-30mm;width:70mm;height:70mm;border-radius:50%;background:#F0B429;opacity:.18}
.cover .top{position:relative;z-index:1;font-weight:800;letter-spacing:.12em;color:#F0B429;font-size:10pt}
.cover .mid{position:relative;z-index:1;align-self:center}
.cover .unit{display:inline-block;color:#fff;font-weight:800;font-size:15pt;padding:2mm 6mm;border-radius:3mm;margin-bottom:6mm}
.cover h1{font-size:36pt;line-height:1.05;margin:0 0 5mm}.cover h1 span{color:#F0B429}
.cover .lead{font-size:12.5pt;opacity:.9;max-width:130mm}
.cover .stats{display:flex;gap:4mm;margin-top:10mm}.cover .stats div{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);border-radius:3mm;padding:4mm 6mm}
.cover .stats b{display:block;font-size:20pt;color:#F0B429}.cover .stats small{font-size:9pt;opacity:.85}
.cover ol{position:relative;z-index:1;list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:2.5mm 8mm}
.cover li{display:flex;align-items:center;gap:3mm;font-size:10.5pt}.cover li b{width:8mm;height:8mm;border-radius:50%;background:#F0B429;color:#123D22;display:grid;place-items:center;font-size:10pt}
.cover li i{margin-left:auto;font-style:normal;opacity:.65;font-size:9pt}
.legend{display:flex;gap:6mm;align-items:center;margin:0 0 5mm;font-size:9pt;color:#5b6b60}
section{margin-top:9mm}section.br{page-break-before:always;margin-top:0}.sh{page-break-after:avoid}.mini{page-break-after:avoid}
.sh{display:flex;align-items:center;gap:5mm;background:#EEF6F0;border-radius:4mm;padding:4mm 6mm;margin-bottom:3mm}
.num{width:14mm;height:14mm;flex-shrink:0;border-radius:3.5mm;background:#123D22;color:#F0B429;display:grid;place-items:center;font-size:20pt;font-weight:800}
.sh h2{margin:0;font-size:18pt;color:#123D22}.sh p{margin:1mm 0 0;color:#4a5a50;font-size:10pt}
.ico{margin-left:auto;font-size:24pt}
.mini{font-size:8.5pt;color:#6b7a70;margin:0 0 3mm 1mm}
h3{display:flex;align-items:center;gap:3mm;font-size:12pt;color:#123D22;margin:6mm 0 2.5mm;page-break-after:avoid}
h3 span{background:#F0B429;color:#123D22;border-radius:2mm;padding:.5mm 2.5mm;font-size:10pt}
table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #d5e2d8;border-radius:3mm;overflow:hidden;margin-bottom:2mm}
thead th{background:#123D22;color:#fff;text-align:left;padding:2.6mm 3mm;font-size:8.8pt;font-weight:700}
tbody td{padding:2.1mm 3mm;border-top:1px solid #e4ece6;vertical-align:top}
tbody tr:nth-child(even) td{background:#F8FBF8}
tr{page-break-inside:avoid}
td.no,th.no{width:13mm;text-align:center}td.no span{display:inline-block;min-width:9mm;background:#EEF6F0;color:#123D22;font-weight:800;border-radius:2mm;padding:.4mm 1.5mm;font-size:8.6pt}
td.f,th.f{width:48mm}td.f{font-weight:700;color:#123D22}
td.st,th.st{width:27mm;text-align:center}
.b{display:inline-block;font-size:7.8pt;font-weight:800;padding:.8mm 2.5mm;border-radius:10mm;white-space:nowrap}
.b.t{background:#DDF0E2;color:#1C7A3C}.b.p{background:#FCEFC7;color:#8a5b00}
.dpage{page-break-before:always}.dpage.first{page-break-before:auto}
.dpage .sh{margin-bottom:4mm}.dg{border:1px solid #d5e2d8;border-radius:4mm;padding:5mm;background:#fff}.dg svg{width:100%;height:auto;display:block}
.note{background:#FFF7E0;border-left:3px solid #F0B429;border-radius:2mm;padding:3mm 4mm;font-size:9.3pt;color:#4a3a10;margin-top:4mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:4mm}.two div{border:1px solid #d5e2d8;border-radius:3mm;padding:3.5mm 4mm;font-size:9.2pt}
.two h4{margin:0 0 2mm;color:#123D22;font-size:10.5pt}.two ul{margin:0;padding-left:4.5mm}.two li{margin:.8mm 0}
.steps{display:grid;grid-template-columns:1fr 1fr;gap:2mm 5mm;margin-top:4mm;font-size:9pt}.steps p{margin:0}.steps b{color:#123D22}
.end{margin-top:8mm;background:#123D22;color:#fff;border-radius:4mm;padding:6mm 7mm;display:flex;gap:6mm;align-items:center;page-break-inside:avoid}
.end b{color:#F0B429;font-size:12pt}.end p{margin:1mm 0 0;font-size:9.5pt;opacity:.9}
`;

const semuaBaris = ({ S, K, B }) => [...S.flatMap(s => s.rows), ...K.flatMap(g => g[2]), ...B.flatMap(g => g[2])];
const hitung = (rows) => [rows.filter(x => x.s === T).length, rows.filter(x => x.s !== T).length];
const badge = (s) => s === T ? '<span class="b t">Tersedia</span>' : '<span class="b p">Pengembangan</span>';
function tabel(prefix, rows) {
  return '<table><thead><tr><th class="no">No</th><th class="f">Fitur</th><th>Penjelasan</th><th class="st">Status</th></tr></thead><tbody>'
    + rows.map((x, i) => `<tr><td class="no"><span>${prefix}.${i + 1}</span></td><td class="f">${x.f}</td><td>${x.d}</td><td class="st">${badge(x.s)}</td></tr>`).join('')
    + '</tbody></table>';
}
function subsec(no, jud, desc, ico, groups) {
  const [a, b] = hitung(groups.flatMap(g => g[2]));
  let h = `<section class="br"><div class="sh"><div class="num">${no}</div><div><h2>${jud}</h2><p>${desc}</p></div><div class="ico">${ico}</div></div><div class="mini">${a} fitur tersedia · ${b} fitur pengembangan</div>`;
  for (const [l, n, g] of groups) h += `<h3><span>${no}${l}</span>${n}</h3>` + tabel(no + l, g);
  return h + '</section>';
}

function htmlFitur(u) {
  const F = daftarFitur(u), all = semuaBaris(F), [nt, np] = hitung(all);
  let secs = F.S.map(({ no, jud, desc, ico, rows }) => {
    const [a, b] = hitung(rows);
    return `<section${no === '2' ? ' class="br"' : ''}><div class="sh"><div class="num">${no}</div><div><h2>${jud}</h2><p>${desc}</p></div><div class="ico">${ico}</div></div><div class="mini">${a} fitur tersedia · ${b} fitur pengembangan</div>${tabel(no, rows)}</section>`;
  }).join('');
  secs += subsec('4', 'Data Keuangan', 'Seluruh uang masuk, biaya, dan laporan keuangan sekolah.', '💰', F.K);
  secs += subsec('5', 'Beasiswa', 'Keringanan biaya bagi siswa yang berhak — tercatat rapi dan otomatis.', '🎓', F.B);
  const bab = [['1', 'Data Siswa', F.S[0].rows.length], ['2', 'Data Guru', F.S[1].rows.length], ['3', 'Data Orang Tua', F.S[2].rows.length], ['4', 'Data Keuangan', F.K.flatMap(g => g[2]).length], ['5', 'Beasiswa', F.B.flatMap(g => g[2]).length]];
  const toc = '<li><b>A</b><span>Struktur & Alur Kerja</span><i>3 diagram</i></li>' + bab.map(([n, j, c]) => `<li><b>${n}</b><span>${j}</span><i>${c} fitur</i></li>`).join('');
  const lain = Object.values(PROFIL).filter(p => p.kode !== u.kode).map(p => p.kode).join(', ').replace(/, ([^,]*)$/, ', dan $1');
  const judul = `Rincian Fitur Aplikasi SPP - Unit ${u.kode}`;
  const pages = `<div class="dpage first"><div class="sh"><div class="num">A1</div><div><h2>Posisi Unit ${u.kode} dalam Aplikasi Yayasan</h2><p>Yayasan menjadi simpul utama; setiap sekolah adalah sub-pengelolaan di dalamnya</p></div><div class="ico">🏛️</div></div>
<div class="dg">${struktur(u)}</div>
<div class="two"><div><h4>Sama di semua unit (TK · SD · SMP · SMA)</h4><ul><li>Lima modul: Siswa, Guru, Orang Tua, Keuangan, Beasiswa</li><li>Cara catat pembayaran, kwitansi, dan pengingat</li><li>Format laporan sehingga mudah direkap yayasan</li><li>Satu login; akses dibatasi sesuai unit</li></ul></div>
<div><h4>Bisa berbeda per unit</h4><ul><li>Jenis &amp; besaran biaya (mis. uang kegiatan TK, praktikum SMA)</li><li>Tingkat kelas: TK A–B, SD 1–6, SMP 7–9, SMA 10–12</li><li>Aturan beasiswa &amp; potongan</li><li>Admin/kasir masing-masing sekolah</li></ul></div></div>
<div class="note"><b>Catatan:</b> dokumen ini menguraikan Unit ${u.kode} (${u.tingkat}). Unit ${lain} memakai struktur dan alur yang sama, dengan dokumen rincian masing-masing.</div></div>
<div class="dpage"><div class="sh"><div class="num">A2</div><div><h2>Alur Kerja Unit ${u.kode} dalam Satu Tahun</h2><p>Dari persiapan awal, siklus bulanan, sampai tutup tahun ajaran</p></div><div class="ico">🔄</div></div>
<div class="dg">${workflow(u)}</div>
<div class="note"><b>Ke yayasan:</b> laporan bulanan dan tahunan setiap unit langsung terbaca di Dashboard Yayasan. ${u.lanjut ? `Siswa lulus ${u.akhir} dapat diteruskan ke ${u.lanjut} milik yayasan tanpa input ulang data, beasiswanya ikut terbawa.` : 'Siswa yang masuk dari SMP yayasan sudah membawa data dan beasiswanya tanpa input ulang.'}</div></div>
<div class="dpage"><div class="sh"><div class="num">A3</div><div><h2>Alur Pembayaran SPP</h2><p>Siapa melakukan apa, dari tagihan sampai laporan yayasan</p></div><div class="ico">💳</div></div>
<div class="dg">${swim()}</div>
<div class="steps"><p><b>1. Terima tagihan.</b> Orang tua menerima tagihan bulanan, ditambah pengingat WhatsApp bila belum bayar.</p><p><b>2. Bayar.</b> Tunai di sekolah, atau transfer lalu kirim bukti lewat halaman orang tua.</p>
<p><b>3. Cari siswa.</b> Kasir mencari nama atau NISN; tagihan siswa langsung tampil.</p><p><b>4. Catat.</b> Kasir memilih bulan/biaya yang dibayar dan menyimpan.</p>
<p><b>5. Hitung sisa.</b> Aplikasi menghitung sisa tagihan dan tunggakan secara otomatis.</p><p><b>6. Kwitansi.</b> Kwitansi dicetak atau dikirim sebagai gambar ke orang tua.</p>
<p><b>7. Dashboard Yayasan.</b> Pemasukan Unit ${u.kode} langsung tercatat di rekap yayasan.</p></div></div>
`;
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${judul}</title><style>@page{size:A4;margin:14mm 13mm 16mm;${kaki(`Rincian Fitur Aplikasi SPP · Unit ${u.kode}`)}}${CSS_FITUR}</style></head><body>
<div class="cover"><div class="top">APLIKASI SPP YAYASAN · RINCIAN FITUR PER UNIT</div>
<div class="mid"><div class="unit" style="background:${u.warna}">UNIT ${u.kode}</div><h1>Fitur Aplikasi<br><span>SPP ${u.nama}</span></h1>
<div class="lead">Unit ${u.kode} adalah salah satu sub-pengelolaan sekolah di dalam Aplikasi SPP Yayasan. Data siswa, guru, orang tua, keuangan, dan beasiswa dikelola sekolah, lalu terekap otomatis ke yayasan. Unit ${lain} memakai pola yang sama.</div>
<div class="stats"><div><b>${all.length}</b><small>total fitur</small></div><div><b>${nt}</b><small>sudah tersedia</small></div><div><b>${np}</b><small>tahap pengembangan</small></div></div></div>
<ol>${toc}</ol></div>
${pages}<div class="legend" style="page-break-before:always"><span class="b t">Tersedia</span> sudah dapat digunakan &nbsp;&nbsp; <span class="b p">Pengembangan</span> disiapkan pada tahap pengembangan berikutnya</div>
${secs}
<div class="end"><div style="font-size:24pt">📞</div><div><b>Tertarik mencoba?</b><p>Hubungi kami untuk demo aplikasi dan konsultasi kebutuhan sekolah Anda. Fitur dapat disesuaikan dengan kebijakan masing-masing sekolah.</p></div></div>
</body></html>`;
}

// ---------------------------------------------------------------- dokumen Perbandingan
const CSS_BANDING = `*{box-sizing:border-box}body{font-family:Inter,"Segoe UI",sans-serif;color:#1f2a22;font-size:9.4pt;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hero{background:#123D22;color:#fff;border-radius:5mm;padding:7mm 10mm;position:relative;overflow:hidden}.hero:before{content:"";position:absolute;right:-25mm;top:-30mm;width:80mm;height:80mm;border-radius:50%;background:#1C7A3C;opacity:.6}
.hero *{position:relative}.hero .t{color:#F0B429;font-weight:800;letter-spacing:.12em;font-size:8.5pt}.hero h1{margin:2mm 0 2mm;font-size:24pt;line-height:1.1}.hero h1 span{color:#F0B429}.hero p{margin:0;opacity:.9;font-size:10pt;max-width:140mm}
.vs{display:grid;grid-template-columns:1fr auto 1fr;gap:4mm;align-items:stretch;margin:4mm 0 2mm}.vs>div{border:1px solid #d5e2d8;border-radius:4mm;padding:3.5mm 5mm}.vs .x{border:none;display:grid;place-items:center;font-weight:900;color:#B9790E;font-size:15pt;padding:0}
.vs h3{margin:0 0 1mm;font-size:12pt;color:#123D22}.vs small{color:#5b6b60}.vs .big{font-size:26pt;font-weight:900;color:#1C7A3C;line-height:1;margin-top:3mm}.vs .big em{font-size:10pt;font-style:normal;color:#5b6b60;font-weight:600}
.vs .r{background:#EEF6F0}
h2.s{font-size:13pt;color:#123D22;margin:3.5mm 0 2mm}
table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #d5e2d8;border-radius:3mm;overflow:hidden}
thead th{background:#123D22;color:#fff;text-align:left;padding:2.4mm 2.6mm;font-size:8.5pt}tbody td{padding:1.55mm 2.6mm;border-top:1px solid #e4ece6;vertical-align:middle}tr{page-break-inside:avoid}
tbody tr:nth-child(even) td{background:#F8FBF8}.c{text-align:center}
.sum td{font-size:9.6pt}.sum tr.tot td{background:#123D22!important;color:#F0B429;font-weight:800}
.bar{height:3mm;background:#F3E3E0;border-radius:2mm;overflow:hidden;display:flex;width:32mm}.bar i{background:#1C7A3C}.bar u{background:#F0B429}
.leg{display:flex;flex-wrap:wrap;gap:2mm 5mm;font-size:8.5pt;color:#5b6b60;margin:2mm 0 0}
.extra{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:2mm}.extra li{border:1px solid #d5e2d8;border-left:3px solid #1C7A3C;border-radius:2mm;padding:1.8mm 3.5mm;break-inside:avoid}.extra b{display:block;color:#123D22}.extra span{color:#5b6b60;font-size:8.8pt}
section{margin-top:4.5mm}section.first{page-break-before:always;margin-top:0}
.sh{display:flex;align-items:center;gap:4mm;background:#EEF6F0;border-radius:3mm;padding:3mm 5mm;margin-bottom:2.5mm;page-break-after:avoid}.num{width:10mm;height:10mm;border-radius:2.5mm;background:#123D22;color:#F0B429;display:grid;place-items:center;font-weight:900;font-size:14pt}
.sh h2{margin:0;font-size:13.5pt;color:#123D22}.sh .m{font-size:8.5pt;color:#5b6b60;margin-left:2mm}.ico{margin-left:auto;font-size:16pt}
td.no,th.no{width:12mm;text-align:center}td.no span{background:#EEF6F0;border-radius:2mm;padding:.4mm 1.4mm;font-weight:800;font-size:8.2pt;color:#123D22}
td.f,th.f{width:42mm;font-weight:700;color:#123D22}td.c,th.c{width:28mm}td.k{color:#4a5a50;font-size:8.7pt}
.b{display:inline-block;font-size:7.6pt;font-weight:800;padding:.8mm 2.3mm;border-radius:10mm;white-space:nowrap}
.b.a{background:#DDF0E2;color:#1C7A3C}.b.s{background:#FCEFC7;color:#8a5b00}.b.n{background:#EEF0F1;color:#7b858b}.b.s2{background:#E3ECF9;color:#1E4FA0}.b.nw{background:#FBE3DF;color:#C0392B}
tbody tr.s td{background:#E8F0FB!important}tbody tr.s td.no{box-shadow:inset 3px 0 0 #1E4FA0}
tbody tr.n td{background:#FDECEA!important}tbody tr.n td.no{box-shadow:inset 3px 0 0 #C0392B}
.rowleg{display:inline-block;width:9mm;height:3.2mm;border-radius:1mm;vertical-align:middle;margin-right:1.5mm}
.end{margin-top:6mm;background:#FFF7E0;border-left:3px solid #F0B429;border-radius:2mm;padding:3.5mm 4.5mm;font-size:9.3pt;page-break-inside:avoid}
`;
const EXTRA = [['Dashboard Yayasan', 'Rekap seluruh unit: siswa, pemasukan, tunggakan per sekolah; langsung tampil dari data terakhir.'], ['Pindah unit & akun per unit', 'Admin yayasan bisa masuk ke TK/SD/SMP/SMA; admin sekolah hanya melihat unitnya.'], ['Profil yayasan', 'Nama, logo, dan identitas yayasan.'], ['Cek Data & Sistem', 'Memeriksa NISN kosong/kembar dan kejanggalan data keuangan.'], ['Portofolio siswa & guru', 'Ringkasan profil yang bisa dicetak.'], ['Pengaturan koneksi Google Sheets', 'Sambungkan database sekolah tanpa ubah kode.'], ['Tur aplikasi & panduan PDF', 'Panduan langkah demi langkah untuk pengguna baru.'], ['Isi data contoh', 'Satu tombol untuk mengisi data demo, cocok untuk presentasi.']];
const DB = { a: '<span class="b a">✓ Ada</span>', s: '<span class="b s">◐ Sebagian</span>', n: '<span class="b n">— Belum</span>' };
const NB = { a: '<span class="b a">✓ Sama</span>', s: '<span class="b s2">↑ Disempurnakan</span>', n: '<span class="b nw">★ Fitur baru</span>' };

function htmlBanding(u) {
  const F = daftarFitur(u), OV = catatanDemo(u);
  const groups = F.S.map(s => [s.no, s.jud, s.ico, s.rows.map((x, i) => [`${s.no}.${i + 1}`, x])]);
  for (const [no, jud, ico, G] of [['4', 'Data Keuangan', '💰', F.K], ['5', 'Beasiswa', '🎓', F.B]])
    groups.push([no, jud, ico, G.flatMap(([p, , rows]) => rows.map((x, i) => [`${no}${p}.${i + 1}`, x]))]);
  const cnt = { a: 0, s: 0, n: 0 }; let secs = '', summ = '';
  for (const [no, jud, ico, rows] of groups) {
    const c = { a: 0, s: 0, n: 0 }; let trs = '';
    for (const [num, x] of rows) {
      let [k, note] = OV[x.id] || [x.s === T ? 'a' : 'n', ''];
      if (!note) note = k === 'a' ? 'Sudah dapat dipakai di demo.' : 'Ditambahkan pada versi terbaru.';
      c[k]++; cnt[k]++;
      trs += `<tr class="${k}"><td class="no"><span>${num}</span></td><td class="f">${x.f}</td><td class="c">${DB[k]}</td><td class="c">${NB[k]}</td><td class="k">${note}</td></tr>`;
    }
    summ += `<tr><td><b>${no}</b> ${ico} ${jud}</td><td class="c">${c.a}</td><td class="c">${c.s}</td><td class="c">${c.n}</td><td class="c"><b>${rows.length}</b></td><td><div class="bar"><i style="width:${c.a / rows.length * 100}%"></i><u style="width:${c.s / rows.length * 100}%"></u></div></td></tr>`;
    secs += `<section${secs ? '' : ' class="first"'}><div class="sh"><div class="num">${no}</div><h2>${jud}</h2><div class="m">${c.a} ada · ${c.s} sebagian · ${c.n} baru</div><div class="ico">${ico}</div></div><table><thead><tr><th class="no">No</th><th class="f">Fitur</th><th class="c">Versi Demo</th><th class="c">Versi Terbaru</th><th>Keterangan</th></tr></thead><tbody>${trs}</tbody></table></section>`;
  }
  const tot = cnt.a + cnt.s + cnt.n;
  summ += `<tr class="tot"><td>Total</td><td class="c">${cnt.a}</td><td class="c">${cnt.s}</td><td class="c">${cnt.n}</td><td class="c">${tot}</td><td></td></tr>`;
  const extra = EXTRA.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Perbandingan Versi Demo vs Fitur Terbaru - Unit ${u.kode}</title><style>@page{size:A4;margin:14mm 14mm 16mm;${kaki(`Perbandingan Demo vs Fitur Terbaru · Unit ${u.kode}`)}}${CSS_BANDING}</style></head><body>
<div class="hero"><div class="t">APLIKASI SPP YAYASAN · UNIT ${u.kode}</div><h1>Versi Demo <span>vs</span> Fitur Terbaru</h1><p>Perbandingan aplikasi demo yang sudah berjalan dengan rancangan fitur terbaru Unit ${u.kode}. Status demo diperiksa langsung dari kode aplikasi demo.</p></div>
<div class="vs"><div><h3>Versi Demo</h3><small>yang sudah bisa dicoba sekarang</small><div class="big">${cnt.a}<em> / ${tot} fitur ada</em></div><small>+ ${cnt.s} fitur sebagian</small></div><div class="x">VS</div><div class="r"><h3>Versi Terbaru</h3><small>rancangan lengkap Unit ${u.kode}</small><div class="big">${tot}<em> fitur</em></div><small>${cnt.s} disempurnakan · ${cnt.n} fitur baru</small></div></div>
<h2 class="s">Ringkasan per bagian</h2>
<table class="sum"><thead><tr><th>Bagian</th><th class="c">✓ Ada di demo</th><th class="c">◐ Sebagian</th><th class="c">★ Baru</th><th class="c">Total</th><th>Kesiapan demo</th></tr></thead><tbody>${summ}</tbody></table>
<div class="leg"><span><span class="b a">✓ Ada</span> sudah bisa dipakai di demo</span><span><span class="b s">◐ Sebagian</span> ada, tapi belum selengkap rancangan</span><span><span class="b n">— Belum</span> belum ada di demo</span><span><span class="b nw">★ Fitur baru</span> hanya di versi terbaru</span></div><div class="leg"><span><span class="rowleg" style="background:#E8F0FB;box-shadow:inset 3px 0 0 #1E4FA0"></span>baris biru = disempurnakan</span><span><span class="rowleg" style="background:#FDECEA;box-shadow:inset 3px 0 0 #C0392B"></span>baris merah muda = fitur baru</span><span><span class="rowleg" style="background:#fff;border:1px solid #d5e2d8"></span>baris putih = sama dengan demo</span></div>
<h2 class="s">Sudah ada di demo, di luar daftar 5 bagian</h2>
<ul class="extra">${extra}</ul>
${secs}
<div class="end"><b>Kesimpulan:</b> fondasi Unit ${u.kode} (data siswa, guru, keuangan, dan laporan) sudah matang di versi demo. Sisi orang tua, beasiswa lanjutan, penghubung antar-unit yayasan, dan keuangan tambahan sudah berjalan; yang tersisa adalah pengingat WhatsApp terjadwal otomatis dan pembayaran tagihan keluarga sekaligus lintas unit.</div>
</body></html>`;
}

// ---------------------------------------------------------------- cetak PDF lewat Edge
function cariEdge() {
  const calon = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
  return calon.find(p => p && fs.existsSync(p));
}
function cetakPdf(browser, htmlFile, pdfFile) {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'dok-pdf-'));
  try {
    execFileSync(browser, ['--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${profil}`, '--no-pdf-header-footer', `--print-to-pdf=${pdfFile}`, pathToFileURL(htmlFile).href], { stdio: 'ignore', timeout: 120000 });
  } finally { fs.rmSync(profil, { recursive: true, force: true }); }
  if (!fs.existsSync(pdfFile)) throw new Error('PDF tidak terbentuk: ' + pdfFile);
}

const args = process.argv.slice(2);
const hanyaHtml = args.includes('--html');
const pilih = args.filter(a => !a.startsWith('--'));
const unitDipilih = pilih.length ? pilih : Object.keys(PROFIL);
fs.mkdirSync(HASIL, { recursive: true }); fs.mkdirSync(HTML_DIR, { recursive: true });
const browser = hanyaHtml ? null : cariEdge();
if (!hanyaHtml && !browser) { console.error('Microsoft Edge / Chrome tidak ditemukan. Isi EDGE_PATH atau pakai --html.'); process.exit(1); }

for (const id of unitDipilih) {
  const u = PROFIL[id];
  if (!u) { console.error('Unit tidak dikenal:', id); continue; }
  for (const [jenis, buat, nama] of [['fitur', htmlFitur, `Rincian Fitur Aplikasi SPP - Unit ${u.kode}`], ['banding', htmlBanding, `Perbandingan Demo vs Fitur Terbaru - Unit ${u.kode}`]]) {
    const htmlFile = path.join(HTML_DIR, `${jenis}-${id}.html`);
    fs.writeFileSync(htmlFile, buat(u), 'utf8');
    if (hanyaHtml) { console.log('OK  html/' + path.basename(htmlFile)); continue; }
    cetakPdf(browser, htmlFile, path.join(HASIL, nama + '.pdf'));
    console.log('OK  hasil/' + nama + '.pdf');
  }
}
