import { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Line, LineChart, ComposedChart } from 'recharts';
import Page from '../../components/layout/Page';
import BadgeBaru from '../../components/common/BadgeBaru';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { UNITS } from '../../config/units';
import { isPengurus } from '../../config/pengurus';
import useDataYayasan, { labelWaktuData } from '../../hooks/useDataYayasan';
import { fetchMultiUnit, isConfigured } from '../../services/googleSheets';
import { formatRupiah, BULAN_ID, todayWIB, formatTanggal } from '../../db/helpers';
import { printElementById, exportToExcel } from '../../utils/exportTable';
import { pindahUnit } from '../../services/unitAktif';
import { isiDataContoh } from './dataContoh';
import { PERMINTAAN_PENGURUS, rekapPengurusUnit, rekapSiswaPengurus, statusUnit } from './rekapPengurus';

// Dashboard tingkat yayasan. Sejak v1.40.1 isinya = "Rekapitulasi" (dulu Dashboard Pengurus
// v1.40.0) untuk admin yayasan MAUPUN akun Pengurus Yayasan (lihat saja). Tombol yg mengubah
// / pindah unit (Isi Data Contoh, Buka unit) hanya tampil untuk admin.

const jt = (n) => !n ? 'Rp 0' : (n < 0 ? '−' : '') + 'Rp ' + (Math.abs(n) / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
const persen = (x) => (x === null || x === undefined ? '–' : Math.round(x * 100) + '%');
const WARNA = { hijau: '#1C7A3C', kuning: '#C98A0B', merah: '#C0392B', abu: '#9AA5A0' };
const LABEL_STATUS = { hijau: 'Baik', kuning: 'Perlu dipantau', merah: 'Perlu perhatian', abu: 'Belum ada tagihan' };

function Angka({ judul, nilai, ket, warna }) {
  return (
    <div className="pgr-angka" style={{ borderTopColor: warna }}>
      <div className="pgr-angka-judul">{judul}</div>
      <div className="pgr-angka-nilai">{nilai}</div>
      {ket && <div className="pgr-angka-ket">{ket}</div>}
    </div>
  );
}

function Kartu({ judul, ket, children, aksi }) {
  return (
    <div className="card">
      <div className="card-head"><div><h3>{judul}</h3>{ket && <p>{ket}</p>}</div>{aksi}</div>
      <div className="card-body" style={{ overflowX: 'auto' }}>{children}</div>
    </div>
  );
}

const Titik = ({ s }) => <span className="pgr-titik" style={{ background: WARNA[s] }} title={LABEL_STATUS[s]} />;

export default function DashboardYayasan() {
  const { profilYayasan, toast } = useAppData();
  const { currentUser } = useAuth();
  const { data: mentah, waktu, memperbarui, error, muat } = useDataYayasan(PERMINTAAN_PENGURUS);
  const [anggaran, setAnggaran] = useState(() => (isConfigured('keuangan') ? undefined : null)); // undefined = memuat, null = belum tersedia

  useEffect(() => {
    if (!isConfigured('keuangan')) return;
    let batal = false;
    fetchMultiUnit(UNITS.map(u => u.id), ['anggaran'], 'keuangan')
      .then(d => { if (!batal) setAnggaran(Object.fromEntries(UNITS.map(u => [u.id, Array.isArray(d?.[u.id]?.anggaran) ? d[u.id].anggaran : null]))); })
      .catch(() => { if (!batal) setAnggaran(null); });
    return () => { batal = true; };
  }, [waktu]);

  const sekarang = useMemo(() => new Date(todayWIB() + 'T12:00:00'), []);
  const data = useMemo(() => mentah && mentah.master && UNITS.map(u => ({
    unit: u,
    ...rekapPengurusUnit(mentah.master[u.id], mentah.keuangan[u.id], anggaran?.[u.id] ?? null, sekarang),
  })), [mentah, anggaran, sekarang]);
  const siswa = useMemo(() => mentah && mentah.master && rekapSiswaPengurus(mentah.master, mentah.keuangan, sekarang), [mentah, sekarang]);

  const total = useMemo(() => {
    if (!data) return null;
    const sum = (f) => data.reduce((s, d) => s + f(d), 0);
    const tertagih = sum(d => d.tertagihTA), terbayar = sum(d => d.terbayarTA);
    return {
      siswa: sum(d => siswa[d.unit.id].aktif), baru: sum(d => siswa[d.unit.id].baru), keluar: sum(d => siswa[d.unit.id].keluar),
      pemasukanIni: sum(d => d.pemasukanIni), pemasukanLalu: sum(d => d.pemasukanLalu),
      tertagih, terbayar, kepatuhan: tertagih > 0 ? terbayar / tertagih : null,
      tunggakan: sum(d => d.tunggakan), penunggak: sum(d => d.penunggak), penunggakLama: sum(d => d.penunggakLama),
      pemasukanTA: sum(d => d.pemasukanTA), pengeluaranTA: sum(d => d.pengeluaranTA),
      umur: { a: sum(d => d.umur.a), b: sum(d => d.umur.b), c: sum(d => d.umur.c) },
      grafik: data[0].bulan.filter(b => b.lewat).map((b, i) => ({
        label: b.label,
        Tagihan: sum(d => d.bulan[i].tagihan), Terbayar: sum(d => d.bulan[i].terbayar),
        Pengeluaran: sum(d => d.bulan[i].pengeluaran),
      })),
      trenUnit: data[0].bulan.filter(b => b.lewat).map((b, i) => ({ label: b.label, ...Object.fromEntries(data.map(d => [d.unit.label, d.bulan[i].pemasukan])) })),
    };
  }, [data, siswa]);

  const [isi, setIsi] = useState(null); // { teks, persen } saat mengisi data contoh
  async function jalankanDataContoh() {
    if (!window.confirm('Isi semua unit dengan DATA CONTOH fiktif? Cocok untuk demo. Lanjutkan?')) return;
    setIsi({ teks: 'Memulai...', persen: 0 });
    try {
      await isiDataContoh(UNITS, (teks, p) => setIsi({ teks, persen: Math.round(p * 100) }));
      toast('Data contoh berhasil diisi ke semua unit.');
      setIsi(null);
      window.location.reload();
    } catch (err) {
      toast('Gagal mengisi data contoh: ' + err.message, 'error');
      setIsi(null);
      muat();
    }
  }

  function unduh() {
    if (!data) return;
    const baris = (label, d, s) => ({
      Unit: label, 'Siswa Aktif': s, 'Tertagih s.d. hari ini': d.tertagihTA, Terbayar: d.terbayarTA,
      'Persen Terbayar': persen(d.kepatuhanTA), [`Pemasukan ${bulanIni}`]: d.pemasukanIni, Tunggakan: d.tunggakan,
      'Tunggakan > 3 bulan': d.umur.c, 'Pemasukan Tahun Ajaran': d.pemasukanTA, 'Pengeluaran Tahun Ajaran': d.pengeluaranTA,
    });
    const rows = data.map(d => ({ ...baris(d.unit.label, d, siswa[d.unit.id].aktif), Keadaan: LABEL_STATUS[statusUnit(d)] }));
    rows.push({ ...baris('TOTAL', { tertagihTA: total.tertagih, terbayarTA: total.terbayar, kepatuhanTA: total.kepatuhan, pemasukanIni: total.pemasukanIni, tunggakan: total.tunggakan, umur: total.umur, pemasukanTA: total.pemasukanTA, pengeluaranTA: total.pengeluaranTA }, total.siswa), Keadaan: '' });
    exportToExcel(Object.keys(rows[0]), rows, 'Rekapitulasi', `Rekapitulasi ${profilYayasan?.nama || 'Yayasan'} - ${todayWIB()}`);
    toast('Rekapitulasi diunduh.');
  }

  // Peringatan otomatis dalam kalimat biasa.
  const peringatan = useMemo(() => {
    if (!data) return [];
    const p = [];
    data.forEach(d => {
      const u = 'Unit ' + d.unit.label;
      if (d.kepatuhanIni !== null && d.kepatuhanLalu !== null && d.kepatuhanLalu - d.kepatuhanIni >= 0.05)
        p.push({ s: 'kuning', t: `Pembayaran SPP ${u} bulan ini ${persen(d.kepatuhanIni)}, turun ${Math.round((d.kepatuhanLalu - d.kepatuhanIni) * 100)} poin dari bulan lalu (${persen(d.kepatuhanLalu)}).` });
      if (d.umur.c > 0) p.push({ s: 'merah', t: `${u}: ${formatRupiah(d.umur.c)} tunggakan sudah lebih dari 3 bulan (${d.penunggakLama} siswa).` });
      if (d.kepatuhanTA !== null && d.kepatuhanTA < 0.75) p.push({ s: 'merah', t: `${u}: baru ${persen(d.kepatuhanTA)} tagihan tahun ajaran ini yang terbayar.` });
      if (d.pengeluaranTA > d.pemasukanTA && d.pengeluaranTA > 0) p.push({ s: 'merah', t: `${u}: pengeluaran tahun ajaran ini (${jt(d.pengeluaranTA)}) lebih besar dari pemasukan (${jt(d.pemasukanTA)}).` });
      d.anggaran?.lewat.forEach(a => p.push({ s: 'kuning', t: `${u}: pengeluaran "${a.kategori}" ${formatRupiah(a.realisasi)}, melewati anggaran ${formatRupiah(a.anggaran)}.` }));
      d.beasiswa.kuotaPenuh.forEach(k => p.push({ s: 'kuning', t: `${u}: kuota beasiswa "${k}" sudah penuh.` }));
    });
    if (total && total.pemasukanLalu > 0 && total.pemasukanIni < total.pemasukanLalu * 0.8 && sekarang.getDate() > 20)
      p.push({ s: 'kuning', t: `Pemasukan yayasan bulan ini ${jt(total.pemasukanIni)}, lebih rendah dari bulan lalu (${jt(total.pemasukanLalu)}).` });
    const urut = { merah: 0, kuning: 1 };
    return p.sort((a, b) => urut[a.s] - urut[b.s]);
  }, [data, total, sekarang]);

  // Hal yang menunggu keputusan pengurus.
  const keputusan = useMemo(() => {
    if (!data) return [];
    const k = [];
    data.forEach(d => {
      const u = 'Unit ' + d.unit.label;
      if (d.beasiswa.pengajuan > 0) k.push({ t: `${d.beasiswa.pengajuan} pengajuan beasiswa menunggu persetujuan`, u, warna: d.unit.warna });
      if (d.penunggakLama > 0) k.push({ t: `${d.penunggakLama} siswa menunggak lebih dari 3 bulan: tetapkan langkah penagihan, keringanan, atau pemutihan`, u, warna: d.unit.warna });
      d.anggaran?.lewat.forEach(a => k.push({ t: `Anggaran "${a.kategori}" terlampaui ${formatRupiah(a.realisasi - a.anggaran)}: setujui tambahan atau tahan pengeluaran`, u, warna: d.unit.warna }));
      if (siswa && siswa[d.unit.id].lulus > 0 && siswa[d.unit.id].lanjut / siswa[d.unit.id].lulus < 0.5)
        k.push({ t: `Baru ${siswa[d.unit.id].lanjut} dari ${siswa[d.unit.id].lulus} lulusan melanjutkan ke ${siswa[d.unit.id].tujuan?.label || 'jenjang berikutnya'} yayasan`, u, warna: d.unit.warna });
    });
    return k;
  }, [data, siswa]);

  const bulanIni = BULAN_ID[sekarang.getMonth()];
  const loading = !data && memperbarui;
  const lihatSaja = isPengurus(currentUser);
  const ta = data?.[0]?.tahunAjaran || '';
  const naik = (a, b) => (b > 0 ? Math.round(((a - b) / b) * 100) : null);
  const selisihMasuk = total ? naik(total.pemasukanIni, total.pemasukanLalu) : null;
  const anggaranAda = data?.some(d => d.anggaran?.ada);

  return (
    <Page pageId="dashboard-yayasan" title="Dashboard" path="Yayasan / Dashboard">
      <div className="pgr-atas no-print">
        {lihatSaja && <><span className="pgr-chip">👁️ Akun pengurus · hanya melihat</span><BadgeBaru id="pengurus.dashboard" /></>}
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>{labelWaktuData(waktu, memperbarui)}</span><BadgeBaru id="yayasan.data-cepat" />
        <button className="btn btn-sm" onClick={muat} disabled={memperbarui}>↻ Muat Ulang</button>
        {!lihatSaja && <button className="btn btn-sm" onClick={unduh} disabled={!data}>📊 Excel</button>}
        <button className="btn btn-sm btn-primary" data-tour="cetak-rapat" onClick={() => printElementById('cetak-pengurus')} disabled={!data}>🖨️ Cetak Rekapitulasi</button><BadgeBaru id="pengurus.cetak" />
      </div>

      {loading && <div className="card"><div className="card-body" style={{ color: 'var(--muted)' }}>Mengumpulkan data dari {UNITS.length} unit...</div></div>}
      {error && !loading && <div className="card"><div className="card-body" style={{ color: 'var(--red)' }}>Gagal memuat data: {error} <button className="btn btn-sm" onClick={muat} style={{ marginLeft: 8 }}>Coba lagi</button></div></div>}

      {data && total && siswa && total.siswa === 0 && (
        <div className="card">
          <div className="card-body" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 320px' }}>
              <h3 style={{ margin: 0 }}>Belum ada data di unit mana pun</h3>
              <p style={{ color: 'var(--muted)', margin: '4px 0 0', fontSize: 13 }}>
                {lihatSaja ? 'Rekapitulasi akan tampil setelah tiap unit mengisi data siswa dan tagihan.' : 'Mulai dengan mengisi tiap unit lewat menu Unit Sekolah, atau isi semua unit dengan data contoh fiktif untuk keperluan demo (profil, kelas, siswa, tarif, tagihan SPP sejak Juli, dan pembayaran).'}
              </p>
              {isi && (
                <div style={{ marginTop: 10 }}>
                  <div className="yys-bar" style={{ width: '100%', height: 10 }}><i style={{ width: `${isi.persen}%`, background: '#1C7A3C' }} /></div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{isi.persen}% · {isi.teks}</div>
                </div>
              )}
            </div>
            {!lihatSaja && <button className="btn btn-primary" onClick={jalankanDataContoh} disabled={!!isi}>{isi ? 'Mengisi...' : '✨ Isi Data Contoh'}</button>}
          </div>
        </div>
      )}

      {data && total && siswa && total.siswa > 0 && (
        <div id="cetak-pengurus">
          <div className="pgr-kop">
            <div>
              <div className="pgr-kop-judul">Rekapitulasi</div>
              <div className="pgr-kop-sub">{profilYayasan?.nama || 'Yayasan'} · tahun ajaran {ta} · keadaan per {formatTanggal(todayWIB())}</div>
            </div>
          </div>

          <div className="pgr-angka-grid">
            <Angka judul="Siswa aktif" nilai={total.siswa.toLocaleString('id-ID')} ket={`${UNITS.length} unit · +${total.baru} baru/pindahan · ${total.keluar} keluar`} warna="#1C7A3C" />
            <Angka judul={`Pemasukan ${bulanIni}`} nilai={jt(total.pemasukanIni)} ket={selisihMasuk === null ? 'belum ada pembanding' : `${selisihMasuk >= 0 ? '▲' : '▼'} ${Math.abs(selisihMasuk)}% dari bulan lalu`} warna="#2563A6" />
            <Angka judul="Tagihan terbayar" nilai={persen(total.kepatuhan)} ket={`${jt(total.terbayar)} dari ${jt(total.tertagih)} yang sudah jatuh tempo`} warna="#C98A0B" />
            <Angka judul="Total tunggakan" nilai={jt(total.tunggakan)} ket={`${total.penunggak} siswa · ${total.penunggakLama} lebih dari 3 bulan`} warna="#C0392B" />
            <Angka judul="Selisih kas tahun ajaran" nilai={jt(total.pemasukanTA - total.pengeluaranTA)} ket={`masuk ${jt(total.pemasukanTA)} · keluar ${jt(total.pengeluaranTA)}`} warna="#123D22" />
          </div>

          <div className="yys-grid">
            <Kartu judul="⚠️ Peringatan" ket="Disusun otomatis dari data semua unit">
              {peringatan.length === 0 ? <p className="pgr-kosong">✅ Tidak ada hal yang perlu diwaspadai saat ini.</p> : (
                <ul className="pgr-daftar">{peringatan.map((x, i) => <li key={i}><Titik s={x.s} />{x.t}</li>)}</ul>
              )}
            </Kartu>
            <Kartu judul="📌 Perlu Keputusan" ket="Hal yang sebaiknya dibahas di rapat pengurus">
              {keputusan.length === 0 ? <p className="pgr-kosong">Tidak ada yang menunggu keputusan.</p> : (
                <ul className="pgr-daftar">{keputusan.map((x, i) => <li key={i}><span className="pgr-unit" style={{ background: x.warna }}>{x.u.replace('Unit ', '')}</span>{x.t}</li>)}</ul>
              )}
            </Kartu>
          </div>

          <Kartu judul="Perbandingan unit" ket={`Tahun ajaran ${ta}. Warna: hijau = baik, kuning = perlu dipantau, merah = perlu perhatian.`}>
            <table className="yys-table">
              <thead><tr><th>Unit</th><th>Siswa</th><th>Tertagih s.d. hari ini</th><th>Terbayar</th><th>%</th><th>SPP {bulanIni}</th><th>Tunggakan</th><th>Selisih kas</th><th>Keadaan</th>{!lihatSaja && <th className="no-print" />}</tr></thead>
              <tbody>
                {data.map(d => {
                  const s = statusUnit(d);
                  return (
                    <tr key={d.unit.id}>
                      <td><span className="unit-dot" style={{ background: d.unit.warna, marginRight: 8 }} /><b>{d.unit.label}</b></td>
                      <td>{siswa[d.unit.id].aktif}</td>
                      <td>{formatRupiah(d.tertagihTA)}</td>
                      <td>{formatRupiah(d.terbayarTA)}</td>
                      <td><span className="yys-bar"><i style={{ width: `${Math.round((d.kepatuhanTA || 0) * 100)}%`, background: WARNA[s] }} /></span>{persen(d.kepatuhanTA)}</td>
                      <td>{persen(d.kepatuhanIni)}</td>
                      <td style={{ color: d.tunggakan > 0 ? 'var(--red)' : undefined, fontWeight: 700 }}>{formatRupiah(d.tunggakan)}</td>
                      <td>{formatRupiah(d.pemasukanTA - d.pengeluaranTA)}</td>
                      <td><span className="pgr-status" style={{ color: WARNA[s], borderColor: WARNA[s] }}><Titik s={s} />{LABEL_STATUS[s]}</span></td>
                      {!lihatSaja && <td className="no-print"><button className="btn btn-sm" onClick={() => pindahUnit(d.unit.id)}>Buka →</button></td>}
                    </tr>
                  );
                })}
                <tr className="yys-total">
                  <td>Total</td><td>{total.siswa}</td><td>{formatRupiah(total.tertagih)}</td><td>{formatRupiah(total.terbayar)}</td><td>{persen(total.kepatuhan)}</td><td />
                  <td style={{ color: 'var(--red)' }}>{formatRupiah(total.tunggakan)}</td><td>{formatRupiah(total.pemasukanTA - total.pengeluaranTA)}</td><td />{!lihatSaja && <td className="no-print" />}
                </tr>
              </tbody>
            </table>
          </Kartu>

          <div className="yys-grid">
            <Kartu judul="Tren tahun ajaran" ket="Tagihan yang jatuh tempo tiap bulan dibanding yang sudah terbayar, dan pengeluaran">
              <ResponsiveContainer width="100%" height={270}>
                <ComposedChart data={total.grafik} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" />
                  <YAxis tickFormatter={(v) => (v / 1e6) + ' jt'} width={56} />
                  <Tooltip formatter={(v) => formatRupiah(v)} />
                  <Legend />
                  <Bar dataKey="Tagihan" fill="#C9D6CD" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Terbayar" fill="#1C7A3C" radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="Pengeluaran" stroke="#C0392B" strokeWidth={2.5} dot={{ r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </Kartu>
            <Kartu judul="Umur tunggakan" ket="Makin lama tunggakan, makin sulit ditagih">
              <ResponsiveContainer width="100%" height={170}>
                <BarChart layout="vertical" data={data.map(d => ({ unit: d.unit.label, '≤ 1 bulan': d.umur.a, '1–3 bulan': d.umur.b, '> 3 bulan': d.umur.c }))} margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                  <XAxis type="number" tickFormatter={(v) => (v / 1e6) + ' jt'} />
                  <YAxis type="category" dataKey="unit" width={40} />
                  <Tooltip formatter={(v) => formatRupiah(v)} />
                  <Legend />
                  <Bar dataKey="≤ 1 bulan" stackId="u" fill="#E9C46A" />
                  <Bar dataKey="1–3 bulan" stackId="u" fill="#E07A3F" />
                  <Bar dataKey="> 3 bulan" stackId="u" fill="#C0392B" />
                </BarChart>
              </ResponsiveContainer>
              <table className="pgr-mini">
                <tbody>
                  <tr><td>≤ 1 bulan</td><td>{formatRupiah(total.umur.a)}</td></tr>
                  <tr><td>1–3 bulan</td><td>{formatRupiah(total.umur.b)}</td></tr>
                  <tr><td><b>Lebih dari 3 bulan</b></td><td style={{ color: 'var(--red)', fontWeight: 800 }}>{formatRupiah(total.umur.c)}</td></tr>
                </tbody>
              </table>
            </Kartu>
          </div>

          <Kartu judul="Pemasukan per unit" ket="Uang yang diterima tiap bulan tahun ajaran ini (SPP, biaya lain, dan pemasukan lain)">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={total.trenUnit} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" />
                <YAxis tickFormatter={(v) => (v / 1e6) + ' jt'} width={56} />
                <Tooltip formatter={(v) => formatRupiah(v)} />
                <Legend />
                {UNITS.map(u => <Line key={u.id} type="monotone" dataKey={u.label} stroke={u.warna} strokeWidth={2.5} dot={{ r: 3 }} />)}
              </LineChart>
            </ResponsiveContainer>
          </Kartu>

          <div className="yys-grid">
            <Kartu judul="Anggaran dan realisasi" ket={`Tahun ajaran ${ta}, diisi tiap unit di Laporan Keuangan › Anggaran`}>
              {anggaran === undefined ? <p className="pgr-kosong">Memuat anggaran...</p> : !anggaranAda ? (
                <p className="pgr-kosong">Belum ada anggaran tahun ajaran ini yang tercatat{anggaran === null ? ' (fitur anggaran aktif setelah Apps Script Keuangan diperbarui)' : ''}. Realisasi tetap terlihat di tabel bawah.</p>
              ) : null}
              <table className="yys-table" style={{ minWidth: 520 }}>
                <thead><tr><th>Unit</th><th>Pemasukan (anggaran / realisasi)</th><th>Pengeluaran (anggaran / realisasi)</th></tr></thead>
                <tbody>
                  {data.map(d => {
                    const a = d.anggaran?.ada ? d.anggaran : null;
                    const pk = a && a.pengeluaran > 0 ? d.pengeluaranTA / a.pengeluaran : null;
                    const pm = a && a.pemasukan > 0 ? d.pemasukanTA / a.pemasukan : null;
                    return (
                      <tr key={d.unit.id}>
                        <td><span className="unit-dot" style={{ background: d.unit.warna, marginRight: 8 }} /><b>{d.unit.label}</b></td>
                        <td>{a ? jt(a.pemasukan) : '–'} / <b>{jt(d.pemasukanTA)}</b>{pm !== null && <span className="pgr-pct"> ({persen(pm)})</span>}</td>
                        <td>{a ? jt(a.pengeluaran) : '–'} / <b>{jt(d.pengeluaranTA)}</b>{pk !== null && <span className="pgr-pct" style={{ color: pk > 1 ? 'var(--red)' : undefined }}> ({persen(pk)})</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Kartu>
            <Kartu judul="Beasiswa dan bantuan" ket={`Tahun ajaran ${ta}`}>
              <table className="yys-table" style={{ minWidth: 460 }}>
                <thead><tr><th>Unit</th><th>Penerima aktif</th><th>Potongan tersalur</th><th>Bantuan pihak luar</th><th>Menunggu</th></tr></thead>
                <tbody>
                  {data.map(d => (
                    <tr key={d.unit.id}>
                      <td><span className="unit-dot" style={{ background: d.unit.warna, marginRight: 8 }} /><b>{d.unit.label}</b></td>
                      <td>{d.beasiswa.penerima} siswa</td>
                      <td>{formatRupiah(d.beasiswa.potonganTA)}</td>
                      <td>{formatRupiah(d.beasiswa.bantuanLuar)}</td>
                      <td>{d.beasiswa.pengajuan || '–'}</td>
                    </tr>
                  ))}
                  <tr className="yys-total">
                    <td>Total</td><td>{data.reduce((s, d) => s + d.beasiswa.penerima, 0)} siswa</td>
                    <td>{formatRupiah(data.reduce((s, d) => s + d.beasiswa.potonganTA, 0))}</td>
                    <td>{formatRupiah(data.reduce((s, d) => s + d.beasiswa.bantuanLuar, 0))}</td>
                    <td>{data.reduce((s, d) => s + d.beasiswa.pengajuan, 0) || '–'}</td>
                  </tr>
                </tbody>
              </table>
            </Kartu>
          </div>

          <Kartu judul="Arah jangka panjang" ket="Penerimaan siswa dan berapa lulusan yang melanjutkan di yayasan sendiri">
            <table className="yys-table">
              <thead><tr><th>Unit</th><th>Siswa aktif</th><th>Siswa baru & pindahan</th><th>Lanjutan dari unit yayasan</th><th>Keluar (pindah/berhenti)</th><th>Lulusan melanjutkan di yayasan</th></tr></thead>
              <tbody>
                {UNITS.map(u => {
                  const s = siswa[u.id];
                  return (
                    <tr key={u.id}>
                      <td><span className="unit-dot" style={{ background: u.warna, marginRight: 8 }} /><b>{u.label}</b></td>
                      <td>{s.aktif}</td><td>{s.baru}</td><td>{s.lanjutan}</td>
                      <td style={{ color: s.keluar > 0 ? 'var(--red)' : undefined }}>{s.keluar}</td>
                      <td>{s.tujuan ? (s.lulus > 0 ? <><span className="yys-bar"><i style={{ width: `${Math.round(s.lanjut / s.lulus * 100)}%`, background: u.warna }} /></span>{s.lanjut} dari {s.lulus} ke {s.tujuan.label} ({persen(s.lanjut / s.lulus)})</> : <span style={{ color: 'var(--muted)' }}>belum ada lulusan</span>) : <span style={{ color: 'var(--muted)' }}>jenjang terakhir</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Kartu>
          <p className="pgr-catatan">Angka dihitung otomatis dari data tiap unit. Tunggakan = tagihan yang sudah lewat jatuh tempo dan belum lunas, setelah potongan beasiswa. Pemasukan tidak termasuk pemutihan.</p>
        </div>
      )}
    </Page>
  );
}
