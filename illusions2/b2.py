from base import *
def shape_sdf(draw,size=(Y1-Y0,W)):   # signed distance (px, + inside) of a cv2-drawn mask over the stage
    m=np.zeros((size[0]*2,size[1]*2,3),'u1'); draw(m); g=m[...,0]; d=cv2.distanceTransform((g>127).astype('u1'),cv2.DIST_L2,5)-cv2.distanceTransform((g<=127).astype('u1'),cv2.DIST_L2,5); return cv2.resize(d,(size[1],size[0]),interpolation=cv2.INTER_AREA)/2
def ghsdf(x,y,r): return shape_sdf(lambda m:ghost(m,2*x,2*(y-Y0),2*r,eyes=False))
def ghosteyes(x,y,r):
    def dr(m):
        for s in (-1,1): cv2.ellipse(m,(int(2*(x+s*r*.36)),int(2*(y-.28*r-Y0))),(int(r*.34),int(r*.54)),0,0,360,(255,255,255),-1,cv2.LINE_AA)
    return shape_sdf(dr)
@scene('revphi',('THIS GHOST','NEVER MOVES'),'Only its edges change brightness.',(255,240,150),[(0,'IT KEEPS SLIDING, RIGHT?'),(5,'MARK ITS EDGES',1),(8.4,'IT NEVER LEFT',1),(10.8,'NOW IT GOES THE OTHER WAY'),(13.4,'IT KEEPS SLIDING, RIGHT?')],"This Ghost Never Moves 👻 Your Eyes Say Otherwise","The ghost stays in the same place from start to finish. Only the brightness of its thin edges changes. Which way did it slide for you? Comment 👇\n\n#opticalillusion #illusion #ghost",(5,8.4,10.8),bg=(.6,.6,.3))
def _():
    B=BGD((.6,.6,.3)); x,y,r=CX,CY,265; d=ghsdf(x,y,r); e=ghosteyes(x,y,r); wd=9.
    gx=cv2.GaussianBlur(cv2.Sobel(cv2.GaussianBlur(d,(0,0),3),cv2.CV_32F,1,0),(0,0),2); gx=gx/(np.abs(gx).max()*.5); gx=np.clip(gx,-1,1)   # + on the left edge, - on the right
    edge=np.clip(1-np.abs(np.abs(d)-wd*.5)/(wd*.5),0,1)*0+sm(wd-np.abs(d)); eed=sm(6-np.abs(e))
    ex=cv2.Sobel(cv2.GaussianBlur(e,(0,0),2),cv2.CV_32F,1,0); ex=np.clip(ex/(np.abs(ex).max()*.5),-1,1); ins=sm(d)
    F2=2.0
    def f(t):
        dr=1 if (t<10.8 or t>=13.4) else -1; a=TAU*F2*t; bg=.5+.17*math.sin(a); body=.5+.17*math.sin(a+math.pi)
        lum=bg*(1-ins)+body*ins
        q=.5+.5*np.sign(gx)*math.cos(a)*dr; k=edge*np.abs(gx)**.6; lum=lum*(1-k)+q*k
        q2=.5-.5*np.sign(ex)*math.cos(a)*dr; dark=.12; lum=lum*(1-sm(e))+dark*sm(e); k2=eed*np.abs(ex)**.6; lum=lum*(1-k2)+(.5+.5*np.sign(ex)*math.cos(a)*dr*-1)*k2
        F=np.stack([lum*1.05,lum*1.0,lum*.82],-1); im=panel(B.copy(),F.astype('f4')); g=hold(t,5,10.9,.5)
        if g>0:
            c=np.clip(im*255,0,255).astype('u1'); dd=c.copy()
            for s in (-1,1):
                X=x+s*(r+wd+14)
                for yy in range(int(y-1.25*r)-30,int(y+1.2*r)+30,30): line(dd,(X,yy),(X,yy+15),(255,60,60),6,False)
            im=fl(over(c,dd,g))
        return im
    return f
