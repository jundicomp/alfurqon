import { infoBaru } from '../../config/fiturBaru';

// Label "BARU 7" -- tampil hanya kalau id-nya ada di src/config/fiturBaru.js. Nomornya
// tetap, dipakai J utk menyebut tanda tertentu saat diagnosa/perbaikan.
// Selalu disembunyikan saat dicetak (class no-print).
export default function BadgeBaru({ id, style }) {
  const info = infoBaru(id);
  if (!info) return null;
  return (
    <span className="badge-baru no-print" title={`BARU ${info.nomor} (versi ${info.versi}): ${info.nama}`} style={style}>
      BARU<b className="badge-baru-no">{info.nomor}</b>
    </span>
  );
}
