# Diagram SVG untuk PDF rincian fitur SD
G='#123D22'; G2='#1C7A3C'; GOLD='#F0B429'; SOFT='#EEF6F0'; LINE='#8a978e'; RED='#C0392B'
UC={'TK':'#E07B24','SD':'#C0392B','SMP':'#1E4FA0','SMA':'#5F6B73'}
def esc(t): return t.replace('&','&amp;')
def box(x,y,w,h,title,sub='',fill='#fff',stroke='#cfdcd2',tc=G,sc='#5b6b60',r=10,sw=1.2,ts=13,ss=10.5,bold=True,num=None,numfill=G):
    s=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
    lines=[title]+([sub] if sub else [])
    cy=y+h/2-(8 if sub else 0)
    tx=x+w/2
    if num is not None:
        s+=f'<circle cx="{x+16}" cy="{y+h/2}" r="10" fill="{numfill}"/><text x="{x+16}" y="{y+h/2+4}" text-anchor="middle" font-size="10.5" font-weight="800" fill="{GOLD if numfill==G else "#fff"}">{num}</text>'
        tx=x+30+(w-30)/2
    s+=f'<text x="{tx}" y="{cy+4.5}" text-anchor="middle" font-size="{ts}" font-weight="{800 if bold else 600}" fill="{tc}">{esc(title)}</text>'
    if sub:
        for i,l in enumerate(sub.split('\n')):
            s+=f'<text x="{tx}" y="{cy+20+i*13}" text-anchor="middle" font-size="{ss}" fill="{sc}">{esc(l)}</text>'
    return s
def arrow(pts,color=LINE,w=1.6,dash=None,head=True):
    d='M'+' L'.join(f'{x} {y}' for x,y in pts)
    da=f' stroke-dasharray="{dash}"' if dash else ''
    mk=' marker-end="url(#ah)"' if head else ''
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}"{da}{mk} stroke-linejoin="round"/>'
def svg(w,h,body):
    return f'<svg viewBox="0 0 {w} {h}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Segoe UI, Arial, sans-serif"><defs><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="context-stroke"/></marker></defs>{body}</svg>'
def label(x,y,t,size=10,color='#5b6b60',anchor='middle',weight=600):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-size="{size}" font-weight="{weight}" fill="{color}">{esc(t)}</text>'

# ---------- 1. STRUKTUR ----------
def struktur():
    b=''
    b+=box(150,10,400,70,'APLIKASI SPP YAYASAN','Admin Yayasan · Dashboard Yayasan · Master Siswa\nAkun & Hak Akses · Laporan Konsolidasi',fill=G,stroke=G,tc=GOLD,sc='#d7e8dc',ts=16)
    xs=[20,190,360,530]; names=['TK','SD','SMP','SMA']
    for x,n in zip(xs,names):
        cx=x+75
        b+=arrow([(350,80),(350,100),(cx,100),(cx,126)],color=G2,w=1.6)
    for x,n in zip(xs,names):
        hl=n=='SD'
        b+=box(x,128,150,62,f'Unit {n}','dibahas di dokumen ini' if hl else 'fitur serupa Unit SD',fill=UC[n] if hl else '#fff',stroke=UC[n],tc='#fff' if hl else UC[n],sc='#fde3df' if hl else '#7b877f',sw=2.4 if hl else 1.6,ts=14)
    # modules from SD
    mods=[('1','Data Siswa'),('2','Data Guru'),('3','Data Orang Tua'),('4','Data Keuangan'),('5','Beasiswa')]
    b+=f'<rect x="20" y="222" width="660" height="128" rx="14" fill="#FBF3F2" stroke="{RED}" stroke-width="1.2" stroke-dasharray="5 4"/>'
    b+=label(36,242,'ISI UNIT SD',10.5,RED,'start',800)
    b+=arrow([(265,190),(265,222)],color=RED,w=1.6,head=False)
    mx=[34,164,294,424,554]
    for x,(n,t) in zip(mx,mods):
        b+=box(x,256,118,52,t,'',fill='#fff',stroke='#e7c3bd',ts=10.8,num=n,numfill=G)
    b+=label(350,334,'Setiap modul diuraikan pada tabel fitur 1 – 5 di halaman berikutnya',10,'#7b877f')
    # data + rekap
    b+=box(150,378,190,58,'Google Sheets Unit SD','Data Induk + Keuangan',fill=SOFT,stroke='#c5dccb',ts=12)
    b+=box(380,378,190,58,'Rekap ke Yayasan','otomatis, tanpa kirim manual',fill=SOFT,stroke='#c5dccb',ts=12)
    b+=arrow([(245,350),(245,376)],color=G2)
    b+=arrow([(340,407),(378,407)],color=G2)
    b+=arrow([(570,407),(693,407),(693,45),(552,45)],color=G2,dash='6 4')
    b+=label(475,452,'↑ dilaporkan ke Aplikasi Yayasan',9.5,G2,'middle',700)
    return svg(700,462,b)

