import * as T from './motor.js';
import {A, LAY, CARS, BIN} from './data.js';
const VERSION='0.1';
const $=i=>document.getElementById(i), clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, PI=Math.PI, TAU=PI*2, ang=a=>{a=(a+PI)%TAU;return a<0?a+PI:a-PI};
const store={get(k,d){try{const v=localStorage.getItem('fjernstyret_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('fjernstyret_'+k,JSON.stringify(v))}catch(e){}}};
$('v').textContent='v'+VERSION;
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};

/* ───────── Bane: midterlinje, højder og faste forhindringer (x,y er gulvet, z er op) ───────── */
const PA=LAY.path,NP=PA.length,HW=LAY.hw,TAN=[],CUR=[],VT=[];
for(let i=0;i<NP;i++){const a=PA[(i+NP-1)%NP],b=PA[(i+1)%NP];TAN.push(Math.atan2(b[1]-a[1],b[0]-a[0]))}
for(let i=0;i<NP;i++)CUR.push(ang(TAN[(i+2)%NP]-TAN[(i+NP-2)%NP])/4);
const GRIP=60,VMAX=27;
for(let i=0;i<NP;i++)VT.push(Math.min(40,Math.sqrt(GRIP*.86/Math.max(.004,Math.abs(CUR[i])))));
for(let k=0;k<2;k++)for(let i=NP-1;i>=0;i--)VT[i]=Math.min(VT[i],Math.sqrt(VT[(i+1)%NP]**2+2*26));
const [RX,RY]=LAY.room;
function H(x,y){
  let h=0;const g=LAY.rug,dx=g[2]-Math.abs(x-g[0]),dy=g[3]-Math.abs(y-g[1]);
  if(dx>0&&dy>0)h=g[4]*Math.min(1,Math.min(dx,dy)/.3);
  for(const r of LAY.ramps)if(x>=r.x0&&x<r.x1&&Math.abs(y-r.y)<r.w/2)h=Math.max(h,r.h0+(r.h1-r.h0)*(x-r.x0)/(r.x1-r.x0));
  for(const p of LAY.pencils){const d=Math.abs(x-p[0]);if(d<.5&&Math.abs(y-p[1])<p[2])h=Math.max(h,.2*(1+Math.cos(d/.5*PI)))}
  return h}
const near=(x,y,i0,lo,hi)=>{let bi=i0,bd=1e9;for(let k=lo;k<=hi;k++){const i=(i0+k+NP*4)%NP,p=PA[i],d=(p[0]-x)**2+(p[1]-y)**2;if(d<bd){bd=d;bi=i}}return[bi,Math.sqrt(bd)]};
const side=(x,y,i)=>-(x-PA[i][0])*Math.sin(TAN[i])+(y-PA[i][1])*Math.cos(TAN[i]);

/* ───────── Motor, lys og materialer ───────── */
const cv=$('c'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
T.Object3D.DEFAULT_UP.set(0,0,1);
const S=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.15,220);cam.up.set(0,0,1);S.background=new T.Color(0x0c0a0a);
const sun=new T.DirectionalLight(0xffe2b8,1.9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:60});sun.shadow.bias=-.0012;sun.shadow.normalBias=.04;sun.shadow.radius=2.5;S.add(sun,sun.target);
S.add(new T.HemisphereLight(0xffe8cc,0x6b3f20,.35));
let Q=store.get('q',0);const PR=[2,1.5,1.15,.9];
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const blobUrl=(k,t)=>URL.createObjectURL(new Blob([bytes(A[k])],{type:t}));
let loaded=0;const NL=16,tick=()=>{$('lb').style.width=6+94*(++loaded/NL)+'%'};
async function tex(k,srgb=true,o={}){const im=new Image();im.src=blobUrl(k,'image/webp');await im.decode();const t=new T.Texture(im);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=o.an||4;if(o.rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;tick();return Object.assign(t,{im})}

// Spejling i lakgulvet: rummet tegnes én gang mere set nedefra
const refl={rt:new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cam:new T.PerspectiveCamera(),m:{value:new T.Matrix4()},on:{value:1},hide:[]};
function renderRefl(){
  const c=refl.cam,p=cam.position,d=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),u=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);
  c.position.set(p.x,p.y,-p.z);c.up.set(u.x,u.y,-u.z);c.lookAt(p.x+d.x,p.y+d.y,-p.z-d.z);c.projectionMatrix.copy(cam.projectionMatrix);c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);c.updateMatrixWorld();
  refl.m.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  for(const o of refl.hide){o._v=o.visible;o.visible=false}
  const au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(refl.rt);R.clear();R.render(S,c);R.setRenderTarget(null);R.shadowMap.autoUpdate=au;
  for(const o of refl.hide)o.visible=o._v}

// Fast scene: lyset er bagt på forhånd, kun bilernes skygger beregnes løbende
const LMS='2.6',lmU={value:null};
function baked(p,mode){const m=new T.MeshLambertMaterial(p);m.onBeforeCompile=s=>{
  s.uniforms.lm=lmU;s.uniforms.rt={value:refl.rt.texture};s.uniforms.rm=refl.m;s.uniforms.ron=refl.on;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec4 vR;uniform mat4 rm;').replace('#include <fog_vertex>','vec4 ww=modelMatrix*vec4(transformed,1.);vW=ww.xyz;vR=rm*ww;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec4 vR;uniform sampler2D lm,rt;uniform float ron;').replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
  .replace('#include <opaque_fragment>',`
  float sh=mix(.42,1.,getShadowMask());vec3 col=diffuseColor.rgb;
  ${mode!='own'?`vec3 L=texture2D(lm,vec2(vW.x/104.+.5,vW.y/76.+.5)).rgb;L=pow(L,vec3(2.2))*${LMS};col*=L*1.5;`:''}
  col*=sh;
  ${mode=='floor'?`vec3 V=normalize(cameraPosition-vW);float f=.06+.6*pow(1.-max(V.z,0.),4.);float g=dot(diffuseColor.rgb,vec3(.33));
  vec2 q=vR.xy/vR.w+vec2((g-.12)*.05,(g-.12)*.09);float bl=2.2+min(length(cameraPosition-vW)*.03,1.4);
  vec3 rr=(textureLod(rt,q,bl).rgb*2.+textureLod(rt,q+vec2(0.,.012),bl).rgb+textureLod(rt,q-vec2(0.,.012),bl).rgb)*.25;col+=min(rr,vec3(4.))*f*ron*(.75+g*1.6);`:''}
  outgoingLight=col;
  #include <opaque_fragment>`)};m.customProgramCacheKey=()=>mode;return m}
const add=(g,m,o={})=>{const e=new T.Mesh(g,m);Object.assign(e,o);S.add(e);return e};
function geo(d,buf=BIN8){const g=new T.BufferGeometry(),n=d.p[1]/3,p=new Float32Array(d.p[1]),q=new Uint16Array(buf.buffer,d.p[0],d.p[1]);for(let i=0;i<p.length;i++)p[i]=q[i]/65535*d.sc+d.lo[i%3];
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf.buffer,d.n[0],d.n[1]),4,true));
  if(d.c)g.setAttribute('color',new T.BufferAttribute(new Uint8Array(buf.buffer,d.c[0],d.c[1]),4,true));if(d.r)g.setAttribute('rme',new T.BufferAttribute(new Uint8Array(buf.buffer,d.r[0],d.r[1]),4,true));
  if(d.uv)g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(buf.buffer,d.uv[0],d.uv[1]),2,true));
  g.setIndex(new T.BufferAttribute(new(d.n32?Uint32Array:Uint16Array)(buf.buffer,d.i[0],d.i[1]),1));g.computeBoundingSphere();return g}
