import numpy as np,cv2,math,subprocess,sys,os
from numba import njit
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W,H,FPS,DUR=1080,1920,60,15; NF=FPS*DUR; TAU=2*math.pi
FB='/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'; FS='/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf'
@njit(fastmath=True,cache=True)
def splat(im,x,y,c,w,s):
    h,wd=im.shape[0],im.shape[1]
    for i in range(len(x)):
        r=s[i]; R=int(math.ceil(r*2.4)); cx=x[i]; cy=y[i]; ix=int(cx); iy=int(cy)
        if ix<R or iy<R or ix>=wd-R-1 or iy>=h-R-1 or w[i]<=0: continue
        k=w[i]/(6.2832*r*r); q=-.5/(r*r)
        for a in range(iy-R,iy+R+1):
            dy=a+.5-cy
            for b in range(ix-R,ix+R+1):
                dx=b+.5-cx; g=k*math.exp(q*(dx*dx+dy*dy)); im[a,b,0]+=g*c[i,0]; im[a,b,1]+=g*c[i,1]; im[a,b,2]+=g*c[i,2]
def bloom(im,k=1.):
    h=cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA); a=cv2.GaussianBlur(h,(0,0),2.2); b=cv2.GaussianBlur(h,(0,0),9); q=cv2.resize(h,(W//16,H//16),interpolation=cv2.INTER_AREA); d=cv2.GaussianBlur(q,(0,0),7)
    return im+k*(cv2.resize(a*.45+b*.28,(W,H),interpolation=cv2.INTER_LINEAR)+.22*cv2.resize(d,(W,H),interpolation=cv2.INTER_CUBIC))
def tone(im): return 1-np.exp(-np.maximum(im,0))
def ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def win(t,a,b,f=.25): return float(ss(a,a+f,t)*(1-ss(b-f,b,t)))
def lerpc(stops,u):   # palette lookup, stops=[(pos,(r,g,b))]
    p=[s[0] for s in stops]; return np.stack([np.interp(u,p,[s[1][k] for s in stops]) for k in range(3)],-1).astype('f4')
_tc={}
def textlayer(items):   # items: (string,y,size,font,color) -> premultiplied glow+text RGB float
    key=repr(items)
    if key in _tc: return _tc[key]
    im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
    for s,y,z,f,c in items:
        ft=ImageFont.truetype(f,z)
        while d.textlength(s,font=ft)>940: z-=2; ft=ImageFont.truetype(f,z)
        d.text((W/2,y),s,font=ft,fill=c,anchor='mm')
    a=np.asarray(im,'f4')/255; g=cv2.GaussianBlur(a,(0,0),16)*.55+cv2.GaussianBlur(a,(0,0),5)*.35; _tc[key]=(a.max(-1,keepdims=True),a,g); return _tc[key]
def puttext(im,items,k=1.):
    if k<=0: return im
    m,a,g=textlayer(items); return (im+g*k)*(1-m*k)+a*k if k<1 else (im+g)*(1-m)+a
def backdrop(col,seed=0):
    """deep colour haze + concentric arcs + tiny far stars; static, holds no depth cue"""
    y,x=np.mgrid[0:H,0:W].astype('f4'); r=np.hypot(x-W/2,(y-960)*.8); b=np.exp(-(r/620)**2)[...,None]*np.array(col,'f4')*.10
    for R in range(260,1500,155): b+=np.exp(-((r-R)/1.1)**2)[...,None]*np.array(col,'f4')*.05
    rg=np.random.default_rng(seed); n=420; s=np.zeros((H,W,3),'f4'); splat(s,(rg.random(n)*W).astype('f4'),(rg.random(n)*H).astype('f4'),np.tile(np.array(col,'f4')*.4+.5,(n,1)).astype('f4'),(rg.random(n)**3*3).astype('f4'),np.full(n,.9,'f4')); return b+s
def rotx(P,a): c,s=math.cos(a),math.sin(a); return np.stack([P[:,0],P[:,1]*c-P[:,2]*s,P[:,1]*s+P[:,2]*c],1)
def roty(P,a): c,s=math.cos(a),math.sin(a); return np.stack([P[:,0]*c+P[:,2]*s,P[:,1],-P[:,0]*s+P[:,2]*c],1)
def rotz(P,a): c,s=math.cos(a),math.sin(a); return np.stack([P[:,0]*c-P[:,1]*s,P[:,0]*s+P[:,1]*c,P[:,2]],1)
class Cloud:
    """x right, y down, z toward viewer, all in px round the centre. Orthographic + additive = truly two-way."""
    def __init__(s,n,seed=0):
        r=np.random.default_rng(7700+seed); s.n=n; s.big=r.random(n)<.035; s.ph=r.random(n)*TAU; s.fr=r.integers(4,26,n); s.sz=np.where(s.big,r.uniform(1.3,2.5,n),r.uniform(.62,.95,n)).astype('f4'); s.br=np.where(s.big,r.uniform(5,20,n),r.uniform(.4,1.5,n)).astype('f4')
    def draw(s,im,P,C,t,k=1.,cue=0.,zr=400.,cy=960.,soft=2.6):
        w=s.br*k*(.55+.75*np.maximum(0,np.sin(s.ph+TAU*s.fr*t/DUR))**2)
        z=P[:,2]/zr
        if cue: w=w*(1+(np.where(cue*z>0,1.75,.05)*(1+0*z)-1)*ss(0,1,abs(cue))) if abs(cue)>=.999 else w*(1+((.05+1.7/(1+np.exp(-cue/abs(cue)*z*14)))-1)*abs(cue))
        splat(im,(P[:,0]+W/2).astype('f4'),(P[:,1]+cy).astype('f4'),C,w.astype('f4'),s.sz)
def encode(name,frame,frames=None,prev=None):
    if prev is not None:
        o=[]
        for t in prev: o.append(cv2.resize((np.clip(frame(t),0,1)*255).astype('u1'),(432,768),interpolation=cv2.INTER_AREA))
        cv2.imwrite(f'pv_{name}.jpg',np.hstack(o)[...,::-1],[1,90]); return
    p=subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -preset medium -crf 17 -maxrate 34M -bufsize 60M -threads 2 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf scale=out_color_matrix=bt709 v_{name}.mp4'.split(),stdin=subprocess.PIPE)
    rg=np.random.default_rng(5); D=(rg.random((8,H,W,1))-.5).astype('f4')
    for f in range(NF): p.stdin.write((np.clip(frame(f/FPS)*255+D[f%8]+.5,0,255)).astype('u1').tobytes())
    p.stdin.close(); assert p.wait()==0
