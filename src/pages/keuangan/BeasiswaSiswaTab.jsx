import { useMemo, useRef, useState } from 'react';
import Modal from '../../components/common/Modal';
import DataTable from '../../components/common/DataTable';
import SuggestionDropdown from '../../components/common/SuggestionDropdown';
import SaveProgressModal from '../../components/common/SaveProgressModal';
import { useAppData } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { initials, avatarColor, todayWIB, formatTanggalTampil, formatRupiah, formatTanggal } from '../../db/helpers';
import { cariTarifSppUntukKelas } from '../../db/tarifFields';
import {
  labelPotongan, hitungPotongan, barisBerlaku, barisSheetBeasiswaSiswa, jadwalEvaluasi, sisaHariBerlaku, tahunAjaranBaris,
} from '../../db/beasiswaFields';
import { addBeasiswaSiswaToSheet, updateBeasiswaSiswaInSheet, deleteBeasiswaSiswaFromSheet } from '../../services/googleSheets';
import InfoCard from '../../components/common/InfoCard';
import { IconGraduationCap, IconMoney, IconAlertCircle } from '../../components/common/icons';

const STATUS_BADGE = { Diajukan: 'badge-gold', Disetujui: 'badge-green', Ditolak: 'badge-red', Berhenti: 'badge-muted' };
const ROLE_PENYETUJU = ['Kepala Sekolah', 'Admin'];

