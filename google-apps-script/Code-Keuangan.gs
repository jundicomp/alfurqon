/**
 * ===================================================================
 * KODE INI DITEMPEL DI GOOGLE APPS SCRIPT PADA SPREADSHEET KEUANGAN
 * (FILE SHEETS TERPISAH dari Data Induk/Data Siswa) — BUKAN di project React.
 * ===================================================================
 * Kenapa dipisah dari file Data Induk?
 * Data keuangan (tagihan, pembayaran) terus bertambah tiap bulan -- beda
 * karakter dari data induk (siswa/kelas/guru) yang relatif tetap jumlahnya.
 * Memisah file supaya file Data Induk tetap ringan & cepat dalam jangka
 * panjang.
 *
 * Cara pasang:
 * 1. Buat Google Sheet BARU (terpisah dari Sheet Data Induk Anda).
 * 2. Menu Extensions -> Apps Script.
 * 3. Hapus isi default Code.gs, tempel SELURUH isi file ini.
 * 4. Ganti nilai SECRET di bawah dengan kata sandi rahasia (BOLEH beda dari
 *    SECRET file Data Induk -- lebih aman kalau beda).
 * 5. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * 6. Salin URL -> tempel di aplikasi React, Pengaturan Koneksi (khusus Admin),
 *    bagian "Koneksi Data Keuangan" (BUKAN bagian "Koneksi Data Induk").
 *
 * Script ini melayani:
 *   - sheet=tarif       -> tab "Tarif"        (SPP bulanan & biaya lain per tahun ajaran)
 *   - sheet=tagihanSpp  -> tab "Tagihan SPP"   (tagihan SPP bulanan per siswa)
 *   - sheet=tagihanLain -> tab "Tagihan Lain"  (uang pangkal, seragam, dst)
 *   - sheet=pembayaran  -> tab "Pembayaran"    (riwayat pembayaran, 1 baris = 1 kwitansi)
 * ===================================================================
 */

// GANTI dengan kata sandi rahasia Anda sendiri.
const SECRET = 'GANTI_DENGAN_KATA_SANDI_RAHASIA_KEUANGAN';

// ===================================================================
// MULTI-UNIT YAYASAN (TK / SD / SMP / SMA)
// ===================================================================
// Setiap permintaan dari aplikasi membawa parameter "unit" (tk/sd/smp/sma).
// Data unit disimpan TERPISAH dengan salah satu dari 2 cara:
//   1) spreadsheetId KOSONG  -> disimpan di spreadsheet INI, nama tab diberi
//      awalan unit, mis. "SD - Data Siswa". Tidak perlu setup tambahan.
//   2) spreadsheetId DIISI   -> disimpan di spreadsheet lain milik unit tsb
//      (ID diambil dari URL: docs.google.com/spreadsheets/d/<ID>/edit). Akun
//      pemilik script ini harus punya akses edit ke spreadsheet tsb.
// Sheet BERSAMA (tidak dipisah per unit): (tidak ada).
const UNITS = {
  tk:  { label: 'TK',  spreadsheetId: '' },
  sd:  { label: 'SD',  spreadsheetId: '' },
  smp: { label: 'SMP', spreadsheetId: '' },
  sma: { label: 'SMA', spreadsheetId: '' },
};
const SHARED_SHEETS = ['antreanWa'];
let UNIT_ = null;        // null = mode lama (permintaan tanpa parameter unit)
let UNIT_VALID_ = true;  // false = unit tidak dikenal (mis. tampilan "Semua Unit")

function setUnit_(u) {
  if (u === undefined || u === null || u === '') { UNIT_ = null; UNIT_VALID_ = true; return; }
  UNIT_ = String(u).toLowerCase();
  UNIT_VALID_ = !!UNITS[UNIT_];
}
function isShared_(key) { return SHARED_SHEETS.indexOf(key) !== -1; }
// Sheet per-unit diminta tanpa unit yg valid -> jangan baca/buat tab apa pun.
function unitTidakValidUntuk_(key) { return !isShared_(key) && UNIT_ !== null && !UNIT_VALID_; }
function spreadsheetFor_(key) {
  if (isShared_(key) || UNIT_ === null) return SpreadsheetApp.getActiveSpreadsheet();
  const id = UNITS[UNIT_].spreadsheetId;
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}
function tabName_(key) {
  const cfg = SHEETS[key];
  if (isShared_(key) || UNIT_ === null || UNITS[UNIT_].spreadsheetId) return cfg.name;
  return UNITS[UNIT_].label + ' - ' + cfg.name;
}


