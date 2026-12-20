// Mengambil tangkapan layar aplikasi untuk panduan & dokumen penawaran.
// Syarat: server lokal aplikasi sudah jalan (npm run dev -> http://localhost:5173).
//   node tangkap.mjs            -> semua gambar ke dokumen/gambar/
//   node tangkap.mjs keluarga   -> hanya gambar yang namanya mengandung "keluarga"
// Data yang tampil berasal dari TIRUAN Apps Script di komputer ini (tiruan-gas.mjs, diisi data
// contoh), bukan dari Google Sheets sungguhan: semua permintaan ke script.google.com dicegat
// browser lalu dijawab tiruan. Jadi aman, tidak ada yang tertulis ke Sheets sekolah.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buatTiruan, isiContoh, tambahanContoh } from './tiruan-gas.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(DIR);
const OUT = path.join(DIR, 'gambar');
const APP = process.env.APP_URL || 'http://localhost:5173/';
const PORT = 9333;
const tidur = (ms) => new Promise(r => setTimeout(r, ms));

// [nama, akun, unit, alamat, aksi tambahan (JS di halaman), lebar, tinggi]
const DAFTAR = [
  ['login', null, null, '#/', null, 1280, 760],
  ['dashboard-yayasan', 'demo', 'semua', '#/dashboard-yayasan', null, 1280, 900],
  ['pilih-unit', 'demo', 'semua', '#/dashboard-yayasan', 'klikTeks("button", /^Semua Unit/)', 1280, 560],
  ['keluarga', 'demo', 'semua', '#/keluarga', null, 1280, 900],
  ['keluarga-wa', 'demo', 'semua', '#/keluarga', 'klikTeks("button", /Lihat daftar/)', 1280, 1000],
  ['keluarga-bayar', 'demo', 'semua', '#/keluarga', 'centang(/Menunggak/) && setTimeout(() => klikTeks("button", /Bayar Sekaligus/), 300)', 1280, 900],
  ['master-siswa', 'demo', 'semua', '#/master-siswa', null, 1280, 860],
  ['hakakses', 'demo', 'semua', '#/pengaturan-yayasan?tab=akun', null, 1280, 820],
  ['dashboard-unit', 'demo-sd', 'sd', '#/dashboard', null, 1280, 900],
  ['siswa', 'demo-sd', 'sd', '#/siswa', null, 1280, 820],
  ['tagihan', 'demo-sd', 'sd', '#/tagihan', null, 1280, 860],
  ['pembayaran', 'demo-sd', 'sd', '#/pembayaran', null, 1280, 860],
  ['pembayaran-siswa', 'demo-sd', 'sd', '#/pembayaran', 'isi(document.querySelector(\'input[placeholder^="Cari nama atau NISN"]\'), "Mira"); setTimeout(() => { const d = [...document.querySelectorAll("div")].find(x => x.style.cursor === "pointer" && /SD1\\d/.test(x.textContent) && x.textContent.length < 120); if (d) d.click(); }, 600)', 1280, 1250],
  ['tunggakan', 'demo-sd', 'sd', '#/tunggakan', null, 1280, 860],
  ['beasiswa', 'demo-sd', 'sd', '#/beasiswa', null, 1280, 860],
  ['beasiswa-saudara', 'demo-sd', 'sd', '#/beasiswa?tab=saudara', null, 1280, 900],
  ['tabungan', 'demo-sd', 'sd', '#/tabungan', null, 1280, 820],
  ['laporan', 'demo-sd', 'sd', '#/laporan-keuangan', null, 1280, 860],
  ['tahun-ajaran', 'demo-sd', 'sd', '#/pengaturan-sekolah?tab=tahun', null, 1280, 900],
  ['orang-tua-masuk', null, null, '#/orang-tua', null, 430, 860],
  ['orang-tua', null, null, '#/orang-tua', 'masukOrtu()', 430, 1500],
];

const BANTU = (ortu) => `
window.klikTeks = (sel, re) => { const el = [...document.querySelectorAll(sel)].find(b => re.test(b.textContent.trim())); if (el) el.click(); return !!el; };
window.isi = (el, v) => { const p = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(p, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
window.centang = (re) => { const l = [...document.querySelectorAll('label')].find(x => re.test(x.textContent)); const c = l && l.querySelector('input[type=checkbox]'); if (c && !c.checked) c.click(); return true; };
window.masukOrtu = () => { isi(document.querySelector('input[inputmode=numeric]'), ${JSON.stringify(ortu?.nik || '')}); isi(document.querySelector('input[type=date]'), ${JSON.stringify(ortu?.lahir || '')});
  setTimeout(() => document.querySelector('form button[type=submit], form button').click(), 200); return true; };`;

function cariEdge() {
  return [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
}
async function alamatDebug() {
  for (let i = 0; i < 50; i++) {
    try {
      const t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page');
      if (t) return t.webSocketDebuggerUrl;
    } catch { /* belum siap */ }
    await tidur(200);
  }
  throw new Error('Browser tidak bisa dihubungi');
}
function cdp(url, onEvent) {
  const ws = new WebSocket(url);
  let id = 0; const tunggu = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && tunggu.has(d.id)) { const [ok, no] = tunggu.get(d.id); tunggu.delete(d.id); d.error ? no(new Error(d.error.message)) : ok(d.result); }
    else if (d.method) onEvent(d.method, d.params);
  };
  const siap = new Promise(r => { ws.onopen = r; });
  const kirim = (method, params = {}) => new Promise((ok, no) => { const i = ++id; tunggu.set(i, [ok, no]); ws.send(JSON.stringify({ id: i, method, params })); });
  return { siap, kirim, tutup: () => ws.close() };
}

