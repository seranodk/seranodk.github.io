import sys; sys.path.insert(0,'/home/claude/w'); import rc; from rc import *
import json,time
from PIL import Image
G='/home/claude/g/data/'; T0=time.time()
# ---- web LOD patches
_l=rc.lathe; rc.lathe=lambda prof,m,n=48,*a,**k:_l(prof,m,max(6 if n<=8 else 8,int(n*(.45 if n>40 else .5))) if n>8 else n,*a,**k)
_t=rc.tube
def tube(pts,r,m,parent=None,cyclic=False,res=4,smoothc=False,**k):
    if len(pts)>60: pts=pts[::2]+[pts[-1]]
    o=_t(pts,r,m,parent,cyclic,0 if r<.02 else 1,smoothc,**k); o.data.resolution_u=3; return o
rc.tube=tube
_x=rc.text
def text(*a,**k): o=_x(*a,**k); o.data.resolution_u=2; o.data.extrude=0; return o
rc.text=text
_m=rc.mesh
def mesh_(*a,**k): k['seg']=1; return _m(*a,**k)
rc.mesh=mesh_
# capture corners
CORN={}; src=open('/home/claude/w/rc.py').read(); a=src.index('def chassis('); b=src.index('def antenna('); ch=src[a:b]
ch=ch.replace("i=(k*2)+(0 if sy<0 else 1); hz=hubz+dz[i]; yo=sy*(tr/2-.13)","i=(k*2)+(0 if sy<0 else 1); hz=hubz+dz[i]; yo=sy*(tr/2-.13); _b=set(bpy.data.objects)")
ch=ch.replace("            t=.62; shock(","            CORN[i]=dict(arm=[o for o in bpy.data.objects if o not in _b],pivot=(x,sy*.17,z+.06),len=abs(yo)-.17); _b=set(bpy.data.objects)\n            t=.62; CORN[i].update(top=(x+sx*.12,sy*tw[k]*.92,th[k]+.02),bot=(x+sx*.12,sy*(.17+(tr/2-.3)*t),z+.08+(hz-.1-z-.06)*t),t=t); shock(")
ch=ch.rstrip()+"\n            CORN[i]['shock']=[o for o in bpy.data.objects if o not in _b]\n" if False else ch
rc.CORN=CORN; exec(compile(ch.split('def patch')[0] if 0 else ch,'ch','exec'),rc.__dict__)
_s=rc.shock
def shock(a,b,col,root,r=.075):
    p=set(bpy.data.objects); _s(a,b,col,root,r); i=max(k for k in CORN if 'shock' not in CORN[k]); CORN[i]['shock']=[o for o in bpy.data.objects if o not in p]
rc.shock=shock
def matinfo(m):
    if m is None: return ((.5,.5,.5),.5,0,0)
    s=m.node_tree.nodes['Principled BSDF'].inputs; c=tuple(s['Base Color'].default_value)[:3]; e=s['Emission Strength'].default_value; hs=[n for n in m.node_tree.nodes if n.type=='HUE_SAT']
    if m.name.startswith('rub'): c=(.018,.018,.020)
    return (c,s['Roughness'].default_value,s['Metallic'].default_value,min(e/8,1))