const SHEETS = {
  tarif: {
    name: 'Tarif',
    // "Kelas/Tingkat", "Cicilan" & "Nominal Tetap" ditaruh di AKHIR supaya kompatibel
    // mundur dgn sheet lama -- baris lama tanpa nilai di kolom2 ini otomatis dianggap
    // "Semua Kelas", cicilan kosong (React menganggapnya "dibayar sekaligus, tanpa
    // nilai cicilan standar"), & Nominal Tetap kosong (React infer dari Cicilan/refType
    // -- lihat normalizeSheetTarif/TagihanSpp/TagihanLain di tagihanHelpers.js &
    // tarifFields.js), perilaku lama tetap jalan sama persis.
    headers: ['No', 'Tahun Ajaran', 'Jenis', 'Tipe', 'Nominal', 'Wajib', 'Kelas/Tingkat', 'Cicilan', 'Nominal Tetap'],
  },
  tagihanSpp: {
    name: 'Tagihan SPP',
    // "Keterangan" ditaruh di AKHIR (kompatibel mundur) -- diisi otomatis SEKALI saat
    // penerbitan kalau ada potongan beasiswa yg berlaku (mis. "Potongan Beasiswa: Anak
    // Yatim (100%)"), supaya tercatat permanen -- tidak berubah lagi walau beasiswanya
    // belakangan dicabut (konsisten dgn prinsip "fakta historis pada momen transaksi").
    // "Nominal Tetap" ditaruh PALING AKHIR (v1.31.24) -- disalin dari Tarif SPP saat
    // penerbitan, dipakai Catat Pembayaran utk kunci/buka field Nominal Dibayar.
    headers: ['No', 'NISN', 'Nama Siswa', 'Tahun Ajaran', 'Bulan', 'Tahun Kalender', 'Nominal', 'Jatuh Tempo', 'Keterangan', 'Nominal Tetap'],
  },
  tagihanLain: {
    name: 'Tagihan Lain',
    // "Cicilan" ditaruh di AKHIR (kompatibel mundur) -- diisi otomatis SEKALI saat
    // penerbitan dari nilai Cicilan di Tarif-nya (kalau ada), dipakai form Catat
    // Pembayaran sbg nilai nominal DEFAULT (bukan langsung sisa tagihan penuh).
    // "Nominal Tetap" ditaruh PALING AKHIR (v1.31.24) -- disalin dari Tarif-nya saat
    // penerbitan, dipakai Catat Pembayaran utk kunci/buka field Nominal Dibayar.
    headers: ['No', 'NISN', 'Nama Siswa', 'Tahun Ajaran', 'Nama', 'Wajib', 'Nominal', 'Jatuh Tempo', 'Keterangan', 'Cicilan', 'Nominal Tetap'],
  },
  pembayaran: {
    name: 'Pembayaran',
    // "Keterangan" ditaruh di AKHIR (kompatibel mundur) -- dipakai khusus utk alasan Pemutihan Piutang.
    // "Akun" ditaruh di AKHIR juga (kompatibel mundur) -- akun kas/bank penerima uang, dipakai Buku Besar
    // supaya tidak asal asumsi semua pembayaran masuk ke "Kas" fisik.
    headers: ['No', 'RefType', 'RefNo', 'NISN', 'Nama Siswa', 'Jenis', 'Nominal', 'Tanggal Bayar', 'Metode', 'Keterangan', 'Akun'],
  },
  pengeluaran: {
    name: 'Pengeluaran',
    headers: ['No', 'Tanggal', 'Kategori', 'Keterangan', 'Nominal', 'Akun'],
  },
  pemasukanLain: {
    name: 'Pemasukan Lain',
    headers: ['No', 'Tanggal', 'Kategori', 'Keterangan', 'Nominal', 'Akun'],
  },
  akunBukuBesar: {
    name: 'Akun Buku Besar',
    headers: ['No', 'Kode Akun', 'Nama Akun', 'Jenis', 'Saldo Normal'],
    // "Kode Akun" WAJIB dipaksa format teks -- Google Sheets otomatis menafsirkan pola
    // berhubung tanda hubung (mis. "5-1010") sbg TANGGAL, bikin kode akun berubah jadi
    // datetime aneh (ditemukan lewat laporan bug nyata). Kolom di list ini akan di-set
    // number format "@" (plain text) SEBELUM nilai ditulis, supaya Sheets tidak
    // menafsirkan ulang isinya sama sekali.
    textColumns: ['Kode Akun'],
  },
  beasiswaKategori: {
    name: 'Beasiswa Kategori',
    headers: ['No', 'Nama Kategori', 'Keterangan', 'Potongan SPP (Rp)', 'Potongan Biaya Lain (Rp)',
      'Tipe Potongan', 'Sumber Dana', 'Nama Donatur', 'Dana Tersedia (Rp)', 'Kuota Penerima', 'Evaluasi'],
  },
  beasiswaSiswa: {
    name: 'Beasiswa Siswa',
    headers: ['No', 'NISN', 'Nama Siswa', 'Kategori Beasiswa', 'Tanggal Mulai', 'Keterangan',
      'Tanggal Berakhir', 'Status', 'Tahun Ajaran', 'Diproses Oleh', 'Evaluasi Terakhir'],
  },
  // Sejak v1.34.0: konfirmasi transfer yg dikirim orang tua dari halaman Cek Tagihan.
  // "Ref Tagihan" = daftar tagihan yg dibayar, format "SPP:12,LAIN:4" (RefType:No).
  konfirmasiTransfer: {
    name: 'Konfirmasi Transfer',
    headers: ['No', 'Waktu', 'NISN', 'Nama Siswa', 'Rincian Tagihan', 'Ref Tagihan', 'Nominal',
      'Tanggal Transfer', 'Bank / Pengirim', 'Bukti', 'Status', 'Catatan', 'Diproses Oleh', 'No WA'],
  },
  // Sejak v1.36.0: tabungan siswa (dana titipan, bukan pendapatan sekolah). Jenis = Setor / Tarik.
  tabungan: {
    name: 'Tabungan Siswa',
    headers: ['No', 'Tanggal', 'NISN', 'Nama Siswa', 'Jenis', 'Nominal', 'Keterangan', 'Petugas'],
  },
  // Sejak v1.36.0: rencana anggaran per tahun ajaran. Jenis = Pemasukan / Pengeluaran;
  // Kategori sama dgn kategori Pemasukan Lain / Pengeluaran (plus SPP & Biaya Lain).
  anggaran: {
    name: 'Anggaran',
    headers: ['No', 'Tahun Ajaran', 'Jenis', 'Kategori', 'Nominal', 'Keterangan'],
  },
  // Sejak v1.38.0: antrean & riwayat pengingat WhatsApp otomatis (sheet BERSAMA, 1 utk yayasan).
  antreanWa: {
    name: 'Antrean WA',
    headers: ['No', 'Dibuat', 'Periode', 'Kunci', 'Nama Orang Tua', 'No WA', 'Anak', 'Total', 'Pesan', 'Status', 'Waktu Kirim', 'Catatan'],
  },
};

function doGet(e) {
  // Perbaikan keamanan: doGet sekarang wajib cek SECRET juga (sebelumnya cuma doPost).
  if (!e.parameter || e.parameter.secret !== SECRET) {
    return jsonResponse_({ ok: false, error: 'Akses ditolak: kata sandi tidak cocok atau tidak disertakan.' });
  }
  // Mode BATCH: sheet=ALL mengembalikan SEMUA sheet sekaligus dalam 1 respons --
  // dipakai saat load pertama kali (login/buka app), supaya browser TIDAK perlu
  // menembak banyak request terpisah (masing2 request ke Apps Script punya overhead
  // sendiri & kena kuota bersama -- gabung jadi 1 mengurangi beban & kegagalan
  // "tidak terhubung" akibat kuota kepenuhan). Request tunggal (utk refresh setelah
  // tambah/edit/hapus) TETAP jalan spt biasa lewat sheet=<nama>, TIDAK berubah.
  setUnit_(e.parameter.unit);
  // Sejak v1.38.0: ringkasan Dashboard Yayasan dihitung di sini (lihat bagian REKAP di bawah).
  if (e.parameter.sheet === 'REKAP') return jsonResponse_({ ok: true, data: rekapMultiUnit_(String(e.parameter.units || '').split(',')) });
  // Sejak v1.38.0: status pengingat WA otomatis (pengaturan tanpa token + antrean terbaru).
  if (e.parameter.sheet === 'WA') return jsonResponse_({ ok: true, data: statusWa_() });
  if (e.parameter.sheet === 'ALL') {
    const semua = {};
    // antreanWa (v1.38.0) sengaja tidak ikut: isinya pesan semua unit, dibaca lewat sheet=WA.
    Object.keys(SHEETS).filter(key => key !== 'antreanWa').forEach(key => { semua[key] = readSheetData_(key); });
    return jsonResponse_({ ok: true, data: semua });
  }
  // Mode REKAP YAYASAN: sheet=MULTI&units=tk,sd,smp,sma&sheets=siswa,kelas
  // -> { tk: { siswa: [...], kelas: [...] }, sd: {...}, ... } dalam 1 permintaan.
  if (e.parameter.sheet === 'MULTI') {
    const units = String(e.parameter.units || '').split(',').filter(u => UNITS[u]);
    const keys = String(e.parameter.sheets || '').split(',').filter(k => SHEETS[k] && !isShared_(k));
    const hasil = {};
    units.forEach(u => {
      setUnit_(u);
      hasil[u] = {};
      keys.forEach(k => { hasil[u][k] = readSheetData_(k); });
    });
    return jsonResponse_({ ok: true, data: hasil });
  }
  const which = SHEETS[e.parameter.sheet] ? e.parameter.sheet : 'tarif';
  return jsonResponse_({ ok: true, data: readSheetData_(which) });
}

