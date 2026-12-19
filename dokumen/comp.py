import gen
S,K,B,T=gen.S,gen.K,gen.B,gen.T
OV={
 'Data orang tua':('a','Nama ayah, ibu, dan pekerjaan sudah ada di data siswa.'),
 'Kelulusan ke SMP yayasan':('a','Master Siswa > Lanjut Jenjang: lulusan kelas 6 didaftarkan ke SMP yayasan tanpa isi data ulang (juga TK ke SD, SMP ke SMA).'),
 'Diskon saudara otomatis':('a','Master Siswa > Diskon Saudara: potongan persen untuk anak ke-2 dan ke-3 dst. berdasarkan ID Keluarga.'),
 'Beasiswa ikut naik jenjang':('a','Beasiswa yang masih berlaku ikut tersalin saat siswa didaftarkan ke jenjang berikutnya.'),
 'Proses persetujuan':('a','Pengajuan oleh TU atau orang tua, disetujui atau ditolak Kepala Sekolah.'),
 'Besaran potongan':('a','Potongan bisa dalam rupiah atau persen, untuk SPP maupun biaya lain.'),
 'Masa berlaku':('a','Tanggal mulai dan tanggal berakhir; tercatat per tahun ajaran.'),
 'Riwayat beasiswa':('a','Semua catatan beasiswa per tahun ajaran, termasuk yang sudah berhenti.'),
 'Laporan ke yayasan':('a','Sudah berjalan lewat Dashboard Yayasan di versi multi-unit.'),
 'Unduh laporan':('a','Ekspor Excel dan cetak/simpan PDF dari browser.'),
 'Kwitansi otomatis':('a','Kwitansi bisa dicetak atau disimpan sebagai gambar.'),
 'Pengaturan hak akses':('a','Menu per jabatan diatur di Manajemen Hak Akses.'),
 'Kartu SPP siswa':('a','Kartu 12 bulan dengan tanggal bayar; bisa dicetak atau dikirim sebagai gambar.'),
 'Daftar siswa wajib lunas':('a','Rekap Tunggakan > Wajib Lunas: per rombel, siap cetak dengan kolom paraf.'),
 'Pengingat lewat WhatsApp':('s','Tombol Kirim WA dengan rincian tagihan per keluarga; pengiriman terjadwal otomatis belum.'),
 'Tagihan keluarga':('s','Tagihan semua anak (lintas unit) tampil dan dicetak bersama; pembayaran tetap dicatat per sekolah.'),
 'Tabungan siswa':('a','Menu Tabungan Siswa: setor, tarik, saldo per siswa, dan buku tabungan yang bisa dicetak.'),
 'Biaya kegiatan per kelas':('a','Tagihan & Biaya > Kegiatan & Layanan: biaya ditagihkan hanya ke siswa peserta, bisa disaring per kelas/rombel.'),
 'Biaya layanan pilihan':('a','Tarif tipe Layanan Bulanan (catering, antar-jemput) ditagih per bulan ke pelanggan saja.'),
 'Anggaran & realisasi':('a','Laporan Keuangan > Anggaran: rencana per kategori dibanding pemasukan/pengeluaran tahun ajaran.'),
 'Laporan wali kelas':('a','Rekap Tunggakan > Wali Kelas: ringkasan per rombel dan rincian siswa.'),
}
groups=[]
for no,jud,desc,ico,rows in S: groups.append((no,jud,ico,[(f'{no}.{i+1}',)+r for i,r in enumerate(rows)]))
for no,jud,ico,G in [('4','Data Keuangan','💰',K),('5','Beasiswa','🎓',B)]:
    rr=[]
    for p,sj,rows in G: rr+= [(f'{no}{p}.{i+1}',)+r for i,r in enumerate(rows)]
    groups.append((no,jud,ico,rr))
DB={'a':'<span class="b a">✓ Ada</span>','s':'<span class="b s">◐ Sebagian</span>','n':'<span class="b n">— Belum</span>'}
NB={'a':'<span class="b a">✓ Sama</span>','s':'<span class="b s2">↑ Disempurnakan</span>','n':'<span class="b nw">★ Fitur baru</span>'}
cnt={'a':0,'s':0,'n':0}; secs=''; summ=''
for no,jud,ico,rows in groups:
    c={'a':0,'s':0,'n':0}; trs=''
    for num,f,d,st in rows:
        k,note=OV.get(f,('a' if st==T else 'n',''))
        if not note: note='Sudah dapat dipakai di demo.' if k=='a' else 'Ditambahkan pada versi terbaru.'
        c[k]+=1; cnt[k]+=1
        trs+=f'<tr class="{k}"><td class="no"><span>{num}</span></td><td class="f">{f}</td><td class="c">{DB[k]}</td><td class="c">{NB[k]}</td><td class="k">{note}</td></tr>'
    summ+=f'<tr><td><b>{no}</b> {ico} {jud}</td><td class="c">{c["a"]}</td><td class="c">{c["s"]}</td><td class="c">{c["n"]}</td><td class="c"><b>{len(rows)}</b></td><td><div class="bar"><i style="width:{c["a"]/len(rows)*100}%"></i><u style="width:{c["s"]/len(rows)*100}%"></u></div></td></tr>'
    secs+=f'<section><div class="sh"><div class="num">{no}</div><h2>{jud}</h2><div class="m">{c["a"]} ada · {c["s"]} sebagian · {c["n"]} baru</div><div class="ico">{ico}</div></div><table><thead><tr><th class="no">No</th><th class="f">Fitur</th><th class="c">Versi Demo</th><th class="c">Versi Terbaru</th><th>Keterangan</th></tr></thead><tbody>{trs}</tbody></table></section>'