let BIN8;
function partMat(){const m=new T.MeshStandardMaterial({vertexColors:true});m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 rme;varying vec3 vK;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=rme.xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vK;').replace('#include <color_fragment>','diffuseColor.rgb*=pow(vColor.rgb,vec3(2.2));')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(vK.x,.06);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vK.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vK.z*5.;')};return m}

/* ───────── Rummet ───────── */
let LMC=null;const roomLum=(x,y)=>{if(!LMC)return .5;const i=(clamp((.5-y/76)*LMC.h|0,0,LMC.h-1)*LMC.w+clamp((x/104+.5)*LMC.w|0,0,LMC.w-1))*4;return Math.min(1.3,((LMC.d[i]+LMC.d[i+1]+LMC.d[i+2])/765)**2.2*2.6)};
let flames,glow1,glow2,fireLight,snow;const pick=[];
async function room(){
  const [pl,lm,pr,wa,br]=await Promise.all([tex('planks',true,{rep:1,an:8}),tex('floor',false),tex('props',true,{an:4}),tex('walls',true),tex('gren',true)]);
  lmU.value=lm;{const c=document.createElement('canvas');c.width=208;c.height=152;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(lm.im,0,0,208,152);LMC={w:208,h:152,d:x.getImageData(0,0,208,152).data}}
  // gulv: hver planke-række får sit eget stykke træ
  {const P=[],U=[],N=[],I=[];let y=-RY,k=0;while(y<RY){const r=(k*5+3)%8,o=rnd(),y1=Math.min(RY,y+1.7),b=P.length/3;for(const[x,yy,v]of[[-RX,y,0],[RX,y,0],[RX,y1,1],[-RX,y1,1]]){P.push(x,yy,0);N.push(0,0,1);U.push(x/28+o,(r+(v?.998:.002))/8)}I.push(b,b+1,b+2,b,b+2,b+3);y+=1.7;k++}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);const f=add(g,baked({map:pl},'floor'),{receiveShadow:true});refl.hide.push(f)}
  // møbler, bøger, gaver
  {const b=bytes(A.props_bin),d=JSON.parse(A.props_json),g=geo(d,b);add(g,baked({map:pr},'own'),{receiveShadow:true})}
  // vægge
  const wm=new T.MeshBasicMaterial({map:wa}),W=(a,b,v0,v1,u1)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,0,...b,0,...b,26,...a,26],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,v0,u1,v0,u1,v1,0,v1],2));g.setIndex([0,2,1,0,3,2]);wm.side=T.DoubleSide;add(g,wm)};
  W([RX,RY],[RX,-RY],.75,1,76/104);W([-RX,RY],[RX,RY],.5,.75,1);W([-RX,-RY],[-RX,RY],.25,.5,76/104);W([RX,-RY],[-RX,-RY],0,.25,1);
  add(new T.PlaneGeometry(104,76),new T.MeshBasicMaterial({color:0x6a5a48,side:T.DoubleSide}),{}).position.z=26;
  // loftslamper
  for(const[x,y,s]of[[-14,-14,9],[19,-14,9],[0,17,8]]){const l=add(new T.CylinderGeometry(s*.42,s*.5,1.6,40,1,true),new T.MeshBasicMaterial({color:new T.Color(1.9,1.45,.95),side:T.DoubleSide}));l.rotation.x=PI/2;l.position.set(x,y,22.6);const d=add(new T.CircleGeometry(s*.42,32),new T.MeshBasicMaterial({color:new T.Color(2.6,2.1,1.5),side:T.DoubleSide}));d.position.set(x,y,22.2);const w=add(new T.CylinderGeometry(.06,.06,3.4),new T.MeshBasicMaterial({color:0x222222}));w.rotation.x=PI/2;w.position.set(x,y,24.6)}
  // standerlampe
  {const l=add(new T.CylinderGeometry(1.4,2.4,3,32,1,true),new T.MeshBasicMaterial({color:new T.Color(1.9,1.25,.6),side:T.DoubleSide}));l.rotation.x=PI/2;l.position.set(-21,31.5,15.3)}
  // vindue med blå jule-aften og sne
  {const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#131d3f');g.addColorStop(.65,'#3a5590');g.addColorStop(1,'#8fa8d6');x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='#dfe9ff';for(let i=0;i<60;i++)x.fillRect(rnd()*256,rnd()*120,1.4,1.4);
   for(let i=0;i<9;i++){const X=i*32+rnd()*16,h=60+rnd()*70;x.fillStyle='#1b2a4c';for(let k=0;k<4;k++){x.beginPath();x.moveTo(X,226-h+k*h*.18);x.lineTo(X-10-k*6,226-h+(k+1.6)*h*.24);x.lineTo(X+10+k*6,226-h+(k+1.6)*h*.24);x.fill()}x.fillStyle='rgba(225,236,255,.75)';x.beginPath();x.moveTo(X,226-h);x.lineTo(X-7,226-h*.78);x.lineTo(X+7,226-h*.78);x.fill()}
   x.fillStyle='#d5e1f8';x.beginPath();x.moveTo(0,256);x.lineTo(0,222);x.quadraticCurveTo(128,196,256,226);x.lineTo(256,256);x.fill();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const p=add(new T.PlaneGeometry(14.4,16.4),new T.MeshBasicMaterial({map:t,color:new T.Color(1.3,1.3,1.35)}));p.rotation.x=PI/2;p.position.set(-34,RY-.12,14);
   const n=90,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=-41+rnd()*14;a[i*3+1]=RY-.2;a[i*3+2]=6.3+rnd()*15.4}snow=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(a,3)),new T.PointsMaterial({color:0xffffff,size:.16}));S.add(snow)}
  // juletræ
  {const [tx,ty]=[39.5,26],Ht=21,Rt=8,n=430,g=new T.PlaneGeometry(4.1,3.6,3,2);g.translate(1.95,0,0);{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,-.07*x*x+.05*x*3-.06*y*y)}g.computeVertexNormals()}
   const m=new T.MeshBasicMaterial({map:br,alphaTest:.42,side:T.DoubleSide}),im=new T.InstancedMesh(g,m,n),o=new T.Object3D(),c=new T.Color(),L=[[],[]],B=[];
   for(let i=0;i<n;i++){const t=(i/n)**.78,z=1.5+(Ht-1.6)*t,rad=Rt*(1-t)+.35,a=i*2.39996+rnd()*.3,s=Math.max(rad,.8)/3.5*(.9+rnd()*.25);o.position.set(tx,ty,z+.1*rad);o.rotation.set(0,0,0);o.rotation.order='ZYX';o.rotation.z=a;o.rotation.y=.30+rnd()*.2-t*.55;o.rotation.x=(rnd()-.5)*1.1;o.scale.set(s,s*1.05,s);o.updateMatrix();im.setMatrixAt(i,o.matrix);const v=.55+rnd()*.55+(Math.cos(a+2.3)*.18);im.setColorAt(i,c.setRGB(v*1.25,v*1.05,v*.8));
    const r=rad*(.82+rnd()*.16),X=tx+r*Math.cos(a+.1),Y=ty+r*Math.sin(a+.1),Z=z-.10*rad-.1;if(i%2==0)L[(i>>1)%2].push(X,Y,Z);else if(i%7==1)B.push([X,Y,Z-.35,.26+rnd()*.16])}
   S.add(im);const tr=add(new T.CylinderGeometry(.1,.45,Ht*.95,10),new T.MeshBasicMaterial({color:0x2a1a0e}));tr.rotation.x=PI/2;tr.position.set(tx,ty,Ht*.47);
   const gl=glowTex('255,196,110');const pm=()=>new T.PointsMaterial({map:gl,size:1.25,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:new T.Color(1.5,1.2,.8)});
   [glow1,glow2]=L.map(l=>{const p=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(l,3)),pm());S.add(p);return p});
   const bm=new T.InstancedMesh(new T.SphereGeometry(1,18,14),new T.MeshStandardMaterial({metalness:.85,roughness:.16}),B.length);B.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.rotation.set(0,0,0);o.scale.setScalar(b[3]);o.updateMatrix();bm.setMatrixAt(i,o.matrix);bm.setColorAt(i,c.set(['#d01a22','#e0a820','#d01a22','#e9e9f2'][i%4]))});S.add(bm);
   const sp=new T.Shape();for(let i=0;i<10;i++){const a=PI/2+i*PI/5,q=i%2?.42:1.05;sp[i?'lineTo':'moveTo'](q*Math.cos(a),q*Math.sin(a))}const sg=new T.ExtrudeGeometry(sp,{depth:.18,bevelSize:.1,bevelThickness:.12,bevelSegments:1});const st=add(sg,new T.MeshStandardMaterial({color:0xffcf5a,metalness:.7,roughness:.25,emissive:0xffa030,emissiveIntensity:.7}));st.rotation.set(PI/2,-2.3+PI/2,0,'ZXY');st.rotation.set(PI/2,0,0);st.position.set(tx,ty,Ht+.9);
   const hs=new T.Sprite(new T.SpriteMaterial({map:gl,blending:T.AdditiveBlending,depthWrite:false,color:new T.Color(.9,.7,.4)}));hs.scale.setScalar(6);hs.position.set(tx,ty,Ht+.9);S.add(hs);
   const hz=new T.Sprite(new T.SpriteMaterial({map:gl,blending:T.AdditiveBlending,depthWrite:false,color:new T.Color(.20,.13,.06)}));hz.scale.set(30,34,1);hz.position.set(tx-3,ty-3,10);S.add(hz)}
  // ild i pejsen
  {const g=new T.PlaneGeometry(6,5.6);flames=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 u;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(27.1,61.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){vec2 p=u;float q=n(vec2(p.x*5.,p.y*3.-t*2.6))*.6+n(vec2(p.x*11.,p.y*6.-t*4.3))*.4;float e=1.-abs(p.x-.5)*2.2;float f=q*1.25+e*.75-p.y*1.55-.35;f=smoothstep(0.,.6,f)*smoothstep(0.,.06,p.y);vec3 c=mix(vec3(1.6,.25,.02),vec3(2.6,1.5,.4),f);gl_FragColor=vec4(c*f,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});const m=add(g,flames);m.rotation.set(PI/2,PI/2,0,'XYZ');m.rotation.order='ZXY';m.rotation.set(PI/2,0,PI/2);m.position.set(-47.2,6,3.3);
   const s=new T.Sprite(new T.SpriteMaterial({map:glowTex('255,120,40'),blending:T.AdditiveBlending,depthWrite:false,color:new T.Color(.7,.4,.2)}));s.scale.setScalar(15);s.position.set(-46,6,3);S.add(s);fireLight=s}
  track()}
