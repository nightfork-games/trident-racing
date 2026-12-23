import{T,V,cl,mix,ss,PI,hyp,damp,wrapA,rng,U}from'./core.js';import{wave,waveN}from'./water.js';
const G=9.81;
// top speed m/s, pull, brakes, grip in g, extra grip from the wings at 80 m/s, length, width
export const SPEC={
 formula:{k:'land',cls:'formula',top:95,acc:15.5,brk:36,grip:1.95,aero:1.9,len:5.4,wid:1.95,wb:3.5,gears:8,eng:'v10',rate:7.5,cam:[5.6,1.75,.95]},
 stock:{k:'land',cls:'stock',top:89,acc:9.5,brk:17,grip:1.38,aero:.55,len:5,wid:2,wb:2.8,gears:4,eng:'v8',rate:5,cam:[6.2,2.1,1.1]},
 gt:{k:'land',cls:'gt',top:83,acc:10.8,brk:23,grip:1.55,aero:.65,len:4.6,wid:2,wb:2.7,gears:6,eng:'gt',rate:6,cam:[5.7,1.95,1.0]},
 gtm:{k:'land',cls:'gt',top:84,acc:11,brk:23,grip:1.54,aero:.68,len:4.5,wid:2,wb:2.64,gears:6,eng:'gt',rate:6.4,cam:[5.6,1.9,.95]},
 lmp:{k:'land',cls:'lmp',top:92,acc:13.2,brk:30,grip:1.72,aero:1.35,len:4.9,wid:2,wb:3,gears:7,eng:'v6t',rate:6.8,cam:[5.8,1.9,.9]},
 rally:{k:'land',cls:'rally',top:64,acc:12,brk:18,grip:1.28,aero:.15,len:4,wid:1.9,wb:2.53,gears:6,eng:'t4',rate:6.6,cam:[5.2,2.05,1.15],dirt:1},
 truck:{k:'land',cls:'truck',top:56,acc:7,brk:14.5,grip:1.18,aero:0,len:5.6,wid:2.5,wb:3.4,gears:8,eng:'diesel',rate:4,cam:[9,3.8,2.1]},
 cat:{k:'sea',cls:'boat',top:62,acc:11,brk:10,grip:1.5,len:6.1,wid:2.6,eng:'outb',rate:3.2,cam:[8.6,3.0,1.0],hull:.02},
 offshore:{k:'sea',cls:'offshore',top:66,acc:8.6,brk:9,grip:1.35,len:11,wid:2.6,eng:'big8',rate:2.3,cam:[14.5,4.8,1.6],hull:.12},
 hydro:{k:'sea',cls:'offshore',top:70,acc:9.2,brk:9,grip:1.3,len:8.5,wid:3.6,eng:'turb',rate:2.4,cam:[11.5,3.9,1.2],hull:.05},
 ski:{k:'sea',cls:'ski',top:45,acc:12.5,brk:11,grip:1.6,len:3.3,wid:1.1,eng:'jski',rate:4.4,cam:[5.6,2.4,1.15],hull:.08},
 aero:{k:'air',cls:'prop',top:112,acc:13,brk:14,turn:.98,len:6.2,wid:7.3,eng:'flat6',rate:4.2,cam:[13,2.9,.6]},
 bipe:{k:'air',cls:'prop',top:104,acc:13,brk:15,turn:1.05,len:5.6,wid:7.2,eng:'radial',rate:4.2,cam:[13,3.0,.7]},
 warbird:{k:'air',cls:'prop',top:117,acc:12,brk:12,turn:.90,len:9,wid:9.4,eng:'merlin',rate:3.6,cam:[16,3.4,.7]},
 jet:{k:'air',cls:'jet',top:150,acc:14,brk:15,turn:.84,len:9,wid:6.4,eng:'jet',rate:3.6,cam:[16.5,3.4,.7]},
 dart:{k:'air',cls:'jet',top:156,acc:14,brk:15,turn:.80,len:8.6,wid:6,eng:'jet',rate:3.5,cam:[16,3.3,.6]}};
