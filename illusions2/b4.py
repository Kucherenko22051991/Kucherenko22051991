from base import *
from b2 import ghsdf
from b3 import _dino
from numba import njit
@scene('stairs',('THESE STAIRS','NEVER END'),'Always up. Never higher.',(150,220,255),[(0,'FOLLOW THE RED GHOST'),(5,'IT ONLY GOES UP',1),(9,'AND IT IS BACK AGAIN',1),(12.4,'FOLLOW THE RED GHOST')],"These Stairs Never End 👻 They Only Go Up","Every step goes up, and still the ghosts come back to the start. Can you find the mistake? Comment 👇\n\nBased on the Penrose stairs.\n\n#opticalillusion #illusion #impossible",(5,9,12.4),bg=(.35,.55,1))
def _():
    B=BG8((.35,.55,1)); a,b=128.,76.; ex=np.array([a,b]); ey=np.array([-a,b]); ns=[(-ex,2),(-ey,2),(ex,4),(ey,4)]; N=12; h=b*4/N; P=[]; p=np.array([0.,0.])
    for d,n in ns:
        for i in range(n): P.append(p.copy()); p=p+d-[0,h]
    assert np.abs(p).max()<1e-6; P=np.array(P); P-= (P.max(0)+P.min(0))/2; P+=[CX,CY-30]; o=np.argsort(P[:,1],kind='stable'); wall=190
    top=np.array([(0,-b),(a,0),(0,b),(-a,0)])
    def f(t):
        c=B.copy(); q=[(t/DUR*24+2*g)%N for g in range(6)]; cols=[(255,80,95)]+[(255,255,255)]*5; G=[]
        for g,s in enumerate(q):
            i=int(s); u=s-i; m=ease(.45,1,u); x=P[i]*(1-m)+P[(i+1)%N]*m-[0,46*math.sin(math.pi*m)]; G.append((i if m<.5 else (i+1)%N,x,cols[g]))
        for i in o:
            T=P[i]+top; poly(c,[T[3],T[2],T[2]+[0,wall],T[3]+[0,wall]],(52,78,150)); poly(c,[T[2],T[1],T[1]+[0,wall],T[2]+[0,wall]],(84,122,215)); poly(c,T,(205,226,255))
            for e in range(4): line(c,T[e],T[(e+1)%4],(120,150,215),2,False)
        for i in range(0): pass
        # after the blocks are in place each ghost is drawn on its own step, back to front
        for i,x,co in sorted(G,key=lambda z:z[1][1]): cv2.ellipse(c,(int(x[0]),int(x[1]+6)),(38,17),0,0,360,(120,145,200),-1,cv2.LINE_AA); ghost(c,x[0],x[1]-34,40,co,ph=t*5)
        return glow(fl(c),.4)
    return f
