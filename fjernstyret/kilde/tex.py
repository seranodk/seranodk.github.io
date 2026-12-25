import sys; sys.path.insert(0,'/home/claude/w'); from props import *
G='/home/claude/g/data/'
def emit(m):
    nt=m.node_tree; b=nt.nodes['Principled BSDF']; e=nt.nodes.new('ShaderNodeEmission'); i=b.inputs['Base Color']
    if i.links: nt.links.new(i.links[0].from_socket,e.inputs[0])
    else: e.inputs[0].default_value=i.default_value
    nt.links.new(e.outputs[0],nt.nodes['Material Output'].inputs[0])
def shot(p,w,res,out,sam=24,alpha=False):
    c=bpy.data.cameras.new('o'); c.type='ORTHO'; c.ortho_scale=w; o=link(bpy.data.objects.new('o',c)); o.location=p; s=bpy.context.scene; s.camera=o; s.render.resolution_x,s.render.resolution_y=res; s.render.engine='CYCLES'; s.cycles.samples=sam; s.cycles.use_denoising=False; s.view_settings.view_transform='Standard'; s.render.film_transparent=alpha; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if alpha else 'RGB'; s.render.filepath=out; bpy.ops.render.render(write_still=True)
reset(); m=wood('floor','#7d4a26','#b9793f',.35,.28); 
W_=1.7
for i in range(8):
    x=0; r=random.Random(i); cuts=[0]+([9+r.uniform(-2,2),18+r.uniform(-3,3)])+[28]
    for a,b in zip(cuts,cuts[1:]): box((b-a-.03,W_-.03,.2),m,((a+b)/2,(i+.5)*W_,0),bevel=0)
emit(m); world('#120a06',1); shot((14,6.8,5),28,(2048,995),G+'planks.png')
reset(); nm=mat('needle','#2c6636',.8,var=.35); bk=mat('bark','#4a3420',.9); rr=random.Random(5); v=[];f=[]
def needles(a,b,n,l):
    a,b=Vector(a),Vector(b);d=(b-a).normalized()
    for i in range(n):
        q=a.lerp(b,rr.random()); u=Vector((rr.gauss(0,1),rr.gauss(0,1),rr.gauss(0,.6))).cross(d).normalized(); t=(u+d*.8).normalized()*l*rr.uniform(.7,1.1); w_=t.cross(Vector((0,0,1))).normalized()*.028; k=len(v); v.extend([q-w_,q+w_,q+t]); f.append((k,k+1,k+2))
needles((0,0,0),(3.5,0,0),520,.42); rod((0,0,0),(3.4,0,0),.05,bk)
for i in range(6):
    x=.35+i*.45
    for s in(-1,1): e=(x+.95-i*.05,s*(1.35-i*.17),0); needles((x,0,0),e,230,.36); rod((x,0,0),e,.025,bk)
mesh(v,f,nm); area((1,-2,6),(1,0,0),5,900,'#ffe0b8'); world('#6f86a8',.5); shot((1.95,0,5),4.1,(512,448),G+'gren.png',32,True)
