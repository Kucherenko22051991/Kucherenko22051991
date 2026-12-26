from eng import *
WHITE=(245,245,250)
def heads(a,b,sub,col): return [(a,250,92,FB,WHITE)]+([(b,352,92,FB,WHITE)] if b else [])+[(sub,445 if b else 350,42,FS,col)]
def cues(t): return win(t,4.6,7.4,.45)-win(t,7.5,10.3,.45)      # +1: near side is z>0, -1: mirrored depth
def flow(t,im,H1,q,capA,capB,end,col):
    im=puttext(im,H1); 
    for s,k,z,c in ((q,1-ss(4.2,4.5,t)+ss(14.7,15,t),62,WHITE),(capA,win(t,4.7,7.35,.2),74,col),(capB,win(t,7.6,10.25,.2),74,col),(end,win(t,10.5,14.7,.25),58,WHITE)): im=puttext(im,[(s,1520,z,FB,c)],float(k))
    return im
def tri(fn,H1,q,A,B,end,col,bg,seed=0):
    BG=backdrop(bg,seed)
    def fr(t):
        im=BG.copy(); fn(im,t,cues(t)); return flow(t,tone(bloom(im)),H1,q,A,B,end,col)
    return fr
GOLD=[(0,(1,.98,.72)),(.35,(1,.72,.18)),(.7,(1,.36,.05)),(1,(.95,.12,.03))]
def even(P):   # evens out doubled-up mesh patches
    from scipy.spatial import cKDTree
    d=cKDTree(P).query(P,k=9,workers=1)[0][:,-1]**2; return np.clip(d/np.median(d),.02,1.3).astype('f4')
def trex():
    A=np.load('38007d94.npy',mmap_mode='r')[:,:240000]; S=283; cl=Cloud(240000,1); cl.br=cl.br*even(A[0]); cr=Cloud(240000,1); cr.br=cl.br; h=A[0][:,2]; C=lerpc(GOLD,1-(h+.06)/1.43)
    dust=np.random.default_rng(3); n=26000; a=dust.random(n)*TAU; R=np.sqrt(dust.uniform(.75,1.2,n))*470; rng_=np.stack([R*np.cos(a),dust.normal(0,3,n),R*np.sin(a)],1); c2=Cloud(n,8); CR=lerpc([(0,(1,.75,.25)),(1,(1,.2,.03))],(R/470-.86)/.24)
    def f(im,t,cue):
        k=(t/DUR*140*1.7142857)%120; i=int(k); u=k-i; P=A[i]*(1-u)+A[(i+1)%120]*u; Q=np.stack([P[:,0]-.05,-(P[:,2]-.0)-.06,P[:,1]-.09],1)*S
        th=TAU*3*t/DUR; Q=rotx(roty(Q,th),0.0); cl.draw(im,Q,C,t,.75,cue,150,cy=1130); cr.draw(im,Q*[1,-.8,1]+[0,14,0],C,t,.10,cue,150,cy=1130)
        c2.draw(im,rotx(roty(rng_,th),0),CR,t,.6,cue,150,cy=1130)
    # front (z>0) point: x' = z sin th -> moves right first => seen from above counterclockwise; mirrored depth => clockwise
    return tri(f,heads('WHICH WAY IS','THE T-REX TURNING?','Look closely. Then look again.',(255,190,70)),'LEFT OR RIGHT?','COUNTERCLOCKWISE','CLOCKWISE','SAME SPIN. YOUR BRAIN CHOSE.',(255,190,70),(1,.5,.12))
def ghostpts(n,rg,r=1.):   # classic ghost body: dome + skirt with wavy hem, plus eyes returned separately
    u=rg.random(n); a=rg.random(n)*TAU; dome=u<.42; z=np.where(dome,rg.random(n),0); rad=np.where(dome,np.sqrt(1-z*z),1); y=np.where(dome,-z,rg.random(n)*(1.25+.18*np.cos(6*a))); return np.stack([rad*np.cos(a),y,rad*np.sin(a)],1)*r