@scene('mirror',('ROUND OR','SQUARE?'),'The mirror disagrees.',(150,235,255),[(0,'ONE TUBE, TWO SHAPES'),(4.2,'TURN IT AROUND',1),(8.2,'NOW THEY SWAP',1),(12,'ONE TUBE, TWO SHAPES')],"Round or Square? 🪞 The Mirror Disagrees","It is one single tube. Its rim goes up and down, so the front looks round and the mirror looks square. Did you figure it out? Comment 👇\n\nBased on the ambiguous cylinder illusion by Kokichi Sugihara.\n\n#opticalillusion #illusion #mirror",(4.2,8.2,12),bg=(.2,.6,.9))
def _():
    B=BG8((.2,.6,.9)); n=240; R=1.; th=np.linspace(0,TAU,n,endpoint=False); x=np.cos(th); sgn=np.where(np.sin(th)>=0,1.,-1.); a=np.sqrt(np.clip(1-x*x,0,1)); b=1-np.abs(x)
    b=np.clip(1.0-np.abs(x),0,1)*1.0
    y=sgn*(a+b)/2; z=-sgn*(a-b)/2; C_=np.stack([x,y,z],1); hgt=1.05
    def tube(c,ang,view,ox,oy,s):
        ca,sa=math.cos(ang),math.sin(ang); X=C_[:,0]*ca-C_[:,1]*sa; Y=C_[:,0]*sa+C_[:,1]*ca; Z=C_[:,2]; v=1 if view==0 else -1
        px=ox+s*X; py=oy+s*(v*Y-Z); T=np.stack([px,py],1); Bt=T+[0,hgt*s]; dep=v*Y   # larger = nearer
        out=[]
        for i in range(n):
            j=(i+1)%n; nx=(T[j,0]-T[i,0])*(-v); near=dep[i]+dep[j]; front=(T[j,0]-T[i,0])*(1 if v>0 else -1)<0   # outer side faces the viewer
            e=T[j]-T[i]; sh=.5+.5*math.cos(th[i]+ang*1-(.7 if v>0 else -.7+math.pi*0)); out.append((near,i,j,front,sh))
        for near,i,j,front,sh in sorted(out,key=lambda q:q[0]):
            q=[T[i],T[j],Bt[j],Bt[i]]; co=mix((20,90,150),(110,225,255),.15+.85*sh) if front else mix((10,40,80),(30,110,165),1-sh); poly(c,q,co); 
        for i in range(n): line(c,T[i],T[(i+1)%n],(245,252,255),11,False); disc(c,T[i],5.5,(245,252,255))
    def f(t):
        c=B.copy(); ang=math.pi*(ease(4.3,8.0,t)+ease(11.6,14.9,t)); M=[(CX-350,Y0+8),(CX+350,Y0+8),(CX+350,Y0+440),(CX-350,Y0+440)]; poly(c,M,(24,52,84)); poly(c,[(CX-250,Y0+8),(CX-150,Y0+8),(CX-330,Y0+440),(CX-350,Y0+440),(CX-350,Y0+230)],(32,66,102)); poly(c,[(30,Y0+440),(W-30,Y0+440),(W-30,Y1),(30,Y1)],(20,34,62))
        d=c.copy(); tube(d,ang,1,CX,Y0+190,150); m=np.zeros_like(c); poly(m,M,(255,255,255)); mm=m[...,:1]/255.; c=(c*(1-mm)+(d*.86+np.array([14,30,46])*.14)*mm).astype('u1')
        for i in range(4): line(c,M[i],M[(i+1)%4],(255,214,130),16)
        tube(c,ang,0,CX,Y0+618,158); return glow(fl(c),.35)
    return f
@scene('schroder',('TURN THESE STAIRS','UPSIDE DOWN'),'They look the same both ways.',(255,220,120),[(0,'THE GHOST CAN CLIMB THEM'),(3.6,'ROTATE THE PICTURE',1),(6.6,'STILL STAIRS?',1),(9.4,'ROTATE IT AGAIN',1),(12.4,'THE GHOST CAN CLIMB THEM')],"Turn These Stairs Upside Down 🙃 Nothing Changes","The picture turns all the way over and you can still climb the stairs. Which wall is in front? Comment 👇\n\nBased on the Schröder stairs.\n\n#opticalillusion #illusion #impossible",(3.6,6.6,9.4),bg=(1,.7,.2))
def _():
    B=BG8((1,.7,.2)); n=5; sx,sy=118.,88.; E=np.array([-190.,-120.]); A=np.array([-(n*sx)/2,(n*sy)/2])-E/2; z=[A.copy()]
    for i in range(n): z.append(z[-1]+[0,-sy]); z.append(z[-1]+[sx,0])
    z=np.array(z); z=z  # front zigzag, z+E = back zigzag
    def f(t):
        c=B.copy(); r=math.pi*(ease(3.6,6.4,t)+ease(9.4,12.2,t)); Rm=np.array([[math.cos(r),-math.sin(r)],[math.sin(r),math.cos(r)]]); O=np.array([CX,CY+10.]); tr=lambda P:np.asarray(P)@Rm.T+O
        w1=np.concatenate([z,[[z[-1][0],z[0][1]]]]); zb=z+E; w2=np.concatenate([zb,[[zb[0][0],zb[-1][1]]]])
        # two walls and the frame, mirror images of each other under a half turn
        poly(c,tr(w2),(226,120,60)); poly(c,tr(w1),(226,120,60))
        for i in range(2*n): poly(c,tr([z[i],z[i+1],zb[i+1],zb[i]]),(150,52,84) if i%2==0 else (255,226,150))
        for P in (w1,w2):
            q=tr(P)
            for i in range(len(q)): line(c,q[i],q[(i+1)%len(q)],(40,14,40),6)
        for i in range(2*n+1): line(c,tr([z[i]])[0],tr([zb[i]])[0],(40,14,40),6)
        for lo,hi,up in ((0,3.5,1),(6.5,9.3,1),(12.4,15.1,1)):
            k=hold(t,lo,hi,.35) if lo>0 else 1-ease(3.15,3.5,t); 
            if lo==12.4: k=ease(12.4,12.75,t)
            if k>0:
                tt=(t-lo)/(hi-lo) if lo!=12.4 else 0; s=min(n-1.001,(0.6+tt*3.6)) if lo<12 else .6*1; i=int(s); u=ease(.4,1,s-i); m=lambda j:(z[2*j+1]+z[min(2*j+2,2*n)])/2+E/2; p=m(i)*(1-u)+m(min(i+1,n-1))*u-[0,50*math.sin(math.pi*u)]; d=c.copy(); ghost(d,O[0]+p[0],O[1]+p[1]-36,42,ph=t*5); c=over(c,d,k)
        return glow(fl(c),.4)
    return f
