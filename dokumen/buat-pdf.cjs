// Render HTML -> PDF A4 dengan footer nomor halaman.
// Pakai: node buat-pdf.cjs            (buat semua PDF)
//        node buat-pdf.cjs fitur      (hanya Rincian Fitur)
//        node buat-pdf.cjs banding    (hanya Perbandingan)
const path = require('path');
const { chromium } = require('playwright');

const JOBS = {
  fitur:   { html: 'fitur.html', pdf: 'Rincian Fitur Aplikasi SPP - Unit SD.pdf',            footer: 'Rincian Fitur Aplikasi SPP · Unit SD' },
  banding: { html: 'comp.html',  pdf: 'Perbandingan Demo vs Fitur Terbaru - Unit SD.pdf',    footer: 'Perbandingan Demo vs Fitur Terbaru · Unit SD' },
};

(async () => {
  const pilih = process.argv[2] ? [process.argv[2]] : Object.keys(JOBS);
  const browser = await chromium.launch();
  for (const k of pilih) {
    const j = JOBS[k];
    if (!j) { console.error('Tidak dikenal:', k); continue; }
    const page = await browser.newPage();
    await page.goto('file://' + path.resolve(__dirname, j.html).replace(/\\/g, '/'));
    await page.waitForTimeout(500);
    await page.pdf({
      path: path.join(__dirname, 'hasil', j.pdf),
      format: 'A4', printBackground: true, displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: `<div style="font-size:7.5px;color:#8a978e;width:100%;text-align:center;font-family:Arial">${j.footer} · <span class="pageNumber"></span>/<span class="totalPages"></span></div>`,
      margin: { top: '14mm', bottom: '16mm', left: '13mm', right: '13mm' },
    });
    console.log('OK  hasil/' + j.pdf);
  }
  await browser.close();
})();