export const CLS={formula:['formula'],stock:['stock'],gt:['gt','gtm'],lmp:['lmp'],rally:['rally'],truck:['truck'],boat:['cat'],offshore:['offshore','hydro'],ski:['ski'],prop:['aero','bipe','warbird'],jet:['jet','dart']};
export const capOf=(sp,c)=>{const mu=sp.k=='land'?surf(c,0,sp)*(c.wet?.93:1):1;return sp.k=='land'?{v:(k,b)=>{for(var v=sp.top,i=0;i<8;i++)v=Math.min(sp.top*1.02,Math.sqrt((G*(sp.grip+sp.aero*(v/80)**2)*mu*.93+G*b*1.0)*(1+b*.5)/Math.max(k,1e-5)));return v},brake:v=>sp.brk*mu*.78,acc:v=>pull(sp,v)*Math.min(1,.55+mu*.5)}:sp.k=='sea'?{v:(k)=>Math.min(sp.top,Math.sqrt(G*sp.grip*.74/Math.max(k,1e-5))),brake:()=>sp.brk*.6,acc:v=>pull(sp,v)}:{v:k=>Math.min(sp.top,sp.turn*.72/Math.max(k,1e-5)),brake:()=>sp.brk*.5,acc:v=>pull(sp,v)}};
export const pull=(sp,v,b=1)=>{const ub=.36*sp.top;return sp.acc*b*Math.min(1,ub/Math.max(v,1))-sp.acc*.36*(v/sp.top)**2};
export function surf(c,e,sp){// e = metres past the edge of the road
  if(c.road=='snow')return(sp.dirt?.80:.56)*(e>1.2?.8:1);if(e<1.1)return 1;if(c.city||c.oval&&e<3)return .95;const k=c.verge=='sand'?.60:.64;return sp.dirt?Math.max(k,.86):k}
// ------------------------------------------------------------ every racer
export class Racer{constructor(g,o){Object.assign(this,{g,...o,s:0,d:0,u:0,x:0,y:0,z:0,yaw:0,vx:0,vz:0,vy:0,w:0,roll:0,pitch:0,hv:0,lap:-1,cp:0,prog:0,done:0,time:0,laps:[],best:0,boost:.45,bo:0,slip:0,rpm:.2,gear:1,air:0,steer:0,thr:0,brk:0,wall:0,hint:0,off:0,dv:0,ev:[],draft:0,gate:0,miss:0,slow:0,cool:0,dy:0,vyA:0,nose:0,stuck:0});this.sp=SPEC[this.m]}
  place(s,d){const L=this.g.L,p=L.pos(s,d);this.s=s;this.d=d;this.x=p.x;this.z=p.z;this.hint=((Math.round(s/L.ds)%L.N)+L.N)%L.N;this.y=this.sp.k=='land'?p.y:this.sp.k=='sea'?0:p.y;this.yaw=Math.atan2(L.tx[this.hint],L.tz[this.hint]);this.vx=this.vz=this.vy=this.u=this.w=this.roll=this.pitch=0;this.dy=0;this.prog=s;this.air=0}
  // finish line and lap bookkeeping from the distance along the course
  track(dt){const L=this.g.L.L;let ds=this.s-this.ls;if(this.ls==null)ds=0;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L;this.prog+=ds;this.ls=this.s;const lap=Math.floor(this.prog/L);if(this.g.go&&!this.done){this.time+=dt;if(lap>this.lap){if(this.lap>=0){const t=this.time-this.lt0;this.laps.push(t);if(!this.best||t<this.best)this.best=t;this.ev.push(['lap',t])}this.lt0=this.time-(this.prog-lap*L)/Math.max(this.u,5)*(this.lap<0?0:1);this.lap=lap;if(lap>=this.g.laps){this.done=1;this.fin=this.time;this.ev.push(['fin'])}}}}}
// ------------------------------------------------------------ the player's machine
export function drive(r,I,dt){const g=r.g,L=g.L,c=g.c,sp=r.sp;r.steer=damp(r.steer,I.st,Math.abs(I.st)<Math.abs(r.steer)?11:sp.rate,dt);r.thr=damp(r.thr,I.th,14,dt);r.brk=damp(r.brk,I.br,16,dt);r.bo=I.bo&&r.boost>.01&&I.th>.2&&g.go?1:0;if(r.bo)r.boost=Math.max(0,r.boost-dt*.19);else r.boost=Math.min(1,r.boost+dt*(.018+r.draft*.10));
  if(sp.k=='land')land(r,I,dt);else if(sp.k=='sea')boat(r,I,dt);else plane(r,I,dt);r.track(dt);
  if(!Number.isFinite(r.x+r.y+r.z+r.u)){r.place(r.gs||0,0)}else if(r.wall<=0)r.gs=r.s}
