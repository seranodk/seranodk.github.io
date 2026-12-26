import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export {T};
let sd=7; export const seed=s=>sd=s; export const R=(a=0,b=1)=>{sd=(sd*1664525+1013904223)>>>0;return a+(b-a)*sd/4294967296};
export const V=(x,y,z)=>new T.Vector3(x,y,z);
// noise
const P=new Float32Array(65536);{let q=99;for(let i=0;i<65536;i++){q=(q*1664525+1013904223)>>>0;P[i]=q/4294967296}}
export function N(x,y){const X=Math.floor(x),Y=Math.floor(y);let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=((Y&255)<<8),b=(((Y+1)&255)<<8),c=X&255,d=(X+1)&255;return (P[a+c]*(1-u)+P[a+d]*u)*(1-v)+(P[b+c]*(1-u)+P[b+d]*u)*v}
export const F=(x,y)=>N(x,y)*.5+N(x*2.1+9,y*2.1)*.27+N(x*4.3,y*4.3+5)*.15+N(x*8.7,y*8.7)*.08;
export const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const S={};
export function init(){S.scene=new T.Scene();S.labels=[];S.obs=[];S.craters=[];S.h=(x,z)=>{let y=(F(x*.18+40,z*.18+40)-.5)*.5;for(const c of S.craters){const d=Math.hypot(x-c.x,z-c.z)/c.r;if(d<1.7){const b=Math.max(0,1-d*d);y+=c.r*.44*(c.k||1)*(-b*(2-b)*.8+.42*(.75+.5*N(x*2.6,z*2.6))*Math.exp(-((d-1.08)**2)*17))}}return y+(S.extra?S.extra(x,z):0)}}
// outline
const OL=new T.MeshBasicMaterial({color:0x0b0c08,side:T.BackSide});
const mkOL=w=>{const m=OL.clone();m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed+=normalize(normal)*${w.toFixed(4)};`)};m.customProgramCacheKey=()=>'o'+w;return m};
const ol={};const O=w=>ol[w]||(ol[w]=mkOL(w));
const mats={};
export const M=(c,o={})=>{const k=c+JSON.stringify(Object.keys(o).map(k=>k=='map'||k=='bumpMap'?k+o[k].uuid:k+o[k]));return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:c,roughness:.92,...o}))};
export function add(g,geo,mat,w=.018,p=S.scene){const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;if(w){const o=new T.Mesh(geo,O(w));m.add(o)}g&&g(m);p.add(m);return m}
export function limb(p,a,b,r,mat,w=.014,r2){const d=b.clone().sub(a),L=d.length();const geo=r2?new T.CylinderGeometry(r2,r,L,12):new T.CapsuleGeometry(r,L,3,9);return add(m=>{m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())},geo,mat,w,p)}
export function box(p,w,h,d,x,y,z,mat,o=.018,r=.03,rot){return add(m=>{m.position.set(x,y,z);if(rot)m.rotation.set(...rot)},new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/2.1,h/2.1,d/2.1)),mat,o,p)}
// canvas textures
export function tex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t}
const cloth=()=>S.cl||(S.cl=tex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<1500;i++){const v=R(150,255)|0;g.fillStyle=`rgba(${v},${v},${v-10},.35)`;g.fillRect(R(0,w),R(0,h),R(1,9),R(1,4))}}));
const KIT={us:{c:0x8d8560,p:0x857b58,h:0x5d6242,k:0x6d6a46,b:0x4a3524,w:0xa79c70},usw:{c:0x837d63,p:0x77715a,h:0xc9ccc8,k:0x6d6a50,b:0x3f3026,w:0x9a9270},de:{c:0x66716a,p:0x5b655f,h:0x434b46,k:0x4e4a3c,b:0x23211e,w:0x2f2a24},dew:{c:0xd3d6d4,p:0xc4c8c8,h:0xd8dbd8,k:0x6a6655,b:0x2a2826,w:0x3a352c}};
const lathe=(pts,sx)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),22);
// ground
// props
const leaf=()=>S.lf||(S.lf=tex(256,256,(g,w,h)=>{g.fillStyle='#b0b0b0';g.fillRect(0,0,w,h);for(let i=0;i<1500;i++){const v=R(150,255)|0;g.fillStyle=`rgba(${v},${v},${(v*.88)|0},.75)`;g.beginPath();g.ellipse(R(0,w),R(0,h),R(3,7),R(1.5,3.5),R(0,3),0,7);g.fill()}}));
export function rocks(x,z,n,sp,c=0x8a8474,s=.2){for(let i=0;i<n;i++){const X=x+R(-sp,sp),Z=z+R(-sp,sp),q=s*R(.35,1);const g=new T.DodecahedronGeometry(q,1);add(m=>{m.position.set(X,S.h(X,Z)+q*.3,Z);m.rotation.set(R(0,6),R(0,6),0);m.scale.y=.7},g,M(new T.Color(c).multiplyScalar(R(.8,1.15)).getHex()),.014)}}
export function wall(P,h=.95,c=0x9b9280){for(let i=0;i<P.length-1;i++){const[a,b]=P[i],[e,d]=P[i+1];S.obs.push([a,b,e,d]);const L=Math.hypot(e-a,d-b),an=Math.atan2(d-b,e-a);const rows=4;for(let r=0;r<rows;r++){let t=r%2?-.1:0;while(t<L){const w=R(.3,.52),m=Math.min(t+w/2,L);const X=a+(e-a)*m/L,Z=b+(d-b)*m/L;box(S.scene,w*.98,h/rows*1.02,.42-r*.03,X,S.h(X,Z)+h/rows*(r+.42),Z,M(new T.Color(c).multiplyScalar(R(.78,1.12)).getHex()),.012,.06,[0,-an,R(-.03,.03)]);t+=w}}}}
export function sandbags(x,z,r,a0,a1,rows=3){const c=0xb09b6c;a0*=Math.PI/180;a1*=Math.PI/180;for(let k=0;k<rows;k++){const n=Math.round((a1-a0)*r/.5);for(let i=0;i<=n-(k%2);i++){const t=a0+(a1-a0)*(i+(k%2)*.5)/n;const X=x+Math.sin(t)*r,Z=z-Math.cos(t)*r;const ta=V(Math.cos(t),0,Math.sin(t)).multiplyScalar(.15);const p=V(X,S.h(X,Z)+.12+k*.2,Z);const m=limb(S.scene,p.clone().sub(ta),p.clone().add(ta),.135,M(new T.Color(c).multiplyScalar(R(.82,1.1)).getHex(),{map:cloth()}),.014);m.scale.z=1.15}}}
export function wire(x0,z0,x1,z1){const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/1.6);const st=M(0x5b534b,{metalness:.3,roughness:.6});for(let i=0;i<=n;i++){const X=x0+(x1-x0)*i/n,Z=z0+(z1-z0)*i/n,y=S.h(X,Z);limb(S.scene,V(X-.25,y,Z-.25),V(X+.2,y+.85,Z+.2),.035,M(0x5a4632),.012);limb(S.scene,V(X+.25,y,Z+.25),V(X-.2,y+.85,Z-.2),.035,M(0x5a4632),.012)}const pts=[];const T1=L/.42;for(let i=0;i<=T1*14;i++){const t=i/(T1*14),a=i/14*6.283;const X=x0+(x1-x0)*t,Z=z0+(z1-z0)*t;const ux=-(z1-z0)/L,uz=(x1-x0)/L;pts.push(V(X+ux*Math.cos(a)*.36+R(-.02,.02),S.h(X,Z)+.42+Math.sin(a)*.36,Z+uz*Math.cos(a)*.36))}add(null,new T.TubeGeometry(new T.CatmullRomCurve3(pts),pts.length*2,.012,4),st,0)}
export function crate(x,z,a=0,s=.7,y=0){const m=M(0x7b6844);const g=new T.Group();g.position.set(x,S.h(x,z)+y,z);g.rotation.y=a;S.scene.add(g);S.obs.push({x,z,r:s*.5});box(g,s*1.4,s*.7,s*.8,0,s*.35,0,m,.018,.02);for(const e of[-.5,.5])box(g,.09,s*.76,s*.86,e*s,s*.35,0,M(0x5e4d30),.012,.01)}
export function hog(x,z,a,s=1){const st=M(0x6b4a38,{metalness:.3,roughness:.75}),y=S.h(x,z);S.obs.push({x,z,r:.25});const g=new T.Group();g.position.set(x,y+.52*s,z);g.rotation.y=a;g.scale.setScalar(s);S.scene.add(g);const u=.62;for(const d of[[u,u,u],[-u,u,u*.6],[u*.2,u,-u*1.1]]){const v=V(...d).normalize();const m=box(g,.17,2.1,.06,0,0,0,st,.014,.01);m.quaternion.setFromUnitVectors(V(0,1,0),v);const n=box(g,.06,2.1,.17,0,0,0,st,0,.01);n.quaternion.copy(m.quaternion)}}
export function fence(x0,z0,x1,z1){const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/1.5);const m=M(0x7f6a4c);for(let i=0;i<=n;i++){const X=x0+(x1-x0)*i/n,Z=z0+(z1-z0)*i/n;limb(S.scene,V(X,S.h(X,Z)-.1,Z),V(X+R(-.04,.04),S.h(X,Z)+1,Z),.06,m)}for(const y of[.42,.8])limb(S.scene,V(x0,S.h(x0,z0)+y,z0),V(x1,S.h(x1,z1)+y,z1),.04,m)}
export function light(o){const s=new T.DirectionalLight(o.c,o.i);s.position.set(...o.p).multiplyScalar(3);s.target.position.set(0,0,-4);s.position.add(s.target.position);s.castShadow=true;s.shadow.mapSize.set(4096,4096);const c=s.shadow.camera;c.left=-16;c.right=16;c.top=20;c.bottom=-20;c.near=1;c.far=110;s.shadow.bias=-.0006;s.shadow.normalBias=.03;s.shadow.radius=2.5;S.scene.add(s,s.target,new T.HemisphereLight(o.sky,o.gr,o.h))}