function glowTex(c){const e=document.createElement('canvas');e.width=e.height=64;const x=e.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,250,235,1)');g.addColorStop(.12,`rgba(${c},.95)`);g.addColorStop(.35,`rgba(${c},.28)`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;return t}
function ribbon(o0,o1,colf,step=1){const P=[],C=[],N=[],I=[];for(let i=0;i<=NP;i+=step){const k=i%NP,p=PA[k],s=-Math.sin(TAN[k]),c=Math.cos(TAN[k]),b=P.length/3,col=colf(k);for(const o of[o0,o1]){const x=p[0]+s*o,y=p[1]+c*o;P.push(x,y,H(x,y)+.035);N.push(0,0,1);C.push(...col)}if(i<NP&&col[3]!==0)I.push(b,b+2,b+1,b+1,b+2,b+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C.filter((_,i)=>1),C.length/(P.length/3)));g.setIndex(I);return g}
const tapeMat=()=>baked({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2},'tape');
function track(){
  const tp=[.80,.68,.16,1],rd=[.62,.03,.03,1],wh=[.85,.83,.78,1],kerb=k=>{let c=0;for(let j=-3;j<=3;j++)c=Math.max(c,Math.abs(CUR[(k+j+NP)%NP]));return c>.075};
  for(const s of[-1,1]){const m=add(ribbon(s*HW-.17,s*HW+.17,k=>kerb(k)?((k>>1)%2?rd:wh):tp),tapeMat(),{receiveShadow:true});refl.hide.push(m)}
  // startlinje
  {const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');for(let i=0;i<4;i++)for(let j=0;j<16;j++){x.fillStyle=(i+j)%2?'#15161a':'#ece8dd';x.fillRect(i*16,j*16,16,16)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=add(new T.PlaneGeometry(1.6,HW*2-.34),baked({map:t,polygonOffset:true,polygonOffsetFactor:-2},'tape2'),{receiveShadow:true});m.position.set(LAY.gate[0],LAY.gate[1],.02);refl.hide.push(m)}
  // pile før svingene
  {const sh=new T.Shape([[0,.0],[.9,1.1],[0,2.2],[-.7,2.2],[.2,1.1],[-.7,0]].map(p=>new T.Vector2(p[0],p[1]-1.1))),g=new T.ShapeGeometry(sh);{const n=g.attributes.position.count,c=new Float32Array(n*4);for(let i=0;i<n;i++)c.set([.80,.68,.16,1],i*4);g.setAttribute('color',new T.BufferAttribute(c,4))}
   const im=new T.InstancedMesh(g,tapeMat(),30),o=new T.Object3D();let n=0;for(const at of[34,106,170,214,262,330])for(let j=0;j<3;j++){const k=(at+j*2)%NP;o.position.set(PA[k][0],PA[k][1],H(...PA[k])+.06);o.rotation.z=TAN[k];o.updateMatrix();im.setMatrixAt(n++,o.matrix)}im.count=n;im.receiveShadow=true;S.add(im);refl.hide.push(im)}
  // batterier
  for(const[k,o]of[[26,1.6],[62,-1.7],[112,0],[160,1.8],[203,-1.5],[250,1.6],[300,-1.6]]){const g=new T.Group(),a=new T.Mesh(new T.CylinderGeometry(.42,.42,1.15,24),new T.MeshStandardMaterial({color:0x1c9e57,metalness:.35,roughness:.28,emissive:0x0d6b36,emissiveIntensity:.7})),b=new T.Mesh(new T.CylinderGeometry(.43,.43,.32,24),new T.MeshStandardMaterial({color:0xffc21a,metalness:.8,roughness:.25,emissive:0x805500,emissiveIntensity:.5})),c=new T.Mesh(new T.CylinderGeometry(.16,.16,.16,16),new T.MeshStandardMaterial({color:0xdddddd,metalness:1,roughness:.25}));a.position.y=-.1;b.position.y=.6;c.position.y=.83;for(const m of[a,b,c])m.castShadow=true;const t=new T.Group();t.add(a,b,c);t.rotation.set(PI/2-.35,0,0);g.add(t);
   const s=new T.Sprite(new T.SpriteMaterial({map:glowTex('90,255,150'),blending:T.AdditiveBlending,depthWrite:false,color:new T.Color(.35,.4,.35)}));s.scale.setScalar(3.6);g.add(s);const x=PA[k][0]-Math.sin(TAN[k])*o,y=PA[k][1]+Math.cos(TAN[k])*o;g.position.set(x,y,H(x,y)+1.25);S.add(g);pick.push({g,t,x,y,z:H(x,y),off:0,k,o})}
}

/* ───────── Biler: model ───────── */
const LIVN={red:'#e8261c',blue:'#1667e6',green:'#23b45a',yellow:'#ffc815',purple:'#7a3fd0',white:'#f4f5f7'},liv={};let ENV;
const gc={},gg=k=>gc[k]||(gc[k]=geo(CARS[k]));
function carModel(kind,lv){
  const d=CARS[kind],g=new T.Group(),pm=new T.MeshPhysicalMaterial({map:liv[lv],roughness:.34,clearcoat:1,clearcoatRoughness:.06,vertexColors:true}),qm=partMat();pm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=.35+.65*vColor.a;')};
  const M=(k,m,p=g,c=true)=>{const e=new T.Mesh(gg(k),m);e.castShadow=c;p.add(e);return e};
  M(kind+'_paint',pm);M(kind+'_parts',qm);const wm=CARS[kind+'_wing']&&new T.MeshStandardMaterial({color:LIVN[lv]||0xffffff,roughness:.3});if(wm)M(kind+'_wing',wm);const arms=[],shs=[],wh=[];
  for(let i=0;i<4;i++){const c=d.corn[i],a=M(`${kind}_arm${i}`,qm,g,false);a.position.set(...c.pivot);const s=M(`${kind}_shock${i}`,qm,g,false);s.position.set(...c.top);arms.push(a);shs.push(s)}
  d.wheels.forEach((w,i)=>{const sp=new T.Group(),e=M(d.wm[i],qm,sp);sp.position.set(...w);if(w[1]<0)sp.rotation.z=PI;g.add(sp);wh.push({g:sp,m:e,x:w[0],y:w[1],z:w[2],R:d.R[i],a:rnd()*6})});
  const bs=new T.Mesh(new T.PlaneGeometry(4.6,2.9),new T.MeshBasicMaterial({map:blobTex(),transparent:true,depthWrite:false,color:0,polygonOffset:true,polygonOffsetFactor:-3}));S.add(bs);refl.hide.push(bs);
  S.add(g);return{g,pm,qm,wm,arms,shs,wh,d,blob:bs}}
let _bt;function blobTex(){if(_bt)return _bt;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.55,'rgba(0,0,0,.42)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return _bt=new T.CanvasTexture(c)}
const _e=new T.Euler(),_v=new T.Vector3(),_w=new T.Vector3(),_q=new T.Quaternion(),Zp=new T.Vector3(0,0,1);
function pose(c,dt){const m=c.mod;m.g.position.set(c.x,c.y,c.z);m.g.rotation.set(c.roll,-c.pitch,c.yaw,'ZYX');
  m.wh.forEach((w,i)=>{const dz=clamp(c.comp[i],-.2,.27);w.dz=lerp(w.dz||0,dz,1-Math.exp(-dt*45));w.g.position.z=w.z+w.dz;const f=w.x>0;w.g.rotation.z=(w.y<0?PI:0)+(f?c.steer:0);const sl=(!f&&c.spinup)?14:0;w.a+=(c.vf+sl)*dt/w.R;w.m.rotation.y=w.a*(w.y<0?-1:1);
   const k=m.d.corn[i],s=w.y<0?-1:1;m.arms[i].rotation.x=s*Math.asin(clamp(w.dz/k.len,-.7,.7));_w.set(k.bot[0]-k.top[0],k.bot[1]-k.top[1],k.bot[2]-k.top[2]+w.dz*k.t);const L=_w.length();m.shs[i].quaternion.setFromUnitVectors(Zp,_w.divideScalar(L));m.shs[i].scale.z=L/k.sl});
  const h=H(c.x,c.y),a=c.z-h;m.blob.position.set(c.x,c.y,h+.045);m.blob.rotation.z=c.yaw;m.blob.material.opacity=clamp(1-a*.45,0,1);m.blob.scale.setScalar(1+Math.max(0,a)*.12);
  const l=roomLum(c.x,c.y);c.lum=lerp(c.lum??l,l,1-Math.exp(-dt*5));m.pm.envMapIntensity=.45+c.lum*.9;m.qm.envMapIntensity=.4+c.lum*.9;if(m.wm)m.wm.envMapIntensity=.4+c.lum*.9}

/* ───────── Biler: fysik ───────── */
const G0=34,KS=56,CS=5.2,S0=G0/(4*KS),DT=1/120;
const SPEC={buggy:{vm:VMAX,acc:27,wb:2.85,m:1,r:1.05},drift:{vm:VMAX*1.03,acc:24,wb:2.62,m:1,r:1.05},monster:{vm:VMAX*.97,acc:29,wb:2.95,m:1.7,r:1.3}};
function mkCar(kind,lv,name,ai){return{kind,name,ai,sp:SPEC[kind],mod:carModel(kind,lv),lv}}
function place(c,k,off){const i=(k+NP)%NP;Object.assign(c,{x:PA[i][0]-Math.sin(TAN[i])*off,y:PA[i][1]+Math.cos(TAN[i])*off,yaw:TAN[i],vx:0,vy:0,vz:0,w:0,pitch:0,roll:0,pr:0,rr:0,comp:[0,0,0,0],on:[1,1,1,1],steer:0,vf:0,vl:0,idx:i,air:0,offT:0,stuck:0,in:{s:0,g:0,b:0,t:0},spinup:0,hitT:0,slip:0});c.z=H(c.x,c.y)}
function boxHit(c,b,px,py,r){const co=Math.cos(b.r),si=Math.sin(b.r),dx=px-b.x,dy=py-b.y,lx=dx*co+dy*si,ly=-dx*si+dy*co,qx=clamp(lx,-b.hx,b.hx),qy=clamp(ly,-b.hy,b.hy);let nx=lx-qx,ny=ly-qy,d=Math.hypot(nx,ny);if(d>=r)return null;
  if(d<1e-4){const ex=b.hx-Math.abs(lx),ey=b.hy-Math.abs(ly);if(ex<ey){nx=Math.sign(lx)||1;ny=0;d=-ex}else{nx=0;ny=Math.sign(ly)||1;d=-ey}}else{nx/=d;ny/=d}return[nx*co-ny*si,nx*si+ny*co,r-d]}
function impact(c,nx,ny,pen,off,e=.32){c.x+=nx*pen;c.y+=ny*pen;const vn=c.vx*nx+c.vy*ny;if(vn<0){c.vx-=nx*vn*(1+e);c.vy-=ny*vn*(1+e);c.vx*=.985;c.vy*=.985;const fx=Math.cos(c.yaw),fy=Math.sin(c.yaw);c.w+=clamp((fx*ny-fy*nx)*off*-vn*.11,-3,3);c.rr+=(-fy*nx+fx*ny)*vn*-.06;if(-vn>3&&c.hitT<=0){c.hitT=.25;onHit(c,-vn)}}}
function step(c,dt){
  const I=c.in,sp=c.sp,fx=Math.cos(c.yaw),fy=Math.sin(c.yaw);c.hitT-=dt;
  let vf=c.vx*fx+c.vy*fy,vl=-c.vx*fy+c.vy*fx;
  // affjedring: fire hjul følger underlaget hver for sig
  let F=0,tp=0,tr=0,n=0;
  for(let i=0;i<4;i++){const w=c.mod.wh[i],wx=c.x+fx*w.x-fy*w.y,wy=c.y+fy*w.x+fx*w.y,g=H(wx,wy);let zc=c.z+c.pitch*w.x+c.roll*w.y;let q=g-zc;
    if(q>.75&&g>.3){q=.75;c.blk=[wx,wy]}
    const v=-(c.vz+c.pr*w.x+c.rr*w.y);c.comp[i]=q;if(q>-S0){let f=KS*(q+S0)+CS*v;if(q>.2)f+=520*(q-.2);if(f<0)f=0;f=Math.min(f,190);F+=f;tp+=f*w.x;tr+=f*w.y;c.on[i]=1;n++}else c.on[i]=0}
  const gr=n/4;c.gr=gr;
  c.vz+=(F-(n?G0:21))*dt;c.z+=c.vz*dt;
  // styring
  const st=I.s*lerp(.56,.20,clamp((Math.abs(vf)-4)/24,0,1));c.steer+=clamp(st-c.steer,-5*dt,5*dt);
  let ax=0,turbo=I.t&&c.en>0&&vf>-1;if(turbo){c.en=Math.max(0,c.en-(c.ai?20:27)*dt)}c.turbo=turbo;
  const vm=sp.vm*(c.skill||1)*(turbo?1.36:1),ac=sp.acc*(turbo?1.75:1);
  if(I.g||turbo)ax+=ac*clamp(1-vf/vm,-.5,1)*(vf<0?1.8:1);
  if(I.b)ax-=vf>.6?44:(vf>-8?18:0);
  if(!I.g&&!I.b&&!turbo)ax-=clamp(vf*1.1,-9,9);
  ax-=vf*.06;ax*=gr;c.spinup=I.g&&vf<9&&gr>0;
  const grip=GRIP*gr*(I.b&&Math.abs(c.steer)>.12&&vf>10?.62:1)*(turbo?.95:1);
  const wt=vf*Math.tan(c.steer)/sp.wb,wm=(GRIP*1.12)/Math.max(4,Math.abs(vf));
  c.w+=(clamp(wt,-wm,wm)-c.w)*(1-Math.exp(-dt*(gr>0?11:.4)));c.yaw=ang(c.yaw+c.w*dt);
  let al=clamp(-vl*14,-grip,grip);if(!gr)al=0;c.slip=Math.abs(vl)*gr;
  c.vx+=(fx*ax-fy*al)*dt;c.vy+=(fy*ax+fx*al)*dt;
  // krop: duver ved gas/bremse, krænger i sving
  c.pr+=(tp/1.75+ax*.115)*dt;c.rr+=(tr/.85+al*.085)*dt;
  if(gr<.3){const t=Math.atan2(c.vz,Math.max(8,vf))*.55+(I.b?-.12:I.g?.05:0);c.pr+=((t-c.pitch)*26-c.pr*5)*dt;c.rr+=(-c.roll*16-c.rr*4)*dt}else{c.pr-=c.pr*2.2*dt;c.rr-=c.rr*2.2*dt}
  c.pitch=clamp(c.pitch+c.pr*dt,-.75,.75);c.roll=clamp(c.roll+c.rr*dt,-.6,.6);
  const ox=c.x,oy=c.y;c.x+=c.vx*dt;c.y+=c.vy*dt;
  if(c.blk){const nx=ox-c.blk[0],ny=oy-c.blk[1],l=Math.hypot(nx,ny)||1;c.x=ox;c.y=oy;impact(c,nx/l,ny/l,.02,.5,.3);c.blk=null}
  // landing
  if(gr===0){c.air+=dt;c.vzf=c.vz}else if(c.air>0){if(c.air>.16)onLand(c,c.air,-(c.vzf||0));c.air=0}
  // vægge og møbler
  for(const o of[1.15,-1.15]){const px=()=>c.x+Math.cos(c.yaw)*o,py=()=>c.y+Math.sin(c.yaw)*o,r=sp.r;let p=px(),q=py();if(p>RX-r-.2)impact(c,-1,0,p-(RX-r-.2),o);if(p<-RX+r+.2)impact(c,1,0,-RX+r+.2-p,o);if(q>RY-r-.2)impact(c,0,-1,q-(RY-r-.2),o);if(q<-RY+r+.2)impact(c,0,1,-RY+r+.2-q,o);
    for(const b of LAY.box){if(c.z>b.h)continue;p=px();q=py();if(Math.abs(p-b.x)>b.hx+b.hy+2||Math.abs(q-b.y)>b.hx+b.hy+2)continue;const h=boxHit(c,b,p,q,r);if(h)impact(c,h[0],h[1],h[2],o)}}
  for(const s of[-1,1]){const p=c.x-LAY.gate[0],q=c.y-(LAY.gate[1]+s*4.6),d=Math.hypot(p,q);if(d<1.5&&c.z<4)impact(c,p/d,q/d,1.5-d,0)}
  c.vf=c.vx*Math.cos(c.yaw)+c.vy*Math.sin(c.yaw);c.vl=vl;c.spd=Math.hypot(c.vx,c.vy);
  // placering på banen
  const[i,d]=near(c.x,c.y,c.idx,-6,12);let di=i-c.idx;if(di<-NP/2){di+=NP}if(di>NP/2)di-=NP;if(d<9){c.idx=i;c.prog+=di}
  c.offT=d>7.2?c.offT+dt:0;c.stuck=(c.spd<1.2&&G.state==='race'&&(I.g||c.ai))?c.stuck+dt:0;if(c.offT>2.2||c.stuck>2.6)rescue(c)}
function rescue(c){const p=c.prog,e=c.en;let k=c.idx;while(LAY.ramps.some(r=>PA[(k+NP)%NP][0]>r.x0-7&&PA[(k+NP)%NP][0]<r.x1+1&&Math.abs(PA[(k+NP)%NP][1]-r.y)<3))k--;const d=k-c.idx;place(c,k,0);c.prog=p+d;c.en=e;c.z+=.5;c.vf=0;if(c===me)camSnap=1}
function pairs(){for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j];if(Math.abs(a.z-b.z)>1.4||Math.hypot(a.x-b.x,a.y-b.y)>5)continue;for(const p of[1.05,-1.05])for(const q of[1.05,-1.05]){const dx=b.x+Math.cos(b.yaw)*q-a.x-Math.cos(a.yaw)*p,dy=b.y+Math.sin(b.yaw)*q-a.y-Math.sin(a.yaw)*p,d=Math.hypot(dx,dy),r=a.sp.r+b.sp.r-.15;if(d<r&&d>.01){const nx=dx/d,ny=dy/d,ma=a.sp.m,mb=b.sp.m,t=ma+mb,pe=r-d;a.x-=nx*pe*mb/t;a.y-=ny*pe*mb/t;b.x+=nx*pe*ma/t;b.y+=ny*pe*ma/t;const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const J=-rv*1.35/t;a.vx-=nx*J*mb;a.vy-=ny*J*mb;b.vx+=nx*J*ma;b.vy+=ny*J*ma;a.w-=clamp(p*(Math.cos(a.yaw)*ny-Math.sin(a.yaw)*nx)*J*.09,-1,1);b.w+=clamp(q*(Math.cos(b.yaw)*ny-Math.sin(b.yaw)*nx)*J*.09,-1,1);if(-rv>4&&(a===me||b===me)&&me.hitT<=0){me.hitT=.25;snd('bump',Math.min(1,-rv/18));buzz()}}}}}}
function drive(c,dt){ // computerstyrede modstandere
  const la=4+Math.abs(c.vf)*.27,i=(c.idx+Math.round(la))%NP,i2=(c.idx+2)%NP;c.lt=(c.lt||0)-dt;if(c.lt<0){c.lt=1+Math.random()*2;c.lane=(Math.random()*2-1)*1.7}
  for(const o of cars)if(o!==c){const dx=o.x-c.x,dy=o.y-c.y,f=dx*Math.cos(c.yaw)+dy*Math.sin(c.yaw),s=-dx*Math.sin(c.yaw)+dy*Math.cos(c.yaw);if(f>1&&f<7&&Math.abs(s)<2)c.lane=clamp((c.lane||0)-Math.sign(s||1)*dt*6,-2.1,2.1)}
  c.ln=lerp(c.ln||0,c.lane||0,1-Math.exp(-dt*2));const cu=CUR[i],l=clamp(c.ln+clamp(cu*14,-1.4,1.4),-2.3,2.3),tx=PA[i][0]-Math.sin(TAN[i])*l,ty=PA[i][1]+Math.cos(TAN[i])*l,e=ang(Math.atan2(ty-c.y,tx-c.x)-c.yaw);
  c.in.s=clamp(e*3.2-c.w*.05,-1,1);let v=VT[i2]*(c.cs||.95);v=Math.min(v,VT[(c.idx+5)%NP]*1.05*(c.cs||.95));c.in.g=c.vf<v;c.in.b=c.vf>v+3.5;c.in.t=c.en>40&&VT[(c.idx+18)%NP]>30&&VT[i2]>30&&Math.abs(e)<.12&&!c.ai?.0:0;if(c.ai&&c.en>50&&VT[(c.idx+16)%NP]>32&&Math.abs(e)<.1)c.tu=.9;c.tu=(c.tu||0)-dt;c.in.t=c.tu>0}

