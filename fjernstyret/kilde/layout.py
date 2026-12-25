import json, math, numpy as np
P=[(-10,-29),(4,-29),(18,-29),(31,-28),(40,-22.5),(42.5,-12),(41,0),(34,9),(22,12.3),(8,12),(-8,12),(-22,13),(-34,14.5),(-42,9),(-42.5,-1),(-35,-6.3),(-24,-6.3),(-10,-6),(4,-6),(17,-6.3),(25.5,-8),(28.5,-12.8),(24,-17.3),(12,-18),(-4,-18),(-20,-17.3),(-33,-17),(-39.5,-22),(-35,-28),(-24,-29)]
def cr(p0,p1,p2,p3,n=24):
    p=[np.array(q,float) for q in(p0,p1,p2,p3)]; t=[0]
    for a,b in zip(p,p[1:]): t.append(t[-1]+np.linalg.norm(b-a)**.5)
    o=[]
    for u in np.linspace(t[1],t[2],n,endpoint=False):
        A=[(t[i+1]-u)/(t[i+1]-t[i])*p[i]+(u-t[i])/(t[i+1]-t[i])*p[i+1] for i in range(3)]
        B=[(t[i+2]-u)/(t[i+2]-t[i])*A[i]+(u-t[i])/(t[i+2]-t[i])*A[i+1] for i in range(2)]
        o.append((t[2]-u)/(t[2]-t[1])*B[0]+(u-t[1])/(t[2]-t[1])*B[1])
    return o
n=len(P); S=np.array(sum([cr(P[i-1],P[i],P[(i+1)%n],P[(i+2)%n]) for i in range(n)],[]))
d=np.r_[0,np.cumsum(np.linalg.norm(np.roll(S,-1,0)-S,axis=1))]; L=d[-1]; N=int(round(L)); u=np.arange(N)*L/N
Q=np.stack([np.interp(u,d,np.r_[S[:,k],S[0,k]]) for k in(0,1)],1)
box=[]  # static colliders: cx,cy,hx,hy,rot,height
def B(x,y,hx,hy,r=0,h=9,k=''): box.append(dict(x=x,y=y,hx=hx,hy=hy,r=r,h=h,k=k))
TB=(0,12.1,13.4,10.2)
for sx in(-1,1):
    for sy in(-1,1): B(TB[0]+sx*(TB[2]/2-.6),TB[1]+sy*(TB[3]/2-.5),.45,.45,0,9,'ben')
B(-3,30.5,12.5,5.5,0,9,'sofa'); B(-50,6,2.3,6.5,0,9,'pejs'); B(50,-13,2,10,0,9,'reol'); B(3,-36.4,11,1.7,0,9,'tv'); B(-21,31.5,1.2,1.2,0,9,'lampe')
gifts=[(31,19.2,3,3,2.2,'#c4161c','#f1d58a',.3),(37.5,16.6,2.6,2.2,1.6,'#e8e0cc','#c4161c',-.3),(27.6,23,2.4,2.4,2.8,'#1c5c3a','#e8c25a',.6),(43.5,17.6,2.6,2.6,2.0,'#d9a520','#7a1015',.2),(33.6,16.2,1.7,1.5,1.2,'#214a8a','#e8e8ee',.7),(46.5,21.5,2.2,2.2,3.0,'#c4161c','#ffffff',-.2)]
for g in gifts: B(g[0],g[1],g[2]/2,g[3]/2,g[7],g[4],'gave')
B(39.5,26,2.2,2.2,0,9,'trae')
# book barriers between lanes
rng=np.random.default_rng(3); cols=['#1f4e79','#b5341f','#d9a227','#2f6b4f','#5b2a6e','#c9643b','#2a7f86']; books=[]
def row(x0,x1,y,yf=None):
    x=x0;i=0
    while x<x1:
        l=rng.uniform(3.4,4.6); h=rng.uniform(.55,.95); yy=y+rng.uniform(-.12,.12); r=rng.uniform(-.05,.05); books.append((x+l/2,yy,l,2.0+rng.uniform(-.2,.3),h,cols[(i*3+int(abs(y)))%7],r)); B(x+l/2,yy,l/2,1.05,r,h+.3,'bog'); x+=l+.35;i+=1
row(-28,27,-23.4); row(-28,18,-12.1)
ramps=[dict(x0=-13.5,x1=-7,y=-6.05,w=5.8,h0=0,h1=1.9),dict(x0=-7,x1=-3.2,y=-6.05,w=5.8,h0=1.9,h1=1.9),dict(x0=9,x1=13.6,y=-29,w=6.2,h0=0,h1=1.15)]
pencils=[(9,-18,3.3),(5.4,-18,3.3),(1.8,-18,3.3)]
json.dump(dict(L=L,N=N,path=[[round(float(a),3) for a in q] for q in Q],hw=3.5,box=box,gifts=gifts,books=books,ramps=ramps,pencils=pencils,table=TB,rug=[0,12.1,18,8.4,.12],room=[52,38,26],start=0,gate=[-6.5,-29]),open('data/layout.json','w'))
print('L',L,N)
import cairocffi as c
s=c.ImageSurface(c.FORMAT_RGB24,1040,760); x=c.Context(s); x.set_source_rgb(1,1,1); x.paint(); x.translate(520,380); x.scale(10,-10)
x.set_line_width(7); x.set_source_rgb(.8,.8,.6); [x.line_to(*q) for q in Q]; x.close_path(); x.stroke()
for b in box: x.save(); x.translate(b['x'],b['y']); x.rotate(b['r']); x.rectangle(-b['hx'],-b['hy'],2*b['hx'],2*b['hy']); x.set_source_rgb(.6,.2,.2); x.fill(); x.restore()
for r in ramps: x.rectangle(r['x0'],r['y']-r['w']/2,r['x1']-r['x0'],r['w']); x.set_source_rgb(.2,.5,.8); x.fill()
s.write_to_png('/tmp/lay.png')