function land(r,I,dt){const g=r.g,L=g.L,c=g.c,sp=r.sp,n=L.near(r.x,r.z,r.hint);r.hint=n.i;r.s=(n.s+L.L)%L.L;r.d=n.d;const i=n.i,edge=Math.abs(n.d)-L.w,mu=surf(c,edge,sp)*(c.wet?.93:1);r.off=edge>1.1?1:0;
  let fx=Math.sin(r.yaw),fz=Math.cos(r.yaw),rx=-fz,rz=fx,u=r.vx*fx+r.vz*fz,v=r.vx*rx+r.vz*rz;const al=fx*L.tx[i]+fz*L.tz[i],bk=L.at(L.bk,r.s),gr=L.at(L.g,r.s);
  const load=1+Math.min(1.2,Math.abs(bk)*u*u*Math.abs(L.k[i])/G),am=G*(sp.grip+sp.aero*(u/80)**2)*mu*load*(r.air>.05?.02:1);
  let a=0;const boost=r.bo?1.42:1,vs=Math.abs(u);
  if(g.go||r.free){if(r.thr>.03&&r.gear>=0){a+=r.thr*Math.min(pull(sp,vs,boost)+(r.bo?sp.acc*.10:0)+r.draft*sp.acc*.10,am*1.05)*(r.slow>0?.4:1)}else a-=.6+vs*.012*sp.acc*.12;if(r.brk>.03){if(u>.6)a-=r.brk*Math.min(sp.brk,am*1.02);else a-=r.brk*4*(u>-9?1:0)}}
  if(r.off&&!c.city&&c.road!='snow'&&!(c.oval&&edge<3))a-=(c.verge=='sand'?.12:.09)*vs*(sp.dirt?.35:1);a-=G*gr*al;if(r.air>.05)a*=.1;
  // steering
  const lk=r.brk*.55,lat=am*Math.sqrt(Math.max(.12,1-Math.min(1,Math.abs(a)/am)**2*.75)),hb=I.hb&&vs>6?1:0;const dm=mix(.52,.075,ss(4,sp.top*.8,vs)),rk=vs*Math.tan(dm*Math.abs(r.steer))/sp.wb*Math.sign(r.steer)*(u<0?-1:1),rl=lat/Math.max(vs,5)*(hb?1.75:1.06);let rt=cl(rk*(hb?1.5:1),-rl,rl);
  // a light hand on the wheel for people who asked for help
  if(g.assist&&vs>8&&r.air<.05){const la=vs*.42+5,tg=L.at(L.o,r.s+la),kx=L.pos(r.s+la,mix(cl(r.d,-L.w+1.4,L.w-1.4),tg,.35)),da=wrapA(Math.atan2(kx.x-r.x,kx.z-r.z)-Math.atan2(r.vx,r.vz)),w=-cl(da*2.2,-rl,rl);rt=mix(rt,w,.46*(1-Math.abs(r.steer)*.45))}
  r.w=damp(r.w,rt,hb?6:9.5,dt);if(r.air<.05)r.yaw-=r.w*dt;
  const gl=lat*(hb?.42:1);let dv=cl(-v*11,-gl,gl);v+=dv*dt;if(Math.abs(v)<.02)v=0;u+=a*dt;if(!I.th&&!I.br&&Math.abs(u)<.25)u=0;if(I.br&&!I.th&&u<-9)u=-9;r.slip=damp(r.slip,Math.abs(v)*.9+(r.brk>.8&&vs>14?.6:0)+(hb?2:0),12,dt);
  if(r.slip>3&&vs>12&&!r.off)r.boost=Math.min(1,r.boost+dt*.05);
  fx=Math.sin(r.yaw);fz=Math.cos(r.yaw);rx=-fz;rz=fx;r.vx=fx*u+rx*v;r.vz=fz*u+rz*v;
  // gravity pulls down the banking
  if(r.air<.05){const gb=G*bk*.55*(1-Math.min(1,Math.abs(v)*0));r.vx+=L.tz[i]*gb*dt*(vs>10?1:0);r.vz-=L.tx[i]*gb*dt*(vs>10?1:0)}
  r.x+=r.vx*dt;r.z+=r.vz*dt;const o=L.near(r.x,r.z,r.hint,6);let d=o.d;const hw=sp.wid/2+.35,lo=-L.WL+hw,hi=L.WR-hw;r.wall=Math.max(0,r.wall-dt);
  if(d<lo||d>hi){const k=o.i,sd=d>hi?1:-1,pn=sd>0?d-hi:lo-d,nx=-L.tz[k]*sd,nz=L.tx[k]*sd;r.x-=nx*pn;r.z-=nz*pn;d=sd>0?hi:lo;const vn=r.vx*nx+r.vz*nz;if(vn>0){r.vx-=nx*vn*1.22;r.vz-=nz*vn*1.22;const lose=cl(1-vn*.022-.0*dt,.55,.998);r.vx*=lose;r.vz*=lose;const ta=Math.atan2(L.tx[k],L.tz[k])+(al<0?PI:0);r.yaw+=cl(wrapA(ta-r.yaw),-.05-vn*.004,.05+vn*.004);r.w*=.6;if(vn>1.2)r.ev.push(['wall',vn,sd]);r.wall=.15}r.vx*=1-.35*dt;r.vz*=1-.35*dt}
  // height: ride the road, leave it over crests
  const h=L.h(o.s,d);if(!r.air||r.y<=h+.02||r.vy==null){const vy=(h-r.y)/dt,was=r.air;r.y=h;if(was>.12)r.ev.push(['land',-r.vy]);r.air=0;const sv=u*al*L.at(L.g,o.s)+0;r.vy=sv}else{r.vy-=G*1.6*dt;r.y+=r.vy*dt;r.air+=dt;if(r.y<h){r.y=h}}
  if(r.air==0&&vs>18){const g0=L.at(L.g,o.s),g1=L.at(L.g,o.s+u*al*.1);if((g0-g1)*al*u/.1>G*(1.0+sp.aero*(vs/80)**2)){r.air=1e-4;r.y=h+.021}}
  r.u=u;const gA=Math.atan(gr*al-bk*(fx*L.tz[i]-fz*L.tx[i])*1),bA=Math.atan(bk*al);r.gp=-gA;r.gr=bA;r.pitch=damp(r.pitch,cl(-a*.0035,-.045,.05),7,dt);r.roll=damp(r.roll,cl(r.w*u*.0022,-.07,.07),6,dt);
  gearbox(r,dt,vs)}
