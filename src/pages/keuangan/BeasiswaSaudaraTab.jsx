import { useMemo, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import BadgeBaru from '../../components/common/BadgeBaru';
import { useAuth } from '../../context/AuthContext';
import { UNITS, getUnit, isUnitSekolah } from '../../config/units';
import { getUnitAktif } from '../../services/unitAktif';
import { postKeUnit, addLogEntry, saveProfilYayasanToSheet } from '../../services/googleSheets';
import useDataYayasan, { labelWaktuData } from '../../hooks/useDataYayasan';
import { todayWIB, formatTanggalTampil } from '../../db/helpers';
import { siapkanDataYayasan, rencanaDiskonSaudara, barisKategoriSaudara, KATEGORI_SAUDARA } from '../../db/masterSiswaHelpers';
import { barisSheetBeasiswaSiswa } from '../../db/beasiswaFields';
import { KOLOM_DISKON2, KOLOM_DISKON3 } from '../../db/yayasanFields';

// v1.42.0: Diskon Saudara pindah dari Master Siswa (yayasan) ke menu Beasiswa tiap unit.
// - Persen anak ke-2 / ke-3 dst. SAMA untuk seluruh yayasan (disimpan di sheet Profil Yayasan);
//   hanya akun yayasan berperan Admin yg bisa mengubahnya, admin unit melihat saja.
// - Urutan anak dihitung dari data SEMUA unit (adik di SD tahu kakaknya di SMP), tapi
//   Terapkan hanya menulis ke unit yg sedang dibuka.
// Data diambil dgn permintaan yg sama persis spt Master Siswa, jadi cache-nya dipakai bersama.
const PERMINTAAN = { master: ['siswa', 'kelas', 'tahunAjaran'], keuangan: ['beasiswaKategori', 'beasiswaSiswa', 'konfirmasiTransfer'] };
const AKSI = { penuh: ['Bayar penuh', 'badge-muted'], tambah: ['Akan ditambah', 'badge-gold'], tetap: ['Sudah berjalan', 'badge-green'], lewati: ['Punya beasiswa lain', 'badge-blue'] };
const chip = (u) => <span className="badge" style={{ background: u.soft, color: u.warna, fontWeight: 700 }}>{u.label}</span>;
const sel = { padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13 };

export default function BeasiswaSaudaraTab() {
  const { toast, profilYayasan, profilYayasanExists, refreshProfilYayasan, refreshBeasiswaKategori, refreshBeasiswaSiswa } = useAppData();
  const { currentUser } = useAuth();
  const { data: mentah, waktu, memperbarui, error, muat } = useDataYayasan(PERMINTAAN);
  const [nowMs] = useState(() => new Date(todayWIB() + 'T12:00:00').getTime());
  const unitId = getUnitAktif();
  const unit = getUnit(unitId);

  const keuTerbaru = !!mentah && UNITS.some(u => Array.isArray(mentah.keuangan?.[u.id]?.konfirmasiTransfer));
  const perUnit = useMemo(() => mentah && siapkanDataYayasan(mentah.master, mentah.keuangan), [mentah]);

  // Persen seyayasan
  const p2 = profilYayasan?.diskon2 ?? 10;
  const p3 = profilYayasan?.diskon3 ?? 15;
  const bisaUbahPersen = !isUnitSekolah(currentUser?.unit) && currentUser?.role === 'Admin';
  const [ubah, setUbah] = useState(null); // { persen2, persen3 } saat sedang mengubah
  const [cari, setCari] = useState('');
  const [proses, setProses] = useState('');

  const rencana = useMemo(() => perUnit && rencanaDiskonSaudara(perUnit, { persen2: p2, persen3: p3 }, nowMs), [perUnit, p2, p3, nowMs]);
  // Hanya keluarga yg punya anak di unit ini; tindakan hanya utk anak di unit ini.
  const keluarga = useMemo(() => (rencana ? rencana.keluarga.filter(k => k.anak.some(a => a.unit.id === unitId)) : []), [rencana, unitId]);
  const anakUnit = keluarga.flatMap(k => k.anak.filter(a => a.unit.id === unitId));
  const tambah = anakUnit.filter(a => a.aksi === 'tambah');
  const hentikan = rencana ? rencana.hentikan.filter(b => b.unit.id === unitId) : [];
  const t = cari.trim().toLowerCase();
  const tampil = keluarga.filter(k => !t || k.id.toLowerCase().includes(t) || k.anak.some(a => a.nama.toLowerCase().includes(t)));

  // Kategori Diskon Saudara di satu unit yg perlu dibuat / disesuaikan persennya.
  function perubahanKategori(u, pr2, pr3, hanyaYangAda) {
    const hasil = [];
    const dipakai = new Set(anakUnit.filter(a => a.aksi === 'tambah' || a.aksi === 'tetap').map(a => a.target));
    [2, 3].forEach(urutan => {
      const nama = KATEGORI_SAUDARA[urutan];
      const pr = urutan === 2 ? pr2 : pr3;
      const ada = perUnit[u.id].bKat.find(k => k.nama === nama);
      if (ada && (ada.potonganSpp !== pr || ada.tipePotongan !== 'Persen')) hasil.push({ unit: u, action: 'update', row: barisKategoriSaudara(urutan, pr, ada.no) });
      else if (!ada && !hanyaYangAda && dipakai.has(nama)) hasil.push({ unit: u, action: 'add', row: barisKategoriSaudara(urutan, pr) });
    });
    return hasil;
  }
  const kirimKategori = (k) => postKeUnit(k.unit.id, { action: k.action, sheet: 'beasiswaKategori', row: k.row }, 'keuangan');

  async function simpanPersen() {
    const pr2 = Math.min(100, Math.max(0, Number(ubah.persen2) || 0));
    const pr3 = Math.min(100, Math.max(0, Number(ubah.persen3) || 0));
    if (!profilYayasan?.adaKolomDiskon) { toast('Persen seyayasan baru bisa disimpan setelah Apps Script Data Induk diperbarui ke versi terbaru.', 'error'); return; }
    if (!keuTerbaru) { toast('Diskon Saudara memakai potongan persen yang butuh Apps Script Keuangan versi terbaru.', 'error'); return; }
    // Kategori yg sudah ada di unit mana pun ikut disesuaikan, supaya semua unit langsung memakai persen baru.
    const kat = UNITS.flatMap(u => perubahanKategori(u, pr2, pr3, true));
    if (!window.confirm(`Ubah persen Diskon Saudara untuk SELURUH yayasan?\n\nAnak ke-2: ${pr2}%\nAnak ke-3 dst.: ${pr3}%\n\nKategori Diskon Saudara di ${new Set(kat.map(k => k.unit.id)).size} unit ikut disesuaikan. Potongan baru berlaku untuk tagihan SPP yang belum dibayar.`)) return;
    setProses('Menyimpan persen...');
    try {
      await saveProfilYayasanToSheet({ ...(profilYayasan.baris || {}), [KOLOM_DISKON2]: pr2, [KOLOM_DISKON3]: pr3 }, profilYayasanExists);
      for (const k of kat) await kirimKategori(k);
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: 'Ubah Persen Diskon Saudara', modul: 'Beasiswa', detail: `anak ke-2 ${pr2}%, ke-3 dst ${pr3}% (seyayasan)` });
      await refreshProfilYayasan();
      setUbah(null);
      toast('Persen Diskon Saudara seyayasan tersimpan.');
      refreshBeasiswaKategori?.();
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setProses(''); }
  }

  async function terapkan() {
    if (!keuTerbaru) { toast('Diskon Saudara memakai potongan persen yang butuh Apps Script Keuangan versi terbaru. Perbarui Apps Script dulu.', 'error'); return; }
    const kat = perubahanKategori(unit, p2, p3, false);
    if (!tambah.length && !hentikan.length && !kat.length) { toast('Tidak ada perubahan. Semua diskon saudara di unit ini sudah sesuai.'); return; }
    if (!window.confirm(`Terapkan Diskon Saudara di Unit ${unit.label}?\n\n• ${tambah.length} siswa mendapat diskon baru\n• ${hentikan.length} diskon dihentikan (tidak lagi berhak)\n• ${kat.length} pengaturan kategori dibuat/disesuaikan\n\nPotongan berlaku untuk tagihan SPP yang belum dibayar.`)) return;
    setProses('Menerapkan...');
    const hariIni = todayWIB();
    const oleh = currentUser?.nama || '';
    try {
      for (const k of kat) await kirimKategori(k);
      const rows = tambah.map(a => ({
        NISN: a.nisn, 'Nama Siswa': a.nama, 'Kategori Beasiswa': a.target, 'Tanggal Mulai': hariIni,
        Keterangan: `Otomatis: anak ke-${a.urutan} keluarga ${a.idKeluarga}`, 'Tanggal Berakhir': '',
        Status: 'Disetujui', 'Tahun Ajaran': perUnit[unitId].taAktif?.label || '', 'Diproses Oleh': oleh, 'Evaluasi Terakhir': '',
      }));
      if (rows.length) await postKeUnit(unitId, { action: 'bulkAdd', sheet: 'beasiswaSiswa', rows }, 'keuangan');
      for (const b of hentikan) {
        await postKeUnit(unitId, { action: 'update', sheet: 'beasiswaSiswa', row: barisSheetBeasiswaSiswa(b, { Status: 'Berhenti', 'Tanggal Berakhir': hariIni, 'Diproses Oleh': oleh }) }, 'keuangan');
      }
      await addLogEntry({ username: currentUser.username, namaUser: currentUser.nama, aksi: 'Terapkan Diskon Saudara', modul: 'Beasiswa', detail: `Unit ${unit.label}: anak ke-2 ${p2}%, ke-3 dst ${p3}% · ${tambah.length} baru, ${hentikan.length} dihentikan` });
      toast('Diskon Saudara diterapkan.');
      refreshBeasiswaKategori?.();
      refreshBeasiswaSiswa?.();
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setProses(''); }
  }

  const inp = { ...sel, width: 70 };
  if (!unit) return null;

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div><h3>👨‍👩‍👧 Diskon Saudara</h3>
            <p>Untuk keluarga yang punya lebih dari satu anak aktif di yayasan (ID Keluarga sama, unit mana pun). Anak tertua membayar penuh,
              adik-adiknya mendapat potongan SPP. Siswa yang sudah menerima beasiswa lain tidak digabung potongannya.</p></div>
        </div>
        <div className="card-body" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', fontSize: 13 }}>
          {ubah ? (
            <>
              <label>Anak ke-2: <input type="number" min="0" max="100" value={ubah.persen2} onChange={e => setUbah(p => ({ ...p, persen2: e.target.value }))} style={inp} /> %</label>
              <label>Anak ke-3 dst.: <input type="number" min="0" max="100" value={ubah.persen3} onChange={e => setUbah(p => ({ ...p, persen3: e.target.value }))} style={inp} /> %</label>
              <button className="btn btn-primary btn-sm" onClick={simpanPersen} disabled={!!proses}>{proses || '💾 Simpan untuk seluruh yayasan'}</button>
              <button className="btn btn-sm" onClick={() => setUbah(null)} disabled={!!proses}>Batal</button>
            </>
          ) : (
            <>
              <span>Persen seyayasan: anak ke-2 <b>{p2}%</b> · anak ke-3 dst. <b>{p3}%</b><BadgeBaru id="beasiswa.persen-yayasan" /></span>
              {bisaUbahPersen
                ? <button className="btn btn-sm" onClick={() => setUbah({ persen2: p2, persen3: p3 })}>✏️ Ubah persen</button>
                : <span style={{ fontSize: 12, color: 'var(--muted)' }}>(ditetapkan Admin Yayasan, berlaku sama di semua unit)</span>}
              <button className="btn btn-primary btn-sm" onClick={terapkan} disabled={!!proses || !perUnit}>
                {proses || `✔ Terapkan di Unit ${unit.label} (${tambah.length} baru, ${hentikan.length} dihentikan)`}
              </button>
            </>
          )}
        </div>
        <div className="card-body" style={{ paddingTop: 0, fontSize: 12, color: 'var(--muted)' }}>
          Jalankan Terapkan tiap awal tahun ajaran atau setelah ada siswa baru / lulus. Urutan anak dihitung dari data semua unit.
          {perUnit && <span style={{ float: 'right' }}>{labelWaktuData(waktu, memperbarui)}</span>}
        </div>
        {perUnit && !keuTerbaru && <div className="card-body" style={{ paddingTop: 0, fontSize: 12.5, color: 'var(--red)' }}>Tombol Terapkan dan Simpan baru bisa dipakai setelah Apps Script Keuangan diperbarui ke versi terbaru (potongan persen).</div>}
        {profilYayasan && !profilYayasan.adaKolomDiskon && bisaUbahPersen && <div className="card-body" style={{ paddingTop: 0, fontSize: 12.5, color: 'var(--muted)' }}>Persen di atas masih persen bawaan. Mengubahnya untuk seluruh yayasan bisa setelah Apps Script Data Induk diperbarui.</div>}
      </div>

      {error && <p style={{ fontSize: 13, color: 'var(--red)' }}>{error}</p>}
      {!perUnit && !error && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat data keluarga dari semua unit...</p>}

      {hentikan.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-head"><div><h3>⏹️ Akan dihentikan ({hentikan.length})</h3><p>Diskon saudara yang masih berjalan tapi siswanya tidak lagi berhak (mis. kakaknya sudah lulus dari yayasan, atau urutannya berubah).</p></div></div>
          <div className="card-body" style={{ fontSize: 12.5 }}>
            {hentikan.map(b => <div key={b.no}>{b.namaSiswa} · {b.kategoriBeasiswa} · sejak {formatTanggalTampil(b.tanggalMulai)}</div>)}
          </div>
        </div>
      )}

      {perUnit && (
        <div className="card">
          <div className="card-head">
            <div><h3>Keluarga dengan anak di Unit {unit.label} ({keluarga.length})</h3><p>Saudara di unit lain ikut ditampilkan sebagai acuan urutan. Urutan berdasarkan tanggal lahir (tertua = anak ke-1).</p></div>
            <input type="text" placeholder="Cari nama / ID keluarga..." value={cari} onChange={e => setCari(e.target.value)} style={{ ...sel, minWidth: 220 }} />
          </div>
          <div className="card-body" style={{ overflowX: 'auto' }}>
            {keluarga.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>Belum ada siswa unit ini yang punya saudara aktif di yayasan. Keluarga dikenali dari ID Keluarga (lihat menu Data Keluarga di yayasan).</p>}
            {tampil.length > 0 && (
              <table style={{ width: '100%', fontSize: 12.5 }}>
                <thead><tr><th>ID Keluarga</th><th>Anak ke-</th><th>Nama</th><th>Unit</th><th>Tanggal Lahir</th><th>Potongan SPP</th><th>Keterangan</th></tr></thead>
                <tbody>
                  {tampil.flatMap(k => k.anak.map((a, i) => {
                    const unitLain = a.unit.id !== unitId;
                    return (
                      <tr key={k.id + a.unit.id + a.nisn} style={{ ...(i === 0 ? { borderTop: '2px solid var(--border)' } : {}), ...(unitLain ? { color: 'var(--muted)' } : {}) }}>
                        <td>{i === 0 ? <b>{k.id}</b> : ''}</td>
                        <td>{a.urutan}</td>
                        <td>{a.nama}</td>
                        <td>{chip(a.unit)} {a.rombel || a.kelasTingkat}</td>
                        <td>{a.tanggalLahir ? formatTanggalTampil(a.tanggalLahir) : '-'}</td>
                        <td><b>{a.persen ? `${a.persen}%` : '-'}</b></td>
                        <td>{unitLain
                          ? <span style={{ fontSize: 11.5 }}>diatur di Unit {a.unit.label}</span>
                          : <><span className={`badge ${AKSI[a.aksi][1]}`}>{AKSI[a.aksi][0]}</span>{a.aksi === 'lewati' && <span style={{ fontSize: 11, color: 'var(--muted)' }}> {a.beasiswaLain}</span>}</>}</td>
                      </tr>
                    );
                  }))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </>
  );
}
