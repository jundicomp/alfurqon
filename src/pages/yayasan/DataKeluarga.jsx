import { useId, useMemo, useState } from 'react';
import Page from '../../components/layout/Page';
import { useAppData } from '../../context/AppContext';
import { UNITS } from '../../config/units';
import { postKeUnit } from '../../services/googleSheets';
import useDataYayasan, { labelWaktuData } from '../../hooks/useDataYayasan';
import { normalizeSheetSiswa } from '../../db/siswaFields';
import { normalizeSheetProfil } from '../../db/profilFields';
import { formatRupiah, todayWIB } from '../../db/helpers';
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
    const keluarga = [...map.entries()].map(([id, anak]) => {
      const wa = anak.map(a => a.noWaOrtu).find(normalisasiWa) || anak.find(a => a.noWaOrtu)?.noWaOrtu || '';
      return {
        id, anak, wa,
        ayah: anak.find(a => a.namaAyah)?.namaAyah || '', ibu: anak.find(a => a.namaIbu)?.namaIbu || '',
        lintasUnit: new Set(anak.map(a => a.unit.id)).size > 1,
        tunggakan: anak.reduce((x, a) => x + a.tunggakan, 0),
        belumJatuhTempo: anak.reduce((x, a) => x + a.belumJatuhTempo, 0),
      };
    }).sort((a, b) => b.anak.length - a.anak.length || a.id.localeCompare(b.id));
    return { semua, keluarga, namaSekolah, tanpaId: semua.filter(s => !s.idKeluarga) };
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

  // Kelompokkan siswa tanpa ID Keluarga (lintas unit): satu keluarga bila NIK ayah/ibu/wali sama
  // (v1.39.0) ATAU nama ayah + ibu sama. Kalau anggota keluarga itu sudah punya ID, siswa ikut
  // ID itu; kalau belum, dibuat ID baru.
  async function buatIdOtomatis() {
    const semua = olah.semua;
    const induk = semua.map((_, i) => i);
    const akar = (i) => (induk[i] === i ? i : (induk[i] = akar(induk[i])));
    const pemilik = new Map(), punyaKunci = new Set();
    semua.forEach((s, i) => {
      const kunci = [s.namaAyah && s.namaIbu && 'O:' + kunciOrtu(s), ...[s.nikAyah, s.nikIbu, s.nikWali].filter(Boolean).map(n => 'N:' + n)].filter(Boolean);
      if (kunci.length) punyaKunci.add(i);
      kunci.forEach(k => { if (pemilik.has(k)) induk[akar(i)] = akar(pemilik.get(k)); else pemilik.set(k, i); });
    });
    const idGrup = new Map();
    semua.forEach((s, i) => { if (s.idKeluarga && !idGrup.has(akar(i))) idGrup.set(akar(i), s.idKeluarga); });
    let terbesar = semua.reduce((mx, s) => { const m = s.idKeluarga.match(/^KEL-(\d+)$/); return m ? Math.max(mx, Number(m[1])) : mx; }, 0);
    const perUnit = {};
    let jumlah = 0;
    semua.forEach((s, i) => {
      if (s.idKeluarga || !punyaKunci.has(i)) return;
      const g = akar(i);
      if (!idGrup.has(g)) idGrup.set(g, 'KEL-' + String(++terbesar).padStart(4, '0'));
      (perUnit[s.unit.id] ||= []).push({ no: s.noSheet, patch: { 'ID Keluarga': idGrup.get(g) } });
      jumlah++;
    });
    if (!jumlah) { toast('Tidak ada siswa tanpa ID Keluarga yang punya NIK orang tua atau nama ayah & ibu lengkap.', 'error'); return; }
    if (!window.confirm(`Buat ID Keluarga untuk ${jumlah} siswa? Siswa dengan NIK orang tua/wali yang sama, atau nama ayah & ibu yang sama (di unit mana pun), akan mendapat ID yang sama.`)) return;
    setProses('Membuat ID Keluarga...');
    try {
      for (const [unit, updates] of Object.entries(perUnit)) await postKeUnit(unit, { action: 'bulkUpdate', sheet: 'siswa', updates });
      toast(`ID Keluarga dibuat untuk ${jumlah} siswa.`);
      await muat();
    } catch (err) { toast(err.message, 'error'); } finally { setProses(''); }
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
              Siswa dengan <b>ID Keluarga</b> yang sama dianggap satu keluarga, meskipun sekolah di unit berbeda. ID Keluarga dan
              No. WhatsApp orang tua diisi di Data Siswa masing-masing unit, atau dibuat otomatis dari nama ayah &amp; ibu yang sama.
            </div>
            <button className="btn btn-sm" onClick={buatIdOtomatis} disabled={!!proses}>🪄 Buat ID Keluarga Otomatis</button>
            <button className="btn btn-sm" onClick={lengkapiContoh} disabled={!!proses} title="Khusus demo: melengkapi siswa contoh">🧪 Lengkapi Data Contoh</button>
            {proses && <span style={{ fontWeight: 700 }}>{proses}</span>}
          </div>
        </div>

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
                    <thead><tr><th>Anak</th><th>Unit</th><th>Kelas</th><th style={{ textAlign: 'right' }}>Tunggakan</th><th style={{ textAlign: 'right' }}>Belum jatuh tempo</th></tr></thead>
                    <tbody>
                      {k.anak.map(a => (
                        <tr key={a.unit.id + a.nisn}>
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