export function gearbox(r,dt,v){const sp=r.sp,n=sp.gears||1;if(n==1){r.rpm=damp(r.rpm,.22+.72*cl(v/sp.top)+.12*r.thr*(r.g.go?1:1),4,dt);return}const f=k=>sp.top*1.03*Math.pow(k/n,.86);if(v>f(r.gear)*.985&&r.gear<n){r.gear++;r.ev.push(['up']);r.cut=.07}else if(r.gear>1&&v<f(r.gear-1)*.80){r.gear--;r.ev.push(['down'])}const x=v/f(r.gear);r.cut=Math.max(0,(r.cut||0)-dt);r.rpm=damp(r.rpm,Math.max(.18+.62*r.thr*(r.g.go?0:1),cl(.16+.84*x,0,1.02))*(r.cut>0?.86:1)+(r.g.go&&v<9?r.thr*.35*(1-v/9):0),r.g.go?22:7,dt)}
function boat(r,I,dt){const g=r.g,L=g.L,c=g.c,sp=r.sp,t=U.t.value,A=c.wave||.3,n=L.near(r.x,r.z,r.hint);r.hint=n.i;r.s=(n.s+L.L)%L.L;r.d=n.d;let fx=Math.sin(r.yaw),fz=Math.cos(r.yaw),rx=-fz,rz=fx,u=r.vx*fx+r.vz*fz,v=r.vx*rx+r.vz*rz;const vs=Math.abs(u),wet=r.air<.05?1:.12;let a=0;
  if(g.go||r.free){a+=r.thr*(pull(sp,vs,r.bo?1.45:1)+(r.bo?sp.acc*.10:0)+r.draft)*wet*(r.slow>0?.4:1);if(r.thr<.05)a-=.8+vs*.05;if(r.brk>.03)a-=r.brk*(u>1?sp.brk:u>-6?3:0)*wet}
  const gl=G*sp.grip*wet,rl=gl/Math.max(vs,7)*1.02,hb=I.hb&&vs>8?1:0;let rt=cl(r.steer*mix(.5,1.35,ss(2,16,vs))*(hb?1.5:1),-rl*(hb?1.5:1),rl*(hb?1.5:1));if(u<-1)rt=-rt;
  if(g.assist&&vs>8){const la=vs*.7+12,kx=L.pos(r.s+la,mix(cl(r.d,-L.w+5,L.w-5),L.at(L.o,r.s+la),.4)),da=wrapA(Math.atan2(kx.x-r.x,kx.z-r.z)-Math.atan2(r.vx,r.vz));rt=mix(rt,-cl(da*1.6,-rl,rl),.42*(1-Math.abs(r.steer)*.5))}
  r.w=damp(r.w,rt,4.2,dt);r.yaw-=r.w*dt*wet;v+=cl(-v*4.2,-gl*(hb?.4:1),gl*(hb?.4:1))*dt;u+=a*dt;r.slip=damp(r.slip,Math.abs(v),8,dt);if(r.slip>5&&vs>14)r.boost=Math.min(1,r.boost+dt*.04);
  fx=Math.sin(r.yaw);fz=Math.cos(r.yaw);rx=-fz;rz=fx;r.vx=fx*u+rx*v;r.vz=fz*u+rz*v;r.x+=r.vx*dt;r.z+=r.vz*dt;
  // rope of buoys, then the shore
  const lim=L.w+3;r.off=Math.abs(n.d)>lim?1:0;r.wall=Math.max(0,r.wall-dt);if(r.off){const k=n.i,sd=Math.sign(n.d),e=Math.abs(n.d)-lim;r.vx+=L.tz[k]*sd*e*.9*dt*(1+vs*.05);r.vz-=L.tx[k]*sd*e*.9*dt*(1+vs*.05);const dr=1-Math.min(.9,.55*dt);r.vx*=dr;r.vz*=dr}
  if(g.Te.h(r.x+fx*2,r.z+fz*2)>-1.1){const e=2,hx=g.Te.h(r.x+e,r.z)-g.Te.h(r.x-e,r.z),hz=g.Te.h(r.x,r.z+e)-g.Te.h(r.x,r.z-e),l=hyp(hx,hz)||1,nx=-hx/l,nz=-hz/l,vn=r.vx*nx+r.vz*nz;r.x+=nx*.4;r.z+=nz*.4;if(vn<0){r.vx-=nx*vn*1.5;r.vz-=nz*vn*1.5;r.vx*=.72;r.vz*=.72;r.yaw+=cl(wrapA(Math.atan2(L.tx[n.i],L.tz[n.i])-r.yaw),-.35,.35);r.ev.push(['wall',-vn,0]);r.wall=.2}}
  // bob on the swell
  const h1=wave(r.x+fx*sp.len*.36,r.z+fz*sp.len*.36,t,A),h0=wave(r.x-fx*sp.len*.36,r.z-fz*sp.len*.36,t,A),h=(h0+h1)/2-sp.hull*0+.04+ss(5,30,vs)*.16;if(r.y<h+.12){const k=26,q=7;const was=r.air;r.vy+=((h-r.y)*k-r.vy*q)*dt;if(was>.22)r.ev.push(['splash',-r.vy]);r.air=0;if((h-r.y)>.35)r.vy+=(h-r.y)*22*dt}else{r.vy-=G*.9*dt;r.air+=dt}r.y+=r.vy*dt;if(r.y<h-.7)r.y=h-.7;
  const wp=Math.atan2(h1-h0,sp.len*.72);r.pitch=damp(r.pitch,-(wp*.8+cl(a*.006,-.03,.05)+ss(3,16,vs)*(1-ss(22,40,vs))*.07+.025+(r.air>.1?r.vy*.012:0)),5,dt);r.roll=damp(r.roll,cl(r.w*vs*.017,-.42,.42)*(sp.len<4?1.4:1)+Math.sin(t*1.7+r.x*.05)*.02*A,4.5,dt);r.gp=r.gr=0;r.u=u;gearbox(r,dt,vs)}
