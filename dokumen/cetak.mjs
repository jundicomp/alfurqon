// Alat bersama generator dokumen: cari Microsoft Edge lalu cetak HTML ke PDF (headless).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function cariEdge() {
  const calon = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
  return calon.find(p => p && fs.existsSync(p));
}

export function cetakPdf(browser, htmlFile, pdfFile) {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'dok-pdf-'));
  try {
    execFileSync(browser, ['--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${profil}`, '--no-pdf-header-footer', `--print-to-pdf=${pdfFile}`, pathToFileURL(htmlFile).href], { stdio: 'ignore', timeout: 180000 });
  } finally { fs.rmSync(profil, { recursive: true, force: true }); }
  if (!fs.existsSync(pdfFile)) throw new Error('PDF tidak terbentuk: ' + pdfFile);
}

// Kaki halaman "judul · n/N" untuk @page.
export const kaki = (teks) => `@bottom-center{content:"${teks} · " counter(page) "/" counter(pages);font-size:7.5px;color:#8a978e;font-family:Arial}`;

export const tanggalIndonesia = (d = new Date()) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

// Tulis HTML ke dokumen/html/, lalu (kecuali --html) cetak ke PDF. Hasil: path PDF atau null.
export function tulisDanCetak(dir, namaHtml, html, pdfFile, hanyaHtml) {
  const htmlDir = path.join(dir, 'html');
  fs.mkdirSync(htmlDir, { recursive: true });
  fs.mkdirSync(path.dirname(pdfFile), { recursive: true });
  const htmlFile = path.join(htmlDir, namaHtml);
  fs.writeFileSync(htmlFile, html, 'utf8');
  if (hanyaHtml) return null;
  const browser = cariEdge();
  if (!browser) throw new Error('Microsoft Edge / Chrome tidak ditemukan. Isi EDGE_PATH atau pakai --html.');
  cetakPdf(browser, htmlFile, pdfFile);
  return pdfFile;
}
