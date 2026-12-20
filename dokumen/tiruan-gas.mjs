// Tiruan Google Apps Script + Google Sheets di dalam Node, khusus untuk mengambil
// tangkapan layar dokumen. Menjalankan Code.gs & Code-Keuangan.gs ASLI dari repo di atas
// spreadsheet tiruan di memori, lalu diisi data contoh lewat fungsi aplikasi sendiri
// (isiDataContoh & lengkapiDataKeluargaContoh). Tidak ada yang dikirim ke Google.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// ---------------------------------------------------------------- spreadsheet tiruan
let nomorSs = 0;
const semuaSs = new Map();
function rangeTiruan(sheet, r, c, nr = 1, nc = 1) {
  const R = {
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => sheet._sel(r + i, c + j))),
    getValue: () => sheet._sel(r, c),
    setValues: (v) => { v.forEach((baris, i) => baris.forEach((x, j) => sheet._tulis(r + i, c + j, x))); return R; },
    setValue: (x) => { sheet._tulis(r, c, x); return R; },
  };
  return new Proxy(R, { get: (t, k) => (k in t ? t[k] : () => R) });
}
function sheetTiruan(nama) {
  const S = {
    _data: [], _nama: nama,
    _sel(r, c) { const v = this._data[r - 1]?.[c - 1]; return v === undefined || v === null ? '' : v; },
    _tulis(r, c, x) { while (this._data.length < r) this._data.push([]); this._data[r - 1][c - 1] = x; },
    getName: () => S._nama,
    getLastRow: () => S._data.length,
    getLastColumn: () => S._data.reduce((m, b) => Math.max(m, b.length), 0),
    getRange: (r, c, nr, nc) => rangeTiruan(S, r, c, nr, nc),
    getDataRange: () => rangeTiruan(S, 1, 1, Math.max(S._data.length, 1), Math.max(S.getLastColumn(), 1)),
    appendRow: (b) => { S._data.push([...b]); return S; },
    deleteRow: (r) => { S._data.splice(r - 1, 1); return S; },
  };
  return new Proxy(S, { get: (t, k) => (k in t ? t[k] : () => S) });
}
function spreadsheetTiruan(nama = 'Sheets') {
  const id = 'ss' + (++nomorSs);
  const tabs = [];
  const SS = {
    getId: () => id, getUrl: () => 'https://docs.google.com/spreadsheets/d/' + id, getName: () => nama,
    getSheetByName: (n) => tabs.find(t => t.getName() === n) || null,
    insertSheet: (n) => { const t = sheetTiruan(n); tabs.push(t); return t; },
    getSheets: () => [...tabs],
    deleteSheet: (t) => { const i = tabs.indexOf(t); if (i >= 0) tabs.splice(i, 1); },
  };
  semuaSs.set(id, SS);
  return new Proxy(SS, { get: (t, k) => (k in t ? t[k] : () => SS) });
}

// ---------------------------------------------------------------- layanan Google tiruan
function layanan(ss, panggilLuar) {
  const props = {}, cache = {}, pemicu = [];
  const tgl = (d, tz, f) => {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d);
    const g = (t) => p.find(x => x.type === t).value;
    return f.replace('yyyy', g('year')).replace('MM', g('month')).replace('dd', g('day')).replace('HH', g('hour')).replace('mm', g('minute')).replace('ss', g('second'));
  };
  const folder = { getId: () => 'folder', createFile: (b) => ({ getId: () => 'file', getUrl: () => 'https://drive.google.com/file/d/contoh', setSharing() {} }), createFolder: () => folder, addFile() {} };
  return {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: (id) => semuaSs.get(id) || ss, create: (n) => spreadsheetTiruan(n) },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, setProperties: (o) => { for (const k in o) props[k] = String(o[k]); },
      getProperties: () => ({ ...props }), deleteProperty: (k) => { delete props[k]; },
    }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ _isi: s, setMimeType() { return this; }, getContent() { return this._isi; } }) },
    Utilities: { formatDate: tgl, sleep() {}, newBlob: (b, m, n) => ({ b, m, n }), base64Decode: (s) => [...Buffer.from(s, 'base64')] },
    DriveApp: { Access: {}, Permission: {}, getFoldersByName: () => ({ hasNext: () => false }), createFolder: () => folder, getRootFolder: () => folder, getFileById: () => ({ moveTo() {} }) },
    ScriptApp: { getProjectTriggers: () => [...pemicu], deleteTrigger: (t) => { const i = pemicu.indexOf(t); if (i >= 0) pemicu.splice(i, 1); },
      newTrigger: (fn) => { const b = { timeBased: () => b, everyHours: () => b, everyMinutes: () => b, create: () => { const t = { getHandlerFunction: () => fn }; pemicu.push(t); return t; } }; return b; } },
    UrlFetchApp: { fetch: (url, opt = {}) => { const teks = panggilLuar(url, opt); return { getContentText: () => teks, getResponseCode: () => 200 }; } },
    Session: { getScriptTimeZone: () => 'Asia/Jakarta' },
    Logger: { log() {} },
  };
}

