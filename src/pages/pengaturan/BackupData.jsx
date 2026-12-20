import { useState } from 'react';
import * as XLSX from 'xlsx';
import { useAppData } from '../../context/AppContext';
import { fetchMultiUnit, fetchFromSheet, isConfigured } from '../../services/googleSheets';
import { getUnit } from '../../config/units';
import { todayWIB } from '../../db/helpers';

// v1.41.0: satu tombol backup dipakai dua tempat.
//  - Pengaturan Sekolah  -> units = [unit aktif]          (data sekolah itu saja)
//  - Pengaturan Yayasan  -> units = semua unit + bersama  (sekaligus, satu file Excel)
// Data per unit diambil lewat sheet=MULTI (1 permintaan per jenis data); sheet yg belum
// ada di Apps Script versi lama otomatis dilewati.
const SHEET_INDUK = [
  ['siswa', 'Data Siswa'], ['kelas', 'Data Kelas'], ['guru', 'Data Guru'],
  ['profil', 'Profil Sekolah'], ['tahunAjaran', 'Tahun Ajaran'], ['riwayatAkademik', 'Riwayat Akademik'],
];
const SHEET_KEUANGAN = [
  ['tarif', 'Tarif'], ['tagihanSpp', 'Tagihan SPP'], ['tagihanLain', 'Tagihan Lain'],
  ['pembayaran', 'Pembayaran'], ['pengeluaran', 'Pengeluaran'], ['pemasukanLain', 'Pemasukan Lain'],
  ['akunBukuBesar', 'Akun Buku Besar'], ['beasiswaKategori', 'Beasiswa Kategori'],
  ['beasiswaSiswa', 'Beasiswa Siswa'], ['konfirmasiTransfer', 'Konfirmasi Transfer'],
  ['tabungan', 'Tabungan Siswa'], ['anggaran', 'Anggaran'],
];
const SHEET_BERSAMA = [
  ['yayasan', 'Profil Yayasan'], ['users', 'Users'], ['roles', 'Roles'], ['hakAkses', 'Hak Akses'], ['log', 'Log Aktivitas'],
];

export default function BackupData({ units, sertakanBersama = false, judul, keterangan }) {
  const { toast, profilSekolah, profilYayasan } = useAppData();
  const [proses, setProses] = useState('');
  const masterOk = isConfigured('master');
  const keuanganOk = isConfigured('keuangan');
  const banyakUnit = units.length > 1;

  async function unduh() {
    const wb = XLSX.utils.book_new();
    let jumlah = 0;
    const tambah = (nama, rows) => {
      if (!Array.isArray(rows)) return;
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), nama.slice(0, 31));
      jumlah++;
    };
    try {
      const sumber = [
        ...(masterOk ? [['master', SHEET_INDUK, 'Data Induk']] : []),
        ...(keuanganOk ? [['keuangan', SHEET_KEUANGAN, 'Keuangan']] : []),
      ];
      for (const [target, daftar, label] of sumber) {
        setProses(`Mengambil ${label}...`);
        const data = await fetchMultiUnit(units, daftar.map(d => d[0]), target);
        for (const u of units) {
          for (const [kunci, nama] of daftar) {
            tambah(banyakUnit ? `${getUnit(u)?.label || u} - ${nama}` : nama, data?.[u]?.[kunci]);
          }
        }
      }
      if (sertakanBersama && masterOk) {
        for (const [kunci, nama] of SHEET_BERSAMA) {
          setProses(`Mengambil ${nama}...`);
          try { tambah(nama, await fetchFromSheet(kunci)); } catch (err) { console.warn(`Lewati ${nama}:`, err.message); }
        }
      }
      if (!jumlah) throw new Error('Tidak ada data yang bisa diambil.');
      const namaFile = banyakUnit ? (profilYayasan?.nama || 'Yayasan') : (profilSekolah?.nama || getUnit(units[0])?.label || 'Sekolah');
      XLSX.writeFile(wb, `Backup ${namaFile} - ${todayWIB()}.xlsx`);
      toast(`Backup diunduh (${jumlah} lembar).`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setProses('');
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-head"><div><h3>{judul}</h3><p>{keterangan}</p></div></div>
        <div className="card-body">
          <button className="btn btn-primary" onClick={unduh} disabled={!!proses || (!masterOk && !keuanganOk)}>
            {proses || 'Unduh Backup (Excel)'}
          </button>
          {!masterOk && !keuanganOk && <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 10 }}>Belum ada koneksi Sheets yang aktif.</p>}
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div><h3>Memulihkan data</h3></div></div>
        <div className="card-body" style={{ fontSize: 13, color: 'var(--muted)' }}>
          Data tersimpan langsung di Google Sheets, jadi pemulihan dilakukan lewat fitur bawaan Google Sheets:
          buka file Sheets-nya, menu File &gt; Riwayat versi &gt; Lihat riwayat versi, lalu pilih kondisi sebelumnya.
          Cara ini lebih aman daripada mengimpor ulang file Excel secara manual.
        </div>
      </div>
    </>
  );
}