@scene('curve',('THIS BALL FALLS','STRAIGHT DOWN'),"Look at the ghost, not at the ball.",(255,160,120),[(0,'LOOK AT THE GHOST'),(5,'NOW LOOK AT THE BALL',1),(8.8,'IT WAS ALWAYS STRAIGHT',1),(12,'LOOK AT THE GHOST')],"This Ball Falls Straight Down ⚾ Don't Look at It","Look at the ghost and the ball curves away. Look at the ball and it falls straight. Which way did it bend for you? Comment 👇\n\nBased on the curveball illusion.\n\n#opticalillusion #illusion #braintest",(5,8.8,12),bg=(1,.4,.25))
def _():
    B=BG8((.5,.3,.6)); 
    def f(t):
        c=B.copy(); poly(c,[(30,Y0),(W-30,Y0),(W-30,Y1),(30,Y1)],(118,118,122)); n=8; u=(t*n/DUR)%1; y=Y0+70+u*(Y1-Y0-140); x=CX+270; r=80; g=hold(t,8.6,12.2,.5)
        if g>0: d=c.copy(); line(d,(x,Y0+20),(x,Y1-20),(255,230,120),6); c=over(c,d,g)
        S_=2*r+4; yy,xx=np.mgrid[0:S_,0:S_]+.5; X,Y=xx-S_/2,yy-S_/2; q=np.hypot(X,Y); nxs=np.arcsin(np.clip(X/r,-1,1)); st=np.sin(2*math.pi*(X/44.)+TAU*5.0*t*1.0); L=.5+.48*st*np.exp(-(q/(r*.62))**4*.5); m=np.clip(r-q,0,1)*(1-np.clip((q-r*.75)/(r*.25),0,1))**.8; y0,x0=int(round(y-S_/2)),int(round(x-S_/2)); P=c[y0:y0+S_,x0:x0+S_]; P[:]=(P*(1-m[...,None])+(L*255)[...,None]*m[...,None]+.5).astype('u1')
        look=(1,(y-CY)/420) if 5<t<12 else (0,0); ghost(c,CX-270,CY,58,look=look,ph=t*3); return fl(c)
    return f
@scene('silence',('THE COLORS NEVER','STOP CHANGING'),'Look at the ghost in the center.',(200,160,255),[(0,'THE DOTS CHANGE COLOR'),(3.6,'SPIN: DID THEY STOP?',1),(7.2,'NO. THEY NEVER STOPPED',1),(10.8,'SPIN: DID THEY STOP?',1),(14.4,'THE DOTS CHANGE COLOR')],"The Colors Never Stop Changing 🌈 Until They Spin","Every dot keeps changing color at the same speed all the time. When the ring turns, the change seems to freeze. Did it stop for you? Comment 👇\n\nBased on the silencing illusion by Jordan Suchow and George Alvarez.\n\n#opticalillusion #illusion #mindblown",(3.6,7.2,10.8),bg=(.5,.3,1))
def _():
    import colorsys; B=BG8((.4,.3,.9)); rg=np.random.default_rng(6); D=[]; 
    while len(D)<112:
        r=rg.uniform(170,440); a=rg.uniform(0,TAU); p=(r*math.cos(a),r*math.sin(a))
        if all(math.hypot(p[0]-q[0],p[1]-q[1])>58 for q in D): D.append((p[0],p[1],rg.random()))
        elif rg.random()<.0004: break
    def f(t):
        c=B.copy(); 
        def I(u): return 0
        # turning speed: zero, then quick rocking, then zero again
        k1,k2=hold(t,3.6,7.2,.35),hold(t,10.8,14.4,.35); a=0
        for k0,k in ((3.6,k1),(10.8,k2)): a+=k*math.sin(TAU*(t-k0)/1.8*1.0)*math.radians(62) 
        ca,sa=math.cos(a),math.sin(a)
        for x,y,h in D: q=colorsys.hsv_to_rgb((h+t*12/DUR*1.)%1,.85,1.); disc(c,(CX+x*ca-y*sa,CY+x*sa+y*ca),25,[v*255 for v in q])
        ghost(c,CX,CY,54,ph=t*3); return glow(fl(c),.45)
    return f
