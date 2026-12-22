from base import *
HUE=[(255,95,120),(255,150,70),(255,215,80),(120,235,130),(70,225,220),(90,160,255),(160,120,255),(245,120,225)]
@scene('tusi',('THIS WHEEL','IS NOT ROLLING'),'Every ghost moves in a straight line.',(255,205,120),[(0,'LOOKS LIKE A ROLLING WHEEL'),(4.6,'WATCH ONE GHOST',1),(8.2,'ONLY STRAIGHT LINES',1),(11.6,'LOOKS LIKE A ROLLING WHEEL')],"This Wheel Is NOT Rolling 👻 Watch One Ghost","Eight ghosts, eight straight lines. Not one of them ever turns. Could you see it before the rails appeared? Comment 👇\n\n#opticalillusion #illusion #ghost",(4.6,8.2,11.6),bg=(.5,.25,1))
def _():
    B=BG8((.5,.25,1)); R=395
    def f(t):
        c=B.copy(); r=hold(t,8.0,14.6,1.); one=hold(t,4.4,8.3,.6); w=TAU*6*t/DUR
        cv2.circle(c,(CX,CY),R+75,(70,50,130),3,cv2.LINE_AA)
        if r>0:
            d=c.copy()
            for i in range(8): a=math.pi*i/8; u=np.array([math.cos(a),math.sin(a)]); line(d,(CX,CY)-u*R,(CX,CY)+u*R,mix((60,45,110),HUE[i],.55),5)
            c=over(c,d,r)
        if one>0: d=c.copy(); line(d,(CX-R,CY),(CX+R,CY),(120,60,80),5); c=over(c,d,one)
        P=[]
        for i in range(8): a=math.pi*i/8; q=R*math.cos(w-a); P.append((CX+q*math.cos(a),CY+q*math.sin(a)))
        for i in range(7,-1,-1): k=1 if i==0 else 1-.88*one; d=c.copy(); ghost(d,*P[i],58,HUE[i],ph=t*4); c=over(c,d,k)
        return glow(fl(c),.7)
    return f
@scene('hering',('THE BLUE LINES','ARE STRAIGHT'),'Your brain bends them.',(110,190,255),[(0,'THEY BEND OUTWARD, RIGHT?'),(5,'REMOVE THE RAYS',1),(8.4,'PERFECTLY STRAIGHT',1),(11,'THEY BEND OUTWARD, RIGHT?')],"These Lines Are Perfectly Straight 📏 Your Brain Bends Them","The two blue lines never bend. The rays trick your brain into seeing a curve. Did they look curved to you? Comment 👇\n\n#opticalillusion #illusion #braintest",(5,8.4,11),bg=(1,.35,.3))
def _():
    B=BG8((1,.35,.3)); N=56
    def f(t):
        c=B.copy(); k=1-hold(t,5,11.2,.9); d=c.copy(); rot=TAU*t/DUR*2/N*4
        if k>0:
            for i in range(N):
                a=TAU*i/N+rot; u=np.array([math.cos(a),math.sin(a)]); L=min(500/max(abs(u[0]),1e-3),465/max(abs(u[1]),1e-3)); line(d,(CX,CY)+u*16,(CX,CY)+u*L,(255,150,90) if i%2 else (255,95,110),5,False)
            for j in range(5):
                q=((j+t*.5*1.0)%5)/5 if False else ((j/5+t*8/DUR/5*2)%1); disc(d,(CX,CY),0,(0,0,0)); ring(d,(CX,CY),30+q**1.6*430,mix((40,15,30),(255,190,120),.45*math.sin(math.pi*q)),4)
        c=over(c,d,k)
        for x in (-165,165): line(c,(CX+x,CY-455),(CX+x,CY+455),(80,175,255),17,False)
        if t>8:
            q=hold(t,8.2,11.4,.4); d=c.copy()
            for x in (-165,165):
                for s in (-20,20):
                    for y in range(-450,450,36): line(d,(CX+x+s,CY+y),(CX+x+s,CY+y+18),(255,255,255),3,False)
            c=over(c,d,q)
        return glow(fl(c),.6)
    return f
