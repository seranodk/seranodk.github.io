import LYD from './lyde.json';
let ac,mg,buf={},on=true;const last={};
export const sound={get on(){return on},set on(v){on=v;if(mg)mg.gain.value=v?1:0}};
export function unlock(){if(ac){if(ac.state!='running')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();mg=ac.createGain();mg.gain.value=on?1:0;mg.connect(ac.destination);ac.resume();for(const k in LYD){const b=atob(LYD[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);ac.decodeAudioData(u.buffer,q=>{buf[k]=q;if(want[k]!=null)loop(k,want[k])},()=>{})}}
export function play(k,v=1,rate=1,gap=0){if(!ac||!buf[k]||!on)return;const t=ac.currentTime;if(gap&&t-(last[k]||-9)<gap)return;last[k]=t;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.playbackRate.value=rate;g.gain.value=Math.max(0,v);s.connect(g);g.connect(mg);s.start()}
const loops={},want={};
export function loop(k,v){want[k]=v;if(!ac||!buf[k])return;if(!loops[k]){if(v<=0)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.loop=true;g.gain.value=0;s.connect(g);g.connect(mg);s.start();loops[k]=g}loops[k].gain.setTargetAtTime(v,ac.currentTime,.4)}
