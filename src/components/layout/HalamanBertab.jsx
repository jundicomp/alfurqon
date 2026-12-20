import { useSearchParams } from 'react-router-dom';
import Topbar from './Topbar';
import { DalamTabContext } from './dalamTab';
import BadgeBaru from '../common/BadgeBaru';

// Satu halaman berisi beberapa tab (v1.41.0, Pengaturan Yayasan & Pengaturan Sekolah).
// tabs: [{ id, label, boleh, isi, baru? }]. Tab aktif disimpan di alamat (?tab=...), jadi
// alamat lama (mis. #/manajemen-user) bisa diarahkan langsung ke tab yg tepat.
export default function HalamanBertab({ title, path, tabs, atas }) {
  const [sp, setSp] = useSearchParams();
  const tampil = tabs.filter(t => t.boleh);
  const aktif = tampil.find(t => t.id === sp.get('tab')) || tampil[0];

  return (
    <>
      <Topbar title={title} path={aktif ? `${path} / ${aktif.label}` : path} />
      <div className="content">
        {!aktif ? (
          <div className="card"><div className="card-body" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <h3>🔒 Anda tidak punya akses ke halaman ini</h3>
          </div></div>
        ) : (
          <>
            {atas}
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="seg-tabs">
                {tampil.map(t => (
                  <button key={t.id} className={`seg-tab ${t.id === aktif.id ? 'active' : ''}`} onClick={() => setSp({ tab: t.id })}>
                    {t.label}{t.baru && <BadgeBaru id={t.baru} />}
                  </button>
                ))}
              </div>
            </div>
            <DalamTabContext.Provider value={true}>{aktif.isi}</DalamTabContext.Provider>
          </>
        )}
      </div>
    </>
  );
}