/* ───────── Løse klodser (rigtig fysik) ───────── */
const CW=new T.World({gravity:new T.Vec3(0,0,-G0),allowSleep:true});CW.defaultContactMaterial.friction=.45;CW.defaultContactMaterial.restitution=.25;CW.solver.iterations=6;
const blocks=[],KB=[];
const cbox=(x,y,z,hx,hy,hz,r,m)=>{const b=new T.Body({mass:m,shape:new T.Box(new T.Vec3(hx,hy,hz))});b.position.set(x,y,z);b.quaternion.setFromAxisAngle(new T.Vec3(0,0,1),r);CW.addBody(b);return b};
function initBlocks(){
  {const b=new T.Body({mass:0,shape:new T.Plane()});CW.addBody(b)}
  for(const b of LAY.box)cbox(b.x,b.y,b.h/2,b.hx,b.hy,b.h/2,b.r,0);for(const s of[-1,1]){cbox(s*(RX+1),0,10,1,RY,10,0,0);cbox(0,s*(RY+1),10,RX,1,10,0,0)}
  {const r=LAY.ramps[1];cbox((r.x0+r.x1)/2,r.y,r.h1/2,(r.x1-r.x0)/2,r.w/2,r.h1/2,0,0)}
  const L='ABCDEKLMNRST',C=['#e23b3b','#2f7be0','#f2b01e','#35a853','#8a4fd0'],mats=[];
  for(let i=0;i<10;i++){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#e3bf88';x.fillRect(0,0,128,128);for(let k=0;k<26;k++){x.fillStyle=`rgba(150,95,45,${.05+rnd()*.1})`;x.fillRect(0,rnd()*128,128,1+rnd()*3)}x.fillStyle=C[i%5];x.beginPath();x.roundRect(13,13,102,102,10);x.fill();x.fillStyle='#fff7e0';x.font='800 84px Poppins,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(L[i],64,70);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;mats.push(new T.MeshStandardMaterial({map:t,roughness:.55}))}
  const g=new T.RoundedBoxGeometry(1.5,1.5,1.5,2,.09).rotateX(PI/2),P=[];
  const st=(k,o,n,h)=>{const i=k%NP;for(let j=0;j<n;j++)for(let z=0;z<(h[j]||1);z++)P.push([PA[i][0]-Math.sin(TAN[i])*o+Math.cos(TAN[i])*(j*1.62-(n-1)*.81),PA[i][1]+Math.cos(TAN[i])*o+Math.sin(TAN[i])*(j*1.62-(n-1)*.81),.78+z*1.52,TAN[i]+(rnd()-.5)*.12])};
  st(43,-5,3,[2,1,2]);st(68,-5,3,[1,2,1]);st(150,-5,3,[2,2,1]);st(170,-4.9,2,[1,2]);st(249,5,3,[1,2,1]);st(326,5,3,[2,1,1]);
  for(const p of[[2.4,-7.4],[2.4,-5.8],[2.4,-4.2]])P.push([p[0],p[1],.78,.1]);P.push([2.4,-6.6,2.3,.1],[2.4,-5,2.3,-.05]);
  P.forEach((p,i)=>{const m=new T.Mesh(g,mats[i%10]);m.castShadow=true;S.add(m);const b=cbox(p[0],p[1],p[2],.75,.75,.75,p[3],.35);b.allowSleep=true;b.sleepSpeedLimit=.4;b.sleepTimeLimit=.4;b.linearDamping=.12;b.angularDamping=.2;b.addEventListener('collide',e=>{const v=Math.abs(e.contact.getImpactVelocityAlongNormal());if(v>4){const d=Math.hypot(b.position.x-me.x,b.position.y-me.y);if(d<26&&G.t-(b.ls||-1)>.12){b.ls=G.t;snd(v>9?'klodser':rnd()<.5?'klods1':'klods2',clamp(v/16,.12,.9)*(1-d/28),.85+Math.random()*.4)}}});blocks.push({m,b,p})});
  for(const c of cars){const b=new T.Body({mass:0,type:T.Body.KINEMATIC,shape:new T.Box(new T.Vec3(1.85,1,.62))});CW.addBody(b);KB.push(b);b.addEventListener('collide',e=>{if(e.body.mass>0&&c.vx!==undefined){const now=G.t;if(now-(e.body['h'+c.name]||-9)>.3){e.body['h'+c.name]=now;c.vx*=.93;c.vy*=.93;if(c===me)buzz()}}})}
  resetBlocks()}
function resetBlocks(){for(const k of blocks){k.b.position.set(k.p[0],k.p[1],k.p[2]);k.b.quaternion.setFromAxisAngle(new T.Vec3(0,0,1),k.p[3]);k.b.velocity.setZero();k.b.angularVelocity.setZero();k.b.sleep()}}
function blockStep(dt){cars.forEach((c,i)=>{const b=KB[i];b.position.set(c.x,c.y,c.z+.85);b.velocity.set(c.vx,c.vy,c.vz);_e.set(c.roll,-c.pitch,c.yaw,'ZYX');_q.setFromEuler(_e);b.quaternion.set(_q.x,_q.y,_q.z,_q.w);b.angularVelocity.set(0,0,c.w)});
  for(const k of blocks)if(k.b.sleepState===2)for(const c of cars)if((k.b.position.x-c.x)**2+(k.b.position.y-c.y)**2<12)k.b.wakeUp();
  CW.step(1/60,dt,3);for(const k of blocks){k.m.position.copy(k.b.position);k.m.quaternion.copy(k.b.quaternion);const v=k.b.velocity,s=Math.hypot(v.x,v.y,v.z);if(s>30)v.scale(30/s,v);if(k.b.position.z<-2){k.b.position.set(k.p[0],k.p[1],3);v.setZero()}}}

/* ───────── Støv, gnister og konfetti ───────── */
const NPA=360,pt={p:new Float32Array(NPA*3),c:new Float32Array(NPA*4),s:new Float32Array(NPA),v:new Float32Array(NPA*3),l:new Float32Array(NPA),L:new Float32Array(NPA),a:new Float32Array(NPA),g:new Float32Array(NPA),gs:new Float32Array(NPA),i:0};
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pt.p,3));pg.setAttribute('col',new T.BufferAttribute(pt.c,4));pg.setAttribute('sz',new T.BufferAttribute(pt.s,1));
const pmx=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800}},vertexShader:'attribute vec4 col;attribute float sz;varying vec4 c;varying float k;uniform float h;void main(){c=col;k=col.a>1.5?1.:0.;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(sz*h/-m.z,260.);}',
 fragmentShader:'varying vec4 c;varying float k;void main(){vec2 p=gl_PointCoord-.5;float a=k>.5?1.:smoothstep(.5,.05,length(p));if(k>.5&&abs(p.y)>.32)discard;gl_FragColor=vec4(c.rgb,k>.5?1.:a*c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
