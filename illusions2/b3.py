from base import *
from b2 import ghsdf,ghosteyes
R_=lambda a:np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])
@scene('munker',('ALL FOUR GHOSTS','ARE THE SAME COLOR'),'The stripes trick your eyes.',(255,200,120),[(0,'PINK AND ORANGE, RIGHT?'),(5,'SLIDE THE STRIPES AWAY',1),(8.4,'ONE SINGLE COLOR',1),(11.4,'PINK AND ORANGE, RIGHT?')],"All Four Ghosts Are the Same Color 😳 Watch the Stripes Leave","Not pink, not orange. Every ghost is painted with one single color. Only the stripes in front of them differ. Did you believe it? Comment 👇\n\nBased on the Munker illusion.\n\n#opticalillusion #illusion #mindblown",(5,8.4,11.4),bg=(1,.5,.3))
def _():
    B=BGD((1,.5,.3)); gs=[(CX-235,CY-225),(CX+235,CY-225),(CX-235,CY+240),(CX+235,CY+240)]; D=[sm(ghsdf(x,y,165))[...,None] for x,y in gs]; T=30.; base=rgb(252,132,104); c1,c2=rgb(255,226,40),rgb(120,40,235)
    def f(t):
        off=ease(5,7.6,t)*(1-ease(11.6,13.8,t)); y=GY+2000*T+t/DUR*T*20; p=(y%T)/T; s=np.clip((.25-np.abs(p-.25))*T+.5,0,1)[...,None]*1.0+np.clip((p-1+.0)*T+.5,0,1)[...,None]
        F=c1*s+c2*(1-s)
        for i,m in enumerate(D):
            # kind 0: the yellow stripes run in front of the ghost, kind 1: the purple ones do
            k=(i%2)^(i//2); front=s if k==0 else 1-s; g=base; F=F*(1-m*(1-front))+g*m*(1-front)
        # the wipe: plain card with bare ghosts slides in from the left
        P=np.zeros_like(F)+rgb(34,30,48)
        for m in D: P=P*(1-m)+base*m
        x0=-W/2+W*off; w=sm(x0-GX)[...,None]; F=F*(1-w)+P*w; ln=np.clip(6-np.abs(GX-x0),0,1)[...,None]*(1 if .001<off<.999 else 0); F=F*(1-ln)+ln
        return panel(B.copy(),F.astype('f4'))
    return f
@scene('simcon',('THE GHOST NEVER','CHANGES COLOR'),'Only the background does.',(200,210,255),[(0,'DARK. NOW LIGHT. RIGHT?'),(5,'REMOVE THE BACKGROUND',1),(8.8,'ONE GRAY ALL THE WAY',1),(11.8,'DARK. NOW LIGHT. RIGHT?')],"This Ghost Never Changes Color 👻 Follow It","The ghost has exactly the same gray in every frame. The background makes it look dark, then light. Did you see it change? Comment 👇\n\n#opticalillusion #illusion #ghost",(5,8.8,11.8),bg=(.4,.5,1))
def _():
    B=BGD((.4,.5,1)); g0=np.clip((GX+380)/760,0,1)[...,None]; grad=rgb(14,14,20)*(1-g0)+rgb(246,246,250)*g0; G=rgb(126,126,130)
    def f(t):
        k=hold(t,5,12.2,1.0); F=grad*(1-k)+rgb(200,206,240)*0.35*k; im=panel(B.copy(),F.astype('f4')); c=np.clip(im*255,0,255).astype('u1'); bar=hold(t,8.6,12.0,.5)
        if bar>0: d=c.copy(); line(d,(CX-330,CY),(CX+330,CY),(126,126,130),150); c=over(c,d,bar)
        x=CX-330*math.cos(TAU*3*t/DUR); 
        for yy,s in ((CY-265,1),(CY,-1),(CY+265,1)): ghost(c,CX+s*(x-CX),yy+6,88,(126,126,130),eye=(126,126,130),ph=0,eyes=False)
        for yy,s in ((CY-265,1),(CY,-1),(CY+265,1)):
            for q in (-1,1): cv2.ellipse(c,(int(CX+s*(x-CX)+q*32),int(yy-18)),(12,20),0,0,360,(70,70,74),-1,cv2.LINE_AA)
        return fl(c)
    return f
@scene('neon',('THERE IS NO GHOST','IN THE MIDDLE'),'Only pieces of colored line.',(130,235,255),[(0,'A GLOWING GHOST?'),(5.2,'TAKE THE LINES APART',1),(8.8,'NOTHING IS THERE',1),(11.6,'A GLOWING GHOST?')],"There Is No Ghost in the Middle 👻 Your Brain Painted It","The background is pure white everywhere. Only the lines change color, and your brain fills in the rest. Did you see a glowing ghost? Comment 👇\n\n#opticalillusion #illusion #ghost",(5.2,8.8,11.6),bg=(.2,.6,1))
def _():
    B=BGD((.2,.6,1)); T=62.; lw=7.
    def f(t):
        x=CX+60*math.sin(TAU*2*t/DUR); y=CY+20*math.cos(TAU*2*t/DUR); r=250; ap=hold(t,5.2,12.0,1.2)
        c=np.zeros((Y1-Y0,W,3),'u1'); ghost(c,x,y-Y0,r,eyes=False); ins=c[...,0].astype('f4')/255
        gx=np.abs((GX+5*T+T/2)%T-T/2); gy=np.abs((GY+7*T+T/2)%T-T/2); L=np.maximum(sm(lw/2-gx),sm(lw/2-gy))
        cy_=rgb(40,200,255); bk=rgb(14,14,24); lc=bk*(1-ins[...,None])+cy_*ins[...,None]; Lk=L*(1-ap*(1-ins)); F=np.ones((Y1-Y0,W,3),'f4'); F=F*(1-Lk[...,None])+lc*Lk[...,None]
        if ap>0:   # thin the crossings so that only short loose pieces stay
            cut=np.maximum(sm(26*ap-gx),sm(26*ap-gy)); cr=sm(27*ap-gx)*sm(27*ap-gy); F=F*(1-cr[...,None])+cr[...,None]
        return panel(B.copy(),F)
    return f
@scene('kanizsa',('THIS GHOST','DOES NOT EXIST'),'Nobody drew it.',(255,225,110),[(0,'A WHITE GHOST, RIGHT?'),(5,'TURN THE DISCS',1),(8.6,'IT WAS NEVER THERE',1),(11.6,'A WHITE GHOST, RIGHT?')],"This Ghost Does Not Exist 👻 Your Brain Drew It","There are only dark discs with a piece missing. Your brain connects the gaps and draws a white ghost. Could you see its outline? Comment 👇\n\n#opticalillusion #illusion #ghost",(5,8.6,11.6),bg=(.9,.8,.2))
def _():
    B=BGD((.9,.8,.2)); r=270; gx,gy=CX,CY+10
    a=[math.radians(q) for q in (200,250,290,340)]; top=[(gx+r*math.cos(q),gy-.25*r+r*math.sin(q)) for q in a]; pts=top+[(gx+r,gy+.32*r),(gx-r,gy+.32*r),(gx-r,gy+r*.98),(gx+r,gy+r*.98),(gx-.33*r,gy+r*1.13),(gx+.33*r,gy+r*1.13)]; pts=top+[(gx-r,gy+.38*r),(gx+r,gy+.38*r),(gx-.62*r,gy+r),(gx+.62*r,gy+r),(gx,gy+r*1.0)]
    pts=top+[(gx-r,gy+.33*r),(gx+r,gy+.33*r),(gx-.86*r,gy+1.02*r),(gx+.86*r,gy+1.02*r),(gx,gy+1.02*r)]; rr=[92,86,86,92,88,88,82,82,82]
    def f(t):
        F=np.full((H,W,3),252,'u1'); k=hold(t,5,12.6,1.6); bob=0; sc=1+.0*t
        breath=1+.02*math.sin(TAU*3*t/DUR)
        for i,(p,q) in enumerate(zip(pts,rr)):
            ang=k*math.pi*(1 if i%2 else -1)*(.75+.1*(i%3)); s=360; L=np.full((s,s,3),252,'u1'); disc(L,(s/2,s/2),q,(38,26,74)); ghost(L,s/2-(p[0]-gx),s/2-(p[1]-gy),r*1.0,(252,252,252),eyes=False)
            if ang: L=cv2.warpAffine(L,cv2.getRotationMatrix2D((s/2-.5,s/2-.5),math.degrees(ang),1),(s,s),flags=cv2.INTER_CUBIC,borderValue=(252,252,252))
            x0,y0=int(round(p[0]-s/2)),int(round(p[1]-s/2)); ax,bx=max(0,x0),min(W,x0+s); F[y0:y0+s,ax:bx]=np.minimum(F[y0:y0+s,ax:bx],L[:,ax-x0:bx-x0])
        e=1-k
        d=F.copy(); bl=1-.92*max(0,1-abs(((t*3/DUR*1.)%1)-.5)/.012)
        for s_ in (-1,1): cv2.ellipse(d,(int(gx+s_*r*.36+10*math.sin(TAU*2*t/DUR)),int(gy-.28*r)),(int(r*.17),max(3,int(r*.27*bl))),0,0,360,(38,26,74),-1,cv2.LINE_AA)
        F=over(F,d,e); return panel(B.copy(),fl(F)[Y0:Y1])
    return f
@scene('scint',('COUNT THE','BLACK DOTS'),'You have 5 seconds.',(255,255,255),[(0,'HOW MANY DO YOU SEE?'),(5,'LOOK CLOSER',1),(8.4,'ZERO BLACK DOTS',1),(12.4,'HOW MANY DO YOU SEE?')],"Count the Black Dots ⚫ You Have 5 Seconds","Dark dots flash everywhere until you look straight at them. How many did you count? Comment 👇\n\nBased on the scintillating grid illusion.\n\n#opticalillusion #illusion #braintest",(5,8.4,12.4),bg=(.4,.4,.5))
def _():
    B=BGD((.4,.4,.5)); T=118.
    def f(t):
        z=1+1.9*hold(t,5,12.8,1.8); X=GX/z+T/2+20*T+118*2*t/DUR*0+T*2*t/DUR; Y=GY/z+20*T; gx=np.abs((X+T/2)%T-T/2); gy=np.abs((Y+T/2)%T-T/2); g=np.maximum(np.clip((13-gx)*z+.5,0,1),np.clip((13-gy)*z+.5,0,1))[...,None]; w=np.clip((19-np.hypot(gx,gy))*z+.5,0,1)[...,None]
        F=rgb(8,8,12)*(1-g)+rgb(128,128,132)*g; F=F*(1-w)+w; return panel(B.copy(),F.astype('f4'))
    return f
def _dino(c,x,y,s,col,flip=1,eye=(255,255,255),leg=0.):   # simple side-view T-Rex silhouette, s = unit scale
    P=lambda q:[(x+flip*a*s,y+b*s) for a,b in q]
    tail=math.sin(leg)*.12
    poly(c,P([(-2.9,-.35+tail),(-1.9,-.62+tail*.5),(-.9,-.75),(-.1,-1.0),(.45,-1.65),(.75,-2.25),(1.25,-2.5),(2.1,-2.4),(2.4,-2.1),(2.35,-1.88),(1.75,-1.83),(1.7,-1.73),(2.2,-1.62),(2.15,-1.45),(1.45,-1.42),(1.25,-1.05),(1.2,-.4),(.8,.25),(.1,.5),(-.6,.3),(-1.3,-.05),(-2.0,-.2)]),col)
    poly(c,P([(1.05,-.75),(1.5,-.62),(1.6,-.38),(1.5,-.36),(1.38,-.5),(1.0,-.52)]),col)
    for q,ph in ((-.15,0),(.3,math.pi)):
        a=math.sin(leg+ph)*.42; h=(q,.15); k=(q+.25+a*.6,.95); f_=(q-.05+a*1.2,1.7-max(0,math.cos(leg+ph))*.18); 
        for u,v,w in ((h,k,.62),(k,f_,.34)): line(c,*P([u,v]),col,w*s)
        line(c,*P([f_,(f_[0]+.42,f_[1]+.05)]),col,.26*s)
    disc(c,P([(1.3,-2.18)])[0],.1*s,eye)
@scene('afterimg',('STARE, AND ADD COLOR','WITH YOUR EYES'),"Don't look away from the dot.",(255,230,120),[(0,'STARE AT THE DOT'),(9.6,'THIS PICTURE IS GRAY',1),(13.8,'STARE AT THE DOT')],"Your Eyes Will Paint This Picture 🎨 Stare at the Dot","Keep your eyes on the dot for 9 seconds. Then the picture turns black and white, but you will see it in color. Which colors did you get? Comment 👇\n\n#opticalillusion #illusion #afterimage",(9.6,13.8),bg=(.7,.7,.4))
def _():
    B=BGD((.7,.7,.4)); c=np.zeros((H,W,3),'u1'); c[:]=(120,190,255); c[:CY+170][:]=c[:CY+170]
    for y in range(Y0,Y1): u=(y-Y0)/(Y1-Y0); c[y]=mix((70,150,255),(170,225,255),u)
    disc(c,(CX+300,Y0+170),88,(255,215,40)); poly(c,[(0,CY+190),(260,CY+20),(420,CY+130),(640,CY-10),(1080,CY+200),(1080,H),(0,H)],(120,90,200)); poly(c,[(0,CY+240),(400,CY+200),(1080,CY+250),(1080,H),(0,H)],(70,200,80)); _dino(c,CX-30,CY+110,128,(255,110,40)); 
    C=fl(c)[Y0:Y1]; lum=(C@np.array([.299,.587,.114],'f4'))[...,None]; gray=np.repeat(.18+.72*lum,3,2); neg=np.clip(.62+(-(C-lum))*1.0,0,1); neg=cv2.GaussianBlur(neg,(0,0),2)
    def f(t):
        k=ease(9.55,9.65,t)*(1-ease(13.7,14.1,t)); F=neg*(1-k)+gray*k; im=panel(B.copy(),F.astype('f4')); c=np.clip(im*255,0,255).astype('u1'); disc(c,(CX,CY),15,(255,255,255)); disc(c,(CX,CY),9,(10,10,14)); return fl(c)
    return f
@scene('walk13',('13 DOTS.','WHAT ARE THEY?'),'You know it before you can count them.',(120,255,190),[(0,'STILL DOTS SAY NOTHING'),(2.4,'NOW LET THEM MOVE',1),(6.4,'A PERSON, WALKING',1),(9.6,'FLIP IT UPSIDE DOWN',1),(13.0,'STILL DOTS SAY NOTHING')],"13 Dots. You Will Know What They Are in One Second","There is no body here, only 13 dots. Motion alone is enough for your brain to see a person. When did you see it? Comment 👇\n\n#opticalillusion #illusion #brain",(2.4,6.4,9.6),bg=(.2,1,.6))
def _():
    B=BGD((.2,1,.6)); 
    def body(p):
        s=1.28; b=9*math.cos(2*p); L={}; hip=np.array([0,-20+b]); sh=hip+[10,-190]; hd=sh+[16,-78]; pts=[hd]
        o=[]
        for q,off in ((p,0),(p+math.pi,1)):
            th=.46*math.sin(q); kn=.18+.62*max(0,math.sin(q+1.9))**1.5; k=hip+[8*(1-2*off),0]+130*np.array([math.sin(th),math.cos(th)]); an=k+128*np.array([math.sin(th-kn),math.cos(th-kn)]); o+=[hip+[14*(1-2*off),0],k,an]
            ar=-.42*math.sin(q); e=sh+[12*(1-2*off),6]+92*np.array([math.sin(ar),math.cos(ar)]); w=e+86*np.array([math.sin(ar+.35+.2*math.sin(-q)),math.cos(ar+.35)]); o+=[sh+[16*(1-2*off),4],e,w]
        return np.array([hd]+o)*s
    def f(t):
        # stands still at first (phase eases in and out on whole steps)
        w=float(np.interp(t,[0,2.3,2.9,13.0,13.6,15],[0,0,.35,11.5,12,12])); p=TAU*w+.35; im=B.copy(); P=body(p); fl_=ease(9.4,10.2,t)-ease(12.6,13.3,t); ys=math.cos(math.pi*fl_)
        lay=np.zeros((H,W,3),'f4'); c=np.zeros((H,W,3),'u1'); x0=CX; 
        for q in P: disc(c,(x0+q[0],CY-20+q[1]*ys),17,(190,255,220))
        gl=fl(c); k=hold(t,6.4,9.6,.5)*.0
        mv=ease(2.3,2.9,t)*(1-ease(13.0,13.6,t)); 
        for i in range(9):   # floor marks pass by while it walks
            xx=((i*150-w*330)%1350)-135; line(c,(xx,CY+365),(xx+70,CY+365),(30,90,66),6)
        return np.maximum(im,bloom(fl(c)*.9))
    return f
def _bar(c,pts,cols):   # painter's helper
    for d,p,col in sorted(pts,key=lambda q:q[0]): poly(c,p,col)
@scene('penrose',('AN IMPOSSIBLE','TRIANGLE'),'It cannot exist. Until you turn it.',(255,215,130),[(0,'CAN YOU BUILD THIS?'),(4,'TURN IT AROUND',1),(8.4,'THERE IS THE TRICK',1),(13.4,'CAN YOU BUILD THIS?')],"This Triangle Is Impossible 🔺 Until It Turns","From one side it is a perfect impossible triangle. Turn it around and you see how it is done. Did you guess the trick? Comment 👇\n\n#opticalillusion #illusion #impossible",(4,8.4,11.8),bg=(1,.7,.3))
def _():
    B=BG8((1,.7,.3)); n=6; bl=[]
    for i in range(n): bl.append((i,0,0))
    for i in range(1,n): bl.append((n-1,i,0))
    for i in range(1,n): bl.append((n-1,n-1,i))
    # seen along (1,1,1) the ends (0,0,0) and (n-1,n-1,n-1) overlap: that closes the triangle
    ctr=np.array([(n-1)*.62,(n-1)*.5,(n-1)*.38]); Fc=[((1,0,0),(255,190,80)),((0,1,0),(230,95,60)),((0,0,1),(255,240,200)),((-1,0,0),(150,80,160)),((0,-1,0),(120,60,150)),((0,0,-1),(90,50,140))]
    v=np.array([1,1,1])/math.sqrt(3); up=np.array([0,0,1.]); up=up-v*(up@v); up/=np.linalg.norm(up); rt=np.cross(up,v)
    occ=set(bl); sc=118.; CC=np.array([np.array(b)+[i,j,k]-ctr for b in bl for i in(-.5,.5) for j in(-.5,.5) for k in(-.5,.5)])
    def f(t):
        k=ease(3.8,7.0,t)*(1-ease(11.4,14.2,t)); a=k*math.radians(64)+0; tl=k*math.radians(-14); c=B.copy()
        ca,sa=math.cos(a),math.sin(a); vv=v*ca+rt*sa; r2=rt*ca-v*sa; u2=up; vv2=vv*math.cos(tl)+u2*math.sin(tl); u3=u2*math.cos(tl)-vv*math.sin(tl); Q=[]; px,py=CC@r2,CC@u3; ox,oy=(px.max()+px.min())/2,(py.max()+py.min())/2; z_=min(sc,900/(px.max()-px.min()),800/(py.max()-py.min()))
        for b in bl:
            for nrm,col in Fc:
                nn=np.array(nrm); 
                if tuple(np.array(b)+nn) in occ or nn@vv2<=1e-6: continue
                o=np.array(b)-ctr+nn*.5; e1=np.array([nn[1],nn[2],nn[0]])*.5; e2=np.array([nn[2],nn[0],nn[1]])*.5; q=[o+e1+e2,o+e1-e2,o-e1-e2,o-e1+e2]; p=[(CX+(w@r2-ox)*z_,CY-(w@u3-oy)*z_) for w in q]; dep=(np.array(b)-ctr)@vv2
                Q.append((dep,p,col,b,nrm))
        Q.sort(key=lambda z:z[0])
        # in the lined-up view the far end must cover the near end: cut the last block so that the bars seem to interlock
        for d,p,col,b,nrm in Q:
            if k<.02 and b==(n-1,n-1,n-1) and False: continue
            poly(c,p,col); 
            for i in range(4): line(c,p[i],p[(i+1)%4],mix(col,(0,0,0),.22),2,False)
        if k<.6:   # hide the overlap: redraw the first bar's faces over the top block on one half
            pass
        return glow(fl(c),.35)
    return f
@scene('rubin',('A VASE, OR','TWO GHOSTS?'),'You can only see one at a time.',(255,170,200),[(0,'WHAT DO YOU SEE FIRST?'),(4.4,'A SPINNING VASE',1),(8,'TWO GHOSTS TALKING',1),(11.6,'WHAT DO YOU SEE FIRST?')],"A Vase or Two Ghosts? 👻 What Did You See First?","Look at the middle and it is a vase. Look at the sides and it is two faces. What did you see first? Comment 👇\n\nBased on Rubin's vase.\n\n#opticalillusion #illusion #whatdoyousee",(4.4,8,11.6),bg=(1,.4,.6))
def _():
    B=BGD((1,.4,.6)); ys=np.arange(Y0,Y1)+.5; u=(ys-CY)/440.
    # face profile (half width of the vase) by height: forehead, brow, nose, lips, chin, neck
    K=np.array([(-1.1,395),(-1.0,385),(-.86,300),(-.7,222),(-.52,196),(-.40,192),(-.31,216),(-.2,178),(-.08,128),(.0,104),(.055,112),(.10,168),(.16,172),(.205,136),(.25,130),(.29,164),(.325,168),(.36,140),(.40,134),(.445,176),(.50,186),(.56,146),(.63,124),(.70,150),(.78,236),(.86,300),(1.0,350),(1.1,360)]); from scipy.interpolate import PchipInterpolator as PI
    base=PI(K[:,0],K[:,1])(u)
    def f(t):
        talk=(.5-.5*math.cos(TAU*round(DUR*1.6)*t/DUR))*ss(7.8,8.4,t)*(1-ss(11.2,11.8,t)); q=np.exp(-((u-.27)/.05)**2)-0; hw=(base+talk*26*np.exp(-((u-.27)/.045)**2)+0)[:,None]; d=hw-np.abs(GX); v=sm(d)[...,None]
        vk=hold(t,4.4,8.0,.8); fk=hold(t,8,11.6,.8); th=np.arcsin(np.clip(GX/hw,-1,1)); sh=(.35+.65*np.cos(th-.6).clip(0,1))[...,None]; pat=(.5+.5*np.sign(np.sin(8*(th+TAU*t/DUR*3))*np.sin(18*u[:,None])))[...,None]; V=rgb(255,236,214)*np.ones_like(sh); V2=(rgb(255,205,120)*(1-pat*.45)+rgb(150,40,90)*pat*.45)*sh; V=V*(1-vk)+V2*vk
        G=np.zeros_like(V)+rgb(96,22,66); ex=np.hypot((np.abs(GX)-352)/26.,(GY+148)/44.); 
        G2=(np.zeros_like(V)+rgb(150,120,255))*(1-(sm((1-ex)*26))[...,None])+rgb(24,18,50)*sm((1-ex)*26)[...,None]; G=G*(1-fk)+G2*fk; V=V*(1-fk*.88)
        return panel(B.copy(),(V*v+G*(1-v)).astype('f4'))
    return f
@scene('duck',('DUCK OR','RABBIT?'),'Be honest. Which came first?',(255,235,120),[(0,'WHAT DID YOU SEE FIRST?'),(4.4,'A DUCK SAYS QUACK',1),(8,'A RABBIT HAS EARS',1),(11.6,'WHAT DID YOU SEE FIRST?')],"Duck or Rabbit? 🦆🐰 What Did You See First?","One drawing, two animals. The beak and the ears are the same shape. What did you see first? Comment 👇\n\n#opticalillusion #illusion #duckorrabbit",(4.4,8,11.6),bg=(.9,.8,.2))
def _():
    B=BG8((.8,.7,.2)); from scipy.interpolate import splprep,splev
    def cl(P,n=160): P=np.array(P+[P[0]],float); tck,_u=splprep(P.T,s=0,per=1); return np.stack(splev(np.linspace(0,1,n),tck),1)
    headb=cl([(150,-190),(250,-130),(292,-20),(262,40),(285,95),(230,190),(190,330),(210,470),(-60,470),(-20,330),(-70,200),(-120,90),(-125,-30),(-70,-130),(30,-195)])
    def f(t):
        c=B.copy(); poly(c,[(30,Y0),(W-30,Y0),(W-30,Y1),(30,Y1)],(255,226,130)); dk=hold(t,4.4,8,.6); rb=hold(t,8,11.6,.6); flap=math.sin(TAU*24*t/DUR)*dk; ear=math.sin(TAU*12*t/DUR)*rb; rot=math.radians(4*math.sin(TAU*2*t/DUR)); O=np.array([CX+60,CY-20.]); R=R_(rot); T_=lambda P:(np.array(P)*[1,1])@R.T+O
        col=(255,150,70)
        up=T_(np.array([(-60,-120),(-200,-165),(-340,-150),(-440,-118),(-462,-92),(-430,-72),(-300,-62),(-180,-40),(-90,0)])@R_(-.05*ear-.06*flap).T); lo=T_(np.array([(-95,-20),(-190,-22),(-310,-28),(-420,-20),(-452,8),(-420,34),(-300,52),(-180,70),(-90,85)])@R_(.05*ear+.10*flap).T)
        from scipy.interpolate import splprep as sp
        for Q,cc in ((lo,mix(col,(180,80,20),.0)),(up,col)): tck,_=sp(Q.T,s=0); poly(c,np.stack(splev(np.linspace(0,1,80),tck),1),cc)
        tck=None; poly(c,T_(headb),col)
        inn=over(c,c,0)
        d=c.copy()
        for Q in (np.array([(-110,-112),(-240,-128),(-380,-104),(-240,-92)]),np.array([(-120,14),(-240,8),(-380,8),(-240,30)])): poly(d,T_(Q@R_(-.05*ear).T),(255,196,150))
        c=over(c,d,rb)
        e=T_([(40,-62)])[0]; disc(c,e,40,(255,255,255)); bl=0; lk=(-1*dk+1*rb); disc(c,(e[0]+14*lk,e[1]+4),23,(30,20,40)); disc(c,(e[0]+14*lk+7,e[1]-5),7,(255,255,255))
        d=c.copy(); m=T_([(284,68)])[0]; disc(d,m,17,(190,70,60)); 
        for q in (-.35,0,.35): line(d,m,m+80*np.array([math.cos(q+rot),math.sin(q+rot)]),(150,80,40),4)
        c=over(c,d,rb); c[Y1:]=B[Y1:]; c[:Y0]=B[:Y0]; return fl(c)
    return f
@scene('choc',('FREE CHOCOLATE','FOREVER?'),'Cut. Move. Take one piece.',(255,200,140),[(0,'24 PIECES'),(2.4,'CUT IT',1),(4.6,'MOVE THE PARTS',1),(7.4,'TAKE ONE PIECE',1),(9.6,'STILL A FULL BAR?',1),(12.4,'WHERE DID IT COME FROM?')],"Free Chocolate Forever? 🍫 Find the Trick","Cut the bar, move the parts, take one piece, and the bar still looks whole. Where does the extra piece come from? Comment 👇\n\n#opticalillusion #illusion #puzzle",(2.4,4.6,7.4,9.6),bg=(1,.5,.2))
def _():
    B=BG8((.9,.45,.2)); nx,ny=4,6; w,h=138.,122.; X0,Y_=CX-nx*w/2-62,CY-ny*h/2+62; tex=np.zeros((int(ny*h),int(nx*w),3),'u1')
    for j in range(ny):
        for i in range(nx):
            x,y=i*w,j*h; a=lambda q:[(x+q,y+q),(x+w-q,y+q),(x+w-q,y+h-q),(x+q,y+h-q)]; poly(tex,a(0),(72,36,20)); o,n_=a(3),a(20)
            for e,co in ((0,(170,104,62)),(1,(96,52,30)),(2,(76,40,22)),(3,(146,86,50))): poly(tex,[o[e],o[(e+1)%4],n_[(e+1)%4],n_[e]],co)
            poly(tex,n_,(122,70,40)); ghost(tex,x+w/2,y+h/2+5,26,(142,86,52),eye=(98,54,30))
    # the cut climbs a quarter piece per column: swapping the two top parts lifts the left one a whole piece above the bar
    WW,HH=nx*w,ny*h; d_=h/4; yl=3.15*h; cut=lambda x:yl-x/w*d_
    def piece(c,P,off):
        P=np.array(P); m=np.zeros((H,W,3),'u1'); poly(m,P+off,(255,255,255)); L=cv2.warpAffine(tex,np.float32([[1,0,off[0]],[0,1,off[1]]]),(W,H),flags=cv2.INTER_LINEAR); a=m[...,:1].astype('f4')/255; c[:]=(c*(1-a)+L*a+.5).astype('u1')
    low=[(0,cut(0)),(WW,cut(WW)),(WW,HH),(0,HH)]; P2=[(w,0),(WW,0),(WW,cut(WW)),(w,cut(w))]; P1=[(0,h),(w,h),(w,cut(w)),(0,cut(0))]; C1=[(0,0),(w,0),(w,h),(0,h)]
    def f(t):
        c=B.copy(); O=np.array([X0,Y_]); L=1-ease(13.5,14.7,t); mv=ease(5.0,6.6,t)*L; op=(ease(4.4,5.0,t)-ease(6.7,7.3,t))*L; tk=ease(7.8,9.2,t)*L
        piece(c,low,O); piece(c,P2,O+np.array([-w,d_])*mv+[0,-30*op]); up=O+np.array([3*w,-3*d_])*mv+[0,-30*op-70*math.sin(math.pi*mv)]; piece(c,P1,up); piece(c,C1,up*(1-tk)+np.array([CX+WW/2+18,Y_+HH*.62])*tk+[0,-120*math.sin(math.pi*tk)+(6*math.sin(TAU*t)*tk)])
        if 2.3<t<5:
            d=c.copy(); u=ease(2.4,3.3,t); q=ease(3.4,4.1,t); a=O+[0,cut(0)]; b=O+[WW,cut(WW)]; line(d,a,a+(b-a)*u,(255,240,120),7)
            if q>0: line(d,O+[w,cut(w)],O+[w,cut(w)*(1-q)],(255,240,120),7)
            c=over(c,d,1-ease(4.4,4.9,t))
        return fl(c)
    return f
