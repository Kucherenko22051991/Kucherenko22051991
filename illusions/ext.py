import bpy,sys,numpy as np,glob
for g in sorted(glob.glob('*.glb')):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=g); sc=bpy.context.scene
    A=[a for a in bpy.data.actions if a.name=='run']
    for o in sc.objects:
        if A and o.animation_data and o.type=='ARMATURE':
            for t in list(o.animation_data.nla_tracks): o.animation_data.nla_tracks.remove(t)
            o.animation_data.action=A[0]
            if A[0].slots: o.animation_data.action_slot=A[0].slots[0]
    acts=[(a.name,tuple(a.frame_range)) for a in bpy.data.actions]; ms=[o for o in sc.objects if o.type=='MESH' and 'Ico' not in o.name]
    print(g,acts,[(o.name,len(o.data.polygons)) for o in ms][:12],flush=True)
    fr=(A or list(bpy.data.actions))[0].frame_range if acts else (0,0); n=120 if acts else 1; out=[]; rng=np.random.default_rng(1); pick=None
    for k in range(n):
        t=fr[0]+(fr[1]-fr[0])*k/n; sc.frame_set(int(t),subframe=t%1); dg=bpy.context.evaluated_depsgraph_get(); T=[]
        for o in ms:
            e=o.evaluated_get(dg); m=e.to_mesh(); m.calc_loop_triangles(); v=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',v); v=v.reshape(-1,3); M=np.array(o.matrix_world); v=v@M[:3,:3].T+M[:3,3]
            i=np.empty(len(m.loop_triangles)*3,int); m.loop_triangles.foreach_get('vertices',i); T.append(v[i.reshape(-1,3)]); e.to_mesh_clear()
        T=np.concatenate(T)
        if pick is None:
            A=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1); N=260000; pick=rng.choice(len(T),N,p=A/A.sum()); r=rng.random((N,2)); s=np.sqrt(r[:,:1]); B=np.concatenate([1-s,s*(1-r[:,1:]),s*r[:,1:]],1)
        out.append(np.einsum('ni,nij->nj',B,T[pick]).astype('f4'))
    P=np.stack(out); print(P.shape,P.min((0,1)),P.max((0,1)),flush=True); np.save(g[:8]+'.npy',P)