const PTS=new T.Points(pg,pmx);PTS.frustumCulled=false;S.add(PTS);refl.hide.push(PTS);
function puff(x,y,z,vx,vy,vz,s,life,col,a,g=0,gs=1.6){const i=pt.i=(pt.i+1)%NPA;pt.p.set([x,y,z],i*3);pt.v.set([vx,vy,vz],i*3);pt.c.set([...col,a],i*4);pt.s[i]=s;pt.l[i]=pt.L[i]=life;pt.a[i]=a;pt.g[i]=g;pt.gs[i]=gs}
function parts(dt){for(let i=0;i<NPA;i++){if(pt.l[i]<=0){pt.s[i]=0;continue}pt.l[i]-=dt;const k=i*3,f=Math.max(0,pt.l[i]/pt.L[i]);pt.v[k+2]-=pt.g[i]*dt;const d=Math.exp(-dt*(pt.g[i]?.9:2.4));pt.v[k]*=d;pt.v[k+1]*=d;for(let j=0;j<3;j++)pt.p[k+j]+=pt.v[k+j]*dt;if(pt.p[k+2]<.05){pt.p[k+2]=.05;pt.v[k+2]*=-.3}if(pt.a[i]<1.5){pt.c[i*4+3]=pt.a[i]*f;pt.s[i]+=pt.gs[i]*dt}}pg.attributes.position.needsUpdate=pg.attributes.col.needsUpdate=pg.attributes.sz.needsUpdate=true}
const DU=[.62,.5,.38],rj=s=>(Math.random()-.5)*2*s;
function carFx(c,dt){c.fx=(c.fx||0)-dt;if(c.fx>0)return;c.fx=.028;const fx=Math.cos(c.yaw),fy=Math.sin(c.yaw);
  if(c.gr>0&&(c.slip>4.5||c.spinup&&c.in.g&&c.vf<8&&G.state==='race'))for(const s of[-1,1])puff(c.x-fx*1.45-fy*s*.95,c.y-fy*1.45+fx*s*.95,c.z+.15,-fx*2+rj(1),-fy*2+rj(1),.8+Math.random(),.5,.55,DU,.16);
  if(c.turbo)for(let k=0;k<2;k++)puff(c.x-fx*1.9+rj(.2),c.y-fy*1.9+rj(.2),c.z+.7+rj(.12),c.vx*.6-fx*6+rj(1),c.vy*.6-fy*6+rj(1),rj(1),.42,.28,k?[2.2,1.1,.3]:[.7,1.1,2.4],.75,0,-.8)}
