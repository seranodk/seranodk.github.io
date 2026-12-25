import {T,S,V,R,F,N,ss,M,seed,tex,limb,box,wall,sandbags,fence,crate,rocks} from './lib.js';
import {mk} from './rig.js';import {bake} from './bake.js';
import {U,W,resetW,TXs,house,bush,hedge,tree,blades,flush} from './world.js';
export const Z0=-34,Z1=25,X1=9.4;            // spillebanens grænser
const LX=36,OX=-18,LZ=78,OZ=-41;
const zcN=x=>5+Math.sin(x*.22+.6)*1.6, zcA=x=>3.2-Math.sin(x*.3)*1.5;
// ---------------- BANER
export const LEVELS=[
{id:'carentan',navn:'Carentan',aar:'1944',tekst:'En landsby bag en å. Kom over ved vadestedet, broen eller træstammen.',river:{zc:zcN,ford:-7.2,bridge:1.42},seed:404,
 krav:['En lade skal sprænges','En skytte sidder i kirketårnet','Et maskingevær dækker broen'],
 roads:[{w:.75,p:[[1.1,30],[.6,22],[1,15],[1.9,9],[1.5,5],[1.1,0],[.9,-3.6]]},{w:1.5,s:1,p:[[.9,-3.2],[.4,-9],[.2,-15],[1.2,-19.6]]},{w:1.15,s:1,p:[[-18,-9.4],[-3,-9.2],[.4,-9],[9,-8.9],[18,-9.4]]},{w:.7,p:[[1.2,-19.6],[1.4,-28],[0,-40]]}],
 square:[.4,-15.2,3.1,3],farm:[6.3,-2.8,3.5,4],wheat:[3.6,9.4,9.3,19.4],forest:[-4.2,8.6],
 craters:[[2.9,1.6,.9],[-2.3,-1.4,1],[1.8,11,.8],[-1.6,-8.2,.7],[-6.6,-18.4,.9],[5.2,-17.6,.8]],
 houses:[{id:'a',a:[-5.2,-4.8,4.4,3.8],o:{m:'a',r:'r1',s:[[1.1,'w'],[3.1,'d']],e:[[1.9,'w']],n:[[1.4,'d'],[3.2,'w']]}},
  {id:'b',a:[5.8,-13,4.6,4.4],o:{m:'b',r:'r3',ridge:'z',sh:0x8a5a48,s:[[1.2,'w'],[3.2,'d']],w:[[1.3,'d'],[3.3,'w']],e:[[2.2,'w']]}},
  {id:'radio',a:[-5.7,-13.8,4.8,4.4],o:{m:'b',r:'r2',s:[[1.1,'w'],[3.6,'w']],e:[[1.2,'w'],[3.1,'d']],n:[[1.5,'d']]}},
  {id:'lade',a:[6.8,-3.6,4.4,4.8],o:{m:'s',r:'r3',ridge:'z',rh:1.9,gm:'bw',ch:false,s:[[2.2,'g']],w:[[3.3,'d']],n:[[2.2,'w']]}},
  {id:'kirke',a:[3.6,-23.4,4.6,6.6],o:{m:'s',r:'r2',ridge:'z',rh:2.3,h:3,ch:false,s:[[2.3,'d']],w:[[4.8,'w']],e:[[1.8,'w'],[4.8,'w']]}}],
 tower:[-.2,-21.6],well:[.4,-15.4],
 walls:[[[3.3,.6],[3.3,-1.9]],[[3.3,-3.8],[3.3,-6.2]],[[3.4,.8],[5.2,.8]],[[7.3,.8],[9.3,.8]],[[-1.7,9.3],[.2,9.5]],[[-2.7,-2.7],[-.8,-2.6]],[[-8.4,-19],[-3.4,-19]],[[-9.2,-10.6],[-6.4,-10.6]],[[7.2,-18.6],[9.4,-18.6]]],
 bags:[[1.05,-4.7,1.25,108,252],[-1.5,-17.8,1.15,110,250]],
 hay:[[4.5,-7.1,.85],[8.7,-7.3,.8]],crates:[[4.4,-.4,.2,.75],[4.5,-1.4,-.2,.65],[-2.4,-12.2,.3,.7],[7.6,-10.2,.1,.65],[-7.6,-16.9,.2,.7]],
 fences:[[-9.2,8.4,-8.4,8.4],[3.7,8.9,8.8,8.7]],
 hedges:[[[-3.6,1.7],[-1.6,1.9]],[[2.7,9],[2.9,13.4]],[[-2.5,14],[-2.3,19]],[[3.6,20.6],[9,20.7]],[[-9.4,-.6],[-8.1,-.6]],[[5,-16.2],[7.6,-16.2]]],
 trees:[[-5.6,11.8,.95],[-8.6,10.4,1.05],[-7.2,14.4,1.1],[-9,17,1.1],[-4.6,15.8,.95],[-6.6,18.6,1.05],[-8.4,21.6,1.1],[-9,1.6,.95],[-9.1,-8,.95],[8.9,-15.6,.95],[8.6,-21,1.05],[-6.4,-23,1.1],[-3.4,-26.4,1.1],[-8.6,-27,1.1],[8.2,-27.6,1.1],[4.9,-29.5,1],[8.8,3,.9]],
 bushes:[[-4.4,12.6],[-6.2,16.6],[-7.4,12.2],[-3.6,18],[-5.4,21],[-4.6,9.6],[-3.4,-7.2],[3.5,-15.8],[-8.9,-16.4],[7.4,-29.4],[-1.4,-28],[3.8,2.2]],
 start:[[.7,21],[-.5,21.9],[1.9,21.9],[-1.4,23],[2.9,23]],
 maal:[{id:'lade',k:'blow',navn:'Ammunition',h:'Spræng laden',p:[6.8,-3.6],r:3.4,hp:100},{id:'radio',k:'radio',navn:'Radio',h:'Ødelæg radioen',p:[-7.2,-14.6]},{id:'flag',k:'flag',navn:'Kirketårn',h:'Tag kirketårnet',p:[-.2,-19.4]}],
 enemies:[{t:'mg',x:1.05,z:-4.95,a:180,hold:1},{t:'rifle',x:2.15,z:-5.7,a:190,hold:1},
  {t:'rifle',route:[[-2.2,-.6],[-7.6,-1.8],[-8.2,-6.8],[-3,-7.6]]},{t:'rifle',route:[[4.4,1.9],[8.4,2],[8.6,1.9],[2.6,1.4]]},{t:'smg',x:5.6,z:.0,a:170},
  {t:'smg',x:-6.2,z:-13.2,a:120,hold:1,ind:1},{t:'rifle',route:[[-2.6,-11.2],[-2.6,-16.6],[1.8,-17.2],[2.4,-11]]},{t:'rifle',route:[[8.9,-9.6],[2.6,-8.6],[-1.2,-9.6],[2.6,-10.2]]},
  {t:'sniper',x:-.2,z:-20.32,a:180,y:4.62,hold:1,tower:1},{t:'mg',x:-1.5,z:-18.05,a:180,hold:1},{t:'rifle',x:5.4,z:-19.2,a:200},{t:'rifle',route:[[-4.6,-20.6],[-8.6,-20.4],[-8.6,-24],[-2.4,-24.6]]}],
 ekstra:[{t:'rifle',route:[[-8.4,-3],[-2.4,-6.8],[-7.8,-8.6]]},{t:'rifle',x:7.4,z:-8.8,a:180},{t:'mg',x:-6.6,z:-11.2,a:180,hold:1},{t:'rifle',route:[[2.6,-17],[7.6,-17],[5,-10.2]]}],
 spawn:[1.4,-31]},
{id:'ardennerne',navn:'Ardennerne',aar:'1944',tekst:'Dyb sne og en tilfrosset å. Vælg selv vejen mellem gårdene.',snow:1,river:{zc:zcA,ice:1},seed:812,
 krav:['En lade skal sprænges','Åbne stræk uden dækning','To maskingeværer i stilling'],
 roads:[{w:.8,p:[[-4.4,30],[-4.8,20],[-3.4,12],[-2.6,3.4],[-.4,-4],[.2,-11],[2.4,-18],[1.4,-26],[1,-42]]},{w:.7,p:[[-.4,-4],[5.6,-5.2],[18,-6]]},{w:.7,p:[[.2,-11],[-6,-12],[-18,-12]]}],
 farm:[-6.2,-7.6,3.2,3.4],craters:[[1.6,7.6,.9],[-6.2,8.6,.9],[4.2,-1.2,1],[-2.8,-15,.9],[6.4,-14.6,.9],[-.8,-21.6,.8]],
 houses:[{id:'lade',a:[-6.3,-6.4,4.4,4.8],o:{m:'s',r:'r2',ridge:'z',rh:1.9,gm:'bw',ch:false,s:[[2.2,'g']],e:[[3.4,'d']],n:[[2.2,'w']]}},
  {id:'a',a:[6.4,-8.8,4.6,4],o:{m:'a',r:'r3',s:[[1.2,'d'],[3.3,'w']],w:[[2,'w']],n:[[3,'d']]}},
  {id:'radio',a:[6.2,-20.4,4.8,4.4],o:{m:'b',r:'r2',s:[[1.2,'w'],[3.4,'d']],w:[[1.3,'d'],[3.2,'w']],n:[[2.4,'w']]}},
  {id:'hq',a:[-5.4,-22,5,4.6],o:{m:'a',r:'r1',s:[[1.2,'w'],[3.6,'w']],e:[[2.3,'d']],n:[[1.4,'d']]}},
  {id:'c',a:[6.8,12.6,4,3.6],o:{m:'b',r:'r1',s:[[2,'d']],w:[[1.8,'w']],n:[[2,'w']]}}],
 walls:[[[-1.6,9.6],[.6,9.6]],[[3.2,6.2],[5.4,6.2]],[[-9.3,-2],[-5.4,-2]],[[2.6,-2.8],[4.8,-2.8]],[[-3.2,-9.4],[-3.2,-11.4]],[[3,-13],[5.2,-13]],[[-8.8,-17.6],[-5,-17.6]],[[2.6,-23.6],[2.6,-25.6]],[[-1.6,-13.6],[.2,-13.6]]],
 bags:[[-1,-5.2,1.2,110,250],[.6,-18.6,1.2,108,252],[-1.6,-24.6,1.1,110,250]],hay:[[-8.6,-10.2,.8]],
 crates:[[-3.4,-5,.2,.7],[-3.5,-4.1,-.2,.65],[3.6,-18.2,.3,.7],[8.6,-12.4,.1,.7],[-2.2,-20.2,.2,.7]],fences:[[-9.2,1,-6,.8],[5.6,-2.6,9.2,-2.8]],hedges:[],
 trees:[[-8.8,12,1],[-7.2,15.4,1.05],[-8.6,19,1.1],[-6.8,9.6,.9],[-1,14.4,1],[.8,17.6,1.05],[3,14.8,.95],[4,19.4,1.05],[8.8,18.4,1.1],[7.6,8.4,.9],[3.6,10,.9],[-8.9,4.4,1],[8.9,3.6,1],[7,1,.85],[1.8,.6,.9],[-6.4,-.4,.9],[8.9,-5.2,.95],[-9,-13.6,1],[-7,-14.8,.95],[-3,-17.8,.9],[4.2,-10.6,.85],[8.8,-16,1],[3.2,-16,.85],[-8.9,-25.8,1.05],[-4,-27.4,1.1],[3.6,-28.4,1.1],[7.4,-26.4,1.1],[8.9,-30,1.1],[-8,-30,1.1],[-1.4,-30.6,1]],
 bushes:[],start:[[-4.6,21],[-5.8,22],[-3.4,22],[-6.6,23.1],[-2.6,23.1]],
 maal:[{id:'lade',k:'blow',navn:'Ammunition',h:'Spræng laden',p:[-6.3,-6.4],r:3.4,hp:100},{id:'radio',k:'radio',navn:'Radio',h:'Ødelæg radioen',p:[7.6,-21.2]},{id:'flag',k:'flag',navn:'Hovedkvarter',h:'Tag hovedkvarteret',p:[-5.4,-22]}],
 enemies:[{t:'mg',x:-1,z:-5.45,a:180,hold:1},{t:'rifle',x:.3,z:-6.4,a:180},{t:'rifle',route:[[-7.6,.4],[-3.6,.2],[-1,1],[-4.8,-1]]},{t:'rifle',route:[[3.2,-4.4],[8.6,-4],[8.2,-1],[3.6,.4]]},{t:'smg',x:-4.8,z:-2.9,a:170},
  {t:'rifle',x:6.4,z:-9,a:180,hold:1,ind:1},{t:'rifle',route:[[2.2,-11.4],[8.6,-13.6],[7.6,-16.4],[2,-15.4]]},{t:'mg',x:.6,z:-18.85,a:180,hold:1},{t:'smg',x:6.2,z:-20,a:200,hold:1,ind:1},{t:'rifle',route:[[-8.6,-18.8],[-2.4,-18.8],[-2.2,-26],[-8.4,-25.6]]},
  {t:'smg',x:-5.6,z:-22.6,a:90,hold:1,ind:1},{t:'sniper',x:-1.6,z:-24.9,a:180,hold:1},{t:'rifle',x:2.4,z:-22,a:200}],
 ekstra:[{t:'rifle',route:[[-8.4,-12],[-2.2,-12.6],[-4,-16.4]]},{t:'rifle',x:4,z:-6.6,a:180},{t:'mg',x:4,z:-12.4,a:180,hold:1},{t:'rifle',route:[[3.4,-24.6],[8.6,-24.2],[1.6,-16.8]]}],
 spawn:[1.2,-31]}
];
// ---------------- BYG
const segD=(x,z,a)=>{const dx=a[2]-a[0],dz=a[3]-a[1],l=dx*dx+dz*dz||1;let t=((x-a[0])*dx+(z-a[1])*dz)/l;t=t<0?0:t>1?1:t;return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
const poly=(x,z,p)=>{let m=99;for(let i=0;i<p.length-1;i++){const d=segD(x,z,[...p[i],...p[i+1]]);if(d<m)m=d}return m};
export const L={};
const tick=()=>new Promise(r=>setTimeout(r));
export async function build(D,q,prog=()=>{}){seed(D.seed);resetW();S.obs=[];S.craters=[];S.extra=null;L.D=D;L.roofs={};L.house={};L.live=[];
 const Rv=D.river,zc=Rv?.zc,slope=x=>{const e=.05,d=(zc(x+e)-zc(x-e))/(2*e);return Math.sqrt(1+d*d)};const sd=(x,z)=>Rv?Math.abs(z-zc(x))/slope(x):99;const ford=x=>Rv?.ford!=null?Math.exp(-(((x-Rv.ford)/1.5)**2)):0;const ice=Rv?.ice;
 const roads=D.roads.map(r=>{const c=new T.CatmullRomCurve3(r.p.map(p=>V(p[0],0,p[1])));return{...r,c:c.getPoints(r.p.length*5).map(p=>[p.x,p.z])}});const dirt=roads.filter(r=>!r.s),cob=roads.filter(r=>r.s);
 for(const c of D.craters)S.craters.push({x:c[0],z:c[1],r:c[2]});
 S.extra=(x,z)=>Rv?-(1-ss(.9,2.1,sd(x,z)+(N(x*1.3,z*1.3)-.5)*.5))*(ice?.3:.85-ford(x)*.5):0;
 const S0=S.base||(S.base=S.h);const bx=Rv?.bridge,bz=bx!=null?zc(bx):0;const onB=(x,z)=>bx!=null&&Math.abs(x-bx)<1.25&&Math.abs(z-bz)<2.9;
 S.h=(x,z)=>{const y=S0(x,z);if(onB(x,z)){const i=Math.max(0,Math.min(1,(z-bz+2.5)/5));return Math.max(y,.28+Math.sin(i*Math.PI)*.42)}return ice&&sd(x,z)<1.7?Math.max(y,-.2):y};
 L.depth=(x,z)=>Rv&&!ice&&!onB(x,z)?Math.max(0,-.38-S0(x,z)):0;L.onIce=(x,z)=>ice&&sd(x,z)<1.6;
 const rd=(x,z,Rr)=>{let m=99;for(const r of Rr){const d=poly(x,z,r.c)-r.w;if(d<m)m=d}return m};
 const sq=(x,z)=>D.square?Math.hypot((x-D.square[0])/D.square[2],(z-D.square[1])/D.square[3]):9,farm=(x,z)=>D.farm?Math.max(Math.abs(x-D.farm[0])/D.farm[2],Math.abs(z-D.farm[1])/D.farm[3]):9,wh=D.wheat;const wheat=(x,z)=>wh&&x>wh[0]&&x<wh[2]&&z>wh[1]&&z<wh[3];L.wheat=wheat;
 const G1=D.snow?[186,198,214]:[106,120,54],G2=D.snow?[226,232,238]:[150,146,74],MUD=D.snow?[150,146,144]:[168,142,100],HOL=D.snow?[104,92,84]:[88,68,46];
 const c=[0,0,0],mix=(b,t)=>{if(t<=0)return;c[0]+=(b[0]-c[0])*t;c[1]+=(b[1]-c[1])*t;c[2]+=(b[2]-c[2])*t};
 const col=(x,z)=>{const g=ss(.3,.72,F(x*.28,z*.28));c[0]=G1[0]+(G2[0]-G1[0])*g;c[1]=G1[1]+(G2[1]-G1[1])*g;c[2]=G1[2]+(G2[2]-G1[2])*g;const n=F(x*1.5,z*1.5)-.5;
  mix(D.snow?[176,172,170]:[150,124,80],(1-ss(.8,1.25,farm(x,z)+n*.6))*(D.snow?.6:.8));if(wheat(x,z))mix([168,136,72],.8);
  const r=rd(x,z,dirt);mix(MUD,(1-ss(0,.75,r+n*.9))*(D.snow?.75:1));if(r<.3)mix(D.snow?[118,110,106]:[128,104,70],(1-ss(.05,.24,Math.abs(r+.3)))*.45);
  if(cob.length||D.square){const k=1-ss(0,.35,Math.min(rd(x,z,cob),sq(x,z)<1?-1:9)+n*.3);if(k>0){const u=x*3.1+((Math.floor(z*4.1)&1)*.5),v=z*4.1,a=u-Math.floor(u),b=v-Math.floor(v),e=Math.min(a,1-a,b,1-b),q=N(Math.floor(u)*7.3+.5,Math.floor(v)*3.7+.5),s=ss(.02,.17,e);mix([96+s*(52+q*44),86+s*(48+q*38),70+s*(40+q*32)],k)}}
  if(Rv){const s=sd(x,z)+n*.5;if(ice){mix([172,186,200],1-ss(1.4,2.4,s))}else{mix([134,110,74],1-ss(1.4,2.5,s));mix([92,80,58],1-ss(.7,1.5,s));const f=ford(x);if(f>.3)mix([176,164,134],f*(1-ss(1,2.6,s))*.8)}}
  if(D.forest&&x<D.forest[0]+1&&z>D.forest[1])mix([110,96,54],.42*ss(D.forest[0]+1,D.forest[0]-1,x)*ss(.35,.6,F(x*.8,z*.8)));
  for(const q of D.craters)mix(HOL,1-ss(q[2]*.8,q[2]*1.6,Math.hypot(x-q[0],z-q[1])+n*.8));return c};
 const st=new T.Group();const scene=S.scene;S.scene=st;const X=TXs();if(D.snow)X.r1.color.set(0xffffff);
 const ao=(x,z,w,d,s=.5)=>W.ao.push([x,z,w,d,s]);const seg=(a,b,c,d,k)=>S.obs.push(Object.assign([a,b,c,d],{k}));
 // bro
 if(bx!=null){for(let i=0;i<9;i++){const z=bz-2.5+i*.625,y=.12+Math.sin(i/8*Math.PI)*.42;box(st,2.7,.3,.66,bx,y,z,M(new T.Color(0xb7a784).multiplyScalar(R(.9,1.08)).getHex()),.012,.03,[(i-4)*.06,0,0]);for(const s of[-1,1])box(st,.34,.62,.66,bx+s*1.42,y+.4,z,M(new T.Color(0xc8b992).multiplyScalar(R(.85,1.08)).getHex()),.014,.05,[(i-4)*.06,0,0])}for(const s of[-1,1]){for(const z of[-2.8,2.8])box(st,.5,1.1,.5,bx+s*1.42,.45,bz+z,M(0xc2b492),.014,.05);seg(bx+s*1.42,bz-2.8,bx+s*1.42,bz+2.8,'rail')}ao(bx,bz,1.8,3.2,.4);W.blk.push([bx,bz,0,1.7,3])}
 if(Rv&&!ice){const lz=zc(6.6);limb(st,V(7,.32,lz+2.4),V(6.3,.38,lz-2.5),.24,M(0x7d6146),.016,.19);for(const k of[0,1,2])limb(st,V(6.7,.4,lz+1.6-k*1.2),V(7.5-k*.9,.8,lz+1.2-k*1.3),.05,M(0x7d6146),.01);for(const[x,d]of[[-1,.9],[-.3,.3],[.3,-.3],[-.2,-1],[.7,1.1]]){const px=Rv.ford+x;box(st,.75,.3,.6,px,S0(px,zc(px)+d)+.14,zc(px)+d,M(0xb9b09a),.014,.12,[0,R(0,3),0])}}
 for(const h of D.houses){const n=S.obs.length;const g=house(...h.a,{...h.o,...(D.snow?{r:'r4'}:{})});L.house[h.id]={g,rect:g.rect,obs:S.obs.slice(n),h:g.h};const[x0,z0,x1,z1]=g.rect;const rf=g.roof;g.remove(rf);const rg=new T.Group();rg.add(rf);const B=bake(rg);L.roofs[h.id]=B;L.live.push(B);
  if(h.id=='lade'){const wg=bake(g);L.lade={walls:wg};L.live.push(wg);for(const[x,z,y]of[[x0+1,z0+1,0],[x0+1.9,z0+1,0],[x0+1.05,z0+1,.5],[x1-1,z0+1.1,0],[x1-1,z0+2,0],[x1-1.02,z0+1.2,.5]])crate(x,z,R(-.15,.15),.68,y+.12)}
  else if(h.id!='kirke'){const wd=M(0x8a623f);const tx=x0+w1(h,.5),tz=z0+w2(h,.36);box(st,1.2,.08,.7,tx,.95,tz,wd);for(const a of[-.5,.5])for(const b of[-.25,.25])box(st,.07,.75,.07,tx+a,.55,tz+b,wd,.008);S.obs.push({x:tx,z:tz,r:.5,k:'low',ny:1});box(st,.8,1.3,.4,x1-.8,.8,z0+.45,M(0x6f4c30));seg(x1-1.2,z0+.45,x1-.4,z0+.45,'low')}
  else for(let i=0;i<4;i++)for(const s of[-1,1])box(st,1.35,.45,.3,(x0+x1)/2+s*1.15,.4,z1-1.9-i*1,M(0x7a5638))}
 function w1(h,k){return h.a[2]*k}function w2(h,k){return h.a[3]*k}
 // radio
 {const m=D.maal.find(m=>m.k=='radio');const[x,z]=m.p;box(st,.9,.08,.6,x,.85,z,M(0x8a623f));for(const a of[-.36,.36])box(st,.07,.7,.5,x+a,.48,z,M(0x8a623f),.008);box(st,.62,.45,.34,x,1.12,z,M(0x6e767f),.014);box(st,.5,.12,.02,x,1.2,z+.18,M(0xd9c98f),.004);for(const a of[-.16,0,.16])mk(st,new T.CylinderGeometry(.035,.035,.03),M(0xe8e4d8),.004,[x+a,1.02,z+.18],[1.57,0,0]);limb(st,V(x+.25,1.3,z),V(x+.3,3.9,z-.1),.012,M(0x2a2a26),.006);S.obs.push({x,z,r:.42,k:'low',ny:1})}
 if(D.tower){const[x,z]=D.tower,y=S.h(x,z);box(st,2.4,5.0,2.4,x,y+2.3,z,X.s,.016,.02);for(const a of[-1,1])for(const b of[-1,1])box(st,.4,1.9,.4,x+a,y+5.6,z+b,X.s,.014,.02);box(st,2.5,.5,.16,x,y+5,z+1.15,X.s,.012,.02);box(st,.16,.5,2.4,x+1.15,y+5,z,X.s,.012,.02);box(st,.16,.5,2.4,x-1.15,y+5,z,X.s,.012,.02);box(st,2.7,.22,2.7,x,y+6.6,z,M(0xc4b793),.014,.02);mk(st,new T.ConeGeometry(2,2.4,4),X.r2,.016,[x,y+7.9,z],[0,Math.PI/4,0]);ao(x,z,2,2,.7);W.blk.push([x,z,0,1.3,1.3]);seg(x-1.2,z-1.2,x+1.2,z-1.2,'hi');seg(x-1.2,z+1.2,x+1.2,z+1.2,'hi');seg(x-1.2,z-1.2,x-1.2,z+1.2,'hi');seg(x+1.2,z-1.2,x+1.2,z+1.2,'hi');for(let i=0;i<9;i++){const gx=-7.6+(i%3)*1.3,gz=-21.4-((i/3)|0)*1.4;mk(st,new T.BoxGeometry(.5,.8,.14),M(0xbdb39a),.012,[gx,S.h(gx,gz)+.35,gz],[R(-.08,.08),R(-.15,.15),R(-.08,.08)])}}
 if(D.well){const[x,z]=D.well,y=S.h(x,z);mk(st,new T.CylinderGeometry(.75,.8,.8,18),X.s,.014,[x,y+.4,z]);mk(st,new T.CylinderGeometry(.55,.55,.05,18),M(0x243036),0,[x,y+.79,z]);for(const s of[-1,1])mk(st,new T.CylinderGeometry(.06,.06,1.7),M(0x7a5a3a),.01,[x+s*.7,y+1.2,z]);mk(st,new T.ConeGeometry(1.15,.6,4),X.r1,.014,[x,y+2.3,z],[0,.785,0]);ao(x,z,1.2,1.2,.6);W.blk.push([x,z,.9]);S.obs.push({x,z,r:.78,k:'low',ny:1})}
 for(const w of D.walls)wall(w,.9,D.snow?0xb9bcc0:0xb8ab88);
 for(const b of D.bags){sandbags(b[0],b[1],b[2],b[3],b[4],3);let p=null;for(let a=b[3];a<=b[4]+1;a+=24){const t=a*Math.PI/180,q=[b[0]+Math.sin(t)*b[2],b[1]-Math.cos(t)*b[2]];if(p)seg(...p,...q,'low');p=q}ao(b[0],b[1]+.4,1.7,1.3,.35)}
 for(const[x,z,s]of D.hay){const y=S.h(x,z);mk(st,new T.SphereGeometry(s,18,12,0,7,0,1.7),M(D.snow?0xe6e2d2:0xe0be62),.016,[x,y,z],null,[1,1.15,1]);ao(x,z,1.4*s,1.3*s,.6);S.obs.push({x,z,r:.92*s,k:'hi'});W.blk.push([x,z,s])}
 for(const q of D.crates){crate(...q);ao(q[0],q[1],.8,.7,.45)}for(const f of D.fences){fence(...f);seg(...f,'fence')}
 await tick();
 if(D.snow){const sn=[0,1].map(()=>tex(512,128,(g,w,h)=>{g.fillStyle='#64805a';g.fillRect(0,0,w,h);for(let i=0;i<1800;i++){g.strokeStyle=['#7f9c6d','#4c6646','#6f8b60','#415a3a'][(R()*4)|0];g.lineWidth=R(1,2.4);const x=R(0,w),y=R(0,h);g.beginPath();g.moveTo(x,y);g.lineTo(x+R(-3,3),y+R(5,13));g.stroke()}for(let k=0;k<2;k++){g.fillStyle=k?'#eef3f7':'#b9c9d8';g.beginPath();g.moveTo(0,0);for(let x=0;x<=w;x+=6){const a=x/w*6.2832;g.lineTo(x,h*(.62-k*.05)+Math.sin(a*8)*10+Math.sin(a*13+k)*7)}g.lineTo(w,0);g.fill()}}));
  const sp=(x,z,s,out)=>{if(!out)S.obs.push({x,z,r:.24*s,k:'tree'});const y=S.h(x,z);limb(st,V(x,y-.1,z),V(x,y+.9*s,z),.14*s,M(0x5b4837),.016,.11*s);for(let i=0;i<4;i++){const r=(1.2-i*.26)*s,h=1.15*s;const g=new T.ConeGeometry(r,h,24,5,true),p=g.attributes.position;for(let k=0;k<p.count;k++){const a=Math.atan2(p.getZ(k),p.getX(k)),q=Math.hypot(p.getX(k),p.getZ(k))/r,f=1+.1*Math.sin(a*8+i)*q;p.setX(k,p.getX(k)*f);p.setZ(k,p.getZ(k)*f);p.setY(k,p.getY(k)-Math.max(0,Math.sin(a*8+i))*.13*q*q*s-.1*q*q*s)}g.computeVertexNormals();mk(st,g,M(0xffffff,{map:sn[i&1],side:T.DoubleSide}),.018,[x,y+(1.25+i*.7)*s,z],[0,R(0,6),0])}ao(x,z,1.3*s,1.2*s,.35)};
  for(const t of D.trees)sp(...t);for(let i=0;i<54;i++){const s=i%2?1:-1,x=s*R(10.6,16.5),z=-38+i*1.42;sp(x,z,R(.95,1.3),1)}for(let i=0;i<12;i++)sp(-15+i*2.7,R(-39,-36),R(1,1.3),1)}
 else{const C=()=>[0x7f9a48,0x93a650,0x88a04a][(R()*3)|0];for(const t of D.trees)tree(...t,C());const n=S.obs.length;for(let i=0;i<39;i++){const s=i%2?1:-1,x=s*R(10.9,15.5),z=-38+i*1.9;if(Math.abs(z-zc(x))<2.6)continue;tree(x,z,R(1,1.25),C())}for(let i=0;i<9;i++)tree(-15+i*3.7,R(-39,-36.5),R(1.1,1.35),C());S.obs.length=n;
  for(const b of D.bushes){bush(...b,R(.5,.72),0x829c46);S.obs.push({x:b[0],z:b[1],r:.55,k:'bush'})}for(const h of D.hedges)hedge(h,.66,0x829c46);
  const on=S.obs.length;rocks(-7.2,zc(-7.2),12,1.6,0xb5aa92,.2);rocks(3,3,6,1.2,0xa59a80,.15);rocks(-2.3,-1.4,7,1.2,0x8d7a5e,.13);S.obs.length=on}
 S.scene=scene;for(const o of S.obs)if(!o.k)o.k='low';prog(.12);await tick();
 // sand kun faste ting i ét net
 const stat=bake(st);scene.add(stat);const rest=st;scene.add(rest);for(const g of L.live)scene.add(g);
 prog(.2);await tick();
 // bevoksning
 const bl=(x,z)=>{for(const b of W.blk){if(b[3]){if(Math.abs(x-b[0])<b[3]&&Math.abs(z-b[1])<b[4])return 1}else if(Math.hypot(x-b[0],z-b[1])<b[2])return 1}return 0};
 if(Rv&&!ice){const rl=[];for(let i=0;i<420;i++){const x=R(-14,14),s=R()>.5?1:-1,z=zc(x)+s*R(1,1.75);if(Math.abs(x-bx)<2||ford(x)>.35||Math.abs(x-6.6)<.9||N(x*.9,s*3+7)<.45)continue;rl.push([x,z,R(.8,1.2),new T.Color(0x9fae58).multiplyScalar(R(.8,1.15))])}blades(rl,7,.9,.022,1.2,.16,true)}
 if(wh){const wl=[];const s=.23;for(let x=wh[0]+.1;x<wh[2];x+=s)for(let z=wh[1]+.1;z<wh[3];z+=s)wl.push([x+R(-.1,.1),z+R(-.1,.1),R(.85,1.12),new T.Color(0xd9b45c).multiplyScalar(R(.86,1.12))]);blades(wl,7,.78,.014,1.15,.12,false,true)}
 {const gl=[];const n0=q.grass*1.1*(D.snow?.16:1);for(let i=0;i<n0;i++){const x=R(-12.5,12.5),z=R(-36,33);if(wheat(x,z)||bl(x,z))continue;const n=(F(x*1.5,z*1.5)-.5)*.9;let k=ss(.2,.95,rd(x,z,dirt)+n)*ss(1.35,2.2,sd(x,z)+n)*ss(.85,1.3,farm(x,z)+n*.6);if(rd(x,z,cob)<.25||sq(x,z)<1.1)k=0;for(const q of D.craters)k*=ss(q[2],q[2]*1.6,Math.hypot(x-q[0],z-q[1])+n*.8);if(R()>k*.95+.012)continue;let C;if(D.snow)C=new T.Color(0xb7a878).multiplyScalar(R(.8,1.15));else{const c=col(x,z);C=new T.Color().setRGB(c[0]/255,c[1]/255,c[2]/255,T.SRGBColorSpace).multiplyScalar(R(1,1.5));C.offsetHSL(R(-.015,.02),.05,0)}gl.push([x,z,R(.75,1.35)*(F(x*.5,z*.5)>.55?1.25:1),C])}blades(gl,6,.25,.019,1.3,.3,false)}
 flush();prog(.3);await tick();
 // jord
 {const bw=q.ground,bh=Math.round(bw*LZ/LX),c2=document.createElement('canvas');c2.width=bw;c2.height=bh;const g2=c2.getContext('2d');const id=g2.createImageData(bw,bh),d=id.data;let i=0;for(let y=0;y<bh;y++){for(let x=0;x<bw;x++){const r=col(OX+x/bw*LX,OZ+y/bh*LZ),n=.86+.28*N(x*.35,y*.35);d[i++]=r[0]*n;d[i++]=r[1]*n;d[i++]=r[2]*n;d[i++]=255}if(y%90==0){prog(.3+.6*y/bh);await tick()}}g2.putImageData(id,0,0);const s=bw/LX;for(const a of W.ao){g2.save();g2.translate((a[0]-OX)*s,(a[1]-OZ)*s);g2.scale(a[2]*s,a[3]*s);const G=g2.createRadialGradient(0,0,.45,0,0,1.25);const cc=D.snow?'52,60,80':'38,30,16';G.addColorStop(0,`rgba(${cc},${a[4]})`);G.addColorStop(1,`rgba(${cc},0)`);g2.fillStyle=G;g2.fillRect(-1.3,-1.3,2.6,2.6);g2.restore()}
  L.gctx=g2;L.gs=s;const t=L.gtex=new T.CanvasTexture(c2);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const geo=new T.PlaneGeometry(LX,LZ,150,320);geo.rotateX(-Math.PI/2);geo.translate(OX+LX/2,0,OZ+LZ/2);const p=geo.attributes.position;for(let k=0;k<p.count;k++)p.setY(k,S0(p.getX(k),p.getZ(k)));geo.computeVertexNormals();
  const m=new T.MeshLambertMaterial({map:t});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvw=position;');s.fragmentShader=NOI+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat dt=nn(vw.xz*46.)*.5+nn(vw.xz*19.)*.5;diffuseColor.rgb*=.8+.4*dt;')};const me=new T.Mesh(geo,m);me.receiveShadow=true;scene.add(me)}
 if(Rv){const p=[],e=[],ix=[],n=90;for(let i=0;i<=n;i++){const x=OX+LX*i/n;for(let j=0;j<=6;j++){const s=(j/6-.5)*4.4*slope(x);p.push(x,ice?-.21:-.38,zc(x)+s);e.push(Math.abs(s)/slope(x))}}for(let i=0;i<n;i++)for(let j=0;j<6;j++){const a=i*7+j;ix.push(a,a+1,a+7,a+1,a+8,a+7)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('ed',new T.Float32BufferAttribute(e,1));g.setIndex(ix);g.computeVertexNormals();const m=new T.MeshStandardMaterial({color:0xffffff,roughness:ice?.18:.25,transparent:true,opacity:ice?.9:.86});const zs=(D.id=='carentan')?'(5.+sin(vw.x*.22+.6)*1.6)':'(3.2-sin(vw.x*.3)*1.5)';
  m.onBeforeCompile=s=>{s.uniforms.ut=U.t;s.vertexShader='attribute float ed;varying float ve;varying vec3 vw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvw=position;ve=ed;');s.fragmentShader='uniform float ut;varying float ve;'+NOI+s.fragmentShader.replace('#include <map_fragment>',ice?`#include <map_fragment>
  float a=nn(vw.xz*1.1)*.6+nn(vw.xz*3.1)*.4;float k=abs(nn(vw.xz*vec2(1.3,2.6)+7.)-.5);diffuseColor.rgb=mix(vec3(.4,.55,.66),vec3(.68,.79,.87),a);diffuseColor.rgb=mix(vec3(.9,.95,.98),diffuseColor.rgb,smoothstep(.0,.03,k));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.96),smoothstep(1.,1.6,ve+a*.5));`:`#include <map_fragment>
  float zz=vw.z-${zs};float a=nn(vec2(vw.x*1.6-ut*1.5,zz*5.))*.6+nn(vec2(vw.x*3.2-ut*2.3,zz*9.))*.4;diffuseColor.rgb=mix(vec3(.05,.17,.17),vec3(.2,.4,.36),a);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.9,.85),smoothstep(.66,.74,a)*.75);float f=ve+nn(vec2(vw.x*3.-ut*.8,zz*3.))*.35;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,.86),smoothstep(1.27,1.4,f)*.7);`)};m.customProgramCacheKey=()=>'vand'+D.id;const w=new T.Mesh(g,m);w.receiveShadow=true;scene.add(w)}
 nav();prog(1);await tick()}