function readSheetData_(key) {
  if (unitTidakValidUntuk_(key)) return [];
  const cfg = SHEETS[key];
  const sheet = getSheet_(key);
  const data = sheet.getDataRange().getValues();
  return data.slice(1).filter(r => r.some(cell => cell !== '')).map(row => {
    const obj = {};
    cfg.headers.forEach((h, i) => { obj[h] = formatCellValue_(row[i]); });
    return obj;
  });
}

// Kalau sel diketik manual di Sheets dgn format yg dikenali sbg tanggal, Google Sheets
// otomatis menyimpannya sbg tipe TANGGAL ASLI. Saat dibaca lewat Apps Script jadi objek
// Date -- begitu di-JSON-kan, otomatis dikonversi ke UTC, BISA BERGESER 1 HARI dibanding
// aslinya (krn WIB = UTC+7). Fungsi ini memformat tanggal manual sbg teks "yyyy-MM-dd"
// sesuai zona waktu WIB SEBELUM dikirim, supaya selalu benar & konsisten.
function formatCellValue_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, 'Asia/Jakarta', 'yyyy-MM-dd');
  }
  return value;
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.secret !== SECRET) {
      return jsonResponse_({ ok: false, error: 'Kata sandi tidak cocok. Cek pengaturan koneksi.' });
    }
    setUnit_(body.unit);
    // Sejak v1.34.0: simpan file (bukti transfer / dokumen beasiswa dari orang tua) ke
    // Google Drive, folder "Bukti dari Orang Tua". Balasan: { ok, url }. Saat pertama kali
    // dipakai, Apps Script akan minta izin akses Drive -- setujui sekali.
    if (body.action === 'uploadFile') {
      return jsonResponse_(simpanFile_(body));
    }
    // Sejak v1.38.0: pengingat WA otomatis & arsip tahun ajaran.
    if (AKSI_KHUSUS_[body.action]) return jsonResponse_(AKSI_KHUSUS_[body.action](body));
    const which = SHEETS[body.sheet] ? body.sheet : 'tarif';
    if (unitTidakValidUntuk_(which)) {
      return jsonResponse_({ ok: false, error: 'Pilih unit sekolah terlebih dahulu sebelum mengubah data ini.' });
    }
    const cfg = SHEETS[which];
    const sheet = getSheet_(which);

    if (body.action === 'add') {
      appendRow_(sheet, cfg.headers, body.row, cfg.textColumns);
      return jsonResponse_({ ok: true });
    }
    if (body.action === 'bulkAdd') {
      body.rows.forEach(row => appendRow_(sheet, cfg.headers, row, cfg.textColumns));
      return jsonResponse_({ ok: true, count: body.rows.length });
    }
    if (body.action === 'update') {
      const found = updateRow_(sheet, cfg.headers, body.row, cfg.textColumns);
      if (!found) return jsonResponse_({ ok: false, error: 'Baris dengan No=' + body.row['No'] + ' tidak ditemukan.' });
      return jsonResponse_({ ok: true });
    }
    if (body.action === 'delete') {
      const found = deleteRow_(sheet, cfg.headers, body.no);
      if (!found) return jsonResponse_({ ok: false, error: 'Baris dengan No=' + body.no + ' tidak ditemukan.' });
      return jsonResponse_({ ok: true });
    }
    if (body.action === 'bulkDelete') {
      // Hapus BANYAK baris (by "No") dalam SATU eksekusi -- dipakai "Bersihkan Duplikat"
      // yg sebelumnya mengirim SATU request terpisah PER baris (bisa 100+ request
      // berurutan utk 1x bersihkan), dan tiap request lama itu men-scan ulang SELURUH
      // kolom "No" SEL PER SEL (deleteRow_ lama) -- utk sheet yg sudah ribuan baris,
      // kombinasi keduanya bikin proses total bisa makan waktu SANGAT lama / gagal
      // kena timeout Apps Script di tengah jalan, PADAHAL user cuma lihat "berhasil
      // X dari Y" yg salah/kekecilan tanpa pesan error yg jelas (baris lain diam2 gagal,
      // ketangkep try/catch per-baris di React lalu dilewati). Fungsi ini membaca kolom
      // "No" SEKALI SAJA (bulk getValues), cari SEMUA baris yg cocok, baru hapus semua
      // sekaligus dari BAWAH ke ATAS (index besar dulu) supaya hapus baris atas tidak
      // menggeser index baris bawah yg belum sempat dihapus.
      const hasil = bulkDeleteRows_(sheet, cfg.headers, body.nos || []);
      return jsonResponse_({ ok: true, jumlahDihapus: hasil.jumlahDihapus, noTidakDitemukan: hasil.noTidakDitemukan });
    }
    if (body.action === 'bulkUpdate') {
      // Update BANYAK baris sekaligus (by "No"), tiap baris cuma field yg disebut di
      // "patch" yg diubah -- field lain di baris itu TIDAK disentuh/ditimpa. Dipakai
      // fitur "Perbaiki Otomatis NISN" di Cek Data dan Sistem > Cek Data NISN, utk
      // mengisi NISN yg kosong di Tagihan SPP/Tagihan Lain/Pembayaran berdasarkan
      // kecocokan nama dgn Data Siswa. Sama persis polanya dgn bulkUpdateRows_ di
      // Code.gs (baca kolom "No" 1x, bukan scan sel-per-sel per baris).
      const hasil = bulkUpdateRows_(sheet, cfg.headers, body.updates || []);
      return jsonResponse_({ ok: true, jumlahDiupdate: hasil.jumlahDiupdate, noTidakDitemukan: hasil.noTidakDitemukan });
    }
    if (body.action === 'perbaikiNomorGanda') {
      // Baris FISIK PALING ATAS yg pegang suatu "No" dibiarkan (menjaga link pembayaran
      // yg mungkin sudah menunjuk ke situ), baris FISIK BERIKUTNYA yg kebetulan pegang
      // "No" yg SAMA (akibat bug race condition lama, sekarang sudah diperbaiki dgn
      // LockService) diberi nomor BARU yg belum terpakai. Lihat catatan lengkap di
      // appendRow_ soal akar masalahnya.
      const jumlahDiperbaiki = perbaikiNomorGanda_(sheet, cfg.headers);
      return jsonResponse_({ ok: true, jumlahDiperbaiki });
    }
    return jsonResponse_({ ok: false, error: 'Aksi "' + body.action + '" tidak dikenal.' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function getSheet_(key) {
  const cfg = SHEETS[key];
  const ss = spreadsheetFor_(key);
  const nama = tabName_(key);
  let sheet = ss.getSheetByName(nama);
  if (!sheet) sheet = ss.insertSheet(nama);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(cfg.headers);
  } else {
    // Sinkronkan header row -- tambahkan kolom baru yg didefinisikan di kode tapi
    // belum ada di Sheet (mis. setelah update fitur), di ujung kanan baris 1.
    const existingHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0];
    const missing = cfg.headers.filter(h => existingHeaders.indexOf(h) === -1);
    if (missing.length > 0) {
      sheet.getRange(1, existingHeaders.length + 1, 1, missing.length).setValues([missing]);
    }
  }
  return sheet;
}

