import { useNavigate } from 'react-router-dom';
import Page from '../../components/layout/Page';
import { daftarTandaBaru } from '../../config/fiturBaru';
import { isModeYayasan } from '../../services/unitAktif';

// Daftar semua tanda BARU berurutan dari nomor 1. Klik satu baris -> langsung ke
// menu/tab tempat tanda itu, dan tandanya berkedip (lewat ?baru=<nomor>).
export default function TandaBaruPage() {
  const navigate = useNavigate();
  const daftar = daftarTandaBaru();
  const modeYayasan = isModeYayasan();

  function buka(t) {
    if (!t.ke) return;
    navigate(t.ke + (t.ke.includes('?') ? '&' : '?') + 'baru=' + t.nomor);
  }

  const perVersi = [];
  daftar.forEach(t => {
    const g = perVersi.find(x => x.versi === t.versi);
    if (g) g.items.push(t); else perVersi.push({ versi: t.versi, items: [t] });
  });

  return (
    <Page pageId="changelog" title="Daftar Tanda BARU" path="Pengaturan / Daftar Tanda BARU">
      <div className="card" style={{ background: 'var(--gold-soft)', marginBottom: 18 }}>
        <div className="card-body" style={{ fontSize: 13, color: '#8a5b00' }}>
          Semua tanda <b>BARU</b> di aplikasi, berurutan dari nomor 1. Klik salah satu untuk langsung membuka tempatnya;
          tanda dengan nomor itu akan berkedip. Untuk melaporkan atau meminta perbaikan, cukup sebut nomornya, misalnya
          "BARU 7".
          {modeYayasan && <div style={{ marginTop: 6, color: 'var(--red)' }}>Anda sedang di tampilan Yayasan. Menu-menu ini ada di unit sekolah; pilih unit (mis. SD) dulu di pemilih unit di atas.</div>}
        </div>
      </div>

      {daftar.length === 0 && <div className="card"><div className="card-body" style={{ fontSize: 13, color: 'var(--muted)' }}>Tidak ada tanda BARU yang aktif.</div></div>}

      {perVersi.map(g => (
        <div className="card" key={g.versi}>
          <div className="card-head"><div><h3>Versi {g.versi}</h3><p>{g.items.length} tanda BARU</p></div></div>
          <div className="card-body" style={{ display: 'grid', gap: 8 }}>
            {g.items.map(t => (
              <button
                key={t.id} type="button" onClick={() => buka(t)} disabled={!t.ke}
                style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', width: '100%', padding: '10px 14px', border: '1px solid var(--border)', borderRadius: 9, background: '#fff', cursor: t.ke ? 'pointer' : 'default', font: 'inherit' }}
              >
                <span className="badge-baru" style={{ marginLeft: 0, animation: 'none', flexShrink: 0 }}>BARU<b className="badge-baru-no">{t.nomor}</b></span>
                <span style={{ flex: 1 }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--green-dark)' }}>{t.nama}</span>
                  {t.petunjuk && <span style={{ display: 'block', fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{t.petunjuk}</span>}
                </span>
                {t.ke && <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--green)', whiteSpace: 'nowrap' }}>Buka →</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </Page>
  );
}
