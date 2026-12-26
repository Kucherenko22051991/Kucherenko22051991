from base import *
from b2 import ghsdf
from b3 import _dino
from numba import njit
@scene('tower',('THE SAME PICTURE','TWICE'),'So why does one tower lean?',(255,205,130),[(0,'THE RIGHT ONE LEANS MORE'),(4.4,'CHECK IT',1),(7.6,'PIXEL FOR PIXEL THE SAME',1),(11.4,'THE RIGHT ONE LEANS MORE')],"The Same Picture Twice 🗼 Why Does One Tower Lean?","Both halves are the same picture. Slide one over the other and nothing changes. Which tower leaned more for you? Comment 👇\n\nBased on the leaning tower illusion by Kingdom, Yoonessi and Gheorghiu.\n\n#opticalillusion #illusion #mindblown",(4.4,7.6,11.4),bg=(1,.65,.3))
def _():
    B=BG8((1,.65,.3)); w,h=505,900; T=np.zeros((h*2,w*2,3),'u1')
    for y in range(h*2): T[y]=mix((24,34,92),(255,150,110),(y/h/2)**1.2)
    P=lambda x,y:(2*x,2*y); rg=np.random.default_rng(2)
    for _i in range(60): disc(T,P(rg.uniform(0,w),rg.uniform(0,300)),rg.uniform(1.5,3.5),(230,230,255))
    # tower seen from below, leaning right and narrowing to the top
    b0,b1,t0,t1=np.array([40.,h+40]),np.array([330.,h+40]),np.array([300.,110.]),np.array([392.,96.])
    L=lambda u:b0*(1-u)+t0*u; R=lambda u:b1*(1-u)+t1*u; lv=[0]; 
    for i in range(12): lv.append(lv[-1]+.86**i)
    lv=np.array(lv)/lv[-1]
    for i in range(12):
        a,b=lv[i],lv[i+1]; poly(T,[P(*L(a)),P(*R(a)),P(*R(b)),P(*L(b))],mix((255,226,180),(200,140,120),i/12)); m=a+(b-a)*.16; poly(T,[P(*L(a)),P(*R(a)),P(*R(m)),P(*L(m))],(150,84,84))
        for k in range(4):
            q=lambda x,u:P(*(L(u)*(1-x)+R(u)*x)); x=(k+.5)/4; ua,ub=a+(b-a)*.34,a+(b-a)*.86; on=(i*7+k*3)%5==0; poly(T,[q(x-.06,ua),q(x+.06,ua),q(x+.06,ub),q(x-.06,ub)],(255,240,140) if on else (70,44,92))
        poly(T,[P(*(L(a)*.18+R(a)*.82)),P(*R(a)),P(*R(b)),P(*(L(b)*.18+R(b)*.82))],mix((190,120,110),(130,80,110),i/12))
    ghost(T,*P(352,62),60,(255,255,255)); T=cv2.resize(T,(w,h),interpolation=cv2.INTER_AREA)
    def f(t):
        c=B.copy(); y=Y0+22; xl,xr=28,W-28-w; c[y:y+h,xl:xl+w]=T; c[y:y+h,xr:xr+w]=T; s=ease(4.6,6.6,t)*(1-ease(9.6,11.2,t)); x=int(round(xr*(1-s)+xl*s))
        if s>0:
            c[y:y+h,xr:xr+w]=(20,16,30); a=.62+.38*(0.5+.5*math.cos(TAU*1.0*(t-6.6))) if 6.6<t<9.6 else 1.; c[y:y+h,x:x+w]=np.clip(T.astype('f4')*1.0,0,255); 
            if s<1: cv2.rectangle(c,(x,y),(x+w-1,y+h-1),(255,255,255),5)
            else: cv2.rectangle(c,(x,y),(x+w-1,y+h-1),(255,220,110),int(4+4*abs(math.sin(TAU*(t-6.6)))))
        return fl(c)
    return f