const NOI='varying vec3 vw;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n';
export function scorch(x,z,r){const g=L.gctx,s=L.gs,X=(x-OX)*s,Y=(z-OZ)*s;for(let i=0;i<9;i++){const a=R(0,6.28),d=R(0,.5)*r*s,q=R(.4,.8)*r*s,cx=X+Math.cos(a)*d,cy=Y+Math.sin(a)*d;const G=g.createRadialGradient(cx,cy,0,cx,cy,q);G.addColorStop(0,'rgba(38,28,18,.42)');G.addColorStop(1,'rgba(38,28,18,0)');g.fillStyle=G;g.fillRect(cx-q,cy-q,q*2,q*2)}L.gtex.needsUpdate=true}
// laden bliver til en ruin
export function wreck(){const h=L.house.lade,[x0,z0,x1,z1]=h.rect;L.lade.walls.visible=false;L.roofs.lade.visible=false;L.roofs.lade.gone=1;S.obs=S.obs.filter(o=>!h.obs.includes(o));const keep=S.scene,g=new T.Group();S.scene=g;const cx=(x0+x1)/2,cz=(z0+z1)/2,gr=L.D.houses.find(q=>q.id=='lade').a;const ru=house(...gr,{m:'s',h:1.1,open:1,s:[[2.2,'x']]});for(const o of S.obs)if(o.k=='hi'&&!h.done&&o[0]>=x0-.1&&o[0]<=x1+.1&&o[1]>=z0-.1&&o[1]<=z1+.1)o.k='low';
 for(let i=0;i<5;i++)limb(g,V(cx+R(-1.6,1.6),.3,cz+R(-1.8,1.8)),V(cx+R(-1.8,1.8),R(.9,1.7),cz+R(-2,2)),R(.07,.1),M(0x3a2c22),.014);for(let i=0;i<40;i++){const out=i>26,x=cx+R(-1.9,1.9)*(out?1.5:1),z=cz+R(-2,2)+(out?2.4:0);mk(g,new T.BoxGeometry(R(.18,.5),R(.08,.24),R(.18,.42)),M([0x4b4038,0x7d5140,0x8d8069][i%3]),.012,[x,(out?S.h(x,z)+.06:.3),z],[R(0,1),R(0,3),R(0,1)])}S.scene=keep;S.scene.add(bake(g));scorch(cx,cz+1.4,2.6);nav()}
