import bpy, bmesh, math, random, os
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
D='/home/claude/dl/'; W='/home/claude/w/'
pi=math.pi
FONT='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear(); WH.clear()
    mat('blackp','#111215',.45); mat('steel','#c9ccd2',.25,1); mat('spring','#f4f4f4',.35,coat=.5)
MATS={}; WH={}
def hexc(h):
    h=h.lstrip('#'); f=lambda c:(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
def mat(name,col='#888888',rough=.5,metal=0,coat=0,emit=0,trans=0,sss=0,sheen=0,alpha=1,bump=None,var=0,ior=1.5,coatr=.05):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; b=nt.nodes['Principled BSDF']
    c=hexc(col) if isinstance(col,str) else col
    s=b.inputs
    s['Base Color'].default_value=c; s['Roughness'].default_value=rough; s['Metallic'].default_value=metal
    s['Coat Weight'].default_value=coat; s['Coat Roughness'].default_value=coatr
    s['Transmission Weight'].default_value=trans; s['IOR'].default_value=ior; s['Alpha'].default_value=alpha
    s['Subsurface Weight'].default_value=sss; s['Sheen Weight'].default_value=sheen
    if sss: s['Subsurface Radius'].default_value=(.3,.15,.08)
    if emit: s['Emission Color'].default_value=c; s['Emission Strength'].default_value=emit
    if bump or var:
        tc=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=(bump or (6,.2))[0]; n.inputs['Detail'].default_value=6
        nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        if bump:
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump[1]; bp.inputs['Distance'].default_value=bump[2] if len(bump)>2 else .05
            nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],s['Normal'])
        if var:
            mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7
            mr.inputs['To Min'].default_value=1-var; mr.inputs['To Max'].default_value=1+var
            hs=nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=c
            nt.links.new(n.outputs[0],mr.inputs['Value']); nt.links.new(mr.outputs[0],hs.inputs['Value']); nt.links.new(hs.outputs[0],s['Base Color'])
    MATS[name]=m; return m
def link(o,parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent=parent
    return o
def smooth(me): 
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
def mesh(v,f,m,parent=None,loc=(0,0,0),rot=(0,0,0),sm=True,bevel=0,seg=2,sub=0,name='m',mi=None,autosm=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v],[],f)
    for q in (m if isinstance(m,list) else [m]): me.materials.append(q)
    if mi is not None: me.polygons.foreach_set('material_index',mi)
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if sm: smooth(me)
    o=link(bpy.data.objects.new(name,me),parent); o.location=loc; o.rotation_euler=rot
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=.6; b.harden_normals=True
    if sub: 
        s=o.modifiers.new('s','SUBSURF'); s.levels=sub; s.render_levels=sub
    return o
