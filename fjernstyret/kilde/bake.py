import sys; sys.path.insert(0,'/home/claude/g'); import room; from room import *
Q=float(sys.argv[1]) if len(sys.argv)>1 else 1; what=sys.argv[2] if len(sys.argv)>2 else 'all'
import cv2
S=lambda:bpy.context.scene
def cfg(sam):
    s=S(); s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=sam; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.max_bounces=6; c.diffuse_bounces=4; c.transparent_max_bounces=8; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=6
    s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.render.image_settings.file_format='HDR'
def ortho(p,rot,w,res,out,hide_):
    c=bpy.data.cameras.new('o'); c.type='ORTHO'; c.ortho_scale=w; c.clip_end=200; o=link(bpy.data.objects.new('o',c)); o.location=p; o.rotation_euler=rot; s=S(); s.camera=o; s.render.resolution_x,s.render.resolution_y=res; s.render.resolution_percentage=100; s.render.filepath=out
    for q in bpy.data.objects: q.visible_camera=q.name in hide_
    bpy.ops.render.render(write_still=True)
    for q in bpy.data.objects: q.visible_camera=True
reset(); build(); lights(); bpy.context.view_layer.update(); print('built',len(room.PROPS),time.time()-T0,flush=True)
if what in('all','floor'):
    cfg(int(90*Q)); k=Q**.5; ortho((0,0,20),(0,0,0),104,(int(1560*k),int(1140*k)),G+'floor.hdr',['FLOOR']); print('floor',time.time()-T0,flush=True)
if what in('all','walls'):
    cfg(int(64*Q))
    for n,p,r,w,res in(('R',(20,0,13),(pi/2,0,-pi/2),76,(608,208)),('T',(0,10,13),(pi/2,0,0),104,(832,208)),('L',(-20,0,13),(pi/2,0,pi/2),76,(608,208)),('B',(0,-10,13),(pi/2,0,pi),104,(832,208))): ortho(p,r,w,res,G+f'wall{n}.hdr',['WALL_'+n])
    ortho((0,0,10),(pi,0,0),104,(416,304),G+'ceil.hdr',['CEIL']); print('walls',time.time()-T0,flush=True)
if what in('all','env'):
    cfg(int(96*Q)); tex_f=bpy.data.objects['FLOOR']; tex_f.data.materials[0]=mat('floorenv',(.23,.11,.045,1),.4)
    c=bpy.data.cameras.new('p'); c.type='PANO'
    try: c.panorama_type='EQUIRECTANGULAR'
    except Exception: c.cycles.panorama_type='EQUIRECTANGULAR'
    o=link(bpy.data.objects.new('p',c)); o.location=(0,-3,3.5); o.rotation_euler=(pi/2,0,0); s=S(); s.camera=o; s.render.resolution_x,s.render.resolution_y=512,256
    s.render.image_settings.file_format='HDR'; s.render.filepath=G+'env.hdr'; bpy.ops.render.render(write_still=True); print('env',time.time()-T0,flush=True)
if what in('all','props'):
    me=bake(room.PROPS,'props'); o=link(bpy.data.objects.new('props',me)); bm=bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005); dz=[f for f in bm.faces if f.calc_area()<1e-6 or all(v.co.z<.004 for v in f.verts) and abs(f.normal.z)>.9]; bmesh.ops.delete(bm,geom=dz,context='FACES'); 
    bvt=BVHTree.FromBMesh(bm); kill=[]
    for f in bm.faces:
        c=f.calc_center_median(); hid=True
        for q in [c]+[c.lerp(v.co,.9) for v in f.verts]:
            p=q+f.normal*.004; out=abs(q.x+f.normal.x*.3)>51.95 or abs(q.y+f.normal.y*.3)>37.95 or q.z+f.normal.z*.05<.01
            h=bvt.ray_cast(p,f.normal,.12)
            if not(out or h[0]): hid=False;break
        if hid: kill.append(f)
    print('hidden',len(kill)); bmesh.ops.delete(bm,geom=kill,context='FACES'); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    print('tris',len(me.polygons),flush=True); smooth(me)
    for l in list(me.uv_layers): me.uv_layers.remove(l)
    me.uv_layers.new(name='UV'); bpy.context.view_layer.objects.active=o; [q.select_set(False) for q in bpy.data.objects]; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.0008,area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); print('uv',time.time()-T0,flush=True)
    sz=int(2048*Q**.5); im=bpy.data.images.new('b',sz,sz,float_buffer=True,alpha=True); 
    for m in me.materials: 
        n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n
    cfg(int(56*Q)); s=S(); s.cycles.use_adaptive_sampling=False; b=s.render.bake; b.use_pass_direct=b.use_pass_indirect=b.use_pass_color=True; b.margin=4
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT','COLOR'},margin=4,use_clear=True)
    a=np.zeros(sz*sz*4,np.float32); im.pixels.foreach_get(a); np.save(G+'props.npy',a.reshape(sz,sz,4)[::-1,:,:3].astype(np.float16))
    n=len(me.loops); co=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); vi=np.zeros(n,np.int32); me.loops.foreach_get('vertex_index',vi); uv=np.zeros(n*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); nr=np.zeros(n*3,np.float32)
    es=o.modifiers.new('e','EDGE_SPLIT'); es.split_angle=.7; me.corner_normals.foreach_get('vector',nr)
    np.savez(G+'props.npz',p=co.reshape(-1,3)[vi],uv=uv.reshape(-1,2),n=nr.reshape(-1,3)); print('props',time.time()-T0,flush=True)