# ---------- 2. WORKFLOW ----------
def nbox(x,y,w,h,num,t,sub,col,fill='#fff',ts=11,ss=9.2,stroke='#cfdcd2'):
    b=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9" fill="{fill}" stroke="{stroke}" stroke-width="1.2"/>'
    b+=f'<circle cx="{x+12}" cy="{y}" r="10" fill="{col}" stroke="#fff" stroke-width="2"/><text x="{x+12}" y="{y+3.8}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff">{num}</text>'
    b+=label(x+w/2,y+h/2+(-2 if sub else 4),t,ts,G,'middle',800)
    if sub: b+=label(x+w/2,y+h/2+13,sub,ss,'#5b6b60','middle',500)
    return b
def bar(y,txt,sub,col):
    return f'<rect x="0" y="{y}" width="700" height="28" rx="8" fill="{col}"/>'+label(14,y+18.5,txt,11.5,'#fff','start',800)+label(686,y+18.5,sub,9.5,'#e8f1ea','end',600)
def workflow():
    b=''
    A=[('1','Profil sekolah','& tahun ajaran'),('2','Kelas & rombel','& wali kelas'),('3','Data siswa','& orang tua'),('4','Tarif biaya','SPP & biaya lain'),('5','Beasiswa','penerima & potongan')]
    b+=bar(0,'A.  PERSIAPAN AWAL','sekali setiap awal tahun ajaran',G)
    w=124; gap=20; y=46
    for i,(n,t,sub) in enumerate(A):
        x=i*(w+gap); b+=nbox(x,y,w,54,n,t,sub,G)
        if i<4: b+=arrow([(x+w,y+27),(x+w+gap-2,y+27)],color=G)
    b+=arrow([(350,100),(350,122)],color=G2,w=1.8)
    # B row
    b+=bar(126,'B.  SIKLUS BULANAN','diulang setiap bulan',G2)
    y=172; w=104; g=14
    xs=[0,118,236]
    Bx=[('6','Terbitkan','tagihan bulan ini'),('7','Orang tua','membayar'),('8','Catat bayar','+ kwitansi')]
    for x,(n,t,sub) in zip(xs,Bx):
        b+=nbox(x,y,w,54,n,t,sub,G2)
    b+=arrow([(104,y+27),(116,y+27)],color=G2); b+=arrow([(222,y+27),(234,y+27)],color=G2)
    # decision
    dx=354; dcx=dx+55
    b+=f'<polygon points="{dcx},{y-4} {dcx+55},{y+27} {dcx},{y+58} {dcx-55},{y+27}" fill="#FFF7E0" stroke="{GOLD}" stroke-width="1.6"/>'
    b+=label(dcx,y+25,'Lunas?',11,G,'middle',800)+label(dcx,y+38,'cek tunggakan',8.5,'#7b5a10','middle',600)
    b+=arrow([(340,y+27),(352,y+27)],color=G2)
    x9=478; x10=596
    b+=nbox(x9,y,w,54,'9','Laporan','bulanan',G2)
    b+=nbox(x10,y,w,54,'10','Rekap ke','Yayasan',G2,fill=SOFT)
    b+=arrow([(dcx+55,y+27),(x9-2,y+27)],color=G2); b+=label(dcx+62,y+19,'Ya',9,G2,'middle',800)
    b+=arrow([(x9+w,y+27),(x10-2,y+27)],color=G2)
    # tidak -> pengingat -> back to 7
    py=y+82
    b+=arrow([(dcx,y+58),(dcx,py-2)],color=RED); b+=label(dcx+6,y+72,'Tidak',9.5,RED,'start',800)
    b+=f'<rect x="{dcx-62}" y="{py}" width="124" height="40" rx="9" fill="#FBE9E7" stroke="#e7b3ab" stroke-width="1.2"/>'
    b+=label(dcx,py+17,'✦ Pengingat WhatsApp',9.8,RED,'middle',800)+label(dcx,py+31,'ke orang tua',9,'#8a3a2e','middle',500)
    b+=arrow([(dcx-62,py+20),(170,py+20),(170,y+56)],color=RED)
    # loop bulan berikutnya
    ly=py+60
    b+=arrow([(x10+52,y+54),(x10+52,ly),(52,ly),(52,y+56)],color=G2,dash='5 4',w=1.4)
    b+=label(300,ly+14,'↻ kembali ke langkah 6 pada bulan berikutnya',9.5,G2,'middle',700)
    # to C
    cy=ly+30
    b+=arrow([(350,ly+18),(350,cy-2)],color='#B9790E',w=1.8)
    b+=bar(cy,'C.  AKHIR TAHUN AJARAN','tutup tahun & siapkan tahun berikutnya','#B9790E')
    C=[('11','Kenaikan kelas','kelas 1–5 naik sekaligus'),('12','Kelulusan kelas 6','✦ lanjut ke SMP yayasan'),('13','Laporan tahunan','laba rugi, neraca, arus kas'),('14','Tahun ajaran baru','kembali ke tahap A')]
    w=160; gap=20; y=cy+46
    for i,(n,t,sub) in enumerate(C):
        x=i*(w+gap); b+=nbox(x,y,w,54,n,t,sub,'#B9790E')
        if i<3: b+=arrow([(x+w,y+27),(x+w+gap-2,y+27)],color='#B9790E')
    return svg(700,y+62,b)