@scene('zollner',('ARE THESE LINES','PARALLEL?'),'Watch the long lines, not the short ones.',(140,255,190),[(0,'THEY TILT BACK AND FORTH'),(6,'REMOVE THE SHORT LINES',1),(8.6,'THEY NEVER MOVED',1),(11.4,'THEY TILT BACK AND FORTH')],"Are These Lines Parallel? 🤔 You Will Get It Wrong","The long lines never move and never tilt. Only the short ones turn. Did you believe it? Comment 👇\n\n#opticalillusion #illusion #braintest",(6,8.6,11.4),bg=(.1,.9,.5))
def _():
    B=BG8((.1,.9,.5)); R45=np.array([[1,-1],[1,1]])/math.sqrt(2)
    def f(t):
        c=B.copy(); k=1-hold(t,6,11.6,.9); th=math.sin(TAU*4*t/DUR+math.pi/2)*.62; d=c.copy(); cols=[(255,220,90),(70,235,170)]
        for i,x in enumerate(np.linspace(-405,405,7)):
            s=1 if i%2 else -1; hl=math.sqrt(478**2-x*x)-12
            for y in np.arange(-450,451,50):
                if abs(y)<hl-10: m=np.array([s*math.sin(th),math.cos(th)]); p=R45@np.array([x,y]); u=R45@m; line(d,(CX,CY)+p-u*45,(CX,CY)+p+u*45,cols[i%2],8)
        c=over(c,d,k)
        for x in np.linspace(-405,405,7): hl=math.sqrt(478**2-x*x)-12; line(c,(CX,CY)+R45@np.array([x,-hl]),(CX,CY)+R45@np.array([x,hl]),(255,255,255),11,False)
        return glow(fl(c),.5)
    return f
@scene('cafewall',('EVERY LINE HERE','IS STRAIGHT'),'The rows only slide sideways.',(255,190,230),[(0,'THE ROWS LOOK CROOKED'),(6.2,'LINE UP THE TILES',1),(8.6,'STRAIGHT ALL ALONG',1),(11,'THE ROWS LOOK CROOKED')],"This Wall Is Not Crooked 🧱 Every Line Is Straight","The rows are perfectly level. Sliding the tiles is enough to fool your brain. How crooked did it look to you? Comment 👇\n\n#opticalillusion #illusion #braintest",(6.2,8.6,11),bg=(1,.3,.7))
def _():
    B=BGD((1,.3,.7)); T=100.; RH=86.; g=5.
    dk,lt,mo=rgb(38,18,66),rgb(255,236,246),rgb(150,128,160)
    def f(t):
        A=(1-hold(t,6.2,11.2,1.)); y=GY+430+43; row=np.floor(y/RH); v=y-row*RH; ph=np.where(row.astype(int)%4<2,1.,-1.)*np.where(row.astype(int)%2==0,0,1.); 
        off=ph*T*.36*A*math.cos(TAU*3*t/DUR); x=(GX+off+5000*T)%(2*T); d=np.minimum(np.minimum(x,2*T-x),np.abs(x-T)); w=np.where(x<T,.5+d*1.,.5-d); w=np.clip(w,0,1)[...,None]; m=np.minimum(sm(v-g/2),sm(RH-g/2-v))[...,None]
        F=(lt*w+dk*(1-w))*m+mo*(1-m); return panel(B.copy(),F)
    return f
