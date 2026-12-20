import { useId, useMemo, useState } from 'react';
import Page from '../../components/layout/Page';
import { useAppData } from '../../context/AppContext';
import { UNITS } from '../../config/units';
import { postKeUnit } from '../../services/googleSheets';
import useDataYayasan, { labelWaktuData } from '../../hooks/useDataYayasan';
import { normalizeSheetSiswa } from '../../db/siswaFields';
import { normalizeSheetProfil } from '../../db/profilFields';
import { formatRupiah, todayWIB, parseTanggalFleksibel } from '../../db/helpers';
import { siapkanKeuangan, tagihanSiswa, pesanPengingat, linkWa, normalisasiWa, urlPortalOrangTua } from '../../db/orangTuaHelpers';
import { SHEETS_KEUANGAN } from './rekapYayasan';
import { lengkapiDataKeluargaContoh } from './dataContoh';
import BayarKeluargaModal from './BayarKeluargaModal';
import PengingatManualCard from './PengingatManualCard';
import BadgeBaru from '../../components/common/BadgeBaru';
import { printElementById } from '../../utils/exportTable';
import InfoCard from '../../components/common/InfoCard';
import { IconUsers, IconMoney, IconAlertCircle } from '../../components/common/icons';

// Data Keluarga (v1.34.0, tampilan Yayasan): siswa dgn "ID Keluarga" sama = satu keluarga,
// walaupun sekolah di unit berbeda (kakak di SMP, adik di SD). Tagihan keluarga = gabungan
// tunggakan semua anak di semua unit.
const PERMINTAAN = { master: ['siswa', 'profil'], keuangan: SHEETS_KEUANGAN };
// Tanda "sudah dikirim" pengingat WA keluarga per tanggal, disimpan di browser ini.
const KUNCI_WA_KELUARGA = 'pengingatWaKeluarga_v1';
const bacaTerkirim = () => { try { return JSON.parse(localStorage.getItem(KUNCI_WA_KELUARGA) || '{}'); } catch { return {}; } };
const kunciOrtu = (s) => `${s.namaAyah}|${s.namaIbu}`.toLowerCase().replace(/\s+/g, ' ').trim();
const tglMs = (t) => { const d = parseTanggalFleksibel(t); return d ? d.getTime() : Infinity; };

// v1.42.0: kelompokkan siswa yg TAMPAKNYA satu keluarga (lintas unit): NIK ayah/ibu/wali sama,
// atau nama ayah + ibu sama. Dipakai tombol "Buat ID Keluarga Otomatis" dan kotak
// "Kemungkinan bersaudara". Tiap kelompok: anggota, alasan, ID tujuan (ID yg sudah ada di
// kelompok itu, atau baru), dan tanda konflik kalau di dalamnya ada 2+ ID berbeda.
function kelompokKeluarga(semua) {
  const induk = semua.map((_, i) => i);
  const akar = (i) => (induk[i] === i ? i : (induk[i] = akar(induk[i])));
  const pemilik = new Map(), punyaKunci = new Set(), lewatNik = new Set();
  semua.forEach((s, i) => {
    const kunci = [s.namaAyah && s.namaIbu && 'O:' + kunciOrtu(s), ...[s.nikAyah, s.nikIbu, s.nikWali].filter(Boolean).map(n => 'N:' + n)].filter(Boolean);
    if (kunci.length) punyaKunci.add(i);
    kunci.forEach(k => {
      if (pemilik.has(k)) {
        if (k.startsWith('N:')) { lewatNik.add(i); lewatNik.add(pemilik.get(k)); }
        induk[akar(i)] = akar(pemilik.get(k));
      } else pemilik.set(k, i);
    });
  });
  const grup = new Map();
  semua.forEach((s, i) => { if (punyaKunci.has(i)) { const g = akar(i); if (!grup.has(g)) grup.set(g, []); grup.get(g).push(i); } });
  let terbesar = semua.reduce((mx, s) => { const m = s.idKeluarga.match(/^KEL-(\d+)$/); return m ? Math.max(mx, Number(m[1])) : mx; }, 0);
  return [...grup.values()].map(idx => {
    const anggota = idx.map(i => semua[i]);
    const ids = [...new Set(anggota.map(a => a.idKeluarga).filter(Boolean))];
    return {
      anggota, ids, konflik: ids.length > 1,
      alasan: idx.some(i => lewatNik.has(i)) ? 'NIK orang tua sama' : 'Nama ayah & ibu sama',
      perlu: anggota.filter(a => !a.idKeluarga),
      idTujuan: ids.length === 1 ? ids[0] : null,
    };
  }).map(g => (g.konflik || g.idTujuan || !g.perlu.length ? g : { ...g, idTujuan: 'KEL-' + String(++terbesar).padStart(4, '0') }));
}