# ---------- 3. SWIMLANE PEMBAYARAN ----------
def swim():
    lanes=[('Orang Tua','#FDF0E4','#E07B24'),('Kasir / Bendahara','#FBE9E7',RED),('Aplikasi','#EEF6F0',G2),('Yayasan','#EEF1F3','#5F6B73')]
    b=''; LH=86; top=4; lw=100
    for i,(n,bg,c) in enumerate(lanes):
        y=top+i*LH
        b+=f'<rect x="0" y="{y}" width="700" height="{LH-6}" rx="8" fill="{bg}"/><rect x="0" y="{y}" width="{lw}" height="{LH-6}" rx="8" fill="{c}"/>'
        parts=n.split(' / ')
        for j,pt in enumerate(parts):
            b+=label(lw/2,y+(LH-6)/2+4+(j-(len(parts)-1)/2)*14,pt+(' /' if j<len(parts)-1 else ''),11,'#fff','middle',800)
    W=88; H=52; X0=110; DX=98
    items={}
    def B(k,col,lane,t,sub,dev=False):
        x=X0+col*DX; y=top+lane*LH+14
        items[k]=(x,y)
        return box(x,y,W,H,t,sub,fill='#fff',stroke='#e3b04b' if dev else '#cfdcd2',ts=10,ss=8.6,sw=1.6 if dev else 1.1)
    b+=B('a',0,0,'Terima tagihan','✦ pengingat WA',True)
    b+=B('b',1,0,'Bayar','tunai / transfer')
    b+=B('c',2,1,'Cari siswa','nama / NISN')
    b+=B('d',3,1,'Catat','pembayaran')
    b+=B('e',4,2,'Hitung sisa','& tunggakan')
    b+=B('f',5,2,'Buat kwitansi','cetak / gambar')
    b+=B('g',5,0,'Terima kwitansi','bukti bayar')
    b+=B('h',5,3,'Dashboard','terupdate')
    R=lambda k:(items[k][0]+W,items[k][1]+H/2); L=lambda k:(items[k][0],items[k][1]+H/2)
    T=lambda k:(items[k][0]+W/2,items[k][1]); Bo=lambda k:(items[k][0]+W/2,items[k][1]+H)
    A=lambda pts:arrow(pts,color='#6f7d74',w=1.5)
    b+=A([R('a'),(L('b')[0]-2,L('b')[1])])
    b+=A([R('b'),(R('b')[0]+3,R('b')[1]),(R('b')[0]+3,L('c')[1]),(L('c')[0]-2,L('c')[1])])
    b+=A([R('c'),(L('d')[0]-2,L('d')[1])])
    b+=A([R('d'),(R('d')[0]+3,R('d')[1]),(R('d')[0]+3,L('e')[1]),(L('e')[0]-2,L('e')[1])])
    b+=A([R('e'),(L('f')[0]-2,L('f')[1])])
    b+=A([T('f'),(Bo('g')[0],Bo('g')[1]+2)])
    b+=A([Bo('f'),(T('h')[0],T('h')[1]-2)])
    return svg(700,top+4*LH,b)