BF=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def box(sz,m,loc=(0,0,0),rot=(0,0,0),parent=None,bevel=.02,taper=1,seg=2):
    a,b,c=[s/2 for s in sz]
    v=[(x*(taper if z>0 else 1)*a,y*(taper if z>0 else 1)*b,z*c) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
    return mesh(v,BF,m,parent,loc,rot,sm=bool(bevel),bevel=bevel,seg=seg)
def lathe(prof,m,n=48,axis='z',parent=None,loc=(0,0,0),rot=(0,0,0),closed=False,bevel=0,autosmooth=True):
    v=[];f=[];k=len(prof)
    for i in range(n):
        a=2*pi*i/n
        for r,h in prof:
            p=(r*math.cos(a),r*math.sin(a),h)
            if axis=='y': p=(p[0],p[2],p[1])
            if axis=='x': p=(p[2],p[0],p[1])
            v.append(p)
    for i in range(n):
        for j in range(k if closed else k-1):
            a=i*k+j;b=i*k+(j+1)%k;c=((i+1)%n)*k+(j+1)%k;d=((i+1)%n)*k+j
            f.append((a,b,c,d))
    o=mesh(v,f,m,parent,loc,rot)
    if autosmooth:
        e=o.modifiers.new('es','EDGE_SPLIT'); e.split_angle=.7
    return o
def cyl(r,h,m,loc=(0,0,0),axis='z',parent=None,n=28,rot=(0,0,0),b=.01,r2=None):
    r2=r if r2 is None else r2; b=min(b,r*.4,h*.4)
    return lathe([(0,-h/2),(r-b,-h/2),(r,-h/2+b),(r2,h/2-b),(max(r2-b,0),h/2),(0,h/2)],m,n,axis,parent,loc,rot)
def tube(pts,r,m,parent=None,cyclic=False,res=4,smoothc=False,loc=(0,0,0),rot=(0,0,0)):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.use_fill_caps=True
    s=c.splines.new('NURBS' if smoothc else 'POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyclic
    if smoothc: s.use_endpoint_u=True; s.order_u=4
    c.materials.append(m); o=link(bpy.data.objects.new('t',c),parent); o.location=loc; o.rotation_euler=rot; return o
def rod(a,b,r,m,parent=None): return tube([a,b],r,m,parent)
def text(s,size,m,loc,rot,parent=None,ext=.01,align='CENTER',bevel=0):
    c=bpy.data.curves.new('tx','FONT'); c.body=s; c.size=size; c.extrude=ext; c.align_x=align; c.align_y='CENTER'; c.bevel_depth=bevel
    c.font=bpy.data.fonts.load(FONT,check_existing=True); c.materials.append(m)
    o=link(bpy.data.objects.new('tx',c),parent); o.location=loc; o.rotation_euler=rot; return o
def empty(loc=(0,0,0),rot=(0,0,0),parent=None):
    o=link(bpy.data.objects.new('e',None),parent); o.location=loc; o.rotation_euler=rot; return o
def bake(objs,name='j'):
    """join evaluated objects to one mesh datablock"""
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    bm=bmesh.new(); mats=[]
    for o in objs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); me.transform(o.matrix_world)
        mp=[]
        for m in me.materials:
            if m not in mats: mats.append(m)
            mp.append(mats.index(m))
        idx=np.zeros(len(me.polygons),np.int32); me.polygons.foreach_get('material_index',idx)
        if mp: me.polygons.foreach_set('material_index',np.array(mp,np.int32)[np.clip(idx,0,len(mp)-1)])
        bm.from_mesh(me); bpy.data.meshes.remove(me)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    for o in objs: bpy.data.objects.remove(o)
    return me

# ---------- wheels
def wheel(kind,rimcol):
    k=(kind,rimcol)
    if k in WH: return WH[k]
    rub=mat('rubber','#17171a',.78,bump=(30,.12,.01)); rubd=mat('rubdark','#0e0e10',.85)
    rim=mat('rim'+rimcol,rimcol,.28,coat=.6); met=mat('steel','#c9ccd2',.25,1); blk=mat('blackp','#111215',.45); wht=mat('tyrewhite','#f2f2ee',.6)
    P=dict(buggyF=(.44,.27),buggyR=(.44,.42),drift=(.335,.28),monster=(.74,.72),crawler=(.62,.46),truck=(.56,.44))[kind]
    R,w=P; h=w/2; ri=R*(.70 if kind=='drift' else .60 if kind!='monster' else .52); L=[]
    prof=[(ri,-h*.80),(ri+.02,-h*.92),(ri+(R-ri)*.45,-h*1.02),(R*.93,-h*.96),(R*.985,-h*.8),(R,-h*.4),(R*1.005,0)]
    prof=prof+[(r,-y) for r,y in prof[::-1][1:]]
    if kind=='drift':
        prof=[(ri,-h*.9),(ri+.01,-h),(R*.95,-h*1.0),(R,-h*.88),(R,-.05),(R-.018,-.045),(R-.018,-.03),(R,-.025),(R,.025),(R-.018,.03),(R-.018,.045),(R,.05),(R,h*.88),(R*.95,h),(ri+.01,h),(ri,h*.9)]
    L.append(lathe(prof,rub,72,'y'))
    v=[];f=[]
    def lug(a,y,la,ly,ht,skew=0,rr=None,lean=0):
        rr=rr or R*.985; b=len(v)
        for t,s in((0,1),(1,.8)):
            for i,j in((-1,-1),(1,-1),(1,1),(-1,1)):
                yy=y+j*ly/2*s+lean*t*ht; da=(i*la/2*s+j*skew)/R; r=rr+t*ht-(abs(yy)/h)**4*R*.045
                v.append((r*math.cos(a+da),yy,r*math.sin(a+da)))
        f.extend([(b+4,b+5,b+6,b+7),(b,b+1,b+5,b+4),(b+1,b+2,b+6,b+5),(b+2,b+3,b+7,b+6),(b+3,b,b+4,b+7)])
    if kind.startswith('buggy') or kind=='truck':
        N=30; rows=4 if kind=='buggyF' else 6
        for i in range(N):
            for j in range(rows):
                y=(j-(rows-1)/2)/(rows)*w*.96; lug(2*pi*(i+.5*(j%2))/N,y,.055,.045,.055)
    elif kind=='monster':
        N=20
        for i in range(N):
            for s in(-1,1):
                a=2*pi*(i+(.5 if s>0 else 0))/N; lug(a,s*h*.50,.10,h*.92,.10,skew=s*.075); lug(a+.02,s*h*.985,.12,.09,.05,rr=R*.93)
    elif kind=='crawler':
        N=22
        for i in range(N):
            for s in(-1,1):
                a=2*pi*(i+(.5 if s>0 else 0))/N
                lug(a,s*h*.70,.10 if i%2 else .13,h*.52,.06); lug(a,s*h*.22,.11,h*.34,.055,skew=s*.03); lug(a,s*h*.99,.10,.07,.03,rr=R*.93)
    if v: L.append(mesh(v,f,rub,bevel=.007,seg=1))
    # rim both sides detail on +y (outer)
    L.append(lathe([(ri*1.0,-h*.85),(ri*.96,-h*.8),(ri*.93,-h*.3),(ri*.93,h*.55),(ri*.97,h*.80),(ri*1.03,h*.90),(ri*1.05,h*.86)],rim,64,'y'))
    if kind.startswith('buggy') or kind=='truck':
        L.append(lathe([(ri*.95,h*.72),(ri*.86,h*.62),(ri*.55,h*.40),(ri*.34,h*.38),(ri*.30,h*.62),(0,h*.62)],rim,64,'y'))
        for i in range(8):
            a=2*pi*i/8; L.append(cyl(ri*.085,.012,rubd,(ri*.70*math.cos(a),h*.54,ri*.70*math.sin(a)),'y',n=16,rot=(0,0,0)))
        ny=h*.62
    else:
        ns=dict(drift=10,monster=6,crawler=6)[kind]; depth=dict(drift=.55,monster=.25,crawler=.35)[kind]
        L.append(lathe([(ri*.93,-h*.1),(ri*.2,-h*.15),(0,-h*.15)],rubd,40,'y'))
        for i in range(ns):
            a=2*pi*i/ns
            for off in ((-.055,.055) if kind=='drift' else (0,)):
                wd=.028 if kind=='drift' else ri*.27
                a2=a+off*1.6; r0,r1=ri*.16,ri*.95
                y0,y1=h*depth*.75,h*depth+h*.22
                vv=[];t=.05 if kind!='drift' else .03
                for (r,y,ww) in((r0,y0,wd*1.0),(ri*.6,(y0*.6+y1*.4)*.97,wd*.8),(r1,y1,wd*1.25)):
                    for sx,dy in((-1,0),(1,0),(1,-t),(-1,-t)):
                        ca,sa=math.cos(a2),math.sin(a2); vv.append((r*ca-sx*ww/2*sa,y+dy,r*sa+sx*ww/2*ca))
                ff=[(0,1,2,3),(8,9,10,11)]
                for q in(0,4):
                    for e in range(4): ff.append((q+e,q+(e+1)%4,q+4+(e+1)%4,q+4+e))
                L.append(mesh(vv,ff,rim,bevel=.008))
        if kind!='drift':
            L.append(lathe([(ri*.90,h*.80),(ri*1.06,h*.80),(ri*1.08,h*.96),(ri*1.05,h*1.0),(ri*.93,h*1.0),(ri*.90,h*.96)],mat('beadlock','#2b2d33',.35,.9),64,'y',closed=True))
            for i in range(16):
                a=2*pi*i/16; L.append(cyl(.018,.03,met,(ri*.99*math.cos(a),h*1.0,ri*.99*math.sin(a)),'y',n=6))
        ny=h*depth*.75+.02
        L.append(cyl(ri*.24,.06,rim,(0,ny-.02,0),'y'))
    L.append(cyl(.055,.07,mat('nut','#2f7be0',.25,1,coat=.4),(0,ny+.03,0),'y',n=6)); L.append(cyl(.025,.13,met,(0,ny+.04,0),'y',n=16))
    if kind!='drift':
        s='TERRA GRIP'; rr=(ri*1.08+R*.93)/2+.01; sz=(R*.93-ri*1.08)*.78
        if kind=='monster': s='MUD KING'
        for rep in(0,1):
            for i,ch in enumerate(s):
                if ch==' ':continue
                th=pi/2+rep*pi-(i-(len(s)-1)/2)*sz*.86/rr   # clockwise when seen from +y? handled below
                o=text(ch,sz,wht,(0,0,0),(0,0,0),ext=.004)
                yy=h*1.0+.003
                # seen from +y: right is -x
                th2=pi-th
                M=Matrix.Translation((rr*math.cos(th2),yy,rr*math.sin(th2)))@Matrix.Rotation(-(th2-pi/2),4,'Y')@Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1)))
                o.matrix_world=M; L.append(o)
    me=bake(L,'wheel'); WH[k]=(me,R,w); return WH[k]