function onLand(c,t,v){const p=clamp((v-3)/12,0,1);for(let i=0;i<4+p*16;i++){const a=Math.random()*TAU;puff(c.x+Math.cos(a)*1.4,c.y+Math.sin(a)*1.2,c.z+.1,c.vx*.35+Math.cos(a)*4*p,c.vy*.35+Math.sin(a)*4*p,.6+Math.random()*1.4,.45,.7,DU,.17)}
  if(c===me){if(v>3){snd('land',.25+p*.8,.9+Math.random()*.2);shake=Math.max(shake,p*.5);buzz()}if(t>.45&&G.state==='race'){msg(t.toFixed(1).replace('.',',')+' sek.','i luften!');c.en=Math.min(100,c.en+8)}}}
function onHit(c,v){if(c===me){snd('bump',clamp(v/16,.2,1),.9+Math.random()*.2);shake=Math.max(shake,clamp(v/30,.1,.5));buzz()}for(let i=0;i<4;i++)puff(c.x+Math.cos(c.yaw)*1.6,c.y+Math.sin(c.yaw)*1.6,c.z+.6,rj(4),rj(4),2+rj(2),.10,.4,[2,1.3,.4],.95,12,0)}
const buzz=()=>{try{navigator.vibrate&&navigator.vibrate(18)}catch(e){}};

/* ───────── Lyd: kun rigtige optagelser ───────── */
let AC=null,MG,mute=store.get('mute',false);const BF={},SN=['klods1','klods2','klodser','land','bump','batteri','klokke','start','turbo','pop','klap','jubel','skrid','ild','motor'];let mot=null;
async function audio(){if(AC){if(AC.state!=='running')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}AC.resume();MG=AC.createGain();MG.gain.value=mute?0:1;MG.connect(AC.destination);
  for(const k of SN)try{BF[k]=await new Promise((a,b)=>AC.decodeAudioData(bytes(A['s_'+k]).buffer,a,b))}catch(e){}
  const loop=(k,f)=>{const s=AC.createBufferSource(),g=AC.createGain(),l=AC.createBiquadFilter();s.buffer=BF[k];s.loop=true;l.type='lowpass';l.frequency.value=f;g.gain.value=0;s.connect(l).connect(g).connect(MG);s.start(0,Math.random());return{s,g,l}};
  mot={me:loop('motor',2500),op:loop('motor',1500),sk:loop('skrid',5000),fi:loop('ild',4000)}}
function snd(k,v=1,r=1){if(!AC||!BF[k]||AC.state!=='running')return;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=BF[k];s.playbackRate.value=r;g.gain.value=v;s.connect(g).connect(MG);s.start()}
function engine(){if(!mot)return;const t=AC.currentTime,on=G.state==='race'||G.state==='count'||G.state==='end',set=(p,v)=>p.setTargetAtTime(v,t,.05),sp=Math.abs(me.vf)/VMAX,g=me.in.g||me.turbo;
  set(mot.me.g.gain,on&&!paused?(G.state==='race'?.045+.12*sp+(g?.06:0):.03):0);set(mot.me.s.playbackRate,.42+sp*1.05+(g?.12:0)+(me.gr===0&&g?.25:0)+(me.turbo?.22:0));set(mot.me.l.frequency,900+2600*sp+(g?900:0));
  let b=null,bd=1e9;for(const c of cars)if(c!==me){const d=Math.hypot(c.x-me.x,c.y-me.y);if(d<bd){bd=d;b=c}}if(b){set(mot.op.g.gain,on&&!paused?.11*clamp(1-bd/22,0,1):0);set(mot.op.s.playbackRate,.38+Math.abs(b.vf)/VMAX*.9)}
  set(mot.sk.g.gain,on&&!paused?clamp((me.slip-4)/14,0,.35):0);const f=G.state==='menu'?.10:.32*clamp(1-Math.hypot(me.x+47,me.y-6)/26,0,1);set(mot.fi.g.gain,paused?0:f)}

/* ───────── Betjening ───────── */
const keys={},inp={jx:0,g:0,b:0,t:0};
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)){if(G.state==='race'||G.state==='count')e.preventDefault();keys[e.code]=1}if((e.code==='Escape'||e.code==='KeyP')&&G.state==='race')setPause(!paused);if(!e.repeat&&(e.code==='Enter'||e.code==='Space')&&document.activeElement===document.body){if(G.state==='menu')$('go').click();else if(G.state==='end'&&$('end').classList.contains('on'))$('re').click()}});
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const noTouch=()=>document.body.classList.add('touch');if('ontouchstart'in window||navigator.maxTouchPoints>0)noTouch();
{const j=$('joy');let id=null;const mv=e=>{const r=j.getBoundingClientRect(),d=clamp((e.clientX-r.left-r.width/2)/(r.width*.36),-1,1);inp.jx=d;$('knob').style.transform=`translate(${d*r.width*.28}px,0)`},up=e=>{if(e.pointerId!==id)return;id=null;inp.jx=0;$('knob').style.transform=''};
 j.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{j.setPointerCapture(id)}catch(_){}mv(e)});j.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});j.addEventListener('pointerup',up);j.addEventListener('pointercancel',up)}
