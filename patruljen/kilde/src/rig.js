import {T,S,V,R,M,tex,limb,box} from './lib.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
// ---------- outline + mesh helper
const OC=0x17120c,om={};const OM=w=>om[w]||(om[w]=(()=>{const m=new T.MeshBasicMaterial({color:OC,side:T.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed+=normalize(normal)*${w.toFixed(4)};`)};m.customProgramCacheKey=()=>'r'+w;return m})());
export function mk(p,g,m,w=.011,pos,rot,sc){if(mk.flat){}const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.userData.w=w;if(pos)o.position.set(...pos);if(rot)o.rotation.set(...rot);if(sc)o.scale.set(...sc);p.add(o);return o}
const lathe=(p,n=16)=>(p=p[0][1]>p[p.length-1][1]?[...p].reverse():p,0)||new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),n);
const rb=(a,b,c,r=.02)=>new RoundedBoxGeometry(a,b,c,1,Math.min(r,a/2.1,b/2.1,c/2.1));
const cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n);
let cl,net;const cloth=()=>cl||(cl=tex(256,256,(g,w,h)=>{g.fillStyle='#e6e6e6';g.fillRect(0,0,w,h);for(let i=0;i<90;i++){const x=R(0,w),y=R(0,h),L=R(20,70);const q=g.createLinearGradient(x,y-8,x,y+8);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(.5,'rgba(90,84,70,.2)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.ellipse(x,y,L,R(3,7),R(-.5,.5),0,7);g.fill()}for(let i=0;i<34;i++){const x=R(0,w),y=R(0,h),L=R(26,60),k=R(-.55,.55);for(const[o,c]of[[2.6,'rgba(48,44,34,.36)'],[-1.6,'rgba(255,255,250,.7)']]){g.strokeStyle=c;g.lineWidth=o>0?4.6:3;g.lineCap='round';g.beginPath();g.moveTo(x-L/2,y-L*k/2+o);g.quadraticCurveTo(x,y+R(-7,7)+o,x+L/2,y+L*k/2+o);g.stroke()}}for(let i=0;i<4000;i++){const v=R(120,255)|0;g.fillStyle=`rgba(${v},${v},${v},.16)`;g.fillRect(R(0,w),R(0,h),2,1)}}));
const netT=()=>net||(net=tex(256,128,(g,w,h)=>{g.fillStyle='#f0f0f0';g.fillRect(0,0,w,h);g.strokeStyle='rgba(40,38,24,.55)';g.lineWidth=2;for(let i=-20;i<40;i++){g.beginPath();g.moveTo(i*13,0);g.lineTo(i*13+h,h);g.moveTo(i*13+h,0);g.lineTo(i*13,h);g.stroke()}for(let i=0;i<60;i++){g.fillStyle=`rgba(${60+R(0,50)},${70+R(0,40)},40,.5)`;g.fillRect(R(0,w),R(0,h),R(4,12),R(3,6))}}));
const K={us:{c:0x6fa045,p:0x86995a,h:0x2f5a26,k:0x9c8a55,b:0x6b3d20,w:0xd2c288},de:{c:0xa7afb9,p:0x858d98,h:0x565e6a,k:0x6d6a63,b:0x232327,w:0x2f3035}};
// ---------- poses
const D={hip:[0,.9,0],lean:.08,twist:0,roll:0,head:0,hy:0,fl:[.12,.09,.05],fr:[-.12,.09,-.07],pl:0,pr:0,go:[-.15,-.2,.2],yaw:1.05,pit:.42,hl:[.4,1,.2],wl:0,hr:[-.4,1,.2],wr:0};
const P=(o)=>{const q={...D,...o};return[...q.hip,q.lean,q.twist,q.roll,q.head,q.hy,...q.fl,...q.fr,q.pl,q.pr,...q.go,q.yaw,q.pit,...q.hl,q.wl,...q.hr,q.wr]};
export const POSE={
 stand:P({}),
 relax:P({hip:[.02,.9,0],lean:.03,go:[-.17,-.3,.17],yaw:1.2,pit:.75,fl:[.15,.09,.09],fr:[-.13,.09,-.04],hy:.15}),
 aim:P({hip:[0,.85,-.04],lean:.2,twist:-.32,go:[-.12,.12,.12],yaw:0,pit:0,fl:[.15,.09,.27],fr:[-.17,.09,-.27],pr:.25,hy:.2,head:.02}),
 run:P({hip:[0,.8,-.05],lean:.52,head:-.42,go:[-.15,-.24,.17],yaw:1.0,pit:.3}),
 kneel:P({hip:[0,.5,-.1],lean:.14,twist:-.3,go:[-.12,.12,.12],yaw:0,pit:0,fl:[.16,.09,.3],fr:[-.15,.12,-.5],pr:1.2,hy:.2}),
 cover:P({hip:[0,.4,-.1],lean:.5,head:.25,go:[-.14,-.2,.16],yaw:.9,pit:.95,fl:[.16,.09,.2],fr:[-.16,.12,-.42],pr:1.2}),
 prone:P({hip:[0,.17,-.42],lean:1.36,head:-1.12,go:[-.1,.13,.14],yaw:0,pit:.02,fl:[.3,.09,-1.24],fr:[-.26,.09,-1.24],pl:1.5,pr:1.5}),
 throwA:P({hip:[0,.86,-.12],lean:-.16,twist:-.75,fl:[.18,.12,.34],fr:[-.18,.09,-.28],go:[.02,-.32,.2],yaw:1.4,pit:.1,hr:[-.42,1.55,-.44],wr:1,hl:[.34,1.52,.42],wl:.9}),
 throwB:P({hip:[0,.84,.1],lean:.5,twist:.55,fl:[.17,.09,.4],fr:[-.17,.14,-.42],pr:.7,go:[.02,-.32,.2],yaw:1.4,pit:.1,hr:[-.1,1.35,.78],wr:1,hl:[.36,1.0,.02],wl:.8}),
 plant:P({hip:[0,.42,-.12],lean:.75,head:-.2,fl:[.17,.09,.22],fr:[-.17,.12,-.42],pr:1.2,go:[.0,-.02,-.3],yaw:2.2,pit:.2,hr:[-.11,.3,.62],wr:1,hl:[.12,.3,.62],wl:1}),
 hitA:P({hip:[0,.72,-.25],lean:-.5,twist:.3,head:-.3,fl:[.2,.09,.3],fr:[-.2,.09,-.25],go:[.1,-.1,.3],yaw:1.4,pit:.6,hr:[-.55,1.35,-.2],wr:1,hl:[.55,1.5,0],wl:1}),
dead:P({hip:[0,.15,-.55],lean:-1.45,roll:.12,head:.25,hy:.5,fl:[.26,.1,.28],fr:[-.14,.1,.22],pl:-.9,pr:-1,go:[.4,-.0,.2],yaw:1.6,pit:-.02,hr:[-.62,.08,-.95],wr:1,hl:[.6,.08,-.75],wl:1}),
 dead2:P({hip:[0,.14,-.35],lean:1.5,twist:.12,head:-.35,hy:.9,fl:[.3,.09,-1.16],fr:[-.1,.09,-1.2],pl:1.5,pr:1.5,go:[.5,-.07,.3],yaw:.9,pit:0,hl:[.52,.07,.62],wl:1,hr:[-.34,.07,.72],wr:1}),
 dead3:P({hip:[.1,.16,-.1],lean:.3,roll:1.42,twist:.2,head:.3,fl:[.34,.09,.42],fr:[.42,.14,.24],pl:-.6,pr:-.4,go:[.1,-.1,.5],yaw:-1.2,pit:0,hl:[-.42,.2,.36],wl:1,hr:[-.72,.07,.3],wr:1}),
 hitB:P({hip:[0,.62,.06],lean:.85,twist:-.25,head:.3,fl:[.18,.09,.26],fr:[-.16,.12,-.34],pr:.8,go:[.3,-.3,.3],yaw:1.4,pit:-.4,hr:[-.06,.72,.42],wr:1,hl:[.12,.7,.42],wl:1}),
 hitC:P({hip:[-.06,.5,-.12],lean:.25,roll:.35,twist:.5,head:.35,fl:[.18,.09,.24],fr:[-.16,.12,-.46],pr:1.2,go:[-.3,-.35,.3],yaw:-.6,pit:-.5,hr:[-.5,.6,.2],wr:1,hl:[.0,1.0,.24],wl:1}),
 climbA:P({hip:[0,.88,.04],lean:.5,head:-.35,fl:[.15,.56,.36],fr:[-.14,.09,-.16],pl:-.15,pr:.5,go:[.02,.1,-.27],yaw:2.0,pit:.75,hl:[.24,.86,.46],wl:1,hr:[-.24,.86,.46],wr:1}),
 climbB:P({hip:[.03,.62,-.02],lean:.42,twist:.35,roll:-.12,head:-.25,fl:[.2,.05,.44],fr:[-.22,.24,-.34],pl:-.3,pr:.9,go:[.02,.1,-.27],yaw:2.0,pit:.75,hl:[.36,.3,.16],wl:1,hr:[-.4,.86,.2],wr:1}),
 skulder:P({hip:[0,.91,0],lean:.03,go:[-.17,.02,-.17],yaw:0,pit:1.32,hr:[-.21,1.16,.13],wr:1,hl:[.31,.74,.04],wl:1,hy:.1}),
 hjaelp:P({hip:[0,.42,-.16],lean:.62,head:.12,fl:[.18,.09,.22],fr:[-.17,.12,-.46],pr:1.2,go:[.02,.1,-.27],yaw:2.0,pit:.75,hr:[-.1,.34,.62],wr:1,hl:[.12,.36,.6],wl:1}),
 saaret:P({hip:[0,.16,-.36],lean:-1.08,twist:.1,head:.75,hy:-.2,fl:[.2,.09,.44],fr:[-.13,.09,.22],pl:-.5,pr:-.1,go:[-.55,-.24,.3],yaw:.3,pit:0,hr:[.02,.38,-.42],wr:1,hl:[.38,.08,-.82],wl:1}),
 sid:P({hip:[0,.17,-.24],lean:-.22,twist:-.1,head:.15,hy:.2,fl:[.17,.09,.46],fr:[-.15,.09,.36],pl:-.2,pr:0,go:[-.5,-.4,.35],yaw:.3,pit:0,hr:[-.02,.5,.02],wr:1,hl:[.3,.09,-.36],wl:1}),
 jubel:P({hip:[0,.9,0],lean:-.08,head:-.25,fl:[.17,.09,.08],fr:[-.17,.09,-.05],go:[-.2,.42,.12],yaw:1.4,pit:.5,hl:[.34,1.86,.08],wl:1}),
 drik:P({hip:[.02,.9,0],lean:-.06,head:-.38,go:[-.17,-.32,.17],yaw:1.2,pit:.75,fl:[.15,.09,.09],fr:[-.13,.09,-.04],hl:[.07,1.56,.2],wl:1}),
 ryge:P({hip:[.02,.9,0],lean:.02,go:[-.17,.02,-.17],yaw:0,pit:1.32,fl:[.16,.09,.1],fr:[-.13,.09,-.04],hl:[.05,1.5,.2],wl:1,hr:[-.21,1.16,.13],wr:1}),
 vaerm:P({hip:[0,.88,0],lean:.14,head:.12,go:[.02,.08,-.25],yaw:2,pit:.8,fl:[.12,.09,.06],fr:[-.12,.09,-.02],hl:[.05,1.16,.34],wl:1,hr:[-.05,1.16,.34],wr:1}),
 kig:P({hip:[0,.87,-.02],lean:.14,twist:.15,fl:[.17,.09,.2],fr:[-.16,.09,-.16],go:[-.15,-.28,.15],yaw:1.15,pit:.5,hl:[.09,1.63,.2],wl:1}),
 vink:P({hip:[0,.87,-.02],lean:.1,twist:.35,fl:[.17,.09,.2],fr:[-.16,.09,-.16],go:[-.14,-.25,.16],yaw:1.1,pit:.3,hl:[.38,1.72,.12],wl:1}),
};
const X=V(1,0,0),tv=V(0,0,0);
function ik(a,b,l1,l2,pole,out){const d=b.clone().sub(a);let L=d.length();const m=(l1+l2)*.999;if(L>m){d.multiplyScalar(m/L);L=m;b=a.clone().add(d)}d.divideScalar(L);const x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(0,l1*l1-x*x));const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();out.k=a.clone().addScaledVector(d,x).addScaledVector(p,y);out.e=b;return out}
const DN=V(0,-1,0);
function seg(m,a,b){m.position.copy(a);m.quaternion.setFromUnitVectors(DN,tv.copy(b).sub(a).normalize())}
export function weapon(w){const g=new T.Group(),wood=M(0x7c4f2c),st=M(0x34373c,{roughness:.45,metalness:.4});let hr=[0,-.09,.13],hl=[0,-.05,.46],mz=1.02;
 if(w=='mg42'){mk(g,rb(.05,.11,.26),wood,.009,[0,-.02,-.08]);mk(g,rb(.065,.085,.44),st,.009,[0,0,.26]);mk(g,cyl(.034,.034,.56),st,.009,[0,0,.74],[Math.PI/2,0,0]);mk(g,cyl(.04,.03,.09),st,.009,[0,0,1.06],[Math.PI/2,0,0]);for(const s of[-1,1])mk(g,cyl(.011,.011,.42),st,.006,[s*.09,-.19,.94],[0,0,s*.42]);mk(g,rb(.02,.2,.06),M(0xc9a24a,{metalness:.5,roughness:.4}),.006,[.07,-.1,.27]);mz=1.14;hl=[0,.05,.1]}
 else if(w=='bar'){mk(g,rb(.05,.12,.3),wood,.009,[0,-.035,-.04]);mk(g,rb(.055,.09,.3),st,.009,[0,0,.26]);mk(g,rb(.06,.07,.24),wood,.009,[0,-.01,.52]);mk(g,cyl(.018,.018,.56),st,.008,[0,.01,.86],[Math.PI/2,0,0]);mk(g,rb(.032,.19,.09),st,.008,[0,-.13,.32]);for(const s of[-1,1])mk(g,cyl(.01,.01,.36),st,.006,[s*.07,-.16,1.03],[0,0,s*.4]);mz=1.15;hl=[0,-.05,.5]}
 else if(w=='tommy'||w=='mp40'){const a=w=='mp40';mk(g,rb(.045,.1,.22),a?st:wood,.009,[0,-.03,0]);mk(g,rb(.055,.08,.34),st,.009,[0,0,.26]);mk(g,cyl(.017,.017,.26),st,.008,[0,.01,.54],[Math.PI/2,0,0]);if(!a)mk(g,rb(.045,.05,.18),wood,.008,[0,-.03,.48]);mk(g,rb(.03,a?.24:.19,.05),st,.008,[0,-.15,.35]);mz=.68;hl=[0,-.05,.44]}
 else if(w=='bazooka'){mk(g,cyl(.048,.048,1.35,16),M(0x6d7448),.01,[0,.09,.25],[Math.PI/2,0,0]);mk(g,rb(.04,.14,.07),wood,.009,[0,-.03,.14]);mk(g,rb(.04,.14,.05),wood,.009,[0,-.03,.42]);mz=.95;hl=[0,-.05,.42]}
 else{mk(g,rb(.05,.12,.26),wood,.009,[0,-.045,-.04]);mk(g,rb(.05,.075,.62),wood,.009,[0,-.005,.38]);mk(g,cyl(.014,.014,.4),st,.007,[0,.018,.82],[Math.PI/2,0,0]);mk(g,rb(.04,.035,.18),st,.007,[0,.04,.22]);if(w=='scope'){mk(g,cyl(.024,.024,.3),st,.008,[0,.1,.2],[Math.PI/2,0,0]);mk(g,rb(.02,.05,.03),st,.004,[0,.07,.2])}if(w=='kar')mk(g,cyl(.009,.009,.09),st,.005,[-.05,.03,.2],[0,0,1.3]);if(w=='gren')mk(g,cyl(.034,.02,.2),M(0x69744a),.009,[0,.018,1.08],[Math.PI/2,0,0])}
 g.userData={hr:V(...hr),hl:V(...hl),mz};return g}
export class Soldier{constructor(o){this.o=o;const de=o.kit=='de',k=K[de?'de':'us'];const g=this.g=new T.Group();S.scene.add(g);g.scale.setScalar(o.s||1.28);
 const c=M(k.c,{map:cloth()}),p=M(k.p,{map:cloth()}),bo=M(k.b,{roughness:.7}),ki=M(k.k,{map:cloth()}),we=M(k.w,{map:cloth()});let sk;
 const r=o.role,v=o.v||0,kulde=o.kulde,varmt=o.varmt;const HUD=[0xdca27c,0xe8b896,0xcf9068,0xd9a27f,0xb67a54,0x8a5c40][(v*(de?1:5)+(de?0:v>2?1:0))%(de?4:6)],HAAR=[0x4b3422,0x2a1d14,0xb98a4a,0x8a4a26,0x6b6660][(v*3+1)%5],hr0=M(HAAR);sk=M(HUD,{roughness:.8});this.sk=sk;const rul=!kulde&&(varmt||v%3==1);
 // torso (origin hip, y up to chest)
 const t=this.t=new T.Group();g.add(t);
 mk(t,lathe([[0,-.17],[.195,-.17],[.2,-.12],[.178,0],[.172,.05],[.186,.18],[.205,.32],[.2,.41],[.165,.485],[.085,.53],[.06,.55]],22),c,.012,[0,0,0],null,[1.08,1,.74]);
 mk(t,new T.TorusGeometry(.183,.024,8,26),M(de?0x232327:0x5c3318),.007,[0,.035,0],[Math.PI/2,0,0],[1.08,.76,1.3]);
 mk(t,cyl(.075,.1,.07,14),c,.008,[0,.54,.0]);// collar
 for(const s of[-1,1]){mk(t,new T.SphereGeometry(.088,14,10),c,.011,[s*.19,.43,0]);mk(t,rb(.034,.42,.03,.012),we,.005,[s*.095,.24,.137],[-.07,0,0]);mk(t,rb(.034,.42,.03,.012),we,.005,[s*.08,.26,-.145],[.06,0,s*.12]);
  if(!de)mk(t,rb(.085,.09,.025,.012),c,.006,[s*.11,.3,.146])}
 const pn=r=='mg'?[-.17,-.085,.085,.17]:[-.15,-.07,.07,.15];for(const x of pn)mk(t,rb(r=='mg'?.075:.066,r=='mg'?.13:.085,.055,.015),de?M(k.w):ki,.008,[x,.03,.135-Math.abs(x)*.16],[0,x*2.2,0]);
 mk(t,rb(.05,.012,.02),M(0xc7b36b,{metalness:.5,roughness:.4}),0,[0,.035,.165]);
 if(de){mk(t,cyl(.07,.07,.24,16),M(0x7c838c),.01,[.02,-.03,-.2],[0,0,1.35]);mk(t,rb(.17,.15,.08),ki,.01,[-.14,-.07,-.15]);mk(t,rb(.1,.14,.06),M(0x55595f),.009,[.17,-.08,-.1]);mk(t,rb(.22,.2,.06),M(0x8b9199,{map:cloth()}),.01,[0,.27,-.17])}
 else{
  if(r=='radio'){mk(t,rb(.3,.42,.17,.02),M(0x6e7547),.012,[0,.2,-.25]);mk(t,rb(.24,.12,.02),M(0x3f4429),.004,[0,.3,-.34]);for(const x of[-.07,0,.07])mk(t,cyl(.014,.014,.02),M(0xe5dfc8),0,[x,.33,-.355],[1.57,0,0]);this.ant=mk(t,cyl(.005,.009,1.05,6),M(0x2a2a26),.005,[.12,.9,-.25])}
  else{mk(t,rb(.27,.27,.13,.045),ki,.011,[0,.2,-.2]);mk(t,rb(.29,.1,.15,.04),M(0xb5a067,{map:cloth()}),.009,[0,.31,-.205]);for(const s of[-1,1]){mk(t,rb(.026,.23,.014),M(0x5c3318),.004,[s*.07,.17,-.268]);mk(t,rb(.034,.03,.016),M(0xd8b860,{metalness:.5,roughness:.4}),0,[s*.07,.15,-.276])};if(r!='scout')mk(t,cyl(.055,.055,.34,14),M(0xb9a673,{map:cloth()}),.01,[0,.4,-.2],[0,0,Math.PI/2])}
  mk(t,rb(.09,.13,.07,.03),M(0xa58f58,{map:cloth()}),.009,[-.19,-.07,-.07]);
  if(r=='sa')for(const s of[-1,1]){mk(t,rb(.1,.18,.17,.02),M(0xb9ae7c,{map:cloth()}),.01,[s*.23,-.07,.02]);for(const q of[[.01,.09,.03],[.01,.03,.09]])mk(t,rb(...q,.004),M(0xcf3b2c),0,[s*.283,-.06,.02])}
  if(r=='gr'){mk(t,rb(.1,.2,.2,.03),ki,.01,[.23,-.09,.02]);for(const x of[-.12,.12])mk(t,new T.SphereGeometry(.036,10,8),M(0x5f6b3d),.007,[x,.36,.15])}
  if(r=='spr'){mk(t,rb(.13,.22,.26,.03),ki,.011,[.25,-.08,.0]);mk(t,new T.TorusGeometry(.085,.02,8,20),M(0xe8e0c4),.007,[-.2,-.02,.09],[0,1.1,0])}
  if(r=='scout')for(const s of[-1,1])mk(t,cyl(.032,.038,.1),M(0x2d2c28),.008,[s*.036,.2,.17]);
  if(r=='baz')for(const x of[-.08,.02,.12])mk(t,cyl(.034,.034,.5),M(0x7a8250),.009,[x,.28,-.31]);
 }
 // head
 const h=this.h=new T.Group();g.add(h);mk(h,new T.SphereGeometry(.105,20,16),sk,.01,[0,0,0],null,[.92+(v%3-1)*.035,1.18-(v%4-1.5)*.025,1.02]);mk(h,cyl(.052,.058,.13),sk,.006,[0,-.13,-.02]);mk(h,new T.SphereGeometry(.022,8,8),sk,0,[0,-.018,.107],null,[.75+(v%3)*.18,1.05+(v%4)*.16,1+(v%2)*.3]);for(const s of[-1,1]){mk(h,new T.SphereGeometry(.022,8,8),sk,.005,[s*.096,-.01,0],null,[.5,1.2,1]);mk(h,new T.SphereGeometry(.0115,8,8),M(0x1c1713),0,[s*.038,.018,.096]);mk(h,rb(.034,.008,.012),M(0x4a3322),0,[s*.038,.042,.098],[0,0,s*-.12])}
 mk(h,rb(.045,.008,.01,.003),M(0x9a5a48),0,[0,-.062,.098]);
 mk(h,new T.SphereGeometry(.1,14,8,0,7,1.0,1.1),hr0,0,[0,.0,-.014],null,[1.0,1.15,1.02]);
 if(v%5==2)mk(h,rb(.066,.017,.02,.008),hr0,.003,[0,-.043,.1]);if(v%5==4){mk(h,new T.SphereGeometry(.1,16,10,.35,2.45,1.75,.85),M(new T.Color(HUD).multiplyScalar(.72).getHex()),0,[0,.002,.006],null,[.95,1.18,1.03])}
 if(v%7==3)for(const s of[-1,1])mk(h,new T.TorusGeometry(.021,.0045,6,14),M(0x2a2622),0,[s*.038,.016,.107]);if(v%7==5)mk(h,cyl(.005,.005,.06,6),M(0xf4efe2),.002,[.03,-.066,.125],[1.4,0,-.3]);if(v%6==1)mk(h,rb(.036,.014,.006,.003),M(0xeadfc6),0,[.058,-.02,.088],[0,.6,.3]);
 if(kulde){const sc=M(de?0x4a4e55:0xe3dcc6,{map:cloth()});mk(h,new T.TorusGeometry(.082,.036,8,18),sc,.008,[0,-.135,.0],[Math.PI/2,0,0],[1.05,.95,1]);mk(h,rb(.07,.2,.03,.012),sc,.007,[.05,-.24,.13],[-.12,0,.12])}
 const hg=this.hel=new T.Group();hg.position.set(0,.045,0);h.add(hg);const hm=M(k.h,{roughness:.62,side:T.DoubleSide,...(r=='sharp'||r=='mg'||r=='gr'?{map:netT()}:{})});
 const kasket=de&&!kulde&&v%5==3;if(kasket){const kc=M(0x8a9199,{map:cloth()});mk(hg,lathe([[.112,-.03],[.12,-.01],[.122,.05],[.108,.09],[.06,.108],[.001,.11]],18),kc,.011,[0,.0,0],[-.05,0,0]);mk(hg,rb(.15,.012,.08,.006),M(0x5b6067),.007,[0,-.018,.135],[.3,0,0])}else if(r=='scout')mk(hg,lathe([[.115,-.02],[.122,0],[.12,.05],[.095,.1],[.05,.128],[.001,.135]],20),M(0x47702f,{map:cloth()}),.011);
 else mk(hg,lathe(de?[[.178,-.078],[.168,-.055],[.145,-.012],[.14,.04],[.118,.1],[.065,.137],[.001,.147]]:[[.163,-.026],[.152,-.008],[.143,.02],[.136,.066],[.108,.113],[.056,.145],[.001,.154]],26),hm,.012,[0,0,0],[.05,0,0],[1,1,1.12]);
 if(varmt&&!kasket)mk(hg,new T.TorusGeometry(de?.148:.146,.013,6,22),M(0x6b4d30),.004,[0,.02,0],[1.62,0,0],[1,1.1,1]),[-1,1].forEach(s=>mk(hg,cyl(.034,.034,.028,14),M(0x9fb7bb,{roughness:.2}),.006,[s*.042,.034,.158],[1.45,0,s*-.25]));
 if(r!='scout'&&!kasket)for(const s of[-1,1])mk(h,rb(.012,.13,.012,.004),M(de?0x33363b:0x6b7a45),0,[s*.095,-.055,.03],[.25,0,s*-.22]);
 if(r=='sa'){mk(hg,new T.SphereGeometry(.146,18,12,0,7,0,.95),M(0xf3efe2),0,[0,.012,0],null,[1,1,1.12]);for(const a of[0,1.57,3.14,4.71]){const q=new T.Group();q.rotation.y=a;hg.add(q);mk(q,rb(.075,.024,.02,.003),M(0xcf3b2c),0,[0,.082,.132],[-.55,0,0]);mk(q,rb(.024,.075,.02,.003),M(0xcf3b2c),0,[0,.082,.132],[-.55,0,0])}}
 if(r=='fo')mk(hg,rb(.022,.07,.012,.004),M(0xf5f1e2),0,[0,.05,-.155],[.2,0,0]);
 if(r=='sharp')for(let i=0;i<9;i++)mk(hg,new T.SphereGeometry(.03,6,5),M([0x6f7f3c,0x8b9148,0x55662f][i%3]),.005,[Math.cos(i*.7)*.13,.05+R(0,.06),Math.sin(i*.7)*.14],[R(0,3),R(0,3),0],[1.5,.4,.7]);
 // limbs
 const leg=()=>[mk(g,lathe([[0,.05],[.085,.035],[.1,-.04],[.094,-.14],[.088,-.2],[.092,-.25],[.08,-.34],[.082,-.42],[.0,-.47]],16),p,.011),mk(g,lathe([[0,.05],[.078,.02],[.08,-.05],[.074,-.12],[.079,-.17],...(de?[[.082,-.18],[.074,-.3],[.06,-.4],[0,-.43]]:[[.066,-.2],[.063,-.3],[.058,-.39],[0,-.42]])],16),p,.011)];
 this.L=leg();this.Rr=leg();for(const[i,L]of[this.L,this.Rr].entries())if(!de)mk(L[0],rb(.03,.13,.11,.01),M(0x7a8c50,{map:cloth()}),.007,[(i?-1:1)*.09,-.2,0]);for(const L of[this.L,this.Rr])mk(L[1],lathe(de?[[.0,-.16],[.084,-.17],[.076,-.28],[.064,-.41],[0,-.42]]:[[.0,-.2],[.072,-.21],[.069,-.3],[.064,-.41],[0,-.42]],16),de?bo:we,.009);
 const foot=()=>{const f=new T.Group();g.add(f);mk(f,rb(.095,.09,.25,.04),bo,.01,[0,-.035,.055]);mk(f,rb(.098,.026,.262,.01),M(0x221c17),.007,[0,-.077,.055]);return f};this.F=[foot(),foot()];
 const arm=()=>[mk(g,lathe([[0,.05],[.07,.03],[.074,-.05],[.066,-.13],[.07,-.17],[.058,-.27],[0,-.31]],14),c,.01),mk(g,lathe([[0,.04],[.058,.01],[.06,-.06],[.05,-.14],[.054,-.2],[.05,-.225],[0,-.23]],14),rul?sk:c,.01)];this.A=[arm(),arm()];if(rul)for(const a of this.A){a[1].scale.set(.86,1,.86);mk(a[0],cyl(.075,.075,.055,14),c,.008,[0,-.262,0])}
 if(r=='sa')mk(this.A[0][0],cyl(.076,.076,.075),M(0xf3efe2),.008,[0,-.12,0]);if(r=='fo')mk(this.A[0][0],rb(.02,.07,.07,.004),M(0xe9dca0),0,[.066,-.1,0]);
 for(const i of[0,1]){if(!rul)mk(this.A[i][1],cyl(.058,.06,.035,14),M(de?0x7d8691:0x557d33),.007,[0,-.205,0]);if(!de)mk(this.A[i][0],rb(.012,.075,.075,.004),M(i?0xe9dca0:0xd9c98a),.004,[(i?-1:1)*.071,-.075,0],[0,0,0])}for(const s of[-1,1])mk(t,rb(.05,.016,.13,.006),M(de?0x5f6772:0x4f7a30),.005,[s*.165,.505,0],[0,0,s*-.42]);
 this.H=[0,1].map(()=>{const q=new T.Group();g.add(q);mk(q,rb(.058,.085,.05,.022),kulde?M(de?0x3b3e43:0x6e5436):sk,.008);return q});
 this.w=weapon(o.w||(de?'kar':'rifle'));g.add(this.w);if(o.fri)this.w.scale.setScalar(.001);
 this.nade=mk(g,new T.SphereGeometry(.045,10,8),M(0x5f6b3d),.008);this.nade.visible=false;
 this.x=o.x||0;this.z=o.z||0;this.a=o.a||0;this.y=o.y||0;this.pose=o.pose||'stand';this.cur=POSE[this.pose].slice();this.ph=R(0,1);this.sp=0;this.rec=0;this.seed=R(0,9);this.kr=9;this.wg=1;}
 // a in degrees; 0 = up the screen
 apply(t){this.km=(this.km||0)+((this.kl?1:0)-(this.km||0))*.25;const c=this.cur.slice(),mv=(this.mv||0)*(1-this.km);const br=Math.sin(t*1.9+this.seed)*.5+.5;
  // locomotion
  if(mv>.01){const run=this.gait=='run',cr=this.gait=='crawl';const cyc=run?2.5:1.5,st=run?.4:.56,amp=cyc*st/2/(this.o.s||1.28);const F=(ph)=>{ph-=Math.floor(ph);if(ph<st){const u=ph/st;return[amp*(1-2*u),0,u>.72?(u-.72)*2.4:(u<.15?-(.15-u)*1.6:0)]}const u=(ph-st)/(1-st);return[-amp+2*amp*(u*u*(3-2*u)),Math.sin(u*Math.PI)*(run?.24:.13),.67*(1-u)*1.1-u*.25]};
   if(cr){const a=this.ph*6.283;const s=Math.sin(a);c[0]+=s*.045;c[5]+=s*.1;c[8]=.3+.12*Math.max(0,s);c[10]=-1.2+.34*Math.max(0,s);c[11]=-.3-.12*Math.max(0,-s);c[13]=-1.2+.34*Math.max(0,-s);c[21]=.26;c[22]=.1;c[23]=.62-.3*(s*.5+.5);c[24]=mv;c[4]+=s*.22;c[18]+=.25;c[19]=.1}
   else{const l=F(this.ph),r=F(this.ph+.5);c[8]=.085;c[11]=-.085;c[10]+=(l[0]-c[10])*mv;c[9]+=l[1]*mv;c[13]+=(r[0]-c[13])*mv;c[12]+=r[1]*mv;c[14]+=(l[2]-c[14])*mv;c[15]+=(r[2]-c[15])*mv;const b=Math.cos(this.ph*12.566);c[1]+=(-.05+b*(run?-.045:-.022))*mv;c[0]+=Math.sin(this.ph*6.283)*.02*mv;c[4]+=Math.cos(this.ph*6.283)*(run?.24:.12)*mv;c[5]+=Math.sin(this.ph*6.283)*.04*mv;c[17]+=b*-.018*mv;c[20]+=b*.05*mv;c[6]+=b*.03}}
  else{c[1]+=br*.006;c[17]+=br*.008;c[3]+=br*.012;c[7]+=Math.sin(t*.55+this.seed*3)*.22*(this.look??1)}
  if(this.pose=='skulder'&&mv>.01){c[23]+=-Math.sin(this.ph*6.283)*.2*mv;c[22]+=.03*mv}
  if(this.pose=='hjaelp'){c[27]+=Math.sin(t*7+this.seed)*.075;c[26]+=Math.cos(t*7+this.seed)*.04;c[23]+=Math.sin(t*7+this.seed+2.2)*.075;c[3]+=Math.sin(t*3.5+this.seed)*.03}
  if(this.pose=='saaret'){c[3]+=Math.sin(t*2.3+this.seed)*.045;c[6]+=Math.sin(t*1.1+this.seed)*.12;c[7]+=Math.sin(t*.8+this.seed)*.25;c[13]+=Math.max(0,Math.sin(t*1.25+this.seed))*.13;c[12]+=Math.max(0,Math.cos(t*1.25+this.seed))*.03}
  if(this.pose=='jubel'){const j=Math.abs(Math.sin(t*6+this.seed));c[1]+=j*.12;c[9]+=j*.12;c[12]+=j*.12;c[22]+=Math.sin(t*12)*.04}
  if(this.pose=='ryge'){const k=.5+.5*Math.sin(t*1.6+this.seed);c[22]-=.55*(k>.45?1:k/.45);c[21]+=.2*(k>.45?1:k/.45)}
  if(this.pose=='vaerm'){c[23]+=Math.sin(t*13)*.035;c[27]-=Math.sin(t*13)*.035;const j=Math.sin(t*5);c[9]+=Math.max(0,j)*.07;c[12]+=Math.max(0,-j)*.07;c[1]+=Math.abs(j)*.012}
  if(this.pose=='kig')c[4]+=Math.sin(t*.9+this.seed)*.4;
  if(this.duk>.01){const k=this.duk;c[1]-=.13*k;c[3]+=.22*k;c[6]+=.35*k;this.duk*=.93}
  if(this.pose=='vink'){c[21]+=Math.sin(t*9)*.08;c[23]+=Math.sin(t*9)*.16}
  c[18]-=this.rec*.075;c[20]+=this.rec*.045;c[3]-=this.rec*.05;
  if(this.act&&this.act.k=='lad'){const u=(t-this.act.t)/this.act.d,k=u>0&&u<1?Math.min(1,u*6)*Math.min(1,(1-u)*6):0;c[20]+=.34*k;c[19]+=.4*k;c[17]-=.13*k;c[6]+=.3*k}const g=this.g;const y=S.h(this.x,this.z)+this.y;g.position.set(this.x,y,this.z);g.rotation.set(0,Math.PI-this.a*Math.PI/180,0);
  const hip=V(c[0],c[1],c[2]);const q=new T.Quaternion().setFromEuler(new T.Euler(c[3],c[4],c[5],'XYZ'));this.t.position.copy(hip).add(V(0,.05,0).applyQuaternion(q));this.t.quaternion.copy(q);
  const up=v=>v.applyQuaternion(q).add(this.t.position);const chest=up(V(0,.36,0));
  const hq=new T.Quaternion().setFromEuler(new T.Euler(c[3]*.55+c[6],c[4]*.2+c[7],c[5]*.5,'XYZ'));this.h.position.copy(up(V(0,.6,.015)).add(V(0,.09,.02).applyQuaternion(hq)));this.h.quaternion.copy(hq);
  const ly=Math.min(1,Math.abs(c[3])/1.3),lay=ly>.7?1:0;
  for(const[i,L,s]of[[0,this.L,1],[1,this.Rr,-1]]){const a=hip.clone().add(V(s*.09,-.03,0).applyQuaternion(q));const f=V(c[8+i*3],c[9+i*3],c[10+i*3]);const o=ik(a,f,.43,.42,V(s*(.12+lay*1.2),lay*.12,1-lay*.75),{});seg(L[0],a,o.k);seg(L[1],o.k,o.e);const F=this.F[i];F.position.copy(o.e);F.rotation.set(c[14+i],s*.14,0,'YXZ')}
  // gun
  const w=this.w;w.position.copy(chest).add(V(c[16],c[17],c[18]));w.rotation.set(-c[20],c[19],0,'YXZ');w.updateMatrix();const G=v=>v.clone().applyMatrix4(w.matrix);
  const hr=G(w.userData.hr).lerp(V(c[25],c[26],c[27]),c[28]),hl=G(w.userData.hl).lerp(V(c[21],c[22],c[23]),c[24]);
  if(this.act){const a=this.act,u=(t-a.t)/a.d;if(u>=1||u<0)this.act=null;else{const e=(p,q)=>{const k=Math.max(0,Math.min(1,(u-p)/(q-p)));return k*k*(3-2*k)};if(a.k=='bolt'){const H=G(V(-.07,.06,.2-.15*(e(.3,.5)-e(.52,.72)))),k=e(0,.22)*(1-e(.8,1));hr.lerp(H,k)}
   else if(a.k=='peg'){hl.lerp(up(V(.16,.52,.62)),e(0,.22)*(1-e(.72,1)))}
   else{const pouch=up(V(.16,.05,.2)),mag=G(V(0,-.17+.07*e(.55,.68),.31)),k=e(0,.16)*(1-e(.84,1));const H=mag.clone().lerp(pouch,e(.16,.32)*(1-e(.4,.56)));hl.lerp(H,k)}}}
  for(const[i,tg,s]of[[0,hl,1],[1,hr,-1]]){const a=up(V(s*.195,.43,0));const o=ik(a,tg,.29,.27,V(s*.75,-.8,-.35-lay*.2),{});seg(this.A[i][0],a,o.k);seg(this.A[i][1],o.k,o.e);const H=this.H[i];H.position.copy(o.e);H.quaternion.setFromUnitVectors(DN,o.e.clone().sub(o.k).normalize())}
  if(this.nade.visible)this.nade.position.copy(this.H[1].position).add(V(0,.05,0));
  if(this.ant)this.ant.rotation.z=Math.sin(t*5+this.seed)*.05+(mv?Math.sin(this.ph*12)*.09:0);
  g.updateMatrixWorld(true);this.muz=V(0,0,w.userData.mz).applyMatrix4(w.matrixWorld);this.top=V(0,.3,0).applyMatrix4(this.h.matrixWorld);this.ej=V(-.05,.04,.25).applyMatrix4(w.matrixWorld);return this}
 step(dt,t){const tgt=POSE[this.pose],k=1-Math.exp(-dt*(this.kr||9));for(let i=0;i<tgt.length;i++)this.cur[i]+=(tgt[i]-this.cur[i])*k;this.rec*=Math.exp(-dt*16);
  if(this.moving)this.ph+=this.sp*dt/((this.gait=='run'?2.5:this.gait=='crawl'?.9:1.5)*(this.o.s||1.28)/1.28);
  this.mv=(this.mv||0)+((this.moving?1:0)-(this.mv||0))*(1-Math.exp(-dt*10));if(!this.moving&&this.mv<.03)this.mv=0;
  if(this.face!=null){let d=((this.face-this.a+540)%360)-180;this.a+=d*(1-Math.exp(-dt*(this.tr||8)))}this.apply(t)}
 finish(){finishSoldier(this)}
}
// ---------- samler alle dele til én SkinnedMesh pr. mand (1 tegnekald + kontur)
let atl;export const atlas=()=>atl||(atl=(()=>{const a=cloth().image,n=netT().image;const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,512,256);g.drawImage(a,0,0,250,256);g.drawImage(n,262,0,180,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t})());
const owMat=(o)=>{const m=new T.MeshBasicMaterial(o);m.onBeforeCompile=s=>{s.vertexShader='attribute float ow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normalize(normal)*ow;')};m.customProgramCacheKey=()=>'ow'+(o.side||0);return m};
export const outMat=owMat({color:OC,side:T.BackSide});
export function mergeGeo(list){let nv=0,ni=0;for(const l of list){nv+=l.g.attributes.position.count;ni+=l.g.index?l.g.index.count:l.g.attributes.position.count}
 const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),C=new Float32Array(nv*3),W=new Float32Array(nv),B=new Uint16Array(nv*4),Bw=new Float32Array(nv*4),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,i=0;const p=new T.Vector3(),nm=new T.Matrix3();
 for(const l of list){const a=l.g.attributes,n=a.position.count;nm.getNormalMatrix(l.m);const flip=l.m.determinant()<0;for(let k=0;k<n;k++){p.fromBufferAttribute(a.position,k).applyMatrix4(l.m);P.set([p.x,p.y,p.z],(v+k)*3);p.fromBufferAttribute(a.normal,k).applyMatrix3(nm).normalize();N.set([p.x,p.y,p.z],(v+k)*3);const uu=a.uv?a.uv.getX(k):0,vv=a.uv?a.uv.getY(k):0;const[x,y]=l.uv?l.uv(uu,vv):[uu,vv];U[(v+k)*2]=x;U[(v+k)*2+1]=y;C.set([l.c.r,l.c.g,l.c.b],(v+k)*3);W[v+k]=l.w||0;B[(v+k)*4]=l.b||0;Bw[(v+k)*4]=1}
  const c=l.g.index?l.g.index.count:n;for(let k=0;k<c;k+=3){const x=l.g.index?[l.g.index.getX(k),l.g.index.getX(k+1),l.g.index.getX(k+2)]:[k,k+1,k+2];I[i++]=v+x[0];I[i++]=v+x[flip?2:1];I[i++]=v+x[flip?1:2]}v+=n}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('ow',new T.BufferAttribute(W,1));if(list[0].b!=null){g.setAttribute('skinIndex',new T.BufferAttribute(B,4));g.setAttribute('skinWeight',new T.BufferAttribute(Bw,4))}g.setIndex(new T.BufferAttribute(I,1));return g}
const gc={};let ow1;const sms={};
const mandMat=de=>sms[de]||(sms[de]=(()=>{const m=new T.MeshLambertMaterial({vertexColors:true,map:atlas(),stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`vec3 nW=inverseTransformDirection(normal,viewMatrix);float op=nW.y*.5+.5;outgoingLight*=mix(.62,1.13,smoothstep(.12,.95,op));float kl=1.-max(0.,dot(normal,normalize(vViewPosition)));kl=kl*kl*kl;outgoingLight+=${de?'vec3(.50,.58,.72)':'vec3(.80,.92,.52)'}*kl*smoothstep(.25,.8,op)*.55;
#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'mand'+de;return m})());
const snavs=(g,de)=>{const p=g.attributes.position,c=g.attributes.color,b=g.attributes.skinIndex,m=new T.Color(de?0x4c4944:0x6b5232);for(let i=0;i<p.count;i++){const k=b.getX(i);let a=0;if(k==3||k==5)a=Math.max(0,Math.min(.62,(-.16-p.getY(i))*2.6));else if(k==6||k==7)a=p.getY(i)<-.03?.45:.12;if(a>0){a*=.6+.8*Math.abs(Math.sin(p.getX(i)*61+p.getZ(i)*47+k));a=Math.min(.75,a);c.setXYZ(i,c.getX(i)+(m.r-c.getX(i))*a,c.getY(i)+(m.g-c.getY(i))*a,c.getZ(i)+(m.b-c.getZ(i))*a)}}return g};
function finishSoldier(s){const key=[s.o.kit,s.o.role,s.o.w,s.o.v||0,s.o.kulde?1:0,s.o.varmt?1:0].join();const names=[s.t,s.h,s.L[0],s.L[1],s.Rr[0],s.Rr[1],s.F[0],s.F[1],s.A[0][0],s.A[0][1],s.A[1][0],s.A[1][1],s.H[0],s.H[1],s.w];const net=netT(),cl0=cloth();
 if(!gc[key]){const L=[];names.forEach((b,bi)=>{const inv=new T.Matrix4();const walk=(o,m)=>{if(o.isMesh)L.push({g:o.geometry,m:m.clone(),b:bi,w:o.userData.w,c:o.material.color,uv:o.material.map==net?(u,v)=>[.53+.33*(u%1.0001),v]:o.material.map==cl0?(u,v)=>[.01+.46*Math.min(1,u),v]:()=>[.95,.5]});for(const c of o.children){c.updateMatrix();walk(c,m.clone().multiply(c.matrix))}};walk(b,inv)});gc[key]=snavs(mergeGeo(L),s.o.kit=='de'?1:0)}
 const bones=names.map(b=>{const o=new T.Object3D();s.g.add(o);s.g.remove(b);return o});const m=names[14].userData;bones[14].userData=m;
 s.t=bones[0];s.h=bones[1];s.L=[bones[2],bones[3]];s.Rr=[bones[4],bones[5]];s.F=[bones[6],bones[7]];s.A=[[bones[8],bones[9]],[bones[10],bones[11]]];s.H=[bones[12],bones[13]];s.w=bones[14];
 const sm=mandMat(s.o.kit=='de'?1:0);outMat.stencilWrite=true;outMat.stencilRef=0;outMat.stencilZPass=T.KeepStencilOp;const so=s.o.kit=='de'?outMat:(ow1||(ow1=owMat({color:OC,side:T.BackSide,stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp})));const sk=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()));const I=new T.Matrix4();
 const mkS=(mat,sh)=>{const q=new T.SkinnedMesh(gc[key],mat);q.bindMode='detached';q.bind(sk,I);q.frustumCulled=false;q.castShadow=sh;q.receiveShadow=sh;S.scene.add(q);return q};
 s.M=[mkS(sm,true),mkS(so,false)];if(s.o.kit!='de'){s.xm=s.xm||new T.MeshBasicMaterial({color:s.o.xc||0x9be37a,transparent:true,opacity:.42,depthFunc:T.GreaterDepth,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc});const x=mkS(s.xm,false);x.renderOrder=5;s.M.push(x)}
 S.scene.remove(s.nade);S.scene.add(s.g);s.g.traverse(o=>{if(o.isMesh&&o!==s.nade){}});s.show=v=>{for(const q of s.M)q.visible=v};s.kill=()=>{for(const q of s.M)S.scene.remove(q);S.scene.remove(s.g);sk.dispose()}}