def ghosts():
    rg=np.random.default_rng(2); T=[(-300,300,5,.0),(0,425,8,.2),(300,300,5,.5)]; n=14000; G=[];B=[]; r0=74
    for y,R0,m,p in T:
        for i in range(m): G.append(ghostpts(n,rg,r0)); B.append((y,R0,i*TAU/m+p,len(B)))
    D=np.concatenate(G); B=np.repeat(np.array(B),n,0); cl=Cloud(len(D),3)
    hue=np.array([(.55,.85,1),(.8,.65,1),(1,.55,.85),(1,.75,.6),(.95,.95,.7),(.6,1,.8),(.5,.95,1),(.65,.75,1)],'f4'); C=(hue[B[:,3].astype(int)%8]*np.clip(1.25-.004*(D[:,1:2]+r0),.5,1.2)).astype('f4')
    k=110000; v=rg.normal(size=(k,3)); v/=np.linalg.norm(v,axis=1,keepdims=True); moon=v*235; c2=Cloud(k,4); CM=lerpc([(0,(.35,.4,1)),(.5,(.75,.6,1)),(1,(1,.85,1))],(1-v[:,1])/2)
    o=50000; aa=rg.random(o)*TAU; w=rg.integers(0,3,o); rr=np.array([t[1] for t in T])[w]; orb=np.stack([rr*np.cos(aa),np.array([t[0] for t in T])[w]+rg.normal(0,2,o),rr*np.sin(aa)],1); c3=Cloud(o,5); CO=np.tile(np.array([.45,.4,1],'f4'),(o,1))
    def f(im,t,cue):
        th=TAU*3*t/DUR; a=B[:,2]+th; X=D.copy(); X[:,0]+=B[:,1]*np.cos(a); X[:,2]+=B[:,1]*np.sin(a); X[:,1]+=B[:,0]+np.sin(TAU*6*t/DUR+B[:,3]*2.1)*20
        cl.draw(im,X,C,t,.7,cue,170,cy=960); c2.draw(im,moon,CM,t,.5,0,170,cy=960); c3.draw(im,orb,CO,t,.3,cue,170,cy=960)
    return tri(f,heads('WHICH WAY DO','THE GHOSTS FLY?','18 ghosts. 1 moon. 2 answers.',(170,190,255)),'LEFT OR RIGHT?','CLOCKWISE','COUNTERCLOCKWISE','SAME ORBIT. YOUR BRAIN CHOSE.',(170,190,255),(.35,.3,1),2)
def ptera():
    A=np.load('09f6b1ff.npy',mmap_mode='r')[:,:230000]; cl=Cloud(230000,6); cl.br=(cl.br*even(A[0])*(.35+.65*ss(.12,.45,np.abs(A[0][:,0]-.13)))).astype('f4'); S=262; e=cl.br; cu=Cloud(90000,31); cd=Cloud(90000,32); cu.br=(cu.br*even(A[0])[:90000]*(.35+.65*ss(.12,.45,np.abs(A[0][:90000,0]-.13)))).astype('f4'); cd.br=(cd.br*even(A[0])[90000:180000]*(.35+.65*ss(.12,.45,np.abs(A[0][90000:180000,0]-.13)))).astype('f4'); C0=A[0]; C=lerpc([(0,(1,.8,.35)),(.12,(1,.85,.5)),(.3,(.4,1,.85)),(.65,(.05,.6,1)),(1,(.35,.12,1))],np.abs(C0[:,0]-.13)/1.9)
    def f(im,t,cue):
        k=(t/DUR*240)%120; i=int(k); u=k-i; P=A[i]*(1-u)+A[(i+1)%120]*u; Q=np.stack([P[:,0]-.13,-(P[:,2]-1.6),-(P[:,1])],1)*S
        Z=rotx(Q,TAU*3*t/DUR); cl.draw(im,Z,C,t,.5,cue,110,cy=975); [c.draw(im,Z[a:a+90000]*.62+[0,y,0],C[a:a+90000],t,.42,cue,68,cy=975) for c,a,y in ((cu,0,-315),(cd,90000,315))]
    return tri(f,heads('ARE THEY DIVING','AT YOU OR AWAY?','3 pteranodons. 2 ways to see them.',(110,235,235)),'TOWARD OR AWAY?','AWAY FROM YOU','TOWARD YOU','SAME LOOP. YOUR BRAIN CHOSE.',(110,235,235),(.05,.5,.9),3)