async function main() {
  const saring = process.argv.slice(2);
  const browser = cariEdge();
  if (!browser) throw new Error('Microsoft Edge / Chrome tidak ditemukan (isi EDGE_PATH).');
  try { await fetch(APP); } catch { throw new Error(`Aplikasi belum jalan di ${APP}. Jalankan "npm run dev" dulu.`); }

  console.log('Menyiapkan data contoh di tiruan Apps Script...');
  const { DEFAULT_SHEETS_CONFIG: K } = await import(pathToFileURL(path.join(ROOT, 'src/config/sheetsDefaults.js')).href);
  const tiruan = buatTiruan(ROOT, K);
  const units = await isiContoh(ROOT, tiruan);
  tambahanContoh(tiruan, K, units);
  // satu anak dari keluarga yg punya kakak/adik di unit lain, utk contoh halaman orang tua
  const ms = JSON.parse(tiruan.jawab(`${K.master.url}?sheet=MULTI&units=${units.map(u => u.id)}&sheets=siswa&unit=semua&secret=${encodeURIComponent(K.master.secret)}`, 'GET')).data;
  const semua = Object.values(ms).flatMap(d => d.siswa);
  const anak = semua.find(s => semua.filter(x => x['ID Keluarga'] === s['ID Keluarga']).length >= 3) || semua[0];
  // v1.39.0: orang tua masuk dgn NIK (di sini NIK ibu) + tanggal lahir salah satu anak
  const ortu = { nik: String(anak['NIK Ibu'] || anak['NIK Ayah'] || ''), lahir: String(anak['Tanggal Lahir']).slice(0, 10) };

  fs.mkdirSync(OUT, { recursive: true });
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'dok-shot-'));
  const proc = spawn(browser, ['--headless', '--disable-gpu', '--no-first-run', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });
  try {
    let c;
    c = cdp(await alamatDebug(), (method, p) => {
      if (method !== 'Fetch.requestPaused') return;
      const isi = p.request.method === 'OPTIONS' ? '' : tiruan.jawab(p.request.url, p.request.method, p.request.postData);
      if (isi === null) { c.kirim('Fetch.continueRequest', { requestId: p.requestId }); return; }
      c.kirim('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, body: Buffer.from(isi).toString('base64'), responseHeaders: [
        { name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }] });
    });
    await c.siap;
    await c.kirim('Page.enable'); await c.kirim('Runtime.enable');
    await c.kirim('Fetch.enable', { patterns: [{ urlPattern: '*script.google*' }, { urlPattern: '*googleusercontent*' }] });
    const js = async (expr) => (await c.kirim('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;
    const buka = async (url) => { await c.kirim('Page.navigate', { url }); await tidur(1000); };
    const tungguMuat = async () => {
      for (let i = 0; i < 120; i++) {
        const sibuk = await js(`/Memuat|Mengumpulkan|Menghubungkan|Loading|Sedang mengambil|Memeriksa/i.test(document.body.innerText.slice(0, 6000))`);
        if (!sibuk) break; await tidur(400);
      }
      await tidur(1200);
    };
    let akunAktif;
    for (const [nama, akun, unit, alamat, aksi, w, h] of DAFTAR) {
      if (saring.length && !saring.some(s => nama.includes(s))) continue;
      await c.kirim('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1.5, mobile: w < 600 });
      if (akun !== akunAktif) {
        await buka(APP);
        await js(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('yayasanTourSeen_v1','1'); ${unit ? `localStorage.setItem('unitAktif_v1','${unit}');` : ''} true`);
        await c.kirim('Page.reload', { ignoreCache: false }); await tidur(1500);
        if (akun) {
          for (let i = 0; i < 40 && !(await js("!!document.querySelector('input[type=password]')")); i++) await tidur(250);
          const ketik = async (sel, teks) => {
            await js(`(() => { const e = document.querySelector('${sel}'); e.focus(); e.select(); return true; })()`);
            await c.kirim('Input.insertText', { text: teks });
          };
          await ketik('input[type=text]', akun);
          await ketik('input[type=password]', '123456');
          await js("document.querySelector('form button[type=submit]').click(), true");
          for (let i = 0; i < 40 && (await js("!!document.querySelector('input[type=password]')")); i++) await tidur(250);
          await tidur(1000);
        }
        akunAktif = akun;
      }
      await buka(APP + alamat);
      await tungguMuat();
      await js(`if (!document.getElementById('dok-css')) { const st = document.createElement('style'); st.id = 'dok-css'; st.textContent = '.badge-baru{display:none!important}'; document.head.appendChild(st); } true`);
      if (aksi) { await js(BANTU(ortu) + aksi); await tidur(800); await tungguMuat(); }
      const { data } = await c.kirim('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      fs.writeFileSync(path.join(OUT, nama + '.jpg'), Buffer.from(data, 'base64'));
      console.log('OK  gambar/' + nama + '.jpg');
    }
    c.tutup();
  } finally {
    proc.kill();
    await tidur(500);
    try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* masih dipakai Edge */ }
  }
}

main().then(() => process.exit(0), e => { console.error(e.message); process.exit(1); });
