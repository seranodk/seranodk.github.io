import numpy as np, json, base64, io, sys
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
SS=3
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
class M:
    def __init__(s,x0,x1,y0,y1,ppu):
        s.box=(x0,x1,y0,y1);s.ppu=ppu;k=ppu*SS;s.k=k
        s.w=round((x1-x0)*k);s.h=round((y1-y0)*k)
        s.X,s.Y=np.meshgrid((np.arange(s.w)+.5)/k+x0,(np.arange(s.h)+.5)/k+y0)
        z=np.zeros((s.h,s.w));s.H=z.copy();s.P=z.copy();s.G=z.copy();s.C=z.copy();s.A=np.zeros((s.h,s.w,3))
        r=np.random.RandomState(5);s.r=r
        s.n1=nd.gaussian_filter(r.rand(s.h,s.w),k*.12);s.n1=(s.n1-s.n1.mean())/s.n1.std()
        s.n2=nd.zoom(nd.gaussian_filter(r.rand(s.h//8+2,s.w//8+2),k*.12),8,order=1)[:s.h,:s.w];s.n2=(s.n2-s.n2.mean())/s.n2.std()
    # afstandsfelter: positiv indeni
    def rr(s,cx,cy,w,h,r=0,a=0):
        x,y=s.X-cx,s.Y-cy
        if a: c,q=np.cos(a),np.sin(a);x,y=x*c+y*q,-x*q+y*c
        qx=np.abs(x)-w/2+r;qy=np.abs(y)-h/2+r
        return r-np.hypot(np.maximum(qx,0),np.maximum(qy,0))-np.minimum(np.maximum(qx,qy),0)
    def ell(s,cx,cy,rx,ry): 
        return (1-np.hypot((s.X-cx)/rx,(s.Y-cy)/ry))*min(rx,ry)
    def seg(s,x1,y1,x2,y2,r):
        dx,dy=x2-x1,y2-y1;t=np.clip(((s.X-x1)*dx+(s.Y-y1)*dy)/(dx*dx+dy*dy+1e-9),0,1)
        return r-np.hypot(s.X-x1-t*dx,s.Y-y1-t*dy)
    def dist(s,m): return nd.distance_transform_edt(m)/s.k-.5/s.k
    def poly(s,pts):
        im=Image.new('L',(s.w,s.h));x0,_,y0,_=s.box
        ImageDraw.Draw(im).polygon([((x-x0)*s.k,(y-y0)*s.k) for x,y in pts],fill=1);return s.dist(np.array(im)>0)
    def wid(s,f): # skrog ud fra halvbredde f(y)
        return s.dist(np.abs(s.X)<f(s.Y))
    def text(s,t,cx,cy,size,a=0):
        im=Image.new('L',(s.w,s.h));x0,_,y0,_=s.box
        try:f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(size*s.k))
        except Exception:f=ImageFont.load_default()
        t2=Image.new('L',(int(size*s.k*len(t)),int(size*s.k*1.4)));ImageDraw.Draw(t2).text((t2.width/2,t2.height/2),t,font=f,fill=1,anchor='mm')
        if a:t2=t2.rotate(a,expand=True)
        im.paste(t2,(int((cx-x0)*s.k-t2.width/2),int((cy-y0)*s.k-t2.height/2)));return np.where(np.array(im)>0,1.,-1.)
    # læg en form: højde z med kant af bredde bev og højde dz
    def put(s,d,z=None,dz=0,bev=1,col=None,paint=0,gloss=.35,mode='set',flat=False,ns=.0,cov=True):
        m=d>0
        if not cov: m&=s.C>0
        t=np.clip(d/bev,0,1);p=t if flat else np.sqrt(np.clip(1-(1-t)**2,0,1))
        if z is not None:
            zz=(z if not np.isscalar(z) else np.full_like(s.H,z))+dz*p
            if mode=='max': m=m&(zz>s.H)
            elif mode=='add': zz=s.H+dz*p
            s.H=np.where(m,zz,s.H)
        if col is not None:
            c=hexc(col) if isinstance(col,str) else col
            c=c*(1+ns*s.n1[...,None]*.5+ns*s.n2[...,None]*.5)
            s.A=np.where(m[...,None],c,s.A);s.P=np.where(m,paint,s.P)
        if gloss is not None: s.G=np.where(m,gloss,s.G)
        if cov: s.C=np.where(m,1,s.C)
    def groove(s,d,depth=.12): s.H=np.where((d>0)&(s.C>0),s.H-depth,s.H)
    def tint(s,m,k): s.A=np.where(m[...,None],s.A*k,s.A)
    def chrome(s,d,z,r,col='#dfe5ea'): s.put(d,z,r,r,col,gloss=.95,mode='max')
    def person(s,x,y,z,vest='#e8501c',vp=0,head='cap',hc='#f4f4f1',hp=0,wheel=None,shirt='#26303c',skin='#d9a27c'):
        s.put(s.ell(x,y+3.0,1.5,2.6),z-.6,.9,1.2,'#2c3a4e',gloss=.12,mode='max',ns=.05)
        for sd in(-1,1):
            if wheel: hx,hy=wheel[0]+sd*1.0,wheel[1]
            else: hx,hy=x+sd*1.5,y-2.4
            ex,ey=x+sd*2.9,y-.6
            s.put(s.seg(x+sd*2.0,y+.7,ex,ey,.72),z+.7,.7,.72,shirt,gloss=.1,mode='max',ns=.06)
            s.put(s.seg(ex,ey,hx,hy,.52),z+.6,.5,.52,skin,gloss=.2,mode='max')
        s.put(s.rr(x,y+.9,5.2,2.9,1.35),z+.6,1.2,1.3,vest,vp,.18,mode='max',ns=.06)
        s.put(s.rr(x,y+.9,.35,2.9,.1),None,col='#1c1f24',gloss=.2)
        for sd in(-1,1): s.put(s.rr(x+sd*1.5,y+.9,.4,2.9,.1),None,col='#d9dde0',gloss=.4)
        if head=='helmet':
            s.put(s.ell(x,y,1.62,1.8),z+2.0,1.6,1.6,hc,hp,.85,mode='max')
            s.put(np.minimum(s.ell(x,y-.35,1.5,1.55),-(s.Y-(y-.62))),None,col='#0b1016',gloss=1)
            s.put(np.minimum(s.ell(x,y,1.5,1.7),.22-np.abs(s.X-x)),None,col='#ffffff',gloss=.8)
        elif head=='cap':
            s.put(s.ell(x,y+.15,1.32,1.45),z+1.8,1.3,1.3,skin,gloss=.2,mode='max')
            s.put(s.rr(x,y-1.35,2.1,1.5,.7),z+2.55,.25,.5,hc,hp,.15,mode='max',ns=.03)
            s.put(s.ell(x,y,1.4,1.4),z+2.1,1.4,1.35,hc,hp,.15,mode='max',ns=.03)
            s.put(s.ell(x,y,.2,.2),z+3.5,.1,.2,hc,hp,.15,mode='max')
        else:
            s.put(s.ell(x,y,1.4,1.55),z+1.9,1.4,1.3,hc,gloss=.35,mode='max',ns=.22)
    def outboard(s,x,y,z,w=5.2,l=6.6,col='#1b1e22',paint=0):
        s.put(s.rr(x,y-.6,w*.55,2.4,.3),z-1.2,.8,.4,'#3a3f45',gloss=.4,mode='max')
        s.put(s.rr(x,y+l*.55,w*.3,l*.7,.4),z-1.8,.8,.5,'#15171a',gloss=.4,mode='max')
        s.put(s.rr(x,y+l/2,w,l,w*.42),z,2.3,w*.42,col,paint,.85,mode='max')
        d=s.rr(x,y+l/2,w,l,w*.42);s.groove((.12-np.abs(d-.75)),.12)
        s.put(np.minimum(d-.95,.42-np.abs(s.Y-(y+l*.5))),None,col='#e9edf0',gloss=.8)
        s.put(np.minimum(d-.95,.2-np.abs(s.Y-(y+l*.5+.95))),None,col='#ffffff',paint=1,gloss=.8)
        for i in range(3): s.groove(s.rr(x,y+1.1+i*.42,w*.42,.16,.05),.25)
    def seat(s,x,y,w,h,z,col,paint=0,back=1,n=4):
        s.put(s.rr(x,y,w,h,.8),z,.8,.9,col,paint,.3,mode='set',ns=.02)
        for i in range(1,n): s.groove(np.minimum(s.rr(x,y,w-.5,h-.5,.5),.07-np.abs(s.X-(x-w/2+w*i/n))),.16)
        if back: s.put(s.rr(x,y+h/2-.1,w+.3,1.3,.6),z+.6,1.3,.65,col,paint,.3,mode='max',ns=.02)
    def cleat(s,x,y,z,a=0):
        dx,dy=np.sin(a)*.65,np.cos(a)*.65
        s.put(s.seg(x-dx,y-dy,x+dx,y+dy,.17),z,.4,.17,'#e3e8ec',gloss=.95,mode='max')
    def lights(s,x,y,z):
        s.put(s.ell(-x,y,.42,.6),z,.4,.4,'#e01d1d',gloss=.9,mode='max');s.put(s.ell(x,y,.42,.6),z,.4,.4,'#12b34a',gloss=.9,mode='max')
    def finish(s,name,meta):
        inside=s.C>.5
        idx=nd.distance_transform_edt(~inside,return_distances=False,return_indices=True)
        H=s.H;He=H[idx[0],idx[1]]
        Hs=nd.gaussian_filter(He,s.k*.045)
        gy,gx=np.gradient(Hs,1/s.k)
        q=1.25;n=np.dstack([-gx*q,-gy*q,np.ones_like(gx)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
        Hw=np.where(inside,H,0);ao=np.ones_like(H)
        for r,kk in((.45,.40),(1.3,.26),(3.2,.12)):
            ao*=np.clip(1-kk*np.maximum(0,nd.gaussian_filter(Hw,s.k*r)-Hw),.25,1)
        A=np.clip(s.A[idx[0],idx[1]],0,1);P=s.P[idx[0],idx[1]];G=s.G[idx[0],idx[1]];ao=ao[idx[0],idx[1]];n=n
        dn=lambda a:np.array(Image.fromarray(a.astype('float32')).resize((s.w//SS,s.h//SS),Image.BOX))
        hm=meta['hm'];tw,th=s.w//SS,s.h//SS
        g8=lambda a:np.clip(np.round(dn(a)*255),0,255).astype('uint8')
        T=[np.dstack([g8(A[...,i]) for i in range(3)])]+[np.dstack([g8(a)]*3) for a in(n[...,0]*.5+.5,n[...,1]*.5+.5,np.clip(Hw/hm,0,1),s.C,ao)]
        # maling/glans som ekstra fliser
        T+=[np.dstack([g8(a)]*3) for a in(P,G)]
        at=np.vstack([np.hstack(T[:4]),np.hstack(T[4:])])
        b=io.BytesIO();Image.fromarray(at).save(b,'WEBP',quality=meta.pop('q',88),method=6)
        meta.update(x0=s.box[0],x1=s.box[1],y0=s.box[2],y1=s.box[3],src='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
        print(name,at.shape,len(b.getvalue())//1024,'KB');return meta
def hw(B,bow,L,full=.55,p=2.1,e=.72,tail=.9):
    def f(y):
        t=np.clip((y-bow)/L,0,1.0);a=np.clip(t/full,0,1);w=B*np.clip(1-(1-a)**p,0,1)**e
        return np.where((y<bow)|(y>bow+L),0,w*(1-(1-tail)*np.clip((t-full)/(1-full),0,1)**1.5))
    return f
PL=(-16,16,-30,34,12)
def teak(m,d,z=None,base='#b98a55',gap=.95,dark='#3b2a1c'):
    c=hexc(base)*(1+.10*nd.gaussian_filter1d(m.r.randn(m.h,m.w),m.k*1.2,axis=0)[...,None]*m.k**.5*1.2)
    m.put(d,z,0,1,c,gloss=.22)
    m.put(np.minimum(d,.075-np.abs((m.X+gap/2)%gap-gap/2)),None,col=dark,gloss=.2)
def screen(m,ytop,ybot,wt,wb,z,h,glass='#50687a',frame='#e6ebef',curve=1.6):
    # buet vindspejl set ovenfra: læner bagud, glas i sølvramme
    ys=lambda x,w:(1-(x/w)**2)*curve
    P=[(x,ytop-ys(x,wt)) for x in np.linspace(-wt,wt,24)]+[(x,ybot-ys(x,wb)) for x in np.linspace(wb,-wb,24)]
    d=m.poly(P);t=np.clip((m.Y+ (1-np.clip(m.X/wb,-1,1)**2)*curve-ytop)/(ybot-ytop),0,1)
    m.put(d,z+h*t,0,1,glass,gloss=1,mode='set')
    for i in(-1,1): m.put(np.minimum(d,.16-np.abs(m.X-i*wt*.36)),z+h*t+.12,0,1,frame,gloss=.9)
    m.put(np.minimum(d,.30-d),z+h*t,.25,.15,frame,gloss=.95)
def wheel(m,x,y,z,r=1.35):
    d=np.hypot(m.X-x,(m.Y-y)*1.5)
    m.put(.24-np.abs(d-r),z,.3,.24,'#15171a',gloss=.5,mode='max')
    for a in(0,2.1,4.2): m.put(m.seg(x,y,x+np.cos(a)*r,y+np.sin(a)*r/1.5,.13),z-.1,.15,.13,'#cfd5da',gloss=.9,mode='max')

def racer():
    m=M(*PL);f=hw(9.3,-26,48);d=m.wid(f)
    m.put(d,0,3.6,1.5,'#f3f3f0',0,.75)                       # skrogside
    m.put(np.minimum(d,.42-np.abs(d-.55)),None,col='#23262b',gloss=.35)   # fenderliste
    y=m.Y;crown=3.6+.9*(1-np.clip(m.X/9,-1,1)**2)+.5*np.clip((-y-4)/20,0,1)
    m.put(d-1.05,crown,.35,.5,'#f0f0f0',1,.95)               # farvet dæk
    s1=np.minimum(d-1.05,2.7*np.clip((y+27)/20,0,1)-np.abs(m.X));m.put(np.minimum(s1,-(y+3)),None,col='#f7f7f5',gloss=.95)
    s2=np.minimum(s1,-(y+3));m.put(np.minimum(s2,.22-np.abs(s2-.55)),None,col='#1d2126',gloss=.9)
    m.put(m.rr(0,-15.6,3.6,4.4,.9),crown+.1,.3,.35,'#eceeef',0,.6);m.groove(.1-np.abs(m.rr(0,-15.6,3.9,4.7,1)),.2)
    m.put(m.seg(-.5,-13.9,.5,-13.9,.16),crown+.35,.25,.16,'#e3e8ec',gloss=.95)
    # cockpit
    ck=np.minimum(m.rr(0,5.2,13.0,20.6,3.4),d-1.7)
    m.put(ck,4.6,.35,.35,'#ece8de',0,.4);m.put(ck-.55,1.2,0,1,'#77736b',0,.08,ns=.16)
    dash=np.minimum(ck-.5,m.rr(0,-3.4,12,3.2,.6));m.put(dash,3.6,.4,.5,'#24272c',0,.25,ns=.06)
    for x in(2.4,3.6,4.8): m.put(m.ell(x-6,-3.2,.48,.42),4.05,.1,.1,'#dfe5ea',gloss=.95);m.put(m.ell(x-6,-3.2,.34,.3),None,col='#0d1013',gloss=1)
    m.put(m.rr(3.2,-3.2,2.6,1.3,.2),4.1,.05,.1,'#0f2a38',gloss=1)
    m.seat(-3.1,4.1,4.4,4.4,2.4,'#efe9dc',n=4);m.seat(3.1,4.1,4.4,4.4,2.4,'#efe9dc',n=4)
    for x in(-3.1,3.1): m.put(np.minimum(m.rr(x,6.25,4.6,1.2,.55),.28-np.abs(m.Y-6.3)),None,col='#f0f0f0',paint=1,gloss=.4)
    m.seat(0,12.0,10.2,3.8,2.2,'#efe9dc',n=6)
    wheel(m,-3.1,-.6,3.4);m.person(-3.1,2.9,2.9,'#ffffff',1,'cap','#f4f4f1',0,(-3.1,-.6))
    screen(m,-7.4,-3.6,4.9,6.1,4.6,2.3)
    # solmadras og badeplatform
    sp=np.minimum(m.rr(0,17.0,11.6,4.6,1.1),d-1.4);m.put(sp,4.4,.8,.9,'#efe9dc',0,.3,ns=.02)
    for i in(-3.9,-1.3,1.3,3.9): m.groove(np.minimum(sp-.2,.08-np.abs(m.X-i)),.2)
    pf=np.minimum(m.rr(0,20.7,14.2,2.3,.4),d-.6);teak(m,pf,3.2)
    m.outboard(0,21.4,3.3)
    for sx in(-1,1):
        m.chrome(m.seg(sx*4.2,-18,sx*7.0,-8.5,.17),5.7,.3)
        for yy in(-18,-13,-8.6): m.chrome(m.ell(sx*(4.2+(yy+18)*.295),yy,.28,.28),5.2,.4)
        m.cleat(sx*7.6,0,4.4);m.cleat(sx*7.2,18.5,4.2)
    m.cleat(0,-22.6,5);m.lights(1.6,-22.4,4.6)
    m.put(m.ell(4.9,9.2,.9,.9),2.5,.5,.6,'#d7e5ee',gloss=.6,mode='max')
    return m.finish('racer',dict(hm=12))
def offshore():
    m=M(*PL);f=hw(10.3,-28,51,.62,1.9,.80,.93);d=m.wid(f)
    m.put(d,0,3.2,1.8,'#f0f0f0',1,.95);m.put(np.minimum(d,.3-np.abs(d-.5)),None,col='#f5f6f7',gloss=.9)
    X=np.abs(m.X);y=m.Y
    crown=3.2+1.7*np.clip(1-(X/8.6)**2,0,1)+.3*np.clip(-y/20,0,1)
    m.put(d-1.1,crown,.25,.4,'#f0f0f0',1,.97)
    # grafik: hvidt kile-dekor, sort midte
    w=np.minimum(d-1.1,np.minimum(X-(1.5+.17*(y+28)),(1.5+.17*(y+28))+2.6-X));m.put(np.minimum(w,-(y-8)),None,col='#f7f8f8',gloss=.97)
    w=np.minimum(d-1.1,np.minimum(X-(4.4+.17*(y+28)),(4.4+.17*(y+28))+.6-X));m.put(np.minimum(w,-(y-2)),None,col='#14171b',gloss=.97)
    m.put(np.minimum(d-1.1,np.minimum(.9*np.clip((y+27)/16,0,1)-X,-(y+8))),None,col='#14171b',gloss=.97)
    m.put(np.minimum(m.ell(0,-15.8,2.6,2.6),1),None,col='#f7f8f8',gloss=.95);m.put(m.text('7',0,-15.9,3.6),None,col='#14171b',gloss=.95)
    for sx in(-1,1): m.groove(np.minimum(d-1.6,.09-np.abs(X-6.6-.05*y)),.2)
    # kabine med to kalecher
    cab=m.poly([(-3.2,-8.5),(0,-11.5),(3.2,-8.5),(5.7,-1),(5.9,9),(4.6,13.4),(-4.6,13.4),(-5.9,9),(-5.7,-1)])
    m.put(cab,4.7,2.3,3.2,'#f0f0f0',1,.97)
    for sx in(-1,1):
        c=m.ell(sx*2.55,.2,2.15,6.3);m.put(c,6.3,1.9,2.0,'#0e151d',0,1)
        m.put(np.minimum(c+.28,.28-c),6.5,.2,.2,'#2c3238',gloss=.6)
        m.put(np.minimum(c,.13-np.abs(m.Y-1.6)),None,col='#3a424a',gloss=.6)
        # hjelme anes gennem glasset
        h=m.ell(sx*2.55,1.0-1.0,1.05,1.15);m.put(np.minimum(h,1),None,col='#5a636c',gloss=1)
    m.put(m.rr(0,9.4,2.6,3.4,.6),7,.7,.6,'#1a1d21',0,.5,mode='max')
    for i in range(4): m.groove(m.rr(0,8.4+i*.65,2.0,.25,.1),.3)
    # motorluge m. riller
    hb=m.rr(0,17.0,11.4,5.6,.9);m.put(hb,crown+.2,.5,.6,'#23272c',0,.35,ns=.05)
    for i in range(9): m.groove(m.rr(-4.4+i*1.1,17.0,.42,3.9,.2),.35)
    m.put(np.minimum(m.rr(0,20.9,16,1.6,.3),d-.5),3.6,.15,.3,'#2d3136',0,.2,ns=.15)
    m.outboard(-3.6,21.6,3.4,4.7,6.9,'#f0f0f0',1);m.outboard(3.6,21.6,3.4,4.7,6.9,'#f0f0f0',1)
    # spoiler
    for sx in(-1,1): m.put(m.rr(sx*6.9,13.8,.5,4.0,.2),5,2.6,.3,'#e9edf0',gloss=.7,mode='max')
    m.put(m.rr(0,14.2,15.4,2.3,.5),8.6,.35,.7,'#15181c',0,.7);m.put(np.minimum(m.rr(0,14.2,15.4,2.3,.5),.3-np.abs(m.Y-14.9)),None,col='#f0f0f0',paint=1,gloss=.8)
    m.chrome(m.ell(0,-24.3,.5,.7),4.6,.5)
    m.lights(3.6,-20.6,4.4)
    return m.finish('offshore',dict(hm=14))
def rib():
    m=M(*PL);f=hw(10.4,-24.5,46.5,.5,2.3,.62,.97);d=m.wid(f);y=m.Y
    m.put(d-2,1.6,0,1,'#8b9196',0,.18,ns=.10)                # gulv
    # skridsikkert mønster
    m.tint((np.sin(m.X*9)*np.sin(y*9)>.55)&(d>4.6),.86)
    # pontoner: rund profil
    R=2.35;open_=y<20.6;t=np.abs(d-R)
    tube=np.where(open_,R-t,-1);m.put(tube,1.9,3.3,R,'#f0f0f0',1,.38,ns=.02)
    m.put(np.minimum(tube,.5-np.abs(d-.55)),2.2,1.7,.5,'#1b1d20',0,.25)   # slidliste
    ang=np.arange(0,1,.001)
    # samlinger på tværs + grå slidpuder
    for yy in(-15,-6.5,2,10.5,17.5):
        b=np.minimum(tube,.24-np.abs(y-yy));m.put(b,None,col='#d8d8d8',paint=1,gloss=.3);m.groove(np.minimum(tube,.07-np.abs(y-yy)),.18)
    for yy in(-2.2,14):
        b=np.minimum(tube-.35,1.7-np.abs(y-yy));m.put(b,None,col='#33373b',gloss=.12,ns=.08)
    m.put(np.minimum(tube-.3,-(y+20)),None,col='#33373b',gloss=.14,ns=.08)
    for sx in(-1,1):
        m.put(m.ell(sx*9.1,20.6,1.9,1.5),2.2,2.4,1.5,'#33373b',0,.2)
        # greb og reb
        pts=[(sx*(f(np.array(v))-1.15),v) for v in np.linspace(-14,12,14)]
        for i in range(13):
            a,b2=pts[i],pts[i+1];mid=((a[0]+b2[0])/2+sx*.45,(a[1]+b2[1])/2)
            m.put(m.seg(a[0],a[1],mid[0],mid[1],.13),5.0,.25,.13,'#f2f2ee',gloss=.2,mode='max');m.put(m.seg(mid[0],mid[1],b2[0],b2[1],.13),5.0,.25,.13,'#f2f2ee',gloss=.2,mode='max')
            m.put(m.ell(a[0],a[1],.3,.3),5.0,.35,.25,'#1b1d20',gloss=.2,mode='max')
    # stævnluge med ankerreb
    m.put(np.minimum(d-4.9,-(y+12.5)),3.2,.4,.5,'#dfe2e4',0,.45);m.put(m.ell(0,-15.4,1.6,1.6),None,col='#cdb98f',gloss=.1,ns=.2)
    for r in(.5,.95,1.4): m.put(.12-np.abs(np.hypot(m.X,y+15.4)-r),3.6,.2,.12,'#a08a5e',gloss=.1)
    # konsol
    m.put(m.rr(0,-3.4,6.4,5.4,1.2),2,3.4,1.0,'#eef0f1',0,.7)
    m.put(m.rr(0,-2.2,5.2,2.2,.4),5.4,.3,.3,'#1c1f23',0,.3);m.put(m.rr(1.2,-2.3,2.0,1.3,.15),5.7,.05,.1,'#103244',gloss=1)
    m.put(m.ell(-1.2,-2.3,.45,.45),5.7,.1,.2,'#dfe5ea',gloss=.95)
    screen(m,-6.4,-4.2,2.6,3.3,5.6,2.0,curve=1.0)
    wheel(m,0,-.2,5.0,1.4)
    # jockey-sæder
    m.put(m.rr(0,4.0,3.6,5.6,1.2),2.4,1.7,1,'#1f2328',0,.3,ns=.03);m.put(m.rr(0,10.8,3.6,5.6,1.2),2.4,1.7,1,'#1f2328',0,.3,ns=.03)
    for yy in(6.8,13.6): m.chrome(m.seg(-1.7,yy,1.7,yy,.25),5,.5)
    m.person(0,2.6,3.6,'#ef5a16',0,'helmet','#f0f0f0',1,(0,-.2),'#20262e');m.person(0,9.6,3.6,'#ef5a16',0,'hair','#4a2f1c',0,None,'#5d7fa3')
    # targabøjle
    for sx in(-1,1): m.chrome(m.seg(sx*6.7,15.6,sx*5.2,17.4,.38),5,1.6)
    m.chrome(m.seg(-5.3,17.5,5.3,17.5,.42),9,.6);m.put(m.ell(0,17.5,1.5,1.0),9.5,.8,.9,'#f4f5f6',gloss=.7,mode='max')
    m.put(m.ell(3.6,17.5,.5,.5),9.6,.5,.4,'#ff9d1c',gloss=.9,mode='max')
    m.put(m.rr(0,20.2,12.2,1.5,.3),2.4,1.4,.5,'#dfe2e4',0,.5)
    m.put(m.rr(-4.4,16.6,3,2.2,.5),2.2,1.6,.6,'#c4261d',0,.4,mode='max')
    m.outboard(0,20.8,4.2,5.8,7.4);m.lights(5.7,-4.0,4.6)
    return m.finish('rib',dict(hm=14))
def classic():
    m=M(*PL);f=hw(9.0,-26,49,.6,2.0,.78,.80);d=m.wid(f);y=m.Y
    m.put(d,0,3.2,1.2,'#f0f0f0',1,.95)
    grain=nd.gaussian_filter1d(m.r.randn(m.h,m.w),m.k*1.6,axis=0)*(m.k**.5)*1.5+m.n2*.25
    def wood(d2,z,base,gl=.92):
        m.put(d2,z,.25,.4,np.clip(hexc(base)*(1+.13*grain[...,None]),0,1),0,gl)
    crown=3.3+1.5*(1-np.clip(m.X/9,-1,1)**2)
    wood(d-.8,crown,'#7a3414')
    # dækplanker følger skroget, lyse nåd
    u=np.abs(m.X)/np.maximum(f(y),.01);fan=u*9
    m.put(np.minimum(np.minimum(d-1.9,.085-np.abs((fan+.5)%1.0-.5)*np.clip(f(y)/9,.3,1)),1),None,col='#e8d3a4',gloss=.6)
    m.put(np.minimum(d-1.9,.55-np.abs(m.X)),None,col=np.clip(hexc('#9c5524')*(1+.12*grain[...,None]),0,1),gloss=.92)
    m.put(np.minimum(d,.2-np.abs(d-.85)),crown*0+3.5,.3,.2,'#e6ebef',gloss=.95)
    m.put(np.minimum(np.minimum(d-1,.45-np.abs(m.X)),-(y+15)),crown+.15,.5,.45,'#e6ebef',gloss=.97)  # stævnbeslag
    # cockpit for og agter
    for cy,h in((3.2,14.4),):
        ck=np.minimum(m.rr(0,cy,12.6,h,2.6),d-1.7);wood(ck,5.0,'#5e2509');m.put(ck-.75,1.4,0,1,'#6e2f12',0,.4,ns=.1)
        m.put(np.minimum(ck-.5,.17-np.abs(ck-.68)),5.1,.25,.17,'#e6ebef',gloss=.95)
    m.put(np.minimum(ck-.8,m.rr(0,-2.6,12,2.6,.5)),3.9,.3,.4,np.clip(hexc('#8a4018')*(1+.12*grain[...,None]),0,1),0,.9)
    for x in(-3.9,-2.9,1.2,2.4,3.6): m.put(m.ell(x,-2.5,.46,.4),4.2,.12,.1,'#e6ebef',gloss=.95);m.put(m.ell(x,-2.5,.32,.27),None,col='#f4efe0',gloss=.9)
    m.seat(-2.75,4.3,4.8,3.6,2.4,'#f1ebdc',n=5);m.seat(2.75,4.3,4.8,3.6,2.4,'#f1ebdc',n=5)
    for x in(-2.75,2.75): m.put(np.minimum(m.rr(x,6.0,5.1,1.3,.6),.3-np.abs(m.Y-6.0)),None,col='#f0f0f0',paint=1,gloss=.35)
    m.seat(0,9.0,10.2,2.6,2.4,'#f1ebdc',back=0,n=8)
    wheel(m,-2.75,-.2,3.8);m.person(-2.75,3.0,2.9,'#f2efe6',0,'cap','#f6f5f0',0,(-2.75,-.2),'#f2efe6');m.person(2.75,3.3,2.9,'#ffffff',1,'hair','#7b4a22',0,None,'#c5402f')
    screen(m,-6.6,-3.4,4.9,5.7,5.0,2.0,glass='#6f8c98',curve=1.9)
    # solmadras m. knapper
    sp=np.minimum(m.rr(0,14.3,10.6,6.0,1.4),d-1.8);m.put(sp,4.6,.9,1.0,'#f1ebdc',0,.3,ns=.02);m.put(np.minimum(sp,.35-np.abs(sp-.75)),None,col='#f0f0f0',paint=1,gloss=.35)
    for i in range(-3,4):
        m.groove(np.minimum(sp-1.2,.07-np.abs(m.X-i*1.25)),.15)
        for j in(-1.2,0,1.2): m.put(np.minimum(m.ell(i*1.25+.6,14.3+j,.17,.17),sp-1.3),None,col='#c9bd9f',gloss=.4)
    for sx in(-1,1):
        m.cleat(sx*4.3,-15.5,4.8,.35*sx);m.cleat(sx*6.0,19,4.4);m.chrome(m.ell(sx*4.6,19.6,.8,.5),4.6,.45)
        m.chrome(m.ell(sx*2.6,22.7,.75,.8),1.8,.7);m.put(m.ell(sx*2.6,23.0,.45,.45),None,col='#101214',gloss=.2)
    m.chrome(m.ell(0,-18.6,.7,1.0),5.4,.8);m.lights(1.5,-20.8,5.0)
    # Dannebrog agter
    m.chrome(m.seg(0,20.6,0,24.4,.17),5.6,.3)
    fl=m.rr(2.3,24.6,4.6,3.2,.1);wv=.35*np.sin(m.X*1.9);m.put(fl,6.6+wv,.05,.1,'#c8102e',0,.15);m.put(np.minimum(fl,np.maximum(.28-np.abs(m.X-1.6),.28-np.abs(m.Y-24.6))),None,col='#ffffff',gloss=.15)
    return m.finish('klassiker',dict(hm=12))
def fish():
    m=M(-16,16,-33,31,6);f=hw(10.5,-30,57,.5,2.1,.66,.86);d=m.wid(f);y=m.Y
    m.put(d,0,5.4,1.3,'#1d5c97',0,.6,ns=.04);m.put(np.minimum(d,.35-np.abs(d-.8)),None,col='#e9edf0',gloss=.5)
    m.put(d-1.5,3.6,0,1,'#8d6b48',0,.2,ns=.06);m.put(np.minimum(d-1.5,.08-np.abs((m.X+.5)%1.1-.55)),None,col='#4d3824',gloss=.1)
    fd=np.minimum(d-1.5,-(y+15));m.put(fd,5.6,.4,.5,'#6f8f86',0,.3,ns=.07)
    m.put(m.rr(0,-21,3.4,2.4,.6),6,1.3,.6,'#596067',0,.5);m.chrome(m.seg(-2.4,-21,2.4,-21,.5),6.6,.9)
    m.put(m.rr(0,-7.6,11.2,12.6,1.2),3.6,7.0,.8,'#f3f4f3',0,.55,ns=.03)
    m.put(m.rr(0,-7.0,9.8,10.6,.8),10.6,.5,.4,'#e6e9e9',0,.4,ns=.03);m.put(np.minimum(m.rr(0,-13.0,10.8,1.7,.5),1),9.6,0,1,'#122430',0,1)
    for x in(-3.2,0,3.2): m.put(m.rr(x,-13,.3,1.7,.1),9.8,0,1,'#f3f4f3',gloss=.4)
    m.put(np.minimum(m.rr(0,-7.6,11.2,12.6,1.2),.45-np.abs(y+2.2)),None,col='#c8321f',gloss=.5)
    m.put(m.rr(0,-8.2,5.6,.9,.4),12.4,.5,.4,'#ffffff',gloss=.6);m.chrome(m.ell(0,-5.2,.5,.5),13,2)
    m.put(m.ell(-3.4,-4.2,.9,.9),11.1,1.4,.8,'#30353a',gloss=.4);m.put(m.rr(3.4,-4.6,2.2,3.4,.9),11.1,1.1,.9,'#f07a1e',gloss=.4)
    m.put(m.rr(0,4.6,3.0,3.0,.3),3.6,1.2,.3,'#4a535a',gloss=.3)
    for i in range(6):
        cx,cy=(-5.6+(i%2)*2.6*(1),3.4+(i//2)*2.7);m.put(m.rr(cx,cy,2.3,2.3,.25),3.6,1.9,.2,['#2f79c2','#e9edef','#d9512b'][i%3],0,.4);m.put(m.rr(cx,cy,1.7,1.7,.2),4.4,0,1,'#b9c6cd',0,.7,ns=.35)
    m.put(m.rr(4.6,6.4,3.4,6.4,1.2),3.6,1.3,1.4,'#2f7d63',0,.1,ns=.45)
    m.put(m.rr(0,17.6,12.4,3.6,1.6),3.8,3.0,1.8,'#2a6f57',0,.1,ns=.4)
    for i in range(12): m.groove(m.rr(-5.5+i,17.6,.15,3.3,.05),.5)
    for sx in(-1,1): m.put(m.rr(sx*6.6,17.6,.7,4.6,.3),4,3.6,.4,'#c9ced2',gloss=.6,mode='max');m.put(m.ell(sx*9.4,2,.9,1.6),4.6,1.4,.9,'#f07a1e',gloss=.4,mode='max');m.put(m.ell(sx*9.2,9,.9,1.6),4.6,1.4,.9,'#1b1d20',gloss=.3,mode='max')
    m.chrome(m.seg(0,2.2,0,21.5,.36),13,.6,'#e8b63a');m.chrome(m.seg(-6.4,22.6,6.4,22.6,.4),10,.7,'#e8b63a')
    m.person(-1.5,10.8,3.8,'#ef7a16',0,'cap','#22405f',0,None,'#ef7a16')
    return m.finish('kutter',dict(hm=17,q=86))
def ferry():
    m=M(-24,24,-84,84,4);f=hw(19.4,-79,155,.34,2.1,.70,.95);d=m.wid(f);y=m.Y;X=np.abs(m.X)
    m.put(d,0,9,1.6,'#16345f',0,.55);m.put(np.minimum(d,.5-np.abs(d-1.3)),None,col='#f2f4f5',gloss=.5)
    m.put(d-1.8,8.4,0,1,'#3f6e5f',0,.12,ns=.06);m.put(np.minimum(d-1.8,.4-np.abs(d-2.0)),9.6,.2,.3,'#f2f4f5',gloss=.4)
    # fordæk: spil, helipad
    m.put(.45-np.abs(np.hypot(m.X,y+58)-7.2),None,col='#f3d23c',gloss=.12);m.put(m.text('H',0,-58,7.5),None,col='#ffffff',gloss=.12)
    for sx in(-1,1): m.put(m.ell(sx*3.2,-70,1.1,1.6),8.6,1.6,1,'#5a6268',gloss=.4,mode='max')
    # overbygning i tre trin
    b1=np.minimum(m.rr(0,-3,33,92,3),d-2.2);m.put(b1,8.4,7,.5,'#f4f6f7',0,.4,ns=.02)
    b2=m.rr(0,-9,28,74,2.5);m.put(b2,15.4,4,.5,'#eceff1',0,.4,ns=.02);teak(m,np.minimum(b2-1,-(y-3)*-1),None,'#a98055',1.2)
    b3=m.rr(0,-31,24,24,2);m.put(b3,19.4,3.4,.5,'#f6f7f8',0,.4)
    m.put(m.rr(0,-42.2,37,3.6,.8),21.6,1.3,.5,'#f6f7f8',0,.5);m.put(m.rr(0,-44.0,33,1.5,.3),21.2,0,1,'#0f202c',0,1)
    for i in range(-7,8): m.put(m.rr(i*2.2,-44,.35,1.5,.1),21.4,0,1,'#f6f7f8',gloss=.4)
    # kanter/ruder på dæk
    for bb,z in((b1,None),(b2,None)):
        w=np.minimum(.42-np.abs(bb-.62),np.where((y%2.4)>.7,1,-1));m.put(w,None,col='#14303f',gloss=1)
    # redningsbåde
    for sx in(-1,1):
        for i in range(5):
            yy=-26+i*11;m.put(m.rr(sx*15.4,yy,3.1,8.4,1.5),15.8,2.8,1.5,'#f2681a',0,.45);m.put(np.minimum(m.rr(sx*15.4,yy,3.1,8.4,1.5),.3-np.abs(m.X-sx*15.4)),None,col='#f7f8f8',gloss=.4)
    # skorsten
    fn=m.rr(0,11,10,14,3.2);m.put(fn,19.4,8,.9,'#c21f2c',0,.6);m.put(np.minimum(fn,1.4-np.abs(y-11)),None,col='#f7f8f8',gloss=.6);m.put(m.rr(0,11,7.4,11,2.4),27,0,1,'#1c1f22',0,.1)
    for sx in(-1,1):
        for q in(-3,1.5): m.put(m.ell(sx*1.9,11+q,1.3,1.5),27,1.4,.4,'#6d757b',gloss=.6);m.put(m.ell(sx*1.9,11+q,.85,1.0),None,col='#08090a',gloss=.1)
    # radar, antenner, ventilation, solstole
    m.chrome(m.ell(0,-34,1.1,1.1),23,3,'#f4f5f6');m.put(m.rr(0,-34,8,1.0,.4),26.6,.5,.4,'#ffffff',gloss=.6);m.put(m.ell(6.5,-28,2.2,2.2),23,2.2,2,'#ffffff',gloss=.6);m.put(m.ell(-6.5,-28,2.2,2.2),23,2.2,2,'#ffffff',gloss=.6)
    for i in range(7):
        for sx in(-1,1): m.put(m.rr(sx*(6.5+3*(i%2)),-14+i*2.6,2.2,1.2,.3),19.4,.7,.3,['#2f79c2','#e9b52c','#d9512b'][i%3],gloss=.2)
    for i in range(5): m.put(m.rr(-9.5+i*4.7,23.5,2.6,2.4,.3),19.4,1.8,.3,'#cfd5d9',gloss=.4);m.groove(m.ell(-9.5+i*4.7,23.5,.9,.9),.5)
    # bildæk agter
    cd=np.minimum(m.rr(0,60,32,32,1.5),d-2.6);m.put(cd,8.4,0,1,'#565e64',0,.12,ns=.10)
    for i in range(-2,3): m.put(np.minimum(cd-1,.16-np.abs(m.X-i*5.6-2.8)),None,col='#e7e2bd',gloss=.1)
    cols=['#c0392b','#e9ebec','#22262b','#2c5fa8','#9aa4ab','#e9ebec','#3b6b4a','#d6a51f','#6e767c','#8b1e24'];k=0
    for r_ in range(3):
        for c_ in range(5):
            cx,cy=-11.2+c_*5.6,49.5+r_*9.6;k+=1
            if k in(4,): continue
            if k in(7,13): m.put(m.rr(cx,cy,3.9,9,.4),8.6,4.6,.3,'#f0f2f3',0,.4);m.put(m.rr(cx,cy-3.9,3.7,1.9,.4),8.8,3.4,.4,'#2c5fa8',0,.6,mode='set');continue
            m.put(m.rr(cx,cy,3.5,7.4,1.1),8.6,1.5,.7,cols[k%10],0,.9);m.put(m.rr(cx,cy+.4,2.9,4.2,.8),10,1.0,.7,'#10171d',0,1);m.put(m.rr(cx,cy+.6,2.6,2.3,.5),11,.15,.4,cols[k%10],0,.9)
    m.put(np.minimum(m.rr(0,75,22,3,.4),d-.4),8,.2,.4,'#3a4147',0,.2,ns=.1)
    for i in range(-5,6): m.put(np.minimum(m.rr(0,75,22,3,.4),.5-np.abs(m.X-i*2-(y-75)*.6)),None,col='#e8bd2c',gloss=.15)
    return m.finish('faerge',dict(hm=32,q=84))
if __name__=='__main__':
    out=dict(m=[racer(),offshore(),rib(),classic(),fish(),ferry()])
    open('boats.json','w').write(json.dumps(out['m']))