@scene('barrier',('THIS PICTURE','IS NOT ANIMATED'),'The bars do all the work.',(140,255,190),[(0,'A WALKING T-REX'),(5,'PULL THE BARS AWAY',1),(8,'JUST ONE STILL PICTURE',1),(11.4,'PUT THE BARS BACK',1)],"This Picture Is Not Animated 🦖 The Bars Do It","It is one still picture. Black bars slide over it and the T-Rex starts to walk. You can print this and try it at home. Would you? Comment 👇\n\n#opticalillusion #illusion #trex",(5,8,11.4),bg=(.2,1,.5))
def _():
    B=BGD((.2,1,.5)); n=4; w=9; P=n*w; fr=[]
    for k in range(n):
        c=np.zeros((H,W,3),'u1'); c[:]=(14,52,40); line(c,(0,CY+330),(W,CY+330),(90,190,140),16)
        for j in range(-1,9): x=(j*144)-k*36; line(c,(x,CY+372),(x+66,CY+372),(90,190,140),12)
        _dino(c,CX+20,CY+22,172,(190,255,215),leg=TAU*k/n/1.0,eye=(14,52,40)); fr.append(c[Y0:Y1])
    X=np.arange(W); k=(X//w)%n; S_=np.zeros_like(fr[0]); 
    for i in range(n): S_[:,k==i]=fr[i][:,k==i]
    S_=fl(S_); ghosted=np.mean([fl(f_) for f_ in fr],0)
    def f(t):
        off=t/DUR*P*14; q=(X-off)%P; slit=np.clip(np.minimum(q,w-q)+.5,0,1)[None,:,None]; lift=hold(t,5,12.6,1.5); y=(Y1-Y0+40)*lift; yy=np.arange(Y1-Y0)[:,None,None]; bar=np.clip(y*0+(Y1-Y0-y)-yy+.5,0,1)
        F=S_*(1-bar)+S_*slit*bar+np.array([.0,.0,.0],'f4')*(1-slit)*bar; e=np.clip(5-np.abs(yy-(Y1-Y0-y)),0,1)*(1 if 0<lift<1 else 0); F=F*(1-e)+rgb(140,255,190)*e
        return panel(B.copy(),F.astype('f4'))
    return f
@scene('stick',('STRAIGHT STICK','CURVED HOLE'),'Will it fit?',(255,215,120),[(0,'IT WILL GET STUCK, RIGHT?'),(3.8,'WATCH IT PASS',1),(8.6,'IT FITS PERFECTLY',1),(12.4,'IT WILL GET STUCK, RIGHT?')],"Straight Stick, Curved Hole 🤔 Will It Fit?","The stick is perfectly straight and the slots are curved. It goes through without touching. Did you expect that? Comment 👇\n\nThe curve is called a hyperbola.\n\n#opticalillusion #illusion #satisfying",(3.8,8.6),bg=(1,.7,.25))
def _():
    B=BG8((1,.65,.25)); R=170.; tn=math.tan(math.radians(41)); hh=300.; yaw,pit=math.radians(-34),math.radians(17); cyw,syw,cp,sp=math.cos(yaw),math.sin(yaw),math.cos(pit),math.sin(pit)
    def pj(p):
        x,y,z=p; X=x*cyw+z*syw; Z=-x*syw+z*cyw; Y=y*cp+Z*sp; Zz=-y*sp+Z*cp; k=1500/(1500-Zz); return np.array([CX+X*k,CY+15+Y*k]),Zz
    ys=np.linspace(-hh,hh,60); sl=[]; g=17.
    for s in (-1,1): xs=np.sqrt(R*R+(ys*tn)**2); sl.append([(s*(x-g),y,0) for x,y in zip(xs,ys)]+[(s*(x+g),y,0) for x,y in zip(xs[::-1],ys[::-1])])
    sl.append([(-R,-13,0),(R,-13,0),(R,13,0),(-R,13,0)])
    PL=[(-410,-355,0),(410,-355,0),(410,355,0),(-410,355,0)]; pl=[pj(p)[0] for p in PL]; m=np.zeros((H,W,3),'u1'); poly(m,pl,(255,255,255)); 
    for s in sl: poly(m,[pj(p)[0] for p in s],(0,0,0))
    M=m[...,:1].astype('f4')/255; plate=np.zeros((H,W,3),'f4'); gg=np.zeros((H,W,3),'u1'); gg[:]=(70,80,190); 
    for i in range(-4,5): line(gg,pj((i*100,-355,0))[0],pj((i*100,355,0))[0],(84,96,214),4); line(gg,pj((-410,i*88,0))[0],pj((410,i*88,0))[0],(84,96,214),4)
    edge=np.zeros((H,W,3),'u1')
    cn,_h=cv2.findContours((m[...,0]>127).astype('u1'),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); cv2.drawContours(edge,cn,-1,(255,215,120),5,cv2.LINE_AA)
    for i in range(4): line(edge,pl[i],pl[(i+1)%4],(255,215,120),9)
    EA=edge.max(2,keepdims=True)/255.
    def f(t):
        c=B.copy(); ph=TAU*(3*t/DUR)+.9; e1=np.array([math.cos(ph),0,math.sin(ph)]); e2=np.array([-math.sin(ph),0,math.cos(ph)]); top=e1*R-e2*tn*hh*.93+[0,-hh*.93,0]; bot=e1*R+e2*tn*hh*.93+[0,hh*.93,0]; hub=np.array([0,0,0.]); mid=e1*R; seg=[]
        N_=40; pts=[top+(bot-top)*u for u in np.linspace(0,1,N_+1)]; arm=[hub+(mid-hub)*u for u in np.linspace(0,1,9)]
        for Q,co,w in ((arm,(190,190,205),15),(pts,(255,96,84),24)):
            for i in range(len(Q)-1): z=(Q[i][2]+Q[i+1][2])/2; seg.append((z>0,pj((Q[i]+Q[i+1])/2)[1],Q[i],Q[i+1],co,w))
        back=[s for s in seg if not s[0]]; fr=[s for s in seg if s[0]]
        for s in sorted(back,key=lambda q:q[1]): line(c,pj(s[2])[0],pj(s[3])[0],mix(s[4],(0,0,0),.25),s[5])
        c=(c*(1-M)+gg*M); c=(c*(1-EA)+edge*EA).astype('u1'); p0=pj((0,-355,0))[0]; p1=pj((0,355,0))[0]; line(c,p0,p1,(235,235,245),13); 
        for s in sorted(fr,key=lambda q:q[1]): line(c,pj(s[2])[0],pj(s[3])[0],s[4],s[5])
        disc(c,pj((0,0,8))[0],19,(255,255,255)); ghost(c,p0[0],p0[1]-44,40,ph=t*4); return glow(fl(c),.4)
    return f
def _mask(fn):
    m=np.zeros((1000,1000,3),'u1'); fn(m); return m[...,0]>127
@scene('anam',('CHAOS, UNTIL THE','RIGHT ANGLE'),'One cloud. Two hidden characters.',(150,220,255),[(0,'WHAT IS THIS?'),(2.7,'A GHOST',1),(5.0,'KEEP TURNING'),(6.5,'A T-REX',1),(8.8,'KEEP TURNING'),(10.2,'THE GHOST AGAIN',1),(12.4,'WHAT IS THIS?')],"One Cloud, Two Characters 👻🦖 Wait for the Right Angle","It is one single cloud of dots, and it only turns. From one side it is a ghost, from the other side a T-Rex. Which one did you see first? Comment 👇\n\n#opticalillusion #illusion #trex",(2.9,6.6,10.3),bg=(.3,.5,1))
def _():
    G=_mask(lambda m:ghost(m,500,520,330,(255,255,255),eye=(0,0,0))); D=_mask(lambda m:_dino(m,520,500,152,(255,255,255),eye=(0,0,0))); gy=np.nonzero(G.any(1))[0]; dy=np.nonzero(D.any(1))[0]; rg=np.random.default_rng(3); P=[]; n=42000
    wg=G[gy[0]:gy[-1]+1].sum(1).astype(float); u=np.linspace(0,1,700); wt=np.interp(u,np.linspace(0,1,len(wg)),wg); wd=np.interp(u,np.linspace(0,1,dy[-1]-dy[0]+1),D[dy[0]:dy[-1]+1].sum(1).astype(float)); p=np.maximum(wt,wd); p/=p.sum()
    for i,k in enumerate(rg.multinomial(n,p)):
        a=np.nonzero(G[gy[0]+int(u[i]*(len(wg)-1))])[0]; b=np.nonzero(D[dy[0]+int(u[i]*(dy[-1]-dy[0]))])[0]
        if len(a)and len(b): P.append(np.stack([rg.choice(a,k)+rg.random(k)-500,np.full(k,(u[i]-.5)*800)+rg.random(k),rg.choice(b,k)+rg.random(k)-520],1))
    P=np.concatenate(P); P[:,0]*=1.1; P[:,2]*=.94; cl=Cloud(len(P),5); BG=backdrop((.3,.5,1),4)*.7; q=np.clip((P[:,1]+400)/800,0,1); C1=lerpc([(0,(.75,.95,1.6)),(1,(.35,.6,1.5))],q); C2=lerpc([(0,(1.6,.85,.3)),(1,(1.3,.35,.3))],q)
    K=np.array([(0,-52),(2.7,-4),(3.8,0),(4.9,4),(6.6,87),(7.5,90),(8.5,93),(10.2,176),(11.1,180),(12.0,184),(15,308)],float); from scipy.interpolate import PchipInterpolator as PI; an=PI(K[:,0],K[:,1])
    def f(t):
        a=math.radians(float(an(t))); im=BG.copy(); k=abs(math.sin(a))**2; al=max(abs(math.cos(a)),abs(math.sin(a)))**10; cl.draw(im,roty(P,-a),(C1*(1-k)+C2*k).astype('f4'),t,.95+.55*al,cy=985.); return tone(bloom(im,.8)*1.25)
    return f
@njit(cache=True)
def _sirds(dep,tex,P,out,sc):   # dep 0..1, tex HxP pattern, wall-eyed: nearer = shorter repeat
    h,w=dep.shape
    for y in range(h):
        for x in range(w):
            if x<P: 
                for c in range(3): out[y,x,c]=tex[y%tex.shape[0],x,c]
            else:
                s=P-dep[y,x]*sc; q=x-s; i=int(q); u=q-i; j=min(i+1,w-1)
                for c in range(3): out[y,x,c]=out[y,i,c]*(1-u)+out[y,j,c]*u
@scene('stereo',('A 3D GHOST IS','HIDDEN IN THE NOISE'),'Relax your eyes. Look THROUGH the screen.',(255,190,250),[(0,'BRING THE 2 DOTS TOGETHER'),(4.6,'MAKE 3 DOTS, THEN LOOK DOWN',1),(9.4,'HERE IT IS',1),(13.0,'BRING THE 2 DOTS TOGETHER')],"A 3D Ghost Is Hidden in This Noise 👁️ Can You See It?","Hold the phone close, relax your eyes and look through the screen until the two dots become three. Then look down: a ghost pops out in 3D. Did you see it? Comment 👇\n\n#opticalillusion #magiceye #stereogram",(4.6,9.4,13),bg=(.9,.3,.9))
def _():
    B=BGD((.9,.3,.9)); w,h=1020,950; P=132; rg=np.random.default_rng(8); q=5; g=rg.random((h//q+1,P//q+1)); cols=np.array([(40,20,80),(250,120,200),(120,90,255),(255,225,140),(30,10,50),(90,220,230)],'f4')/255; tex=np.repeat(np.repeat(cols[(g*6).astype(int)],q,0),q,1)[:h,:P].astype('f4').copy(); out=np.zeros((h,w,3),'f4')
    def f(t):
        x=w/2+66+70*math.sin(TAU*2*t/DUR); y=h/2+20+26*math.sin(TAU*4*t/DUR); m=np.zeros((h,w,3),'u1'); ghost(m,x,y,250,(255,255,255),eye=(70,70,70),ph=TAU*6*t/DUR); d=cv2.GaussianBlur(m[...,0].astype('f4')/255,(0,0),3); r2=np.clip(1-((np.arange(w)[None]-x)/330)**2-((np.arange(h)[:,None]-y)/420)**2,0,1); d=d*(.55+.45*np.sqrt(r2)); _sirds(d.astype('f4'),np.roll(tex,int(t/DUR*0),1),P,out,24.)
        F=out.copy(); k=hold(t,9.4,12.9,.6)
        if k>0: gl=(m.astype('f4')/255)*(.45+.55*np.sqrt(r2))[...,None]; F=F*(1-.75*k)+gl*.95*k
        im=B.copy(); im[Y0:Y1]=panel(im,np.pad(F,((0,0),(30,30),(0,0))))[Y0:Y1]; c=np.clip(im*255,0,255).astype('u1')
        for s in (-1,1): disc(c,(CX+s*P/2,Y0+38),21,(20,10,30)); disc(c,(CX+s*P/2,Y0+38),15,(255,255,255))
        return fl(c)
    return f
@scene('bulge',('THERE ARE NO','CURVED LINES HERE'),'Only straight squares.',(180,230,255),[(0,'IT BULGES, RIGHT?'),(5,'REMOVE THE LITTLE SQUARES',1),(8.6,'A FLAT CHECKERBOARD',1),(11.4,'IT BULGES, RIGHT?')],"There Are No Curved Lines Here 🏁 It Is Flat","Every line is straight and every square is the same size. The little squares in the corners make the board swell. Did it bulge for you? Comment 👇\n\nBased on the Bulge illusion by Akiyoshi Kitaoka.\n\n#opticalillusion #illusion #braintest",(5,8.6,11.4),bg=(.4,.7,1))
def _():
    B=BG8((.4,.7,1)); n=15; s=60.; O=np.array([CX-n*s/2,CY-n*s/2]); dk,lt=(26,40,104),(232,240,255)
    base=B.copy(); 
    for j in range(n):
        for i in range(n): p=O+[i*s,j*s]; poly(base,[p,p+[s,0],p+[s,s],p+[0,s]],dk if (i+j)%2 else lt)
    def f(t):
        k=(1-hold(t,5,11.8,1.2)); A=k*(.78+.22*math.cos(TAU*4*t/DUR)); c=base.copy(); q=14.
        if A>.02:
            z=q*min(1,A*1.25)
            for j in range(n):
                for i in range(n):
                    X,Y=i-(n-1)/2,j-(n-1)/2; 
                    if (X==0 and Y==0) or math.hypot(X,Y)>7.3: continue
                    p=O+[(i+.5)*s,(j+.5)*s]; col=lt if (i+j)%2 else dk; e=s/2-5-z/2; a,b=np.sign(X),np.sign(Y)
                    # two little squares sit in the corners that look away from the centre line
                    if X==0: C=[(-1,b),(1,b)]
                    elif Y==0: C=[(a,-1),(a,1)]
                    else: C=[(a,-b),(-a,b)]
                    if X!=0 and Y!=0: C=[(-a,b),(a,-b)]
                    for u,v in C: r=p+[u*e,v*e]; poly(c,[r+[-z/2,-z/2],r+[z/2,-z/2],r+[z/2,z/2],r+[-z/2,z/2]],col)
        ghost(c,CX,CY+3,22,(255,120,150)); return fl(c)
    return f
@scene('noyel',('THERE IS NO YELLOW','IN THIS PICTURE'),'Not a single yellow pixel.',(255,235,90),[(0,'A YELLOW GHOST, RIGHT?'),(4.4,'ZOOM IN',1),(7.6,'ONLY RED AND GREEN',1),(11.4,'ZOOM OUT',1),(13.8,'A YELLOW GHOST, RIGHT?')],"There Is No Yellow in This Picture 🟡 Zoom In","The ghost is made only of red and green lines. Your eye mixes them into yellow. Every screen works like this. Did you know? Comment 👇\n\n#opticalillusion #illusion #color",(4.4,7.6,11.4),bg=(.8,.8,.2))
def _():
    B=BGD((.7,.7,.2)); w=3.0
    def g(u):
        t=0; z=math.exp(u*math.log(30.)); fx,fy=CX+10,CY+70; ox,oy=fx*(1-1/z)+CX/z,fy*(1-1/z)+CY/z; X,Y=(GX+0)/z+ox,(GY)/z+oy
        r=300; x,y=CX,CY+20+0*t; m=np.zeros((H,W,3),'u1'); rz=r*z; gx,gy=(x-ox)*z+CX,(y-oy)*z+CY
        if z<6: ghost(m,gx,gy,rz,(255,255,255),eyes=False,ph=0)
        else: m[:]=255 
        G=m[Y0:Y1,:,0].astype('f4')/255
        e=np.zeros_like(G)
        for s in (-1,1): e=np.maximum(e,np.clip((1-np.hypot((X-x-s*r*.36)/(r*.17),(Y-y+.28*r)/(r*.27)))*r*.17*z+.5,0,1))
        p=(X/w)%2; d=np.minimum(np.abs(p-1),np.minimum(p,2-p))   # distance to the border between a red and a green line
        isr=p<1; s_=np.where(isr,1.,-1.)*np.clip(d*w*z,0,1); a=(.5+.5*s_)[...,None]; gap=np.clip((d*w-.12*min(1,u*2))*z+1,1-min(1,u*4),1)[...,None]
        L=(rgb(255,52,20)*a+rgb(84,255,20)*(1-a))*gap; bg=rgb(14,10,44); F=bg*(1-G[...,None])+L*G[...,None]; F=F*(1-e[...,None])+bg*.6*e[...,None]; return panel(B.copy(),F.astype('f4'))
    # calm zoom: dissolve between four still zoom levels (a continuous zoom makes the red/green lines flicker)
    A=[g(k/3) for k in range(4)]
    def f(t):
        q=sum(ease(4.5+i,5.3+i,t) for i in range(3))-sum(ease(11.4+.8*i,12.1+.8*i,t) for i in range(3)); i=min(2,int(q)); k=q-i
        return A[i]*(1-k)+A[i+1]*k if k>1e-6 else A[i].copy()
    return f
@scene('nored',('IS THE T-REX','STILL RED?'),'Watch what the blue glass does.',(120,235,240),[(0,'A RED T-REX'),(2.6,'SLIDE THE GLASS OVER IT',1),(5.0,'STILL RED?',1),(7.4,'TAKE A SAMPLE',1),(9.8,'THE PIXELS ARE PURE GRAY',1),(13.2,'A RED T-REX')],"Is the T-Rex Still Red? 🦖 Check the Pixels","Behind the blue glass the T-Rex is painted in pure gray, with no red at all. Your brain remembers the light and keeps the color. What color did you see behind the glass? Comment 👇\n\n#opticalillusion #illusion #mindblown",(2.6,5.0,7.4,9.8),bg=(.1,.8,.8))
def _():
    B=BG8((.1,.7,.75)); s=np.zeros((H,W,3),'u1'); s[:]=(255,250,240); poly(s,[(0,CY+110),(300,CY-30),(560,CY+80),(820,CY-60),(1080,CY+90),(1080,H),(0,H)],(225,235,215)); poly(s,[(0,CY+250),(1080,CY+250),(1080,H),(0,H)],(200,225,190)); disc(s,(CX+300,Y0+150),70,(255,255,250)); _dino(s,CX-40,CY+20,150,(236,40,40),eye=(255,255,255)); poly(s,[(CX-40+z[0],CY+290+z[1]) for z in ((-300,0),(300,0),(300,14),(-300,14))],(120,160,110))
    f0=s.astype('f4')/255; al=.40; I=f0*al+(1-al)*np.array([.12,.86,.88],'f4'); red=np.array([236,40,40],'f4')/255*al+(1-al)*np.array([.10,.90,.92],'f4'); red[:]=134/255.
    msk=np.zeros((H,W,3),'u1'); _dino(msk,CX-40,CY+20,150,(255,255,255),eye=(0,0,0)); mk=msk[...,:1].astype('f4')/255; I=I*(1-mk)+red*mk; assert red[0]<=red[1] and red[0]<=red[2]; g8=tuple(float(round(v*255)) for v in red); print('t-rex rgb',g8); base=B.copy(); base[Y0:Y1,30:W-30]=(I[Y0:Y1,30:W-30]*255+.5).astype('u1')
    def f(t):
        g=ease(2.7,4.8,t)*(1-ease(13.0,14.6,t)); c=B.copy(); c[Y0:Y1,30:W-30]=s[Y0:Y1,30:W-30]; X=int(round(30+(W-60)*g)); c[Y0:Y1,30:X]=base[Y0:Y1,30:X]
        if 0<g<1: line(c,(X,Y0),(X,Y1),(235,255,255),10,False)
        k=ease(7.6,9.4,t)*(1-ease(12.0,13.0,t)); src=np.array([CX+15.,CY-10.])
        if k>0:
            d=c.copy(); poly(d,[(30,Y0),(W-30,Y0),(W-30,Y1),(30,Y1)],(255,255,255)); wk=ease(9.3,9.9,t)*(1-ease(11.6,12.1,t)); c=over(c,d,wk); p=src*(1-k)+np.array([CX,CY])*k; q=26+190*k; disc(c,p,q+9,mix((255,255,255),(200,200,205),wk)); disc(c,p,q,g8)
        c[:Y0]=B[:Y0]; c[Y1:]=B[Y1:]; return fl(c)
    return f
@scene('squint',('SQUINT','YOUR EYES'),'Something big is hiding in the lines.',(255,225,140),[(0,'CAN YOU SEE IT?'),(4.4,'STEP BACK FROM THE PHONE',1),(8.4,'I WILL SQUINT FOR YOU',1),(12.6,'CAN YOU SEE IT?')],"Squint Your Eyes 😑 What Is Hiding Here?","Up close it is only a pattern of lines. Squint, or hold the phone far away, and it shows up. What did you see? Comment 👇\n\n#opticalillusion #illusion #hidden",(4.4,8.4,12.6),bg=(.9,.8,.4))
def _():
    B=BGD((.9,.8,.4)); m=np.zeros((H,W,3),'u1'); _dino(m,CX+10,CY+40,168,(255,255,255),eye=(0,0,0)); D=cv2.GaussianBlur(m[Y0:Y1,:,0].astype('f4')/255,(0,0),7); T=30.; dk,lt=rgb(16,16,30),rgb(255,250,235)
    def f(t):
        zz=np.abs(((GY+4000)%120)-60)-30; ph=t/DUR*T*8; x=(GX+zz*1.1+50*T+ph)%T; wd=(.46+.055*D)*T; F1=np.clip(wd/2-np.abs(x-T/2)+.5,0,1); F=(dk*F1[...,None]+lt*(1-F1[...,None])).astype('f4'); k=hold(t,8.4,12.6,1.6)
        if k>0.01: s=1+17*k; F=cv2.GaussianBlur(F,(0,0),s); F=(F-.52)*(1+1.5*k)+.52-.03*k
        return panel(B.copy(),np.clip(F,0,1))
    return f