function plane(r,I,dt){const g=r.g,L=g.L,c=g.c,sp=r.sp,n=L.near(r.x,r.z,r.hint);r.hint=n.i;r.s=(n.s+L.L)%L.L;r.d=n.d;let u=Math.max(r.u,g.go?28:0);const cy=L.at(L.y,r.s);r.off=0;
  if(g.go||r.free){let a=(I.br>.1?0:mix(.35,1,Math.max(r.thr,0)))*pull(sp,u,r.bo?1.42:1)+(r.bo?sp.acc*.10:0)+r.draft;if(r.thr<.05&&I.br<.1)a-=1.2;a-=r.brk*sp.brk*(u>sp.top*.38?1:0);a+=G*Math.sin(r.nose>0?-r.nose*.45:-r.nose*.6);if(r.slow>0)a-=7;u+=a*dt}else u=damp(u,g.pre||0,3,dt);
  const rm=sp.turn*mix(1.15,1,ss(40,sp.top,u))*(I.hb?1.35:1)*(r.brk>.3?1.15:1);let rt=r.steer*rm,pt=-I.up*.72;const la=u*1.15+20,k=L.pos(r.s+la,mix(cl(r.d,-22,22),L.at(L.o,r.s+la)*.4,.6));
  if(!I.up){const ty=Math.atan2(k.y-r.y,la);pt=-cl(ty,-.5,.5)*(g.assist?1:.0);if(!g.assist)pt=0}
  if(g.assist){const da=wrapA(Math.atan2(k.x-r.x,k.z-r.z)-r.yaw);rt=mix(rt,-cl(da*1.9,-rm,rm),.55*(1-Math.abs(r.steer)*.5))}
  // the ground is closer than it looks
  const gh=Math.max(g.Te.h(r.x+Math.sin(r.yaw)*u*.5,r.z+Math.cos(r.yaw)*u*.5),g.Te.h(r.x,r.z),c.sea===0?0:-1e9),cl_=r.y-gh;if(cl_<16&&g.assist)pt=Math.min(pt,-cl((16-cl_)*.05,0,.7));
  r.w=damp(r.w,rt,4.5,dt);r.nose=damp(r.nose,pt,3.4,dt);r.yaw-=r.w*dt;const cp=Math.cos(r.nose);const fx=Math.sin(r.yaw)*cp,fz=Math.cos(r.yaw)*cp,fy=-Math.sin(r.nose);r.vx=damp(r.vx,fx*u,6,dt);r.vz=damp(r.vz,fz*u,6,dt);r.vy=damp(r.vy,fy*u,6,dt);r.x+=r.vx*dt;r.z+=r.vz*dt;r.y+=r.vy*dt;r.wall=Math.max(0,r.wall-dt);
  const gn=Math.max(g.Te.h(r.x,r.z),c.sea===0?0:-1e9)+2.2;if(r.y<gn){r.y=gn;r.vy=Math.abs(r.vy)*.4+9;r.nose=-.38;u*=.72;if(r.wall<=0)r.ev.push(['wall',14,0]);r.wall=.6;const sl=g.Te.slope(r.x,r.z);if(sl>.7){const m=L.pos(r.s+30,0);r.yaw=Math.atan2(m.x-r.x,m.z-r.z);r.nose=-.5;r.x+=(m.x-r.x)*.06;r.z+=(m.z-r.z)*.06}}
  if(Math.abs(r.d)>150||Math.abs(r.y-cy)>170){r.off=1;r.out=(r.out||0)+dt;u=Math.max(30,u-dt*8);if(Math.abs(r.d)>420||r.out>9){r.ev.push(['reset']);r.out=0}}else r.out=0;
  r.u=u;r.roll=damp(r.roll,cl(r.w*1.35,-1.35,1.35),5,dt);r.pitch=r.nose*.9-.03;r.gp=r.gr=0;r.slip=0;gearbox(r,dt,u);
  gates(r,dt)}