def _village(ch):   # ch 0..1 : the slow change
    c=np.zeros((H,W,3),'u1')
    for y in range(Y0,Y1): c[y]=mix((90,70,190),(255,170,130),((y-Y0)/(Y1-Y0))**1.1)
    disc(c,(CX-280,Y0+170),70,(255,240,190)); poly(c,[(0,CY+120),(230,CY-90),(430,CY+60),(690,CY-140),(1080,CY+110),(1080,H),(0,H)],(86,56,140)); poly(c,[(0,CY+190),(500,CY+130),(1080,CY+200),(1080,H),(0,H)],(48,110,90))
    # house, its roof and door
    poly(c,[(620,CY-10),(880,CY-10),(880,CY+230),(620,CY+230)],(245,220,190)); poly(c,[(585,CY-5),(750,CY-150),(915,CY-5)],mix((210,60,70),(60,110,220),ch)); poly(c,[(710,CY+90),(790,CY+90),(790,CY+230),(710,CY+230)],(110,60,50))
    for x in (640,810): poly(c,[(x,CY+30),(x+48,CY+30),(x+48,CY+78),(x,CY+78)],(255,235,130))
    for x,s in ((130,1.),(990,.8)): line(c,(x,CY+240),(x,CY+90),(90,54,44),26*s); disc(c,(x,CY+30),92*s,(40,150,90)); disc(c,(x-50*s,CY+80),62*s,(34,132,80)); disc(c,(x+52*s,CY+76),64*s,(46,162,98))
    d=c.copy(); line(d,(960-40,Y0+120),(960-40,Y0+120),(0,0,0),1); 
    for q in ((0,0,44),(50,-18,54),(104,0,42),(50,14,48)): disc(d,(640+q[0],Y0+130+q[1]),q[2],(255,235,235))
    c=over(c,d,1-ch*.999); ghost(c,330,CY+230,86); ghost(c,500,CY+290,60,(255,190,215)); _dino(c,300,CY+15,44,(70,60,130),eye=(255,240,120)); return c
@scene('change',('SOMETHING IS CHANGING','RIGHT NOW'),'Two things, in fact.',(255,210,130),[(0,'WATCH VERY CLOSELY'),(9.0,'DID YOU SEE IT?',1),(10.6,'BEFORE',1),(11.7,'AFTER',1),(12.8,'BEFORE',1),(13.9,'AGAIN',1)],"Something Is Changing Right Now 👀 Can You Spot Both?","Two things in this picture change while you look at it. It happens so slowly that most eyes miss it. How many did you find? Comment 👇\n\n#opticalillusion #illusion #spotthedifference",(9,10.6,11.7,12.8),bg=(1,.6,.4))
def _():
    B=BG8((1,.6,.4)); A0=_village(0.); A1=_village(1.)
    def f(t):
        k=float(np.clip((t-.3)/8.5,0,1)); k=k*k*(3-2*k)
        if t>=10.6: k=0. if t<11.7 else 1. if t<12.8 else 0.
        c=B.copy(); s=cv2.addWeighted(A0,1-k,A1,k,0) if 0<k<1 else (A1 if k==1 else A0); c[Y0:Y1,30:W-30]=s[Y0:Y1,30:W-30]
        g=max(hold(t,10.7,13.8,.3),0)
        if g>0: d=c.copy(); ring(d,(692,Y0+130),130,(255,255,255),8); ring(d,(750,CY-70),190,(255,255,255),8); c=over(c,d,g)
        return fl(c)
    return f
