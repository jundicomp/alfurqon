import { useCallback, useEffect, useState } from 'react';
import { UNITS } from '../config/units';
import { fetchMultiUnit, bacaCacheMulti, isConfigured, simpanCacheUmum, bacaCacheUmum } from '../services/googleSheets';

// Ambil data SEMUA unit utk halaman tingkat yayasan, dgn cache (v1.37.0):
// data tersimpan langsung ditampilkan, lalu diperbarui di belakang layar.
// `permintaan` = { master: [sheet...], keuangan: [sheet...] } -- HARUS konstanta di luar
// komponen (referensinya dipakai sbg dependensi).
// Hasil: { data: { master, keuangan } | null, waktu, memperbarui, error, muat }
// opsi.ringkas (v1.38.0): fungsi async yg mengambil ringkasan yg sudah dihitung di Apps Script.
// Kalau hasilnya ada, data = { ringkas } dan data mentah TIDAK diambil (jauh lebih ringan);
// kalau null (Apps Script versi lama), kembali ke cara lama. Juga harus konstanta luar komponen.
export default function useDataYayasan(permintaan, opsi = {}) {
  const ids = UNITS.map(u => u.id);
  const target = Object.keys(permintaan);
  const dariCache = () => {
    const r = opsi.ringkas && bacaCacheUmum('ringkas');
    if (r) return { data: { ringkas: r.data }, waktu: r.waktu };
    const isi = target.map(t => bacaCacheMulti(ids, permintaan[t], t));
    if (isi.some(x => !x)) return null;
    return { data: Object.fromEntries(target.map((t, i) => [t, isi[i].data])), waktu: Math.min(...isi.map(x => x.waktu)) };
  };
  const [state, setState] = useState(() => ({ ...(dariCache() || { data: null, waktu: null }), memperbarui: true, error: null }));

  const muat = useCallback(async () => {
    if (target.some(t => !isConfigured(t))) { setState(s => ({ ...s, memperbarui: false, error: 'Koneksi Google Sheets belum diatur.' })); return; }
    setState(s => ({ ...s, memperbarui: true, error: null }));
    try {
      if (opsi.ringkas) {
        const ringkas = await opsi.ringkas(ids).catch(() => null);
        if (ringkas) {
          simpanCacheUmum('ringkas', ringkas);
          setState({ data: { ringkas }, waktu: Date.now(), memperbarui: false, error: null });
          return;
        }
      }
      const hasil = await Promise.all(target.map(t => fetchMultiUnit(ids, permintaan[t], t, { cache: true })));
      setState({ data: Object.fromEntries(target.map((t, i) => [t, hasil[i]])), waktu: Date.now(), memperbarui: false, error: null });
    } catch (err) {
      setState(s => ({ ...s, memperbarui: false, error: err.message }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permintaan, opsi.ringkas]);

  useEffect(() => { muat(); }, [muat]);
  return { ...state, muat };
}

// Label kecil "Data pukul 09.41 · memperbarui..." utk ditaruh di kepala halaman.
export function labelWaktuData(waktu, memperbarui) {
  if (!waktu) return memperbarui ? 'Memuat data semua unit...' : '';
  const jam = new Date(waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  return `Data pukul ${jam}${memperbarui ? ' · memperbarui...' : ''}`;
}