// ---------------- VEJFINDING
const C=.25,NX=Math.round(X1*2/C)+1,NZ=Math.round((Z1-Z0)/C)+1;export const NAV={};
const ix=(x,z)=>{const i=Math.round((x+X1)/C),j=Math.round((z-Z0)/C);return i<0||j<0||i>=NX||j>=NZ?-1:j*NX+i};
function nav(){const b=NAV.b=new Uint8Array(NX*NZ),sp=NAV.sp=new Float32Array(NX*NZ).fill(1),hu=NAV.hu=new Float32Array(NX*NZ),cl=NAV.cl=new Uint8Array(NX*NZ);
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=-X1+i*C,z=Z0+j*C,k=j*NX+i;if(L.depth(x,z)>.12)sp[k]=.52;if(L.wheat(x,z))sp[k]=.85;
  for(const o of S.obs){const seg=o.r==null;let d;if(seg){if(Math.min(o[0],o[2])>x+1||Math.max(o[0],o[2])<x-1||Math.min(o[1],o[3])>z+1||Math.max(o[1],o[3])<z-1)continue;d=segD(x,z,o)}else{d=Math.hypot(x-o.x,z-o.z)-o.r;if(d>.6)continue}
   if(o.k=='hi'||o.k=='win'||o.k=='rail'){if(d<.4)b[k]=1}else if(o.k=='tree'){if(d<.22)b[k]=1}else if(o.k=='hedge'){if(d<.45)sp[k]=Math.min(sp[k],.38)}else if(o.k=='bush'){if(d<0)sp[k]=Math.min(sp[k],.6)}
   else if(o.ny||!seg){if(d<.28)b[k]=1}else{if(d<.32){sp[k]=Math.min(sp[k],.36);cl[k]=1}if(d<.5)hu[k]=Math.max(hu[k],o.k=='fence'?.35:.62*(1-d/.5))}}}
 // dækningssteder
 const cv=L.cover=[];const add=(x,z,nx,nz,k)=>{if(!free(x,z)||NAV.cl[ix(x,z)])return;for(const c of cv)if(Math.hypot(c.x-x,c.z-z)<.7)return;cv.push({x,z,nx,nz,k})};
 for(const o of S.obs){if(o.r!=null||o.k=='rail'||o.k=='fence')continue;const dx=o[2]-o[0],dz=o[3]-o[1],l=Math.hypot(dx,dz);if(l<.2)continue;const nx=-dz/l,nz=dx/l;if(o.k=='hi'){for(const[e,s]of[[0,-1],[1,1]])for(const q of[-1,1])add(o[0]+dx*e+nx*q*.62-dx/l*s*.35,o[1]+dz*e+nz*q*.62-dz/l*s*.35,-nx*q,-nz*q,'hj');continue}const n=Math.max(1,Math.round(l/1));for(let i=0;i<n;i++)for(const q of[-1,1]){const u=(i+.5)/n,off=o.k=='low'?.55:o.k=='win'?.62:.75;add(o[0]+dx*u+nx*q*off,o[1]+dz*u+nz*q*off,-nx*q,-nz*q,o.k)}}}
