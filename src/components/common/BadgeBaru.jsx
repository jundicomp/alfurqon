import { useLocation } from 'react-router-dom';
import { infoBaru } from '../../config/fiturBaru';

// Label "BARU 7" -- tampil hanya kalau id-nya ada di src/config/fiturBaru.js. Nomornya
// tetap, dipakai J utk menyebut tanda tertentu saat diagnosa/perbaikan.
// Kalau alamat berisi ?baru=7 (diklik dari halaman Daftar Tanda BARU), tanda nomor 7
// berkedip besar supaya mudah ditemukan.
// Selalu disembunyikan saat dicetak (class no-print).
export default function BadgeBaru({ id, style }) {
  const info = infoBaru(id);
  const { search } = useLocation();
  if (!info) return null;
  const disorot = new URLSearchParams(search).get('baru') === String(info.nomor);
  return (
    <span className={'badge-baru no-print' + (disorot ? ' badge-baru-sorot' : '')} title={`BARU ${info.nomor} (versi ${info.versi}): ${info.nama}`} style={style}>
      BARU<b className="badge-baru-no">{info.nomor}</b>
    </span>
  );
}
