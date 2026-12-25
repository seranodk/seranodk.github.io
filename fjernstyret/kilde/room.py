import sys; sys.path.insert(0,'/home/claude/w'); from props import *
import json,time
T0=time.time(); L=json.load(open('/home/claude/g/data/layout.json')); G='/home/claude/g/data/'
def prop(o): PROPS.append(o); return o
def grab(fn):
    a=set(bpy.data.objects); fn(); PROPS.extend([o for o in bpy.data.objects if o not in a and o.type in('MESH','CURVE','FONT') and o.location.z>-400])
def build():
    global PROPS; PROPS=[]
    RX,RY,RZ=L['room']
    # floor (wood, white to camera)
    f=mesh([(-RX,-RY,0),(RX,-RY,0),(RX,RY,0),(-RX,RY,0)],[(0,1,2,3)],None or ntmat('floorw',floorw)); f.name='FLOOR'
    wall=mat('wallp','#6f8f8c',.9); wh=mat('trim','#efe9dc',.5); W_=[]
    # walls: top wall with window hole filled by glass plane
    for n,(a,b) in dict(R=((RX,-RY),(RX,RY)),T=((RX,RY),(-RX,RY)),L=((-RX,RY),(-RX,-RY)),B=((-RX,-RY),(RX,-RY))).items():
        o=mesh([(*a,0),(*b,0),(*b,RZ),(*a,RZ)],[(0,1,2,3)],wall); o.name='WALL_'+n
    c=mesh([(-RX,-RY,RZ),(RX,-RY,RZ),(RX,RY,RZ),(-RX,RY,RZ)],[(0,1,2,3)],mat('ceil','#e9e4d8',.9)); c.name='CEIL'
    def P():
        for x0,y0,sx,sy in((0,RY-.12,2*RX,.24),(0,-RY+.12,2*RX,.24),(RX-.12,0,.24,2*RY),(-RX+.12,0,.24,2*RY)): box((sx,sy,1.5),wh,(x0,y0,.75),bevel=0)
        # window on top wall
        for x in(-41,-34,-27): box((.6,.7,16),wh,(x,RY-.35,14),bevel=0)
        for z in(6,14,22): box((14.6,.7,.6),wh,(-34,RY-.35,z),bevel=0)
        box((16.4,2.2,.5),wh,(-34,RY-1.1,5.6),bevel=.08)
        cu=mat('curt','#a8432f',.95)
        for s in(-1,1):
            v=[];n=40
            for i in range(n+1):
                t=i/n; x=-34+s*(7.4+4.6*t); y=RY-1.1-.45*math.sin(t*34)
                v+=[(x,y,.3),(x,y,24)]
            mesh(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],cu)
        cyl(.18,26,mat('brass','#c79a3f',.3,.8),(-34,RY-1.1,24.1),'x',n=12)
        # sofa
        sf=mat('sofa','#2f5d73',.9,bump=(20,.3,.03),var=.10); sx,sy=-3,30.5
        box((24,10,2.2),sf,(sx,sy,2.3),bevel=.4,seg=3); box((24,3,7.4),sf,(sx,sy+3.7,5.2),(-.08,0,0),bevel=.8,seg=4)
        for s in(-1,1): box((2.8,10.6,5.2),sf,(sx+s*11.4,sy-.2,3.7),bevel=.9,seg=4)
        for i in(-1,0,1): box((6.5,7.6,1.7),sf,(sx+i*6.6,sy-1.4,4.1),bevel=.55,seg=4); box((6.4,2.2,5),sf,(sx+i*6.6,sy+1.9,7.0),(-.22,0,0),bevel=.8,seg=4)
        for x,c_,r in((-11.4,'#d9a227',.3),(4.6,'#c4502f',-.25),(2.2,'#efe4cc',.1)): box((4.2,1.5,4.0),mat('pil'+c_,c_,.95,bump=(30,.3,.03)),(x,sy-1.2,6.8),(-.35,r,r),bevel=.7,seg=4)
        for x in(-13.5,7.5):
            for y in(26.4,34.6): cyl(.35,1.3,mat('ben','#3b2616',.5),(x,y,.65),n=12)
        # coffee table
        x,y,w,d=L['table'][:4]; tw=wood('tbl','#7a4a28','#b67c46',.45,.4)
        box((w,d,.55),tw,(x,y,5.0),bevel=.14)
        for a in(-1,1):
            for b in(-1,1): box((.9,.9,4.8),tw,(x+a*(w/2-.6),y+b*(d/2-.5),2.4),bevel=.08,taper=1)
            box((w-1.4,.35,.8),tw,(x,y+a*(d/2-.5),4.4),bevel=0)
        book((-3.4,14.2,5.28),(3.2,4.4,.5),'#2f6b4f',(0,0,.4)); book((-3.3,14.3,5.78),(2.9,3.9,.4),'#d9a227',(0,0,.1))
        lathe([(0,0),(.75,0),(.8,.1),(.8,1.4),(.72,1.4),(.7,.2),(0,.2)],mat('mug','#e9e2d2',.3),24,loc=(4.6,14.6,5.28))
        # rug
        rx,ry,hx,hy,rh=L['rug']
        for k,(q,c_) in enumerate(((0,'#7d2222'),(1.0,'#d9b777'),(1.5,'#8e2828'),(3.4,'#d9b777'),(3.75,'#22384a'))): box((2*(hx-q),2*(hy-q*.72),rh if k==0 else .02),mat('rug'+str(k),c_,1,bump=(12,.7,.05),var=.18),(rx,ry,rh/2 if k==0 else rh+.004*k),bevel=0)
        for i in range(13): box((1.5,1.5,.02),mat('rug1'),(rx-12+i*2,ry,rh+.02),(0,0,pi/4),bevel=0)
        # fireplace
        br=[mat('br%d'%i,c,.9,bump=(8,.4,.04),var=.2) for i,c in enumerate(('#8c4632','#9d553c','#7a3a2a','#a9644a'))]; r=random.Random(1); mo=mat('mortar','#b7aa98',.95)
        box((3.4,13,13.2),mo,(-50.4,6,6.6),bevel=0)
        for k in range(12):
            z=.55+k*1.1
            for i in range(7):
                yy=6-6.5+(i+.5)*1.86+(.93 if k%2 else 0)
                if yy>12.4: continue
                if abs(yy-6)<3.5 and z<6.6: continue
                box((.4,1.72,.96),r.choice(br),(-48.6,yy,z),bevel=.05,seg=1)
        for s in(-1,1): 
            for k in range(12):
                for i in range(2): box((1.6,.3,.96),r.choice(br),(-51+i*1.7,6+s*6.55,.55+k*1.1),bevel=.05,seg=1)
        box((.6,6.6,6.2),mat('sod','#0d0a09',1),(-48.55,6,3.1),bevel=0)
        box((5,14.6,.9),wood('kamin','#5a3a20','#8a5c34',.5,.5),(-49.6,6,13.6),bevel=.12); box((4.6,9,.5),mat('sten','#5c5a58',.7,bump=(5,.4,.05)),(-49.2,6,.25),bevel=.08)
        for i,(yy,zz) in enumerate(((4.7,.9),(6.2,.9),(7.4,.9),(5.4,1.8),(6.9,1.8))): cyl(.45,3.8,mat('log','#5b3a22',.9,bump=(6,.6,.1)),(-47.7,yy,zz),'y' if 0 else 'x',n=10,rot=(0,0,.15*(i-2)))
        # stockings + mantel things
        for i,c_ in enumerate(('#c4161c','#1c5c3a','#c4161c')):
            yy=2.6+i*3.4; box((.5,1.5,2.9),mat('str'+c_,c_,.95),(-46.95,yy,11.5),bevel=.3,seg=2); box((.6,1.7,.8),mat('strh','#f4efe4',.95),(-46.95,yy,12.9),bevel=.2,seg=2); box((.5,2.2,1.2),mat('str'+c_),(-46.95,yy+.45,10.0),bevel=.4,seg=2)
        for yy in(1.4,3,9.4,10.8): cyl(.3,1.5+yy%1,mat('lys','#f3ead6',.6),(-49,yy,14.9),n=12)
        # bookcase right wall
        wd=wood('reol','#e8dfcf','#f5eee0',.5,.5); x,y=50.2,-13
        for q in(-10,0,10): box((3.6,.4,17),wd,(x,y+q,8.5),bevel=0)
        for z in(.3,4.4,8.5,12.6,16.8): box((3.6,20.4,.4),wd,(x,y,z),bevel=0)
        box((.2,20,17),wd,(51.8,y,8.5),bevel=0); r=random.Random(4); pal=['#1f4e79','#b5341f','#d9a227','#2f6b4f','#5b2a6e','#c9643b','#2a7f86','#e4dccb','#30343c']
        for z in(.5,4.6,8.7,12.8):
            for s in(-1,1):
                q=y+(0.4 if s>0 else -9.7); e=q+9.2
                while q<e-1:
                    t=r.uniform(.4,.95); h=r.uniform(2.3,3.5)
                    if r.random()<.09: q+=1.6; continue
                    c_=r.choice(pal); box((2.4,t-.04,h),mat('bk'+c_,c_,.7),(50.0,q+t/2,z+h/2),bevel=0); q+=t
        # tv bench
        tb=wood('tvb','#6b4527','#9a693d',.5,.45); box((22,3.2,3.6),tb,(3,-36.3,2.4),bevel=.12); [box((6.6,.1,2.8),tb,(3+i*7.2,-34.66,2.4),bevel=.05) for i in(-1,0,1)]; [cyl(.18,.3,mat('brass'),(3+i*7.2,-34.5,2.4),'y',n=10) for i in(-1,0,1)]
        box((15,.6,8.4),mat('tv','#0b0c10',.25),(3,-36.6,9.0),bevel=.1); box((5,1.6,.3),mat('tv'),(3,-36.4,4.4),bevel=0)
        # pictures
        for (px,py,pz,w,h,c1,c2) in ((18,RY-.25,15,9,7,'#d8c9a5','#c4502f'),(28,RY-.25,15.6,5,6.4,'#cfd9d4','#2f5d73')):
            box((w,.3,h),mat('ramme','#2b1d12',.5),(px,py,pz),bevel=0); box((w-.8,.34,h-.8),mat('pic'+c1,c1,.8),(px,py-.02,pz),bevel=0); cyl(h*.22,.38,mat('pic'+c2,c2,.8),(px,py-.03,pz+.3),'y',n=32); box((w-.8,.38,h*.22),mat('pk'+c2,c2,.9),(px,py-.03,pz-h*.27),bevel=0)
        # lamp
        cyl(1.3,.3,mat('brass'),(-21,31.5,.15),n=32); cyl(.14,15,mat('brass'),(-21,31.5,7.5),n=10)
        # gifts
        for g in L['gifts']: gift((g[0],g[1],0),g[2:5],g[5],g[6],g[7])
        # books
        for b in L['books']: book((b[0],b[1],0),(b[2],b[3],b[4]),b[5],(0,0,b[6]))
        # ramps
        pl=wood('ply','#b98a50','#dcb67c',.8,.55); R=L['ramps']; a=math.atan2(1.9,6.5); h1=1.9
        for i in range(3): book((-5.1,-6.05,i*.6),(4.2-.1*i,5.9-.15*i,.6),['#1f4e79','#b5341f','#2f6b4f'][i],(0,0,.02*(i-1)))
        for r_ in(R[0],R[2]):
            ln=r_['x1']-r_['x0']; hh=r_['h1']; mesh([(r_['x0'],r_['y']-r_['w']/2,0),(r_['x1'],r_['y']-r_['w']/2,0),(r_['x1'],r_['y']-r_['w']/2,hh),(r_['x0'],r_['y']+r_['w']/2,0),(r_['x1'],r_['y']+r_['w']/2,0),(r_['x1'],r_['y']+r_['w']/2,hh)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],pl,sm=False)
            an=math.atan2(hh,ln); rm=mat('chev','#e8261c',.5)
            for k in range(3 if ln>5 else 2):
                q=(k+.7)/(3.3 if ln>5 else 2.4); 
                for s in(-1,1): box((1.5,.32,.02),rm,(r_['x0']+ln*q,r_['y']+s*.5,hh*q+.012),(0,-an,-s*.75),bevel=0)
        for (x,y,h) in L['pencils']:
            c_=['#f2b01e','#2f7be0','#35a853'][int(x)%3]; cyl(.24,2*h-1,mat('pen'+c_,c_,.4),(x,y-.2,.24),'y',n=6,b=.001); lathe([(.24,0),(.04,.8),(0,.8)],mat('spids','#e6c48c',.7),6,'y',loc=(x,y-.2+h-.5,.24)); cyl(.24,.5,mat('visk','#e58a8a',.8),(x,y-.2-h+.3,.24),'y',n=12)
        # gate
        gx,gy=L['gate']
        for s in(-1,1): 
            for k in range(6): box((.8,.8,.95),mat('gb%d'%(k%2),('#c4161c','#f4efe4')[k%2],.5),(gx,gy+s*4.6,.48+k*.95),bevel=.06,seg=1)
        box((.5,10.4,1.6),mat('gb1'),(gx,gy,6.4),bevel=0)
        for i in range(16):
            for k in range(2):
                if (i+k)%2: box((.54,.62,.62),mat('sort','#14151a',.6),(gx,gy-4.8+i*.64,6.1+k*.62),bevel=0)
    grab(P)
def floorw(nt,N,K,b):
    lp=N('ShaderNodeLightPath'); m=N('ShaderNodeMix'); m.data_type='RGBA'; m.inputs[6].default_value=(.23,.11,.045,1); m.inputs[7].default_value=(.8,.8,.8,1); K(lp.outputs['Is Camera Ray'],m.inputs[0]); K(m.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
def lights(tr=True):
    world('#2a3550',.12)
    if tr: tree((39.5,26,0),21,8)
    warm='#ffcf9a'
    area((-14,-14,24),(-14,-14,0),11,9500,'#ffe0b8',sy=11); area((19,-14,24),(19,-14,0),11,9500,'#ffe0b8',sy=11); area((0,17,25),(0,17,0),16,6500,'#ffe0b8',sy=8)
    area((-34,37,14),(-20,0,2),13,5200,'#7fa6ff',sy=15); point((-46.5,6,2.6),5200,'#ff7a28',.9); point((-21,31.5,14.5),5200,'#ffc27a',1.5); point((33,18,8),3200,'#ffb35a',2.5); point((44,18,5),1200,'#ffb35a',2); point((39,18,14),1500,'#ffb35a',2)
