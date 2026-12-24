import './style.css';
import React,{useEffect,useRef,useState} from 'react';
import {W,H,cobraShowsTarget,start,tick} from './game';
import type {Point,Run} from './game';
const zero=()=>({x:0,y:0});
const dirs:Record<string,Point>={ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1},ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},KeyW:{x:0,y:-1},KeyS:{x:0,y:1},KeyA:{x:-1,y:0},KeyD:{x:1,y:0}};
import arenaArt from './assets/arena.webp';
import headArt from './assets/snake-head.png';
import segmentArt from './assets/snake-segment.png';
import orbArt from './assets/gold-orb.png';
import cobraArt from './assets/cobra-boss.png';
import pauseArt from './assets/pause.svg';
import boostArt from './assets/boost-bolt.svg';
import joystickArt from './assets/joystick-ring.svg';
function CobraPath({from,target,remaining}: {from:Point,target:Point,remaining:number}){
 const exact=cobraShowsTarget(remaining);
 const dx=target.x-from.x,dy=target.y-from.y,d=Math.hypot(dx,dy);
 const angle=Math.atan2(dy,dx)*180/Math.PI;
 const line=d>64?`M${from.x+dx/d*40} ${from.y+dy/d*40} L${target.x-dx/d*18} ${target.y-dy/d*18}`:null;
 return <g aria-hidden="true" data-cobra-warning={exact?'locked':'aiming'} data-target-x={exact?target.x:undefined} data-target-y={exact?target.y:undefined} fill="none" strokeLinecap="round" strokeLinejoin="round">
  <circle cx={from.x} cy={from.y} r="38" stroke="#300b15" strokeWidth="8"/>
  <circle cx={from.x} cy={from.y} r="38" stroke="#ff7a72" strokeWidth="4" strokeDasharray="26 8"/>
  {exact? <>
   {line&&<><path d={line} stroke="#300b15" strokeWidth="9" strokeDasharray="7 9"/><path d={line} stroke="#ff7973" strokeWidth="4.5" strokeDasharray="7 9"/></>}
   <g transform={`translate(${target.x} ${target.y})`}>
    <path d="M0 -17 L17 0 L0 17 L-17 0 Z" stroke="#300b15" strokeWidth="8"/>
    <path d="M0 -17 L17 0 L0 17 L-17 0 Z" stroke="#ff9c91" strokeWidth="4"/>
   </g>
  </>:d>60&&<g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
   <path d="M43 -11 L52 0 L43 11" stroke="#300b15" strokeWidth="9"/>
   <path d="M43 -11 L52 0 L43 11" stroke="#ff9c91" strokeWidth="4.5"/>
  </g>}
 </g>;
}
function Arena({s}: {s:Run}){
 const b=s.boss;
 return <svg className="temple-arena" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="میدان معبد شن، مار سبز و کبرای سرخ">
 <defs><radialGradient id="ts-aura"><stop stopColor="#e28c55" stopOpacity=".55"/><stop offset="1" stopColor="#e57646" stopOpacity="0"/></radialGradient></defs>
 <image data-art="arena" width={W} height={H} href={arenaArt}/>
 {s.gems.map((p,i)=><g key={`${p.x}-${p.y}`} transform={`translate(${p.x} ${p.y})`}>
  <circle r="11" fill="#ffc345" opacity={.17+.06*Math.sin(s.time*6+i)}/>
  <image data-art="orb" x="-7" y="-7" width="14" height="14" href={orbArt}/>
 </g>)}
 <g data-boss="" data-x={b.x} data-y={b.y} transform={`translate(${b.x} ${b.y})`} opacity={s.bhp>0?1:.3}>
  {s.flash>0&&<circle r="67" fill="url(#ts-aura)"/>}
  <image data-art="cobra" x="-35" y="-41.6" width="70" height="80" href={cobraArt}/>
 </g>
 <g opacity={s.inv>0&&s.hp<3&&Math.floor(s.time*15)%2===0?.58:1}>
 {s.trail.filter((_,i)=>i%5===0).map((_,i,all)=>{
  const n=all.length-1-i,index=n*5,p=s.trail[index],next=index===0?s.p:s.trail[index-1];
  const angle=p.x===next.x&&p.y===next.y?s.angle:Math.atan2(next.y-p.y,next.x-p.x);
  const scale=1-.44*n/all.length;
  return <image key={index} data-art="segment" transform={`translate(${p.x} ${p.y}) rotate(${angle*180/Math.PI}) scale(${scale})`} x="-10.5" y="-6.5" width="21" height="13" href={segmentArt}/>;
 })}
 <g data-player="" data-x={s.p.x} data-y={s.p.y} transform={`translate(${s.p.x} ${s.p.y}) rotate(${s.angle*180/Math.PI})`}>
  <image data-art="head" x="-13" y="-9" width="26" height="18" href={headArt}/>
 </g>
 </g>
 {s.bhp>0&&(s.mode==='play'||s.mode==='pause')&&s.bossPhase.phase==='warning'&&<CobraPath from={s.bossPhase.from} target={s.bossPhase.target} remaining={s.bossPhase.remaining}/>}
 {s.bhp>0&&s.mode==='play'&&s.bossPhase.phase==='recovery'&&<g aria-hidden="true" fill="none"><circle cx={b.x} cy={b.y} r="38" stroke="#142419" strokeWidth="7"/><circle cx={b.x} cy={b.y} r="38" stroke="#bfe6a9" strokeWidth="3.5"/></g>}
 </svg>;
}
export function App(){
 const run=useRef(start()),[frame,setFrame]=useState(run.current),[stick,setStick]=useState<Point>(zero),[held,setHeld]=useState(false);
 const [fullscreen,setFullscreen]=useState(false), [canFullscreen,setCanFullscreen]=useState(false);
 useEffect(()=>{
  setCanFullscreen(Boolean(document.fullscreenEnabled&&document.documentElement.requestFullscreen));
  const sync=()=>setFullscreen(Boolean(document.fullscreenElement));
  document.addEventListener('fullscreenchange',sync);
  return()=>document.removeEventListener('fullscreenchange',sync);
 },[]);
 const toggleFullscreen=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen({navigationUI:'hide'});}
  catch{/* The game still fills the available browser viewport. */}
  arena.current?.focus({preventScroll:true});
 };
 const input=useRef({keys:new Set<string>(),joy:zero(),boost:false}), arena=useRef<HTMLDivElement>(null), jid=useRef(-1), bid=useRef(-1);
 const clear=()=>{input.current.keys.clear();input.current.joy=zero();input.current.boost=false;jid.current=-1;bid.current=-1;setStick(zero());setHeld(false);};
 const change=(s:Run)=>{run.current=s;setFrame(s);};
 const launch=()=>{clear();change(run.current.mode==='pause'?{...run.current,mode:'play'}:start('play'));arena.current?.focus({preventScroll:true});if(window.matchMedia("(pointer: coarse)").matches)arena.current?.scrollIntoView({block:"start",behavior:"instant"});};
 const pause=()=>{if(run.current.mode==='play'){clear();change({...run.current,mode:'pause'});}};
 useEffect(()=>{
  let raf=0,last=0;
  function draw(now:number){const dt=last?Math.min(.035,(now-last)/1000):0;last=now;
   if(run.current.mode==='play'){
    const {keys,joy,boost}=input.current;let x=joy.x,y=joy.y;
    for(const k of keys){if(dirs[k]){x+=dirs[k].x;y+=dirs[k].y;}}
    const next=tick(run.current,dt,{x,y},boost||keys.has('Space'));
    if(next.mode!=='play')clear();change(next);
   }raf=requestAnimationFrame(draw);
  }
  function down(e:KeyboardEvent){if(!arena.current?.contains(document.activeElement))return;if(e.code==='Escape'&&run.current.mode==='play'){pause();return;}
   if(run.current.mode==='play'&&(dirs[e.code]||(e.code==='Space'&&document.activeElement?.tagName!=='BUTTON'))){e.preventDefault();input.current.keys.add(e.code);}}
  const up=(e:KeyboardEvent)=>input.current.keys.delete(e.code);
  const vis=()=>{if(document.hidden)pause();};
  raf=requestAnimationFrame(draw);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',pause);document.addEventListener('visibilitychange',vis);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',vis);};
 },[]);
 function aim(e:React.PointerEvent<HTMLDivElement>){const r=e.currentTarget.getBoundingClientRect(), dx=(e.clientX-r.left-r.width/2)/27,dy=(e.clientY-r.top-r.height/2)/27,l=Math.hypot(dx,dy);const v=l>.15?{x:dx/Math.max(1,l),y:dy/Math.max(1,l)}:zero();input.current.joy=v;setStick(v);}
 function release(e:React.PointerEvent<HTMLDivElement>){if(e.pointerId!==jid.current)return;jid.current=-1;input.current.joy=zero();setStick(zero());}
 const overlay={ready:['دروازهٔ معبد','گوی‌های طلایی رو جمع کن تا شتاب فعال بشه. بعد با شتاب به کبرا بزن.','شروع بازی'],pause:['مکث','هر وقت آماده‌ای، از همین‌جا ادامه بده.','ادامه'],win:['کبرا شکست خورد!','دروازهٔ معبد باز شد.','دوباره بازی کن'],loss:['کبرا برنده شد','وقتی شتابت پر شد به کبرا بزن و بعد فاصله بگیر.','دوباره تلاش کن']} as const;
 const phase=frame.bossPhase.phase;
 const cue=frame.mode==='play'&&{patrol:'',warning:'هشدار کبرا!',lunge:'جا خالی بده!',recovery:'فرصت ضربه!'}[phase];
 const card=frame.mode==='play'?null:overlay[frame.mode];
 return <main className="temple-page" dir="rtl" lang="fa">
 <header className="temple-shell-heading"><h1>معبد شن</h1><p>نسخهٔ آزمایشی · تک‌نفره</p></header>
 <div className="temple-game" tabIndex={0} ref={arena} data-mode={frame.mode} data-ready={frame.ready} data-cobra-phase={phase} aria-label="بازی معبد شن">
 <div className="temple-hud" data-fullscreen-control={canFullscreen}>
 <div><small>مرحله</small><strong><bdi lang="en">{frame.ready?'02':'01'}</bdi></strong></div>
 <div><small>امتیاز</small><strong data-score=""><bdi lang="en">{frame.score.toLocaleString('en-US')}</bdi></strong></div>
 <div><small>جان</small><strong><bdi lang="en">{frame.hp} / 3</bdi></strong></div>
 <button type="button" className="temple-pause" onClick={pause} disabled={frame.mode!=='play'} aria-label="مکث"><img data-art="pause" src={pauseArt} alt="" draggable="false"/></button>
 {canFullscreen&&<button type="button" className="temple-fullscreen" onClick={()=>void toggleFullscreen()} aria-pressed={fullscreen} aria-label={fullscreen?'خروج از تمام‌صفحه':'تمام‌صفحه'}><svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={fullscreen?'M3 8h5V3m13 5h-5V3M3 16h5v5m13-5h-5v5':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5'}/></svg></button>}
 </div>
 <div className="temple-stage"><div className="temple-board">
 <Arena s={frame}/>
 {card&&<div className="temple-overlay"><div className="temple-prompt"><span className="temple-emblem" aria-hidden="true">◇</span><h2>{card[0]}</h2><p>{card[1]}</p><button type="button" onClick={launch}>{card[2]}</button></div></div>}
 </div></div>
 <div className="temple-task"><span>{frame.ready?'کبرای سرخ':'گوی طلایی'}</span><div className="temple-progress" aria-hidden="true" data-boss-hp={frame.bhp}><i style={{width:`${frame.ready?frame.bhp/3*100:(8-frame.gems.length)/8*100}%`,background:frame.ready?'#ec8770':undefined}}/></div><bdi lang="en">{frame.ready?`${frame.bhp} / 3`:`${8-frame.gems.length} / 8`}</bdi></div>
 <div className="temple-controls" dir="ltr">
 <div className="temple-pad"><div className="temple-joystick" data-control="move" aria-label="لمس و کشیدن برای حرکت" onPointerDown={e=>{if(frame.mode!=='play'||jid.current!==-1)return;jid.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);aim(e);}} onPointerMove={e=>{if(e.pointerId===jid.current)aim(e);}} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><img data-art="joystick" src={joystickArt} alt="" draggable="false"/><i style={{transform:`translate(${stick.x*19}px,${stick.y*19}px)`}}/></div><small>حرکت</small></div>
 <div className="temple-hint" role="status" dir="rtl" data-cobra-cue={cue?phase:undefined}>{cue||(frame.ready?'شتاب بگیر و به کبرا بزن':'گوی‌ها رو جمع کن')}</div>
 <div className="temple-pad"><button type="button" className="temple-boost" aria-label="شتاب" data-control="boost" data-held={held} disabled={!frame.ready||frame.mode!=='play'} style={{'--charge':`${frame.energy}%`} as React.CSSProperties} onPointerDown={e=>{if(bid.current!==-1)return;e.preventDefault();bid.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);input.current.boost=true;setHeld(true);}} onPointerUp={e=>{if(bid.current===e.pointerId){bid.current=-1;input.current.boost=false;setHeld(false);}}} onPointerCancel={()=>{bid.current=-1;input.current.boost=false;setHeld(false);}} onLostPointerCapture={()=>{bid.current=-1;input.current.boost=false;setHeld(false);}}><b aria-hidden="true"><img data-art="boost" src={boostArt} alt="" draggable="false"/></b></button><small>شتاب</small></div>
 </div>
 </div>
 <footer className="temple-shell-footer">موبایل: دسته رو بکش و دکمهٔ شتاب رو نگه دار. کامپیوتر: جهت‌ها یا <bdi lang="en">WASD</bdi> برای حرکت، <bdi lang="en">Space</bdi> برای شتاب.</footer>
 </main>;
}
