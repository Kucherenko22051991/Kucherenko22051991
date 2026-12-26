import bpy, bmesh, math, sys, os, random, colorsys
from mathutils import Matrix, Vector
if '--' in sys.argv: sys.argv=['x']+sys.argv[sys.argv.index('--')+1:]
W,H,SPP=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])
frames=[int(x) for x in sys.argv[4].split(',')] if ',' in sys.argv[4] or sys.argv[4].isdigit() else list(range(*map(int,sys.argv[4].split(':'))))
out=sys.argv[5]; os.makedirs(out,exist_ok=True)
FPB=30; PERIOD=4
NT=10; TH=2*math.pi/NT; K=0.45; k=K**(1/NT); Z0=0.62
bpy.ops.wm.read_factory_settings(use_empty=True)
TOTAL=2400
sc=bpy.context.scene; col=sc.collection
def S(x): return Matrix.Rotation(TH*x,4,'Z')@Matrix.Scale(k**x,4)
# --- materials
def mat(name,fn):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes.get('Principled BSDF'); fn(m,nt,b); return m
def objcol(nt):
    return nt.nodes.new('ShaderNodeObjectInfo')
def f_block(m,nt,b):
    o=objcol(nt); nt.links.new(o.outputs['Color'],b.inputs['Base Color']); nt.links.new(o.outputs['Color'],b.inputs['Emission Color']); nt.links.new(o.outputs['Alpha'],b.inputs['Emission Strength'])
    b.inputs['Roughness'].default_value=.22; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.03
def f_gold(m,nt,b):
    o=objcol(nt); b.inputs['Base Color'].default_value=(1,.62,.2,1); b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=.24
    b.inputs['Emission Color'].default_value=(1,.5,.1,1); nt.links.new(o.outputs['Alpha'],b.inputs['Emission Strength'])
def f_glow(m,nt,b):
    o=objcol(nt); b.inputs['Base Color'].default_value=(.02,.02,.03,1); nt.links.new(o.outputs['Color'],b.inputs['Emission Color']); nt.links.new(o.outputs['Alpha'],b.inputs['Emission Strength'])
def f_ghost(m,nt,b):
    b.inputs['Base Color'].default_value=(.93,.96,1,1); b.inputs['Roughness'].default_value=.18; b.inputs['Coat Weight'].default_value=1
    b.inputs['Subsurface Weight'].default_value=.35; b.inputs['Subsurface Radius'].default_value=(.06,.09,.15); b.inputs['Emission Color'].default_value=(.75,.9,1,1); b.inputs['Emission Strength'].default_value=.45
def f_eye(m,nt,b):
    b.inputs['Base Color'].default_value=(.004,.004,.008,1); b.inputs['Roughness'].default_value=.05
def f_trail(m,nt,b):
    o=objcol(nt); nt.nodes.remove(b); e=nt.nodes.new('ShaderNodeEmission'); t=nt.nodes.new('ShaderNodeBsdfTransparent'); mx=nt.nodes.new('ShaderNodeMixShader'); lw=nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35
    mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; nt.links.new(lw.outputs['Facing'],mu.inputs[0]); nt.links.new(o.outputs['Alpha'],mu.inputs[1])
    e.inputs[0].default_value=(.6,.85,1,1); e.inputs[1].default_value=1.6
    nt.links.new(mu.outputs[0],mx.inputs[0]); nt.links.new(t.outputs[0],mx.inputs[1]); nt.links.new(e.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes['Material Output'].inputs[0])