export function gates(r,dt){const g=r.g,Gs=g.c.gates,L=g.L.L;if(!Gs?.length)return;r.slow=Math.max(0,r.slow-dt);const q=Gs[r.gate%Gs.length];let ds=r.s-q.s;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L;if(ds>=0&&ds<140){const p=g.L.pos(q.s,0),ok=Math.abs(r.d)<q.w+7&&Math.abs(r.y-p.y)<q.w+7;r.gate=(r.gate+1)%Gs.length;if(!g.go)return;if(ok){r.boost=Math.min(1,r.boost+(q.ring?.22:.10));r.ev.push(['gate',q.ring?1:0])}else{r.miss++;r.ml=[r.d|0,(r.y-p.y)|0,r.gate];r.slow=1.3;r.ev.push(['miss'])}}else if(ds>=140)r.gate=(r.gate+1)%Gs.length}
// ------------------------------------------------------------ rivals: drivers on the racing line who can see each other
export function rival(r,dt){const g=r.g,L=g.L,sp=r.sp,P=g.P,V_=g.vp[r.m];const go=g.go&&(g.goT>r.react);let sk=r.skill;if(!g.solo&&g.go){const gap=P.prog-r.prog;sk*=1+cl(gap/520,-1,1)*(gap>0?.055:.075)*(g.diff<2?1:.45)}
  let tv=go?L.at(V_,r.s+r.u*.06)*sk:0;const near=[];for(const o of g.R){if(o===r)continue;let ds=o.prog-r.prog;ds-=Math.round(ds/L.L)*L.L;if(ds>-9&&ds<14+r.u*.55)near.push([ds,o])}
  const wd=sp.wid*(sp.k=='air'?1:1)+.7,lim=(sp.k=='land'?L.w-1.3:sp.k=='sea'?L.w-5:26);let want=L.at(L.o,r.s+r.u*.35)*(sp.k=='air'?.4:1)+r.bias;
  for(const[ds,o]of near){const w=(sp.wid+o.sp.wid)/2+.6,dd=o.d-r.d;if(ds>0&&Math.abs(o.d-want)<w+.4&&o.u<r.u+3){// go round on the roomier side
      const sL=o.d-w-.5,sR=o.d+w+.5,cL=sL>-lim?Math.abs(sL-want):1e3,cR=sR<lim?Math.abs(sR-want):1e3;r.pass=(r.pass&&r.passT>0)?r.pass:cL<cR?-1:1;r.passT=1.2;want=r.pass<0&&sL>-lim?sL:sR<lim?sR:sL}
    if(ds>0&&Math.abs(dd)<w*.92&&ds<(sp.len+o.sp.len)/2+2+Math.max(0,r.u-o.u)*.55)tv=Math.min(tv,o.u-.6);if(Math.abs(ds)<(sp.len+o.sp.len)/2+1&&Math.abs(dd)<w+.3)want=r.d-Math.sign(dd||1)*.9}
  r.passT=(r.passT||0)-dt;want=cl(want,-lim,lim);const k=L.at(L.k,r.s),dr=cl((want-r.d)*1.3,-1,1)*Math.min(sp.k=='land'?3.4:6,r.u*.09+.1);r.dv=damp(r.dv,dr,4,dt);r.d=cl(r.d+r.dv*dt,-L.WL+1.3,L.WR-1.3);
  const a=tv>r.u?Math.min(pull(sp,r.u)*(sk>1?1+(sk-1)*2:1)*(go?1:0),(tv-r.u)*4):Math.max(-sp.brk*.85,(tv-r.u)*5);r.thr=damp(r.thr,a>0&&go?1:0,8,dt);r.brk=damp(r.brk,a<-3?1:0,10,dt);if(sp.k=='air'&&!g.go)r.u=damp(r.u,g.pre||0,3,dt);else r.u=Math.max(0,r.u+a*dt);
  r.s=(r.s+r.u*dt/Math.max(.4,1-k*r.d)+L.L)%L.L;r.track(dt);if(r.done&&sp.k=='land')0;pose(r,dt,k,a)}
