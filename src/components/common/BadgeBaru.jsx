import { isBaru, VERSI_FITUR_BARU } from '../../config/fiturBaru';

// Label kecil "BARU" -- tampil hanya kalau id-nya ada di src/config/fiturBaru.js.
// Selalu disembunyikan saat dicetak (class no-print).
export default function BadgeBaru({ id, style }) {
  if (!isBaru(id)) return null;
  return (
    <span className="badge-baru no-print" title={`Fitur baru di versi ${VERSI_FITUR_BARU}`} style={style}>BARU</span>
  );
}
