import cv2,numpy as np,glob,sys
from multiprocessing import Pool
# flashes seen by whole blocks (~1/6 of picture width): moving detail averages out, true flashing does not
def g(p):
    c=cv2.VideoCapture(p);L=[]
    while 1:
        ok,f=c.read()
        if not ok:break
        q=cv2.resize(f[500:1600],(108,110),interpolation=cv2.INTER_AREA).astype('f4')/255;q=q**2.2
        q=cv2.resize(q,(6,6),interpolation=cv2.INTER_AREA);L.append(np.stack([q@np.array([.0722,.7152,.2126],'f4'),q[...,2]],-1))
    L=np.array(L);n=len(L);H=L.reshape(n,-1);cnt=np.zeros(H.shape)
    for j in range(H.shape[1]):
        x=H[:,j];e=x[0];di=0
        for i in range(1,n):
            if di and (x[i]-e)*di>0:e=x[i]
            elif abs(x[i]-e)>=.1:di=1 if x[i]>e else -1;e=x[i];cnt[i,j]=1
    w=np.apply_along_axis(lambda v:np.convolve(v,np.ones(60),'same'),0,cnt)/2
    return p[2:-4],float((w>3).reshape(n,36,2).mean(1).max()),float(w.max())
r=sorted(Pool(4).map(g,sorted(glob.glob('f_*.mp4'))),key=lambda x:(-x[1],-x[2]));print(len(r),r[:12])
