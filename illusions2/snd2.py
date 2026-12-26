import numpy as np,sys,subprocess
from scipy.signal import fftconvolve
SR=48000; D=15; N=SR*D
hz=lambda m:440*2**((m-69)/12)
def place(b,s,x,p=0.,g=1.):
    i=int(s*SR)%len(b); idx=(i+np.arange(len(x)))%len(b); a=(p+1)*np.pi/4; np.add.at(b,(idx,0),x*g*np.cos(a)*1.4); np.add.at(b,(idx,1),x*g*np.sin(a)*1.4)
def tone(f,d,kind):
    t=np.arange(int(d*SR))/SR
    if kind=='organ': x=sum(a*np.sin(2*np.pi*f*h*t) for h,a in ((1,1),(2,.5),(3,.22),(4,.18),(6,.07),(8,.05))); e=np.minimum(1,t/.03)*np.minimum(1,(d-t)/.12)
    elif kind=='bell': x=np.sin(2*np.pi*f*t+1.6*np.exp(-t*5)*np.sin(2*np.pi*f*3.5*t))+.3*np.sin(4*np.pi*f*t); e=np.minimum(1,t/.004)*np.exp(-t*3.2)
    elif kind=='pluck': x=sum(np.sin(2*np.pi*f*h*t)*np.exp(-t*(2.5+h*1.8))/h for h in range(1,9)); e=np.minimum(1,t/.003)*np.minimum(1,(d-t)/.05)
    elif kind=='pad': x=sum(np.sin(2*np.pi*f*q*h*t+q*9)*a for q in (.997,1,1.003) for h,a in ((1,1),(2,.35),(3,.15)))/2; e=np.minimum(1,t/(d*.35))*np.minimum(1,(d-t)/(d*.35))
    return x*e