M={n:mat(n,f) for n,f in dict(block=f_block,gold=f_gold,glow=f_glow,ghost=f_ghost,eye=f_eye,trail=f_trail).items()}
# --- meshes
def block_mesh():
    bm=bmesh.new(); seg=14; g=.012; prof=[]
    for i in range(seg+1):
        u=-.5+g*1.6+(1-3.2*g)*i/seg; r=k**u*(1-g); prof.append((r*math.cos(u*TH),r*math.sin(u*TH)))
    for i in range(seg,-1,-1):
        u=-.5+g*3+(1-6*g)*i/seg; r=K*k**u*(1+g*1.6); prof.append((r*math.cos(u*TH),r*math.sin(u*TH)))
    top=[bm.verts.new((x,y,0)) for x,y in prof]; bot=[bm.verts.new((x,y,-.95)) for x,y in prof]; n=len(prof)
    bm.faces.new(top); bm.faces.new(bot[::-1])
    for i in range(n): bm.faces.new((top[i],bot[i],bot[(i+1)%n],top[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    es=[e for e in bm.edges if e.calc_face_angle(0)>.6]
    bmesh.ops.bevel(bm,geom=es,offset=.022,segments=5,profile=.5,affect='EDGES',clamp_overlap=True)
    me=bpy.data.meshes.new('blk'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    return me
def sphere(r,sub=5):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r); me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    return me
def torus(R,r,a=72,b=14):
    vs=[];fs=[]
    for i in range(a):
        for j in range(b):
            A=2*math.pi*i/a;B=2*math.pi*j/b; vs.append(((R+r*math.cos(B))*math.cos(A),(R+r*math.cos(B))*math.sin(A),r*math.sin(B)*.6)); fs.append((i*b+j,((i+1)%a)*b+j,((i+1)%a)*b+(j+1)%b,i*b+(j+1)%b))
    me=bpy.data.meshes.new('t'); me.from_pydata(vs,[],fs)
    for p in me.polygons: p.use_smooth=True
    return me
def ob(name,me,m):
    if not me.materials: me.materials.append(None)
    o=bpy.data.objects.new(name,me); col.objects.link(o); o.material_slots[0].link='OBJECT'; o.material_slots[0].material=M[m]; o.rotation_mode='QUATERNION'; return o
RC=.725; blk=block_mesh(); tor=torus(.145,.0085); dot=sphere(.03,3)
N0,N1=-14,52
blocks={}
for n in range(N0,N1+PERIOD+1):
    blocks[n]=(ob(f'b{n}',blk,'gold' if n%PERIOD==0 else 'block'),ob(f'r{n}',tor,'glow'),ob(f'd{n}',dot,'glow'))
BR=.125; EP=.8
ghost=ob('ghost',sphere(BR),'ghost'); eyes=[ob(f'e{i}',sphere(.021,4),'eye') for i in (0,1)]
glints=[ob(f'gl{i}',sphere(.006,3),'glow') for i in (0,1)]
trail=[ob(f't{i}',sphere(BR,4),'trail') for i in range(7)]
random.seed(7); NS=14
spm=sphere(1,2); sparks=[[ob(f's{a}_{i}',spm,'glow') for i in range(NS)] for a in range(2)]
spd=[(2*math.pi*(i+random.uniform(-.3,.3))/NS,random.uniform(.32,.6),random.uniform(.55,1.15),random.uniform(.005,.0125)) for i in range(NS)]
core=ob('core',sphere(.012,4),'glow'); core.color=(1,.75,.45,60)
# --- colour by position relative to the ghost: a gradient that flows down the spiral
STOPS=[(-14,(.10,.02,.42)),(-9,(.16,.03,.72)),(-5,(.55,.02,.62)),(-1,(1,.05,.28)),(3,(1,.20,.05)),(7,(.95,.42,.03)),(11,(.02,.55,.42)),(16,(.01,.30,.85)),(24,(.12,.05,.8)),(56,(.7,.05,.6))]
PA=STOPS
PB=[(-14,(.005,.02,.22)),(-8,(.01,.06,.55)),(-3,(.0,.28,.75)),(1,(.0,.55,.62)),(5,(.05,.75,.45)),(10,(.55,.85,.25)),(16,(.9,.55,.1)),(26,(.8,.12,.2)),(56,(.5,.05,.5))]
PC=[(-14,(.30,.01,.18)),(-8,(.75,.03,.35)),(-3,(1,.16,.30)),(1,(1,.32,.12)),(5,(1,.55,.10)),(10,(.75,.30,.75)),(16,(.30,.12,.9)),(26,(.05,.25,.9)),(56,(.0,.6,.7))]
PN=[(-14,(.012,.010,.035)),(56,(.012,.010,.035))]
RA=None; RN=[(-14,(.25,.05,1)),(-6,(1,.05,.75)),(0,(.05,.75,1)),(8,(.1,1,.6)),(18,(1,.35,.9)),(56,(.3,.3,1))]
def ramp(ST,x):
    if x<=ST[0][0]: return ST[0][1]
    for (a,c),(b,d) in zip(ST,ST[1:]):
        if x<=b:
            u=(x-a)/(b-a); u=u*u*(3-2*u); return tuple(p+(q-p)*u for p,q in zip(c,d))
    return ST[-1][1]
# (start second, duration, look after the wave); each wave travels from the centre outwards
WAVES=[(8,3.0,'B'),(16,3.0,'C'),(24,4.0,'N'),(32,.7,'A')]
LOOK=dict(A=PA,B=PB,C=PC,N=PN)
def looks(x,sec):   # -> palette colour, night amount, wave glow
    c=ramp(PA,x); night=0; edge=0
    for t0,d,k_ in WAVES:
        if sec<t0: break
        fr=54-76*((sec-t0)/d); m=min(1,max(0,(x-fr)/5)); m=m*m*(3-2*m)
        c2=ramp(LOOK[k_],x); c=tuple(p+(q-p)*m for p,q in zip(c,c2)); night=night+((k_=='N')-night)*m
        edge=max(edge,4*m*(1-m)*(1 if sec<t0+d else 0))
    return c,night,edge
# --- lights / world / camera
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.05,.045,.12,1); bg.inputs[1].default_value=.7
def area(loc,tgt,size,e,c,sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=size; l.color=c
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); col.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
L0=area((-2.2,1.6,4.2),(0,0,.2),1.6,170,(1,.93,.85))
L1=area((-1.5,-3.0,3.6),(.3,0,.3),.5,90,(.55,.7,1),3)
L2=area((.3,.2,6.5),(0,0,0),5,75,(1,.9,.8))
L3=area((3.2,2.6,3.4),(.4,0,.4),.4,75,(1,.45,.75),3)
pl=bpy.data.lights.new('p','POINT'); pl.energy=5; pl.color=(1,.6,.3); pl.shadow_soft_size=.03; po=bpy.data.objects.new('p',pl); col.objects.link(po); po.location=(0,0,.14)
gl=bpy.data.lights.new('g','POINT'); gl.energy=2.2; gl.color=(.6,.85,1); gl.shadow_soft_size=.1; go=bpy.data.objects.new('g',gl); col.objects.link(go)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); sc.camera=co
cam.lens=30; cam.sensor_fit='VERTICAL'; cam.sensor_height=36
CV=int(os.environ.get('CV','0')); co.location=[(-.78,-.30,2.72),(-1.0,.3,2.3),(-.45,-.75,2.6)][CV]; tgt=Vector([(.16,0,.36),(.22,0,.42),(.18,.05,.4)][CV]); co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
cam.dof.use_dof=True; cam.dof.aperture_fstop=1.1
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'
if os.environ.get('GPU'):
    pf=bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type=os.environ['GPU']; pf.get_devices()
    for dv in pf.devices: dv.use=dv.type==os.environ['GPU']; print('DEV',dv.name,dv.type,dv.use)
    c.device='GPU'
c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
c.max_bounces=6; c.diffuse_bounces=2; c.glossy_bounces=4; c.transparent_max_bounces=12; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.use_persistent_data=True
sc.view_settings.view_transform='Khronos PBR Neutral'
sc.view_settings.exposure=.1
sc.render.image_settings.file_format='PNG'
HOP=.40
def hop_h(b): return HOP*(1.45 if b%PERIOD==0 else 1)
def ball_local(t):
    b=math.floor(t); u=t-b; return 4*u*(1-u)*hop_h(b)
def press(s,g):   # step displacement after a landing
    if s<-.02: return 0
    s=max(s,0); return -(.075 if g else .055)*math.exp(-3.2*s)*(math.cos(9*s)*.35+.65)*min(1,s/.07)
BASE=[(o,o.data.energy) for o in (L0,L1,L2,L3)]
CAM0=co.location.copy(); TGT0=tgt.copy()
FIX={'A':0,'B':12,'C':20,'N':29}.get(os.environ.get('LOOK',''))   # LOOK=B|C|N: one 120-frame loop, fixed colours, still camera
def setf(f):
    f=f%TOTAL; sec=f/60 if FIX is None else FIX; T=2*math.pi*f/TOTAL; t=(f%(FPB*PERIOD))/FPB; B0=f//(FPB*PERIOD)
    _,nt0,_=looks(0,sec)
    dim=1-.80*nt0
    for o,e in BASE: o.data.energy=e*dim
    bg.inputs[1].default_value=.7*(1-.6*nt0)
    fl=max(0,1-(sec-32)/.6) if sec>=32 else 0; sc.view_settings.exposure=.1+1.1*fl*fl
    gl.energy=2.2+5*nt0; pl.energy=5+4*nt0
    # slow seamless camera drift: orbit + breathing distance, closer in the night part
    if FIX is not None: T=0
    a=.30*math.sin(T)+.10*math.sin(3*T); v=CAM0-TGT0; v=Matrix.Rotation(a,3,'Z')@v
    zz=1+.05*math.sin(2*T)-(.10*nt0 if FIX is None else 0)
    co.location=TGT0+v*zz+Vector((0,0,.10*math.sin(2*T))); roll=.10*math.sin(T+.0)
    co.rotation_euler=((TGT0-co.location).to_track_quat('-Z','Y').to_matrix()@Matrix.Rotation(roll,3,'Z')).to_euler()
    for n,(b,r,d) in blocks.items():
        x=n-t
        vis=N0<=x<=N1
        for o in (b,r,d): o.hide_render=not vis
        if not vis: continue
        g=n%PERIOD==0; s=t-n; hit=math.exp(-2.6*s) if s>=0 else math.exp(18*s)*.6
        z=Z0+press(s,g); m=S(x)@Matrix.Translation((0,0,z)); b.matrix_world=m
        p,nt1,ed=looks(x,sec); b.color=(*p,(.55 if not g else .35)*hit*(1-.5*nt1)+.9*ed)
        rn=ramp(RN,x); c=(1,.8,.45) if g else tuple((.35+.65*q)*(1-nt1)+w_*nt1 for q,w_ in zip(p,rn))
        r.matrix_world=m@Matrix.Translation((RC,0,.001)); r.color=(*c,1.6+16*hit+5*nt1+8*ed)
        d.matrix_world=m@Matrix.Translation((RC,0,-.004))@Matrix.Diagonal((1,1,.35,1)); d.color=(*c,1.6+16*hit+5*nt1+8*ed)
    b=math.floor(t); u=t-b
    ld=min(u,1-u); sq=math.exp(-(ld/.055)**2); v=abs(1-2*u)
    sz=1-.34*sq+.16*v*(1-sq); sx=1/math.sqrt(sz)
    z=Z0+press(u,b%PERIOD==0)*(1 if u<.25 else max(0,1-(u-.25)*6))+BR*sz+ball_local(t)
    P=Vector((RC,0,z)); 
    look=(co.location-P); yaw=math.atan2(look.y,look.x)+.25
    if b%PERIOD==0:
        e=u*u*(3-2*u); yaw+=2*math.pi*e
    G=Matrix.Translation(P)@Matrix.Rotation(yaw,4,'Z')@Matrix.Diagonal((sx,sx,sz,1)); ghost.matrix_world=G; go.location=P
    blink=1
    if b%PERIOD==2 and B0%2==0: blink=1-.9*math.exp(-((u-.45)/.07)**2)
    for i,sg in enumerate((-1,1)):
        A=Matrix.Rotation(sg*.30,4,'Z')@Matrix.Rotation(-EP,4,'Y')
        eyes[i].matrix_world=G@A@Matrix.Translation((BR*.965,0,0))@Matrix.Diagonal((.45,.85,1.55*blink,1))
        glints[i].matrix_world=G@A@Matrix.Translation((BR*1.045,.006,.014))@Matrix.Scale(max(blink,.05),4); glints[i].color=(1,1,1,4)
    for i,o in enumerate(trail):
        dl=.075*(i+1); tt=t-dl; q=S(-dl)@Vector((RC,0,Z0+BR+ball_local(tt))); q=Vector(q)
        o.matrix_world=Matrix.Translation(q)@Matrix.Scale(.62*(1-i/8),4); o.color=(1,1,1,0.5*(1-i/7)*min(1,(q-P).length/.05))
    for a in range(2):
        n=b-a; s=t-n; g=n%PERIOD==0
        for i,o in enumerate(sparks[a]):
            an,vh,vz,rr=spd[(i+n%PERIOD*3)%NS]; T=1.05
            if s>T: o.hide_render=True; continue
            o.hide_render=False
            q=Vector((RC+math.cos(an)*(.12+vh*s),math.sin(an)*(.12+vh*s),Z0+.02+vz*s*(1.3 if g else .9)-1.25*s*s))
            o.matrix_world=S(n-t)@Matrix.Translation(q)@Matrix.Scale(rr*(1.4 if g else 1)*(1-s/T)**.6,4)
            o.color=(*((1,.7,.25) if g else (.6,.85,1)),14*(1-s/T))
    cam.dof.focus_distance=(P-co.location).length+.05
import time
for f in frames:
    p=f'{out}/f{f:04d}.png'
    if os.path.exists(p): continue
    t0=time.time(); setf(f); sc.render.filepath=p; bpy.ops.render.render(write_still=True); print('FR',f,round(time.time()-t0,1),flush=True)
