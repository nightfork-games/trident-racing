import{cl,damp}from'./core.js';
const K={};let tap={};export const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&innerWidth<1200;export const TS={on:0,x:0,y:0,bo:0,br:0,hb:0,used:touch};
const G=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
addEventListener('keydown',e=>{if(G.includes(e.code)&&!/INPUT|SELECT/.test(e.target.tagName))e.preventDefault();if(!e.repeat){tap[e.code]=1}K[e.code]=1;TS.used=false});addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
export const hit=(...a)=>{let r=0;for(const k of a)if(tap[k]){r=1;tap[k]=0}return r},clearTap=()=>{tap={}},key=c=>K[c]||0;
let gp0=[];export const PAD={on:0};export function pad(){const p=[...(navigator.getGamepads?.()||[])].find(Boolean);if(!p){PAD.on=0;return null}const b=p.buttons.map(x=>x.value>.4);const e=i=>b[i]&&!gp0[i];const o={ax:Math.abs(p.axes[0])>.1?p.axes[0]:0,ay:Math.abs(p.axes[1])>.12?p.axes[1]:0,rt:p.buttons[7]?.value||0,lt:p.buttons[6]?.value||0,a:b[0],b:b[1],x:b[2],y:e(3),st:e(9),sel:e(8),dl:e(14)||0,dr:e(15)||0,du:e(12)||0,dd:e(13)||0,ae:e(0),be:e(1),rb:b[5]};gp0=b;if(b.some(Boolean)||o.ax)PAD.on=1;return o}
export function read(kind,sens=1){const k=(...a)=>a.some(c=>K[c])?1:0,p=pad(),I={st:0,th:0,br:0,bo:0,hb:0,up:0,p};I.st=k('ArrowRight','KeyD')-k('ArrowLeft','KeyA');I.bo=k('ShiftLeft','ShiftRight','KeyX');I.back=k('KeyB');
  const u=k('ArrowUp','KeyW'),d=k('ArrowDown','KeyS'),sp=k('Space');if(kind=='air'){I.th=1;I.up=u-d;I.br=sp;if(sp)I.th=0}else{I.th=u;I.br=d;I.hb=sp}
  if(p&&PAD.on){if(p.ax)I.st=Math.sign(p.ax)*Math.pow(Math.abs(p.ax),1.4);I.bo||=p.b||p.x||p.rb?1:0;if(kind=='air'){if(p.ay)I.up=p.ay;if(p.lt>.2){I.br=p.lt;I.th=0}}else{I.th=Math.max(I.th,p.rt);I.br=Math.max(I.br,p.lt);I.hb||=p.a?1:0}}
  if(TS.used){I.th=TS.br?0:1;I.br=TS.br;I.hb=TS.hb;I.bo||=TS.bo;if(TS.on){I.st=cl(TS.x*sens,-1,1);if(kind=='air')I.up=cl(-TS.y,-1,1)}}
  return I}