def _snake(cx,cy,R0,R1,N,col,ph,dirn,nr=5,yy=None,xx=None):
    X=GX+CX-cx; Y=GY+CY-cy; R=np.hypot(X,Y); A=np.arctan2(Y,X); q=(np.log(np.maximum(R,1))-math.log(R0))/(math.log(R1)-math.log(R0))*nr; k=np.floor(q); fr=q-k
    u=(dirn*A/TAU*N+k*.5+ph)%1; m=(R>R0)&(R<R1); wv=1-np.abs(fr*2-1)   # each cell: black, dark colour, white, light colour
    out=np.zeros(X.shape+(3,),'f4'); b1=.10+.24*wv; edges=[(0,b1*0+.0),]
    dc,lc=col; 
    a=.02+.0*wv; w1=.18*np.sqrt(np.clip(1-(fr*2-1)**2,0,1)); 
    # sequence along +u : black | darkcol | white | lightcol
    def band(c0,w,colr): 
        dd=np.abs((u-c0+.5)%1-.5); aa=np.clip((w-dd)*TAU*R/N*.8+.5,0,1)[...,None]; return aa,colr
    base=np.where(((u<.5))[...,None],np.array(dc,'f4'),np.array(lc,'f4')); f2=np.clip((np.abs((u%.5)-.25)<.2499),0,1); out=base
    for c0,co in ((.0,(.02,.02,.03)),(.5,(1.,1.,1.))): aa,cc=band(c0,w1,co); out=out*(1-aa)+np.array(cc,'f4')*aa
    return m,out
@scene('snakes',('THIS PICTURE','IS NOT MOVING'),'Pause it. Check it.',(150,255,120),[(0,'FOLLOW THE GHOST'),(5,'DO THE WHEELS TURN?',1),(9,'NOTHING TURNS',1),(12,'FOLLOW THE GHOST')],"This Picture Is NOT Moving 🌀 Follow the Ghost","The wheels are a still picture. Follow the ghost with your eyes and they start to turn. Pause it to check. Did they spin for you? Comment 👇\n\nInspired by the Rotating Snakes illusion by Akiyoshi Kitaoka.\n\n#opticalillusion #illusion #braintest",(5,9,12),light='',bg=(.4,.8,.2))
def _():
    B=BGD((.4,.8,.2)); F=np.zeros((Y1-Y0,W,3),'f4')+np.array([.47,.47,.42],'f4'); cs=[((.05,.25,.75),(.95,.85,.1)),((.45,.08,.55),(.55,.9,.2)),((.0,.38,.3),(1.,.62,.55))]; i=0
    for r in range(4):
        for c in range(4):
            cx,cy=30+145+c*245-(0),Y0+118+r*238; 
            m,o=_snake(cx,cy,14,117,16,cs[(r+c)%3],0,1 if (r+c)%2 else -1); F[m]=o[m]; F[np.hypot(GX+CX-cx,GY+CY-cy)<14]=.05
    F=cv2.GaussianBlur(F,(0,0),.7)
    P=[(CX+405*math.cos(a)*.62,CY+400*math.sin(2*a)*.62) for a in np.linspace(0,TAU,2)]
    base=panel(B.copy(),F); base8=np.clip(base*255,0,255).astype('u1'); xs=[30+145+245*.5+c*245 for c in range(3)]; ys=[Y0+118+238*.5+r*238 for r in range(3)]
    path=[(xs[0],ys[0]),(xs[2],ys[0]),(xs[2],ys[1]),(xs[0],ys[1]),(xs[0],ys[2]),(xs[2],ys[2]),(xs[1],ys[2]),(xs[1],ys[0])]
    def f(t):
        # the ghost hops: rests on a point, then jumps, so the eyes make quick jumps too
        q=t/DUR*24; k=int(q)%24; pts=[(xs[i],ys[j]) for i,j in [(0,0),(2,0),(1,1),(0,2),(2,2),(2,1),(0,1),(1,0),(0,0),(1,2),(2,0),(0,1)]]; a,b=pts[k%12],pts[(k+1)%12]; u=float(ss(.72,1,q-int(q))); x=a[0]*(1-u)+b[0]*u; y=a[1]*(1-u)+b[1]*u-50*math.sin(math.pi*u); c=base8.copy(); disc(c,(x,y),40,(20,22,40)); ghost(c,x,y+3,26); return fl(c)
    return f