# ---------- livery textures
import cairocffi as cairo
def livery(name,st):
    """draws side (L/R) and top textures. st: dict(base,a,b,num,style)"""
    S=360; Lx,Hz,Wy=5.0,2.2,2.6
    from cairocffi import ImageSurface,Context,FORMAT_ARGB32
    def rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in(0,2,4))
    out={}
    for view in('R','L','T'):
        H=Hz if view!='T' else Wy
        sf=ImageSurface(FORMAT_ARGB32,int(Lx*S),int(H*S)); c=Context(sf)
        c.set_source_rgb(*rgb(st['base'])); c.paint(); c.save()
        # coordinates: x forward, up
        if view=='L': c.translate(Lx/2*S,H*S); c.scale(-S,-S)
        elif view=='R': c.translate(Lx/2*S,H*S); c.scale(S,-S)
        else: c.translate(Lx/2*S,H/2*S); c.scale(S,-S)
        z0=st.get('z',.55); a,b=rgb(st['a']),rgb(st['b'])
        def poly(p,col): c.set_source_rgb(*col); c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.close_path(); c.fill()
        sty=st['style']
        if view!='T':
            if sty=='slash':
                poly([(-3,z0-.6),(-.9,z0-.6),(.1,z0+1),(-3,z0+1)],a); poly([(-.80,z0-.6),(-.66,z0-.6),(.34,z0+1),(.2,z0+1)],b)
                poly([(-.56,z0-.6),(-.50,z0-.6),(.50,z0+1),(.44,z0+1)],a)
            elif sty=='flame':
                c.set_source_rgb(*a); c.move_to(3,z0-.9); c.line_to(3,z0+.55)
                for i in range(5):
                    x=1.7-i*.55; c.curve_to(x+.2,z0+.45-i*.03,x-.3,z0+.42-i*.05,x-.75,z0+.28-i*.05); c.curve_to(x-.3,z0+.28-i*.05,x-.15,z0+.18-i*.05,x-.25,z0+.12-i*.06)
                c.line_to(-2,z0-.9); c.close_path(); c.fill_preserve(); c.set_source_rgb(*b); c.set_line_width(.035); c.stroke()
            elif sty=='band':
                poly([(-3,z0-.13),(3,z0-.02),(3,z0+.12),(-3,z0+.10)],a); poly([(-3,z0-.20),(3,z0-.07),(3,z0-.035),(-3,z0-.155)],b)
            elif sty=='retro':
                for i,cc in enumerate([a,b,rgb(st.get('c','#ffffff'))]):
                    z=z0-.05-i*.10; poly([(-3,z+.45),(-1.0,z+.45),(-.5,z),(3,z),(3,z+.085),(-.45,z+.085),(-.95,z+.535),(-3,z+.535)],cc)
        else:
            if sty in('slash',):
                poly([(-3,-2),(-.6,-2),(-.6,2),(-3,2)],a); poly([(-.5,-2),(-.36,-2),(-.36,2),(-.5,2)],b); poly([(.9,-.17),(3,-.17),(3,.17),(.9,.17)],a)
            elif sty=='flame':
                c.set_source_rgb(*a); c.move_to(3,-1.5); c.line_to(1.7,-1.5)
                for i in range(6):
                    y=-1.1+i*.4; c.curve_to(1.4,y-.2,.6 if i%2 else .9,y-.05,.35 if i%2 else .7,y); c.curve_to(.8,y+.05,1.3,y+.1,1.45,y+.2)
                c.line_to(3,1.5); c.close_path(); c.fill_preserve(); c.set_source_rgb(*b); c.set_line_width(.035); c.stroke()
            elif sty=='band':
                poly([(-3,-.34),(3,-.34),(3,-.08),(-3,-.08)],a); poly([(-3,.34),(3,.34),(3,.08),(-3,.08)],a)
            elif sty=='retro':
                for i,cc in enumerate([a,b,rgb(st.get('c','#ffffff'))]): poly([(-3,-.3+i*.2),(3,-.3+i*.2),(3,-.12+i*.2),(-3,-.12+i*.2)],cc)
        # number roundel + sponsor text, unmirrored
        def label(x,z,s,size,col,rot=0,plate=None,font='Montserrat'):
            c.save(); c.translate(x,z); 
            if view=='L': c.scale(-1,1)
            c.scale(1,-1); c.rotate(rot)
            if plate:
                c.set_source_rgb(*rgb(plate)); r=size*.78; c.new_path(); c.arc(0,0,r,0,7); c.fill(); c.set_source_rgb(*rgb(col)); c.set_line_width(size*.05); c.arc(0,0,r*.9,0,7); c.stroke()
            c.select_font_face('Poppins',cairo.FONT_SLANT_ITALIC,cairo.FONT_WEIGHT_BOLD); c.set_font_size(size); e=c.text_extents(s)
            c.move_to(-e[2]/2-e[0],-e[3]/2-e[1]); c.set_source_rgb(*rgb(col)); c.show_text(s); c.restore()
        n=str(st['num']); q=st.get('numpos',(-.1,z0)); sz=st.get('numsize',.5)
        if view!='T':
            label(q[0],q[1],n,sz,'#111111',plate='#ffffff')
            for x,z,t,s,cc in st.get('txt',[]): label(x,z,t,s,cc)
        else:
            x=st.get('roofx',-.2); label(x,0,n,sz*.95,'#111111',rot=pi/2,plate='#ffffff')
            if 'hood' in st: label(st['hood'][0],0,st['hood'][1],st['hood'][2],st['hood'][3],rot=-pi/2)
        c.restore(); p=f'{W}tex/{name}_{view}.png'; sf.write_to_png(p); out[view]=p
    return out,(Lx,Hz,Wy)
