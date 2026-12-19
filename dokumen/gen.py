import sys; sys.path.insert(0,'.'); import diag
T='t'; P='p'  # Tersedia / Pengembangan
S=[
('1','Data Siswa','Mengelola seluruh data siswa SD dalam satu tempat, dari pendaftaran sampai lulus.','🎒',[
 ('Biodata lengkap siswa','Nama, NISN, NIK, tempat & tanggal lahir, alamat, serta status siswa (aktif, pindah, lulus).',T),
 ('Input data mudah','Diisi satu per satu, atau sekaligus banyak menggunakan file Excel.',T),
 ('Pembagian kelas & rombel','Siswa dikelompokkan per kelas (1–6) dan rombongan belajar (1A, 1B, dst.).',T),
 ('Kenaikan kelas sekaligus','Seluruh siswa dinaikkan kelasnya dalam satu langkah; riwayat kelas tetap tersimpan.',T),
 ('Pemeriksaan data ganda','Tanda otomatis jika ada siswa terdaftar dua kali atau NISN yang sama.',T),
 ('Kelulusan ke SMP yayasan','Siswa kelas 6 yang lulus langsung pindah ke SMP yayasan tanpa daftar ulang.',T),
 ('Kartu SPP siswa','Kartu digital berisi catatan pembayaran setahun, bisa dikirim ke orang tua.',T),
 ('Daftar siswa wajib lunas','Daftar siswa yang perlu melunasi tunggakan sebelum ujian atau pembagian rapor.',T)]),
('2','Data Guru','Mengelola data guru, staf, dan pengguna aplikasi.','👩‍🏫',[
 ('Data guru & staf','Nama, NIP/NUPTK, jabatan, mata pelajaran, dan status kepegawaian.',T),
 ('Wali kelas','Setiap rombongan belajar memiliki wali kelas yang tercatat.',T),
 ('Akun pengguna','Kepala sekolah, bendahara, staf TU, dan kasir memiliki akun masing-masing.',T),
 ('Pengaturan hak akses','Sekolah menentukan menu yang boleh dibuka tiap jabatan, mis. kasir hanya mencatat pembayaran.',T),
 ('Catatan aktivitas','Setiap perubahan data tercatat: siapa yang mengubah dan kapan.',T),
 ('Laporan wali kelas','Wali kelas dapat melihat siswa di kelasnya yang belum membayar.',T)]),
('3','Data Orang Tua','Menghubungkan sekolah dengan orang tua atau wali siswa.','👨‍👩‍👧',[
 ('Data orang tua','Nama ayah dan ibu beserta pekerjaannya.',T),
 ('Satu keluarga, banyak anak','Satu data orang tua terhubung ke beberapa anak, termasuk di TK, SMP, atau SMA yayasan.',T),
 ('Tagihan keluarga','Tagihan semua anak dijumlahkan sehingga orang tua cukup membayar sekali.',T),
 ('Pengingat lewat WhatsApp','Pesan otomatis menjelang jatuh tempo, lengkap dengan rincian tagihan.',T),
 ('Halaman khusus orang tua','Orang tua mengecek tagihan dan riwayat bayar sendiri dengan NISN dan tanggal lahir.',T)]),
]
K=[
('a','Pemasukan',[
 ('Pembayaran SPP','Mencatat pembayaran SPP bulanan, tunai maupun transfer.',T),
 ('Kwitansi otomatis','Setiap pembayaran menghasilkan kwitansi yang bisa dicetak atau dikirim sebagai gambar.',T),
 ('Bayar beberapa bulan / cicilan','Pembayaran sekaligus untuk beberapa bulan, atau dicicil.',T),
 ('Pemasukan lain','Dana di luar SPP seperti donasi, bantuan, atau dana BOS.',T),
 ('Rekap harian & bulanan','Jumlah uang masuk hari ini dan bulan ini.',T),
 ('Tabungan siswa','Mencatat setoran dan penarikan tabungan siswa.',P),
 ('Konfirmasi transfer','Orang tua mengirim bukti transfer, bendahara memeriksa lalu mencatatnya.',T)]),
('b','Biaya-biaya',[
 ('Daftar tarif','Besaran SPP dan biaya lain (uang pangkal, buku, seragam) diatur per kelas.',T),
 ('Penerbitan tagihan','Tagihan SPP diterbitkan setiap bulan untuk seluruh siswa.',T),
 ('Biaya yang bisa dicicil','Misalnya uang pangkal dapat dibayar bertahap.',T),
 ('Daftar tunggakan','Siswa yang belum membayar, jumlahnya, dan sudah berapa lama.',T),
 ('Penghapusan tunggakan','Tunggakan dapat dihapus dengan alasan yang tercatat.',T),
 ('Pengeluaran sekolah','Mencatat biaya operasional seperti listrik, alat tulis, dan honor.',T),
 ('Biaya kegiatan per kelas','Study tour, perpisahan kelas 6, dsb. hanya ditagihkan ke kelas yang ikut.',P),
 ('Biaya layanan pilihan','Catering, antar-jemput, dan ekstrakurikuler hanya untuk siswa peserta.',P)]),
('c','Laporan Keuangan',[
 ('Laba rugi','Perbandingan seluruh pemasukan dan pengeluaran sekolah.',T),
 ('Buku besar','Catatan rinci keluar-masuk uang per akun.',T),
 ('Arus kas','Aliran uang masuk dan keluar dari waktu ke waktu.',T),
 ('Neraca','Gambaran harta dan kewajiban sekolah.',T),
 ('Rekap tunggakan','Total tunggakan per kelas dan per siswa.',T),
 ('Unduh laporan','Ekspor laporan ke Excel atau PDF.',T),
 ('Anggaran & realisasi','Perbandingan rencana anggaran dengan pemakaian di tahun ajaran berjalan.',P),
 ('Laporan ke yayasan','Laporan SD otomatis masuk ke rekap yayasan tanpa dikirim manual.',P)]),
]
B=[
('a','Jenis Beasiswa',[
 ('Kategori beasiswa','Misalnya Anak Yatim, Prestasi, Kurang Mampu, atau Anak Guru/Karyawan.',T),
 ('Besaran potongan','Dalam persen atau nominal, untuk SPP maupun biaya lain.',T),
 ('Masa berlaku','Per tahun ajaran atau untuk periode tertentu.',T),
 ('Batas jumlah penerima','Misalnya beasiswa prestasi untuk maksimal 10 siswa.',T),
 ('Sumber dana','Dari yayasan, donatur, BAZNAS, atau pemerintah.',T)]),
('b','Penerima Beasiswa',[
 ('Penetapan penerima','Siswa didaftarkan ke kategori beasiswa yang sesuai.',T),
 ('Potongan otomatis','Saat tagihan diterbitkan, potongan langsung diterapkan tanpa hitung manual.',T),
 ('Riwayat beasiswa','Catatan beasiswa yang pernah diterima setiap siswa.',T),
 ('Pengajuan oleh orang tua','Orang tua mengajukan dan mengunggah dokumen (SKTM, rapor, sertifikat).',T),
 ('Proses persetujuan','Diperiksa TU, lalu disetujui kepala sekolah atau yayasan.',T),
 ('Evaluasi berkala','Misalnya beasiswa prestasi ditinjau ulang setiap semester.',T),
 ('Pengingat masa berlaku','Pemberitahuan saat beasiswa siswa akan berakhir.',T)]),
('c','Laporan Beasiswa',[
 ('Terhitung di semua laporan','Potongan beasiswa tercermin di tagihan, tunggakan, dan laporan keuangan.',T),
 ('Rekap nilai beasiswa','Total nilai per kategori dan per bulan.',T),
 ('Laporan untuk donatur','Daftar penerima, nilai yang disalurkan, dan sisa dana.',T),
 ('Bantuan dari luar','Bantuan seperti PIP dicatat sebagai pembayaran atas nama siswa.',T),
 ('Diskon saudara otomatis','Untuk siswa yang memiliki kakak/adik di unit lain yayasan.',T),
 ('Beasiswa ikut naik jenjang','Tetap berlaku saat siswa pindah dari SD ke SMP yayasan.',T)]),
]
def badge(s): return '<span class="b t">Tersedia</span>' if s==T else '<span class="b p">Pengembangan</span>'
def table(prefix, rows, start=1):
    h='<table><thead><tr><th class="no">No</th><th class="f">Fitur</th><th>Penjelasan</th><th class="st">Status</th></tr></thead><tbody>'
    for i,(f,d,s) in enumerate(rows,start):
        h+=f'<tr><td class="no"><span>{prefix}.{i}</span></td><td class="f">{f}</td><td>{d}</td><td class="st">{badge(s)}</td></tr>'
    return h+'</tbody></table>'