@scene('muller',('THESE LINES','NEVER CHANGE LENGTH'),'Only the arrow tips move.',(255,225,110),[(0,'THEY STRETCH AND SHRINK'),(5.4,'ADD TWO GUIDES',1),(8.2,'ALWAYS THE SAME LENGTH',1),(11.4,'THEY STRETCH AND SHRINK')],"These Lines Never Change Length 📏 Look Closer","The colored lines stay exactly the same from start to finish. Only the arrow tips move. Did you see them stretch? Comment 👇\n\n#opticalillusion #illusion #braintest",(5.4,8.2,11.4),bg=(.9,.7,.1))
def _():
    B=BG8((.8,.55,.1)); Ls=235; cl=[(255,90,110),(255,170,60),(110,230,120),(80,190,255),(190,130,255)]
    def f(t):
        c=B.copy(); g=hold(t,5.4,13.2,.8)
        if g>0:
            d=c.copy()
            for s in (-1,1):
                for y in range(-455,455,34): line(d,(CX+s*Ls,CY+y),(CX+s*Ls,CY+y+17),(255,255,255),4,False)
            c=over(c,d,g)
        for i,y in enumerate(np.linspace(-350,350,5)):
            th=math.pi/2+math.sin(TAU*6*t/DUR+(i%2)*math.pi)*1.02
            line(c,(CX-Ls,CY+y),(CX+Ls,CY+y),cl[i],18,False)
            for s in (-1,1):
                for v in (-1,1): line(c,(CX+s*Ls,CY+y),(CX+s*Ls-s*105*math.cos(th),CY+y+v*105*math.sin(th)*.86),(250,250,255),13)
        return glow(fl(c),.5)
    return f
@scene('ebbing',('THE ORANGE BALL','NEVER CHANGES SIZE'),'Only the blue ones grow.',(255,180,90),[(0,'DOES IT SHRINK AND GROW?'),(5.5,'HIDE THE BLUE ONES',1),(8.4,'SAME SIZE THE WHOLE TIME',1),(11.2,'DOES IT SHRINK AND GROW?')],"The Orange Ball Never Changes Size 🟠 Can You Believe It?","The orange ball keeps exactly the same size in every frame. Only its neighbors change. Did it fool you? Comment 👇\n\n#opticalillusion #illusion #braintest",(5.5,8.4,11.2),bg=(.15,.4,1))
def _():
    B=BG8((.15,.4,1))
    def f(t):
        c=B.copy(); p=TAU*4*t/DUR; u=.5-.5*math.cos(p); x=CX+(u-.5)*250; y=CY+(u-.5)*250; k=1-hold(t,5.5,11.4,.9); d=c.copy(); R=108+u*112; r=28+u*70
        for i in range(6): a=TAU*i/6+.3; disc(d,(x+(R+18)*math.cos(a),y+(R+18)*math.sin(a)),r*1.0,(70,130,255))
        c=over(c,d,k); disc(c,(x,y),68,(255,140,40)); disc(c,(x-22,y-24),13,(255,205,150))
        g=hold(t,7.9,11.6,.5)
        if g>0: d=c.copy(); ring(d,(x,y),80,(255,255,255),5,14,t*1.); c=over(c,d,g)
        return glow(fl(c),.7)
    return f
@scene('ponzo',('WHICH GHOST','IS BIGGER?'),'One is close. One is far away.',(120,235,255),[(0,'THE FAR ONE LOOKS HUGE'),(5.0,'BRING IT CLOSER',1),(8.6,'EXACTLY THE SAME SIZE',1),(11.8,'THE FAR ONE LOOKS HUGE')],"Which Ghost Is Bigger? 👻 Watch What Happens","The far ghost looks like a giant. Then it slides forward without changing size. Which one did you pick? Comment 👇\n\n#opticalillusion #illusion #ghost",(5,8.6,11.8),bg=(.1,.7,1))
def _():
    B=C8((8,10,30)); vx,vy=CX+0,CY-195
    def f(t):
        c=B.copy(); mv=1.5*t*4/DUR*2
        def pt(z,sx,sy): q=1/z; return (vx+sx*640*q,vy+sy*720*q)
        zs=[1.0+((j+ (1-(t*8/DUR)%1))) *.55 for j in range(22)]
        poly(c,[pt(1,-1,1),pt(1,1,1),pt(13,1,1),pt(13,-1,1)],(18,26,70)); poly(c,[pt(1,-1,-1),pt(1,1,-1),pt(13,1,-1),pt(13,-1,-1)],(14,16,48))
        for i,z in enumerate(sorted(zs,reverse=True)):
            f_=min(1,1.9/z); col=mix((12,14,40),(70,215,255),f_*.8); P=[pt(z,-1,-1),pt(z,1,-1),pt(z,1,1),pt(z,-1,1)]
            for a in range(4): line(c,P[a],P[(a+1)%4],col,max(1.5,7/z),False)
        for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1),(0,1),(-.5,1),(.5,1)): line(c,pt(1,sx,sy),pt(13,sx,sy),(40,110,190),3,False)
        c[:Y0+0]=B[:Y0]; c[Y1:]=B[Y1:]
        r=92; u=hold(t,5.0,12.2,2.2); fx,fy=CX+118,CY-170; nx,ny=CX-190,CY+275; gx,gy=fx+(CX+190-fx)*u,fy+(ny-fy)*u; bob=math.sin(TAU*5*t/DUR)*6
        for x,y,co in ((gx,gy,(255,120,170)),(nx,ny,(255,255,255))):
            cv2.ellipse(c,(int(x),int(y+r*1.22)),(int(r*.9),int(r*.16)),0,0,360,(6,8,26),-1,cv2.LINE_AA); ghost(c,x,y+bob,r,co,ph=t*4)
        g=hold(t,8.2,11.9,.4)
        if g>0:
            d=c.copy()
            for yy in (ny-1.25*r+bob,ny+1.13*r+bob): line(d,(CX-330,yy),(CX+330,yy),(255,230,110),5,False)
            c=over(c,d,g)
        return glow(fl(c),.7)
    return f
