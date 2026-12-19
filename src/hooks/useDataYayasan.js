import { useCallback, useEffect, useState } from 'react';
import { UNITS } from '../config/units';
import { fetchMultiUnit, bacaCacheMulti, isConfigured } from '../services/googleSheets';

// Ambil data SEMUA unit utk halaman tingkat yayasan, dgn cache (v1.37.0):
// data tersimpan langsung ditampilkan, lalu diperbarui di belakang layar.
// `permintaan` = { master: [sheet...], keuangan: [sheet...] } -- HARUS konstanta di luar
// komponen (referensinya dipakai sbg dependensi).
// Hasil: { data: { master, keuangan } | null, waktu, memperbarui, error, muat }
export default function useDataYayasan(permintaan) {
  const ids = UNITS.map(u => u.id);
  const target = Object.keys(permintaan);
  const dariCache = () => {
    const isi = target.map(t => bacaCacheMulti(ids, permintaan[t], t));
    if (isi.some(x => !x)) return null;
    return { data: Object.fromEntries(target.map((t, i) => [t, isi[i].data])), waktu: Math.min(...isi.map(x => x.waktu)) };
  };
  const [state, setState] = useState(() => ({ ...(dariCache() || { data: null, waktu: null }), memperbarui: true, error: null }));

  const muat = useCallback(async () => {
    if (target.some(t => !isConfigured(t))) { setState(s => ({ ...s, memperbarui: false, error: 'Koneksi Google Sheets belum diatur.' })); return; }
    setState(s => ({ ...s, memperbarui: true, error: null }));
    try {
      const hasil = await Promise.all(target.map(t => fetchMultiUnit(ids, permintaan[t], t, { cache: true })));
      setState({ data: Object.fromEntries(target.map((t, i) => [t, hasil[i]])), waktu: Date.now(), memperbarui: false, error: null });
    } catch (err) {
      setState(s => ({ ...s, memperbarui: false, error: err.message }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permintaan]);

  useEffect(() => { muat(); }, [muat]);
  return { ...state, muat };
}

// Label kecil "Data pukul 09.41 · memperbarui..." utk ditaruh di kepala halaman.
export function labelWaktuData(waktu, memperbarui) {
  if (!waktu) return memperbarui ? 'Memuat data semua unit...' : '';
  const jam = new Date(waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  return `Data pukul ${jam}${memperbarui ? ' · memperbarui...' : ''}`;
}
