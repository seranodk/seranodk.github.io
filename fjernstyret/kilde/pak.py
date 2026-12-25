import cv2,numpy as np,json,base64,os,io
from PIL import Image
G='/home/claude/g/data/'; A={}
b64=lambda b:base64.b64encode(b).decode()
def webp(a,q): 
    f=io.BytesIO(); Image.fromarray(a).save(f,'WEBP',quality=q,method=6); return f.getvalue()
hd=lambda n:cv2.imread(G+n+'.hdr',-1)[...,::-1].astype(np.float32)
enc=lambda a,r:np.clip((np.maximum(a,0)/r)**(1/2.2)*255+.5,0,255).astype(np.uint8)
def srgb(a): a=np.clip(a,0,1); return (np.where(a<.0031308,a*12.92,1.055*np.maximum(a,1e-9)**(1/2.4)-.055)*255+.5).astype(np.uint8)
f=hd('floor'); m=f.max(2)>1e-3
# fill black footprints so light does not bleed dark under edges
mk=(cv2.GaussianBlur(f.max(2),(0,0),1)<.03).astype(np.uint8); mk=cv2.dilate(mk,np.ones((5,5),np.uint8)); w=(1-mk)[...,None].astype(np.float32); acc=f*w; ww=w.copy()
for sg in (4,12,30,60,110):
    a=cv2.GaussianBlur(f*w,(0,0),sg); b=cv2.GaussianBlur(w,(0,0),sg)[...,None]; fill=a/np.maximum(b,1e-4); t=np.clip(b*6,0,1); acc=np.where(ww>0,acc,0)+(1-np.minimum(ww,1))*fill*t; ww=np.minimum(1,ww+(1-np.minimum(ww,1))*t)
f=np.where(mk[...,None]>0,acc/np.maximum(ww,1e-3),f)
A['floor']=b64(webp(enc(f,2.6),88)); sizes={'floor':len(A['floor'])}
W=np.zeros((1024,1024,3),np.float32); EX=1.5
for k,n in enumerate('RTLB'):
    w=hd('wall'+n); full=n in'TB'; W[k*256:k*256+256,:1024 if full else 748]=cv2.resize(w,(1024 if full else 748,256),interpolation=cv2.INTER_AREA)
A['walls']=b64(webp(srgb(W*EX),84))
p=np.load(G+'props.npy').astype(np.float32); p=np.maximum(p,0)
g=np.sqrt(p); d=cv2.bilateralFilter(g,5,.05,2.0); d=cv2.bilateralFilter(d,5,.04,2.0); A['props']=b64(webp(srgb(d*d*EX),86))
z=np.load(G+'props.npz'); P,UV,N=z['p'],z['uv'],z['n']; key=np.concatenate([np.round(P*500),np.round(UV*8192),np.round(N*10)],1).astype(np.int32); _,i,j=np.unique(key,axis=0,return_index=True,return_inverse=True); j=j.reshape(-1); lo=P.min(0); sc=float((P.max(0)-lo).max()); buf=b''; M=dict(lo=lo.tolist(),sc=sc,n32=len(i)>65535)
def put(a):
    global buf
    o=len(buf); buf+=a.tobytes(); buf+=b'\0'*(-len(buf)%4); return [o,int(a.size)]
M['p']=put(np.round((P[i]-lo)/sc*65535).astype(np.uint16)); M['n']=put(np.round(np.c_[N[i],np.zeros(len(i))]*127).astype(np.int8)); M['uv']=put(np.round(np.clip(UV[i],0,1)*65535).astype(np.uint16)); M['i']=put(j.astype(np.uint32 if M['n32'] else np.uint16))
A['props_bin']=b64(buf); A['props_json']=json.dumps(M); print('props v',len(i),'t',len(j)//3)
im=Image.open(G+'planks.png').convert('RGB'); f=io.BytesIO(); im.save(f,'WEBP',quality=80); A['planks']=b64(f.getvalue())
g=Image.open(G+'gren.png').convert('RGBA'); a=np.array(g); al=a[...,3:]/255.; rgb=a[...,:3]*1.; bl=cv2.GaussianBlur(rgb*al,(0,0),6)/(cv2.GaussianBlur(al,(0,0),6)[...,None]+1e-4); a[...,:3]=np.where(al>.05,rgb,bl).clip(0,255); f=io.BytesIO(); Image.fromarray(a).save(f,'WEBP',quality=80,exact=True); A['gren']=b64(f.getvalue())
for k in('red','blue','green','yellow','purple','white','drift2','monster'): A['liv_'+k]=b64(open(G+f'liv_{k}.webp','rb').read())
A['env']=b64(open(G+'env.hdr','rb').read())
for n in os.listdir('snd'):
    k=n.split('.')[0]
    if k=='motor': continue
    A['s_'+('motor' if k=='motor2' else k)]=b64(open('snd/'+n,'rb').read())
C=json.load(open(G+'cars.json')); L=json.load(open(G+'layout.json')); del L['books'],L['gifts']
open('ud/data.js','w').write('// Billeder, 3D-modeller og lyde pakket som tekst (lavet af pak.py)\nexport const LAY='+json.dumps(L,separators=(',',':'))+';\nexport const CARS='+json.dumps(C,separators=(',',':'))+';\nexport const BIN="'+b64(open(G+'cars.bin','rb').read())+'";\nexport const A={\n'+',\n'.join(f'{json.dumps(k)}:{json.dumps(v)}' for k,v in A.items())+'\n};\n')
print({k:len(v)//1024 for k,v in A.items() if len(v)>40000})