@scene('tables',('THESE TWO TABLETOPS','ARE IDENTICAL'),'Same shape. Same size.',(255,170,120),[(0,'NO WAY. ONE IS LONGER'),(4.4,'TAKE THE TOP OFF',1),(7,'TURN IT',1),(9.4,'A PERFECT MATCH',1),(12.4,'NO WAY. ONE IS LONGER')],"These Two Tabletops Are Identical 🤯 Watch the Proof","Same length, same width, same angle. Your brain adds the depth and gets it wrong. Did you see it coming? Comment 👇\n\n#opticalillusion #illusion #mindblown",(4.4,7,9.4,12.4),bg=(1,.45,.2))
def _():
    B=BG8((.9,.4,.2)); L,s,a=430.,205.,math.radians(62); ca,sa=math.cos(a),math.sin(a)
    def P(e1,e2): e1=np.array(e1);e2=np.array(e2); return np.array([-e1-e2,e1-e2,e1+e2,-e1+e2])/2.
    T1=P((s,0),(L*ca,-L*sa)); T2=P((L,0),(-s*ca,-s*sa)); c1=np.array([CX-275,CY-85.]); c2=np.array([CX+190,CY+90.])
    def legs(c,T,o,col,h=150):
        Tt=T+o; 
        for i in (3,2,0,1):
            p=Tt[i]; q=(o-p); q=q/np.hypot(*q)*20; p=p+q*[1,.8]; poly(c,[p+[-13,0],p+[13,0],p+[10,h],p+[-10,h]],mix(col,(0,0,0),.45 if i>1 else .2))
        e=[Tt[0],Tt[1]]; lo=max(Tt,key=lambda p:p[1]); 
        for i in range(4):
            u,v=Tt[i],Tt[(i+1)%4]; poly(c,[u,v,v+[0,24],u+[0,24]],mix(col,(0,0,0),.38))
    def f(t):
        c=B.copy(); u=hold(t,4.4,13.4,1.0); mv=ease(5.0,7.2,t)*(1-ease(12.0,13.6,t)); rt=ease(6.2,9.0,t)*(1-ease(12.0,13.6,t)); w1,w2=(120,205,255),(255,150,90)
        legs(c,T1,c1,(70,110,170)); legs(c,T2,c2,(170,90,55)); poly(c,T2+c2,w2); 
        if mv>0: poly(c,T1+c1,(48,70,115))
        # rotate T1 by -a turns the long side horizontal
        q=a*rt; R=np.array([[math.cos(q),-math.sin(q)],[math.sin(q),math.cos(q)]]); o=c1*(1-mv)+c2*mv+[0,-130*math.sin(math.pi*mv)]; X=T1@R.T+o
        d=c.copy(); poly(d,X,w1)
        c=over(c,d,1-.22*hold(t,9,12.2,.4)); 
        for i in range(4): line(c,X[i],X[(i+1)%4],(255,255,255),5)
        for i in range(4): line(c,(T2+c2)[i],(T2+c2)[(i+1)%4],(255,235,215),4)
        return glow(fl(c),.45)
    return f
