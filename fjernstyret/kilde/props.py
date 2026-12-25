from rc import *
rng=np.random.default_rng(4)
def ntmat(name,fn):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; fn(nt,nt.nodes.new,nt.links.new,nt.nodes['Principled BSDF']); MATS[name]=m; return m
def ramp(N,stops):
    r=N('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=hexc(c) if isinstance(c,str) else c if isinstance(c,tuple) else (c,c,c,1)
    return r
def ground(name,stops,scale=1,bump=.6,dist=.1,rough=(.8,1),fine=14,wet=None):
    def f(nt,N,K,b):
        tc=N('ShaderNodeNewGeometry'); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=10; n.inputs['Roughness'].default_value=.68; K(tc.outputs['Position'],n.inputs[0])
        r=ramp(N,stops); K(n.outputs[0],r.inputs[0]); K(r.outputs[0],b.inputs['Base Color'])
        n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=fine; n2.inputs['Detail'].default_value=8; n2.inputs['Roughness'].default_value=.75; K(tc.outputs['Position'],n2.inputs[0])
        bp=N('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=dist; K(n2.outputs[0],bp.inputs['Height']); K(bp.outputs[0],b.inputs['Normal'])
        if wet:
            w=ramp(N,[(wet[0],.06),(wet[1],rough[0])]); K(n.outputs[0],w.inputs[0]); K(w.outputs[0],b.inputs['Roughness'])
        else: b.inputs['Roughness'].default_value=rough[0]
        b.inputs['Specular IOR Level'].default_value=.3 if not wet else .5
    return ntmat(name,f)
def wood(name,a,b_,scale=1,rough=.45,axis=0,coat=0):
    def f(nt,N,K,b):
        tc=N('ShaderNodeTexCoord'); oi=N('ShaderNodeObjectInfo'); mp=N('ShaderNodeMapping'); sc=[7*scale]*3; sc[axis]=.55*scale; mp.inputs['Scale'].default_value=sc
        ad=N('ShaderNodeVectorMath'); ad.operation='ADD'; sm=N('ShaderNodeVectorMath'); sm.operation='SCALE'; sm.inputs[0].default_value=(37,91,53); K(oi.outputs['Random'],sm.inputs['Scale']); K(tc.outputs['Object'],ad.inputs[0]); K(sm.outputs[0],ad.inputs[1]); K(ad.outputs[0],mp.inputs[0])
        n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.2; n.inputs['Detail'].default_value=9; n.inputs['Distortion'].default_value=1.1; K(mp.outputs[0],n.inputs[0])
        r=ramp(N,[(.3,a),(.7,b_)]); K(n.outputs[0],r.inputs[0]); hs=N('ShaderNodeHueSaturation'); mr=N('ShaderNodeMapRange'); K(oi.outputs['Random'],mr.inputs[0]); mr.inputs[3].default_value=.75; mr.inputs[4].default_value=1.2; K(mr.outputs[0],hs.inputs['Value']); K(r.outputs[0],hs.inputs['Color']); K(hs.outputs[0],b.inputs['Base Color'])
        bp=N('ShaderNodeBump'); bp.inputs['Strength'].default_value=.15; bp.inputs['Distance'].default_value=.02; K(n.outputs[0],bp.inputs['Height']); K(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.15
    return ntmat(name,f)
def planks(x0,x1,y0,y1,m,wd=1.3,ln=11,z=0,gap=.02,alongx=True):
    g=box((ln-gap,wd-gap,.2),m,(0,0,-50),bevel=.018); y=y0;i=0
    while y<y1:
        x=x0-(i*4.3)%ln
        while x<x1:
            o=g.copy(); link(o); o.location=(x+ln/2,y+wd/2,z-.1) if alongx else (y+wd/2,x+ln/2,z-.1); o.rotation_euler=(0,0,0 if alongx else pi/2); x+=ln
        y+=wd;i+=1
def vnoise(x,y,seed=0):
    r=np.random.default_rng(seed).random((256,256)); xi=np.floor(x).astype(int);yi=np.floor(y).astype(int); fx=x-xi;fy=y-yi; fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy); g=lambda a,b:r[a%256,b%256]
    return (g(xi,yi)*(1-fx)+g(xi+1,yi)*fx)*(1-fy)+(g(xi,yi+1)*(1-fx)+g(xi+1,yi+1)*fx)*fy-.5
def fbm(x,y,o=5,seed=0):
    x=np.asarray(x,float);y=np.asarray(y,float); return sum(vnoise(x*2**i+13*i,y*2**i+7*i,seed+i)*.5**i for i in range(o))
def terrain(x0,x1,y0,y1,step,h,m):
    X=np.arange(x0,x1+step,step);Y=np.arange(y0,y1+step,step); A,B=np.meshgrid(X,Y,indexing='ij'); Z=h(A,B); nx,ny=len(X),len(Y)
    v=np.stack([A,B,Z],-1).reshape(-1,3); i=np.arange(nx*ny).reshape(nx,ny); f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4)
    me=bpy.data.meshes.new('ter'); me.from_pydata(v,[],f); me.materials.append(m); smooth(me); return link(bpy.data.objects.new('ter',me))
def scatter(obs,P,sc,rz=None,tilt=0,z=0,seed=1):
    r=random.Random(seed); par=empty()
    for i,p in enumerate(P):
        o=bpy.data.objects.new('i',r.choice(obs).data); link(o); o.location=(p[0],p[1],p[2]+z); s=r.uniform(*sc); o.scale=(s,s,s*r.uniform(.8,1.2)); o.rotation_euler=(r.uniform(-tilt,tilt),r.uniform(-tilt,tilt),r.uniform(0,6.3))
def hide(o): o.location=(0,0,-500); return o
def leafmat(name,a,b_,trans=.45,rough=.55):
    def f(nt,N,K,b):
        oi=N('ShaderNodeObjectInfo'); r=ramp(N,[(0,a),(1,b_)]); K(oi.outputs['Random'],r.inputs[0]); K(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
        t=N('ShaderNodeBsdfTranslucent'); K(r.outputs[0],t.inputs[0]); mx=N('ShaderNodeMixShader'); mx.inputs[0].default_value=trans; K(b.outputs[0],mx.inputs[1]); K(t.outputs[0],mx.inputs[2]); K(mx.outputs[0],nt.nodes['Material Output'].inputs[0])
    return ntmat(name,f)
def clump(n,h,spread,m,w=.035,seed=0,bend=.5):
    r=random.Random(seed);v=[];f=[]
    for _ in range(n):
        a=r.uniform(0,6.3);d=spread*r.random()**.5;x,y=d*math.cos(a),d*math.sin(a);q=r.uniform(0,6.3);H=h*r.uniform(.55,1.1);B=H*bend*r.uniform(.2,1);W_=w*r.uniform(.7,1.3);b=len(v);t=r.uniform(0,6.3)
        for k in range(4):
            s=k/3;ww=W_*(1-s**1.5)*.5;cx=x+B*s*s*math.cos(q);cy=y+B*s*s*math.sin(q);cz=H*s*(1-.15*s)
            v+=[(cx-ww*math.sin(q),cy+ww*math.cos(q),cz),(cx+ww*math.sin(q),cy-ww*math.cos(q),cz)]
        f+=[(b+2*k,b+2*k+1,b+2*k+3,b+2*k+2) for k in range(3)]
    return hide(mesh(v,f,m,name='gr'))
def grass(P,h=.6,m=None,sc=(.7,1.2),n=34,spread=.45,seed=1,bend=.5,w=.035):
    m=m or leafmat('grass','#3f6d1c','#7fa336'); scatter([clump(n,h,spread,m,seed=i+seed,bend=bend,w=w) for i in range(4)],P,sc,seed=seed)
def rock(r,m,seed=0,flat=.75,sub=5,amp=.35,loc=(0,0,0),rot=(0,0,0)):
    from mathutils import noise
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); o=Vector((seed*7.3,seed*3.1,seed*1.7))
    for v in bm.verts:
        p=v.co.copy(); c=noise.voronoi(p*1.1+o)[0][0]; v.co=p*(1+amp*(c-.4)*1.3+amp*.5*noise.fractal(p*1.6+o,1,2,6)); v.co.z*=flat
    me=bpy.data.meshes.new('rock'); bm.to_mesh(me); bm.free(); me.materials.append(m); smooth(me); q=link(bpy.data.objects.new('rock',me)); q.scale=(r,)*3 if not hasattr(r,'__len__') else r; q.location=loc; q.rotation_euler=rot; return q
def puffmat(name,col,dens=.5,emit=0):
    def f(nt,N,K,b):
        tc=N('ShaderNodeTexCoord'); oi=N('ShaderNodeObjectInfo'); L=N('ShaderNodeVectorMath'); L.operation='LENGTH'; K(tc.outputs['Object'],L.inputs[0])
        n=N('ShaderNodeTexNoise'); n.noise_dimensions='4D'; n.inputs['Scale'].default_value=1.7; n.inputs['Detail'].default_value=7; n.inputs['Roughness'].default_value=.6; K(tc.outputs['Object'],n.inputs['Vector']); m=N('ShaderNodeMath'); m.operation='MULTIPLY'; m.inputs[1].default_value=80; K(oi.outputs['Random'],m.inputs[0]); K(m.outputs[0],n.inputs['W'])
        a=N('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=1.5; K(n.outputs[0],a.inputs[0]); s=N('ShaderNodeMath'); s.operation='MULTIPLY_ADD'; s.inputs[1].default_value=-1.45; s.inputs[2].default_value=.35; K(L.outputs['Value'],s.inputs[0]); K(s.outputs[0],a.inputs[2])
        r=N('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; K(a.outputs[0],r.inputs[0]); r.inputs[1].default_value=.0; r.inputs[2].default_value=1.0; r.inputs[3].default_value=0; r.inputs[4].default_value=dens
        al=N('ShaderNodeMath'); al.operation='MULTIPLY'; K(r.outputs[0],al.inputs[0]); K(oi.outputs['Alpha'],al.inputs[1])
        tr=N('ShaderNodeBsdfTransparent'); d=N('ShaderNodeBsdfDiffuse'); t=N('ShaderNodeBsdfTranslucent'); ad=N('ShaderNodeMixShader'); d.inputs[0].default_value=t.inputs[0].default_value=hexc(col); K(d.outputs[0],ad.inputs[1]); K(t.outputs[0],ad.inputs[2])
        mx=N('ShaderNodeMixShader'); K(al.outputs[0],mx.inputs[0]); K(tr.outputs[0],mx.inputs[1]); K(ad.outputs[0],mx.inputs[2]); K(mx.outputs[0],nt.nodes['Material Output'].inputs[0])
    return ntmat(name,f)
def puffs(P,cam,m,seed=0):
    """P: (x,y,z,size,alpha)"""
    r=random.Random(seed); base=hide(mesh([(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[(0,1,2,3)],m)); out=[]
    for x,y,z,s,a in P:
        o=bpy.data.objects.new('puff',base.data); link(o); o.location=(x,y,z); o.scale=(s,s,s); o.rotation_mode='QUATERNION'; o.rotation_quaternion=(cam.location-Vector((x,y,z))).to_track_quat('Z','Y')@Euler((0,0,r.uniform(0,6.3))).to_quaternion(); o.color=(1,1,1,a); o.visible_shadow=False; out.append(o)
    return out
def bits(org,vel,n,m,sz=(.02,.07),spread=.5,g=3,seed=0,t=(.05,1)):
    """thrown clods in ballistic plume"""
    r=random.Random(seed); bs=[hide(rock(1,m,seed+i,.7,2,1.0)) for i in range(4)]; out=[]
    for _ in range(n):
        k=r.uniform(*t)**1.2; v=[vel[i]*r.uniform(.4,1.15)+r.gauss(0,spread) for i in range(3)]
        p=(org[0]+v[0]*k,org[1]+v[1]*k,org[2]+v[2]*k-g*k*k)
        if p[2]<org[2]-.3: continue
        o=bpy.data.objects.new('bit',r.choice(bs).data); link(o); o.location=p; s=r.uniform(*sz)*(1.2-.5*k); o.scale=(s,s,s); o.rotation_euler=(r.random()*6,r.random()*6,0); out.append(o)
    return out
def cone(p,rot=(0,0,0),s=1,col='#ff5a14'):
    e=empty(p,rot); e.scale=(s,)*3; m=mat('cone'+col,col,.45,sss=.1); w=mat('conew','#f5f5f5',.4); f=lambda z:.34-.30*(z/1.05)
    box((.86,.86,.07),m,(0,0,.035),parent=e,bevel=.03)
    for a,b,mm in((.07,.38,m),(.38,.60,w),(.60,.74,m),(.74,.88,w),(.88,1.05,m)): lathe([(f(a),a),(f(b),b)],mm,40,parent=e)
    return e
def book(p,sz,col,rot=(0,0,0),parent=None):
    e=empty(p,rot,parent); m=mat('book'+col,col,.55,bump=(60,.15,.01)); pg=mat('page','#ece4cf',.9); a,b,c=sz
    for z in(.03,c-.03): box((a,b,.06),m,(0,0,z),parent=e,bevel=.015)
    box((.07,b,c),m,(-a/2,0,c/2),parent=e,bevel=.025); box((a-.12,b-.14,c-.1),pg,(0,0,c/2),parent=e,bevel=0); return e
def ball(p,r,m,n=4): 
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=n,radius=r); me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m); smooth(me); o=link(bpy.data.objects.new('b',me)); o.location=p; return o
def glb(path,loc,rot,scale):
    old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new=[o for o in bpy.data.objects if o not in old]; e=empty(loc,(0,0,rot)); e.scale=(scale,)*3
    for o in new:
        if o.parent is None: o.parent=e
    bpy.context.view_layer.update(); return e
def tree(p,H,R):
    nm=leafmat('needle','#123a1e','#2c6b34',.15); bk=mat('bark','#4a3420',.9); r=random.Random(3); obs=[]
    for s in range(3):
        rr=random.Random(s);v=[];f=[]
        def needles(a,b,n,l):
            a,b=Vector(a),Vector(b);d=(b-a).normalized()
            for i in range(n):
                q=a.lerp(b,rr.random()); u=Vector((rr.gauss(0,1),rr.gauss(0,1),rr.gauss(0,1))).cross(d).normalized(); t=(u+d*.8).normalized()*l*rr.uniform(.7,1.1); w_=t.cross(u+Vector((0,.1,.3))).normalized()*.022; k=len(v); v.extend([q-w_,q+w_,q+t]); f.append((k,k+1,k+2))
        needles((0,0,0),(3,0,.1),360,.36)
        for i in range(5):
            x=.6+i*.45
            for sg in(-1,1): needles((x,0,0),(x+.7,sg*(1.1-i*.15),.0),130,.32)
        obs.append(hide(mesh(v,f,nm)))
    cyl(.35,H*.9,bk,(p[0],p[1],p[2]+H*.45),r2=.05)
    lights=[(mat('xl%d'%i,c,.3,emit=e)) for i,(c,e) in enumerate([('#ffc46b',30),('#ffb04a',30),('#ffd79a',30)])]; B=[mat('bau'+c,c,.12,.7,coat=1) for c in('#c4161c','#d9a520','#c4161c','#e8e8ee')]
    n=520
    for i in range(n):
        t=(i/n)**.75; z=1.6+(H-1.8)*t; rad=R*(1-t)+.15; a=i*2.39996; L=max(rad,.5)/3.4; o=bpy.data.objects.new('br',r.choice(obs).data); link(o); o.location=(p[0]+.0*math.cos(a),p[1],p[2]+z+.15*rad); o.rotation_euler=(r.uniform(-.4,.4),.28+r.uniform(-.1,.12)-t*.5,a); o.scale=(L*r.uniform(.85,1.1),L*1.05,L*1.05)
        if i%3==0:
            q=rad*r.uniform(.8,1.0); lz=p[2]+z-.10*rad+.12; ball((p[0]+q*math.cos(a+.1),p[1]+q*math.sin(a+.1),lz),.075,r.choice(lights),2)
        if i%6==1:
            q=rad*r.uniform(.8,.95); ball((p[0]+q*math.cos(a+.2),p[1]+q*math.sin(a+.2),p[2]+z-.2*rad-.2),r.uniform(.26,.4),r.choice(B),3)
    v=[];f=[]
    for i in range(10): 
        a=pi/2+i*pi/5; q=.95 if i%2==0 else .4; v.append((0,q*math.cos(a),q*math.sin(a)))
    v+=[(.18,0,0),(-.18,0,0)]; f=[(i,(i+1)%10,10) for i in range(10)]+[((i+1)%10,i,11) for i in range(10)]
    mesh(v,f,mat('star','#ffd166',.25,.6,emit=1.5),loc=(p[0],p[1],p[2]+H+.7),sm=False)
def gift(p,sz,c,rc,rz=0):
    e=empty(p,(0,0,rz)); a,b,h=sz; m=mat('gift'+c,c,.4,coat=.3); q=mat('rib'+rc,rc,.25,.3,coat=.5); box((a,b,h),m,(0,0,h/2),parent=e,bevel=.05); box((a+.03,.28,h+.03),q,(0,0,h/2),parent=e,bevel=.02); box((.28,b+.03,h+.03),q,(0,0,h/2),parent=e,bevel=.02)
    for s in(-1,1): 
        pts=[(0,0,h),(s*.5,.1,h+.55),(s*.9,0,h+.35),(s*.5,-.1,h+.08),(0,0,h)]; tube(pts,.09,q,e,smoothc=True)
def transmitter(p,rot,s=1,col='#22252c'):
    e=empty(p,rot); e.scale=(s,)*3; b=mat('tx'+col,col,.45); g=mat('blackp'); st=mat('steel'); ac=mat('txa','#ff5a1f',.35,coat=.6)
    box((3.4,2.2,.75),b,(0,0,.4),parent=e,bevel=.22,seg=5)
    for x in(-1.5,1.5): box((.7,2.3,1.0),g,(x,-.25,.38),(0,0,x*.06),e,bevel=.28,seg=5)
    for x in(-.85,.85):
        cyl(.46,.08,ac,(x,.15,.80),parent=e,n=48); cyl(.40,.10,g,(x,.15,.81),parent=e,n=48); rod((x,.15,.8),(x+.08,.25,1.35),.05,st,e); cyl(.13,.16,g,(x+.085,.26,1.4),parent=e)
    box((.95,.55,.06),g,(0,-.55,.79),parent=e,bevel=.03); box((.82,.42,.02),mat('lcd','#4fe3c1',.2,emit=1.6),(0,-.55,.83),parent=e,bevel=0)
    for x in(-.5,.5): cyl(.07,.12,st,(x,.85,.82),parent=e)
    cyl(.09,.1,mat('led','#38ff6a',.3,emit=8),(0,.15,.8),parent=e); rod((0,1.05,.5),(0,1.35,.55),.12,g,e); rod((0,1.3,.55),(.1,3.6,1.6),.07,g,e)
    tube([(-.5,-.95,.8),(-.5,-1.2,1.0),(.5,-1.2,1.0),(.5,-.95,.8)],.05,st,e)
