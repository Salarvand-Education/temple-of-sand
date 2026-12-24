export const W=480,H=440;
export type Point={x:number,y:number};
export type Mode='ready'|'play'|'pause'|'win'|'loss';
export const COBRA_TIMING={patrol:1.35,warning:.8,lunge:.42,recovery:1} as const;
export const COBRA_EXACT_PREVIEW=.35;
export const cobraShowsTarget=(remaining:number)=>remaining<=COBRA_EXACT_PREVIEW;
type BossPhase={phase:'patrol'|'recovery',remaining:number}|{phase:'warning'|'lunge',remaining:number,from:Point,target:Point};
export type Run={mode:Mode,p:Point,trail:Point[],gems:Point[],boss:Point,bossPhase:BossPhase,angle:number,time:number,score:number,hp:number,bhp:number,energy:number,ready:boolean,inv:number,flash:number};
export const gems:Point[]=[{x:240,y:315},{x:240,y:259},{x:296,y:259},{x:352,y:259},{x:352,y:315},{x:352,y:371},{x:296,y:371},{x:185,y:371}];
const patrol=():BossPhase=>({phase:'patrol',remaining:COBRA_TIMING.patrol});
export const start=(mode:Mode='ready'):Run=>({mode,p:{x:240,y:371},trail:Array.from({length:16},(_,i)=>({x:240,y:371+i*2.2})),gems:gems.map(p=>({...p})),boss:{x:240,y:116},bossPhase:patrol(),angle:-Math.PI/2,time:0,score:0,hp:3,bhp:3,energy:100,ready:false,inv:0,flash:0});
const near=(a:Point,b:Point,r:number)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const court=(x:number,y:number):Point=>({x:clamp(x,33,W-33),y:clamp(y,34,H-30)});
const along=(from:Point,to:Point,t:number):Point=>({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t});
function patrolPosition(boss:Point,time:number,dt:number,ready:boolean):Point {
 const x=240+Math.sin(time*(ready?1.3:.7))*(ready?113:62), y=116+Math.cos(time*1.8)*(ready?45:8);
 return along(boss,{x,y},Math.min(1,dt*3.8));
}
function advanceBoss(s:Run,dt:number,p:Point,ready:boolean) {
 if(!ready)return {boss:patrolPosition(s.boss,s.time+dt,dt,false),bossPhase:s.bossPhase,lunged:false};
 let boss=s.boss,bossPhase=s.bossPhase,elapsed=0,lunged=false;
 while(elapsed<dt){
  const step=Math.min(dt-elapsed,bossPhase.remaining);
  elapsed+=step;
  const remaining=bossPhase.remaining-step;
  if(bossPhase.phase==='patrol')boss=patrolPosition(boss,s.time+elapsed,step,true);
  if(bossPhase.phase==='lunge'&&step>0){
   boss=remaining===0?bossPhase.target:along(bossPhase.from,bossPhase.target,1-remaining/COBRA_TIMING.lunge);
   lunged=true;
  }
  if(remaining>0){bossPhase={...bossPhase,remaining};break;}
  switch(bossPhase.phase){
   case 'patrol': bossPhase={phase:'warning',remaining:COBRA_TIMING.warning,from:boss,target:{x:clamp(p.x,36,W-36),y:clamp(p.y,42,H-40)}};break;
   case 'warning': bossPhase={...bossPhase,phase:'lunge',remaining:COBRA_TIMING.lunge};break;
   case 'lunge': bossPhase={phase:'recovery',remaining:COBRA_TIMING.recovery};break;
   case 'recovery': bossPhase=patrol();break;
  }
 }
 return {boss,bossPhase,lunged};
}
// Use relative motion for a lunge so a fast cobra cannot slip through the head between frames.
function crossed(p0:Point,p1:Point,b0:Point,b1:Point,r:number):boolean {
 const a={x:p0.x-b0.x,y:p0.y-b0.y},b={x:p1.x-b1.x,y:p1.y-b1.y};
 const x=b.x-a.x,y=b.y-a.y,length=x*x+y*y;
 const t=length?clamp(-(a.x*x+a.y*y)/length,0,1):0;
 return Math.hypot(a.x+t*x,a.y+t*y)<r;
}
export function tick(s:Run,dt:number,dir:Point,boost:boolean):Run {
 if(s.mode!=='play')return s;
 const t=s.time+dt, d=Math.hypot(dir.x,dir.y), sprint=boost&&s.ready&&s.energy>4&&d>.1;
 const speed=(sprint?245:135)*dt;
 const p=court(s.p.x+dir.x/Math.max(d,1)*speed,s.p.y+dir.y/Math.max(d,1)*speed);
 const trail=s.trail.map(v=>({...v}));
 if(d>.1){let q=p;for(let i=0;i<trail.length;i++){const a=trail[i], gap=i===0?4:2.6, l=Math.hypot(a.x-q.x,a.y-q.y);if(l>gap)trail[i]={x:q.x+(a.x-q.x)*gap/l,y:q.y+(a.y-q.y)*gap/l};q=trail[i];}}
 let food=s.gems.filter(v=>!near(v,p,16)), score=s.score+(s.gems.length-food.length)*100;
 if(food.length<s.gems.length)for(let i=0;i<2;i++)trail.push({...trail[trail.length-1]});
 const ready=food.length===0;
 const {boss,bossPhase,lunged}=advanceBoss(s,dt,p,ready);
 let bhp=s.bhp, hp=s.hp, inv=Math.max(0,s.inv-dt), flash=Math.max(0,s.flash-dt), energy=clamp(s.energy+(sprint?-53:38)*dt,0,100);
 if(inv===0&&(near(p,boss,33)||(lunged&&crossed(s.p,p,s.boss,boss,33)))){inv=1.1;flash=.29;if(sprint){bhp--;score+=200;energy=clamp(energy-14,0,100);}else hp--;}
 return {...s,mode:bhp<=0?'win':hp<=0?'loss':'play',p,trail,gems:food,score,hp,bhp,energy,ready,boss,bossPhase,inv,flash,time:t,angle:d>.1?Math.atan2(dir.y,dir.x):s.angle};
}