@scene('count',('COUNT THE PASSES','OF THE ORANGE BALL'),'Only the white ghosts have it.',(255,235,130),[(0,'READY? COUNT'),(8.7,'7 PASSES. WELL DONE',1),(10.4,'BUT DID YOU SEE THIS?',1),(13.8,'WATCH IT AGAIN')],"Count the Passes 👻 Did You Miss Something Big?","Count how many times the white ghosts pass the ball. Then watch again. Did you see the visitor the first time? Be honest 👇\n\nInspired by the invisible gorilla experiment.\n\n#opticalillusion #illusion #attentiontest",(8.7,10.4,13.8),bg=(.5,.5,.9))
def _():
    B=BG8((.4,.4,.9)); wh=[0,1,2,1,0,2,0,1]; assert len(wh)-1==7; t0,dt=1.0,1.0
    def pos(i,t): a=TAU*(i/6)+TAU*t/DUR*2*(1 if i<9 else 1); return CX+330*math.cos(a+.6*math.sin(TAU*t/DUR*3+i)),CY+70+235*math.sin(a+.6*math.sin(TAU*t/DUR*3+i))
    def f(t):
        again=t>=10.4; T=t if not again else 3.2+(t-10.4)*1.35; T=T if t<13.8 else 0.; k=1.
        c=B.copy(); poly(c,[(30,Y0),(W-30,Y0),(W-30,Y1),(30,Y1)],(58,54,92)); poly(c,[(30,CY-40),(W-30,CY-40),(W-30,Y1),(30,Y1)],(84,78,122))
        x=W+330-(T-3.0)*(W+760)/5.0; 
        L=[(pos(i,T),i) for i in range(6)]; L.sort(key=lambda q:q[0][1]); dy=CY+40; dc=mix((38,34,62),(255,90,90),hold(t,10.6,13.7,.4))
        done=False
        for (px,py),i in L:
            if not done and py>dy+30: 
                if 0<T: _dino(c,x,dy-60,74,dc,flip=-1,leg=T*7,eye=(230,230,250)); done=True
            w=i%2==0; ghost(c,px,py,58,(255,255,255) if w else (30,28,48),eye=(24,22,48) if w else (200,200,230),ph=T*5+i)
        q=(T-t0)/dt; n=int(math.floor(q)); WH=lambda j:pos(2*wh[j],T)
        def fly(a,b,u): u=min(1,u/.62); p=np.array(a)*(1-u)+np.array(b)*u; return p[0],p[1]-10-150*u*(1-u)*4*.5
        if q<0: b=WH(0)
        elif n>=7: b=WH(7)
        else: b=fly(WH(n),WH(n+1),q-n)
        disc(c,(b[0],b[1]+30),30,(255,150,40)); disc(c,(b[0]-9,b[1]+21),7,(255,225,170))
        # second ball for the dark ghosts, to keep the eyes busy
        dk=[1,2,0,1,2,0,2,1,0,1,2]; q2=(T-.5)/.9; n2=max(0,min(9,int(math.floor(q2)))); u2=np.clip(q2-n2,0,1); b=fly(pos(2*dk[n2]+1,T),pos(2*dk[n2+1]+1,T),u2); disc(c,(b[0],b[1]+30),26,(90,220,140))
        c[:Y0]=B[:Y0]; c[Y1:]=B[Y1:]; c[:,:30]=B[:,:30]; c[:,W-30:]=B[:,W-30:]; return fl(c)
    return f
@scene('async',('THESE TWO GHOSTS','BLINK TOGETHER'),'Not one after the other.',(190,200,255),[(0,'THEY TAKE TURNS, RIGHT?'),(5.2,'REMOVE THE FRAMES',1),(8.8,'ALWAYS TOGETHER',1),(11.6,'THEY TAKE TURNS, RIGHT?')],"These Two Ghosts Blink Together 👻 Your Brain Says No","Both ghosts have the same gray at every moment. The frames make it look like they take turns. Did you see it? Comment 👇\n\nBased on the contrast asynchrony illusion.\n\n#opticalillusion #illusion #braintest",(5.2,8.8,11.6),bg=(.4,.45,.8))
def _():
    B=BG8((.4,.45,.8))
    def f(t):
        c=B.copy(); G=(110,110,116); poly(c,[(30,Y0),(W-30,Y0),(W-30,Y1),(30,Y1)],G); g=128+92*math.sin(TAU*15*t/DUR); k=1-hold(t,5.2,12.0,.9); d=c.copy(); disc(d,(CX-240,CY),218,(6,6,10)); disc(d,(CX+240,CY),218,(252,252,255)); c=over(c,d,k); 
        j=hold(t,8.6,11.7,.5)
        if j>0: d=c.copy(); line(d,(CX-240,CY+20),(CX+240,CY+20),(g,g,g),60); c=over(c,d,j)
        for x in (-240,240): ghost(c,CX+x,CY,118,(g,g,g),eye=(110,60,160)); 
        return fl(c)
    return f