# name: bars, chords(midi roots + quality), arp pattern, voice, steps per bar
M,m_,S2=(0,4,7,12),(0,3,7,12),(0,2,7,12)
T=dict(trex=(6,[(45,m_),(41,M),(48,M),(43,M),(45,m_),(43,S2)],[0,2,1,3,2,3,1,2],'organ',8),ghosts=(6,[(50,m_),(46,M),(53,M),(48,M),(50,m_),(48,S2)],[3,2,1,2],'bell',12),ptera=(5,[(52,m_),(48,M),(55,M),(50,M),(50,S2)],[0,1,2,3,2,1],'pluck',12),saturn=(4,[(48,M),(45,m_),(41,M),(43,S2)],[0,2,3,2],'organ',12),hourglass=(6,[(47,m_),(43,M),(50,M),(45,M),(47,m_),(45,S2)],[0,3,2,3],'pluck',8),cube=(8,[(42,m_),(42,m_),(38,M),(38,M),(45,M),(45,M),(40,M),(40,S2)],[0,1,2,3,1,2,3,2],'pluck',8),quartet=(5,[(48,M),(43,M),(45,m_),(41,M),(43,S2)],[0,2,1,2],'bell',12),vanish=(6,[(43,m_),(39,M),(46,M),(41,M),(43,m_),(38,m_)],[0,2,3,2],'organ',8),lilac=(4,[(53,M),(50,m_),(46,M),(48,S2)],[0,2,3,1],'bell',8),mib=(6,[(40,m_),(48,M),(43,M),(50,M),(40,m_),(47,m_)],[3,1,2,0],'pad',4))
def make(n):
    bars,ch,arp,v,st=T2(n); b=np.zeros((N,2)); B=D/bars; rg=np.random.default_rng(1)
    for k,(r,q) in enumerate(ch):
        for j in q[:3]: place(b,k*B-.3,tone(hz(r+12+j),B+.9,'pad'),(j-4)/9,.075)
        place(b,k*B,tone(hz(r-12 if r>=43 else r),B+.1,'organ')*.8,0,.13)
        for i in range(st):
            oc=24 if (i//len(arp))%2 else 12; g=.16*(1.15 if i%4==0 else .85)*(.7+.5*k/len(ch)); place(b,(k+i/st)*B,tone(hz(r+oc+q[arp[i%len(arp)]]),B/st*(3 if v in('bell','pad') else 1.6),v),.55*np.sin(i*2.1),g*(.6 if v=='organ' else 1))
    def boom(t,g=.5): x=np.arange(int(1.6*SR))/SR; place(b,t,np.sin(2*np.pi*(38*x+22*(1-np.exp(-x*9))/9*3))*np.exp(-x*3)*np.minimum(1,x/.004),0,g)
    def rise(t,d=.9,g=.09):
        x=np.arange(int(d*SR))/SR; w=np.cumsum(rg.normal(size=len(x)))*0+rg.normal(size=len(x)); F=np.fft.rfft(w); fr=np.fft.rfftfreq(len(x),1/SR); F*=np.exp(-((np.log2(np.maximum(fr,1)/1800))/1.1)**2); w=np.fft.irfft(F,len(x)); w/=np.abs(w).max(); place(b,t-d,w*(x/d)**2.5,0,g*3)
    C=CUES(n)
    boom(0,.4)
    for c in C: rise(c); boom(c)
    if n=='quartet':
        for i in range(60): place(b,i*.25-.1,tone(hz(84 if i%2 else 79),.09,'pluck'),.5*(-1)**i,.10)
    if n=='mib':
        for i in range(30): place(b,i*.5,tone(hz(88),.12,'bell'),0,.05)
    t=np.arange(int(2.6*SR))/SR; ir=rg.normal(size=(len(t),2))*np.exp(-t*2.4)[:,None]; ir[:,0]=np.convolve(ir[:,0],np.ones(5)/5,'same'); ir[:,1]=np.convolve(ir[:,1],np.ones(5)/5,'same'); ir/=np.sqrt((ir**2).sum(0))
    w=np.stack([fftconvolve(np.tile(b[:,c],2),ir[:,c])[N:2*N] for c in (0,1)],1); y=b+.42*w
    if n=='vanish':
        x=np.arange(N)/SR; g=1-.93*np.clip((x-8.05)/.08,0,1)*np.clip((10.4-x)/.03,0,1); y*=g[:,None]
    y=np.tanh(y/np.abs(y).max()*1.9); y*=.86/np.abs(y).max(); subprocess.run(f'ffmpeg -y -loglevel error -f f32le -ar {SR} -ac 2 -i - -af loudnorm=I=-15:TP=-1.2:LRA=9 -ar 48000 a_{n}.wav'.split(),input=y.astype('f4').tobytes(),check=True)


import zlib
PROG=[[(45,m_),(41,M),(48,M),(43,M)],[(50,m_),(46,M),(53,M),(48,M)],[(48,M),(43,M),(45,m_),(41,M)],[(43,m_),(39,M),(46,M),(41,M)],[(52,m_),(48,M),(55,M),(50,M)],[(42,m_),(38,M),(45,M),(40,M)],[(41,M),(48,M),(43,M),(50,m_)],[(47,m_),(43,M),(50,M),(45,M)],[(46,M),(41,M),(43,m_),(39,M)],[(40,m_),(47,m_),(48,M),(43,M)]]
ARP=[[0,2,1,3,2,3,1,2],[3,2,1,2],[0,1,2,3,2,1],[0,2,3,2],[0,3,2,3],[0,1,2,3,1,2,3,2],[0,2,3,1],[3,1,2,0],[0,2,1,2],[1,3,2,3,0,3]]
def T2(n):
    r=np.random.default_rng(zlib.crc32(n.encode())); p=[(a+int(r.integers(-2,3))*0+tr,q) for tr in [int(r.integers(-3,4))] for a,q in PROG[r.integers(10)]]; bars=int(r.choice([4,5,6,8])); ch={4:p,5:p+[(p[3][0],S2)],6:p+[p[0],(p[3][0],S2)],8:[x for x in p for _ in (0,1)]}[bars]; v=str(r.choice(['organ','bell','pluck','pluck','bell'])); st=int(r.choice([8,12] if bars<8 else [8,6])); return bars,ch,ARP[r.integers(10)],v,st
import run2
def CUES(n): return list(run2.S[n]['cues'])
for n in sys.argv[1:]: make(n)