export const free=(x,z)=>{const i=ix(x,z);return i>=0&&!NAV.b[i]};
export const speedAt=(x,z)=>{const i=ix(x,z);return i<0?1:NAV.sp[i]};export const climb=(x,z)=>{const i=ix(x,z);return i>=0&&NAV.cl[i]};
export const hump=(x,z)=>{const u=(x+X1)/C,v=(z-Z0)/C,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=NX-1||j>=NZ-1)return 0;const a=u-i,b=v-j,k=j*NX+i,h=NAV.hu;return(h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+NX]*(1-a)+h[k+NX+1]*a)*b};
export function nearFree(x,z,ok=()=>true){x=Math.max(-X1+.2,Math.min(X1-.2,x));z=Math.max(Z0+.5,Math.min(Z1-.5,z));for(let r=0;r<7;r+=.25){const n=r?Math.ceil(r*14):1;for(let i=0;i<n;i++){const a=i/n*6.283,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(free(X,Z)&&!climb(X,Z)&&ok(X,Z))return[X,Z]}}return null}
const g=new Float32Array(NX*NZ),from=new Int32Array(NX*NZ),vis=new Uint32Array(NX*NZ);let run=0;
export function find(x0,z0,x1,z1,danger){let a=ix(x0,z0),b=ix(x1,z1);if(a<0||b<0)return null;if(NAV.b[a]){const p=nearFree(x0,z0);if(!p)return null;a=ix(...p)}if(NAV.b[b]){const p=nearFree(x1,z1);if(!p)return null;b=ix(...p);x1=p[0];z1=p[1]}
 run+=2;const H=[],K=[];const bi=b%NX,bj=(b/NX)|0;const h=k=>Math.hypot(k%NX-bi,((k/NX)|0)-bj);const push=(f,k)=>{let i=H.length;H.push(f);K.push(k);while(i){const p=(i-1)>>1;if(H[p]<=H[i])break;[H[p],H[i]]=[H[i],H[p]];[K[p],K[i]]=[K[i],K[p]];i=p}};const pop=()=>{const k=K[0],f=H.pop(),q=K.pop();if(H.length){H[0]=f;K[0]=q;let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1]<H[c])c++;if(H[i]<=H[c])break;[H[c],H[i]]=[H[i],H[c]];[K[c],K[i]]=[K[i],K[c]];i=c}}return k};
 g[a]=0;from[a]=-1;vis[a]=run;push(h(a),a);let ok=false;while(H.length){const k=pop();if(k==b){ok=true;break}if(vis[k]==run+1)continue;vis[k]=run+1;const i=k%NX,j=(k/NX)|0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const I=i+di,J=j+dj;if(I<0||J<0||I>=NX||J>=NZ)continue;const q=J*NX+I;if(NAV.b[q]||vis[q]==run+1)continue;if(di&&dj&&(NAV.b[j*NX+I]||NAV.b[J*NX+i]))continue;const c=g[k]+(di&&dj?1.414:1)/NAV.sp[q];if(vis[q]!=run||c<g[q]){g[q]=c;from[q]=k;vis[q]=run;push(c+h(q),q)}}}
 if(!ok)return null;const P=[];for(let k=b;k>=0;k=from[k])P.push([-X1+(k%NX)*C,Z0+((k/NX)|0)*C]);P.reverse();P[P.length-1]=[x1,z1];
 // ret stien ud, men kun over samme slags terræn
 const O=[P[0]];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+46);while(j>i+1&&!clear(P[i],P[j]))j--;O.push(P[j]);i=j}O.shift();return O.length?O:[[x1,z1]]}
