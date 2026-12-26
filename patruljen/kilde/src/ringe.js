// ringe, ruter og granatmærker, der ligger på jorden under fødderne på mændene
import {T,S,V} from './lib.js';import {L} from './level.js';
const VS='varying vec2 vu;void main(){vu=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',FS=`varying vec2 vu;uniform vec3 col;uniform float kind,pr,t;
void main(){float r=length(vu),a=atan(vu.x,vu.y),w=fwidth(r)*1.1;vec3 c=col,dk=vec3(.06,.05,.03);float al=0.;
 if(kind<.5){al=.16;float b=smoothstep(.76-w,.76,r)*(1.-smoothstep(.93,.93+w,r)),e=smoothstep(.70-w,.70,r);al=mix(al,.6,e);c=mix(c,dk,e);c=mix(c,col,b);al=mix(al,1.,b);}
 else if(kind<1.5){float k=abs(fract(a/1.5708+.5)-.5);float b=smoothstep(.62-w,.62,r)*(1.-smoothstep(.78,.78+w,r)),tk=step(k*r,.055)*step(.44,r);float o=smoothstep(.56-w,.56,r)*(1.-smoothstep(.84,.84+w,r));float to=step(k*r,.09)*step(.40,r);al=max(max(o*.55,to*.55),.14*step(r,.8));c=mix(c,dk,max(o,to));float f=max(b,tk*step(r,.97));c=mix(c,col,f);al=mix(al,1.,f);}
 else{float s=step(.5,fract((vu.x+vu.y)*3.2-t*.7));al=.30+.16*s;float q=1.-pr;float in1=step(r,pr);al=mix(al,.62,in1);c=mix(c,vec3(1.,.93,.75),in1*.18);float bl=.5+.5*sin(t*(9.+pr*16.));
  float b=smoothstep(.87-w,.87,r);c=mix(c,mix(col,vec3(1.),bl*.85),b);al=mix(al,1.,b);float e=max(smoothstep(.83-w,.83,r)*(1.-smoothstep(.87,.87+w,r)),smoothstep(.965-w,.965,r));c=mix(c,dk,e);al=mix(al,.9,e);float l=smoothstep(.028+w,.028,abs(r-pr));c=mix(c,vec3(1.),l);al=mix(al,1.,l);}
 al*=1.-smoothstep(1.-w,1.,r);if(al<.01)discard;gl_FragColor=vec4(c,al);}`;
const N=36,K=4,HY=(x,z)=>Math.max(S.h(x,z),L.depth(x,z)>.05?-.36:-9)+(L.wheat(x,z)?.8:.1);
class Ring{constructor(){const p=[],u=[],ix=[];for(let k=0;k<=K;k++)for(let i=0;i<=N;i++){const a=i/N*6.28318,q=k/K;p.push(0,0,0);u.push(Math.sin(a)*q,Math.cos(a)*q)}for(let k=0;k<K;k++)for(let i=0;i<N;i++){const a=k*(N+1)+i;ix.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}
  const g=this.g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);this.u={col:{value:new T.Vector3()},kind:{value:0},pr:{value:0},t:{value:0}};
  this.m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:this.u,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));this.m.frustumCulled=false;this.m.renderOrder=2}
 put(x,z,r,c,kind,pr,t){const U=this.u;U.kind.value=kind;U.pr.value=pr;U.t.value=t;if(c!==this.c){this.c=c;const v=parseInt(c.slice(1),16);U.col.value.set((v>>16)/255,(v>>8&255)/255,(v&255)/255)}
  if(Math.abs(x-this.x)>.004||Math.abs(z-this.z)>.004||r!==this.r||this.x==null){this.x=x;this.z=z;this.r=r;const p=this.g.attributes.position,uv=this.g.attributes.uv;const y0=HY(x,z),mx=r>2?.85:.4;for(let i=0;i<p.count;i++){const X=x+uv.getX(i)*r,Z=z-uv.getY(i)*r;let y=HY(X,Z);if(Math.abs(y-y0)>mx)y=y0;p.setXYZ(i,X,y,Z)}p.needsUpdate=true}this.m.visible=true}}
let P=[],n=0,dash,dn=0;const MAXD=420,mt=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=V(1,1,1),col=new T.Color();
export function ringeInit(){P=[];n=0;const g=new T.PlaneGeometry(.11,.27);g.rotateX(-Math.PI/2);dash=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),MAXD);dash.setColorAt(0,col.set(1));dash.frustumCulled=false;dash.count=0;S.scene.add(dash)}
export function ringeStart(){n=0;dn=0}
export function ring(x,z,r,c,kind=0,pr=0,t=0){let q=P[n];if(!q){q=P[n]=new Ring();S.scene.add(q.m)}n++;q.put(x,z,r,c,kind,pr,t)}
export function rute(x,z,path,c){if(!dash)return;let px=x,pz=z,left=.55;col.set(c);for(const w of path){let dx=w[0]-px,dz=w[1]-pz,d=Math.hypot(dx,dz);while(d>=left&&dn<MAXD-1){px+=dx/d*left;pz+=dz/d*left;q.setFromEuler(e.set(0,-Math.atan2(dx,-dz),0));mt.compose(V(px,HY(px,pz)+.03,pz),q,one);dash.setMatrixAt(dn,mt);dash.setColorAt(dn,col);dn++;dx=w[0]-px;dz=w[1]-pz;d=Math.hypot(dx,dz);left=.46}left-=d;px=w[0];pz=w[1]}}
export function ringeSlut(){for(let i=n;i<P.length;i++)P[i].m.visible=false;if(dash){dash.count=dn;dash.instanceMatrix.needsUpdate=true;if(dash.instanceColor)dash.instanceColor.needsUpdate=true}}