function appendRow_(sheet, headers, rowObj, textColumns) {
  // PENTING -- LockService WAJIB di sini: sebelumnya "nextNo = sheet.getLastRow()"
  // dibaca TANPA kunci, jadi kalau 2 permintaan (mis. dari klik ganda/rapid-click)
  // berjalan BERSAMAAN, keduanya bisa membaca getLastRow() yg SAMA SEBELUM salah satu
  // sempat menulis barisnya -- hasilnya 2 baris BERBEDA dgn "No" yg SAMA (baris dobel
  // dgn ID kembar). Ini AKAR MASALAH ditemukan sambil investigasi laporan user: alat
  // "Bersihkan Duplikat" salah kira banyak baris "sudah dibayar" krn No-nya kembar,
  // padahal cuma 1 pembayaran asli yg kebetulan cocok ke SEMUA baris berNo sama itu.
  // getScriptLock() memaksa proses LAIN nunggu gantian -- baca+tulis jadi ATOMIK.
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const nextNo = sheet.getLastRow();
    const row = headers.map(h => (h === 'No' ? nextNo : (rowObj[h] !== undefined ? rowObj[h] : '')));
    forceTextColumns_(sheet, headers, sheet.getLastRow() + 1, textColumns);
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
}

function bulkUpdateRows_(sheet, headers, updates) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const noCol = headers.indexOf('No') + 1;
    const lastRow = sheet.getLastRow();
    if (lastRow < 2 || !updates || updates.length === 0) {
      return { jumlahDiupdate: 0, noTidakDitemukan: (updates || []).map(u => String(u.no)) };
    }
    const nilaiNo = sheet.getRange(2, noCol, lastRow - 1, 1).getValues();
    const barisByNo = {};
    for (let i = 0; i < nilaiNo.length; i++) barisByNo[String(nilaiNo[i][0])] = i + 2; // +2: index 0 = baris sheet ke-2
    let jumlahDiupdate = 0;
    const noTidakDitemukan = [];
    updates.forEach(u => {
      const r = barisByNo[String(u.no)];
      if (r === undefined) { noTidakDitemukan.push(String(u.no)); return; }
      Object.keys(u.patch || {}).forEach(field => {
        const col = headers.indexOf(field) + 1;
        if (col > 0) sheet.getRange(r, col).setValue(u.patch[field]);
      });
      jumlahDiupdate++;
    });
    return { jumlahDiupdate, noTidakDitemukan };
  } finally {
    lock.releaseLock();
  }
}

function perbaikiNomorGanda_(sheet, headers) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const noCol = headers.indexOf('No') + 1;
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return 0;
    const nilaiNo = sheet.getRange(2, noCol, lastRow - 1, 1).getValues().map(r => Number(r[0]));
    const sudahTerlihat = new Set();
    let noTertinggi = Math.max(0, ...nilaiNo);
    let nomorBaruBerikutnya = noTertinggi + 1;
    let jumlahDiperbaiki = 0;
    for (let i = 0; i < nilaiNo.length; i++) {
      const n = nilaiNo[i];
      if (sudahTerlihat.has(n)) {
        const baris = i + 2; // +2: index 0 = baris sheet ke-2 (baris 1 = header)
        sheet.getRange(baris, noCol).setValue(nomorBaruBerikutnya);
        nomorBaruBerikutnya++;
        jumlahDiperbaiki++;
      } else {
        sudahTerlihat.add(n);
      }
    }
    return jumlahDiperbaiki;
  } finally {
    lock.releaseLock();
  }
}

// Cari nomor baris FISIK (index sheet, 1-based) yg kolom "No"-nya cocok dgn targetNo --
// baca kolom "No" SEKALI (1 panggilan getValues), bukan sel-per-sel dlm loop (SANGAT
// lambat utk sheet berbaris banyak -- tiap getRange().getValue() adalah 1 panggilan API
// tersendiri; makin banyak baris di atas, makin lama utk sampai ke baris yg dicari).
function cariBarisByNo_(sheet, headers, targetNoRaw) {
  const noCol = headers.indexOf('No') + 1;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const targetNo = String(targetNoRaw);
  const nilaiNo = sheet.getRange(2, noCol, lastRow - 1, 1).getValues();
  for (let i = 0; i < nilaiNo.length; i++) {
    if (String(nilaiNo[i][0]) === targetNo) return i + 2; // +2: index 0 = baris sheet ke-2
  }
  return -1;
}

function updateRow_(sheet, headers, rowObj, textColumns) {
  const r = cariBarisByNo_(sheet, headers, rowObj['No']);
  if (r === -1) return false;
  forceTextColumns_(sheet, headers, r, textColumns);
  const newRow = headers.map(h => (h === 'No' ? rowObj['No'] : (rowObj[h] !== undefined ? rowObj[h] : '')));
  sheet.getRange(r, 1, 1, headers.length).setValues([newRow]);
  return true;
}

function forceTextColumns_(sheet, headers, rowIndex, textColumns) {
  if (!textColumns || textColumns.length === 0) return;
  textColumns.forEach(colName => {
    const colIdx = headers.indexOf(colName) + 1;
    if (colIdx > 0) sheet.getRange(rowIndex, colIdx).setNumberFormat('@');
  });
}

function deleteRow_(sheet, headers, targetNoRaw) {
  const r = cariBarisByNo_(sheet, headers, targetNoRaw);
  if (r === -1) return false;
  sheet.deleteRow(r);
  return true;
}