const N_=V();export function pose(r,dt,k,a){const L=r.g.L,sp=r.sp,p=L.pos(r.s,r.d),i=Math.floor(r.s/L.ds)%L.N,ty=Math.atan2(L.tx[i],L.tz[i]),lx=r.x,lz=r.z;r.x=p.x;r.z=p.z;const lk=L.lk[i];r.w=lk*r.u;
  const yaw=ty-(r.u>2?Math.atan2(r.dv,r.u):0);r.yaw=dt?r.yaw+wrapA(yaw-r.yaw)*(1-Math.exp(-14*dt)):yaw;r.steer=damp(r.steer,cl(lk*sp.wb*2+r.dv*.04,-.5,.5),8,dt);r.vx=Math.sin(ty)*r.u;r.vz=Math.cos(ty)*r.u;
  if(sp.k=='land'){r.y=p.y;const bk=L.at(L.bk,r.s);r.gp=-Math.atan(L.at(L.g,r.s));r.gr=Math.atan(bk);r.pitch=damp(r.pitch,cl(-a*.0035,-.045,.05),7,dt);r.roll=damp(r.roll,cl(r.w*r.u*.0022,-.07,.07),6,dt);r.slip=0}
  else if(sp.k=='sea'){const t=U.t.value,A=r.g.c.wave||.3,fx=Math.sin(r.yaw),fz=Math.cos(r.yaw),q=sp.len*.36,h1=wave(r.x+fx*q,r.z+fz*q,t,A),h0=wave(r.x-fx*q,r.z-fz*q,t,A);r.y=damp(r.y,(h0+h1)/2+.04+ss(5,30,r.u)*.16,9,dt);r.pitch=damp(r.pitch,-(Math.atan2(h1-h0,q*2)*.8+.03),5,dt);r.roll=damp(r.roll,cl(r.w*r.u*.017,-.42,.42),4,dt);r.gp=r.gr=0;r.air=0}
  else{const g=r.g,ay=p.y+r.lift*(1-0)+Math.sin(g.t*.4+r.react*9)*1.6;r.y=dt?damp(r.y,ay,2.4,dt):ay;r.roll=damp(r.roll,cl(r.w*1.9+r.dv*.09,-1.35,1.35),3.5,dt);r.pitch=-Math.atan(L.at(L.g,r.s))*.9-.03;r.gp=r.gr=0;gates(r,dt);r.slow=0}
  gearbox(r,dt,r.u)}