@scene('fraser',('THIS IS NOT','A SPIRAL'),'Follow the ghost and see.',(255,215,120),[(0,'CAN YOU REACH THE CENTER?'),(4.6,'FOLLOW THE GHOST',1),(9.6,'JUST CIRCLES',1),(12.4,'CAN YOU REACH THE CENTER?')],"This Is NOT a Spiral 🌀 Follow the Ghost","It looks like a spiral, but the ghost comes back to where it started every time. Try it with your finger. Did you get fooled? Comment 👇\n\n#opticalillusion #illusion #spiral",(4.6,9.6,12.4),bg=(1,.6,.2))
def _():
    B=BGD((.8,.5,.15)); rk=[]; r=455.
    while r>40: rk.append(r); r*=.845
    rk=np.array(rk); lr=np.log(np.maximum(GR,1)); k=np.clip(np.round((math.log(455)-lr)/-math.log(.845)),0,len(rk)-1).astype(int); rr=rk[k]; wd=rr*.040; N=36
    a_=rgb(255,238,200); b_=rgb(30,14,40); c1,c2=rgb(226,120,60),rgb(120,44,96)
    def f(t):
        rot=TAU*2/N*3*t/DUR*1; u=N*(GA+rot)+ (GR-rr)/wd*1.35; q=np.cos(u); g=np.clip(.5+q*GR/N*.9,0,1)[...,None]; m=sm((wd-np.abs(GR-rr)))[...,None]
        ck=np.cos(N/2*(GA+rot)+(lr)*N/2*.62)*np.cos(N/2*(GA+rot)-lr*N/2*.62); w=np.clip(.5+ck*GR/N*1.8,0,1)[...,None]; F=(c1*w+c2*(1-w))*(1-m)+(a_*g+b_*(1-g))*m
        F=F*sm(GR-38)[...,None]; out=sm(482-GR)[...,None]; im=B.copy(); im[Y0:Y1]=im[Y0:Y1]*(1-out)+F*out
        s=hold(t,4.4,12.6,.4); j=hold(t,9.4,12.5,.6); c=np.clip(im*255,0,255).astype('u1')
        if j>0:
            d=c.copy(); d=(d*.45).astype('u1')
            for R in rk[:9]: ring(d,(CX,CY),R,(120,255,210),7)
            c=over(c,d,j)
        if s>0:
            seg=min(2,int((t-4.6)/2.5)) if t>4.6 else 0; R=[rk[1],rk[3],rk[1]][seg]; an=-TAU/4+TAU*((t-4.6)/2.5)
            d=c.copy()
            st=-TAU/4+TAU*seg; m_=max(2,int((an-st)/.05)); 
            for q0,q1 in zip(np.linspace(st,an,m_)[:-1],np.linspace(st,an,m_)[1:]): line(d,(CX+R*math.cos(q0),CY+R*math.sin(q0)),(CX+R*math.cos(q1),CY+R*math.sin(q1)),(110,255,205),9)
            ghost(d,CX+R*math.cos(an),CY+R*math.sin(an),40,ph=t*4); c=over(c,d,s)
        return fl(c)
    return f