// Hapus BANYAK baris (by "No") sekaligus dlm 1 eksekusi -- lihat catatan panjang di
// pemanggilnya (doPost, action 'bulkDelete') soal kenapa ini dibuat. LockService WAJIB
// (spt appendRow_) krn ini menghapus banyak baris scr fisik -- kalau proses PENERBITAN
// tagihan baru (appendRow_) kebetulan jalan BERSAMAAN, "No" baris baru itu dihitung dari
// getLastRow() -- kalau baris di TENGAH terhapus SAAT itu juga tanpa lock, race condition
// serupa bisa muncul lagi. Mengunci keduanya (append & bulk delete) di lock yg SAMA
// (getScriptLock scoped per-script) memastikan tidak tumpang tindih.
function bulkDeleteRows_(sheet, headers, nosRaw) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const noCol = headers.indexOf('No') + 1;
    const lastRow = sheet.getLastRow();
    const jumlahDihapus = { n: 0 };
    if (lastRow < 2 || !nosRaw || nosRaw.length === 0) {
      return { jumlahDihapus: 0, noTidakDitemukan: (nosRaw || []).map(String) };
    }
    const targetSet = new Set(nosRaw.map(String));
    const nilaiNo = sheet.getRange(2, noCol, lastRow - 1, 1).getValues();
    const ditemukanSet = new Set();
    const barisUntukDihapus = []; // index sheet fisik, ASCENDING dulu
    for (let i = 0; i < nilaiNo.length; i++) {
      const key = String(nilaiNo[i][0]);
      if (targetSet.has(key)) {
        barisUntukDihapus.push(i + 2); // +2: index 0 = baris sheet ke-2
        ditemukanSet.add(key);
      }
    }
    // Hapus dari BAWAH ke ATAS (index besar dulu) -- kalau dihapus dari ATAS ke BAWAH,
    // tiap penghapusan menggeser SEMUA baris di bawahnya naik 1, bikin index yg sudah
    // dikumpulkan di atas jadi salah sasaran (bug klasik "menghapus sambil mengiterasi").
    barisUntukDihapus.sort((a, b) => b - a);
    barisUntukDihapus.forEach(r => { sheet.deleteRow(r); jumlahDihapus.n++; });
    const noTidakDitemukan = [];
    targetSet.forEach(no => { if (!ditemukanSet.has(no)) noTidakDitemukan.push(no); });
    return { jumlahDihapus: jumlahDihapus.n, noTidakDitemukan };
  } finally {
    lock.releaseLock();
  }
}

function simpanFile_(body) {
  const data = String(body.dataBase64 || '');
  if (!data) return { ok: false, error: 'File kosong.' };
  if (data.length > 7000000) return { ok: false, error: 'File terlalu besar (maks. sekitar 5 MB).' };
  const namaFolder = 'Bukti dari Orang Tua';
  const it = DriveApp.getFoldersByName(namaFolder);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(namaFolder);
  const nama = (UNIT_ ? UNIT_.toUpperCase() + ' - ' : '') + String(body.nama || 'bukti').slice(0, 120);
  const blob = Utilities.newBlob(Utilities.base64Decode(data), String(body.mimeType || 'application/octet-stream'), nama);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, url: file.getUrl() };
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ===================================================================
// v1.38.0 — PERHITUNGAN TAGIHAN DI SERVER
// Dipakai ringkasan Dashboard Yayasan (sheet=REKAP) dan pengingat WA otomatis.
// SALINAN logika aplikasi: src/db/beasiswaFields.js (nominalEfektifTagihan,
// hitungPotongan, barisBerlaku), src/db/tagihanHelpers.js (hitungTerbayar) dan
// src/pages/yayasan/rekapYayasan.js (rekapUnit). Kalau aturannya berubah di
// aplikasi, ubah juga di sini supaya angkanya tetap sama.
// ===================================================================
const BULAN_ID_ = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BULAN_SHORT_ = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const METODE_PEMUTIHAN_ = 'Pemutihan Piutang';
const STATUS_BEASISWA_ = ['Diajukan', 'Disetujui', 'Ditolak', 'Berhenti'];

function str_(v) { return String(v === undefined || v === null ? '' : v).trim(); }
function rupiah_(n) { return 'Rp ' + String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

// Sama dgn parseTanggalFleksibel: dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd.
function tgl_(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : new Date(v.getFullYear(), v.getMonth(), v.getDate());
  const s = str_(v);
  let m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(s);
  return isNaN(d) ? null : d;
}
function hariIniWib_() {
  const d = tgl_(Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd'));
  d.setHours(12);
  return d;
}

// Data keuangan unit aktif (UNIT_) yg sudah dirapikan.
function keuUnit_() {
  const spp = readSheetData_('tagihanSpp').map(r => ({
    refType: 'SPP', no: r['No'], nisn: str_(r['NISN']), namaSiswa: str_(r['Nama Siswa']),
    label: 'SPP ' + r['Bulan'] + ' ' + r['Tahun Kalender'], bulan: r['Bulan'], tahunKalender: r['Tahun Kalender'],
    nominal: Number(r['Nominal']) || 0, jatuhTempo: r['Jatuh Tempo'], keterangan: str_(r['Keterangan']), tahunAjaran: str_(r['Tahun Ajaran']),
  }));
  const lain = readSheetData_('tagihanLain').map(r => ({
    refType: 'LAIN', no: r['No'], nisn: str_(r['NISN']), namaSiswa: str_(r['Nama Siswa']), label: str_(r['Nama']),
    nominal: Number(r['Nominal']) || 0, jatuhTempo: r['Jatuh Tempo'], keterangan: str_(r['Keterangan']), tahunAjaran: str_(r['Tahun Ajaran']),
  }));
  const pembayaran = readSheetData_('pembayaran').map(r => ({
    no: r['No'], refType: str_(r['RefType']), refNo: r['RefNo'], nisn: str_(r['NISN']),
    nominal: Number(r['Nominal']) || 0, tanggalBayar: str_(r['Tanggal Bayar']), metode: str_(r['Metode']),
  }));
  const bKat = readSheetData_('beasiswaKategori').map(r => ({
    nama: str_(r['Nama Kategori']), persen: str_(r['Tipe Potongan']) === 'Persen',
    spp: Number(r['Potongan SPP (Rp)']) || 0, lain: Number(r['Potongan Biaya Lain (Rp)']) || 0,
  }));
  const bSis = readSheetData_('beasiswaSiswa').map(r => {
    const st = str_(r['Status']);
    return { nisn: str_(r['NISN']), kategori: str_(r['Kategori Beasiswa']), mulai: tgl_(r['Tanggal Mulai']), akhir: tgl_(r['Tanggal Berakhir']), status: STATUS_BEASISWA_.indexOf(st) !== -1 ? st : 'Disetujui' };
  });
  const idxBayar = {};
  pembayaran.forEach(p => { const k = p.refType + '|' + String(p.refNo); (idxBayar[k] = idxBayar[k] || []).push(p); });
  return { tagihan: spp.concat(lain), pembayaran, bKat, bSis, idxBayar };
}

function terbayar_(keu, t) {
  return (keu.idxBayar[t.refType + '|' + String(t.no)] || [])
    .filter(p => !t.nisn || !p.nisn || p.nisn === t.nisn)
    .reduce((s, p) => s + p.nominal, 0);
}
function kategoriBerlaku_(keu, nisn, tMs) {
  const kand = keu.bSis.filter(b => b.nisn === nisn && b.status === 'Disetujui'
    && !(b.mulai && tMs < b.mulai.getTime()) && !(b.akhir && tMs > b.akhir.getTime() + 86399999));
  for (let i = kand.length - 1; i >= 0; i--) {
    const k = keu.bKat.filter(x => x.nama === kand[i].kategori)[0];
    if (k) return k;
  }
  return null;
}
function nominalEfektif_(keu, t, cutoff, terbayar) {
  if (terbayar > 0) return t.nominal;
  if (t.keterangan && t.keterangan.indexOf('Potongan Beasiswa') !== -1) return t.nominal;
  const k = kategoriBerlaku_(keu, t.nisn, cutoff);
  if (!k) return t.nominal;
  const nilai = t.refType === 'SPP' ? k.spp : k.lain;
  if (!nilai) return t.nominal;
  const pot = k.persen ? Math.round(t.nominal * Math.min(nilai, 100) / 100) : nilai;
  return t.nominal - Math.max(0, Math.min(pot, t.nominal));
}
// Semua tagihan + sisa & status lewat jatuh tempo.
function rincianTagihan_(keu, cutoff) {
  return keu.tagihan.map(t => {
    const terbayar = terbayar_(keu, t);
    const efektif = nominalEfektif_(keu, t, cutoff, terbayar);
    const jt = tgl_(t.jatuhTempo);
    const sisa = efektif - terbayar;
    return { t, terbayar, efektif, sisa, jtMs: jt ? jt.getTime() : null, lewat: sisa > 0 && !!jt && jt.getTime() < cutoff };
  });
}

function rekapKeuUnit_(keu, sekarang) {
  const cutoff = sekarang.getTime();
  const bulanNama = BULAN_ID_[sekarang.getMonth()];
  const tahunNow = sekarang.getFullYear();
  let tagihanBulanIni = 0, terbayarBulanIni = 0, tunggakan = 0;
  const penunggak = {};
  rincianTagihan_(keu, cutoff).forEach(x => {
    if (x.t.refType === 'SPP' && String(x.t.bulan) === bulanNama && Number(x.t.tahunKalender) === tahunNow) {
      tagihanBulanIni += x.efektif;
      terbayarBulanIni += Math.min(x.terbayar, x.efektif);
    }
    if (x.lewat) { tunggakan += x.sisa; penunggak[x.t.nisn] = 1; }
  });
  const asli = keu.pembayaran.filter(p => p.metode !== METODE_PEMUTIHAN_).map(p => ({ d: tgl_(p.tanggalBayar), n: p.nominal }));
  const tren = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(tahunNow, sekarang.getMonth() - i, 1);
    const total = asli.filter(p => p.d && p.d.getMonth() === d.getMonth() && p.d.getFullYear() === d.getFullYear()).reduce((s, p) => s + p.n, 0);
    tren.push({ key: d.getFullYear() + '-' + d.getMonth(), label: BULAN_SHORT_[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2), total });
  }
  return {
    tagihanBulanIni, terbayarBulanIni, tunggakan, jumlahPenunggak: Object.keys(penunggak).length,
    pemasukanBulanIni: tren[tren.length - 1].total, tren,
    jumlahTagihan: keu.tagihan.length, jumlahPembayaran: keu.pembayaran.length,
  };
}

function rekapMultiUnit_(units) {
  const sekarang = hariIniWib_();
  const hasil = {};
  units.filter(u => UNITS[u]).forEach(u => { setUnit_(u); hasil[u] = rekapKeuUnit_(keuUnit_(), sekarang); });
  return hasil;
}

// Tambah BANYAK baris sekaligus (1 kali tulis) -- dipakai antrean WA & arsip.
function appendRows_(sheet, headers, rows) {
  if (!rows.length) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const awal = sheet.getLastRow();
    const nilai = rows.map((r, i) => headers.map(h => (h === 'No' ? awal + i : (r[h] !== undefined ? r[h] : ''))));
    sheet.getRange(awal + 1, 1, nilai.length, headers.length).setValues(nilai);
  } finally {
    lock.releaseLock();
  }
}