@scene('barber',('SAME STRIPES.','WHICH WAY DO THEY GO?'),'Only the window changes shape.',(255,130,130),[(0,'THEY GO UP'),(3.7,'NOW THEY GO SIDEWAYS',1),(7.4,'AND NOW DIAGONALLY',1),(11.1,'THE STRIPES NEVER CHANGED',1),(14.2,'THEY GO UP')],"Which Way Do the Stripes Go? 💈 It Depends on the Window","The stripes move in exactly the same way the whole time. Only the shape of the window changes. How many directions did you see? Comment 👇\n\n#opticalillusion #illusion #braintest",(3.7,7.4,11.1),bg=(1,.25,.3))
def _():
    B=BGD((1,.25,.3)); T=112.; v=8*T/DUR*2   # px/s normal speed, whole cycles
    def f(t):
        a=ease(3.3,4.1,t)-ease(7.0,7.8,t); d=ease(7.0,7.8,t)-ease(10.7,11.3,t); full=ease(10.7,11.5,t)*(1-ease(13.6,14.5,t)); 
        hx=130+(450-130)*max(a,full)+(330-130)*d; hy=455-(455-130)*a-(455-330)*d; r=36+(330-36)*d
        n=(GX+GY)/math.sqrt(2); w=np.abs(((n+v*t)%T)-T/2); s=np.clip((w-T/4)+.5,0,1)[...,None]; F=rgb(255,70,80)*s+rgb(255,248,240)*(1-s)
        sh=1
        dx=np.abs(GX)-hx+r; dy=np.abs(GY)-hy+r; D=r-np.hypot(np.maximum(dx,0),np.maximum(dy,0))-np.minimum(np.maximum(dx,dy),0)*0; D=np.where((dx<0)&(dy<0),r-np.maximum(dx,dy)*1.,D); m=sm(D)[...,None]; ring_=np.clip(9-np.abs(D),0,1)[...,None]
        im=B.copy(); im[Y0:Y1]=(im[Y0:Y1]*(1-m)+F*m)*(1-ring_)+rgb(255,210,140)*ring_; return im
    return f
@scene('wagon',('THIS WHEEL ONLY','SPEEDS UP'),'So why does it go backwards?',(120,220,255),[(0,'SPEEDING UP'),(3.6,'WAIT. IT STOPPED?',1),(5.6,'NOW IT GOES BACK',1),(8.4,'WATCH THE RED GHOST',1),(11.6,'STILL SPEEDING UP',1),(14.0,'SPEEDING UP')],"This Wheel Only Speeds Up ⚙️ So Why Does It Go Backwards?","The wheel never slows down and never turns back. Video shows separate frames, and your brain joins them the wrong way. When did it flip for you? Comment 👇\n\n#opticalillusion #illusion #wagonwheel",(3.6,8.4,11.6),bg=(.2,.6,1))
def _():
    B=BG8((.2,.6,1)); N=12; per=TAU/N; F=30
    # per-frame step (at 30 fps) grows from 0.1 to 2 spoke gaps; ends on a multiple so the loop joins
    n=int(DUR*F); u=np.arange(n)/n; st=.06+1.44*u**1.0; st*=round(st.sum())/st.sum(); ang=np.concatenate([[0],np.cumsum(st)])*per
    def f(t):
        a=ang[int(t*F+1e-6)%n]; c=B.copy(); ring(c,(CX,CY),420,(70,190,255),34); ring(c,(CX,CY),384,(25,80,130),8)
        for k in range(N): q=a+k*per; w=(math.cos(q),math.sin(q)); line(c,(CX+70*w[0],CY+70*w[1]),(CX+402*w[0],CY+402*w[1]),(150,225,255),20)
        disc(c,(CX,CY),86,(70,190,255)); disc(c,(CX,CY),58,(20,40,70)); ghost(c,CX,CY+4,34)
        g=hold(t,8.4,14.0,.4)
        if g>0: d=c.copy(); ghost(d,CX+300*math.cos(a),CY+300*math.sin(a),52,(255,80,90)); c=over(c,d,g)
        return glow(fl(c),.6)
    return f
