import { useMemo, useState } from 'react';
import { useAppData } from '../../context/AppContext';
import { UNITS } from '../../config/units';
import { fetchMultiUnit, postKeUnit, unggahFileKeUnit, isConfigured, layananOrtu } from '../../services/googleSheets';
import { normalizeSheetSiswa } from '../../db/siswaFields';
import { normalizeSheetProfil } from '../../db/profilFields';
import { normalizeSheetTahunAjaran } from '../../db/tahunAjaranFields';
import { formatRupiah, formatTanggalTampil, parseTanggalFleksibel, todayWIB } from '../../db/helpers';
import { labelPotongan } from '../../db/beasiswaFields';
import { siapkanKeuangan, tagihanSiswa, refTagihan, bacaFileUntukUnggah, cariKeluargaOrtu, bersihNik, samarkan } from '../../db/orangTuaHelpers';
import { SHEETS_KEUANGAN } from '../yayasan/rekapYayasan';
import Modal from '../../components/common/Modal';
import BadgeBaru from '../../components/common/BadgeBaru';

// Halaman Cek Tagihan utk orang tua (v1.34.0) -- dibuka TANPA login di #/orang-tua.
// Masuk dgn NISN + tanggal lahir anak. Kakak-adik (ID Keluarga sama, di unit mana pun)
// ikut tampil. Orang tua bisa mengirim konfirmasi transfer (dgn bukti) & mengajukan
// beasiswa; keduanya diperiksa petugas sekolah sebelum berlaku.
// v1.38.0: kalau Apps Script sudah versi baru, pencocokan NISN + tanggal lahir dilakukan di
// server dan HANYA data keluarga itu yg dikirim ke HP orang tua (mode aman). Kalau belum,
// halaman memakai cara lama (ambil semua lalu disaring di sini).
// v1.39.0: masuk utama dgn NIK ayah/ibu/wali + tanggal lahir salah satu anak -> semua anak
// tampil sekaligus, didahului data singkat orang tua. NISN anak tetap ada sbg cadangan.
const keTanggal = (v) => {
  const d = parseTanggalFleksibel(v);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function PortalOrangTua() {
  const { profilYayasan } = useAppData();
  const [mode, setMode] = useState('nik'); // 'nik' | 'nisn'
  const [nik, setNik] = useState('');
  const [nisn, setNisn] = useState('');
  const [lahir, setLahir] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState('');
  const [hasil, setHasil] = useState(null); // { anak: [...], keu: {unit: ...}, ... }
  const [konfirmasi, setKonfirmasi] = useState(null); // anak yg sedang dikonfirmasi
  const [beasiswa, setBeasiswa] = useState(null);
  const [pesanSukses, setPesanSukses] = useState('');
  const [nowMs] = useState(() => new Date(todayWIB() + 'T12:00:00').getTime());
  const namaYayasan = profilYayasan?.nama || 'Yayasan';

  async function masuk(e, pertahankanPesan = false) {
    e?.preventDefault();
    setGalat(''); if (!pertahankanPesan) setPesanSukses('');
    const kred = mode === 'nik' ? { nik: bersihNik(nik), lahir } : { nisn: nisn.trim(), lahir };
    if (mode === 'nik' && (!kred.nik || !lahir)) { setGalat('Isi NIK orang tua dan tanggal lahir salah satu anak.'); return; }
    if (mode === 'nik' && kred.nik.length !== 16) { setGalat('NIK harus 16 angka (sesuai KTP / KK).'); return; }
    if (mode === 'nisn' && (!kred.nisn || !lahir)) { setGalat('Isi NISN dan tanggal lahir anak.'); return; }
    if (!isConfigured('master') || !isConfigured('keuangan')) { setGalat('Layanan belum siap. Hubungi sekolah.'); return; }
    setMemuat(true);
    try {
      const aman = await layananOrtu('ortuMasuk', kred).catch(() => ({ lama: true }));
      // Apps Script versi sebelum v1.39.0 belum mengenal NIK -> pakai cara cadangan.
      if (!aman.lama && !(mode === 'nik' && aman.kode === 'DATA_KURANG')) {
        if (!aman.ok) { setGalat(aman.error); setHasil(null); return; }
        const unitById = Object.fromEntries(UNITS.map(u => [u.id, u]));
        const anak = aman.anak.map(r => ({ ...normalizeSheetSiswa(r), unit: unitById[r.unit] })).filter(a => a.unit);
        const info = Object.fromEntries(UNITS.map(u => [u.id, { namaSekolah: aman.info?.[u.id]?.namaSekolah || u.nama, ta: aman.info?.[u.id]?.ta || '' }]));
        const keu = {};
        Object.entries(aman.keuangan || {}).forEach(([u, d]) => { keu[u] = { ...siapkanKeuangan(d), konfirmasi: d.konfirmasiTransfer || [] }; });
        setHasil({ anak, keu, info, target: anak.find(a => a.nisn === aman.targetNisn), ortu: aman.ortu || null, kred });
        return;
      }
      const ids = UNITS.map(u => u.id);
      const m = await fetchMultiUnit(ids, ['siswa', 'profil', 'tahunAjaran'], 'master');
      const semua = [];
      const info = {};
      UNITS.forEach(u => {
        const prof = m[u.id]?.profil?.[0];
        info[u.id] = {
          namaSekolah: prof ? normalizeSheetProfil(prof).nama : u.nama,
          ta: (m[u.id]?.tahunAjaran || []).map(normalizeSheetTahunAjaran).find(t => t.aktif)?.label || '',
        };
        (m[u.id]?.siswa || []).map(normalizeSheetSiswa).forEach(s => semua.push({ ...s, unit: u }));
      });
      const kel = cariKeluargaOrtu(semua, kred, keTanggal);
      if (!kel) {
        setGalat(mode === 'nik'
          ? 'Data tidak ditemukan. Periksa kembali NIK dan tanggal lahir anak. Bila NIK belum terdaftar di sekolah, masuk dengan NISN anak atau hubungi tata usaha.'
          : 'Data tidak ditemukan. Periksa kembali NISN dan tanggal lahir, atau hubungi tata usaha sekolah.');
        setHasil(null); return;
      }
      const { anak, target, ortu } = kel;
      const unitAnak = [...new Set(anak.map(a => a.unit.id))];
      const k = await fetchMultiUnit(unitAnak, [...SHEETS_KEUANGAN, 'konfirmasiTransfer'], 'keuangan');
      const keu = {};
      unitAnak.forEach(u => { keu[u] = { ...siapkanKeuangan(k[u]), konfirmasi: k[u]?.konfirmasiTransfer || [] }; });
      setHasil({ anak, keu, info, target, ortu });
    } catch (err) {
      setGalat('Gagal memuat data: ' + err.message);
    } finally { setMemuat(false); }
  }

  const ringkas = useMemo(() => {
    if (!hasil) return [];
    return hasil.anak.map(a => {
      const keu = hasil.keu[a.unit.id];
      const semua = tagihanSiswa(keu, a.nisn, nowMs);
      const bersisa = semua.filter(i => i.sisa > 0);
      const menunggu = keu.konfirmasi.filter(r => String(r.NISN) === a.nisn && (r.Status || 'Menunggu') === 'Menunggu');
      const beasiswaAnak = keu.bSis.filter(b => b.nisn === a.nisn);
      return {
        ...a, semua, bersisa, menunggu, beasiswaAnak,
        lunas: semua.filter(i => i.sisa === 0).length,
        tunggakan: bersisa.filter(i => i.lewatTempo).reduce((s, i) => s + i.sisa, 0),
        totalSisa: bersisa.reduce((s, i) => s + i.sisa, 0),
      };
    });
  }, [hasil, nowMs]);

  const totalKeluarga = ringkas.reduce((s, a) => s + a.totalSisa, 0);

  function selesai(teks) {
    setKonfirmasi(null); setBeasiswa(null); setPesanSukses(teks);
    masuk(null, true); // muat ulang tagihan tanpa menghapus pesan sukses
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(160deg, var(--green-dark), #1f7a3e)', padding: '24px 12px' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', color: '#fff', marginBottom: 18 }}>
          <div style={{ fontSize: 13, opacity: .85 }}>{namaYayasan}</div>
          <h1 style={{ fontSize: 22, margin: '4px 0 0' }}>Cek Tagihan Sekolah</h1>
          <div style={{ fontSize: 12.5, opacity: .8 }}>Untuk orang tua / wali murid</div>
        </div>

        {!hasil && (
          <div className="card" style={{ maxWidth: 420, margin: '0 auto' }}>
            <div className="card-body">
              <form onSubmit={masuk}>
                {mode === 'nik' ? (
                  <div className="field" style={{ marginBottom: 12 }}>
                    <label>NIK Orang Tua / Wali<BadgeBaru id="ortu.nik" /></label>
                    <input key="nik" type="text" inputMode="numeric" maxLength={20} value={nik} onChange={e => setNik(e.target.value)} placeholder="16 angka sesuai KTP" autoFocus />
                    <span style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3, display: 'block' }}>NIK ayah, ibu, atau wali yang terdaftar di sekolah.</span>
                  </div>
                ) : (
                  <div className="field" style={{ marginBottom: 12 }}>
                    <label>NISN anak</label>
                    <input key="nisn" type="text" inputMode="numeric" value={nisn} onChange={e => setNisn(e.target.value)} placeholder="mis. 0123456789" autoFocus />
                  </div>
                )}
                <div className="field" style={{ marginBottom: 14 }}>
                  <label>{mode === 'nik' ? 'Tanggal lahir salah satu anak' : 'Tanggal lahir anak'}</label>
                  <input type="date" value={lahir} onChange={e => setLahir(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={memuat}>{memuat ? 'Memeriksa...' : 'Lihat Tagihan'}</button>
              </form>
              {galat && <p style={{ color: 'var(--red)', fontSize: 13, marginTop: 12 }}>{galat}</p>}
              <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 14, lineHeight: 1.5 }}>
                {mode === 'nik'
                  ? 'Cukup sekali masuk: semua anak Bapak/Ibu yang bersekolah di TK, SD, SMP, atau SMA yayasan ini langsung tampil.'
                  : 'Kakak/adik di unit lain ikut tampil bila sudah didaftarkan sebagai satu keluarga oleh sekolah.'}
              </p>
              <button type="button" className="btn btn-sm" style={{ marginTop: 4, background: 'none', border: 0, padding: 0, color: 'var(--green)', fontWeight: 700 }}
                onClick={() => { setMode(mode === 'nik' ? 'nisn' : 'nik'); setGalat(''); }}>
                {mode === 'nik' ? 'NIK belum terdaftar di sekolah? Masuk dengan NISN anak →' : '← Masuk dengan NIK orang tua'}
              </button>
            </div>
          </div>
        )}

        {hasil && (
          <>
            <KartuOrangTua hasil={hasil} ringkas={ringkas} total={totalKeluarga} onKeluar={() => { setHasil(null); setPesanSukses(''); }} />

            {pesanSukses && <div className="card" style={{ background: '#eaf7ee' }}><div className="card-body" style={{ fontSize: 13, color: 'var(--green-dark)' }}>✅ {pesanSukses}</div></div>}

            {ringkas.length > 1 && <h3 style={{ color: '#fff', fontSize: 15, margin: '6px 4px 10px' }}>Rincian tagihan per anak</h3>}
            {ringkas.map(a => (
              <div className="card" key={a.unit.id + a.nisn} id={'anak-' + a.unit.id + a.nisn} style={{ scrollMarginTop: 12 }}>
                <div className="card-head">
                  <div>
                    <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {a.nama}
                      <span style={{ background: a.unit.soft, color: a.unit.warna, fontWeight: 800, fontSize: 11, padding: '2px 8px', borderRadius: 999 }}>{a.unit.label}</span>
                    </h3>
                    <p>{hasil.info[a.unit.id].namaSekolah} · Kelas {a.rombel || a.kelasTingkat || '-'} · NISN {a.nisn}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {a.bersisa.length > 0 && <button className="btn btn-sm btn-primary" onClick={() => setKonfirmasi(a)}>💸 Konfirmasi Transfer</button>}
                    <button className="btn btn-sm" onClick={() => setBeasiswa(a)}>🎓 Ajukan Beasiswa</button>
                  </div>
                </div>
                <div className="card-body">
                  {a.menunggu.length > 0 && (
                    <p style={{ fontSize: 12.5, background: 'var(--gold-soft)', color: '#8a5b00', padding: '8px 12px', borderRadius: 8, marginBottom: 10 }}>
                      ⏳ {a.menunggu.length} konfirmasi transfer sedang diperiksa sekolah ({a.menunggu.map(r => formatRupiah(Number(r.Nominal) || 0)).join(', ')}).
                    </p>
                  )}
                  {a.beasiswaAnak.length > 0 && (
                    <p style={{ fontSize: 12.5, marginBottom: 10 }}>
                      🎓 Beasiswa: {a.beasiswaAnak.map(b => {
                        const k = hasil.keu[a.unit.id].bKat.find(x => x.nama === b.kategoriBeasiswa);
                        return `${b.kategoriBeasiswa} (${b.status}${b.status === 'Disetujui' && k ? ', ' + labelPotongan(k) : ''})`;
                      }).join(' · ')}
                    </p>
                  )}
                  {a.bersisa.length === 0
                    ? <p style={{ fontSize: 13.5, color: 'var(--green)' }}>✅ Semua tagihan sudah lunas{a.lunas ? ` (${a.lunas} tagihan)` : ''}. Terima kasih.</p>
                    : (
                      <table style={{ width: '100%', fontSize: 13 }}>
                        <thead><tr><th>Tagihan</th><th>Jatuh tempo</th><th style={{ textAlign: 'right' }}>Sisa</th></tr></thead>
                        <tbody>
                          {a.bersisa.map(i => (
                            <tr key={i.refType + i.no}>
                              <td>{i.label}{i.terbayar > 0 && <span style={{ fontSize: 11, color: 'var(--muted)' }}> (sudah dibayar {formatRupiah(i.terbayar)})</span>}</td>
                              <td style={{ color: i.lewatTempo ? 'var(--red)' : 'inherit' }}>{i.jatuhTempo ? formatTanggalTampil(i.jatuhTempo) : '-'}{i.lewatTempo ? ' · lewat' : ''}</td>
                              <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatRupiah(i.sisa)}</td>
                            </tr>
                          ))}
                          <tr><td colSpan={2} style={{ textAlign: 'right', fontWeight: 700 }}>Jumlah</td><td style={{ textAlign: 'right', fontWeight: 800 }}>{formatRupiah(a.totalSisa)}</td></tr>
                        </tbody>
                      </table>
                    )}
                  {a.lunas > 0 && a.bersisa.length > 0 && <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>{a.lunas} tagihan lain sudah lunas.</p>}
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {konfirmasi && <KonfirmasiModal anak={konfirmasi} kred={hasil?.kred} onClose={() => setKonfirmasi(null)} onSelesai={selesai} />}
      {beasiswa && <AjukanBeasiswaModal anak={beasiswa} kred={hasil?.kred} kategori={hasil.keu[beasiswa.unit.id].bKat} ta={hasil.info[beasiswa.unit.id].ta} onClose={() => setBeasiswa(null)} onSelesai={selesai} />}
    </div>
  );
}

// Data singkat orang tua/wali + daftar anak (v1.39.0).
function KartuOrangTua({ hasil, ringkas, total, onKeluar }) {
  const t = hasil.target || {};
  const o = hasil.ortu || { peran: '', nama: '', ayah: t.namaAyah, ibu: t.namaIbu, wali: t.namaWali, wa: t.noWaOrtu };
  const sapaan = o.nama ? ({ Ayah: 'Bapak ', Ibu: 'Ibu ' }[o.peran] || '') + o.nama : 'Bapak/Ibu';
  const unitAnak = [...new Set(ringkas.map(a => a.unit.label))];
  const baris = [
    hasil.kred?.nik && ['NIK', samarkan(hasil.kred.nik)],
    o.peran && ['Sebagai', o.peran === 'Wali' ? 'Wali murid' : o.peran + ' kandung'],
    !o.peran && (o.ayah || o.ibu) && ['Orang tua', [o.ayah && 'Ayah: ' + o.ayah, o.ibu && 'Ibu: ' + o.ibu].filter(Boolean).join(' · ')],
    o.peran !== 'Wali' && o.wali && ['Wali', o.wali],
    o.wa && ['No. WhatsApp', samarkan(o.wa, 4, 3)],
    ['Anak terdaftar', ringkas.length + ' anak · ' + unitAnak.join(', ')],
  ].filter(Boolean);
  return (
    <div className="card">
      <div className="card-body">
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--green-soft, #eaf5ed)', display: 'grid', placeItems: 'center', fontSize: 24, flex: 'none' }}>👪</div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>Selamat datang,</div>
            <b style={{ fontSize: 18, color: 'var(--green-dark)' }}>{sapaan}</b>
            {o.peran && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 800, background: 'var(--gold-soft)', color: '#8a5b00', padding: '2px 8px', borderRadius: 999 }}>{o.peran}</span>}
          </div>
          <button className="btn btn-sm" onClick={onKeluar}>Keluar</button>
        </div>
        <table style={{ width: '100%', fontSize: 13, margin: '12px 0 4px' }}>
          <tbody>{baris.map(([k, v]) => <tr key={k}><td style={{ color: 'var(--muted)', width: 130, padding: '3px 0' }}>{k}</td><td style={{ padding: '3px 0' }}>{v}</td></tr>)}</tbody>
        </table>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', margin: '12px 0 6px' }}>Anak-anak</div>
        <div style={{ display: 'grid', gap: 6 }}>
          {ringkas.map(a => (
            <a key={a.unit.id + a.nisn} href={'#/orang-tua'} onClick={e => { e.preventDefault(); document.getElementById('anak-' + a.unit.id + a.nisn)?.scrollIntoView({ behavior: 'smooth' }); }}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border, #e3e8e5)', color: 'inherit', textDecoration: 'none' }}>
              <span style={{ background: a.unit.soft, color: a.unit.warna, fontWeight: 800, fontSize: 11, padding: '2px 8px', borderRadius: 999, minWidth: 40, textAlign: 'center' }}>{a.unit.label}</span>
              <span style={{ flex: 1 }}><b style={{ fontSize: 13.5 }}>{a.nama}</b><br /><span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{hasil.info[a.unit.id].namaSekolah} · Kelas {a.rombel || a.kelasTingkat || '-'}</span></span>
              <b style={{ fontSize: 13.5, color: a.totalSisa ? 'var(--red)' : 'var(--green)', whiteSpace: 'nowrap' }}>{a.totalSisa ? formatRupiah(a.totalSisa) : 'Lunas ✓'}</b>
            </a>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTop: '1px dashed var(--border, #e3e8e5)' }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Total belum dibayar</span>
          <b style={{ fontSize: 19, color: total ? 'var(--red)' : 'var(--green)' }}>{formatRupiah(total)}</b>
        </div>
      </div>
    </div>
  );
}

function InputFile({ file, setFile, label }) {
  return (
    <div className="field" style={{ gridColumn: '1 / -1' }}>
      <label>{label}</label>
      <input type="file" accept="image/*,application/pdf" onChange={e => setFile(e.target.files?.[0] || null)} />
      {file && <p style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>{file.name} · {Math.round(file.size / 1024)} KB</p>}
    </div>
  );
}

// Kirim lewat layanan aman (v1.38.0). Galat dari server dilempar sbg Error.
async function kirimAman(aksi, kred, anak, file, data) {
  const json = await layananOrtu(aksi, { ...kred, unitAnak: anak.unit.id, nisnAnak: anak.nisn, file, data });
  if (json.lama || !json.ok) throw new Error(json.error || 'Layanan sekolah sedang tidak dapat dihubungi. Coba lagi nanti.');
}

function KonfirmasiModal({ anak, kred, onClose, onSelesai }) {
  const [dipilih, setDipilih] = useState(() => new Set(anak.bersisa.filter(i => i.lewatTempo).map(i => i.refType + ':' + i.no)));
  const [tanggal, setTanggal] = useState(todayWIB());
  const [pengirim, setPengirim] = useState('');
  const [wa, setWa] = useState(anak.noWaOrtu || '');
  const [file, setFile] = useState(null);
  const [kirim, setKirim] = useState('');
  const [galat, setGalat] = useState('');
  const items = anak.bersisa.filter(i => dipilih.has(i.refType + ':' + i.no));
  const total = items.reduce((s, i) => s + i.sisa, 0);
  const [nominal, setNominal] = useState('');

  function toggle(k) {
    const s = new Set(dipilih);
    if (s.has(k)) s.delete(k); else s.add(k);
    setDipilih(s);
  }

  async function submit(e) {
    e.preventDefault();
    setGalat('');
    if (!items.length) { setGalat('Pilih tagihan yang dibayar.'); return; }
    if (!pengirim.trim()) { setGalat('Isi bank dan nama pengirim.'); return; }
    if (!file) { setGalat('Lampirkan foto/berkas bukti transfer.'); return; }
    try {
      if (kred) {
        setKirim('Mengirim konfirmasi...');
        await kirimAman('ortuKonfirmasi', kred, anak, await bacaFileUntukUnggah(file), {
          rincian: items.map(i => i.label).join(', '), ref: refTagihan(items), nominal: Number(nominal) || total,
          tanggal, pengirim: pengirim.trim(), wa: wa.trim(),
        });
        onSelesai('Konfirmasi transfer terkirim. Sekolah akan memeriksa dan mencatat pembayarannya; status tagihan berubah setelah diterima.');
        return;
      }
      setKirim('Mengunggah bukti...');
      const url = await unggahFileKeUnit(anak.unit.id, { ...(await bacaFileUntukUnggah(file)), nama: `Bukti ${anak.nisn} ${anak.nama} ${tanggal}` });
      setKirim('Menyimpan konfirmasi...');
      await postKeUnit(anak.unit.id, {
        action: 'add', sheet: 'konfirmasiTransfer', row: {
          Waktu: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }), NISN: anak.nisn, 'Nama Siswa': anak.nama,
          'Rincian Tagihan': items.map(i => i.label).join(', '), 'Ref Tagihan': refTagihan(items),
          Nominal: Number(nominal) || total, 'Tanggal Transfer': tanggal, 'Bank / Pengirim': pengirim.trim(),
          Bukti: url, Status: 'Menunggu', Catatan: '', 'Diproses Oleh': '', 'No WA': wa.trim(),
        },
      }, 'keuangan');
      onSelesai('Konfirmasi transfer terkirim. Sekolah akan memeriksa dan mencatat pembayarannya; status tagihan berubah setelah diterima.');
    } catch (err) { setGalat(err.message); setKirim(''); }
  }

  return (
    <Modal title="Konfirmasi Transfer" subtitle={`${anak.nama} · ${anak.unit.label}`} onClose={onClose}>
      <form onSubmit={submit}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 6 }}>Tagihan yang dibayar</div>
        <div style={{ display: 'grid', gap: 4, marginBottom: 12, maxHeight: 200, overflowY: 'auto' }}>
          {anak.bersisa.map(i => {
            const k = i.refType + ':' + i.no;
            return (
              <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                <input type="checkbox" checked={dipilih.has(k)} onChange={() => toggle(k)} style={{ width: 'auto' }} />
                <span style={{ flex: 1 }}>{i.label}</span><b>{formatRupiah(i.sisa)}</b>
              </label>
            );
          })}
        </div>
        <div className="form-grid">
          <div className="field"><label>Jumlah ditransfer (Rp)</label><input type="number" value={nominal} placeholder={String(total)} onChange={e => setNominal(e.target.value)} /></div>
          <div className="field"><label>Tanggal transfer</label><input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} /></div>
          <div className="field"><label>Bank & nama pengirim</label><input type="text" value={pengirim} onChange={e => setPengirim(e.target.value)} placeholder="mis. BRI a.n. Ahmad" /></div>
          <div className="field"><label>No. WhatsApp</label><input type="text" value={wa} onChange={e => setWa(e.target.value)} placeholder="untuk konfirmasi dari sekolah" /></div>
          <InputFile file={file} setFile={setFile} label="Foto / berkas bukti transfer" />
        </div>
        {galat && <p style={{ color: 'var(--red)', fontSize: 12.5, marginTop: 8 }}>{galat}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button type="submit" className="btn btn-primary" disabled={!!kirim}>{kirim || `Kirim (${formatRupiah(Number(nominal) || total)})`}</button>
        </div>
      </form>
    </Modal>
  );
}