// ===================================================================
// v1.38.0 — PENGINGAT WHATSAPP OTOMATIS
// Pengiriman memakai layanan WA gateway Fonnte (fonnte.com). Token Fonnte diisi
// petugas dari aplikasi (Data Keluarga > Pengingat WA Otomatis) dan disimpan di
// Script Properties -- tidak pernah dikirim balik ke browser.
// Cara kerja: pemicu (trigger) berjalan tiap jam. Pada tanggal kirim tiap bulan
// (mulai jam yg diatur) daftar penerima disusun sekali ke sheet "Antrean WA", lalu
// dikirim bertahap (maks. 30 pesan per jam, jeda acak) antara jam 07.00-21.00.
// Data siswa (No WA, ID Keluarga) dibaca dari Apps Script Data Induk; alamat &
// sandinya dikirim aplikasi saat pengaturan disimpan.
// ===================================================================
const PROP_WA_ = 'pengaturanWa';
const FUNGSI_PEMICU_WA_ = 'pemicuPengingatWa';

function bacaPengaturanWa_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(PROP_WA_) || '{}'); } catch (e) { return {}; }
}
function simpanPengaturanWa_(p) { PropertiesService.getScriptProperties().setProperty(PROP_WA_, JSON.stringify(p)); }
function adaPemicuWa_() { return ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === FUNGSI_PEMICU_WA_); }

function statusWa_() {
  const p = bacaPengaturanWa_();
  const antrean = readSheetData_('antreanWa');
  return {
    siap: true,
    pengaturan: {
      aktif: !!p.aktif, tanggal: p.tanggal || 5, jam: p.jam === undefined ? 8 : p.jam, minimal: p.minimal || 0,
      adaToken: !!p.token, adaMaster: !!(p.masterUrl && p.masterSecret), linkPortal: p.linkPortal || '',
      pemicu: adaPemicuWa_(), periodeTerakhir: p.periodeTerakhir || '',
    },
    antrean: antrean.slice(-300).reverse(),
  };
}

function normalWa_(no) {
  let d = String(no || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.charAt(0) === '0') d = '62' + d.slice(1);
  else if (d.charAt(0) === '8') d = '62' + d;
  return d.length >= 10 && d.length <= 15 ? d : '';
}

function kirimWa_(no, pesan) {
  const p = bacaPengaturanWa_();
  if (!p.token) return { ok: false, catatan: 'Token Fonnte belum diisi.' };
  const target = normalWa_(no);
  if (!target) return { ok: false, catatan: 'Nomor WA tidak valid.' };
  try {
    const res = UrlFetchApp.fetch('https://api.fonnte.com/send', {
      method: 'post', headers: { Authorization: p.token }, muteHttpExceptions: true,
      payload: { target: target, message: pesan, countryCode: '62' },
    });
    let json = {};
    try { json = JSON.parse(res.getContentText()); } catch (e) { /* bukan JSON */ }
    const ok = json.status === true;
    return { ok, catatan: ok ? 'Terkirim' : String(json.reason || json.detail || ('HTTP ' + res.getResponseCode())).slice(0, 200) };
  } catch (err) {
    return { ok: false, catatan: String(err).slice(0, 200) };
  }
}

function ambilMaster_(p, query) {
  const url = p.masterUrl + (p.masterUrl.indexOf('?') === -1 ? '?' : '&') + query + '&secret=' + encodeURIComponent(p.masterSecret);
  const json = JSON.parse(UrlFetchApp.fetch(url, { muteHttpExceptions: true }).getContentText());
  if (!json.ok) throw new Error('Data Induk: ' + (json.error || 'gagal dibaca'));
  return json.data;
}