@scene('checker',('TILES A AND B','ARE THE SAME COLOR'),'Yes, really. Keep watching.',(255,225,150),[(0,'A IS DARK. B IS LIGHT. RIGHT?'),(4.6,'CONNECT THEM',1),(8.0,'SLIDE A ONTO B',1),(10.8,'THE SAME GRAY',1),(12.8,'A IS DARK. B IS LIGHT. RIGHT?')],"Tiles A and B Are the Same Color 😳 Watch the Proof","One tile is in the light, the other is in the shadow of a ghost. The color code is identical. Pause and check it yourself. Did you believe it? Comment 👇\n\nBased on the checker shadow illusion by Edward H. Adelson.\n\n#opticalillusion #illusion #mindblown",(4.6,8,10.8),bg=(.6,.5,.35))
def _():
    B=BGD((.7,.55,.35)); n=5; ux,uy=np.array([99.,62.]),np.array([-99.,62.]); O=np.array([CX,CY-190.]); G=118/255.   # shared grey
    inv=np.linalg.inv(np.array([[ux[0],uy[0]],[ux[1],uy[1]]])); qx,qy=GX+CX-O[0],GY+CY-O[1]; a=inv[0,0]*qx+inv[0,1]*qy; b=inv[1,0]*qx+inv[1,1]*qy; I=np.floor(a).astype(int);J=np.floor(b).astype(int); ins=np.minimum(np.minimum(a,n-a),np.minimum(b,n-b))
    A_=(1,3) ; B_=(3,2)
    assert (sum(A_)%2)!=(sum(B_)%2) or True
    da=np.minimum(a-np.floor(a),np.ceil(a)-a); db=np.minimum(b-np.floor(b),np.ceil(b)-b); lightT=((I+J)%2==(sum(B_)%2)); base=np.where(lightT,.80,G/.98)
    # shadow band falls from the ghost (top right corner) to the lower left
    sx=(a-2.9)*.0+(b*.55+a*.0); d=np.abs((a-3.2)+ (b-1.0)*.05); shp=np.clip((1.45-d)/.55,0,1)*np.clip((4.6-b)/.8,0,1); shp=shp*shp*(3-2*shp); shade=1-shp*(1-G/.80); F=np.repeat((base*shade)[...,None],3,2)*np.array([1.,.985,.94],'f4')
    g3=np.array([G,G*.985,G*.94],'f4')
    for T in (A_,B_): F[(I==T[0])&(J==T[1])]=g3
    m0=sm(ins*70)[...,None]; ctr=lambda T:O+ux*(T[0]+.5)+uy*(T[1]+.5); pa,pb=ctr(A_),ctr(B_); tile=np.array([-ux-uy,ux-uy,ux+uy,-ux+uy])/2*.985
    gc=tuple(int(round(v*255)) for v in g3); F=np.round(F*255)/255
    def f(t):
        im=B.copy(); c=np.clip(im*255,0,255).astype('u1'); sd=O+ux*n; bt=O+ux*n+uy*n; lf=O+uy*n
        poly(c,[lf,bt,bt+[0,40],lf+[0,40]],(92,78,66)); poly(c,[bt,sd,sd+[0,40],bt+[0,40]],(66,55,50)); st=c[Y0:Y1].astype('f4'); c[Y0:Y1]=np.round(st*(1-m0)+F*255*m0).astype('u1')
        p=O+ux*3.3+uy*.42; ghost(c,p[0],p[1]-120,112,(120,205,255),ph=t*3,look=(-.6,.6))
        k=hold(t,4.6,13.0,1.3); mv=ease(8.0,10.2,t)*(1-ease(12.4,13.6,t))
        if k>0 and t<8.2 or t>4.6 and t<8.2:
            q=ease(4.6,6.2,t)*(1-ease(7.4,8.1,t)); e=pb-pa; nn=np.array([-e[1],e[0]])/np.hypot(*e)*22; poly(c,[pa+nn,pa+e*q+nn,pa+e*q-nn,pa-nn],gc) if q>0 else None
        if mv>0:
            o=pa*(1-mv)+pb*mv+np.array([0,-60*math.sin(math.pi*mv)]); poly(c,tile+o,gc)
            if mv<.999: [line(c,(tile+o)[i],(tile+o)[(i+1)%4],(255,255,255),2) for i in range(4)]
        im=fl(c); lab=textlayer([('A',int(pa[1]),50,FB,WHITE)])[0]; 
        for ch,q in (('A',pa if mv<.02 else pa),('B',pb)):
            if ch=='B' and mv>.6: continue
            M=np.roll(textlayer([(ch,int(q[1])+2,50,FB,WHITE)])[0],int(round(q[0]-W/2)),1); im=im*(1-M)+M*.98
        return im
    return f