@scene('blind',('MAKE THE GHOST','DISAPPEAR'),'Hold the phone close to your face.',(255,170,190),[(0,'CLOSE YOUR LEFT EYE'),(3.0,'LOOK ONLY AT THE CROSS',1),(6.6,'MOVE THE PHONE SLOWLY',1),(10.4,'DID IT VANISH?',1),(13.4,'CLOSE YOUR LEFT EYE')],"Make This Ghost Disappear 👻 With One Eye Closed","Close your left eye, look at the cross with your right eye and move the phone slowly closer and farther. At one point the ghost vanishes. That is your blind spot. Did it work? Comment 👇\n\n#opticalillusion #illusion #blindspot",(3,6.6,10.4),bg=(1,.35,.5))
def _():
    B=BG8((1,.35,.5))
    def f(t):
        c=B.copy(); poly(c,[(30,Y0),(W-30,Y0),(W-30,Y1),(30,Y1)],(255,214,90))
        for y in range(Y0+24,Y1,58): line(c,(30,y),(W-30,y),(250,150,60),13,False)
        x0=112; s=1+.10*math.sin(TAU*10*t/DUR); disc(c,(x0,CY),66,(255,250,235)); line(c,(x0-38*s,CY),(x0+38*s,CY),(210,30,60),16); line(c,(x0,CY-38*s),(x0,CY+38*s),(210,30,60),16)
        x=CX+300+75*math.sin(TAU*2*t/DUR-math.pi/2); ghost(c,x,CY,62,(255,255,255),ph=t*4); return fl(c)
    return f
@scene('jastrow',('WHICH PIECE','IS BIGGER?'),'Look again after they switch.',(255,190,110),[(0,'THE LOWER ONE, RIGHT?'),(3.6,'SWITCH THEM',1),(6.6,'WAIT. NOW THE OTHER ONE?',1),(9.4,'PUT ONE ON THE OTHER',1),(12.0,'EXACTLY THE SAME',1),(14.4,'THE LOWER ONE, RIGHT?')],"Which Piece Is Bigger? 🛤️ Watch Them Switch","The lower piece always looks bigger, even after they switch places. Put one on top of the other and they are identical. Did you guess right? Comment 👇\n\nBased on the Jastrow illusion.\n\n#opticalillusion #illusion #braintest",(3.6,6.6,9.4,12),bg=(1,.6,.25))
def _():
    B=BG8((1,.6,.25)); r0,r1=470.,730.; h_=math.radians(31); a=np.linspace(-h_,h_,60); arc=np.concatenate([np.stack([r1*np.sin(a),-r1*np.cos(a)],1),np.stack([r0*np.sin(a[::-1]),-r0*np.cos(a[::-1])],1)]); arc[:,1]+=600
    def pc(c,o,col,al=1):
        d=c.copy(); P=arc+o; poly(d,P,col); 
        for i in range(len(P)): line(d,P[i],P[(i+1)%len(P)],(255,250,240),7)
        ghost(d,o[0],o[1]+5,62,(255,250,240)); return over(c,d,al)
    def f(t):
        c=B.copy(); s=ease(3.7,6.0,t)*(1-ease(14.0,14.99,t)) ; m=ease(9.5,11.6,t)*(1-ease(13.4,14.2,t)); u,l=np.array([CX,CY-170.]),np.array([CX,CY+165.]); w=math.sin(math.pi*s)*0
        pa=u*(1-s)+l*s+[-330*math.sin(math.pi*s)*.35,0]; pb=l*(1-s)+u*s+[330*math.sin(math.pi*s)*.35,0]; mid=(u+l)/2; pa=pa*(1-m)+mid*m; pb=pb*(1-m)+mid*m
        for o,co in sorted([(pa,(70,150,255)),(pb,(255,110,80))],key=lambda q:q[0][1]): c=pc(c,o,co,1-.45*m)
        return glow(fl(c),.35)
    return f