// Sama dgn pesanPengingat() di src/db/orangTuaHelpers.js.
function pesanPengingat_(namaOrtu, namaSekolah, anak, link) {
  const b = [];
  b.push('Yth. ' + (namaOrtu ? 'Bapak/Ibu ' + namaOrtu : 'Bapak/Ibu orang tua/wali murid') + ',');
  b.push('');
  b.push('Kami dari ' + (namaSekolah || 'sekolah') + ' menginformasikan tagihan yang belum lunas:');
  let total = 0;
  anak.forEach(a => {
    const sub = a.items.reduce((s, i) => s + i.sisa, 0);
    total += sub;
    b.push('');
    b.push('*' + a.nama + '*' + (a.keterangan ? ' (' + a.keterangan + ')' : ''));
    a.items.forEach(i => b.push('- ' + i.label + ': ' + rupiah_(i.sisa)));
    if (anak.length > 1) b.push('  Subtotal: ' + rupiah_(sub));
  });
  b.push('');
  b.push('*Total: ' + rupiah_(total) + '*');
  if (link) {
    b.push('');
    b.push('Rincian tagihan dan konfirmasi transfer bisa dilihat di: ' + link);
    b.push('(masuk dengan NISN dan tanggal lahir anak)');
  }
  b.push('');
  b.push('Mohon abaikan pesan ini bila sudah melakukan pembayaran. Terima kasih.');
  b.push('');
  b.push('_Pesan otomatis_');
  return b.join('\n');
}

// Susun daftar penerima periode ini (mis. "2026-12") ke sheet Antrean WA. Kakak-adik
// dgn ID Keluarga sama digabung 1 pesan walaupun beda unit. Keluarga yg sudah ada di
// antrean periode yg sama tidak dibuat dobel.
function buatAntrean_(periode) {
  const p = bacaPengaturanWa_();
  if (!p.masterUrl || !p.masterSecret) throw new Error('Alamat Data Induk belum tersimpan. Simpan ulang pengaturan dari aplikasi.');
  const ids = Object.keys(UNITS);
  const master = ambilMaster_(p, 'sheet=MULTI&units=' + ids.join(',') + '&sheets=siswa,profil');
  let namaYayasan = '';
  try { namaYayasan = str_((ambilMaster_(p, 'sheet=yayasan&unit=semua')[0] || {})['Nama Yayasan']); } catch (e) { /* abaikan */ }
  const cutoff = hariIniWib_().getTime();
  const grup = {};
  ids.forEach(u => {
    const namaSekolah = str_(((master[u] || {}).profil || [])[0] ? master[u].profil[0]['Nama Sekolah'] : '') || UNITS[u].label;
    const siswa = {};
    ((master[u] || {}).siswa || []).forEach(s => {
      if ((str_(s['Status']) || 'Aktif') === 'Aktif') siswa[str_(s['NISN'])] = s;
    });
    setUnit_(u);
    const perNisn = {};
    rincianTagihan_(keuUnit_(), cutoff).filter(x => x.lewat && siswa[x.t.nisn]).forEach(x => {
      (perNisn[x.t.nisn] = perNisn[x.t.nisn] || []).push({ label: x.t.label, sisa: x.sisa, jtMs: x.jtMs || 0 });
    });
    Object.keys(perNisn).forEach(n => perNisn[n].sort((a, b) => a.jtMs - b.jtMs)); // urut jatuh tempo, sama dgn aplikasi
    Object.keys(perNisn).forEach(nisn => {
      const s = siswa[nisn];
      const idKel = str_(s['ID Keluarga']).toUpperCase();
      const kunci = idKel ? 'KEL:' + idKel : u + ':' + nisn;
      const g = grup[kunci] = grup[kunci] || { kunci, anak: [], wa: '', ortu: '', unit: {} };
      g.anak.push({ nama: str_(s['Nama Lengkap']), keterangan: UNITS[u].label + ' kelas ' + (str_(s['Rombel']) || str_(s['Kelas/Tingkat'])), items: perNisn[nisn] });
      g.unit[u] = namaSekolah;
      if (!g.wa && normalWa_(s['No WA Orang Tua'])) g.wa = str_(s['No WA Orang Tua']);
      if (!g.ortu) g.ortu = str_(s['Nama Ayah Kandung']) || str_(s['Nama Ibu Kandung']);
    });
  });
  const sheet = getSheet_('antreanWa');
  const sudah = {};
  readSheetData_('antreanWa').forEach(r => { if (str_(r['Periode']) === periode) sudah[str_(r['Kunci'])] = 1; });
  const dibuat = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm');
  const rows = [];
  Object.keys(grup).forEach(k => {
    const g = grup[k];
    const total = g.anak.reduce((s, a) => s + a.items.reduce((x, i) => x + i.sisa, 0), 0);
    if (sudah[k] || total < (Number(p.minimal) || 0)) return;
    const unitAnak = Object.keys(g.unit);
    const namaSekolah = unitAnak.length === 1 ? g.unit[unitAnak[0]] : (namaYayasan || 'Yayasan');
    rows.push({
      Dibuat: dibuat, Periode: periode, Kunci: k, 'Nama Orang Tua': g.ortu, 'No WA': g.wa,
      Anak: g.anak.map(a => a.nama).join(', '), Total: total,
      Pesan: pesanPengingat_(g.ortu, namaSekolah, g.anak, p.linkPortal || ''),
      Status: g.wa ? 'Menunggu' : 'Dilewati', 'Waktu Kirim': '', Catatan: g.wa ? '' : 'No WA orang tua belum diisi',
    });
  });
  appendRows_(sheet, SHEETS.antreanWa.headers, rows);
  return rows.length;
}

// Kirim antrean berstatus Menunggu, maks. `maks` pesan, jeda acak 3-7 detik.
function kirimAntrean_(maks) {
  const mulai = Date.now();
  const sheet = getSheet_('antreanWa');
  const h = SHEETS.antreanWa.headers;
  const data = sheet.getDataRange().getValues();
  const kol = (nama) => h.indexOf(nama);
  let terkirim = 0, gagal = 0;
  for (let i = 1; i < data.length && terkirim + gagal < maks; i++) {
    if (data[i][kol('Status')] !== 'Menunggu') continue;
    if (Date.now() - mulai > 270000) break; // batas aman waktu eksekusi Apps Script
    const r = kirimWa_(data[i][kol('No WA')], data[i][kol('Pesan')]);
    sheet.getRange(i + 1, kol('Status') + 1).setValue(r.ok ? 'Terkirim' : 'Gagal');
    sheet.getRange(i + 1, kol('Waktu Kirim') + 1).setValue(Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm'));
    sheet.getRange(i + 1, kol('Catatan') + 1).setValue(r.catatan);
    if (r.ok) terkirim++; else gagal++;
    Utilities.sleep(3000 + Math.floor(Math.random() * 4000));
  }
  return { terkirim, gagal };
}

// Dijalankan pemicu tiap jam (dipasang otomatis saat pengingat diaktifkan dari aplikasi).
function pemicuPengingatWa() {
  const p = bacaPengaturanWa_();
  if (!p.aktif) return;
  const now = new Date();
  const tanggal = Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy-MM-dd');
  const jam = Number(Utilities.formatDate(now, 'Asia/Jakarta', 'H'));
  const periode = tanggal.slice(0, 7);
  if (p.periodeTerakhir !== periode && Number(tanggal.slice(8, 10)) >= (Number(p.tanggal) || 5) && jam >= (Number(p.jam) || 0)) {
    buatAntrean_(periode);
    const p2 = bacaPengaturanWa_();
    p2.periodeTerakhir = periode;
    simpanPengaturanWa_(p2);
  }
  if (jam >= 7 && jam < 21) kirimAntrean_(30);
}

function aturPemicuWa_(aktif) {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === FUNGSI_PEMICU_WA_).forEach(t => ScriptApp.deleteTrigger(t));
  if (aktif) ScriptApp.newTrigger(FUNGSI_PEMICU_WA_).timeBased().everyHours(1).create();
}

