// tydelige cirkler på jorden: ydre kant, bølger ind mod midten og fyld, der viser hvor langt man er
import {T,S} from './lib.js';
const VS='varying vec2 vu;void main(){vu=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',FS=`varying vec2 vu;uniform vec3 col;uniform float pr,t,dim;
void main(){float r=length(vu),a=atan(vu.x,vu.y);a=a<0.?a+6.28318:a;float w=fwidth(r)*1.2;vec3 c=col;float al=.27;
 float wv=fract(r*1.6+t*.55);al+=(1.-dim)*.26*smoothstep(.75,1.,wv)*smoothstep(.1,.4,r);
 if(a<pr*6.28318&&pr>0.){al=.62;c=mix(col,vec3(1.),.12);}
 float b=smoothstep(.83-w,.83,r);float d=step(.5,fract(a*3.8197-t*.35*(1.-dim)));c=mix(c,mix(col,vec3(1.),d*.75),b);al=mix(al,dim>.5?.6:1.,b);
 float e=max(smoothstep(.79-w,.79,r)*(1.-smoothstep(.83,.83+w,r)),smoothstep(.965-w,.965,r));c=mix(c,vec3(.07,.06,.03),e);al=mix(al,.85,e);
 al*=1.-smoothstep(1.-w,1.,r);gl_FragColor=vec4(c,al);}`;
export function zone(x,z,r,col,lift=.09){const N=56,K=7,p=[],u=[],ix=[];for(let k=0;k<=K;k++)for(let i=0;i<=N;i++){const a=i/N*6.28318,q=k/K,X=x+Math.sin(a)*q*r,Z=z-Math.cos(a)*q*r;p.push(X,S.h(X,Z)+lift,Z);u.push(Math.sin(a)*q,Math.cos(a)*q)}for(let k=0;k<K;k++)for(let i=0;i<N;i++){const a=k*(N+1)+i;ix.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);
 const m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{col:{value:new T.Vector3()},pr:{value:0},t:{value:0},dim:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const q=new T.Mesh(g,m);q.renderOrder=1;q.frustumCulled=false;S.scene.add(q);q.set=(c,pr,t,dim=0)=>{const v=parseInt(c.slice(1),16);m.uniforms.col.value.set((v>>16)/255,(v>>8&255)/255,(v&255)/255);m.uniforms.pr.value=pr;m.uniforms.t.value=t;m.uniforms.dim.value=dim};q.kill=()=>{S.scene.remove(q);g.dispose();m.dispose()};q.set(col,0,0);return q}