def saturn():
    rg=np.random.default_rng(4); n=120000; v=rg.normal(size=(n,3)); v/=np.linalg.norm(v,axis=1,keepdims=True); pl=v*195; band=.5+.5*np.sin(v[:,1]*11)+.25*np.sin(v[:,1]*27); CP=lerpc([(0,(1,.25,.45)),(.6,(1,.55,.35)),(1.3,(1,.9,.65))],band); c1=Cloud(n,7)
    m=190000; R=rg.uniform(265,470,m); g=(np.abs(R-392)<9)|(np.abs(R-300)<4); R=np.where(g,rg.uniform(405,470,m),R); a=rg.random(m)*TAU; CR=lerpc([(265,(1,.35,.5)),(330,(1,.75,.4)),(385,(1,.95,.8)),(405,(.75,.5,1)),(470,(.35,.3,1))],R); c2=Cloud(m,8); sp=1.4-.6*np.sin(R/3.1)**2*(R<385)
    sect=.45+1.5*np.exp(-((1-np.cos(a*3+R*.012))/.35)); Y=rg.normal(0,1.5,m)
    def f(im,t,cue):
        tilt=TAU/4*.0+.66; ro=math.sin(TAU*3*t/DUR)*.16; p=TAU*3*t/DUR/3*3
        P=np.stack([R*np.cos(a+p),Y,R*np.sin(a+p)],1); Q=rotz(rotx(P,tilt),ro); c2.br=c2.br if hasattr(c2,'_b') else c2.br*(sect*sp).astype('f4'); c2._b=1
        c2.draw(im,Q,CR,t,.75,cue,120,cy=985); c1.draw(im,rotz(rotx(roty(pl,p),tilt),ro),CP,t,.62,cue*.0,120,cy=985)
    return tri(f,heads('ARE YOU ABOVE','OR BELOW SATURN?','Pick one. Then flip it.',(255,190,130)),'ABOVE OR BELOW?','SEEN FROM BELOW','SEEN FROM ABOVE','SAME RINGS. YOUR BRAIN CHOSE.',(255,190,130),(.9,.3,.5),5)