function arsipTahunAjaran_(body) {
  setUnit_(body.unitArsip);
  if (!UNIT_ || !UNIT_VALID_) return { ok: false, error: 'Unit tidak dikenal.' };
  const ta = str_(body.tahunAjaran);
  if (!ta) return { ok: false, error: 'Tahun ajaran belum dipilih.' };
  const spp = readSheetData_('tagihanSpp').filter(r => str_(r['Tahun Ajaran']) === ta);
  const lain = readSheetData_('tagihanLain').filter(r => str_(r['Tahun Ajaran']) === ta);
  const ref = {};
  spp.forEach(r => { ref['SPP|' + r['No']] = 1; });
  lain.forEach(r => { ref['LAIN|' + r['No']] = 1; });
  const bayar = readSheetData_('pembayaran').filter(r => ref[str_(r['RefType']) + '|' + r['RefNo']]);
  const beasiswa = readSheetData_('beasiswaSiswa').filter(r => str_(r['Tahun Ajaran']) === ta);
  const anggaran = readSheetData_('anggaran').filter(r => str_(r['Tahun Ajaran']) === ta);
  if (!spp.length && !lain.length) return { ok: false, error: 'Tidak ada tagihan untuk tahun ajaran ' + ta + '.' };
  const label = UNITS[UNIT_].label;
  const ss = SpreadsheetApp.create('Arsip ' + label + ' ' + ta.replace('/', '-') + ' (' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd') + ')');
  const tulis = (nama, key, rows) => {
    const sh = ss.insertSheet(nama);
    const h = SHEETS[key].headers;
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold');
    if (rows.length) sh.getRange(2, 1, rows.length, h.length).setValues(rows.map(r => h.map(x => (r[x] === undefined ? '' : r[x]))));
  };
  tulis('Tagihan SPP', 'tagihanSpp', spp);
  tulis('Tagihan Lain', 'tagihanLain', lain);
  tulis('Pembayaran', 'pembayaran', bayar);
  tulis('Beasiswa Siswa', 'beasiswaSiswa', beasiswa);
  tulis('Anggaran', 'anggaran', anggaran);
  const awal = ss.getSheets()[0];
  if (awal.getName() !== 'Tagihan SPP') ss.deleteSheet(awal);
  const namaFolder = 'Arsip Tahun Ajaran';
  const it = DriveApp.getFoldersByName(namaFolder);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(namaFolder);
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  const catatan = {
    unit: UNIT_, tahunAjaran: ta, url: ss.getUrl(), waktu: Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm'),
    jumlah: { tagihanSpp: spp.length, tagihanLain: lain.length, pembayaran: bayar.length, beasiswa: beasiswa.length, anggaran: anggaran.length },
  };
  const props = PropertiesService.getScriptProperties();
  let daftar = [];
  try { daftar = JSON.parse(props.getProperty('daftarArsip') || '[]'); } catch (e) { daftar = []; }
  daftar.push(catatan);
  props.setProperty('daftarArsip', JSON.stringify(daftar.slice(-60)));
  return { ok: true, arsip: catatan };
}

// Aksi POST khusus (dipanggil dari doPost). Semua sudah lolos cek SECRET.
const AKSI_KHUSUS_ = {
  aturPengingatWa: (b) => {
    const p = bacaPengaturanWa_();
    ['aktif', 'linkPortal', 'masterUrl', 'masterSecret'].forEach(k => { if (b[k] !== undefined) p[k] = b[k]; });
    if (b.tanggal !== undefined) p.tanggal = Math.min(28, Math.max(1, Number(b.tanggal) || 5));
    if (b.jam !== undefined) p.jam = Math.min(20, Math.max(7, Number(b.jam) || 8));
    if (b.minimal !== undefined) p.minimal = Math.max(0, Number(b.minimal) || 0);
    if (b.token) p.token = String(b.token).trim();
    if (b.hapusToken) delete p.token;
    if (p.aktif && !p.token) return { ok: false, error: 'Isi token Fonnte dulu sebelum mengaktifkan pengingat otomatis.' };
    simpanPengaturanWa_(p);
    aturPemicuWa_(!!p.aktif);
    return { ok: true, data: statusWa_() };
  },
  ujiWa: (b) => {
    const r = kirimWa_(b.nomor, 'Pesan uji dari aplikasi SPP sekolah. Jika pesan ini sampai, pengingat WhatsApp otomatis sudah siap dipakai.');
    return r.ok ? { ok: true } : { ok: false, error: r.catatan };
  },
  buatAntreanWa: () => {
    const periode = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM');
    const jumlah = buatAntrean_(periode);
    return { ok: true, jumlah, data: statusWa_() };
  },
  kirimAntreanWa: () => {
    const hasil = kirimAntrean_(20);
    return { ok: true, hasil, data: statusWa_() };
  },
  batalkanAntreanWa: () => {
    const sheet = getSheet_('antreanWa');
    const h = SHEETS.antreanWa.headers;
    const data = sheet.getDataRange().getValues();
    let n = 0;
    for (let i = 1; i < data.length; i++) {
      if (data[i][h.indexOf('Status')] === 'Menunggu') { sheet.getRange(i + 1, h.indexOf('Status') + 1).setValue('Dibatalkan'); n++; }
    }
    return { ok: true, jumlah: n, data: statusWa_() };
  },
  arsipTahunAjaran: (b) => arsipTahunAjaran_(b),
  daftarArsip: () => {
    let daftar = [];
    try { daftar = JSON.parse(PropertiesService.getScriptProperties().getProperty('daftarArsip') || '[]'); } catch (e) { daftar = []; }
    return { ok: true, daftar };
  },
};

// v1.38.0: jalankan SEKALI dari editor Apps Script (pilih fungsi ini > Run) setelah menempel
// kode, supaya Google meminta semua izin baru sekaligus: layanan luar (Fonnte & Data Induk),
// pemicu terjadwal, dan Google Drive (bukti transfer & arsip tahun ajaran).
function izinkanAkses() {
  UrlFetchApp.fetch('https://www.google.com', { muteHttpExceptions: true });
  ScriptApp.getProjectTriggers();
  DriveApp.getRootFolder();
  return 'Izin sudah diberikan.';
}