@scene('breath',('THIS SQUARE','NEVER CHANGES SIZE'),'It only rotates.',(190,150,255),[(0,'IS IT BREATHING?'),(5,'MOVE THE CORNERS AWAY',1),(8.6,'JUST A SPINNING SQUARE',1),(12.2,'IS IT BREATHING?')],"This Square Never Changes Size 🟪 It Only Spins","The square turns at one constant speed. Hide its corners and it starts to breathe. Did you see it grow and shrink? Comment 👇\n\n#opticalillusion #illusion #mindblown",(5,8.6,12.2),bg=(.5,.3,1))
def _():
    B=BG8((.5,.3,1))
    def f(t):
        c=B.copy(); a=TAU/4*10*t/DUR; q=np.array([[math.cos(a+math.pi/4+i*math.pi/2),math.sin(a+math.pi/4+i*math.pi/2)] for i in range(4)])*330*1.0+np.array([CX,CY]); poly(c,q,(150,95,255)); o=hold(t,5,13.4,1.2); d=230+o*330; hs=172
        for sx in (-1,1):
            for sy in (-1,1):
                x,y=CX+sx*d,CY+sy*d; p=[(x-hs,y-hs),(x+hs,y-hs),(x+hs,y+hs),(x-hs,y+hs)]; col=(255,205,90)
                k=1-o
                if k>0: dd=c.copy(); poly(dd,p,col); ghost(dd,x,y+8,74,(255,240,205),look=(-sx,-sy)); c=over(c,dd,k)
        im=glow(fl(c),.5); return im
    return f
@scene('steps',('THESE BLOCKS MOVE','AT THE SAME SPEED'),'No one is taking steps.',(120,255,220),[(0,'THEY TAKE TURNS, RIGHT?'),(5.2,'HIDE THE STRIPES',1),(8.8,'SIDE BY SIDE',1),(11.4,'THEY TAKE TURNS, RIGHT?')],"These Two Move at the Same Speed 👣 No Steps at All","Both blocks glide together, side by side, at one constant speed. The stripes make them look like walking feet. Did you see steps? Comment 👇\n\n#opticalillusion #illusion #braintest",(5.2,8.8,11.4),bg=(.2,.9,.7))
def _():
    B=BG8((.2,.9,.7)); T=50; L=T*4; 
    def f(t):
        c=B.copy(); k=1-hold(t,5.2,11.8,.9); G=(128,128,128); poly(c,[(30,Y0),(W-30,Y0),(W-30,Y1),(30,Y1)],G); d=c.copy()
        for x in range(30,W-30,T): poly(d,[(x,Y0),(x+T/2,Y0),(x+T/2,Y1),(x,Y1)],(12,12,16)); poly(d,[(x+T/2,Y0),(min(W-30,x+T),Y0),(min(W-30,x+T),Y1),(x+T/2,Y1)],(250,250,250))
        c=over(c,d,k); per=DUR/2; u=(t/per)%1; tri_=1-abs(2*u-1); X=60+tri_*(W-120-L)
        for y,co,ec in ((CY-300,(28,40,190),(255,255,255)),(CY-90,(255,225,60),(24,22,48)),(CY+120,(28,40,190),(255,255,255)),(CY+330,(255,225,60),(24,22,48))):
            poly(c,[(X,y-42),(X+L,y-42),(X+L,y+42),(X,y+42)],co); 
            s=1 if u<.5 else -1; ex=X+L/2+s*L*.3
            for q in (-16,16): cv2.ellipse(c,(int(ex+q),int(y-4)),(8,13),0,0,360,ec,-1,cv2.LINE_AA)
        g=hold(t,8.6,11.6,.4)
        if g>0: d=c.copy(); [line(d,(X+q*L,Y0+20),(X+q*L,Y1-20),(255,70,90),5,False) for q in (0,1)]; c=over(c,d,g)
        c[:Y0]=B[:Y0]; c[Y1:]=B[Y1:]; c[:,:30]=B[:,:30]; c[:,W-30:]=B[:,W-30:]; return fl(c)
    return f
