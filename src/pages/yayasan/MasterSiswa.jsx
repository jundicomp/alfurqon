import { useCallback, useEffect, useMemo, useState } from 'react';
import Page from '../../components/layout/Page';
import BadgeBaru from '../../components/common/BadgeBaru';
import InfoCard from '../../components/common/InfoCard';
import { IconUsers, IconAlertCircle } from '../../components/common/icons';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import useTabAccess from '../../hooks/useTabAccess';
import { UNITS } from '../../config/units';
import { fetchMultiUnit, postKeUnit, isConfigured, addLogEntry } from '../../services/googleSheets';
import { todayWIB, formatTanggalTampil } from '../../db/helpers';
import {
  siapkanDataYayasan, masterSiswa, kandidatLanjutJenjang, barisSiswaLanjutan, kategoriPerluDisalin,
  rencanaDiskonSaudara, barisKategoriSaudara, KATEGORI_SAUDARA,
} from '../../db/masterSiswaHelpers';
import { barisSheetBeasiswaSiswa } from '../../db/beasiswaFields';

// Master Siswa Yayasan (v1.35.0, tampilan Yayasan): siswa semua unit dalam satu daftar,
// lanjut jenjang TK -> SD -> SMP -> SMA tanpa daftar ulang, dan diskon saudara otomatis.
const SHEETS_MASTER = ['siswa', 'kelas', 'tahunAjaran'];
// 'konfirmasiTransfer' ikut diminta HANYA untuk mengecek versi Apps Script Keuangan:
// versi lama tidak mengenal sheet itu (dan juga belum punya kolom potongan persen).
const SHEETS_KEU = ['beasiswaKategori', 'beasiswaSiswa', 'konfirmasiTransfer'];
const PERSEN_KEY = 'diskonSaudara_v1';

const chip = (u) => <span className="badge" style={{ background: u.soft, color: u.warna, fontWeight: 700 }}>{u.label}</span>;
const namaTingkat = (t) => (/^\d+$/.test(t) ? 'kelas ' + t : t);
const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