def hourglass():
    rg=np.random.default_rng(6); n=150000; y=rg.uniform(-1,1,n); r=lambda y:.045+.40*np.abs(np.sin(np.clip(np.abs(y)*1.08,0,1)*math.pi/1.7))**1.25; w=r(y); keep=rg.random(n)<(.25+w/.45*.75); y=y[keep]; w=w[keep]; a=rg.random(len(y))*TAU; gl=np.stack([w*np.cos(a),y*.86,w*np.sin(a)],1)*430; CG=lerpc([(0,(.7,1,.95)),(1,(.1,.75,.75))],np.abs(y)); c1=Cloud(len(y),9)
    m=46000; a=rg.random(m)*TAU; q=np.sqrt(rg.random(m))*.47; e=rg.random(m)<.35; q=np.where(e,.47,q); side=rg.integers(0,2,m)*2-1; cap=np.stack([q*np.cos(a),side*(.875+np.where(e,rg.uniform(0,.06,m),rg.integers(0,2,m)*.06)),q*np.sin(a)],1)*430; CC=lerpc([(0,(1,.75,.25)),(1,(1,.9,.55))],rg.random(m)); c2=Cloud(m,10)
    k=70000; u0=rg.random(k); a3=rg.random(k)*TAU; q3=np.sqrt(rg.random(k)); lane=rg.integers(1,4,k); c3=Cloud(k,11); CS=lerpc([(0,(1,.85,.35)),(1,(1,.4,.75))],rg.random(k))
    def f(im,t,cue):
        th=TAU*3*t/DUR; y=((u0+lane*t/DUR*2)%1)*1.6-.8; w=r(y)*.72*q3; S=np.stack([w*np.cos(a3),y*.86,w*np.sin(a3)],1)*430
        for c,P,C,b in ((c1,gl,CG,.62),(c2,cap,CC,.8),(c3,S,CS,.5)): c.draw(im,rotx(P,th),C,t,b,cue,110,cy=985)
    return tri(f,heads('DOES IT FALL','TOWARD YOU OR AWAY?','Time has two directions here.',(255,205,110)),'TOWARD OR AWAY?','AWAY FROM YOU','TOWARD YOU','SAME TUMBLE. YOUR BRAIN CHOSE.',(255,205,110),(.1,.7,.65),6)