@scene('induced',('THE RED GHOST','IS NOT MOVING'),'Everything around it is.',(255,140,150),[(0,'IS IT SWINGING?'),(4.8,'PIN IT DOWN',1),(8,'IT NEVER MOVED',1),(11,'IS IT SWINGING?')],"The Red Ghost Is NOT Moving 👻 Check With Your Finger","Put your finger on the red ghost. It stays there the whole time while the world around it slides. Did it fool you? Comment 👇\n\n#opticalillusion #illusion #ghost",(4.8,8,11),bg=(.2,.2,.8))
def _():
    B=BG8((.25,.2,.8)); rg=np.random.default_rng(4); st=[(rg.uniform(-900,900),rg.uniform(-460,460),rg.uniform(3,8)) for _ in range(110)]; gh=[(x,y,r,HUEB[i%4]) for i,(x,y,r) in enumerate([(-420,-300,52),(-180,250,60),(260,-280,56),(400,200,50),(-640,90,58),(640,-60,60),(60,370,44),(-320,-60,40),(330,20,38)])]
    def f(t):
        c=B.copy(); a=math.sin(TAU*5*t/DUR); dx=150*a; poly(c,[(30,Y0),(W-30,Y0),(W-30,Y1),(30,Y1)],(20,18,58))
        for x,y,r in st: 
            if 40<CX+x+dx<W-40: disc(c,(CX+x+dx,CY+y),r,(110,110,190))
        fx=dx*.9; P=[(CX+fx-265,CY-205),(CX+fx+265,CY-205),(CX+fx+265,CY+205),(CX+fx-265,CY+205)]
        for x,y,r,co in gh: ghost(c,CX+x+dx,CY+y,r,co,ph=t*4)
        poly(c,P,(38,32,104))
        for i in range(4): line(c,P[i],P[(i+1)%4],(255,235,160),14)
        k=hold(t,4.8,11.2,.4); ghost(c,CX,CY,74,(255,70,90),ph=0)
        if k>0:
            d=c.copy(); line(d,(CX,Y0),(CX,CY-120),(255,255,255),5,False); line(d,(CX,CY+100),(CX,Y1),(255,255,255),5,False); line(d,(30,CY-14),(CX-95,CY-14),(255,255,255),5,False); line(d,(CX+95,CY-14),(W-30,CY-14),(255,255,255),5,False); c=over(c,d,k)
        c[:Y0]=B[:Y0]; c[Y1:]=B[Y1:]; c[:,:30]=B[:,:30]; c[:,W-30:]=B[:,W-30:]; return glow(fl(c),.5)
    return f
HUEB=[(90,200,255),(130,235,160),(255,205,110),(200,150,255)]
@scene('pinna',('THESE RINGS','DO NOT ROTATE'),'They only grow and shrink.',(255,255,255),[(0,'STARE AT THE CENTER'),(4.6,'THEY SEEM TO TURN',1),(8.6,'WATCH ONE TILE',1),(12,'STARE AT THE CENTER')],"These Rings Never Rotate 🌀 They Only Grow","Every tile moves straight out and straight back in. Stare at the center and the rings start to turn against each other. Did they spin for you? Comment 👇\n\n#opticalillusion #illusion #braintest",(4.6,8.6,12),bg=(.4,.4,.5))
def _():
    B=BGD((.4,.4,.5))
    def f(t):
        s=1+.24*math.cos(TAU*4*t/DUR); c=np.full((H,W,3),118,'u1'); one=hold(t,8.6,12.4,.5)
        for R,N,sg in ((368,30,1),(256,22,-1),(158,15,1)):
            for i in range(N):
                a=TAU*i/N; r=R*s*.98; z=R*(.088 if R>200 else .1)*s; x,y=CX+r*math.cos(a),CY+r*math.sin(a); q=a+sg*math.radians(22)
                p=np.array([(-1,-1),(1,-1),(1,1),(-1,1)])*z; Rm=np.array([[math.cos(q),-math.sin(q)],[math.sin(q),math.cos(q)]]); p=p@Rm.T+[x,y]; w=max(3,z*.23)
                hot=(R==372 and i==4)
                for e in range(4): line(c,p[e],p[(e+1)%4],(255,255,255) if e in (0,1) else (8,8,10),w,False)
                if hot and one>0: d=c.copy(); line(d,(CX+90*math.cos(a),CY+90*math.sin(a)),(CX+482*math.cos(a),CY+482*math.sin(a)),(255,60,80),5); poly(d,p,(255,60,80)); c=over(c,d,one)
        disc(c,(CX,CY),40,(20,22,40)); ghost(c,CX,CY+3,26); F=fl(c)[Y0:Y1]; return panel(B.copy(),F)
    return f