export default function MasterSiswa() {
  const { tab, setTab, bolehTab } = useTabAccess('master-siswa', ['siswa', 'jenjang', 'saudara']);
  const [raw, setRaw] = useState(null);
  const [error, setError] = useState(null);
  const [nowMs] = useState(() => new Date(todayWIB() + 'T12:00:00').getTime());

  const muat = useCallback(async () => {
    if (!isConfigured('master') || !isConfigured('keuangan')) { setError('Koneksi Google Sheets belum diatur.'); return; }
    setError(null);
    try {
      const ids = UNITS.map(u => u.id);
      const [m, k] = await Promise.all([fetchMultiUnit(ids, SHEETS_MASTER, 'master'), fetchMultiUnit(ids, SHEETS_KEU, 'keuangan')]);
      setRaw({ m, k, keuTerbaru: ids.some(id => Array.isArray(k?.[id]?.konfirmasiTransfer)) });
    } catch (err) { setError(err.message); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const perUnit = useMemo(() => raw && siapkanDataYayasan(raw.m, raw.k), [raw]);

  return (
    <Page pageId="master-siswa" title="Master Siswa Yayasan" path="Yayasan / Master Siswa">
      <div className="card">
        <div className="seg-tabs">
          {bolehTab('siswa') && <button className={`seg-tab ${tab === 'siswa' ? 'active' : ''}`} onClick={() => setTab('siswa')}>🗂️ SEMUA SISWA<BadgeBaru id="tab.master.siswa" /></button>}
          {bolehTab('jenjang') && <button className={`seg-tab ${tab === 'jenjang' ? 'active' : ''}`} onClick={() => setTab('jenjang')}>🎓 LANJUT JENJANG<BadgeBaru id="tab.master.jenjang" /></button>}
          {bolehTab('saudara') && <button className={`seg-tab ${tab === 'saudara' ? 'active' : ''}`} onClick={() => setTab('saudara')}>👨‍👩‍👧 DISKON SAUDARA<BadgeBaru id="tab.master.saudara" /></button>}
        </div>
        <div className="card-body" style={{ background: 'transparent', padding: 20 }}>
          {!perUnit && !error && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat data semua unit...</p>}
          {error && <p style={{ fontSize: 13, color: 'var(--red)' }}>{error}</p>}
          {perUnit && tab === 'siswa' && bolehTab('siswa') && <SemuaSiswa perUnit={perUnit} nowMs={nowMs} />}
          {perUnit && tab === 'jenjang' && bolehTab('jenjang') && <LanjutJenjang perUnit={perUnit} nowMs={nowMs} keuTerbaru={raw.keuTerbaru} muat={muat} />}
          {perUnit && tab === 'saudara' && bolehTab('saudara') && <DiskonSaudara perUnit={perUnit} nowMs={nowMs} keuTerbaru={raw.keuTerbaru} muat={muat} />}
        </div>
      </div>
    </Page>
  );
}

// ---------------------------------------------------------------------------------
function SemuaSiswa({ perUnit, nowMs }) {
  const [cari, setCari] = useState('');
  const [unit, setUnit] = useState('');
  const [status, setStatus] = useState('Aktif');
  const [hanyaLintas, setHanyaLintas] = useState(false);
  const daftar = useMemo(() => masterSiswa(perUnit, nowMs), [perUnit, nowMs]);
  const tampil = useMemo(() => {
    const t = cari.trim().toLowerCase();
    return daftar.filter(m => (!unit || m.sekarang.unit.id === unit) && (!status || m.sekarang.status === status)
      && (!hanyaLintas || m.jejak.length > 1)
      && (!t || m.nama.toLowerCase().includes(t) || m.nisn.toLowerCase().includes(t) || m.idKeluarga.toLowerCase().includes(t)));
  }, [daftar, cari, unit, status, hanyaLintas]);
  const stat = {
    aktif: daftar.filter(m => m.sekarang.status === 'Aktif').length,
    lintas: daftar.filter(m => m.jejak.length > 1).length,
    ganda: daftar.filter(m => m.ganda).length,
    tanpaNisn: daftar.filter(m => !m.nisn).length,
  };

  return (
    <>
      <div className="info-grid" style={{ marginBottom: 16 }}>
        <InfoCard icon={IconUsers} color="c-green" value={stat.aktif} label="Siswa Aktif Yayasan" />
        <InfoCard icon={IconUsers} color="c-blue" value={stat.lintas} label="Pernah di Lebih dari 1 Unit" />
        <InfoCard icon={IconAlertCircle} color="c-red" value={stat.ganda} label="Aktif di 2 Unit (perlu dicek)" />
        <InfoCard icon={IconAlertCircle} color="c-gold" value={stat.tanpaNisn} label="Tanpa NISN" />
      </div>
      <div className="card">
        <div className="card-head">
          <div><h3>🗂️ Master Siswa Yayasan</h3><p>Satu siswa = satu NISN (nomor induk yayasan). Jejak menunjukkan unit yang pernah diikuti, dari TK sampai SMA.</p></div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
            <input type="text" placeholder="Cari nama / NISN / ID keluarga..." value={cari} onChange={e => setCari(e.target.value)} style={{ ...sel, minWidth: 220 }} />
            <select value={unit} onChange={e => setUnit(e.target.value)} style={sel}><option value="">Semua unit</option>{UNITS.map(u => <option key={u.id} value={u.id}>{u.label}</option>)}</select>
            <select value={status} onChange={e => setStatus(e.target.value)} style={sel}><option value="">Semua status</option>{['Aktif', 'Lulus', 'Pindah', 'Berhenti'].map(s => <option key={s}>{s}</option>)}</select>
            <label style={{ display: 'flex', gap: 5, alignItems: 'center' }}><input type="checkbox" checked={hanyaLintas} onChange={e => setHanyaLintas(e.target.checked)} style={{ width: 'auto' }} /> Lintas unit</label>
          </div>
        </div>
        <div className="card-body" style={{ overflowX: 'auto' }}>
          <table style={{ width: "100%", fontSize: 12.5 }}>
            <thead><tr><th>NISN</th><th>Nama</th><th>Sekarang</th><th>Jejak di Yayasan</th><th>ID Keluarga</th><th>Beasiswa berlaku</th></tr></thead>
            <tbody>
              {tampil.slice(0, 300).map(m => (
                <tr key={m.nisn || m.sekarang.id + m.sekarang.unit.id}>
                  <td>{m.nisn || <span style={{ color: 'var(--red)' }}>kosong</span>}</td>
                  <td><b>{m.nama}</b>{m.ganda && <span className="badge badge-red" style={{ marginLeft: 6 }}>aktif di 2 unit</span>}</td>
                  <td>{chip(m.sekarang.unit)} {m.sekarang.rombel || m.sekarang.kelasTingkat} · {m.sekarang.status}</td>
                  <td>{m.jejak.map((s, i) => <span key={i}>{i > 0 && ' → '}<span style={{ color: s.unit.warna, fontWeight: 600 }}>{s.unit.label}</span>{s.status !== 'Aktif' && <span style={{ color: 'var(--muted)' }}> ({s.status.toLowerCase()})</span>}</span>)}</td>
                  <td>{m.idKeluarga || '-'}</td>
                  <td style={{ fontSize: 11.5 }}>{m.beasiswa.map(b => b.kategoriBeasiswa).join(', ') || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {tampil.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Tidak ada siswa yang cocok.</p>}
          {tampil.length > 300 && <p style={{ fontSize: 12, color: 'var(--muted)' }}>Menampilkan 300 dari {tampil.length} siswa. Persempit pencarian.</p>}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------------
function LanjutJenjang({ perUnit, nowMs, keuTerbaru, muat }) {
  const { toast } = useAppData();
  const { currentUser } = useAuth();
  const kandidat = useMemo(() => kandidatLanjutJenjang(perUnit, nowMs), [perUnit, nowMs]);
  const [pilih, setPilih] = useState({});
  const [rombel, setRombel] = useState({});
  const [bawaBeasiswa, setBawaBeasiswa] = useState(true);
  const [proses, setProses] = useState('');

  const perAsal = UNITS.map(u => ({ asal: u, daftar: kandidat.filter(s => s.asal.id === u.id) })).filter(g => g.daftar.length);
  const terpilih = kandidat.filter(s => s.statusLanjut === 'siap' && pilih[s.asal.id + s.nisn] !== false);

  async function daftarkan(asalId) {
    const daftar = terpilih.filter(s => s.asal.id === asalId);
    if (!daftar.length) return;
    const tujuan = daftar[0].tujuan;
    const pt = perUnit[tujuan.id];
    const jmlBeasiswa = bawaBeasiswa ? daftar.reduce((n, s) => n + s.beasiswa.length, 0) : 0;
    if (jmlBeasiswa && !keuTerbaru) { toast('Beasiswa belum bisa ikut dipindah: Apps Script Keuangan belum versi terbaru. Matikan centang "Bawa beasiswa" atau perbarui Apps Script dulu.', 'error'); return; }
    if (!window.confirm(`Daftarkan ${daftar.length} lulusan ${daftar[0].asal.label} sebagai siswa ${tujuan.label} ${namaTingkat(tujuan.tingkat[0])}${jmlBeasiswa ? ` (beserta ${jmlBeasiswa} beasiswa)` : ''}?`)) return;
    setProses(asalId);
    const hariIni = todayWIB();
    const taLabel = pt.taAktif?.label || '';
    try {
      await postKeUnit(tujuan.id, { action: 'bulkAdd', sheet: 'siswa', rows: daftar.map(s => barisSiswaLanjutan(s, tujuan, rombel[asalId] || '')) });
      if (taLabel) {
        const wali = pt.kelas.find(k => k.tingkat === tujuan.tingkat[0] && k.namaKelas === rombel[asalId])?.waliKelas || '';
        await postKeUnit(tujuan.id, { action: 'bulkAdd', sheet: 'riwayatAkademik', rows: daftar.map(s => ({
          NISN: s.nisn, 'Nama Siswa': s.nama, 'Tahun Ajaran': taLabel, 'Kelas/Tingkat': tujuan.tingkat[0], Rombel: rombel[asalId] || '',
          'Wali Kelas': wali, Status: 'Aktif', Tanggal: hariIni, Keterangan: `Lanjutan dari ${s.asal.label} yayasan`,
        })) });
      }
      if (jmlBeasiswa) {
        const katBaru = new Map();
        daftar.forEach(s => s.beasiswa.forEach(b => {
          const baris = kategoriPerluDisalin(b.kategoriBeasiswa, perUnit, asalId, tujuan.id);
          if (baris) katBaru.set(b.kategoriBeasiswa, baris);
        }));
        if (katBaru.size) await postKeUnit(tujuan.id, { action: 'bulkAdd', sheet: 'beasiswaKategori', rows: [...katBaru.values()] }, 'keuangan');
        await postKeUnit(tujuan.id, { action: 'bulkAdd', sheet: 'beasiswaSiswa', rows: daftar.flatMap(s => s.beasiswa.map(b => ({
          NISN: s.nisn, 'Nama Siswa': s.nama, 'Kategori Beasiswa': b.kategoriBeasiswa, 'Tanggal Mulai': hariIni,
          Keterangan: `Lanjutan dari ${s.asal.label}${b.keterangan ? ': ' + b.keterangan : ''}`, 'Tanggal Berakhir': b.tanggalBerakhir,
          Status: 'Disetujui', 'Tahun Ajaran': taLabel, 'Diproses Oleh': currentUser?.nama || '', 'Evaluasi Terakhir': '',
        }))) }, 'keuangan');
      }
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: 'Lanjut Jenjang', modul: 'Master Siswa Yayasan', detail: `${daftar.length} siswa ${daftar[0].asal.label} → ${tujuan.label}${jmlBeasiswa ? `, ${jmlBeasiswa} beasiswa` : ''}` });
      toast(`${daftar.length} siswa terdaftar di ${tujuan.label}.`);
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setProses(''); }
  }

  const LABEL = { siap: ['Siap didaftarkan', 'badge-green'], belumLulus: ['Belum diluluskan', 'badge-gold'], sudah: ['Sudah terdaftar', 'badge-muted'] };

  return (
    <>
      <div className="card" style={{ background: 'var(--gold-soft)', marginBottom: 16 }}>
        <div className="card-body" style={{ fontSize: 12.5, color: '#8a5b00' }}>
          Lulusan TK B, kelas 6, dan kelas 9 bisa langsung didaftarkan ke SD, SMP, atau SMA yayasan tanpa mengisi data ulang
          (data siswa, orang tua, dan ID Keluarga ikut tersalin; NISN tetap sama). Siswa yang masih <b>Belum diluluskan</b> perlu
          diproses dulu di menu Kenaikan Kelas unitnya (keputusan: Lulus).
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8, fontWeight: 700 }}>
            <input type="checkbox" checked={bawaBeasiswa} onChange={e => setBawaBeasiswa(e.target.checked)} style={{ width: 'auto' }} />
            Bawa beasiswa yang masih berlaku ke jenjang berikutnya<BadgeBaru id="master.beasiswa-ikut" />
          </label>
        </div>
      </div>
      {perAsal.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada siswa di tingkat akhir TK, SD, atau SMP.</p>}
      {perAsal.map(({ asal, daftar }) => {
        const tujuan = daftar[0].tujuan;
        const rombelTujuan = perUnit[tujuan.id].kelas.filter(k => k.tingkat === tujuan.tingkat[0] && k.namaKelas);
        const nSiap = terpilih.filter(s => s.asal.id === asal.id).length;
        return (
          <div key={asal.id} className="card" style={{ marginBottom: 16 }}>
            <div className="card-head">
              <div><h3>{chip(asal)} {namaTingkat(asal.tingkat[asal.tingkat.length - 1])} → {chip(tujuan)} {namaTingkat(tujuan.tingkat[0])}</h3>
                <p>{daftar.filter(s => s.statusLanjut === 'siap').length} siap · {daftar.filter(s => s.statusLanjut === 'belumLulus').length} belum diluluskan · {daftar.filter(s => s.statusLanjut === 'sudah').length} sudah terdaftar</p></div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 12.5 }}>
                <label>Rombel tujuan&nbsp;
                  <select value={rombel[asal.id] || ''} onChange={e => setRombel(r => ({ ...r, [asal.id]: e.target.value }))} style={sel}>
                    <option value="">— atur nanti —</option>
                    {rombelTujuan.map(k => <option key={k.namaKelas} value={k.namaKelas}>{k.namaKelas}</option>)}
                  </select>
                </label>
                <button className="btn btn-sm btn-primary" disabled={!nSiap || !!proses} onClick={() => daftarkan(asal.id)}>
                  {proses === asal.id ? 'Memproses...' : `🎓 Daftarkan ${nSiap} siswa ke ${tujuan.label}`}
                </button>
              </div>
            </div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table style={{ width: "100%", fontSize: 12.5 }}>
                <thead><tr><th style={{ width: 30 }}></th><th>Nama</th><th>NISN</th><th>Kelas</th><th>Status</th><th>Beasiswa yang ikut</th></tr></thead>
                <tbody>
                  {daftar.map(s => {
                    const key = s.asal.id + s.nisn;
                    return (
                      <tr key={key + s.no}>
                        <td>{s.statusLanjut === 'siap' && <input type="checkbox" checked={pilih[key] !== false} onChange={e => setPilih(p => ({ ...p, [key]: e.target.checked }))} style={{ width: 'auto' }} />}</td>
                        <td><b>{s.nama}</b></td><td>{s.nisn}</td><td>{s.rombel || s.kelasTingkat}</td>
                        <td><span className={`badge ${LABEL[s.statusLanjut][1]}`}>{LABEL[s.statusLanjut][0]}</span></td>
                        <td style={{ fontSize: 11.5 }}>{bawaBeasiswa && s.beasiswa.length ? s.beasiswa.map(b => b.kategoriBeasiswa).join(', ') : '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------------
function DiskonSaudara({ perUnit, nowMs, keuTerbaru, muat }) {
  const { toast } = useAppData();
  const { currentUser } = useAuth();
  const [persen, setPersen] = useState(() => {
    try { return { persen2: 10, persen3: 15, ...JSON.parse(localStorage.getItem(PERSEN_KEY) || '{}') }; } catch { return { persen2: 10, persen3: 15 }; }
  });
  const [cari, setCari] = useState('');
  const [proses, setProses] = useState(false);
  const p2 = Math.min(100, Math.max(0, Number(persen.persen2) || 0));
  const p3 = Math.min(100, Math.max(0, Number(persen.persen3) || 0));
  const rencana = useMemo(() => rencanaDiskonSaudara(perUnit, { persen2: p2, persen3: p3 }, nowMs), [perUnit, p2, p3, nowMs]);

  const semuaAnak = rencana.keluarga.flatMap(k => k.anak);
  const tambah = semuaAnak.filter(a => a.aksi === 'tambah');
  const t = cari.trim().toLowerCase();
  const tampil = rencana.keluarga.filter(k => !t || k.id.toLowerCase().includes(t) || k.anak.some(a => a.nama.toLowerCase().includes(t)));

  // Kategori yg perlu dibuat / disesuaikan persennya di tiap unit.
  function perubahanKategori() {
    const hasil = [];
    UNITS.forEach(u => {
      const dipakai = new Set(semuaAnak.filter(a => a.unit.id === u.id && (a.aksi === 'tambah' || a.aksi === 'tetap')).map(a => a.target));
      [2, 3].forEach(urutan => {
        const nama = KATEGORI_SAUDARA[urutan];
        const pr = urutan === 2 ? p2 : p3;
        const ada = perUnit[u.id].bKat.find(k => k.nama === nama);
        if (ada && (ada.potonganSpp !== pr || ada.tipePotongan !== 'Persen')) hasil.push({ unit: u, action: 'update', row: barisKategoriSaudara(urutan, pr, ada.no) });
        else if (!ada && dipakai.has(nama)) hasil.push({ unit: u, action: 'add', row: barisKategoriSaudara(urutan, pr) });
      });
    });
    return hasil;
  }

  async function terapkan() {
    if (!keuTerbaru) { toast('Diskon Saudara memakai potongan persen yang butuh Apps Script Keuangan versi terbaru. Perbarui Apps Script dulu.', 'error'); return; }
    const kat = perubahanKategori();
    if (!tambah.length && !rencana.hentikan.length && !kat.length) { toast('Tidak ada perubahan. Semua diskon saudara sudah sesuai.'); return; }
    if (!window.confirm(`Terapkan Diskon Saudara?\n\n• ${tambah.length} siswa mendapat diskon baru\n• ${rencana.hentikan.length} diskon dihentikan (tidak lagi berhak)\n• ${kat.length} pengaturan kategori dibuat/disesuaikan\n\nPotongan berlaku untuk tagihan SPP yang belum dibayar.`)) return;
    setProses(true);
    localStorage.setItem(PERSEN_KEY, JSON.stringify({ persen2: p2, persen3: p3 }));
    const hariIni = todayWIB();
    const oleh = currentUser?.nama || '';
    try {
      for (const k of kat) {
        await postKeUnit(k.unit.id, k.action === 'add' ? { action: 'add', sheet: 'beasiswaKategori', row: k.row } : { action: 'update', sheet: 'beasiswaKategori', row: k.row }, 'keuangan');
      }
      for (const u of UNITS) {
        const rows = tambah.filter(a => a.unit.id === u.id).map(a => ({
          NISN: a.nisn, 'Nama Siswa': a.nama, 'Kategori Beasiswa': a.target, 'Tanggal Mulai': hariIni,
          Keterangan: `Otomatis: anak ke-${a.urutan} keluarga ${a.idKeluarga}`, 'Tanggal Berakhir': '',
          Status: 'Disetujui', 'Tahun Ajaran': perUnit[u.id].taAktif?.label || '', 'Diproses Oleh': oleh, 'Evaluasi Terakhir': '',
        }));
        if (rows.length) await postKeUnit(u.id, { action: 'bulkAdd', sheet: 'beasiswaSiswa', rows }, 'keuangan');
      }
      for (const b of rencana.hentikan) {
        await postKeUnit(b.unit.id, { action: 'update', sheet: 'beasiswaSiswa', row: barisSheetBeasiswaSiswa(b, { Status: 'Berhenti', 'Tanggal Berakhir': hariIni, 'Diproses Oleh': oleh }) }, 'keuangan');
      }
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: 'Terapkan Diskon Saudara', modul: 'Master Siswa Yayasan', detail: `anak ke-2 ${p2}%, ke-3 dst ${p3}% · ${tambah.length} baru, ${rencana.hentikan.length} dihentikan` });
      toast('Diskon Saudara diterapkan.');
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setProses(false); }
  }

  const AKSI = { penuh: ['Bayar penuh', 'badge-muted'], tambah: ['Akan ditambah', 'badge-gold'], tetap: ['Sudah berjalan', 'badge-green'], lewati: ['Punya beasiswa lain', 'badge-blue'] };
  const inp = { ...sel, width: 70 };

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div><h3>👨‍👩‍👧 Diskon Saudara Otomatis</h3>
            <p>Untuk keluarga yang punya lebih dari satu anak aktif di yayasan (ID Keluarga sama, unit mana pun). Anak tertua membayar penuh;
              adik-adiknya mendapat potongan SPP. Siswa yang sudah menerima beasiswa lain tidak digabung potongannya.</p></div>
        </div>
        <div className="card-body" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', fontSize: 13 }}>
          <label>Anak ke-2: <input type="number" min="0" max="100" value={persen.persen2} onChange={e => setPersen(p => ({ ...p, persen2: e.target.value }))} style={inp} /> %</label>
          <label>Anak ke-3 dst.: <input type="number" min="0" max="100" value={persen.persen3} onChange={e => setPersen(p => ({ ...p, persen3: e.target.value }))} style={inp} /> %</label>
          <button className="btn btn-primary btn-sm" onClick={terapkan} disabled={proses}>{proses ? 'Menerapkan...' : `✔ Terapkan (${tambah.length} baru, ${rencana.hentikan.length} dihentikan)`}</button>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Jalankan ulang tiap awal tahun ajaran atau setelah ada siswa baru / lulus.</span>
        </div>
        {!keuTerbaru && <div className="card-body" style={{ paddingTop: 0, fontSize: 12.5, color: 'var(--red)' }}>Tombol Terapkan baru bisa dipakai setelah Apps Script Keuangan diperbarui ke versi terbaru (potongan persen).</div>}
      </div>

      {rencana.hentikan.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-head"><div><h3>⏹️ Akan dihentikan ({rencana.hentikan.length})</h3><p>Diskon saudara yang masih berjalan tapi siswanya tidak lagi berhak (mis. kakaknya sudah lulus dari yayasan, atau persentasenya berubah tingkat).</p></div></div>
          <div className="card-body" style={{ fontSize: 12.5 }}>
            {rencana.hentikan.map(b => <div key={b.unit.id + b.no}>{chip(b.unit)} {b.namaSiswa} · {b.kategoriBeasiswa} · sejak {formatTanggalTampil(b.tanggalMulai)}</div>)}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <div><h3>Keluarga dengan lebih dari satu anak ({rencana.keluarga.length})</h3><p>Urutan anak berdasarkan tanggal lahir (tertua = anak ke-1).</p></div>
          <input type="text" placeholder="Cari nama / ID keluarga..." value={cari} onChange={e => setCari(e.target.value)} style={{ ...sel, minWidth: 220 }} />
        </div>
        <div className="card-body" style={{ overflowX: 'auto' }}>
          {rencana.keluarga.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada keluarga dengan lebih dari satu anak aktif. Isi ID Keluarga di Data Siswa atau lewat menu Data Keluarga.</p>}
          {tampil.length > 0 && (
            <table style={{ width: "100%", fontSize: 12.5 }}>
              <thead><tr><th>ID Keluarga</th><th>Anak ke-</th><th>Nama</th><th>Unit</th><th>Tanggal Lahir</th><th>Potongan SPP</th><th>Keterangan</th></tr></thead>
              <tbody>
                {tampil.flatMap(k => k.anak.map((a, i) => (
                  <tr key={k.id + a.unit.id + a.nisn} style={i === 0 ? { borderTop: '2px solid var(--border)' } : undefined}>
                    <td>{i === 0 ? <b>{k.id}</b> : ''}</td>
                    <td>{a.urutan}</td>
                    <td>{a.nama}</td>
                    <td>{chip(a.unit)} {a.rombel || a.kelasTingkat}</td>
                    <td>{a.tanggalLahir ? formatTanggalTampil(a.tanggalLahir) : '-'}</td>
                    <td><b>{a.persen ? `${a.persen}%` : '-'}</b></td>
                    <td><span className={`badge ${AKSI[a.aksi][1]}`}>{AKSI[a.aksi][0]}</span>{a.aksi === 'lewati' && <span style={{ fontSize: 11, color: 'var(--muted)' }}> {a.beasiswaLain}</span>}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
