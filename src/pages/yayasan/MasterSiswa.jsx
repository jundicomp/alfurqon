import { useMemo, useState } from 'react';
import Page from '../../components/layout/Page';
import BadgeBaru from '../../components/common/BadgeBaru';
import InfoCard from '../../components/common/InfoCard';
import { IconUsers, IconAlertCircle } from '../../components/common/icons';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import useTabAccess from '../../hooks/useTabAccess';
import { UNITS } from '../../config/units';
import { postKeUnit, addLogEntry } from '../../services/googleSheets';
import useDataYayasan, { labelWaktuData } from '../../hooks/useDataYayasan';
import { todayWIB } from '../../db/helpers';
import {
  siapkanDataYayasan, masterSiswa, kandidatLanjutJenjang, barisSiswaLanjutan, kategoriPerluDisalin,
} from '../../db/masterSiswaHelpers';

// Master Siswa Yayasan (v1.35.0, tampilan Yayasan): siswa semua unit dalam satu daftar,
// lanjut jenjang TK -> SD -> SMP -> SMA tanpa daftar ulang. (Diskon Saudara pindah ke menu
// Beasiswa tiap unit sejak v1.42.0, lihat BeasiswaSaudaraTab.jsx.)
const SHEETS_MASTER = ['siswa', 'kelas', 'tahunAjaran'];
// 'konfirmasiTransfer' ikut diminta HANYA untuk mengecek versi Apps Script Keuangan:
// versi lama tidak mengenal sheet itu (dan juga belum punya kolom potongan persen).
const SHEETS_KEU = ['beasiswaKategori', 'beasiswaSiswa', 'konfirmasiTransfer'];
const PERMINTAAN = { master: SHEETS_MASTER, keuangan: SHEETS_KEU };

const chip = (u) => <span className="badge" style={{ background: u.soft, color: u.warna, fontWeight: 700 }}>{u.label}</span>;
const namaTingkat = (t) => (/^\d+$/.test(t) ? 'kelas ' + t : t);
const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

export default function MasterSiswa() {
  const { tab, setTab, bolehTab } = useTabAccess('master-siswa', ['siswa', 'jenjang']);
  const { data: mentah, waktu, memperbarui, error, muat } = useDataYayasan(PERMINTAAN);
  const raw = useMemo(() => mentah && { m: mentah.master, k: mentah.keuangan, keuTerbaru: UNITS.some(u => Array.isArray(mentah.keuangan?.[u.id]?.konfirmasiTransfer)) }, [mentah]);
  const [nowMs] = useState(() => new Date(todayWIB() + 'T12:00:00').getTime());

  const perUnit = useMemo(() => raw && siapkanDataYayasan(raw.m, raw.k), [raw]);

  return (
    <Page pageId="master-siswa" title="Master Siswa Yayasan" path="Yayasan / Master Siswa">
      <div className="card">
        <div className="seg-tabs">
          {bolehTab('siswa') && <button className={`seg-tab ${tab === 'siswa' ? 'active' : ''}`} onClick={() => setTab('siswa')}>🗂️ SEMUA SISWA<BadgeBaru id="tab.master.siswa" /></button>}
          {bolehTab('jenjang') && <button className={`seg-tab ${tab === 'jenjang' ? 'active' : ''}`} onClick={() => setTab('jenjang')}>🎓 LANJUT JENJANG<BadgeBaru id="tab.master.jenjang" /></button>}
        </div>
        <div className="card-body" style={{ background: 'transparent', padding: 20 }}>
          {!perUnit && !error && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat data semua unit...</p>}
          {perUnit && <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--muted)', margin: '-8px 0 8px' }}>{labelWaktuData(waktu, memperbarui)}</div>}
          {error && <p style={{ fontSize: 13, color: 'var(--red)' }}>{error}</p>}
          {perUnit && tab === 'siswa' && bolehTab('siswa') && <SemuaSiswa perUnit={perUnit} nowMs={nowMs} />}
          {perUnit && tab === 'jenjang' && bolehTab('jenjang') && <LanjutJenjang perUnit={perUnit} nowMs={nowMs} keuTerbaru={raw.keuTerbaru} muat={muat} />}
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