for(const[id,k]of[['gas','g'],['brk','b'],['tur','t']]){const b=$(id),off=()=>{inp[k]=0;b.classList.remove('on')};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}inp[k]=1;b.classList.add('on')});for(const q of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(q,off)}
for(const e of['gesturestart','gesturechange','gestureend','dblclick','contextmenu','selectstart'])document.addEventListener(e,x=>x.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(!e.target.closest||!e.target.closest('.card'))e.preventDefault()},{passive:false});
{let lt=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lt<350&&!(e.target.closest&&e.target.closest('button,a')))e.preventDefault();lt=n},{passive:false})}
document.addEventListener('pointerdown',()=>{if(AC&&AC.state!=='running')AC.resume()});
function readInput(){const k=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0),j=-inp.jx;const s=k||Math.sign(j)*Math.pow(Math.abs(j),1.35);me.in.s=k?lerp(me.in.s,k,.16):s;if(!k&&!inp.jx)me.in.s*=.7;me.in.g=!!(keys.ArrowUp||inp.g);me.in.b=!!(keys.ArrowDown||inp.b);const t=!!(keys.Space||inp.t);if(t&&!me.in.t&&me.en>4)snd('turbo',.8);me.in.t=t}

/* ───────── Spillets gang ───────── */
const G={state:'load',t:0,rt:0,laps:3,cnt:0};let me,cars=[],paused=false,shake=0,camSnap=1,color=store.get('farve','red'),auto=false;if(!LIVN[color])color='red';
const show=id=>{for(const s of['menu','pause','end'])$(s).classList.toggle('on',s===id);$('hud').classList.toggle('on',G.state==='race'||G.state==='count')};
const ft=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2).replace('.',',')};
function grid(){const o=[[-2,1.7],[-6,-1.7],[-10,1.7],[-14,-1.7]],ord=[...cars.filter(c=>c!==me),me];ord.forEach((c,i)=>{place(c,near(LAY.gate[0],LAY.gate[1],0,-40,40)[0]+o[i][0]-1,o[i][1]);c.prog=o[i][0]-1;c.en=50;c.lap=0;c.fin=0;c.best=0;c.ls=0;c.lane=c.ln=o[i][1];c.lum=undefined});for(const p of pick){p.off=0;p.g.visible=true}resetBlocks();camSnap=1}
function menu(){G.state='menu';paused=false;grid();const b=store.get('best',0);$('rec').textContent=b?'Rekord '+ft(b):'';show('menu')}
function start(){audio();grid();G.state='count';G.cnt=3.6;G.last=4;G.rt=0;paused=false;G.sn=0;show();$('cnt').textContent='';$('msg').style.opacity=0}
function setPause(p){paused=p;show(p?'pause':null);last=0}
let mt=0;function msg(a,b='',t=1.5){$('msg').innerHTML='';$('msg').append(a);if(b){const s=document.createElement('small');s.textContent=b;$('msg').append(s)}$('msg').style.opacity=1;mt=t}
const rank=()=>[...cars].sort((a,b)=>(a.fin&&b.fin)?a.fin-b.fin:a.fin?-1:b.fin?1:b.prog-a.prog);
function finish(){G.state='end';G.et=0;const r=rank(),p=r.indexOf(me)+1;G.p=p;snd('klokke',.8);if(p===1){snd('jubel',.9);snd('klap',.6)}else snd('klap',p===2?.6:.35);
  for(let i=0;i<150;i++)puff(me.x+rj(7),me.y+rj(7),4+Math.random()*6,rj(3),rj(3),3+Math.random()*4,.22,3.4,[[1.6,.2,.15],[1.6,1,.1],[.2,.6,1.8],[.2,1.2,.4],[1.6,1.6,1.6]][i%5],2,6,0);snd('pop',.7);
  const b=store.get('best',0),nr=!b||me.fin<b;if(nr)store.set('best',me.fin);
  $('et').textContent=['Du vandt!','Nummer 2','Nummer 3','Nummer 4'][p-1];$('eb').textContent=(nr?'Ny rekord · ':'')+'Bedste omgang '+ft(me.best);const box=$('res');box.replaceChildren();G.last3=r}
function results(){const box=$('res');box.replaceChildren();rank().forEach((c,i)=>{const d=document.createElement('div');if(c===me)d.className='me';for(const t of[i+1,c===me?'Dig':c.name,c.fin?ft(c.fin):'…']){const s=document.createElement('span');s.textContent=t;d.append(s)}box.append(d)})}
function lapCheck(c){const l=Math.floor(c.prog/NP);if(l>c.lap&&!c.fin){const t=G.rt-c.ls;c.lap=l;c.ls=G.rt;if(!c.best||t<c.best)c.best=t;if(l>=G.laps){c.fin=G.rt;if(c===me)finish()}else if(c===me){snd('klokke',.6);msg(l===G.laps-1?'Sidste omgang':'Omgang '+(l+1),ft(t))}}}
function sim(dt){ // ét fast fysik-skridt
  G.t+=dt;const run=G.state==='race'||G.state==='end';if(run)G.rt+=dt;
  for(const c of cars){if(!run){c.in.g=c.in.b=c.in.t=0;c.in.s=c===me?c.in.s:0}else if(c.ai||c.fin||auto)drive(c,dt);
   if(c.ai&&run){const gap=me.prog-c.prog;c.skill=clamp(1+gap*.0018,.82,1.05)*c.base;c.cs=c.corner*clamp(1+gap*.0012,.86,1.03)}else c.cs=.97;if(c.fin&&c===me){c.in.t=0;c.skill=.6;c.cs=.6}else if(c===me)c.skill=1;
   step(c,dt);if(run)lapCheck(c)}
  pairs();for(const p of pick){if(p.off>0){p.off-=dt;if(p.off<=0)p.g.visible=true;continue}if(run)for(const c of cars)if((c.x-p.x)**2+(c.y-p.y)**2<3.4&&c.z-p.z<1.8){p.off=7;p.g.visible=false;c.en=Math.min(100,c.en+35);if(c===me)snd('batteri',.9);for(let i=0;i<8;i++)puff(p.x,p.y,p.z+1.2,rj(4),rj(4),rj(3)+1,.3,.45,[.4,1.8,.8],.8,0,-.4);break}}}

/* ───────── Kamera ───────── */
const cp=new T.Vector3(),ct=new T.Vector3();let cy=0,fov=60;
function camera(dt){const po=cam.aspect<1;
  if(G.state==='menu'||G.state==='load'){const a=G.t*.22+3.9,d=po?9.6:6.4;cam.position.set(me.x+Math.cos(a)*d,me.y+Math.sin(a)*Math.min(d,6.6),2.35+.35*Math.sin(G.t*.4));ct.set(me.x,me.y,po?.35:.95);cam.up.set(0,0,1);cam.lookAt(ct);if(!po){const r=_v.set(1,0,0).applyQuaternion(cam.quaternion);cam.position.addScaledVector(r,-.6);cam.position.z=Math.max(cam.position.z,1)}fov=po?58:46;cam.fov=fov;cam.updateProjectionMatrix();camSnap=1;return}
  const v=clamp(me.vf/VMAX,0,1.4),dir=me.spd>6&&me.vf>0?Math.atan2(me.vy,me.vx):me.yaw,ty=me.yaw+ang(dir-me.yaw)*.45;
  if(camSnap)cy=ty;else cy+=ang(ty-cy)*(1-Math.exp(-dt*(5.2)));
  const D=(po?8.2:6.9)+v*.9,Hc=(po?3.95:3.05);_v.set(me.x-Math.cos(cy)*D,me.y-Math.sin(cy)*D,Hc+Math.max(0,me.z)*.55);_v.x=clamp(_v.x,-RX+1,RX-1);_v.y=clamp(_v.y,-RY+1,RY-1);
  _w.set(me.x+Math.cos(cy)*(po?3.6:3.2),me.y+Math.sin(cy)*(po?3.6:3.2),(po?.9:1.25)+me.z*.75);
  if(camSnap){cp.copy(_v);ct.copy(_w);camSnap=0}else{const k=1-Math.exp(-dt*16),kz=1-Math.exp(-dt*7);cp.x+=(_v.x-cp.x)*k;cp.y+=(_v.y-cp.y)*k;cp.z+=(_v.z-cp.z)*kz;ct.x+=(_w.x-ct.x)*k;ct.y+=(_w.y-ct.y)*k;ct.z+=(_w.z-ct.z)*kz}
  shake*=Math.exp(-dt*7);cam.position.copy(cp);cam.position.z+=Math.sin(G.t*61)*shake*.22;cam.position.x+=Math.sin(G.t*47)*shake*.1;const rl=-clamp(me.w*v*.012,-.05,.05);cam.up.set(Math.sin(cy)*rl*-1,Math.cos(cy)*rl,1).normalize();cam.lookAt(ct);
  const tf=(po?72:58)+v*8+(me.turbo?9:0);fov+=(tf-fov)*(1-Math.exp(-dt*5));cam.fov=fov;cam.updateProjectionMatrix()}