def tris(objs,inv,liv=False):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); O=[]
    for o in objs:
        if o.type not in('MESH','CURVE','FONT') or o.hide_render: continue
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); M=inv@o.matrix_world; me.calc_loop_triangles(); nl=len(me.loops)
        if not me.loop_triangles: continue
        co=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); lv=np.zeros(nl,np.int32); me.loops.foreach_get('vertex_index',lv); nr=np.zeros(nl*3,np.float32); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3)
        T=np.zeros(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',T); mi=np.zeros(len(me.loop_triangles),np.int32); me.loop_triangles.foreach_get('material_index',mi)
        R=np.array(M.to_3x3()); p=co@R.T+np.array(M.translation); n=nr@np.linalg.inv(R); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        if np.linalg.det(R)<0: T=T.reshape(-1,3)[:,::-1].reshape(-1)
        k=T.size; ms=list(me.materials) or [None]; inf=[matinfo(q) for q in ms]; wg=[bool(q) and q.name.startswith('wing') for q in ms]; pt=[bool(q) and q.name.startswith('paint') for q in ms]; mm=np.repeat(np.clip(mi,0,len(ms)-1),3)
        O.append(dict(p=p[lv[T]],n=n[T],c=np.array([i[0] for i in inf],np.float32)[mm],r=np.array([i[1:] for i in inf],np.float32)[mm],paint=np.array(pt)[mm],wing=np.array(wg)[mm],lp=co[lv[T]],ln=nr[T])); 
    return {k:np.concatenate([o[k] for o in O]) for k in O[0]} if O else None
def weld(d,keys):
    A=np.concatenate([np.round(d[k]/s).astype(np.int32).reshape(len(d['p']),-1) for k,s in keys],1); _,i,j=np.unique(A,axis=0,return_index=True,return_inverse=True); return i,j.reshape(-1)
BL=[]; OFF=0; META={}
def put(a):
    global OFF
    b=a.tobytes(); b+=b'\0'*(-len(b)%4); o=OFF; BL.append(b); OFF+=len(b); return [o,a.size]
def pack(name,d,uv=None,ao=True):
    ks=[('p',.0008),('n',.08),('c',.004),('r',.03)]+([('uv',.0006)] if uv is not None else []); 
    if uv is not None: d=dict(d,uv=uv)
    i,j=weld(d,ks); p=d['p'][i]; t=j.reshape(-1,3); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    lo=p.min(0); sc=(p.max(0)-lo).max()+1e-6; A=np.ones(len(p))
    if ao:
        bv=ao if ao is not True else BVHTree.FromPolygons([tuple(q) for q in p],t.tolist()); r=np.random.default_rng(1); D=r.normal(size=(26,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); N=d['n'][i]
        for q in range(len(p)):
            n=N[q]; o=Vector(p[q]+n*.012); h=0;w=0
            for v in D:
                c=v@n; vv=v if c>0 else -v; c=abs(c); w+=c
                x=bv.ray_cast(o,Vector(vv),1.1)
                if x[0]: h+=c*(1-x[3]/1.1)**.5
            A[q]=1-h/w
    c=np.clip(d['c'][i],0,1)**(1/2.2)*(.30+.70*A[:,None]); 
    META[name]=dict(lo=lo.tolist(),sc=float(sc),p=put(np.round((p-lo)/sc*65535).astype(np.uint16)),n=put(np.round(np.c_[d['n'][i],np.zeros(len(i))]*127).astype(np.int8)),c=put(np.round(np.c_[c,A]*255).astype(np.uint8)),r=put(np.round(np.c_[d['r'][i],np.zeros(len(i))]*255).astype(np.uint8)),i=put(t.astype(np.uint32 if len(p)>65535 else np.uint16).reshape(-1)),n32=len(p)>65535)
    if uv is not None: META[name]['uv']=put(np.round(np.clip(d['uv'][i],0,1)*65535).astype(np.uint16))
    print(name,'v',len(p),'t',len(t),round(time.time()-T0),flush=True)
def livuv(d):
    p,n=d['lp'],d['ln']; f=n.reshape(-1,3,3).mean(1); top=np.repeat(f[:,2]>.62,3); left=np.repeat(p.reshape(-1,3,3)[:,:,1].mean(1)>0,3)
    uR=np.clip(p[:,0]/5+.5,.002,.998); u=np.where(top|~left,uR,1-uR); vz=np.clip(p[:,2]/2.2,.003,.997); vy=np.clip(p[:,1]/2.6+.5,.003,.997)
    # atlas (v from bottom): R [0,.3], L [.3,.6], T [.6,1]
    v=np.where(top,.6+.4*vy,np.where(left,.3+.3*vz,.3*vz)); return np.stack([u,v],1)
def atlas(name,st):
    t,_=rc.livery(name,st); im=Image.new('RGB',(1024,1024))
    for k,(y0,y1) in dict(T=(0,410),L=(410,717),R=(717,1024)).items(): im.paste(Image.open(t[k]).convert('RGB').resize((1024,y1-y0),Image.LANCZOS),(0,y0))
    im.save(f'{G}liv_{name}.webp',quality=82); return name
def export(kind,key,liv,**kw):
    reset(); CORN.clear(); root=car(kind,liv,LIV[liv],**kw); bpy.context.view_layer.update(); inv=root.matrix_world.inverted()
    wh=[o for o in bpy.data.objects if o.name.startswith('wh')]; W_=[]; ws=[tuple((inv@o.matrix_world).translation) for o in wh]
    corn=[o for c in CORN.values() for o in c['arm']+c['shock']]; rest=[o for o in bpy.data.objects if o not in wh and o not in corn]
    d=tris(rest,inv); wd=tris(wh,inv); bv=BVHTree.FromPolygons([tuple(q) for q in np.concatenate([d['p'],wd['p']])],np.arange(len(d['p'])+len(wd['p'])).reshape(-1,3).tolist())
    P=d['paint']; pd={k:v[P] for k,v in d.items()}; pack(key+'_paint',pd,uv=livuv(pd),ao=bv); W_=d['wing']; pack(key+'_parts',{k:v[~P&~W_] for k,v in d.items()},ao=bv)
    if W_.any(): pack(key+'_wing',{k:v[W_] for k,v in d.items()},ao=bv)
    info=dict(wheels=ws,corn={})
    for i,c in CORN.items():
        pack(f'{key}_arm{i}',tris(c['arm'],Matrix.Translation(-Vector(c['pivot']))@inv),ao=False)
        a,b=Vector(c['top']),Vector(c['bot']); q=(b-a).to_track_quat('Z','Y').to_matrix().to_4x4(); pack(f'{key}_shock{i}',tris(c['shock'],q.inverted()@Matrix.Translation(-a)@inv),ao=False)
        info['corn'][i]={k:list(v) if hasattr(v,'__len__') else v for k,v in c.items() if k not in('arm','shock')}; info['corn'][i]['sl']=(b-a).length
    for o in wh:
        nm='w_'+o.data.name
        if o.data.name not in done: 
            done[o.data.name]=1; o2=link(bpy.data.objects.new('x',o.data)); 
            for e in(): pass
            pack(f'{key}_{o.data.name}',tris([o2],Matrix.Identity(4))); bpy.data.objects.remove(o2)
    info['wm']=[f'{key}_{o.data.name}' for o in wh]; info['R']=[float(max(abs(v.co.z) for v in o.data.vertices)) for o in wh]; META[key]=info
done={}
def run(k,*a,**kw): done.clear(); export(k,*a,**kw)
run('buggy','buggy','buggy'); run('drift','drift','drift2',rim='#ff7a1a',lights=1); run('monster','monster','monster',rim='#e8e8ea',shockcol='#d62828')
B0=dict(LIV['buggy']); 
for n,a,b,c_ in(('red','#e8261c','#ffc815','#ffffff'),('blue','#1667e6','#ffffff','#ff7a1a'),('green','#23b45a','#101418','#d9ff3d'),('yellow','#ffc815','#15171c','#ffffff'),('purple','#7a3fd0','#ffffff','#19c3e6'),('white','#f4f5f7','#e8261c','#1667e6')):
    st=dict(B0,base=a,a=b,b=c_,style='band',z=.52); st['hood']=(.98,'VOLT',.13,b if a!='#ffc815' else '#15171c'); atlas(n,st)
atlas('drift2',LIV['drift2']); atlas('monster',LIV['monster'])
open(G+'cars.bin','wb').write(b''.join(BL)); json.dump(META,open(G+'cars.json','w')); print('bytes',OFF)