// player against rivals: boxes along the course
export function bump(P,o,dt){const L=P.g.L;let ds=o.s-P.s;if(ds>L.L/2)ds-=L.L;if(ds<-L.L/2)ds+=L.L;const dd=o.d-P.d,k=P.sp.k,le=(P.sp.len+o.sp.len)/2*.94,wi=(P.sp.wid+o.sp.wid)/2*.93;if(k=='air'&&Math.abs(o.y-P.y)>2.6||k!='air'&&P.air>.3)return;const pl=le-Math.abs(ds),pw=wi-Math.abs(dd);if(pl<0||pw<0)return;const i=P.hint,tx=L.tx[i],tz=L.tz[i],nx=-tz,nz=tx;const vt=P.vx*tx+P.vz*tz,vn=P.vx*nx+P.vz*nz;
  if(pw<pl*.8){const s=Math.sign(dd||1),rv=(vn-o.dv)*s;P.x-=nx*s*pw*.55;P.z-=nz*s*pw*.55;o.d+=s*pw*.5;if(rv>0){const j=rv*.75;P.vx-=nx*s*j;P.vz-=nz*s*j;o.dv+=s*j*.8;if(rv>.8)P.ev.push(['hit',rv])}}
  else{const s=Math.sign(ds||1),rv=(vt-o.u)*s;P.x-=tx*s*pl*.5;P.z-=tz*s*pl*.5;o.s=(o.s+s*pl*.5+L.L)%L.L;if(rv>0){const j=rv*.62;P.vx-=tx*s*j;P.vz-=tz*s*j;P.u-=s*j;o.u=Math.max(0,o.u+s*j*.8);if(rv>.8)P.ev.push(['hit',rv])}}}
export function drafting(P,R,L){let b=0;for(const o of R){if(o===P)continue;let ds=o.prog-P.prog;ds-=Math.round(ds/L.L)*L.L;if(ds>3&&ds<34&&Math.abs(o.d-P.d)<2.2&&(P.sp.k!='air'||Math.abs(o.y-P.y)<8))b=Math.max(b,1-ds/40)}P.draft=damp(P.draft,P.u>25?b:0,3,1/60)}
