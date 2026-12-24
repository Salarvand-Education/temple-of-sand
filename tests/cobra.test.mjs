import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COBRA_TIMING, COBRA_EXACT_PREVIEW, cobraShowsTarget, start, tick} from '../src/game.ts';

const still={x:0,y:0};
const unlocked=(p={x:185,y:371})=>({...start('play'),p,ready:true,gems:[],score:800});
function advance(s,time,dir=still,boost=false){
 while(time>1e-9){const dt=Math.min(time,1/120);s=tick(s,dt,dir,boost);time-=dt;}
 return s;
}
function nextPhase(s,phase){
 for(let n=0;n<360;n++){if(s.bossPhase.phase===phase)return s;s=tick(s,1/120,still,false);}
 assert.fail(`never entered ${phase}`);
}

test('pre-unlock behavior and reset preserve orbs, energy, and baseline lives',()=>{
 const fresh=start('play');
 const landed=advance(fresh,56/135,{x:0,y:-1});
 assert.equal(landed.score,100);
 assert.equal(landed.gems.length,7);
 assert.equal(landed.trail.length,fresh.trail.length+2);
 assert.deepEqual(landed.bossPhase,{phase:'patrol',remaining:COBRA_TIMING.patrol});
 assert.deepEqual(start('play'),fresh);
});

test('warning is stationary and locked, pauses, then lands on-mark; clean dodge and recovery',()=>{
 const warning=nextPhase(unlocked(),'warning');
 assert.deepEqual(warning.bossPhase.target,warning.p);
 const paused={...warning,mode:'pause'};
 assert.equal(tick(paused,.035,{x:1,y:0},true),paused);
 const dodged=advance(warning,.55,{x:1,y:0});
 assert.equal(dodged.bossPhase.phase,'warning');
 assert.deepEqual(dodged.boss,warning.boss);
 assert.deepEqual(dodged.bossPhase.target,warning.bossPhase.target);
 assert.ok(dodged.bossPhase.remaining>.24&&dodged.bossPhase.remaining<.26);
 const recovery=nextPhase(dodged,'recovery');
 assert.equal(recovery.hp,3);
 assert.deepEqual(recovery.boss,warning.bossPhase.target);
 const rested=advance(recovery,.95);
 assert.deepEqual(rested.boss,recovery.boss);
 assert.equal(rested.bossPhase.phase,'recovery');
 assert.equal(advance(rested,.07).bossPhase.phase,'patrol');
});

test('corner targets preserve the playable bounds and leave the entire cobra sprite on-screen',()=>{
 for(const [p,expected] of [[{x:33,y:34},{x:36,y:42}],[{x:447,y:410},{x:444,y:400}]]){
  const warning=nextPhase(unlocked(p),'warning');
  assert.deepEqual(warning.bossPhase.target,expected);
  let state=warning;
  for(let n=0;n<160&&state.bossPhase.phase!=='recovery';n++){
   state=tick(state,1/120,still,false);
   assert.ok(state.boss.x>=36&&state.boss.x<=444&&state.boss.y>=42&&state.boss.y<=400);
  }
  assert.deepEqual(state.boss,expected);
  assert.equal(state.hp,2);
 }
});

test('a recovery boost gives exactly one hit and +200; a boosted hit is still valid in patrol',()=>{
 for(const phase of ['patrol','recovery']){
  const s={...unlocked({x:281,y:116}),bossPhase:{phase,remaining:1}};
  const hit=advance(s,.12,{x:-1,y:0},true);
  assert.equal(hit.bhp,2);
  assert.equal(hit.hp,3);
  assert.equal(hit.score,1000);
  assert.equal(advance(hit,.05,{x:-1,y:0},true).bhp,2);
 }
});

test('red warning starts immediately; exact locked target appears only for the final 350 ms',()=>{
  const warning=nextPhase(unlocked(),'warning');
  assert.equal(COBRA_TIMING.warning,.8);
  assert.equal(COBRA_TIMING.lunge,.42);
  assert.equal(COBRA_TIMING.recovery,1);
  assert.equal(COBRA_EXACT_PREVIEW,.35);
  assert.equal(cobraShowsTarget(warning.bossPhase.remaining),false);
  const early=advance(warning,.44,{x:1,y:0});
  assert.equal(cobraShowsTarget(early.bossPhase.remaining),false);
  const late=advance(early,.02,{x:1,y:0});
  assert.equal(cobraShowsTarget(late.bossPhase.remaining),true);
  assert.deepEqual(late.bossPhase.target,warning.bossPhase.target);
  assert.deepEqual(nextPhase(late,'recovery').boss,warning.bossPhase.target);
 });