tot=sum(cnt.values())
summ+=f'<tr class="tot"><td>Total</td><td class="c">{cnt["a"]}</td><td class="c">{cnt["s"]}</td><td class="c">{cnt["n"]}</td><td class="c">{tot}</td><td></td></tr>'
EXTRA=[('Dashboard Yayasan','Rekap seluruh unit: siswa, pemasukan, tunggakan per sekolah.'),('Pindah unit & akun per unit','Admin yayasan bisa masuk ke TK/SD/SMP/SMA; admin sekolah hanya melihat unitnya.'),('Profil yayasan','Nama, logo, dan identitas yayasan.'),('Cek Data & Sistem','Memeriksa NISN kosong/kembar dan kejanggalan data keuangan.'),('Portofolio siswa & guru','Ringkasan profil yang bisa dicetak.'),('Pengaturan koneksi Google Sheets','Sambungkan database sekolah tanpa ubah kode.'),('Tur aplikasi & panduan PDF','Panduan langkah demi langkah untuk pengguna baru.'),('Isi data contoh','Satu tombol untuk mengisi data demo, cocok untuk presentasi.')]
extra=''.join(f'<li><b>{a}</b><span>{b}</span></li>' for a,b in EXTRA)

css='''@page{size:A4;margin:14mm 14mm 16mm}*{box-sizing:border-box}body{font-family:Inter,"Segoe UI",sans-serif;color:#1f2a22;font-size:9.4pt;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hero{background:#123D22;color:#fff;border-radius:5mm;padding:9mm 10mm;position:relative;overflow:hidden}.hero:before{content:"";position:absolute;right:-25mm;top:-30mm;width:80mm;height:80mm;border-radius:50%;background:#1C7A3C;opacity:.6}
.hero *{position:relative}.hero .t{color:#F0B429;font-weight:800;letter-spacing:.12em;font-size:8.5pt}.hero h1{margin:2mm 0 2mm;font-size:24pt;line-height:1.1}.hero h1 span{color:#F0B429}.hero p{margin:0;opacity:.9;font-size:10pt;max-width:140mm}
.vs{display:grid;grid-template-columns:1fr auto 1fr;gap:4mm;align-items:stretch;margin:5mm 0 3mm}.vs>div{border:1px solid #d5e2d8;border-radius:4mm;padding:4.5mm 5mm}.vs .x{border:none;display:grid;place-items:center;font-weight:900;color:#B9790E;font-size:15pt;padding:0}
.vs h3{margin:0 0 1mm;font-size:12pt;color:#123D22}.vs small{color:#5b6b60}.vs .big{font-size:26pt;font-weight:900;color:#1C7A3C;line-height:1;margin-top:3mm}.vs .big em{font-size:10pt;font-style:normal;color:#5b6b60;font-weight:600}
.vs .r{background:#EEF6F0}
h2.s{font-size:13pt;color:#123D22;margin:4mm 0 2mm}
table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #d5e2d8;border-radius:3mm;overflow:hidden}
thead th{background:#123D22;color:#fff;text-align:left;padding:2.4mm 2.6mm;font-size:8.5pt}tbody td{padding:1.55mm 2.6mm;border-top:1px solid #e4ece6;vertical-align:middle}tr{page-break-inside:avoid}
tbody tr:nth-child(even) td{background:#F8FBF8}.c{text-align:center}
.sum td{font-size:9.6pt}.sum tr.tot td{background:#123D22!important;color:#F0B429;font-weight:800}
.bar{height:3mm;background:#F3E3E0;border-radius:2mm;overflow:hidden;display:flex;width:32mm}.bar i{background:#1C7A3C}.bar u{background:#F0B429}
.leg{display:flex;flex-wrap:wrap;gap:2mm 5mm;font-size:8.5pt;color:#5b6b60;margin:2mm 0 0}
.extra{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:2.5mm}.extra li{border:1px solid #d5e2d8;border-left:3px solid #1C7A3C;border-radius:2mm;padding:2.5mm 3.5mm}.extra b{display:block;color:#123D22}.extra span{color:#5b6b60;font-size:8.8pt}
section{margin-top:4.5mm}section.first{page-break-before:always;margin-top:0}
.sh{display:flex;align-items:center;gap:4mm;background:#EEF6F0;border-radius:3mm;padding:3mm 5mm;margin-bottom:2.5mm;page-break-after:avoid}.num{width:10mm;height:10mm;border-radius:2.5mm;background:#123D22;color:#F0B429;display:grid;place-items:center;font-weight:900;font-size:14pt}
.sh h2{margin:0;font-size:13.5pt;color:#123D22}.sh .m{font-size:8.5pt;color:#5b6b60;margin-left:2mm}.ico{margin-left:auto;font-size:16pt}
td.no,th.no{width:12mm;text-align:center}td.no span{background:#EEF6F0;border-radius:2mm;padding:.4mm 1.4mm;font-weight:800;font-size:8.2pt;color:#123D22}
td.f,th.f{width:42mm;font-weight:700;color:#123D22}td.c,th.c{width:28mm}td.k{color:#4a5a50;font-size:8.7pt}
.b{display:inline-block;font-size:7.6pt;font-weight:800;padding:.8mm 2.3mm;border-radius:10mm;white-space:nowrap}
.b.a{background:#DDF0E2;color:#1C7A3C}.b.s{background:#FCEFC7;color:#8a5b00}.b.n{background:#EEF0F1;color:#7b858b}.b.s2{background:#E3ECF9;color:#1E4FA0}.b.nw{background:#FBE3DF;color:#C0392B}
tbody tr.s td{background:#E8F0FB!important}tbody tr.s td.no{box-shadow:inset 3px 0 0 #1E4FA0}
tbody tr.n td{background:#FDECEA!important}tbody tr.n td.no{box-shadow:inset 3px 0 0 #C0392B}
.rowleg{display:inline-block;width:9mm;height:3.2mm;border-radius:1mm;vertical-align:middle;margin-right:1.5mm}
.end{margin-top:6mm;background:#FFF7E0;border-left:3px solid #F0B429;border-radius:2mm;padding:3.5mm 4.5mm;font-size:9.3pt;page-break-inside:avoid}
'''
html=f'''<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Perbandingan Versi Demo vs Fitur Terbaru - Unit SD</title><style>{css}</style></head><body>
<div class="hero"><div class="t">APLIKASI SPP YAYASAN · UNIT SD</div><h1>Versi Demo <span>vs</span> Fitur Terbaru</h1><p>Perbandingan aplikasi demo yang sudah berjalan dengan rancangan fitur terbaru Unit SD. Status demo diperiksa langsung dari kode aplikasi demo.</p></div>
<div class="vs"><div><h3>Versi Demo</h3><small>yang sudah bisa dicoba sekarang</small><div class="big">{cnt["a"]}<em> / {tot} fitur ada</em></div><small>+ {cnt["s"]} fitur sebagian</small></div><div class="x">VS</div><div class="r"><h3>Versi Terbaru</h3><small>rancangan lengkap Unit SD</small><div class="big">{tot}<em> fitur</em></div><small>{cnt["s"]} disempurnakan · {cnt["n"]} fitur baru</small></div></div>
<h2 class="s">Ringkasan per bagian</h2>
<table class="sum"><thead><tr><th>Bagian</th><th class="c">✓ Ada di demo</th><th class="c">◐ Sebagian</th><th class="c">★ Baru</th><th class="c">Total</th><th>Kesiapan demo</th></tr></thead><tbody>{summ}</tbody></table>
<div class="leg"><span><span class="b a">✓ Ada</span> sudah bisa dipakai di demo</span><span><span class="b s">◐ Sebagian</span> ada, tapi belum selengkap rancangan</span><span><span class="b n">— Belum</span> belum ada di demo</span><span><span class="b nw">★ Fitur baru</span> hanya di versi terbaru</span></div><div class="leg"><span><span class="rowleg" style="background:#E8F0FB;box-shadow:inset 3px 0 0 #1E4FA0"></span>baris biru = disempurnakan</span><span><span class="rowleg" style="background:#FDECEA;box-shadow:inset 3px 0 0 #C0392B"></span>baris merah muda = fitur baru</span><span><span class="rowleg" style="background:#fff;border:1px solid #d5e2d8"></span>baris putih = sama dengan demo</span></div>
<h2 class="s">Sudah ada di demo, di luar daftar 5 bagian</h2>
<ul class="extra">{extra}</ul>
{secs.replace("<section>","<section class=\"first\">",1)}
<div class="end"><b>Kesimpulan:</b> fondasi Unit SD (data siswa, guru, keuangan, dan laporan) sudah matang di versi demo. Sisi orang tua, beasiswa lanjutan, penghubung antar-unit yayasan, dan keuangan tambahan sudah berjalan; yang tersisa adalah pengingat WhatsApp terjadwal otomatis dan pembayaran tagihan keluarga sekaligus lintas unit.</div>
</body></html>'''
open('comp.html','w',encoding='utf-8').write(html); print(cnt)