/* ───────── HUD ───────── */
const mc=$('map').getContext('2d'),MX=x=>120+x*2.12,MY=y=>92-y*2.12;let mapBg=null,hp='',hl='';
function hud(dt){if(mt>0&&(mt-=dt)<=0)$('msg').style.opacity=0;
  const p=rank().indexOf(me)+1;if(hp!==p){hp=p;$('pl').innerHTML=p+'<small>/4</small>'}const L=`Omgang ${clamp(me.lap+1,1,G.laps)} af ${G.laps}`;if(hl!==L){hl=L;$('lap').textContent=L}$('tm').textContent=ft(me.fin||G.rt);
  $('bf').style.transform=`scaleX(${me.en/100})`;$('bf').style.background=me.en<18?'#ffb020':'#4be08a';
  if(!mapBg){mapBg=document.createElement('canvas');mapBg.width=240;mapBg.height=184;const x=mapBg.getContext('2d');for(const[w,c]of[[19,'rgba(14,17,24,.62)'],[9,'#fff']]){x.lineWidth=w;x.strokeStyle=c;x.lineJoin='round';x.beginPath();PA.forEach(q=>x.lineTo(MX(q[0]),MY(q[1])));x.closePath();x.stroke()}}
  mc.clearRect(0,0,240,184);mc.drawImage(mapBg,0,0);for(const c of[...cars].reverse()){mc.beginPath();mc.arc(MX(c.x),MY(c.y),c===me?11:8,0,TAU);mc.fillStyle=c===me?LIVN[color]:c.dot;mc.fill();mc.lineWidth=3;mc.strokeStyle=c===me?'#ff6a13':'#fff';mc.stroke()}}

/* ───────── Hovedløkke ───────── */
let last=0,acc=0,avg=16,qt=0,fr=0;
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,PR[Q]));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();const k=Math.min(1,900/Math.max(w,h));refl.rt.setSize(Math.max(64,w*k*.5|0)*1,Math.max(64,h*k*.5|0));pmx.uniforms.h.value=h*R.getPixelRatio()*.9;refl.on.value=Q<3?1:0}
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));
function world(dt,rdt){ // alt, der skal bevæge sig for øjet
  for(const c of cars){pose(c,dt);if(dt>0)carFx(c,dt)}
  for(const p of pick){p.t.rotation.z+=rdt*2.2;p.g.position.z=p.z+1.25+Math.sin(G.t*2.4+p.x)*.16}
  flames.uniforms.t.value=G.t;const fl=.85+.15*Math.sin(G.t*11)*Math.sin(G.t*7.3);fireLight.material.color.setRGB(.7*fl,.4*fl,.2*fl);const a=.5+.5*Math.sin(G.t*1.7);glow1.material.color.setRGB(1.1+.6*a,.9+.45*a,.6+.3*a);glow2.material.color.setRGB(1.7-.6*a,1.35-.45*a,.9-.3*a);
  const sp=snow.geometry.attributes.position;for(let i=0;i<sp.count;i++){let z=sp.getZ(i)-rdt*(1.1+(i%5)*.25);if(z<6.3)z=21.7;sp.setZ(i,z)}sp.needsUpdate=true;
  const f=G.state==='menu'?0:4;sun.target.position.set(me.x+Math.cos(me.yaw)*f,me.y+Math.sin(me.yaw)*f,0);sun.position.copy(sun.target.position).add(_v.set(-7,9,26))}
function draw(){if(refl.on.value)renderRefl();R.render(S,cam)}
function frame(ts){requestAnimationFrame(frame);if(document.hidden)return;let dt=last?(ts-last)/1000:0;last=ts;if(dt>.25)dt=.25;advance(dt);draw();
  if(!paused&&dt>0&&(G.state==='race')){avg+=(dt*1000-avg)*.03;qt+=dt;if(qt>3){qt=1;if(avg>23&&Q<3){Q++;store.set('q',Q);size();avg=16;qt=-1}}}}
function advance(dt){
  const sdt=paused?0:dt;if(me&&(G.state==='race'||G.state==='count'))readInput();
  if(!paused){if(G.state==='count'){G.cnt-=dt;const n=Math.ceil(G.cnt-.6);if(n!==G.last&&n>0&&n<4){G.last=n;$('cnt').textContent=n;snd('klokke',.7,1)}if(G.cnt<=.6){G.state='race';$('cnt').textContent='Kør!';snd('start',.45);setTimeout(()=>{$('cnt').textContent=''},700)}}
   if(G.state!=='menu'||1){acc+=dt;let n=0;while(acc>=DT&&n<40){sim(DT);acc-=DT;n++}if(n===40)acc=0}
   blockStep(Math.min(dt,.05));if(G.state==='end'){G.et+=dt;if(G.et>1.9&&!$('end').classList.contains('on'))show('end');if(G.et>1.5&&(G.rs=(G.rs||0)-dt)<0){G.rs=.4;results()}}}
  parts(sdt);world(sdt,sdt);camera(Math.max(sdt,1e-4));if(G.state==='race'||G.state==='count')hud(sdt);engine()}

/* ───────── Start ───────── */
function setColor(k){color=k;store.set('farve',k);if(me){me.mod.pm.map=liv[k];me.mod.wm.color.set(LIVN[k]);me.lv=k;const o=cars[1],w=k==='blue'?'green':'blue';if(o&&o.kind==='buggy'){o.mod.pm.map=liv[w];o.mod.wm.color.set(LIVN[w]);o.dot=LIVN[w]}}for(const b of $('col').children){b.classList.toggle('v',b.dataset.k===k);b.setAttribute('aria-pressed',b.dataset.k===k)}}
const NAV={red:'Rød',blue:'Blå',green:'Grøn',yellow:'Gul',purple:'Lilla',white:'Hvid'};
for(const k in LIVN){const b=document.createElement('button');b.dataset.k=k;b.style.background=LIVN[k];b.setAttribute('aria-label',NAV[k]);b.onclick=()=>setColor(k);$('col').append(b)}
$('go').onclick=start;$('pau').onclick=()=>G.state==='race'&&setPause(true);$('cont').onclick=()=>setPause(false);$('again').onclick=$('re').onclick=start;$('quit').onclick=$('em').onclick=menu;
const sl=()=>$('snd').textContent='Lyd: '+(mute?'fra':'til');sl();$('snd').onclick=()=>{mute=!mute;store.set('mute',mute);if(MG)MG.gain.value=mute?0:1;sl()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.state==='race')setPause(true);if(AC)AC.suspend()}else if(AC)AC.resume();last=0});
(async()=>{
  BIN8=bytes(BIN);tick();await Promise.all(Object.keys(LIVN).concat('drift2','monster').map(async k=>{liv[k]=await tex('liv_'+k,true,{an:8})}));
  {const h=new T.HDRLoader().parse(bytes(A.env).buffer),t=new T.DataTexture(h.data,h.width,h.height,T.RGBAFormat,h.type);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.flipY=true;t.needsUpdate=true;const p=new T.PMREMGenerator(R);S.environment=p.fromEquirectangular(t).texture;S.environmentRotation.set(PI/2,0,0);S.environmentIntensity=1;tick()}
  await room();await(document.fonts?Promise.race([document.fonts.load('800 80px Poppins'),new Promise(r=>setTimeout(r,1500))]):0);
  me=mkCar('buggy',color,'Dig',false);const a=mkCar('buggy','blue','Bølge',true),b=mkCar('drift','drift2','Natravn',true),c=mkCar('monster','monster','Basse',true);
  Object.assign(a,{base:.925,corner:.90,dot:LIVN.blue});Object.assign(b,{base:.905,corner:.88,dot:'#ff7a1a'});Object.assign(c,{base:.895,corner:.865,dot:'#22356e'});cars=[me,a,b,c];setColor(color);
  initBlocks();size();menu();advance(.016);R.compile(S,cam);draw();tick();
  window.__g={G,cars,me,T,S,cam,R,LAY,H,advance,draw,start,menu,set auto(v){auto=v},inp,keys,refl,pick,blocks,sim};
  $('load').style.opacity=0;setTimeout(()=>$('load').remove(),500);if(!/[?&]test/.test(location.search))requestAnimationFrame(frame)
})().catch(e=>{console.error(e);$('load').querySelector('h1').textContent='Spillet kunne ikke starte'});