export default function BeasiswaSiswaTab() {
  const { siswa, beasiswaKategori, beasiswaSiswa, refreshBeasiswaSiswa, tarif, tahunAjaranAktif, toast } = useAppData();
  const { currentUser } = useAuth();
  const bolehSetujui = !!currentUser && (currentUser.isMasterAdmin || ROLE_PENYETUJU.includes(currentUser.role));
  const [nowMs] = useState(() => Date.now());

  const [modalOpen, setModalOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [selectedSiswaId, setSelectedSiswaId] = useState(null);
  const [kategoriDipilih, setKategoriDipilih] = useState('');
  const [tanggalMulai, setTanggalMulai] = useState(todayWIB());
  const [tanggalBerakhir, setTanggalBerakhir] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [langsungSetujui, setLangsungSetujui] = useState(true);
  const [saving, setSaving] = useState(false);
  const [phase, setPhase] = useState(null);
  const [filterTa, setFilterTa] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [evaluasiTarget, setEvaluasiTarget] = useState(null);
  const inputRef = useRef(null);

  const suggestions = useMemo(() => {
    if (!term.trim() || selectedSiswaId) return [];
    const t = term.toLowerCase();
    return siswa.filter(s => s.nama.toLowerCase().includes(t) || s.nisn.includes(t)).slice(0, 6);
  }, [term, siswa, selectedSiswaId]);

  const selectedSiswa = siswa.find(s => s.id === selectedSiswaId);
  const kategoriByNama = useMemo(() => Object.fromEntries(beasiswaKategori.map(k => [k.nama, k])), [beasiswaKategori]);

  // Jumlah penerima yg sedang berlaku per kategori -- utk cek kuota.
  const terpakaiPerKategori = useMemo(() => {
    const map = {};
    beasiswaSiswa.forEach(b => { if (barisBerlaku(b, nowMs) || b.status === 'Diajukan') map[b.kategoriBeasiswa] = (map[b.kategoriBeasiswa] || 0) + 1; });
    return map;
  }, [beasiswaSiswa, nowMs]);

  function sisaKuota(namaKategori) {
    const k = kategoriByNama[namaKategori];
    if (!k || !k.kuota) return null;
    return k.kuota - (terpakaiPerKategori[namaKategori] || 0);
  }

  function pilihSiswa(s) { setSelectedSiswaId(s.id); setTerm(s.nama); }
  function bersihkanForm() {
    setSelectedSiswaId(null); setTerm(''); setKategoriDipilih(''); setTanggalMulai(todayWIB()); setTanggalBerakhir(''); setKeterangan(''); setLangsungSetujui(true);
  }

  async function submit(e) {
    e.preventDefault();
    if (!selectedSiswa) { toast('Pilih siswa dulu.', 'error'); return; }
    if (!kategoriDipilih) { toast('Pilih kategori beasiswa dulu.', 'error'); return; }
    if (tanggalBerakhir && tanggalBerakhir < tanggalMulai) { toast('Tanggal berakhir tidak boleh sebelum tanggal mulai.', 'error'); return; }
    const sisa = sisaKuota(kategoriDipilih);
    if (sisa !== null && sisa <= 0) { toast(`Kuota kategori "${kategoriDipilih}" sudah penuh.`, 'error'); return; }
    const disetujui = bolehSetujui && langsungSetujui;
    setSaving(true); setPhase('saving');
    try {
      await addBeasiswaSiswaToSheet({
        NISN: selectedSiswa.nisn, 'Nama Siswa': selectedSiswa.nama, 'Kategori Beasiswa': kategoriDipilih,
        'Tanggal Mulai': tanggalMulai, Keterangan: keterangan, 'Tanggal Berakhir': tanggalBerakhir,
        Status: disetujui ? 'Disetujui' : 'Diajukan', 'Tahun Ajaran': tahunAjaranAktif?.label || '',
        'Diproses Oleh': disetujui ? (currentUser?.nama || '') : '', 'Evaluasi Terakhir': '',
      });
      setPhase('done');
      await new Promise(r => setTimeout(r, 1100));
      bersihkanForm(); setModalOpen(false);
      refreshBeasiswaSiswa();
      if (!disetujui) toast('Pengajuan tersimpan. Menunggu persetujuan Kepala Sekolah.');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false); setPhase(null);
    }
  }

  async function ubah(b, patch, pesan) {
    try {
      await updateBeasiswaSiswaInSheet(barisSheetBeasiswaSiswa(b, patch));
      toast(pesan);
      refreshBeasiswaSiswa();
    } catch (err) { toast(err.message, 'error'); }
  }

  function setujui(b) {
    const sisa = sisaKuota(b.kategoriBeasiswa);
    if (sisa !== null && sisa < 0) { toast(`Kuota kategori "${b.kategoriBeasiswa}" sudah penuh.`, 'error'); return; }
    ubah(b, { Status: 'Disetujui', 'Diproses Oleh': currentUser?.nama || '' }, `Beasiswa ${b.namaSiswa} disetujui.`);
  }
  function tolak(b) {
    if (!confirm(`Tolak pengajuan beasiswa ${b.namaSiswa}?`)) return;
    ubah(b, { Status: 'Ditolak', 'Diproses Oleh': currentUser?.nama || '' }, `Pengajuan ${b.namaSiswa} ditolak.`);
  }
  async function hapus(row) {
    if (!confirm(`Hapus catatan beasiswa ${row.namaSiswa}? Sebaiknya pakai "Hentikan" agar riwayatnya tetap tersimpan.`)) return;
    try { await deleteBeasiswaSiswaFromSheet(row.no); toast('Berhasil dihapus.'); refreshBeasiswaSiswa(); }
    catch (err) { toast(err.message, 'error'); }
  }

  const daftar = useMemo(() => {
    return beasiswaSiswa.map(b => {
      const s = siswa.find(x => x.nisn === b.nisn);
      const kategori = kategoriByNama[b.kategoriBeasiswa];
      let estimasiPotonganSpp = 0;
      if (s && kategori && tahunAjaranAktif && barisBerlaku(b, nowMs)) {
        const t = cariTarifSppUntukKelas(tarif, tahunAjaranAktif.label, s.kelasTingkat);
        if (t) estimasiPotonganSpp = hitungPotongan(kategori, 'SPP', t.nominal);
      }
      const evaluasi = b.status === 'Disetujui' ? jadwalEvaluasi(b, kategori) : null;
      const sisaHari = b.status === 'Disetujui' ? sisaHariBerlaku(b, nowMs) : null;
      return {
        ...b, kategori, kelasTingkat: s?.kelasTingkat || '-', ta: tahunAjaranBaris(b), estimasiPotonganSpp,
        perluEvaluasi: !!evaluasi && evaluasi.getTime() <= nowMs, jadwalEvaluasi: evaluasi, sisaHari,
        berlaku: barisBerlaku(b, nowMs),
      };
    });
  }, [beasiswaSiswa, siswa, kategoriByNama, tarif, tahunAjaranAktif, nowMs]);

  const daftarTa = useMemo(() => Array.from(new Set(daftar.map(d => d.ta))).sort().reverse(), [daftar]);
  const tampil = daftar.filter(d => (!filterTa || d.ta === filterTa) && (!filterStatus || d.status === filterStatus));

  const menunggu = daftar.filter(d => d.status === 'Diajukan');
  const akanBerakhir = daftar.filter(d => d.sisaHari !== null && d.sisaHari >= 0 && d.sisaHari <= 30);
  const perluEvaluasi = daftar.filter(d => d.perluEvaluasi && d.berlaku);
  const jumlahBerlaku = daftar.filter(d => d.berlaku).length;
  const totalEstimasi = daftar.reduce((s, b) => s + b.estimasiPotonganSpp, 0);

  const kategoriForm = kategoriByNama[kategoriDipilih];
  const sisaForm = kategoriDipilih ? sisaKuota(kategoriDipilih) : null;

  return (
    <>
      <div className="info-grid" style={{ marginBottom: 18 }}>
        <InfoCard icon={IconGraduationCap} color="c-purple" value={jumlahBerlaku} label="Penerima Beasiswa Berlaku" />
        <InfoCard icon={IconMoney} color="c-gold" value={formatRupiah(totalEstimasi)} label="Estimasi Potongan SPP / Bulan" valueFontSize={17} />
        <InfoCard icon={IconAlertCircle} color="c-red" value={menunggu.length + akanBerakhir.length + perluEvaluasi.length} label="Perlu Ditindaklanjuti" />
      </div>

      {(menunggu.length > 0 || akanBerakhir.length > 0 || perluEvaluasi.length > 0) && (
        <div className="card" style={{ borderLeft: '4px solid var(--gold)', marginBottom: 18 }}>
          <div className="card-body" style={{ fontSize: 13, display: 'grid', gap: 8 }}>
            <b style={{ color: 'var(--green-dark)' }}>🔔 Perlu ditindaklanjuti</b>
            {menunggu.length > 0 && <div>⏳ <b>{menunggu.length}</b> pengajuan menunggu persetujuan{bolehSetujui ? '' : ' Kepala Sekolah'}: {menunggu.map(d => d.namaSiswa).join(', ')}</div>}
            {akanBerakhir.length > 0 && <div>📅 <b>{akanBerakhir.length}</b> beasiswa berakhir dalam 30 hari: {akanBerakhir.map(d => `${d.namaSiswa} (${formatTanggalTampil(d.tanggalBerakhir)})`).join(', ')}</div>}
            {perluEvaluasi.length > 0 && <div>📝 <b>{perluEvaluasi.length}</b> beasiswa sudah waktunya dievaluasi: {perluEvaluasi.map(d => d.namaSiswa).join(', ')}</div>}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <div><h3>👥 Siswa Penerima Beasiswa</h3><p>Semua catatan beasiswa per tahun ajaran: diajukan, disetujui, ditolak, atau sudah berhenti.</p></div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select value={filterTa} onChange={e => setFilterTa(e.target.value)} style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 }}>
              <option value="">Semua tahun ajaran</option>
              {daftarTa.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 }}>
              <option value="">Semua status</option>
              {Object.keys(STATUS_BADGE).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>+ Tambah Penerima</button>
          </div>
        </div>
        <div className="card-body">
          <DataTable
            columns={[
              { key: 'namaSiswa', label: 'Nama Siswa', accessor: r => r.namaSiswa, sortable: true, render: r => <KolomNama r={r} /> },
              { key: 'kelasTingkat', label: 'Kelas', accessor: r => r.kelasTingkat !== '-' ? `Kelas ${r.kelasTingkat}` : '-' },
              { key: 'kategoriBeasiswa', label: 'Kategori', accessor: r => r.kategoriBeasiswa },
              { key: 'potongan', label: 'Potongan', accessor: r => labelPotongan(r.kategori) },
              { key: 'ta', label: 'Tahun Ajaran', accessor: r => r.ta, sortable: true },
              { key: 'masa', label: 'Masa Berlaku', render: r => (
                <span style={{ fontSize: 12 }}>
                  {formatTanggalTampil(r.tanggalMulai)} – {r.tanggalBerakhir ? formatTanggalTampil(r.tanggalBerakhir) : 'seterusnya'}
                  {r.sisaHari !== null && r.sisaHari >= 0 && r.sisaHari <= 30 && <span className="badge badge-gold" style={{ marginLeft: 6 }}>{r.sisaHari} hari lagi</span>}
                  {r.sisaHari !== null && r.sisaHari < 0 && <span className="badge badge-muted" style={{ marginLeft: 6 }}>Berakhir</span>}
                </span>
              ) },
              { key: 'status', label: 'Status', render: r => (
                <span>
                  <span className={`badge ${STATUS_BADGE[r.status]}`}>{r.status}</span>
                  {r.perluEvaluasi && r.berlaku && <span className="badge badge-purple" style={{ marginLeft: 6 }}>Perlu evaluasi</span>}
                </span>
              ) },
              { key: 'aksi', label: 'Aksi', headerClassName: 'no-print', render: r => (
                <div className="no-print" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {r.status === 'Diajukan' && bolehSetujui && <>
                    <button className="btn btn-sm btn-primary" onClick={() => setujui(r)}>Setujui</button>
                    <button className="btn btn-sm" onClick={() => tolak(r)}>Tolak</button>
                  </>}
                  {r.status === 'Disetujui' && r.kategori?.evaluasi !== 'Tidak' && r.berlaku && <button className="btn btn-sm" onClick={() => setEvaluasiTarget(r)}>Evaluasi</button>}
                  {r.status === 'Disetujui' && r.berlaku && <button className="btn btn-sm" onClick={() => { if (confirm(`Hentikan beasiswa ${r.namaSiswa} mulai hari ini?`)) ubah(r, { Status: 'Berhenti', 'Tanggal Berakhir': todayWIB() }, `Beasiswa ${r.namaSiswa} dihentikan.`); }}>Hentikan</button>}
                  <button className="btn btn-sm" title="Hapus catatan" onClick={() => hapus(r)}>🗑️</button>
                </div>
              ) },
            ]}
            data={tampil}
            searchFn={(r, t) => (r.namaSiswa || '').toLowerCase().includes(t) || (r.nisn || '').includes(t) || (r.kategoriBeasiswa || '').toLowerCase().includes(t)}
            emptyMessage="Belum ada catatan beasiswa untuk pilihan ini."
            rowKey={r => r.id}
          />
        </div>
      </div>

      {evaluasiTarget && (
        <Modal title="Evaluasi Beasiswa" subtitle={`${evaluasiTarget.namaSiswa} · ${evaluasiTarget.kategoriBeasiswa}`} onClose={() => setEvaluasiTarget(null)} actions={
          <>
            <button className="btn" onClick={() => setEvaluasiTarget(null)}>Batal</button>
            <button className="btn" style={{ color: 'var(--red)', borderColor: 'var(--red)' }} onClick={() => { ubah(evaluasiTarget, { Status: 'Berhenti', 'Tanggal Berakhir': todayWIB(), 'Evaluasi Terakhir': todayWIB() }, 'Beasiswa dihentikan setelah evaluasi.'); setEvaluasiTarget(null); }}>Tidak Lanjut</button>
            <button className="btn btn-primary" onClick={() => { ubah(evaluasiTarget, { 'Evaluasi Terakhir': todayWIB() }, 'Evaluasi dicatat, beasiswa dilanjutkan.'); setEvaluasiTarget(null); }}>Lanjutkan Beasiswa</button>
          </>
        }>
          <p style={{ fontSize: 13.5 }}>
            Kategori ini dievaluasi <b>{evaluasiTarget.kategori?.evaluasi?.toLowerCase()}</b>.
            {evaluasiTarget.jadwalEvaluasi && <> Jadwal evaluasi: <b>{formatTanggal(evaluasiTarget.jadwalEvaluasi)}</b>.</>}
            {evaluasiTarget.evaluasiTerakhir && <> Evaluasi terakhir: {formatTanggalTampil(evaluasiTarget.evaluasiTerakhir)}.</>}
          </p>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>Apakah siswa ini masih memenuhi syarat? Pilih "Lanjutkan" untuk mencatat evaluasi hari ini, atau "Tidak Lanjut" untuk menghentikan beasiswanya mulai hari ini (riwayat tetap tersimpan).</p>
        </Modal>
      )}

      {modalOpen && (
        <Modal title="Tambah Siswa Penerima Beasiswa" onClose={() => { setModalOpen(false); bersihkanForm(); }}>
          <form onSubmit={submit}>
            <div style={{ position: 'relative', marginBottom: 14 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Cari Siswa</label>
              <input ref={inputRef} type="text" value={term} onChange={e => { setTerm(e.target.value); setSelectedSiswaId(null); }} placeholder="Nama atau NISN..." style={{ width: '100%' }} />
              <SuggestionDropdown anchorRef={inputRef} visible={suggestions.length > 0}>
                {suggestions.map(s => (
                  <div key={s.id} onClick={() => pilihSiswa(s)} style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{ width: 26, height: 26, borderRadius: '50%', background: avatarColor(s.id), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 700, flexShrink: 0 }}>{initials(s.nama)}</div>
                    <div style={{ fontSize: 13 }}>{s.nama} <span style={{ color: 'var(--muted)', fontSize: 11.5 }}>· {s.nisn} · Kelas {s.kelasTingkat || '-'}</span></div>
                  </div>
                ))}
              </SuggestionDropdown>
            </div>

            <div className="form-grid">
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label>Kategori Beasiswa <span style={{ color: 'var(--red)' }}>*</span></label>
                <select value={kategoriDipilih} onChange={e => setKategoriDipilih(e.target.value)}>
                  <option value="">— pilih —</option>
                  {beasiswaKategori.map(k => <option key={k.id} value={k.nama}>{k.nama} ({labelPotongan(k)})</option>)}
                </select>
                {beasiswaKategori.length === 0 && <p style={{ fontSize: 11.5, color: 'var(--red)', marginTop: 4 }}>Belum ada Kategori Beasiswa. Tambahkan dulu di tab "Kategori Beasiswa".</p>}
                {kategoriForm && (
                  <p style={{ fontSize: 11.5, color: sisaForm !== null && sisaForm <= 0 ? 'var(--red)' : 'var(--muted)', marginTop: 4 }}>
                    Sumber dana: {kategoriForm.sumberDana}{kategoriForm.namaDonatur ? ` (${kategoriForm.namaDonatur})` : ''}
                    {sisaForm !== null && ` · Sisa kuota: ${Math.max(0, sisaForm)} dari ${kategoriForm.kuota} siswa`}
                    {kategoriForm.evaluasi !== 'Tidak' && ` · Dievaluasi ${kategoriForm.evaluasi.toLowerCase()}`}
                  </p>
                )}
              </div>
              <div className="field">
                <label>Tanggal Mulai</label>
                <input type="date" value={tanggalMulai} onChange={e => setTanggalMulai(e.target.value)} />
              </div>
              <div className="field">
                <label>Tanggal Berakhir</label>
                <input type="date" value={tanggalBerakhir} onChange={e => setTanggalBerakhir(e.target.value)} />
                <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>Kosongkan jika berlaku seterusnya.</p>
              </div>
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label>Keterangan</label>
                <input type="text" value={keterangan} onChange={e => setKeterangan(e.target.value)} placeholder="opsional, mis. SKTM no. 12/2026, juara 1 olimpiade" />
              </div>
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                {bolehSetujui ? (
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
                    <input type="checkbox" checked={langsungSetujui} onChange={e => setLangsungSetujui(e.target.checked)} style={{ width: 'auto' }} />
                    Langsung disetujui (tanpa melalui pengajuan)
                  </label>
                ) : (
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>Catatan ini disimpan sebagai <b>pengajuan</b> dan baru berlaku setelah disetujui Kepala Sekolah.</p>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="btn" onClick={bersihkanForm}>Bersihkan</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </form>
          {phase && <SaveProgressModal phase={phase} />}
        </Modal>
      )}
    </>
  );
}

// Nama + keterangan singkat. Pengajuan dari orang tua (v1.34.0) ditandai, dan tautan
// dokumen di keterangan jadi tombol "Dokumen".
function KolomNama({ r }) {
  const url = (r.keterangan.match(/https?:\/\/\S+/) || [])[0];
  const teks = r.keterangan.replace(/\s*·?\s*Dokumen:\s*https?:\/\/\S+/, '').replace(/^Diajukan orang tua:\s*/, '');
  const dariOrtu = r.keterangan.startsWith('Diajukan orang tua');
  return (
    <div>
      <b>{r.namaSiswa}</b>
      {dariOrtu && <span className="badge badge-blue" style={{ marginLeft: 6 }}>dari orang tua</span>}
      {teks && <div style={{ fontSize: 11.5, color: 'var(--muted)', maxWidth: 280 }}>{teks}</div>}
      {url && <a href={url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11.5 }}>📎 Dokumen</a>}
    </div>
  );
}
