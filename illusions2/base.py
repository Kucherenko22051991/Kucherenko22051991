from eng import *
S={}; CX,CY=540,975; Y0,Y1=500,1450
GY,GX=np.mgrid[Y0:Y1,0:W].astype('f4'); GX=GX+.5-CX; GY=GY+.5-CY; GR=np.hypot(GX,GY); GA=np.arctan2(GY,GX)
WHITE=(245,245,250)
def scene(n,h,sub,col,caps,title,desc,cues=(),light=False,bg=(.25,.3,1),music=0):
    def d(fn): S[n]=dict(h=h,sub=sub,col=col,caps=caps,title=title,desc=desc,cues=cues,light=light,bg=bg,mk=fn,music=music); return fn
    return d
def sm(d): return np.clip(d+.5,0,1)          # 1px antialias of a signed distance (positive=inside)
def ease(a,b,t): return float(ss(a,b,t))
def hold(t,a,b,f=.6): return ease(a,a+f,t)*(1-ease(b-f,b,t))   # 0 -> 1 -> 0
def C8(c): return np.repeat(np.repeat(np.zeros((1,1,3),'u1')+np.array(c,'u1'),H,0),W,1).copy()
Q=16
def ip(p): return np.round((np.asarray(p,'f8')-.5)*Q).astype('i4')
def poly(c,p,col): cv2.fillPoly(c,[ip(p).reshape(-1,1,2)],tuple(map(float,col)),cv2.LINE_AA,4)
def line(c,a,b,col,w=6,round_=True):
    a=np.array(a,'f8');b=np.array(b,'f8');d=b-a;n=np.array([-d[1],d[0]])/(np.hypot(*d)+1e-9)*w/2; poly(c,[a+n,b+n,b-n,a-n],col)
    if round_: disc(c,a,w/2,col); disc(c,b,w/2,col)
def disc(c,p,r,col): cv2.circle(c,tuple(int(v) for v in ip(p)),int(round(r*Q)),tuple(map(float,col)),-1,cv2.LINE_AA,4)
def ring(c,p,r,col,w=5,dash=0,ph=0):
    if not dash:
        a=np.linspace(0,TAU,121); 
        for k in range(120): line(c,(p[0]+r*math.cos(a[k]),p[1]+r*math.sin(a[k])),(p[0]+r*math.cos(a[k+1]),p[1]+r*math.sin(a[k+1])),col,w)
    else:
        for k in range(dash): a=TAU*(k+ph)/dash; b=a+TAU/dash*.55; line(c,(p[0]+r*math.cos(a),p[1]+r*math.sin(a)),(p[0]+r*math.cos(b),p[1]+r*math.sin(b)),col,w)
def ghost(c,x,y,r,col=(255,255,255),eye=(24,22,48),ph=0.,look=(0,0),eyes=True,mirror=1):
    a=np.linspace(math.pi,TAU,40); P=[(x+r*math.cos(q),y-.25*r+r*math.sin(q)) for q in a]; u=np.linspace(1,-1,50); P+=[(x+r*q,y+r*(1.0+.13*math.cos(q*3*math.pi+ph))) for q in u]; poly(c,P,col)
    if eyes:
        for s in (-1,1): cv2.ellipse(c,tuple(int(v) for v in ip((x+s*r*.36+look[0]*r*.12,y-.28*r+look[1]*r*.1))),(int(r*.17*Q),int(r*.27*Q)),0,0,360,tuple(map(float,eye)),-1,cv2.LINE_AA,4)
def mix(a,b,k): return (np.asarray(a,'f4')*(1-k)+np.asarray(b,'f4')*k)
def over(c,d,k):   # uint8 layers: c with d blended at k
    return c if k<=0 else d if k>=1 else cv2.addWeighted(c,1-k,d,k,0)
def fl(c): return c.astype('f4')/255
def glow(f,k=.8): 
    return np.clip(bloom(np.clip(f,0,1)**1.4*k)-np.clip(f,0,1)**1.4*k,0,None)+f
def panel(im,F,r=44,mx=30,k=1.):     # paste stage field F (Y1-Y0,W,3) as a rounded card
    hx,hy=W/2-mx,(Y1-Y0)/2; dx=np.abs(GX)-hx+r; dy=np.abs(GY+CY-(Y0+Y1)/2)-hy+r; d=r-np.hypot(np.maximum(dx,0),np.maximum(dy,0))-np.minimum(0,0); m=(sm(d)*k)[...,None]; im[Y0:Y1]=im[Y0:Y1]*(1-m)+F*m; return im
_bg={}
def BGD(col,seed=1):
    if (col,seed) not in _bg: _bg[(col,seed)]=tone(backdrop(col,seed)*1.3).astype('f4')
    return _bg[(col,seed)].copy()
def BG8(col,seed=1): return np.clip(BGD(col,seed)*255,0,255).astype('u1')
def rgb(*c): return np.array(c,'f4')/255
def plain(im,items,dark=False):
    m=textlayer(items)[0]; return im*(1-m)+(np.array([.07,.06,.12],'f4') if dark else np.array([.97,.97,.97],'f4'))*m
def caption(t,caps):
    cur=[c for c in caps if c[0]<=t][-1]; i=caps.index(cur); nx=caps[i+1][0] if i+1<len(caps) else 99; k=1.
    if cur[0]>0 and (cur[1]!=caps[i-1][1]): k*=float(ss(cur[0],cur[0]+.18,t))
    if nx<99 and caps[i+1][1]!=cur[1]: k*=1-float(ss(nx-.14,nx,t))
    return cur[1],(cur[2] if len(cur)>2 else 0),k
def build(n):
    s=S[n]; fn=s['mk'](); a,b=s['h']; big=[(a,250,92,FB,WHITE)]+([(b,352,92,FB,WHITE)] if b else []); sb=[(s['sub'],445 if b else 350,42,FS,s['col'])]
    if s['light']: big=[(x[0],x[1],x[2],x[3],(255,255,255)) for x in big]; sb=[(s['sub'],sb[0][1],42,FS,(255,255,255))]
    def f(t):
        im=fn(t).astype('f4'); tx,hl,k=caption(t,s['caps']); it=[(tx,1530,74 if hl else 62,FB,(s['col'] if hl and not s['light'] else (255,255,255) if s['light'] else WHITE))]
        if s['light']:
            d=s['light']=='d'; im=plain(plain(im,big,d),sb,d); m=textlayer(it)[0]*k; return im*(1-m)+(np.array([.07,.06,.12],'f4') if d else .97)*m
        return puttext(puttext(puttext(im,big),sb),it,k)
    return f