def paint(name,st,dirt=0,dirtcol='#6b4a2c'):
    if 'paint'+name in MATS: return MATS['paint'+name]
    t,(Lx,Hz,Wy)=livery(name,st); m=bpy.data.materials.new('paint'+name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes.new; K=nt.links.new
    b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.32; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.03
    tc=N('ShaderNodeTexCoord'); sp=N('ShaderNodeSeparateXYZ'); K(tc.outputs['Object'],sp.inputs[0]); sn=N('ShaderNodeSeparateXYZ'); K(tc.outputs['Normal'],sn.inputs[0])
    def ma(op,a,bv=None,c=None):
        n=N('ShaderNodeMath'); n.operation=op
        for i,q in enumerate((a,bv,c)):
            if q is None: continue
            if isinstance(q,(int,float)): n.inputs[i].default_value=q
            else: K(q,n.inputs[i])
        return n.outputs[0]
    uR=ma('MULTIPLY_ADD',sp.outputs[0],1/Lx,.5); uL=ma('SUBTRACT',1,uR); vz=ma('MULTIPLY',sp.outputs[2],1/Hz); vy=ma('MULTIPLY_ADD',sp.outputs[1],1/Wy,.5)
    def im(u,v,p):
        c=N('ShaderNodeCombineXYZ'); K(u,c.inputs[0]); K(v,c.inputs[1]); i=N('ShaderNodeTexImage'); i.image=bpy.data.images.load(p); i.extension='EXTEND'; i.interpolation='Cubic'; K(c.outputs[0],i.inputs[0]); return i.outputs[0]
    def mix(f,a,c):
        n=N('ShaderNodeMix'); n.data_type='RGBA'; K(f,n.inputs[0]); 
        for q,ix in((a,6),(c,7)):
            if isinstance(q,tuple): n.inputs[ix].default_value=q
            else: K(q,n.inputs[ix])
        return n.outputs[2]
    left=ma('GREATER_THAN',sp.outputs[1],0); side=mix(left,im(uR,vz,t['R']),im(uL,vz,t['L']))
    top=ma('GREATER_THAN',sn.outputs[2],.62); col=mix(top,side,im(uR,vy,t['T']))
    if dirt:
        n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.75; K(tc.outputs['Object'],n.inputs[0])
        g=ma('MULTIPLY_ADD',sp.outputs[2],-.55,dirt); f=N('ShaderNodeMapRange'); K(ma('ADD',n.outputs[0],g),f.inputs[0]); f.inputs[1].default_value=.55; f.inputs[2].default_value=.75
        col=mix(f.outputs[0],col,hexc(dirtcol)); K(ma('MULTIPLY_ADD',f.outputs[0],.55,.32),b.inputs['Roughness']); K(ma('SUBTRACT',1,f.outputs[0]),b.inputs['Coat Weight'])
    K(col,b.inputs['Base Color']); MATS['paint'+name]=m; return m

# ---------- bodies
def loft(st,pm,glass,side,shield,root,arches=(),crease=0,cr=.04,sub=2,trimz=None):
    n=len(st);v=[];f=[];mi=[]
    for x,w,z0,zs,wb,zb,wr,zr in st:
        half=[(w*.94,z0),(w,z0+.3*(zs-z0)),(w,z0+.78*(zs-z0)),(w*.97,zs),(wb,zb),(wr,zr),(wr*.5,zr+cr*.75),(0,zr+cr)]
        ring=[(x,-y,z) for y,z in half]+[(x,y,z) for y,z in half[:-1][::-1]]
        v+=ring
    k=15
    for i in range(n-1):
        for j in range(k-1):
            f.append((i*k+j,(i+1)*k+j,(i+1)*k+j+1,i*k+j+1)); jj=j if j<7 else 13-j
            g=(i in side and jj==4) or (i in shield and jj>=5); mi.append(1 if g else 0)
    for i in(0,n-1):
        for j in range(7): 
            q=(i*k+j,i*k+j+1,i*k+k-2-j,i*k+k-1-j); f.append((i*k+6,i*k+7,i*k+8) if j==6 else q); mi.append(0)
    o=mesh(v,f,[pm,glass],root,mi=mi,name='body'); me=o.data
    if crease:
        at=me.attributes.new('crease_edge','FLOAT','EDGE')
        vals=[]
        for e in me.edges:
            a,b=e.vertices; vals.append(crease if (a//k!=b//k and min(a%k,14-a%k) in(3,4,5)) or a//k==b//k and a//k in(0,n-1) else 0)
        at.data.foreach_set('value',vals)
    s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    so=o.modifiers.new('so','SOLIDIFY'); so.thickness=.035
    cut=[]
    for ax,r,z,y in arches:
        for sg in(-1,1):
            c=cyl(r,1.0,glass,(ax,sg*(y+.5),z),'y',root,n=64,b=0.001); c.modifiers.clear(); c.hide_render=True; c.display_type='WIRE'
            b=o.modifiers.new('bo','BOOLEAN'); b.object=c; b.operation='DIFFERENCE'; b.solver='EXACT'; cut.append(c)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); ev=o.evaluated_get(dg)
    me2=bpy.data.meshes.new_from_object(ev,depsgraph=dg)
    o.modifiers.clear(); o.data=me2
    for c in cut: bpy.data.objects.remove(c)
    es=o.modifiers.new('es','EDGE_SPLIT'); es.split_angle=.75
    bv=BVHTree.FromPolygons([w.co for w in me2.vertices],[p.vertices for p in me2.polygons])
    return o,bv
def patch(bv,org,u,v,d,m,root,off=.012,p=4,n=14,bulge=0):
    """superellipse decal: org centre, u,v half-axes vecs, d ray direction"""
    org,u,v,d=map(Vector,(org,u,v,d)); vs=[];fs=[]
    for i in range(n+1):
        for j in range(n+1):
            a=2*i/n-1;b=2*j/n-1; r=max(abs(a),abs(b)); l=(abs(a)**p+abs(b)**p)**(1/p) if r else 1; a,b=a*r/l,b*r/l
            o=org+u*a+v*b; h=bv.ray_cast(o-d*1.5,d)
            q=h[0] if h[0] else o; vs.append(q-d*(off+bulge*(1-r*r)) if r<1 else q+d*.005)
    for i in range(n):
        for j in range(n): a=i*(n+1)+j; fs.append((a,a+1,a+n+2,a+n+1))
    return mesh(vs,fs,m,root)
def shock(a,b,col,root,r=.075):
    a,b=Vector(a),Vector(b); d=b-a; L=d.length; e=empty(a,(0,0,0),root); e.rotation_mode='QUATERNION'; e.rotation_quaternion=d.to_track_quat('Z','Y')
    al=mat('alu'+col,col,.25,.9,coat=.3); st=mat('steel'); 
    cyl(r*.72,L*.5,al,(0,0,L*.25),parent=e,n=24); cyl(r*.95,L*.05,al,(0,0,L*.06),parent=e,n=24); cyl(r*.28,L,st,(0,0,L*.5),parent=e,n=12); cyl(r*.95,L*.04,mat('blackp'),(0,0,L*.93),parent=e,n=24)
    n=7;pts=[(r*math.cos(t*2*pi),r*math.sin(t*2*pi),L*.1+L*.81*t/n) for t in np.linspace(0,n,n*14)]
    tube(pts,r*.17,mat('spring','#f4f4f4',.35,coat=.5),e,res=2)
    for p in(0,L): cyl(r*.5,r*.9,mat('blackp'),(0,0,p),'y',e,n=16)
def chassis(root,wb,tr,R,dz,hubz,shockcol,ztop,w=.55,length=None,arm=True,tw=(.62,.62),th=(.95,.95)):
    blk=mat('blackp'); cf=mat('carbon','#1b1c20',.3,.2,coat=1); st=mat('steel'); L=length or wb*1.2
    z=hubz-.17
    box((L,w*2*.8,.05),cf,(0,0,z),parent=root,bevel=.015)
    box((1.0,.36,.22),mat('batt','#1f58c7',.4,coat=.5),(-.05,.24,z+.15),parent=root,bevel=.03)
    cyl(.17,.5,mat('motor','#c02424',.3,.6),(-wb/2+.42,-.2,z+.2),'x',root); 
    for q in(-.12,.12): cyl(.172,.03,blk,(-wb/2+.42+q,-.2,z+.2),'x',root)
    tube([(-wb/2+.7,-.2,z+.25),(-.3,-.35,z+.35),(0,-.1,z+.34),(.2,.2,z+.28)],.022,mat('wire','#d62828',.4),root,smoothc=True)
    for k,sx in enumerate((-1,1)):
        x=sx*wb/2; box((.5,.34,.34),blk,(x,0,hubz-.02),parent=root,bevel=.05)
        box((.05,tw[k]*2,.16),cf,(x+sx*.05,0,th[k]),parent=root,bevel=.02); box((.05,.34,th[k]-hubz),cf,(x+sx*.05,0,(th[k]+hubz)/2),parent=root,bevel=.02)
        for sy in(-1,1):
            i=(k*2)+(0 if sy<0 else 1); hz=hubz+dz[i]; yo=sy*(tr/2-.13)
            for dx in(-.17,.17): rod((x+dx,sy*.17,z+.06),(x+dx*.45,yo,hz-.10),.032,blk,root)
            rod((x-.08,sy*.42,(z+.04+hz-.1)/2),(x+.08,sy*.42,(z+.04+hz-.1)/2),.035,blk,root)
            rod((x-sx*.05,sy*.2,hubz+.12),(x-sx*.03,yo,hz+.12),.018,st,root); rod((x,sy*.17,hubz),(x,yo,hz),.03,st,root)
            box((.13,.10,.32),blk,(x,yo,hz),parent=root,bevel=.03)
            t=.62; shock((x+sx*.12,sy*tw[k]*.92,th[k]+.02),(x+sx*.12,sy*(.17+(tr/2-.3)*t),z+.08+(hz-.1-z-.06)*t),shockcol,root)
def antenna(root,p,h,col,lean=(-.25,0)):
    pts=[(p[0]+lean[0]*t*t*h*.5,p[1]+lean[1]*t*t,p[2]+h*t) for t in np.linspace(0,1,9)]
    tube(pts,.013,mat('ant','#f7f7f7',.4),root,res=2); q=pts[-1]
    m=mat('flag'+col,col,.6,sheen=.3); v=[];f=[]
    for i in range(9):
        t=i/8; hh=.13*(1-t)
        for s in(-1,1): v.append((q[0]-t*.42,q[1]+.05*math.sin(t*7)*t,q[2]-.13+s*hh))
    for i in range(8): f.append((2*i,2*i+1,2*i+3,2*i+2))
    mesh(v,f,m,root)
def spot(root,p,r,on,axis=(1,0,0),col='#fff1d0',depth=.14):
    blk=mat('blackp'); e=empty(p,(0,0,0),root); e.rotation_mode='QUATERNION'; e.rotation_quaternion=Vector(axis).to_track_quat('Z','Y')
    lathe([(0,-depth),(r*.6,-depth*.8),(r,-depth*.1),(r,.02),(r*.9,.025),(r*.86,0)],blk,32,'z',e)
    lathe([(r*.88,.005),(r*.5,.03),(0,.04)],mat('lampon'+col,col,.2,emit=on) if on else mat('lamp','#e9eef5',.05,.6,coat=1),32,'z',e)
def put_wheels(root,kinds,rim,wb,tr,hubz,dz,steer,spin,moving):
    for k,sx in enumerate((-1,1)):
        me,R,w=wheel(kinds[k],rim)
        for sy in(-1,1):
            i=k*2+(0 if sy<0 else 1); e=empty((sx*wb/2,sy*tr/2,hubz+dz[i]),(0,0,(steer if sx>0 else 0)+(pi if sy<0 else 0)),root)
            o=link(bpy.data.objects.new('wh',me),e); a=(spin+i*.7)*(1 if sy>0 else -1)
            if moving:
                d=moving/R*(1 if sy>0 else -1)
                for fr,q in((0,a-d),(2,a+d)): o.rotation_euler=(0,q,0); o.keyframe_insert('rotation_euler',frame=fr)
            else: o.rotation_euler=(0,a,0)
def arch(root,x,r,z,y,m,t=.055,a0=-.15,wd=.2):
    for s in(-1,1):
        vs=[];fs=[];n=26
        for i in range(n+1):
            a=a0+(pi-2*a0)*i/n
            for rr,yy in((r-.01,y-.1),(r-.01,y+wd*.5),(r+t,y+wd*.42),(r+t*1.3,y-.1)): vs.append((x+rr*math.cos(a),s*yy,z+rr*math.sin(a)))
        for i in range(n):
            for j in range(4): fs.append((i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j))
        fs+= [(0,1,2,3),(n*4,n*4+1,n*4+2,n*4+3)]
        mesh(vs,fs,m,root,bevel=.012)

def car(kind,name,st,loc=(0,0,0),rot=(0,0,0),rim='#f5c518',dz=(0,0,0,0),steer=0,spin=.3,moving=0,lights=0,shockcol='#e0a010',dirt=0,dirtcol='#6b4a2c',flag=None,under=None):
    root=empty(loc,rot); gl=mat('carglass','#07090d',.06,coat=1); blk=mat('blackp'); wheel('drift','#c9ccd2') if 0 else None
    mat('steel','#c9ccd2',.25,1); mat('spring','#f4f4f4',.35,coat=.5)
    blk=mat('blackp','#111215',.45); pm=paint(name,st,dirt,dirtcol); red=mat('tail','#ff1a12',.2,emit=6 if lights else .6)
    if kind=='drift':
        wb,tr,hz=2.62,1.72,.335
        S=[(-2.28,.78,.36,.74,.70,.80,.60,.82),(-2.15,.93,.24,.87,.82,.92,.68,.93),(-1.72,.99,.17,.90,.83,.95,.66,.965),(-1.42,.99,.15,.90,.82,.945,.64,.97),(-.72,.97,.13,.86,.80,.90,.57,1.27),(-.22,.96,.13,.84,.79,.88,.59,1.33),(-.12,.96,.13,.84,.79,.88,.59,1.33),(.28,.96,.13,.83,.79,.87,.57,1.28),(1.0,.98,.14,.82,.80,.86,.68,.885),(1.6,.985,.15,.77,.80,.81,.62,.835),(2.02,.95,.16,.66,.77,.70,.52,.735),(2.27,.82,.20,.50,.62,.54,.40,.56)]
        o,bv=loft(S,pm,gl,[4,6],[3,7],root,[(1.31,.43,.36,.55),(-1.31,.44,.36,.55)],cr=.03)
        arch(root,1.31,.43,.36,.99,pm,wd=.1,a0=.02); arch(root,-1.31,.44,.36,.99,pm,wd=.12,a0=.02)
        chassis(root,wb,tr,.33,dz,hz,shockcol,.8,w=.7,length=3.6,tw=(.5,.5),th=(.62,.6))
        hl=mat('hl%g'%lights,'#eaf4ff',.1,emit=lights*6) if lights else mat('hl0','#dfe8f2',.05,.4,coat=1)
        for s in(-1,1):
            patch(bv,(2.2,s*.60,.60),(0,.20,0),(0,s*.02,.05),(-1,0,0),blk,root,.004,p=6); patch(bv,(2.2,s*.60,.60),(0,.165,0),(0,s*.02,.03),(-1,0,0),hl,root,.02,p=6)
            patch(bv,(-2.2,s*.56,.74),(0,.23,0),(0,0,.05),(1,0,0),red,root,.01,p=6)
            patch(bv,(2.2,s*.62,.34),(0,.14,0),(0,0,.06),(-1,0,0),blk,root,.006)
            box((.16,.12,.10),pm,(.72,s*1.03,.96),parent=root,bevel=.035); rod((.72,s*.8,.88),(.72,s*1.0,.95),.02,blk,root)
            box((2.0,.05,.10),blk,(0,s*.99,.15),parent=root,bevel=.015)
            box((.36,.03,.34),blk,(-2.08,s*.92,1.30),parent=root,bevel=.012); box((.08,.03,.4),blk,(-2.0,s*.45,1.05),(0,-.15,0),root,bevel=.01)
        patch(bv,(2.2,0,.38),(0,.38,0),(0,0,.085),(-1,0,0),blk,root,.006,p=6)
        for x,y in((1.35,.3),(1.35,-.3)): patch(bv,(x,y,1),(.13,0,0),(0,.09,0),(0,0,-1),blk,root,.004)
        box((.34,1.84,.035),pm,(-2.08,0,1.40),(0,-.16,0),root,bevel=.015)
        box((.42,1.86,.03),blk,(2.18,0,.13),parent=root,bevel=.012); box((.4,1.3,.03),blk,(-2.2,0,.2),(0,.25,0),root,bevel=.01)
        for y in(-.45,-.15,.15,.45): box((.4,.02,.12),blk,(-2.22,y,.2),parent=root,bevel=.005)
        for s in(-.5,-.4): lathe([(.05,-.1),(.055,.1),(.042,.1),(.04,-.1)],mat('steel'),20,'x',root,(-2.32,s,.32))
        put_wheels(root,('drift','drift'),rim,wb,tr,hz,dz,steer,spin,moving)
        if under:
            for s in(-1,1):
                l=bpy.data.lights.new('u','AREA'); l.shape='RECTANGLE'; l.size=2.4; l.size_y=.1; l.energy=under[1]; l.color=hexc(under[0])[:3]; q=link(bpy.data.objects.new('u',l),root); q.location=(0,s*.8,.12); q.rotation_euler=(s*.4,0,0)
    elif kind=='buggy':
        wb,tr,hz=2.85,2.12,.44
        S=[(-1.62,.13,.36,.60,.11,.64,.08,.68),(-1.25,.26,.28,.62,.20,.70,.14,.80),(-.85,.50,.24,.60,.34,.74,.24,.95),(-.40,.68,.23,.55,.42,.74,.30,1.10),(-.02,.70,.23,.53,.43,.72,.31,1.12),(.22,.66,.23,.52,.42,.70,.28,1.03),(.72,.46,.25,.50,.33,.62,.26,.70),(1.2,.31,.29,.46,.22,.54,.17,.58),(1.68,.21,.33,.42,.15,.45,.11,.47)]
        o,bv=loft(S,pm,gl,[2,3,4],[5],root,cr=.035)
        chassis(root,wb,tr,.44,dz,hz,shockcol,.9,w=.52,length=3.3,tw=(.60,.52),th=(1.0,.92))
        # wing
        e=empty((-1.93,0,1.22),(0,-.22,0),root); vs=[];fs=[]; pf=[(-.33,.07),(-.15,.035),(.1,.03),(.3,-.005),(.3,-.025),(.1,0),(-.15,.005),(-.33,.045)]
        for y in np.linspace(-.92,.92,9): vs+=[(x,y,z) for x,z in pf]
        for i in range(8):
            for j in range(8): fs.append((i*8+j,i*8+(j+1)%8,(i+1)*8+(j+1)%8,(i+1)*8+j))
        wm=mat('wing'+st['a'],st['a'],.3,coat=1); mesh(vs,fs,wm,e,bevel=.008)
        for s in(-1,1):
            box((.8,.035,.34),wm,(0,s*.93,.03),parent=e,bevel=.05,seg=4); rod((-1.52,s*.17,.62),(-1.88,s*.17,1.2),.035,blk,root)
        text(str(st['num']),.3,mat('white','#f6f6f2',.4),(-1.93,0,1.28),(0,-.2,-pi/2),root,ext=.004)
        box((.28,.62,.05),blk,(1.95,0,.33),(0,-.35,0),root,bevel=.02,seg=3); box((.35,.24,.05),blk,(1.78,0,.36),(0,-.1,0),root)
        for s in(-1,1):
            spot(root,(.60,s*.16,.93),.095,lights,(1,0,-.08)) if lights or st.get('lamps') else None
        if lights or st.get('lamps'): rod((.5,-.27,.80),(.5,.27,.80),.02,blk,root)
        antenna(root,(-.75,-.3,.9),1.7,flag or st['a'])
        put_wheels(root,('buggyR','buggyF'),rim,wb,tr,hz,dz,steer,spin,moving)
    elif kind in('monster','truck'):
        mo=kind=='monster'; wb,tr,hz=(2.95,2.35,.74) if mo else (3.0,2.1,.56); up=.62 if mo else .22
        body=empty((0,0,up),(0,0,0),root)
        S=[(-2.12,.82,.42,.86,.76,.92,.70,.94),(-2.0,.90,.38,.92,.84,.98,.74,1.0),(-1.3,.92,.36,.92,.85,.99,.74,1.0),(-.82,.92,.34,.92,.85,.99,.74,1.01),(-.74,.92,.34,.92,.84,1.0,.68,1.40),(-.62,.92,.34,.92,.84,1.0,.66,1.52),(-.12,.92,.34,.92,.84,1.0,.67,1.55),(-.04,.92,.34,.92,.84,1.0,.67,1.55),(.22,.92,.34,.92,.84,.99,.66,1.50),(.82,.93,.34,.92,.86,.98,.76,1.02),(1.4,.93,.35,.89,.84,.95,.70,.99),(1.95,.91,.38,.80,.80,.88,.64,.92),(2.12,.82,.44,.72,.72,.78,.56,.80)]
        ar=.80 if mo else .66; za=hz-up+.02
        o,bv=loft(S,pm,gl,[5,7],[8],body,[(wb/2,ar,za,.5),(-wb/2,ar,za,.5)],crease=.45,cr=.03)
        chassis(root,wb,tr,.7,dz,hz,shockcol,1.2,w=.5,length=3.6,tw=(.6,.6),th=(hz+.62,hz+.62))
        patch(bv,(2.1,0,.62),(0,.50,0),(0,0,.12),(-1,0,0),blk,body,.006,p=7)
        gm=mat('steel')
        for i in range(-4,5): patch(bv,(2.1,i*.11,.62),(0,.018,0),(0,0,.10),(-1,0,0),gm,body,.016,p=6,n=6)
        hl=mat('hl%g'%lights,'#fff2d8',.1,emit=lights*3) if lights else mat('hl0','#dfe8f2',.05,.4,coat=1)
        for s in(-1,1):
            patch(bv,(2.1,s*.66,.66),(0,.12,0),(0,0,.09),(-1,0,0),blk,body,.006); patch(bv,(2.1,s*.66,.66),(0,.095,0),(0,0,.065),(-1,0,0),hl,body,.02,bulge=.03); patch(bv,(-2.1,s*.68,.72),(0,.08,0),(0,0,.13),(1,0,0),red,body,.012)
            tube([(-.95,s*.55,1.0),(-.95,s*.55,1.62),(-.85,s*.5,1.70)],.045,gm,body); rod((-.95,s*.55,1.55),(-1.6,s*.62,1.02),.04,gm,body)
            box((.13,.12,.16),blk,(.55,s*1.03,1.08),parent=body,bevel=.03)
            tube([(-.9,s*1.0,.36),(-.7,s*1.06,.32),(.6,s*1.06,.32),(.8,s*1.0,.36)],.045,gm,body,smoothc=True)
        rod((-.95,-.55,1.62),(-.95,.55,1.62),.045,gm,body)
        for y in(-.39,-.13,.13,.39): spot(body,(-.88,y,1.74),.10,lights*1.5,(1,0,0))
        tube([(2.12,-.75,.45),(2.32,-.6,.42),(2.32,.6,.42),(2.12,.75,.45)],.055,gm,body); tube([(2.30,-.38,.42),(2.36,-.34,.85),(2.36,.34,.85),(2.30,.38,.42)],.045,gm,body)
        # blower on hood
        if mo:
            box((.42,.34,.2),gm,(1.25,0,1.09),parent=body,bevel=.03); 
            for i in range(5): box((.36,.02,.03),blk,(1.25,-.12+.06*i,1.2),parent=body,bevel=.004)
            box((.34,.40,.15),mat('scoop',st['b'],.3,coat=1),(1.25,0,1.28),parent=body,bevel=.05); box((.02,.32,.09),blk,(1.42,0,1.28),parent=body,bevel=.005)
        antenna(root,(-1.7,.6,up+1.0),1.7,flag or st['a'])
        put_wheels(root,('monster' if mo else 'truck',)*2,rim,wb,tr,hz,dz,steer,spin,moving)
    elif kind=='crawler':
        wb,tr,hz=2.9,1.95,.62; up=.50; body=empty((0,0,up),(0,0,0),root)
        S=[(-1.95,.80,.36,.98,.79,1.02,.68,1.60),(-1.88,.82,.34,.98,.81,1.02,.70,1.66),(-1.05,.83,.34,.98,.82,1.02,.71,1.70),(-.95,.83,.34,.98,.82,1.02,.71,1.70),(-.30,.83,.34,.98,.82,1.02,.71,1.70),(-.20,.83,.34,.98,.82,1.02,.71,1.70),(.38,.83,.34,.98,.82,1.02,.69,1.66),(.62,.83,.34,.98,.82,1.02,.72,1.05),(1.2,.80,.35,.96,.78,1.0,.70,1.03),(1.82,.76,.37,.93,.74,.97,.66,.99),(1.90,.74,.40,.90,.70,.93,.62,.95)]
        o,bv=loft(S,pm,gl,[1,3,5],[6],body,[(wb/2,.62,hz-up+.04,.45),(-wb/2,.66,hz-up+.04,.45)],crease=.93,cr=.02)
        arch(body,wb/2,.62,hz-up+.04,.83,blk,.06,wd=.36); arch(body,-wb/2,.66,hz-up+.04,.83,blk,.06,wd=.36)
        chassis(root,wb,tr,.6,dz,hz,shockcol,1.2,w=.45,length=3.3,tw=(.5,.5),th=(hz+.55,hz+.55))
        patch(bv,(1.9,0,.72),(0,.40,0),(0,0,.15),(-1,0,0),blk,body,.006,p=8)
        for i in range(3): patch(bv,(1.9,0,.63+i*.09),(0,.37,0),(0,0,.018),(-1,0,0),mat('steel'),body,.016,p=8,n=8)
        for s in(-1,1):
            spot(body,(1.93,s*.56,.74),.13,lights,(1,0,0)); patch(bv,(-1.9,s*.68,.72),(0,.06,0),(0,0,.12),(1,0,0),red,body,.012)
            box((1.75,.14,.07),blk,(0,s*.93,.30),parent=body,bevel=.02); box((.12,.1,.18),blk,(.55,s*.95,1.13),parent=body,bevel=.03)
            rod((-1.8,s*.68,1.80),(.30,s*.68,1.80),.03,blk,body); rod((.62,s*.73,1.1),(.42,s*.70,1.78),.025,blk,body)
            for x in(-1.7,-.8,.2): rod((x,s*.68,1.68),(x,s*.68,1.8),.025,blk,body)
        for x in np.linspace(-1.75,.25,8): rod((x,-.68,1.8),(x,.68,1.8),.022,blk,body)
        box((.12,1.2,.13),blk,(.36,0,1.88),parent=body,bevel=.02)
        for y in np.linspace(-.5,.5,8): spot(body,(.43,y,1.88),.052,lights*2 if lights else 0,(1,0,0),depth=.03)
        box((.62,.42,.26),mat('case','#d8a21c',.5),(-1.35,.32,1.95),parent=body,bevel=.04); box((.5,.3,.34),mat('jerry','#a32a1d',.45),(-1.35,-.36,1.98),parent=body,bevel=.05)
        for i in range(2): box((.02,.44,.27),blk,(-1.5+i*.3,.32,1.955),parent=body,bevel=.004)
        cyl(.13,.55,mat('roll','#3f6b4a',.8),(-.75,.1,1.95),'y',body); 
        for y in(-.08,.28): cyl(.134,.03,blk,(-.75,y,1.95),'y',body)
        me,R,w=wheel('crawler',rim); q=link(bpy.data.objects.new('sp',me),body); q.location=(-2.12,0,.98); q.rotation_euler=(0,0,pi/2); q.scale=(.86,.8,.86)
        box((.16,1.5,.16),blk,(2.05,0,.42),parent=body,bevel=.03); cyl(.10,.42,mat('rope','#e0761c',.7,bump=(40,.5,.02)),(2.12,0,.56),'y',body); 
        for s in(-1,1): cyl(.14,.05,blk,(2.12,s*.24,.56),'y',body); tube([(2.12,s*.6,.42),(2.24,s*.6,.42),(2.24,s*.6,.34)],.03,mat('hook','#d62828',.35,.3),body)
        antenna(root,(-1.8,-.72,up+1.0),1.6,flag or st['a'])
        put_wheels(root,('crawler',)*2,rim,wb,tr,hz,dz,steer,spin,moving)
    return root
LIV=dict(
 buggy=dict(base='#e8261c',a='#ffc815',b='#ffffff',num=7,style='slash',z=.45,numpos=(-.02,.40),numsize=.26,roofx=-.2,lamps=1,hood=(.98,'VOLT',.13,'#ffffff')),
 buggy2=dict(base='#1667e6',a='#ffffff',b='#ff7a1a',num=22,style='slash',z=.45,numpos=(-.02,.40),numsize=.24,roofx=-.2),
 buggy3=dict(base='#23b45a',a='#101418',b='#d9ff3d',num=5,style='slash',z=.45,numpos=(-.02,.40),numsize=.26,roofx=-.2),
 drift=dict(base='#f4f5f7',a='#ff2f7d',b='#19c3e6',c='#ffd21f',num=86,style='slash',z=.55,numpos=(.02,.52),numsize=.38,roofx=-.18,hood=(1.55,'KAIZO',.24,'#111111'),txt=[(-.95,.72,'DRIFT CREW',.13,'#ffffff'),(.62,.26,'NITRA',.12,'#111111')]),
 drift2=dict(base='#15171c',a='#ff7a1a',b='#ffffff',num=13,style='band',z=.55,numpos=(.02,.52),numsize=.38,roofx=-.18),
 monster=dict(base='#14286e',a='#ff6a13',b='#ffd21f',num=3,style='flame',z=.68,numpos=(-.42,.68),numsize=.36,roofx=-.28,txt=[(-1.55,.86,'BASSE',.15,'#ffffff')]),
 truck=dict(base='#f6f3ea',a='#e4572e',b='#f3a712',c='#29706f',num=41,style='retro',z=.66,numpos=(-.3,.68),numsize=.32,roofx=-.3),
 crawler=dict(base='#c9b489',a='#2f4a3a',b='#e07a2a',num=9,style='band',z=.62,numpos=(-.1,.72),numsize=.30,roofx=5),
)
# ---------- scene utils
def world(h,strength=1,rot=0,bg=None,blur=None,tint=None):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; N=nt.nodes.new;K=nt.links.new
    b=nt.nodes['Background']; b.inputs[1].default_value=strength
    if h.startswith('#'): b.inputs[0].default_value=hexc(h); return w
    e=N('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(D+'hdr/'+h); e.interpolation='Cubic'
    m=N('ShaderNodeMapping'); m.inputs['Rotation'].default_value=(0,0,rot); tc=N('ShaderNodeTexCoord'); K(tc.outputs['Generated'],m.inputs[0]); K(m.outputs[0],e.inputs[0]); K(e.outputs[0],b.inputs[0]); return w
def sun(d,e,col='#fff0d8',ang=.02):
    l=bpy.data.lights.new('s','SUN'); l.energy=e; l.color=hexc(col)[:3]; l.angle=ang; o=link(bpy.data.objects.new('s',l)); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector(d).to_track_quat('-Z','Y'); return o
def area(p,t,sz,e,col='#ffffff',sy=None,vis=False):
    l=bpy.data.lights.new('a','AREA'); l.size=sz; l.energy=e; l.color=hexc(col)[:3]
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=link(bpy.data.objects.new('a',l)); o.location=p; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(t)-Vector(p)).to_track_quat('-Z','Y'); o.visible_camera=vis; return o
def point(p,e,col='#ffffff',r=.1):
    l=bpy.data.lights.new('p','POINT'); l.energy=e; l.color=hexc(col)[:3]; l.shadow_soft_size=r; o=link(bpy.data.objects.new('p',l)); o.location=p; return o
def camera(p,t,lens=35,f=None,focus=None,roll=0,move=None):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.clip_end=2000; o=link(bpy.data.objects.new('c',c)); o.location=p; o.rotation_mode='QUATERNION'
    o.rotation_quaternion=(Vector(t)-Vector(p)).to_track_quat('-Z','Y')@Euler((0,0,roll)).to_quaternion()
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=(Vector(focus or t)-Vector(p)).length
    bpy.context.scene.camera=o; return o
def moveobjs(objs,v):
    """linear motion v units per frame, centred on frame 1"""
    for o in objs:
        b=o.location.copy()
        for fr,s in((0,-1),(2,1)): o.location=b+Vector(v)*s; o.keyframe_insert('location',frame=fr)
def render(out,sam=96,res=(1600,900),pct=100,exp=0,look='AgX - Punchy',shutter=0):
    from bpy_extras import anim_utils
    for a in bpy.data.actions:
        for l in a.layers:
            for s in l.strips:
                for cb in s.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation='LINEAR'
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=sam; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=4; c.transparent_max_bounces=24; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4
    s.render.resolution_x,s.render.resolution_y=res; s.render.resolution_percentage=pct; s.view_settings.view_transform='AgX'; s.view_settings.look=look; s.view_settings.exposure=exp
    s.frame_set(1); 
    if shutter: s.render.use_motion_blur=True; s.render.motion_blur_shutter=shutter
    s.render.image_settings.file_format='PNG'; s.render.filepath=out; s.render.threads_mode='AUTO'; bpy.ops.render.render(write_still=True)