def cube():
    rg=np.random.default_rng(7); E=[]
    for ax in range(3):
        for s in (-1,1):
            for q in (-1,1): E.append((ax,s,q))
    def wire(n,sz):
        e=rg.integers(0,12,n); P=np.empty((n,3)); u=rg.uniform(-1,1,n)
        for i,(ax,s,q) in enumerate(E): m=e==i; o=[k for k in range(3) if k!=ax]; P[m,ax]=u[m]; P[m,o[0]]=s; P[m,o[1]]=q
        return (P+rg.normal(0,.011,(n,3))*1/ (sz/290))*sz
    A=wire(120000,290); B=wire(60000,130); fa=rg.integers(0,6,70000); q=rg.integers(-6,7,(70000,2))/6*.999; ln=rg.random(70000)<.5; q[ln,0]=rg.uniform(-1,1,ln.sum()); q[~ln,1]=rg.uniform(-1,1,(~ln).sum()); F=np.empty((70000,3))
    for i in range(6): m=fa==i; o=[k for k in range(3) if k!=i//2]; F[m,i//2]=i%2*2-1; F[m,o[0]]=q[m,0]; F[m,o[1]]=q[m,1]
    F*=290; L=[]
    for sx in (-1,1):
        for sy in (-1,1):
            for sz in (-1,1): u=rg.uniform(130,290,4500); L.append(np.stack([sx*u,sy*u,sz*u],1)+rg.normal(0,1.6,(4500,3)))
    L=np.concatenate(L); P=np.concatenate([A,B,F,L]); br=np.concatenate([np.full(len(A),1.25),np.full(len(B),1.0),np.full(len(F),.33),np.full(len(L),.6)]); cl=Cloud(len(P),12); cl.br=(cl.br*br).astype('f4')
    C=lerpc([(-500,(1,.1,.75)),(-120,(.75,.3,1)),(150,(.2,.6,1)),(500,(.1,1,.9))],P@np.array([.5,-.8,.35])*1.)
    def f(im,t,cue):
        Q=rotx(roty(P,math.pi/4+math.sin(TAU*3*t/DUR)*.42),.5+.0*math.sin(TAU*t/DUR)); cl.draw(im,Q,C,t,.8,cue,150,cy=985)
    return tri(f,heads('WHICH FACE','IS IN FRONT?','A cube inside a cube.',(200,150,255)),'STARE UNTIL IT FLIPS','SEEN FROM BELOW','SEEN FROM ABOVE','SAME CUBE. YOUR BRAIN CHOSE.',(200,150,255),(.5,.2,1),7)
def ghostface(rg,n,r):
    P=ghostpts(n,rg,r); return P
def quartet():
    """motion quartet: two ghosts swap diagonal corners. Up-down or left-right, both are correct"""
    rg=np.random.default_rng(8); n=60000; G=ghostpts(n,rg,118); G[:,1]-=20; ey=[]
    for sx in (-1,1):
        q=rg.random(9000); a=rg.random(9000)*TAU; ey.append(np.stack([sx*40+np.sqrt(q)*20*np.cos(a),-28+np.sqrt(q)*32*np.sin(a),0*q],1))
    ey=np.concatenate(ey); cl=Cloud(n,13); ce=Cloud(len(ey),14); C=lerpc([(-140,(1,1,1)),(0,(.6,1,.85)),(130,(.1,.9,.6))],G[:,1]); CE=np.tile(np.array([.02,.03,.03],'f4'),(len(ey),1)); BG=backdrop((.05,.8,.5),8); dx,dy=225,225
    H1=heads('UP AND DOWN','OR SIDE TO SIDE?','Two ghosts. You decide how they move.',(130,255,200)); st=.25   # 4 swaps per second
    n2=16000; tr=rg.random(n2); ct=Cloud(n2,15); 
    def f(t):
        im=BG.copy(); v0=(t+.1)/st+1e-6; k=int(v0); ph=k%2; u=v0-k; on=ss(0,.12,u)*(1-ss(.78,.98,u)); pos=[(-dx,-dy),(dx,dy)] if ph==0 else [(dx,-dy),(-dx,dy)]
        a,b=win(t,4.75,7.5,.2),win(t,7.5,10.25,.2)
        for x,y in pos:
            sq=1+.10*math.exp(-u*7); cl.draw(im,G*[1/sq,sq,1]+[x,y,0],C,t,.95*on,cy=985)
        for hint,vert in ((a,1),(b,0)):   # thin rails show one reading at a time
            if hint>0:
                for s in (-1,1):
                    v=(tr*2-1)*dx; L=np.stack([np.full(n2,s*dx) if vert else v,v if vert else np.full(n2,s*dy),0*v],1)+rg.normal(0,1.8,(n2,3)); ct.draw(im,L,np.tile(np.array([.3,1,.7],'f4'),(n2,1)),t,1.2*hint,cy=985)
        c=np.zeros((1,3)); splat(im,np.array([W/2],'f4'),np.array([985],'f4'),np.ones((1,3),'f4'),np.array([260],'f4'),np.array([5.],'f4'))
        im=tone(bloom(im))
        for x,y in pos:
            m=int(W/2+x),int(985+y)
            for sx in (-1,1): e=np.zeros((H,W),'f4'); cv2.ellipse(e,(m[0]+sx*40,m[1]-42),(19,31),0,0,360,1,-1,cv2.LINE_AA); im*=1-e[...,None]*.96*on
        return flow(t,im,H1,'WHAT DO YOU SEE?','UP AND DOWN','SIDE TO SIDE','SAME FRAMES. YOUR BRAIN CHOSE.',(130,255,200))
    return f
def vanish():
    """structure from motion: every single frame is even noise, the animal exists only while things move"""
    A=np.load('afb6b5c7.npy',mmap_mode='r'); lo,hi=A[0].min(0),A[0].max(0); S=800/(hi[1]-lo[1]); ctr=(lo+hi)/2; n=24000; LIFE=12; rg=np.random.default_rng(9); T0,T1=8.0,10.4; H1=heads('PAUSE IT','AND IT DISAPPEARS','Every single frame is just noise.',(255,225,150)); y0,y1=510,1430; cyc=NF-round((T1-T0)*FPS)
    birth=rg.integers(0,LIFE,n); st={}
    def pts(fr):
        t=fr/cyc; k=(t*120*2)%120; i=int(k); u=k-i; P=A[i][:]*(1-u)+A[(i+1)%120][:]*u; Q=np.stack([-(P[:,1]-ctr[1]),-(P[:,2]-ctr[2]),P[:,0]-ctr[0]],1)*S; return roty(Q,math.sin(TAU*t)*.8)+np.array([95*math.cos(TAU*t*2),16*math.sin(TAU*t*12),0])
    def state(fr):
        fr%=cyc
        if st.get('f')==fr: return st['x'],st['y']
        if 'x' in st and st['f']==fr-1: seq=[fr]
        else: st.update(x=np.zeros(n),y=np.zeros(n),i=np.full(n,-1)); seq=range(fr-LIFE,fr+1)
        for g in seq:
            Q=pts(g%cyc); X=Q[:,0]+W/2; Y=Q[:,1]+980; new=(g+birth)%LIFE==0; r=np.random.default_rng(1000+g%cyc); m=int(new.sum()); st['x'][new]=r.random(m)*(W-20)+10; st['y'][new]=r.random(m)*(y1-y0)+y0; z=np.full((H//4+1,W//4+1),-1e9); idm=np.full_like(z,-1,int); o=np.argsort(Q[:,2]); ok=(X[o]>=0)&(X[o]<W)&(Y[o]>=0)&(Y[o]<H); o=o[ok]; idm[(Y[o]/4).astype(int),(X[o]/4).astype(int)]=o; ii=np.full(m,-1); ii=idm[(st['y'][new]/4).astype(int),(st['x'][new]/4).astype(int)]; st['i'][new]=ii; h=st['i']>=0; 
            st['x'][h]=X[st['i'][h]]; st['y'][h]=Y[st['i'][h]]
            sil=cv2.morphologyEx((idm>=0).astype('u1'),cv2.MORPH_CLOSE,np.ones((3,3),'u1'))>0   # dots the body rolls over move to the strip it just uncovered, so density stays flat
            if st.get('sf')==g-1 or st.get('sf',-9)==(g-1)%cyc:
                gy,gx=np.nonzero(st['s']&~sil); cov=np.nonzero(~h&sil[(st['y']/4).astype(int),(st['x']/4).astype(int)])[0]; r.shuffle(cov); den=n*16/((W-20)*(y1-y0)); ng=min(len(cov),r.poisson(den*len(gy)))
                if ng: q=r.integers(0,len(gy),ng); c=cov[:ng]; st['x'][c]=gx[q]*4+r.random(ng)*4; st['y'][c]=gy[q]*4+r.random(ng)*4
                c=cov[ng:]
                if len(c): j=idm[(st['y'][c]/4).astype(int),(st['x'][c]/4).astype(int)]; st['i'][c]=j
            st['s']=sil; st['sf']=g
        st['f']=fr; return st['x'],st['y']
    br=rg.uniform(7,17,n).astype('f4'); sz=rg.uniform(1.5,2.2,n).astype('f4'); C=lerpc(GOLD,rg.random(n)*.55); BG=backdrop((1,.6,.2),9)*.6
    def f(t):
        fr=int(round(t*FPS)); a,b=round(T0*FPS),round(T1*FPS); g=fr if fr<a else a if fr<b else fr-(b-a); x,y=state(g); im=BG.copy(); splat(im,x.astype('f4'),y.astype('f4'),C,br,sz); im=puttext(tone(bloom(im,.5)),H1); p=T0<=t<T1
        q=[('WHAT ANIMAL IS THIS?',1520,66,FB,WHITE)] if t<T0 else [('PAUSED: NOTHING THERE',1520,66,FB,(255,205,90))] if p else [('PLAY: IT IS BACK',1520,66,FB,WHITE)] if t<13.2 else [('PAUSE IT YOURSELF',1520,66,FB,(255,205,90))]
        return puttext(im,q)
    return f
def plain(im,items):
    m=textlayer(items)[0]; sh=cv2.GaussianBlur(m,(0,0),7)[...,None]; return im*(1-.35*sh)*(1-m)+m*.97
def lilac():
    """lilac chaser with 12 soft discs; the green ghost dot is made by the viewer's eyes"""
    y,x=np.mgrid[0:H,0:W].astype('f4'); BGc=np.array([.47,.47,.50],'f4'); cy=985; D=[]
    for i in range(12):
        a=TAU*i/12-TAU/4; d=np.hypot(x-W/2-345*math.cos(a),y-cy-345*math.sin(a)); D.append(np.exp(-(d/50)**2.6)[...,None])
    cr=np.zeros((H,W),'f4'); cv2.line(cr,(W//2-20,cy),(W//2+20,cy),1,5,cv2.LINE_AA); cv2.line(cr,(W//2,cy-20),(W//2,cy+20),1,5,cv2.LINE_AA); V=np.array([.80,.33,.76],'f4')
    A=sum(D); r=np.hypot(x-W/2,y-cy); vg=np.clip(1-np.clip((r-560)/900,0,1)*.75,0,1)[...,None]
    def f(t):
        im=np.ones((H,W,3),'f4')*BGc; k=int(t*10+1e-6)%12; gone=t>=11.4 and t<14.4; m=0*A if gone else np.clip(A-D[k],0,1); im=im*(1-m*.85)+V*m*.85; im=im*vg*(1-cr[...,None]); 
        B=lambda s,y,z,c:(s,y,z,FB,c); im=im.astype('f4'); q=('KEEP STARING AT THE CROSS' if t<6 else 'SEE A GREEN GHOST DOT?' if t<9 else "IT IS NOT IN THE VIDEO" if t<11.4 else 'THE DOTS ARE GONE. SEE GREEN?' if t<14.4 else 'KEEP STARING AT THE CROSS')
        return plain(im,[B('STARE AT',250,92,WHITE),B('THE CROSS',352,92,WHITE),(q,1520,60,FB,(255,255,255))])
    return f
def mib():
    """motion-induced blindness"""
    rg=np.random.default_rng(10); G=[]; Z=84
    for i in range(-5,6):
        for j in range(-5,6):
            if i*i+j*j<=26: m=900; h=rg.random(m)<.5; u=rg.uniform(-27,27,m); G.append(np.stack([i*Z+np.where(h,u,0),j*Z+np.where(h,0,u),0*u],1)+rg.normal(0,2.1,(m,3)))
    P=np.concatenate(G); cl=Cloud(len(P),16); C=lerpc([(0,(.3,.6,1)),(1,(.1,.3,1))],np.hypot(P[:,0],P[:,1])/480); BG=backdrop((.1,.25,1),10); Y=[(0,-215),(-186,108),(186,108)]; H1=heads('WATCH THE 3 STARS','DISAPPEAR','Keep your eyes on the blinking center.',(255,225,90))
    def f(t):
        im=BG.copy(); cl.draw(im,rotz(P,TAU*4*t/DUR),C,t,1.5,cy=965)
        for a,b in Y: splat(im,np.array([W/2+a]*2,'f4'),np.array([965+b]*2,'f4'),np.array([[1,.85,.1]]*2,'f4'),np.array([950,500],'f4'),np.array([7.5,14],'f4'))
        if (t*2)%1<.5: splat(im,np.array([W/2],'f4'),np.array([965],'f4'),np.array([[.2,1,.4]],'f4'),np.array([900],'f4'),np.array([8.],'f4'))
        q='STARE AT THE CENTER' if t<6 else 'HOW MANY STARS ARE LEFT?' if t<11 else 'THEY NEVER MOVED OR FADED'
        return puttext(puttext(tone(bloom(im)),H1),[(q,1520,62,FB,WHITE)])
    return f
ALL='trex ghosts ptera vanish saturn hourglass cube quartet lilac mib'.split()
if __name__=='__main__':
    n=sys.argv[1]; f=globals()[n]()
    if len(sys.argv)>2: encode(n,f,prev=[float(x) for x in sys.argv[2].split(',')])
    else: encode(n,f)
