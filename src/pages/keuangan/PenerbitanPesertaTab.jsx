import { useMemo, useState } from 'react';
import { bulkAddToSheet, addLogEntry } from '../../services/googleSheets';
import { formatRupiah, todayWIB, parseTanggalFleksibel } from '../../db/helpers';
import { nominalSppSaatTerbit, keteranganPotongan } from '../../db/beasiswaFields';
import { TIPE_LAYANAN, namaTagihanLayanan, bulanTahunAjaran } from '../../db/tarifFields';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

// Biaya kegiatan per kelas & layanan pilihan (v1.36.0). Beda dgn "Penerbitan Lain" yg
// menagih SEMUA siswa satu tingkat: di sini petugas MEMILIH peserta (study tour hanya yg
// ikut, catering/antar-jemput hanya yg berlangganan). Hasilnya tetap tagihan Biaya Lain
// biasa, jadi otomatis muncul di Pembayaran, Tunggakan, Kartu, portal orang tua & laporan.
// Layanan bulanan ditagih per bulan: nama tagihannya "<Jenis> - <Bulan> <Tahun>".
const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

export default function PenerbitanPesertaTab() {
  const { tahunAjaranAktif, tarif, siswa, tagihanLain, tagihanLainLoaded, refreshTagihanLain, toast, beasiswaSiswa, beasiswaKategori } = useAppData();
  const { currentUser } = useAuth();
  const [tarifId, setTarifId] = useState('');
  const [bulanKey, setBulanKey] = useState('');
  const [jatuhTempo, setJatuhTempo] = useState(todayWIB());
  const [fKelas, setFKelas] = useState('');
  const [fRombel, setFRombel] = useState('');
  const [cari, setCari] = useState('');
  const [pilih, setPilih] = useState(() => new Set());
  const [proses, setProses] = useState(false);

  const taLabel = tahunAjaranAktif?.label || '';
  const daftarTarif = useMemo(() => tarif.filter(t => t.tahunAjaran === taLabel && t.tipe !== 'Bulanan (SPP)'), [tarif, taLabel]);
  const t = daftarTarif.find(x => x.id === tarifId) || null;
  const layanan = t?.tipe === TIPE_LAYANAN;
  const bulanList = useMemo(() => bulanTahunAjaran(taLabel), [taLabel]);
  const bulan = bulanList.find(b => b.key === bulanKey) || null;
  const namaTagihan = t ? (layanan ? (bulan ? namaTagihanLayanan(t.jenis, bulan) : '') : t.jenis) : '';

  const siswaAktif = useMemo(() => siswa.filter(s => (s.status || 'Aktif') === 'Aktif'), [siswa]);
  const tagihanTA = useMemo(() => tagihanLain.filter(x => x.tahunAjaran === taLabel), [tagihanLain, taLabel]);
  const sudah = useMemo(() => new Set(tagihanTA.filter(x => x.label === namaTagihan).map(x => x.nisn)), [tagihanTA, namaTagihan]);
  // Peserta sebelumnya: siswa yg pernah ditagih tarif ini (bulan mana pun) di tahun ajaran ini.
  const pesertaLama = useMemo(() => {
    if (!t) return new Set();
    return new Set(tagihanTA.filter(x => x.label === t.jenis || x.label.startsWith(t.jenis + ' - ')).map(x => x.nisn));
  }, [tagihanTA, t]);

  const kelasOpsi = [...new Set(siswaAktif.map(s => s.kelasTingkat).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  const rombelOpsi = [...new Set(siswaAktif.filter(s => !fKelas || s.kelasTingkat === fKelas).map(s => s.rombel).filter(Boolean))].sort();
  const tampil = siswaAktif.filter(s => (!fKelas || s.kelasTingkat === fKelas) && (!fRombel || s.rombel === fRombel)
    && (!cari.trim() || s.nama.toLowerCase().includes(cari.trim().toLowerCase()) || s.nisn.includes(cari.trim())))
    .sort((a, b) => (a.rombel || a.kelasTingkat).localeCompare(b.rombel || b.kelasTingkat, 'id', { numeric: true }) || a.nama.localeCompare(b.nama));
  const dipilih = siswaAktif.filter(s => pilih.has(s.nisn) && !sudah.has(s.nisn));

  function gantiTarif(id) {
    setTarifId(id);
    setPilih(new Set());
    const baru = daftarTarif.find(x => x.id === id);
    if (baru && baru.kelasTingkat !== 'Semua Kelas') { setFKelas(baru.kelasTingkat); setFRombel(''); }
  }
  function centang(nisn, on) { setPilih(p => { const n = new Set(p); if (on) n.add(nisn); else n.delete(nisn); return n; }); }
  function pilihTampil(on) { setPilih(p => { const n = new Set(p); tampil.forEach(s => { if (!sudah.has(s.nisn)) { if (on) n.add(s.nisn); else n.delete(s.nisn); } }); return n; }); }
  function pakaiPesertaLama() { setPilih(new Set([...pesertaLama].filter(n => siswaAktif.some(s => s.nisn === n)))); }

  async function terbitkan() {
    if (!t || !namaTagihan || !dipilih.length) return;
    const tempo = layanan ? bulan.jatuhTempo : jatuhTempo;
    if (!window.confirm(`Terbitkan tagihan "${namaTagihan}" ${formatRupiah(t.nominal)} untuk ${dipilih.length} siswa?\nJatuh tempo: ${tempo}`)) return;
    setProses(true);
    try {
      let diskon = 0;
      const rows = dipilih.map(s => {
        const { nominal, potongan } = nominalSppSaatTerbit(s.nisn, t.nominal, Date.now(), beasiswaSiswa, beasiswaKategori, parseTanggalFleksibel, 'LAIN');
        if (potongan) diskon++;
        return {
          NISN: s.nisn, 'Nama Siswa': s.nama, 'Tahun Ajaran': taLabel, Nama: namaTagihan, Wajib: t.wajib, Nominal: nominal,
          'Jatuh Tempo': tempo, Keterangan: potongan ? keteranganPotongan(potongan, potongan.nilai) : (layanan ? 'Layanan pilihan' : 'Peserta kegiatan'),
          Cicilan: t.cicilan || '', 'Nominal Tetap': t.nominalTetap ? 'Ya' : 'Tidak',
        };
      });
      for (let i = 0; i < rows.length; i += 15) await bulkAddToSheet('tagihanLain', rows.slice(i, i + 15), 'keuangan');
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: 'Terbitkan Tagihan Peserta', modul: 'Tagihan & Biaya', detail: `"${namaTagihan}" untuk ${rows.length} siswa${diskon ? `, ${diskon} dgn potongan beasiswa` : ''}` });
      toast(`Tagihan "${namaTagihan}" diterbitkan untuk ${rows.length} siswa.`);
      setPilih(new Set());
      await refreshTagihanLain(); // ditunggu: cegah terbit ganda (lihat catatan di PenerbitanLainTab)
    } catch (err) { toast(err.message, 'error'); } finally { setProses(false); }
  }

  // Ringkasan peserta per tarif (berapa siswa & nilai yg sudah ditagihkan tahun ini).
  const ringkasan = daftarTarif.map(x => {
    const rows = tagihanTA.filter(r => r.label === x.jenis || r.label.startsWith(x.jenis + ' - '));
    return { t: x, peserta: new Set(rows.map(r => r.nisn)).size, tagihan: rows.length, nilai: rows.reduce((a, r) => a + r.nominal, 0) };
  });

  if (!tahunAjaranAktif) return <div className="card"><div className="card-body" style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada Tahun Ajaran Aktif.</div></div>;

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div><h3>🎒 Kegiatan & Layanan Pilihan — {taLabel}</h3>
            <p>Untuk biaya yang hanya ditagihkan ke siswa tertentu: study tour, perpisahan kelas, lomba (kegiatan), atau catering, antar-jemput,
              ekstrakurikuler (layanan bulanan). Buat dulu tarifnya di tab Tarif; untuk layanan bulanan pilih tipe "{TIPE_LAYANAN}".</p></div>
        </div>
        <div className="card-body" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end', fontSize: 13 }}>
          <label style={{ display: 'grid', gap: 4 }}>Biaya
            <select value={tarifId} onChange={e => gantiTarif(e.target.value)} style={{ ...sel, minWidth: 260 }}>
              <option value="">— pilih tarif —</option>
              {daftarTarif.map(x => <option key={x.id} value={x.id}>{x.jenis} · {formatRupiah(x.nominal)} · {x.tipe}{x.kelasTingkat !== 'Semua Kelas' ? ` · kelas ${x.kelasTingkat}` : ''}</option>)}
            </select>
          </label>
          {layanan && (
            <label style={{ display: 'grid', gap: 4 }}>Bulan
              <select value={bulanKey} onChange={e => setBulanKey(e.target.value)} style={sel}>
                <option value="">— pilih bulan —</option>
                {bulanList.map(b => <option key={b.key} value={b.key}>{b.label}</option>)}
              </select>
            </label>
          )}
          {t && !layanan && (
            <label style={{ display: 'grid', gap: 4 }}>Jatuh tempo
              <input type="date" value={jatuhTempo} onChange={e => setJatuhTempo(e.target.value)} style={sel} />
            </label>
          )}
          {t && <button className="btn btn-primary btn-sm" disabled={!namaTagihan || !dipilih.length || proses || !tagihanLainLoaded} onClick={terbitkan}>
            {proses ? 'Menerbitkan...' : `Terbitkan ke ${dipilih.length} peserta`}
          </button>}
        </div>
        {daftarTarif.length === 0 && <div className="card-body" style={{ paddingTop: 0, fontSize: 12.5, color: 'var(--muted)' }}>Belum ada tarif selain SPP untuk tahun ajaran ini. Tambahkan di tab Tarif.</div>}
      </div>

      {t && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-head">
            <div><h3>Pilih peserta {namaTagihan && <>· <span style={{ color: 'var(--green-dark)' }}>{namaTagihan}</span></>}</h3>
              <p>{dipilih.length} dipilih · {sudah.size} sudah tertagih{layanan && !bulan ? ' · pilih bulan dulu' : ''}</p></div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
              <select value={fKelas} onChange={e => { setFKelas(e.target.value); setFRombel(''); }} style={sel}><option value="">Semua kelas</option>{kelasOpsi.map(k => <option key={k} value={k}>{/^\d+$/.test(k) ? 'Kelas ' + k : k}</option>)}</select>
              <select value={fRombel} onChange={e => setFRombel(e.target.value)} style={sel}><option value="">Semua rombel</option>{rombelOpsi.map(r => <option key={r}>{r}</option>)}</select>
              <input type="text" placeholder="Cari nama / NISN..." value={cari} onChange={e => setCari(e.target.value)} style={sel} />
              <button className="btn btn-sm" onClick={() => pilihTampil(true)}>Pilih semua tampil</button>
              <button className="btn btn-sm" onClick={() => pilihTampil(false)}>Kosongkan</button>
              {pesertaLama.size > 0 && <button className="btn btn-sm" onClick={pakaiPesertaLama} title="Siswa yang pernah ditagih biaya ini tahun ajaran ini">↺ Peserta sebelumnya ({pesertaLama.size})</button>}
            </div>
          </div>
          <div className="card-body table-scroll" style={{ maxHeight: 460, overflowY: 'auto' }}>
            <table style={{ fontSize: 12.5 }}>
              <thead><tr><th style={{ width: 34 }}></th><th>Nama</th><th>NISN</th><th>Kelas</th><th>Keterangan</th></tr></thead>
              <tbody>
                {tampil.map(s => {
                  const ada = sudah.has(s.nisn);
                  return (
                    <tr key={s.id} onClick={() => !ada && centang(s.nisn, !pilih.has(s.nisn))} style={{ cursor: ada ? 'default' : 'pointer', opacity: ada ? 0.6 : 1 }}>
                      <td><input type="checkbox" disabled={ada} checked={ada || pilih.has(s.nisn)} onChange={e => centang(s.nisn, e.target.checked)} onClick={e => e.stopPropagation()} style={{ width: 'auto' }} /></td>
                      <td><b>{s.nama}</b></td><td>{s.nisn}</td><td>{s.rombel || s.kelasTingkat}</td>
                      <td>{ada ? <span className="badge badge-green">Sudah tertagih</span> : pesertaLama.has(s.nisn) ? <span className="badge badge-blue">Peserta sebelumnya</span> : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {tampil.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Tidak ada siswa aktif yang cocok.</p>}
          </div>
        </div>
      )}

      {ringkasan.length > 0 && (
        <div className="card">
          <div className="card-head"><div><h3>Ringkasan tahun ajaran ini</h3><p>Jumlah peserta dan nilai yang sudah ditagihkan per biaya.</p></div></div>
          <div className="card-body table-scroll">
            <table style={{ fontSize: 12.5 }}>
              <thead><tr><th>Biaya</th><th>Tipe</th><th>Tarif</th><th>Peserta</th><th>Tagihan terbit</th><th>Nilai ditagihkan</th></tr></thead>
              <tbody>{ringkasan.map(r => (
                <tr key={r.t.id}><td>{r.t.jenis}</td><td>{r.t.tipe}</td><td>{formatRupiah(r.t.nominal)}</td><td>{r.peserta} siswa</td><td>{r.tagihan}</td><td>{formatRupiah(r.nilai)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