// ---------------------------------------------------------------- tiruan satu web app
function webApp(file, ss, panggilLuar, secret) {
  const ctx = { console, Date, Math, JSON, String, Number, Object, Array, isNaN, parseInt, parseFloat, Buffer, ...layanan(ss, panggilLuar) };
  vm.createContext(ctx);
  const kode = fs.readFileSync(file, 'utf8').replace(/const SECRET = '[^']*';/, `const SECRET = ${JSON.stringify(secret)};`);
  vm.runInContext(kode + '\n;this.__doGet = doGet; this.__doPost = doPost;', ctx, { filename: path.basename(file) });
  const isi = (out) => out?.getContent ? out.getContent() : JSON.stringify(out);
  return {
    get: (query) => isi(ctx.__doGet({ parameter: Object.fromEntries(new URLSearchParams(query)) })),
    post: (teks) => isi(ctx.__doPost({ parameter: {}, postData: { contents: teks } })),
  };
}

// koneksi = { master: { url, secret }, keuangan: { url, secret } } (sama dgn sheetsDefaults.js)
export function buatTiruan(root, koneksi) {
  const app = {};
  const cocok = (url) => Object.keys(koneksi).find(k => url.split('?')[0] === koneksi[k].url.split('?')[0]);
  const panggilLuar = (url, opt) => {
    if (url.includes('fonnte.com')) return JSON.stringify({ status: true, detail: 'terkirim (tiruan)' });
    const t = cocok(url);
    if (!t) return '{"ok":false,"error":"alamat tidak dikenal"}';
    return (opt.method || 'get').toLowerCase() === 'post' ? app[t].post(opt.payload) : app[t].get(url.split('?')[1] || '');
  };
  app.master = webApp(path.join(root, 'google-apps-script/Code.gs'), spreadsheetTiruan('Data Induk'), panggilLuar, koneksi.master.secret);
  app.keuangan = webApp(path.join(root, 'google-apps-script/Code-Keuangan.gs'), spreadsheetTiruan('Keuangan'), panggilLuar, koneksi.keuangan.secret);
  return {
    cocok,
    jawab(url, method, body) {
      const t = cocok(url);
      if (!t) return null;
      try { return method === 'POST' ? app[t].post(body || '{}') : app[t].get(url.split('?')[1] || ''); }
      catch (e) { return JSON.stringify({ ok: false, error: 'tiruan: ' + e.message }); }
    },
  };
}

