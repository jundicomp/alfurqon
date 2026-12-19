import { infoBaru } from '../../config/fiturBaru';

// Label kecil "BARU" -- tampil hanya kalau id-nya ada di src/config/fiturBaru.js.
// Fitur bernomor tampil "BARU 4" (nomor urut fitur baru), menu/grup cukup "BARU".
// Selalu disembunyikan saat dicetak (class no-print).
export default function BadgeBaru({ id, style }) {
  const info = infoBaru(id);
  if (!info) return null;
  const judul = info.nomor
    ? `Fitur baru ke-${info.nomor} (versi ${info.versi}): ${info.nama}`
    : `Ada fitur baru di sini (versi ${info.versi})`;
  return (
    <span className="badge-baru no-print" title={judul} style={style}>
      BARU{info.nomor ? <b className="badge-baru-no">{info.nomor}</b> : null}
    </span>
  );
}