function clear(a,b){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/.12),s=NAV.sp[ix(...a)];for(let i=1;i<=n;i++){const k=ix(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);if(k<0||NAV.b[k]||NAV.sp[k]<Math.min(1,s)-.01)return false}return true}
// ---------------- SIGTELINJER
const cross=(ax,az,bx,bz,o)=>{const rx=bx-ax,rz=bz-az,sx=o[2]-o[0],sz=o[3]-o[1],d=rx*sz-rz*sx;if(Math.abs(d)<1e-7)return-1;const t=((o[0]-ax)*sz-(o[1]-az)*sx)/d,u=((o[0]-ax)*rz-(o[1]-az)*rx)/d;return t>=0&&t<=1&&u>=0&&u<=1?t:-1};
// returnerer {los, cov}: fri linje fra a til b, og om b har dækning
export function sight(ax,az,bx,bz,lowB,high){const D=Math.hypot(bx-ax,bz-az);let cov=0;if(D<.01)return{los:true,cov};for(const o of S.obs){if(o.r!=null){if(o.k=='bush'||o.ny)continue;const u=((o.x-ax)*(bx-ax)+(o.z-az)*(bz-az))/(D*D);if(u<=0||u>=1)continue;const d=Math.hypot(ax+(bx-ax)*u-o.x,az+(bz-az)*u-o.z);if(d<o.r){if(o.k=='low'){if((1-u)*D<1.4)cov=1}else if(o.k=='tree'){if((1-u)*D<1.1)cov=1;else if(u*D>.9&&d<o.r*.7)return{los:false,cov}}else if(!high)return{los:false,cov}}continue}
  const t=cross(ax,az,bx,bz,o);if(t<0)continue;const db=(1-t)*D,da=t*D;if(o.k=='hi'){return{los:false,cov}}if(o.k=='fence')continue;if(o.k=='win'){if(db<1.6)cov=1;continue}if(o.k=='hedge'){if(high||da<1.3)continue;if(db<1.3){cov=1;if(lowB)return{los:false,cov};continue}return{los:false,cov}}
  if(db<1.5){cov=1;if(lowB&&!high&&da>1.2)return{los:false,cov}}}return{los:true,cov}}
export function rayLen(x,z,a,Lm){const bx=x+Math.sin(a)*Lm,bz=z-Math.cos(a)*Lm;let m=1;for(const o of S.obs){if(o.r!=null){if(o.k!='hi')continue;const dx=bx-x,dz=bz-z,u=((o.x-x)*dx+(o.z-z)*dz)/(Lm*Lm);if(u>0&&u<m&&Math.hypot(x+dx*u-o.x,z+dz*u-o.z)<o.r)m=Math.min(m,u);continue}if(o.k!='hi'&&o.k!='hedge')continue;const t=cross(x,z,bx,bz,o);if(t>=0&&t<m)m=t}return m*Lm}
