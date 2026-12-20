import Page from '../../components/layout/Page';
import BeasiswaKategoriTab from './BeasiswaKategoriTab';
import BeasiswaSiswaTab from './BeasiswaSiswaTab';
import BeasiswaLaporanTab from './BeasiswaLaporanTab';
import BeasiswaSaudaraTab from './BeasiswaSaudaraTab';
import BadgeBaru from '../../components/common/BadgeBaru';
import { isConfigured } from '../../services/googleSheets';
import useTabAccess from '../../hooks/useTabAccess';

export default function BeasiswaPage() {
  const { tab, setTab, bolehTab } = useTabAccess('beasiswa', ['kategori', 'siswa', 'laporan', 'saudara']);

  return (
    <Page pageId="beasiswa" title="Beasiswa" path="Keuangan / Beasiswa">
      {!isConfigured('keuangan') && (
        <div className="card"><div className="card-body" style={{ fontSize: 13, color: 'var(--muted)' }}>
          ℹ️ Belum tersambung ke Google Sheets Keuangan.
        </div></div>
      )}

      <div className="card">
        <div className="seg-tabs">
          {bolehTab('kategori') && <button className={`seg-tab ${tab === 'kategori' ? 'active' : ''}`} onClick={() => setTab('kategori')}>🏷️ KATEGORI BEASISWA<BadgeBaru id="tab.beasiswa.kategori" /></button>}
          {bolehTab('siswa') && <button className={`seg-tab ${tab === 'siswa' ? 'active' : ''}`} onClick={() => setTab('siswa')}>👥 SISWA PENERIMA<BadgeBaru id="tab.beasiswa.siswa" /></button>}
          {bolehTab('laporan') && <button className={`seg-tab ${tab === 'laporan' ? 'active' : ''}`} onClick={() => setTab('laporan')}>📊 LAPORAN<BadgeBaru id="tab.beasiswa.laporan" /></button>}
          {bolehTab('saudara') && <button className={`seg-tab ${tab === 'saudara' ? 'active' : ''}`} onClick={() => setTab('saudara')}>👨‍👩‍👧 DISKON SAUDARA<BadgeBaru id="tab.master.saudara" /></button>}
        </div>
        <div className="card-body" style={{ background: 'transparent', padding: 20 }}>
          {tab === 'kategori' && bolehTab('kategori') && <BeasiswaKategoriTab />}
          {tab === 'siswa' && bolehTab('siswa') && <BeasiswaSiswaTab />}
          {tab === 'laporan' && bolehTab('laporan') && <BeasiswaLaporanTab />}
          {tab === 'saudara' && bolehTab('saudara') && <BeasiswaSaudaraTab />}
        </div>
      </div>
    </Page>
  );
}