def count(rows): return sum(1 for r in rows if r[2]==T), sum(1 for r in rows if r[2]==P)
allrows=[r for s in S for r in s[4]]+[r for _,_,rs in K for r in rs]+[r for _,_,rs in B for r in rs]
nt,npg=count(allrows)
secs=''
for no,jud,desc,ico,rows in S:
    a,b=count(rows)
    secs+=f'<section{" class=\"br\"" if no=="2" else ""}><div class="sh"><div class="num">{no}</div><div><h2>{jud}</h2><p>{desc}</p></div><div class="ico">{ico}</div></div><div class="mini">{a} fitur tersedia · {b} fitur pengembangan</div>{table(no,rows)}</section>'
def subsec(no,jud,desc,ico,groups):
    rs=[r for _,_,g in groups for r in g]; a,b=count(rs)
    h=f'<section class="br"><div class="sh"><div class="num">{no}</div><div><h2>{jud}</h2><p>{desc}</p></div><div class="ico">{ico}</div></div><div class="mini">{a} fitur tersedia · {b} fitur pengembangan</div>'
    for l,n,g in groups:
        h+=f'<h3><span>{no}{l}</span>{n}</h3>'+table(f'{no}{l}',g)
    return h+'</section>'
secs+=subsec('4','Data Keuangan','Seluruh uang masuk, biaya, dan laporan keuangan sekolah.','💰',K)
secs+=subsec('5','Beasiswa','Keringanan biaya bagi siswa yang berhak — tercatat rapi dan otomatis.','🎓',B)
toc='<li><b>A</b><span>Struktur & Alur Kerja</span><i>3 diagram</i></li>'+''.join(f'<li><b>{n}</b><span>{j}</span><i>{c} fitur</i></li>' for n,j,c in [('1','Data Siswa',len(S[0][4])),('2','Data Guru',len(S[1][4])),('3','Data Orang Tua',len(S[2][4])),('4','Data Keuangan',sum(len(g) for _,_,g in K)),('5','Beasiswa',sum(len(g) for _,_,g in B))])
css='''@page{size:A4;margin:14mm 13mm 16mm}*{box-sizing:border-box}
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#1f2d24;font-size:9.6pt;line-height:1.5;margin:0}
.cover{height:267mm;background:#123D22;color:#fff;border-radius:6mm;padding:20mm 17mm;display:grid;grid-template-rows:auto 1fr auto;page-break-after:always;position:relative;overflow:hidden}
.cover:before{content:"";position:absolute;right:-40mm;top:-40mm;width:120mm;height:120mm;border-radius:50%;background:#1C7A3C;opacity:.55}
.cover:after{content:"";position:absolute;right:20mm;bottom:-30mm;width:70mm;height:70mm;border-radius:50%;background:#F0B429;opacity:.18}
.cover .top{position:relative;z-index:1;font-weight:800;letter-spacing:.12em;color:#F0B429;font-size:10pt}
.cover .mid{position:relative;z-index:1;align-self:center}
.cover .unit{display:inline-block;background:#C0392B;color:#fff;font-weight:800;font-size:15pt;padding:2mm 6mm;border-radius:3mm;margin-bottom:6mm}
.cover h1{font-size:36pt;line-height:1.05;margin:0 0 5mm}.cover h1 span{color:#F0B429}
.cover .lead{font-size:12.5pt;opacity:.9;max-width:130mm}
.cover .stats{display:flex;gap:4mm;margin-top:10mm}.cover .stats div{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);border-radius:3mm;padding:4mm 6mm}
.cover .stats b{display:block;font-size:20pt;color:#F0B429}.cover .stats small{font-size:9pt;opacity:.85}
.cover ol{position:relative;z-index:1;list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:2.5mm 8mm}
.cover li{display:flex;align-items:center;gap:3mm;font-size:10.5pt}.cover li b{width:8mm;height:8mm;border-radius:50%;background:#F0B429;color:#123D22;display:grid;place-items:center;font-size:10pt}
.cover li i{margin-left:auto;font-style:normal;opacity:.65;font-size:9pt}
.legend{display:flex;gap:6mm;align-items:center;margin:0 0 5mm;font-size:9pt;color:#5b6b60}
section{margin-top:9mm}section.br{page-break-before:always;margin-top:0}.sh{page-break-after:avoid}.mini{page-break-after:avoid}
.sh{display:flex;align-items:center;gap:5mm;background:#EEF6F0;border-radius:4mm;padding:4mm 6mm;margin-bottom:3mm}
.num{width:14mm;height:14mm;flex-shrink:0;border-radius:3.5mm;background:#123D22;color:#F0B429;display:grid;place-items:center;font-size:20pt;font-weight:800}
.sh h2{margin:0;font-size:18pt;color:#123D22}.sh p{margin:1mm 0 0;color:#4a5a50;font-size:10pt}
.ico{margin-left:auto;font-size:24pt}
.mini{font-size:8.5pt;color:#6b7a70;margin:0 0 3mm 1mm}
h3{display:flex;align-items:center;gap:3mm;font-size:12pt;color:#123D22;margin:6mm 0 2.5mm;page-break-after:avoid}
h3 span{background:#F0B429;color:#123D22;border-radius:2mm;padding:.5mm 2.5mm;font-size:10pt}
table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #d5e2d8;border-radius:3mm;overflow:hidden;margin-bottom:2mm}
thead th{background:#123D22;color:#fff;text-align:left;padding:2.6mm 3mm;font-size:8.8pt;font-weight:700}
tbody td{padding:2.1mm 3mm;border-top:1px solid #e4ece6;vertical-align:top}
tbody tr:nth-child(even) td{background:#F8FBF8}
tr{page-break-inside:avoid}
td.no,th.no{width:13mm;text-align:center}td.no span{display:inline-block;min-width:9mm;background:#EEF6F0;color:#123D22;font-weight:800;border-radius:2mm;padding:.4mm 1.5mm;font-size:8.6pt}
td.f,th.f{width:48mm}td.f{font-weight:700;color:#123D22}
td.st,th.st{width:27mm;text-align:center}
.b{display:inline-block;font-size:7.8pt;font-weight:800;padding:.8mm 2.5mm;border-radius:10mm;white-space:nowrap}
.b.t{background:#DDF0E2;color:#1C7A3C}.b.p{background:#FCEFC7;color:#8a5b00}

.dpage{page-break-before:always}.dpage.first{page-break-before:auto}
.dpage .sh{margin-bottom:4mm}.dg{border:1px solid #d5e2d8;border-radius:4mm;padding:5mm;background:#fff}.dg svg{width:100%;height:auto;display:block}
.note{background:#FFF7E0;border-left:3px solid #F0B429;border-radius:2mm;padding:3mm 4mm;font-size:9.3pt;color:#4a3a10;margin-top:4mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:4mm}.two div{border:1px solid #d5e2d8;border-radius:3mm;padding:3.5mm 4mm;font-size:9.2pt}
.two h4{margin:0 0 2mm;color:#123D22;font-size:10.5pt}.two ul{margin:0;padding-left:4.5mm}.two li{margin:.8mm 0}
.steps{display:grid;grid-template-columns:1fr 1fr;gap:2mm 5mm;margin-top:4mm;font-size:9pt}.steps p{margin:0}.steps b{color:#123D22}
.end{margin-top:8mm;background:#123D22;color:#fff;border-radius:4mm;padding:6mm 7mm;display:flex;gap:6mm;align-items:center;page-break-inside:avoid}
.end b{color:#F0B429;font-size:12pt}.end p{margin:1mm 0 0;font-size:9.5pt;opacity:.9}
'''
PAGES='<div class="dpage first"><div class="sh"><div class="num">A1</div><div><h2>Posisi Unit SD dalam Aplikasi Yayasan</h2><p>Yayasan menjadi simpul utama; setiap sekolah adalah sub-pengelolaan di dalamnya</p></div><div class="ico">🏛️</div></div>\n<div class="dg">{d1}</div>\n<div class="two"><div><h4>Sama di semua unit (TK · SD · SMP · SMA)</h4><ul><li>Lima modul: Siswa, Guru, Orang Tua, Keuangan, Beasiswa</li><li>Cara catat pembayaran, kwitansi, dan pengingat</li><li>Format laporan sehingga mudah direkap yayasan</li><li>Satu login; akses dibatasi sesuai unit</li></ul></div>\n<div><h4>Bisa berbeda per unit</h4><ul><li>Jenis &amp; besaran biaya (mis. uang kegiatan TK, praktikum SMA)</li><li>Tingkat kelas: TK A–B, SD 1–6, SMP 7–9, SMA 10–12</li><li>Aturan beasiswa &amp; potongan</li><li>Admin/kasir masing-masing sekolah</li></ul></div></div>\n<div class="note"><b>Catatan:</b> dokumen ini menguraikan Unit SD sebagai contoh. Unit TK, SMP, dan SMA mengikuti struktur dan alur yang sama, dengan penyesuaian kecil seperti di atas.</div></div>\n<div class="dpage"><div class="sh"><div class="num">A2</div><div><h2>Alur Kerja Unit SD dalam Satu Tahun</h2><p>Dari persiapan awal, siklus bulanan, sampai tutup tahun ajaran</p></div><div class="ico">🔄</div></div>\n<div class="dg">{d2}</div>\n<div class="note"><b>✦ Ke yayasan:</b> laporan bulanan dan tahunan setiap unit langsung terbaca di Dashboard Yayasan. Siswa lulus kelas 6 dapat diteruskan ke SMP milik yayasan tanpa input ulang data.</div></div>\n<div class="dpage"><div class="sh"><div class="num">A3</div><div><h2>Alur Pembayaran SPP</h2><p>Siapa melakukan apa, dari tagihan sampai laporan yayasan</p></div><div class="ico">💳</div></div>\n<div class="dg">{d3}</div>\n<div class="steps"><p><b>1. Terima tagihan.</b> Orang tua menerima tagihan bulanan, ditambah pengingat WhatsApp bila belum bayar.</p><p><b>2. Bayar.</b> Tunai di sekolah atau transfer.</p>\n<p><b>3. Cari siswa.</b> Kasir mencari nama atau NISN; tagihan siswa langsung tampil.</p><p><b>4. Catat.</b> Kasir memilih bulan/biaya yang dibayar dan menyimpan.</p>\n<p><b>5. Hitung sisa.</b> Aplikasi menghitung sisa tagihan dan tunggakan secara otomatis.</p><p><b>6. Kwitansi.</b> Kwitansi dicetak atau dikirim sebagai gambar ke orang tua.</p>\n<p><b>7. Dashboard Yayasan.</b> Pemasukan Unit SD langsung tercatat di rekap yayasan.</p><p><b>✦</b> = tahap pengembangan berikutnya.</p></div></div>\n'.format(d1=diag.struktur(),d2=diag.workflow(),d3=diag.swim())
html=f'''<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Rincian Fitur Aplikasi SPP - Unit SD</title><style>{css}</style></head><body>
<div class="cover"><div class="top">APLIKASI SPP YAYASAN · RINCIAN FITUR PER UNIT</div>
<div class="mid"><div class="unit">UNIT SD</div><h1>Fitur Aplikasi<br><span>SPP Sekolah Dasar</span></h1>
<div class="lead">Unit SD adalah salah satu sub-pengelolaan sekolah di dalam Aplikasi SPP Yayasan. Data siswa, guru, orang tua, keuangan, dan beasiswa dikelola sekolah, lalu terekap otomatis ke yayasan. Unit TK, SMP, dan SMA memakai pola yang sama.</div>
<div class="stats"><div><b>{len(allrows)}</b><small>total fitur</small></div><div><b>{nt}</b><small>sudah tersedia</small></div><div><b>{npg}</b><small>tahap pengembangan</small></div></div></div>
<ol>{toc}</ol></div>
'''+PAGES+f'''<div class="legend" style="page-break-before:always"><span class="b t">Tersedia</span> sudah dapat digunakan &nbsp;&nbsp; <span class="b p">Pengembangan</span> disiapkan pada tahap pengembangan berikutnya</div>
{secs}
<div class="end"><div style="font-size:24pt">📞</div><div><b>Tertarik mencoba?</b><p>Hubungi kami untuk demo aplikasi dan konsultasi kebutuhan sekolah Anda. Fitur dapat disesuaikan dengan kebijakan masing-masing sekolah.</p></div></div>
</body></html>'''
open('fitur.html','w',encoding='utf-8').write(html); print(len(allrows),nt,npg)