@scene('melt',('STARE. THEN WATCH','THE GHOST MELT'),"Don't look away from the dot.",(255,160,240),[(0,'STARE AT THE DOT'),(9.0,'THIS IS A STILL PICTURE',1),(13.6,'STARE AT THE DOT')],"Stare for 9 Seconds and the Ghost Will Melt 🫠","Keep your eyes on the center dot. After the spin, the ghost is a completely still picture. What did it do for you? Comment 👇\n\n#opticalillusion #illusion #trippy",(9.0,13.6),bg=(.9,.3,.8))
def _():
    B=BGD((.9,.3,.8)); lr=np.log(np.maximum(GR,6)); c=np.full((H,W,3),0,'u1'); c[:]=(96,40,120); 
    for i in range(24):
        a=TAU*i/24; poly(c,[(CX,CY),(CX+900*math.cos(a),CY+900*math.sin(a)),(CX+900*math.cos(a+TAU/48),CY+900*math.sin(a+TAU/48))],(120,56,150))
    ghost(c,CX,CY+30,250,(255,250,255)); still=fl(c)[Y0:Y1].copy(); m=sm(468-GR)[...,None]
    def f(t):
        T=t if t<9 else 0; ph=(GA*3+lr*5.2+TAU*1.0*t*1.35) ; w=np.clip(.5+np.sin(ph)*np.maximum(GR,8)/9,0,1)[...,None]; sp=rgb(255,250,255)*w+rgb(60,10,80)*(1-w); k=ease(9.0,9.12,t)*(1-ease(13.6,13.9,t)); F=sp*(1-k)+still*k; im=B.copy(); im[Y0:Y1]=im[Y0:Y1]*(1-m)+F*m; c=np.clip(im*255,0,255).astype('u1'); disc(c,(CX,CY),17,(20,10,30)); disc(c,(CX,CY),10,(255,60,90)); return fl(c)
    return f
@scene('cone',('THESE CIRCLES','ARE COMPLETELY FLAT'),'Watch them rise off the screen.',(255,200,100),[(0,'IS IT A CONE?'),(5.2,'STOP THE SPIN',1),(8.6,'JUST FLAT CIRCLES',1),(11.2,'IS IT A CONE?')],"These Circles Are Completely Flat 🔺 Watch Them Pop Out","Nothing here has depth. It is a flat drawing that spins, and your brain builds a cone. Does it point at you or away from you? Comment 👇\n\n#opticalillusion #illusion #3dillusion",(5.2,8.6,11.2),bg=(1,.6,.2))
def _():
    B=BGD((1,.55,.2)); n=11; cols=[rgb(255,196,70),rgb(35,18,52)]
    def f(t):
        # turns with an eased pause, whole number of turns
        w=np.interp(t,[0,5.0,6.2,10.2,11.4,15],[0,5*.5,2.8,2.8,3.1,4.9+.1]); a=TAU*w; F=np.zeros((Y1-Y0,W,3),'f4'); k=np.zeros((Y1-Y0,W,1),'f4')
        for i in range(n):
            R=455*(1-i/n); e=(455-R)*.62; x,y=e*math.cos(a),e*math.sin(a); 
            if i>n*.55: x,y=x,y
            m=sm(R-np.hypot(GX-x,GY-y))[...,None]; F=F*(1-m)+cols[i%2]*m; k=np.maximum(k,m)
        im=B.copy(); im[Y0:Y1]=im[Y0:Y1]*(1-k)+F*k; return im
    return f