// Isi data contoh memakai kode aplikasi sendiri (lewat Vite), fetch diarahkan ke tiruan.
export async function isiContoh(root, tiruan) {
  const { createServer } = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')).href);
  const penyimpanan = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
  globalThis.localStorage = penyimpanan(); globalThis.sessionStorage = penyimpanan();
  const fetchAsli = globalThis.fetch;
  globalThis.fetch = async (url, opt = {}) => {
    const isi = tiruan.jawab(String(url), (opt.method || 'GET').toUpperCase(), opt.body);
    if (isi === null) return fetchAsli(url, opt);
    return new Response(isi, { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const server = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  try {
    const { UNITS } = await server.ssrLoadModule('/src/config/units.js');
    const { isiDataContoh, lengkapiDataKeluargaContoh } = await server.ssrLoadModule('/src/pages/yayasan/dataContoh.js');
    await isiDataContoh(UNITS);
    await lengkapiDataKeluargaContoh(UNITS);
    return UNITS;
  } finally {
    await server.close();
    globalThis.fetch = fetchAsli;
  }
}

// Data tambahan supaya halaman beasiswa, tabungan, anggaran, konfirmasi transfer,
// pengeluaran, pengingat WA, dan arsip tidak kosong di tangkapan layar.
export function tambahanContoh(tiruan, K, units) {
  const get = (t, q) => JSON.parse(tiruan.jawab(K[t].url + '?' + q + '&secret=' + encodeURIComponent(K[t].secret), 'GET'));
  const post = (t, body) => JSON.parse(tiruan.jawab(K[t].url, 'POST', JSON.stringify({ ...body, secret: K[t].secret })));
  const ids = units.map(u => u.id);
  const siswa = get('master', `sheet=MULTI&units=${ids}&sheets=siswa&unit=semua`).data;
  const ta = '2026/2027';
  const KAT = [
    { 'Nama Kategori': 'Yatim / Piatu', Keterangan: 'Bebas SPP penuh', 'Potongan SPP (Rp)': 100, 'Potongan Biaya Lain (Rp)': 50, 'Tipe Potongan': 'Persen', 'Sumber Dana': 'Yayasan', 'Kuota Penerima': 10, Evaluasi: 'Per Semester' },
    { 'Nama Kategori': 'Prestasi Akademik', Keterangan: 'Juara kelas / lomba', 'Potongan SPP (Rp)': 50, 'Potongan Biaya Lain (Rp)': '', 'Tipe Potongan': 'Persen', 'Sumber Dana': 'Donatur', 'Nama Donatur': 'PT Contoh Peduli', 'Dana Tersedia (Rp)': 15000000, 'Kuota Penerima': 8, Evaluasi: 'Per Semester' },
    { 'Nama Kategori': 'Keringanan Ekonomi', Keterangan: 'Pengajuan orang tua', 'Potongan SPP (Rp)': 100000, 'Potongan Biaya Lain (Rp)': '', 'Tipe Potongan': 'Rupiah', 'Sumber Dana': 'BAZNAS', 'Dana Tersedia (Rp)': 10000000, 'Kuota Penerima': 12, Evaluasi: 'Per Tahun' },
  ];
  for (const u of ids) {
    const s = siswa[u].siswa.filter(x => x.Status === 'Aktif');
    const pilih = (i) => s[(i * 7) % s.length];
    post('keuangan', { action: 'bulkAdd', sheet: 'beasiswaKategori', unit: u, rows: KAT });
    post('keuangan', { action: 'bulkAdd', sheet: 'beasiswaSiswa', unit: u, rows: [
      ...[0, 1].map(i => ({ NISN: pilih(i).NISN, 'Nama Siswa': pilih(i)['Nama Lengkap'], 'Kategori Beasiswa': KAT[i]['Nama Kategori'], 'Tanggal Mulai': '2026-07-01', 'Tanggal Berakhir': i ? '2027-01-31' : '', Status: 'Disetujui', 'Tahun Ajaran': ta, 'Diproses Oleh': 'Kepala Sekolah', 'Evaluasi Terakhir': '2026-12-10' })),
      { NISN: pilih(2).NISN, 'Nama Siswa': pilih(2)['Nama Lengkap'], 'Kategori Beasiswa': KAT[2]['Nama Kategori'], 'Tanggal Mulai': '2027-01-01', Keterangan: 'Diajukan orang tua lewat halaman orang tua', Status: 'Diajukan', 'Tahun Ajaran': ta },
    ] });
    const tab = [];
    for (let i = 0; i < 8; i++) {
      const x = pilih(i + 3);
      tab.push({ Tanggal: `2026-${String(8 + (i % 5)).padStart(2, '0')}-${String(3 + i).padStart(2, '0')}`, NISN: x.NISN, 'Nama Siswa': x['Nama Lengkap'], Jenis: 'Setor', Nominal: 50000 + (i % 4) * 25000, Keterangan: 'Setoran rutin', Petugas: 'Bendahara' });
      if (i % 3 === 0) tab.push({ Tanggal: '2026-12-1' + (i % 9), NISN: x.NISN, 'Nama Siswa': x['Nama Lengkap'], Jenis: 'Tarik', Nominal: 25000, Keterangan: 'Untuk study tour', Petugas: 'Bendahara' });
    }
    post('keuangan', { action: 'bulkAdd', sheet: 'tabungan', unit: u, rows: tab });
    post('keuangan', { action: 'bulkAdd', sheet: 'pengeluaran', unit: u, rows: [
      { Tanggal: '2026-08-05', Kategori: 'Gaji & Honor', Keterangan: 'Honor guru Agustus', Nominal: 4500000, Akun: 'Kas' },
      { Tanggal: '2026-09-12', Kategori: 'ATK', Keterangan: 'Kertas & tinta', Nominal: 650000, Akun: 'Kas' },
      { Tanggal: '2026-10-20', Kategori: 'Pemeliharaan', Keterangan: 'Perbaikan atap kelas', Nominal: 2100000, Akun: 'Bank' },
      { Tanggal: '2026-12-02', Kategori: 'Listrik & Air', Keterangan: 'Tagihan Desember', Nominal: 850000, Akun: 'Bank' },
    ] });
    post('keuangan', { action: 'bulkAdd', sheet: 'anggaran', unit: u, rows: [
      { 'Tahun Ajaran': ta, Jenis: 'Pemasukan', Kategori: 'SPP', Nominal: 60000000, Keterangan: 'Target SPP setahun' },
      { 'Tahun Ajaran': ta, Jenis: 'Pengeluaran', Kategori: 'Gaji & Honor', Nominal: 40000000, Keterangan: '' },
      { 'Tahun Ajaran': ta, Jenis: 'Pengeluaran', Kategori: 'Pemeliharaan', Nominal: 6000000, Keterangan: '' },
      { 'Tahun Ajaran': ta, Jenis: 'Pengeluaran', Kategori: 'ATK', Nominal: 2500000, Keterangan: '' },
    ] });
    const x = pilih(5);
    post('keuangan', { action: 'add', sheet: 'konfirmasiTransfer', unit: u, row: { Waktu: '2026-12-19 19:42', NISN: x.NISN, 'Nama Siswa': x['Nama Lengkap'], 'Rincian Tagihan': 'SPP Desember 2026', 'Ref Tagihan': '', Nominal: 300000, 'Tanggal Transfer': '2026-12-19', 'Bank / Pengirim': 'BRI a.n. ' + x['Nama Ayah Kandung'], Bukti: '', Status: 'Menunggu', 'No WA': x['No WA Orang Tua'] } });
  }
  post('master', { action: 'sinkronKoneksi', unit: 'semua', keuanganUrl: K.keuangan.url, keuanganSecret: K.keuangan.secret });
  post('keuangan', { action: 'aturPengingatWa', unit: 'semua', aktif: true, token: 'token-contoh', tanggal: 5, jam: 8, minimal: 0, linkPortal: 'https://jundicomp.github.io/demoyayasan/#/orang-tua', masterUrl: K.master.url, masterSecret: K.master.secret });
  post('keuangan', { action: 'buatAntreanWa', unit: 'semua', periode: '2026-12' });
  post('keuangan', { action: 'kirimAntreanWa', unit: 'semua', maks: 6 });
  post('keuangan', { action: 'arsipTahunAjaran', unit: 'semua', unitArsip: 'sd', tahunAjaran: '2025/2026' });
}