function AjukanBeasiswaModal({ anak, kred, kategori, ta, onClose, onSelesai }) {
  const [kat, setKat] = useState('');
  const [alasan, setAlasan] = useState('');
  const [wa, setWa] = useState(anak.noWaOrtu || '');
  const [file, setFile] = useState(null);
  const [kirim, setKirim] = useState('');
  const [galat, setGalat] = useState('');
  const sudahDiajukan = anak.beasiswaAnak.find(b => b.status === 'Diajukan');

  async function submit(e) {
    e.preventDefault();
    setGalat('');
    if (!kat) { setGalat('Pilih jenis beasiswa.'); return; }
    if (!alasan.trim()) { setGalat('Tuliskan alasan pengajuan.'); return; }
    try {
      if (kred) {
        setKirim('Mengirim pengajuan...');
        await kirimAman('ortuBeasiswa', kred, anak, file ? await bacaFileUntukUnggah(file) : null, { kategori: kat, alasan: alasan.trim(), wa: wa.trim() });
        onSelesai('Pengajuan beasiswa terkirim. Sekolah akan memeriksa dan menghubungi Bapak/Ibu.');
        return;
      }
      let url = '';
      if (file) {
        setKirim('Mengunggah dokumen...');
        url = await unggahFileKeUnit(anak.unit.id, { ...(await bacaFileUntukUnggah(file)), nama: `Beasiswa ${anak.nisn} ${anak.nama}` });
      }
      setKirim('Mengirim pengajuan...');
      await postKeUnit(anak.unit.id, {
        action: 'add', sheet: 'beasiswaSiswa', row: {
          NISN: anak.nisn, 'Nama Siswa': anak.nama, 'Kategori Beasiswa': kat, 'Tanggal Mulai': todayWIB(),
          Keterangan: `Diajukan orang tua: ${alasan.trim()}${wa.trim() ? ' · WA ' + wa.trim() : ''}${url ? ' · Dokumen: ' + url : ''}`,
          'Tanggal Berakhir': '', Status: 'Diajukan', 'Tahun Ajaran': ta, 'Diproses Oleh': '', 'Evaluasi Terakhir': '',
        },
      }, 'keuangan');
      onSelesai('Pengajuan beasiswa terkirim. Sekolah akan memeriksa dan menghubungi Bapak/Ibu.');
    } catch (err) { setGalat(err.message); setKirim(''); }
  }

  return (
    <Modal title="Ajukan Beasiswa" subtitle={`${anak.nama} · ${anak.unit.label}`} onClose={onClose}>
      {sudahDiajukan && <p style={{ fontSize: 12.5, background: 'var(--gold-soft)', color: '#8a5b00', padding: '8px 12px', borderRadius: 8, marginBottom: 12 }}>Sudah ada pengajuan "{sudahDiajukan.kategoriBeasiswa}" yang sedang diperiksa sekolah.</p>}
      {kategori.length === 0 ? <p style={{ fontSize: 13 }}>Sekolah belum membuka jenis beasiswa. Silakan hubungi tata usaha.</p> : (
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>Jenis beasiswa</label>
              <select value={kat} onChange={e => setKat(e.target.value)}>
                <option value="">— pilih —</option>
                {kategori.map(k => <option key={k.id} value={k.nama}>{k.nama}{k.keterangan ? ' — ' + k.keterangan : ''}</option>)}
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>Alasan pengajuan</label>
              <textarea rows={3} value={alasan} onChange={e => setAlasan(e.target.value)} placeholder="mis. ayah meninggal dunia; penghasilan keluarga terbatas; juara lomba" />
            </div>
            <div className="field"><label>No. WhatsApp</label><input type="text" value={wa} onChange={e => setWa(e.target.value)} /></div>
            <InputFile file={file} setFile={setFile} label="Dokumen pendukung (SKTM, rapor, sertifikat) — opsional" />
          </div>
          {galat && <p style={{ color: 'var(--red)', fontSize: 12.5, marginTop: 8 }}>{galat}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
            <button type="button" className="btn" onClick={onClose}>Batal</button>
            <button type="submit" className="btn btn-primary" disabled={!!kirim}>{kirim || 'Kirim Pengajuan'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