export default function DataKeluarga() {
  const { toast, profilYayasan } = useAppData();
  const { data: mentah, waktu, memperbarui, error, muat } = useDataYayasan(PERMINTAAN);
  const data = useMemo(() => mentah && { m: mentah.master, k: mentah.keuangan }, [mentah]);
  const loading = !data && memperbarui;
  const [cari, setCari] = useState('');
  const [hanyaMenunggak, setHanyaMenunggak] = useState(false);
  const [hanyaBanyakAnak, setHanyaBanyakAnak] = useState(false);
  const [proses, setProses] = useState('');
  const [cetakId, setCetakId] = useState(null);
  const [bayarK, setBayarK] = useState(null);
  const idCetak = 'cetak-keluarga-' + useId().replace(/:/g, '');
  const [nowMs] = useState(() => new Date(todayWIB() + 'T12:00:00').getTime());
  const [terkirim, setTerkirim] = useState(bacaTerkirim);
  function simpanTerkirim(baru) {
    setTerkirim(baru);
    try { localStorage.setItem(KUNCI_WA_KELUARGA, JSON.stringify(baru)); } catch { /* abaikan */ }
  }
  const tandaiWa = (id) => simpanTerkirim({ ...terkirim, [id]: todayWIB() });
  const ulangiWa = () => simpanTerkirim(Object.fromEntries(Object.entries(terkirim).filter(([, t]) => !String(t).startsWith(todayWIB().slice(0, 7)))));


  const olah = useMemo(() => {
    if (!data) return null;
    const semua = [];
    const namaSekolah = {};
    UNITS.forEach(u => {
      const prof = data.m[u.id]?.profil?.[0];
      namaSekolah[u.id] = prof ? normalizeSheetProfil(prof).nama : '';
      const keu = siapkanKeuangan(data.k[u.id]);
      (data.m[u.id]?.siswa || []).map(normalizeSheetSiswa).filter(s => s.status === 'Aktif').forEach(s => {
        const items = tagihanSiswa(keu, s.nisn, nowMs).filter(i => i.sisa > 0);
        const lewat = items.filter(i => i.lewatTempo);
        semua.push({
          ...s, unit: u, noSheet: s.no,
          tunggakan: lewat.reduce((x, i) => x + i.sisa, 0), itemsLewat: lewat, itemsSisa: items,
          belumJatuhTempo: items.filter(i => !i.lewatTempo).reduce((x, i) => x + i.sisa, 0),
        });
      });
    });
    const map = new Map();
    semua.filter(s => s.idKeluarga).forEach(s => {
      if (!map.has(s.idKeluarga)) map.set(s.idKeluarga, []);
      map.get(s.idKeluarga).push(s);
    });
    const keluarga = [...map.entries()].map(([id, tanpaUrut]) => {
      const anak = [...tanpaUrut].sort((a, b) => tglMs(a.tanggalLahir) - tglMs(b.tanggalLahir) || a.nama.localeCompare(b.nama));
      const wa = anak.map(a => a.noWaOrtu).find(normalisasiWa) || anak.find(a => a.noWaOrtu)?.noWaOrtu || '';
      return {
        id, anak, wa,
        ayah: anak.find(a => a.namaAyah)?.namaAyah || '', ibu: anak.find(a => a.namaIbu)?.namaIbu || '',
        lintasUnit: new Set(anak.map(a => a.unit.id)).size > 1,
        tunggakan: anak.reduce((x, a) => x + a.tunggakan, 0),
        belumJatuhTempo: anak.reduce((x, a) => x + a.belumJatuhTempo, 0),
      };
    }).sort((a, b) => b.anak.length - a.anak.length || a.id.localeCompare(b.id));
    // Kemungkinan bersaudara: kelompok 2+ anak yg masih ada anggota tanpa ID (atau ID-nya bentrok).
    const kandidat = kelompokKeluarga(semua).filter(g => g.anggota.length > 1 && (g.perlu.length || g.konflik));
    return { semua, keluarga, namaSekolah, tanpaId: semua.filter(s => !s.idKeluarga), kandidat };
  }, [data, nowMs]);

  const tampil = useMemo(() => {
    if (!olah) return [];
    const t = cari.trim().toLowerCase();
    return olah.keluarga.filter(k =>
      (!hanyaMenunggak || k.tunggakan > 0) && (!hanyaBanyakAnak || k.anak.length > 1)
      && (!t || k.id.toLowerCase().includes(t) || k.ayah.toLowerCase().includes(t) || k.ibu.toLowerCase().includes(t)
        || k.anak.some(a => a.nama.toLowerCase().includes(t) || a.nisn.includes(t))));
  }, [olah, cari, hanyaMenunggak, hanyaBanyakAnak]);

  function pesanKeluarga(k) {
    return pesanPengingat({
      namaOrtu: k.ayah || k.ibu,
      namaSekolah: profilYayasan?.nama || profilYayasan?.['Nama Yayasan'] || 'Yayasan',
      anak: k.anak.filter(a => a.itemsLewat.length).map(a => ({ nama: a.nama, keterangan: `${a.unit.label} kelas ${a.rombel || a.kelasTingkat}`, items: a.itemsLewat })),
      link: urlPortalOrangTua(),
    });
  }

  // Kirim ID Keluarga ke unit masing2 (satu permintaan per unit).
  async function tulisId(daftar, pesan) {
    const perUnit = {};
    daftar.forEach(({ s: x, id }) => (perUnit[x.unit.id] ||= []).push({ no: x.noSheet, patch: { 'ID Keluarga': id } }));
    setProses('Menyimpan ID Keluarga...');
    try {
      for (const [unit, updates] of Object.entries(perUnit)) await postKeUnit(unit, { action: 'bulkUpdate', sheet: 'siswa', updates });
      toast(pesan);
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setProses(''); }
  }

  // Semua siswa tanpa ID yg punya NIK / nama ortu lengkap: ikut ID saudaranya, atau ID baru
  // (termasuk anak tunggal, supaya adiknya kelak langsung terhubung lewat NIK).
  async function buatIdOtomatis() {
    const daftar = kelompokKeluarga(olah.semua).filter(g => !g.konflik).flatMap(g => g.perlu.map(x => ({ s: x, id: g.idTujuan })));
    if (!daftar.length) { toast('Tidak ada siswa tanpa ID Keluarga yang punya NIK orang tua atau nama ayah & ibu lengkap.', 'error'); return; }
    if (!window.confirm(`Buat ID Keluarga untuk ${daftar.length} siswa? Siswa dengan NIK orang tua/wali yang sama, atau nama ayah & ibu yang sama (di unit mana pun), akan mendapat ID yang sama.`)) return;
    await tulisId(daftar, `ID Keluarga dibuat untuk ${daftar.length} siswa.`);
  }

  async function satukan(grupList) {
    const daftar = grupList.filter(g => !g.konflik).flatMap(g => g.perlu.map(x => ({ s: x, id: g.idTujuan })));
    if (!daftar.length) return;
    if (grupList.length > 1 && !window.confirm(`Satukan ${grupList.length} keluarga (${daftar.length} siswa)? Periksa dulu yang alasannya "Nama ayah & ibu sama".`)) return;
    await tulisId(daftar, grupList.length > 1 ? `${grupList.length} keluarga disatukan.` : `${daftar.map(d => d.s.nama).join(', ')} disatukan ke ${daftar[0].id}.`);
  }

  async function lengkapiContoh() {
    if (!window.confirm('Isi nama & NIK orang tua, No WA, tanggal lahir, dan ID Keluarga untuk SISWA CONTOH (data demo) di semua unit?')) return;
    setProses('Melengkapi data contoh...');
    try {
      const n = await lengkapiDataKeluargaContoh(UNITS);
      toast(n ? `${n} siswa contoh dilengkapi.` : 'Tidak ada siswa contoh yang ditemukan.');
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setProses(''); }
  }

  function cetak(k) {
    setCetakId(k.id);
    setTimeout(() => printElementById(idCetak), 50);
  }

  const kCetak = olah?.keluarga.find(k => k.id === cetakId);
  const statistik = olah && {
    keluarga: olah.keluarga.length,
    lintas: olah.keluarga.filter(k => k.lintasUnit).length,
    tunggakan: olah.keluarga.reduce((s, k) => s + k.tunggakan, 0),
    menunggak: olah.keluarga.filter(k => k.tunggakan > 0).length,
  };

  return (
    <Page pageId="keluarga" title="Data Keluarga" path="Yayasan / Data Keluarga">
      {loading && <div className="card"><div className="card-body" style={{ fontSize: 13, color: 'var(--muted)' }}>Memuat data semua unit...</div></div>}
      {error && <div className="card"><div className="card-body" style={{ fontSize: 13, color: 'var(--red)' }}>{error}</div></div>}

      {olah && <>
        <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--muted)', margin: '-6px 0 10px' }}>{labelWaktuData(waktu, memperbarui)}</div>
        <div className="info-grid" style={{ marginBottom: 18 }}>
          <InfoCard icon={IconUsers} color="c-purple" value={statistik.keluarga} label="Keluarga Tercatat" />
          <InfoCard icon={IconUsers} color="c-blue" value={statistik.lintas} label="Kakak-Adik Beda Unit" />
          <InfoCard icon={IconMoney} color="c-red" value={formatRupiah(statistik.tunggakan)} label={`Tunggakan ${statistik.menunggak} Keluarga`} valueFontSize={17} />
          <InfoCard icon={IconAlertCircle} color="c-gold" value={olah.tanpaId.length} label="Siswa Belum Ber-ID Keluarga" />
        </div>

        <div className="card" style={{ background: 'var(--gold-soft)', marginBottom: 18 }}>
          <div className="card-body" style={{ fontSize: 12.5, color: '#8a5b00', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              Siswa dengan <b>ID Keluarga</b> yang sama dianggap satu keluarga, meskipun sekolah di unit berbeda. ID Keluarga terisi
              sendiri saat siswa disimpan bila NIK orang tuanya sama dengan saudaranya; sisanya lewat tombol di samping atau kotak Kemungkinan bersaudara.
            </div>
            <button className="btn btn-sm" onClick={buatIdOtomatis} disabled={!!proses}>🪄 Buat ID Keluarga Otomatis</button>
            <button className="btn btn-sm" onClick={lengkapiContoh} disabled={!!proses} title="Khusus demo: melengkapi siswa contoh">🧪 Lengkapi Data Contoh</button>
            {proses && <span style={{ fontWeight: 700 }}>{proses}</span>}
          </div>
        </div>

        <details className="card" style={{ marginBottom: 18 }}>
          <summary className="card-body" style={{ cursor: 'pointer', fontWeight: 700, fontSize: 13.5 }}>❓ Cara kerja Data Keluarga <BadgeBaru id="keluarga.cara-kerja" /></summary>
          <div className="card-body" style={{ paddingTop: 0, fontSize: 13, lineHeight: 1.6 }}>
            <ol style={{ margin: 0, paddingLeft: 20 }}>
              <li><b>Isi data orang tua di Data Siswa tiap unit</b>: nama ayah &amp; ibu, NIK ayah/ibu/wali, dan No WA. NIK adalah kunci utamanya.</li>
              <li><b>Kakak-adik disatukan dengan ID Keluarga</b> (mis. KEL-0012). Siswa baru yang NIK orang tuanya sama dengan saudaranya
                langsung mendapat ID yang sama saat disimpan. Yang belum yakin muncul di kotak <i>Kemungkinan bersaudara</i> untuk diperiksa.</li>
              <li><b>Satu keluarga, satu urusan</b>: tunggakan semua anak di semua unit dijumlah, pengingat WA cukup satu pesan,
                orang tua bisa <i>Bayar Sekaligus</i> dengan satu kwitansi, dan tagihan keluarga bisa dicetak.</li>
              <li><b>Uang tetap tercatat di sekolahnya masing-masing</b>: bagian kakak masuk kas SMP, bagian adik masuk kas SD.
                Diskon Saudara (anak ke-2 dst.) diatur di menu Beasiswa tiap unit dan memakai urutan anak di sini.</li>
            </ol>
          </div>
        </details>

        {olah.kandidat.length > 0 && (
          <div className="card" style={{ marginBottom: 18, border: '1px solid var(--gold)' }}>
            <div className="card-head">
              <div><h3>🔎 Kemungkinan bersaudara ({olah.kandidat.length}) <BadgeBaru id="keluarga.kandidat" /></h3>
                <p>Siswa-siswa ini tampaknya satu keluarga tetapi belum disatukan. Periksa, lalu tekan Satukan.</p></div>
              {olah.kandidat.filter(g => !g.konflik).length > 1 && <button className="btn btn-sm btn-primary" onClick={() => satukan(olah.kandidat)} disabled={!!proses}>Satukan semua</button>}
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 8, fontSize: 12.5 }}>
              {olah.kandidat.map(g => (
                <div key={g.anggota.map(a => a.unit.id + a.nisn).join()} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', borderBottom: '1px dashed var(--border)', paddingBottom: 8 }}>
                  <div style={{ flex: 1, minWidth: 260 }}>
                    {g.anggota.map((a, i) => (
                      <span key={a.unit.id + a.nisn}>{i > 0 && ' · '}<b>{a.nama}</b> <span style={{ background: a.unit.soft, color: a.unit.warna, fontWeight: 800, fontSize: 10.5, padding: '1px 6px', borderRadius: 999 }}>{a.unit.label}</span>{a.idKeluarga && <span style={{ color: 'var(--muted)' }}> ({a.idKeluarga})</span>}</span>
                    ))}
                    <div style={{ color: g.alasan.startsWith('NIK') ? 'var(--green-dark)' : '#8a5b00', fontSize: 11.5, marginTop: 2 }}>
                      {g.alasan}{g.konflik ? ' · ID berbeda, perbaiki manual di Data Siswa' : ` → ${g.idTujuan}`}
                    </div>
                  </div>
                  {!g.konflik && <button className="btn btn-sm" onClick={() => satukan([g])} disabled={!!proses}>Satukan</button>}
                </div>
              ))}
            </div>
          </div>
        )}

        <PengingatManualCard keluarga={olah.keluarga} linkKeluarga={k => linkWa(k.wa, pesanKeluarga(k))} terkirim={terkirim} tandai={tandaiWa} ulangi={ulangiWa} />

        <div className="card">
          <div className="card-head">
            <div><h3>👨‍👩‍👧‍👦 Daftar Keluarga</h3><p>Tunggakan = tagihan yang sudah lewat jatuh tempo, gabungan semua anak di semua unit.</p></div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
              <input type="text" placeholder="Cari nama ortu / anak / ID..." value={cari} onChange={e => setCari(e.target.value)} style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, minWidth: 220 }} />
              <label style={{ display: 'flex', gap: 5, alignItems: 'center' }}><input type="checkbox" checked={hanyaMenunggak} onChange={e => setHanyaMenunggak(e.target.checked)} style={{ width: 'auto' }} /> Menunggak</label>
              <label style={{ display: 'flex', gap: 5, alignItems: 'center' }}><input type="checkbox" checked={hanyaBanyakAnak} onChange={e => setHanyaBanyakAnak(e.target.checked)} style={{ width: 'auto' }} /> Lebih dari 1 anak</label>
            </div>
          </div>
          <div className="card-body" style={{ display: 'grid', gap: 12 }}>
            {tampil.length === 0 && <p style={{ fontSize: 13, color: 'var(--muted)' }}>{olah.keluarga.length ? 'Tidak ada keluarga yang cocok.' : 'Belum ada siswa yang memiliki ID Keluarga.'}</p>}
            {tampil.map(k => {
              const wa = k.tunggakan > 0 ? linkWa(k.wa, pesanKeluarga(k)) : '';
              return (
                <div key={k.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                    <div>
                      <b style={{ color: 'var(--green-dark)', fontSize: 14.5 }}>{k.id}</b>
                      {k.lintasUnit && <span className="badge badge-blue" style={{ marginLeft: 8 }}>Beda unit</span>}
                      <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 2 }}>
                        Ayah: {k.ayah || '-'} · Ibu: {k.ibu || '-'} · WA: {k.wa || <span style={{ color: 'var(--red)' }}>belum diisi</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <div style={{ textAlign: 'right', fontSize: 12 }}>
                        <div style={{ color: 'var(--muted)' }}>Tunggakan keluarga</div>
                        <b style={{ fontSize: 15, color: k.tunggakan ? 'var(--red)' : 'var(--green)' }}>{formatRupiah(k.tunggakan)}</b>
                      </div>
                      {k.tunggakan > 0 && (wa
                        ? <a className="btn btn-sm btn-primary" href={wa} target="_blank" rel="noopener noreferrer" onClick={() => tandaiWa(k.id)}>📲 Kirim WA</a>
                        : <button className="btn btn-sm" disabled title="No WA orang tua belum diisi / tidak valid">📲 Kirim WA</button>)}
                      {k.tunggakan + k.belumJatuhTempo > 0 && <button className="btn btn-sm" onClick={() => setBayarK(k)} title="Satu kali bayar untuk tagihan semua anak, dicatat ke sekolah masing-masing">💳 Bayar Sekaligus <BadgeBaru id="keluarga.bayar-sekaligus" /></button>}
                      <button className="btn btn-sm" onClick={() => cetak(k)}>🖨️ Tagihan Keluarga</button>
                    </div>
                  </div>
                  <table style={{ width: '100%', fontSize: 12.5 }}>
                    <thead><tr><th>Anak ke-</th><th>Anak</th><th>Unit</th><th>Kelas</th><th style={{ textAlign: 'right' }}>Tunggakan</th><th style={{ textAlign: 'right' }}>Belum jatuh tempo</th></tr></thead>
                    <tbody>
                      {k.anak.map((a, i) => (
                        <tr key={a.unit.id + a.nisn}>
                          <td>{i + 1}{k.anak.length > 1 && i > 0 && <span style={{ color: 'var(--muted)', fontSize: 11 }}> · diskon saudara {i === 1 ? (profilYayasan?.diskon2 ?? 10) : (profilYayasan?.diskon3 ?? 15)}%</span>}</td>
                          <td>{a.nama} <span style={{ color: 'var(--muted)', fontSize: 11.5 }}>· {a.nisn}</span></td>
                          <td><span style={{ background: a.unit.soft, color: a.unit.warna, fontWeight: 800, fontSize: 11, padding: '2px 8px', borderRadius: 999 }}>{a.unit.label}</span></td>
                          <td>{a.rombel || a.kelasTingkat || '-'}</td>
                          <td style={{ textAlign: 'right', color: a.tunggakan ? 'var(--red)' : 'inherit', fontWeight: a.tunggakan ? 700 : 400 }}>{formatRupiah(a.tunggakan)}</td>
                          <td style={{ textAlign: 'right', color: 'var(--muted)' }}>{formatRupiah(a.belumJatuhTempo)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lembar cetak Tagihan Keluarga (disembunyikan, hanya dipakai saat cetak) */}
        <div id={idCetak} style={{ position: 'absolute', left: -10000, top: 0, width: 760 }}>
          {kCetak && (
            <div style={{ fontSize: 13, color: '#000' }}>
              <div style={{ textAlign: 'center', marginBottom: 14 }}>
                <b style={{ fontSize: 16 }}>{profilYayasan?.nama || 'Yayasan'}</b>
                <div>TAGIHAN KELUARGA · {kCetak.id}</div>
                <div style={{ fontSize: 12 }}>Per {new Date(nowMs).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              </div>
              <p>Kepada Yth. Bapak {kCetak.ayah || '-'} / Ibu {kCetak.ibu || '-'}</p>
              {kCetak.anak.map(a => (
                <div key={a.unit.id + a.nisn} style={{ marginTop: 10 }}>
                  <b>{a.nama}</b> — {olah.namaSekolah[a.unit.id] || a.unit.nama}, kelas {a.rombel || a.kelasTingkat} (NISN {a.nisn})
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 4 }}>
                    <tbody>
                      {a.itemsLewat.length === 0 && <tr><td style={{ padding: '3px 6px', border: '1px solid #999' }} colSpan={2}>Tidak ada tunggakan</td></tr>}
                      {a.itemsLewat.map(i => <tr key={i.refType + i.no}><td style={{ padding: '3px 6px', border: '1px solid #999' }}>{i.label}</td><td style={{ padding: '3px 6px', border: '1px solid #999', textAlign: 'right' }}>{formatRupiah(i.sisa)}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              ))}
              <p style={{ marginTop: 14, fontSize: 14 }}><b>Total tunggakan keluarga: {formatRupiah(kCetak.tunggakan)}</b></p>
              <p style={{ fontSize: 12 }}>Rincian dan konfirmasi transfer: {urlPortalOrangTua()} (masuk dengan NISN dan tanggal lahir anak).</p>
            </div>
          )}
        </div>
      </>}
      {bayarK && <BayarKeluargaModal keluarga={bayarK} namaSekolah={olah?.namaSekolah || {}} onClose={() => setBayarK(null)} onSelesai={() => { toast('Pembayaran keluarga ' + bayarK.id + ' tersimpan.'); muat(); }} />}
    </Page>
  );
}
