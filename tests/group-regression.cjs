// node --test tests/group-regression.cjs
// Real 40-floor traversal supplies production fixtures. Some one-turn tests
// then pin HP, shield or one forecast to isolate a rule. Never write a save.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {core:c,map,sig,sentence,status,load,initial,run,respond,live,withBrowser,reload}=require('./group-balance.cjs');
const spec={seed:137,id:2,power:3,rank:5,accuracy:1,challenge:true};
const {hero,options}=initial(spec);
const end=s=>c.endTurn(s,{weights:s.floorWeights,hero});
const play=(s,yes=true)=>respond(c.play(s,s.hand[0].key),yes,hero);
const suite=(name,fn)=>test(name,()=>withBrowser(fn));
let scenes;
function scene(type='trio'){
  if(!scenes){
    scenes={};
    const trace=run({...spec,visit:s=>{
      if(s.phase!=='turn'||!s.enemies||s.turn!==1||s.floorCorrect)return;
      if(s.enemies.length===2)scenes.duo??=s;
      if(s.enemies.length===3){
        scenes.trio??=s;
        if(s.stage===40)scenes.finish=s;
        if(s.enemy.boss&&s.stage<40)scenes.boss??=s;
      }
    }});
    assert.equal(trace.won,1);
  }
  assert.ok(scenes[type],'missing real '+type+' encounter');
  return reload(scenes[type]);
}
function sync(s,index=0){
  s.targetIndex=index;s.enemy=s.enemies[index];
  s.statusEffects={...s.statusEffects,...s.enemy.statusEffects};
  return s;
}
function controlled(type='trio'){
  const s=scene(type);
  Object.assign(s.player,{hp:36,maxHp:36,block:0});
  s.enemies.forEach((e,i)=>{
    Object.assign(e,{hp:50,maxHp:50,block:0,rally:0,statusEffects:{},
      intent:{kind:'attack',damage:3+i,block:0,label:'攻击 '+(3+i),counter:''}});
  });
  return sync(s);
}
function choose(s,index){
  const before=JSON.stringify(s),f=c.forecast(s);
  const t=c.selectTarget(s,index);
  assert.equal(JSON.stringify(s),before);
  assert.equal(t.targetIndex,index);
  assert.deepEqual(reload(t.enemy),reload(t.enemies[index]));
  for(const k of ['player','stats','hand','_draw','_discard','_seed','turn','ultimateReady','floorCorrect'])assert.deepEqual(t[k],s[k],k);
  assert.equal(c.forecast(t).incoming,f.incoming);
  return t;
}
suite('whole expeditions: 3 careers, forecast includes every living attack; no rerolls or missing units after reload',()=>{
  for(const id of [0,1,2]){
    let acted=0,duos=0,trios=0;
    const result=run({...spec,id,verify:true,visit:s=>{
      if(s.phase!=='turn'||!s.enemies)return;
      acted++;
      duos+=+(s.enemies.length===2);trios+=+(s.enemies.length===3);
      const f=c.forecast(s);
      const expected=s.enemies.map(e=>e.hp>0?status.attack(e.intent.damage,e.statusEffects):0);
      assert.deepEqual(f.attacks,expected);
      assert.equal(f.incoming,expected.reduce((x,y)=>x+y,0));
      assert.equal(f.absorbed,Math.min(f.incoming,s.player.block));
      assert.equal(f.loss,Math.min(s.player.hp,f.incoming-f.absorbed));
      assert.equal(f.lethal,s.player.hp===f.loss);
    }});
    assert.equal(result.won,1);
    assert.ok(acted&&duos&&trios);
    assert.equal(result.floor,40);
  }
});
suite('only the chosen unit takes a hit; no retarget, end-turn, advance or new play on a pending question',()=>{
  const s=controlled('duo');s.enemies[1].block=50;
  for(const bad of [-1,2,3,NaN,1.5,'1',null])assert.equal(c.selectTarget(s,bad),s);
  const t=choose(s,1),q=c.play(t,t.hand[0].key);
  assert.equal(c.selectTarget(q,0),q);
  assert.equal(c.endTurn(q),q);
  assert.equal(c.play(q,t.hand[1].key),q);
  assert.equal(c.advanceSpire(q,map.choices(q.spire)[0].id,options),q);
  const wrong=respond(reload(q),false,hero);
  assert.deepEqual(reload(wrong.enemies),reload(t.enemies));
  const right=respond(q,true,hero);
  assert.deepEqual(reload(respond(reload(q),true,hero)),reload(right));
  assert.deepEqual(right.enemies[0],t.enemies[0]);
  assert.equal(right.enemies[1].hp,50);
  assert.ok(right.enemies[1].block<50);
  assert.equal(right.enemy.block,right.enemies[1].block);
  assert.equal(c.answer(right,0,hero),right);
  const back=choose(right,0);
  assert.equal(back.enemy.block,0);
  assert.equal(choose(back,1).enemy.block,right.enemy.block);
});
suite('breaking a charge and casting an ultimate affect the chosen enemy, not every enemy',()=>{
  const s=controlled();
  Object.assign(s.enemies[2],{block:1});
  Object.assign(s.enemies[2].intent,{counter:'shield',kind:'charge',damage:20});
  let t=play(choose(s,2));
  assert.equal(t.enemies[2].intent.kind,'stagger');
  assert.equal(t.enemies[2].intent.damage,4);
  assert.equal(c.forecast(t).incoming,3+4+4);
  assert.equal(t.enemies[0].hp,50);
  t=play(choose(t,0));
  const example=sentence.bank(t).examples.find(e=>e?.ok);
  assert.ok(example);
  const valid=sentence.evaluate(example.tokens,t);
  assert.ok(valid.ok&&valid.damage>0);
  t=choose(t,1);
  const cast=c.castUltimate(reload(t),valid);
  assert.equal(cast.enemies[1].hp,50-valid.damage);
  assert.deepEqual(reload(cast.enemies[0]),reload(t.enemies[0]));
  assert.deepEqual(reload(cast.enemies[2]),reload(t.enemies[2]));
  assert.equal(c.castUltimate(cast,valid),cast);
});
suite('local weaken and exposed stay on their unit, regeneration stays on the hero; no revival after lethal damage',()=>{
  const s=controlled();
  s.player.hp=20;
  s.enemies[0].statusEffects={weaken:true,exposed:true};
  s.statusEffects={weaken:true,exposed:true,regen:true};
  const f=c.forecast(s);
  assert.deepEqual(f.attacks,[1,4,5]);
  assert.equal(f.loss,10);
  const t=choose(s,1);
  assert.deepEqual(status.read(t),{regen:true});
  const back=choose(t,0);
  assert.deepEqual(status.read(back),status.read(s));
  const bonus=play(back);
  const normal=play(t);
  assert.equal(normal.enemies[1].hp-bonus.enemies[0].hp,2);
  assert.ok(normal.enemies[0].statusEffects.exposed);
  const next=end(t);
  assert.equal(next.player.hp,12);
  assert.deepEqual(status.read(next),{});
  for(const e of next.enemies)assert.ok(!e.statusEffects?.weaken&&!e.statusEffects?.exposed);
  const lost=end({...s,player:{...s.player,hp:10}});
  assert.equal(lost.phase,'defeat');assert.equal(lost.player.hp,0);
  assert.equal(c.selectTarget(lost,1),lost);assert.equal(end(lost),lost);
});
suite('all incoming hits share one shield and one signature charge',()=>{
  const s=controlled();
  s.floorCorrect=1;s.player.block=6;
  const t=choose(s,1);
  assert.equal(c.forecast(t).loss,6);
  assert.ok(sig.canUse(t,2),'active target alone does not require shield, full group does');
  const shield=sig.use(t,2);
  assert.equal(shield.player.block,12);
  assert.equal(sig.use(choose(shield,2),2).player.block,12);
  const next=end(shield);
  assert.equal(next.player.hp,36);assert.equal(next.player.block,0);
  if(c.scholarOptions)assert.equal(next.oathCounter,5);
  if(c.scholarOptions)assert.equal(next.stats.oathBlocks,t.stats.oathBlocks+1);
  assert.equal(end(t).oathCounter||0,0);
});
suite('ally ward and rally apply next turn; dead helpers cannot cast; dead allies cannot be protected',()=>{
  const s=controlled();
  Object.assign(s.enemies[0].intent,{block:2});
  Object.assign(s.enemies[1].intent,{damage:0,ward:4,targetSlot:0});
  Object.assign(s.enemies[2].intent,{damage:0,rally:2,targetSlot:0});
  const bare=reload(s);bare.enemies[1].intent.ward=0;bare.enemies[2].intent.rally=0;
  const next=end(s),control=end(bare);
  assert.equal(next.player.hp,33);
  assert.equal(next.enemies[0].block,6);
  assert.equal(next.enemies[0].rally,2);
  assert.equal(next.enemies[0].intent.damage,control.enemies[0].intent.damage+2);
  assert.equal(c.forecast(next).incoming,c.forecast(control).incoming+2);
  const expired=end(next),expiredControl=end(control);
  assert.equal(expired.enemies[0].rally,expiredControl.enemies[0].rally);
  assert.equal(expired.enemies[0].block,expiredControl.enemies[0].block);
  for(const index of [0,1,2]){
    const z=reload(s);z.enemies[index].hp=1;
    const a=play(choose(sync(z),index));
    assert.equal(a.enemies[index].hp,0);
    const b=end(a);
    assert.equal(b.enemies[index].hp,0);
    if(index===0)for(const e of live(b))assert.ok(!e.rally);
    if(index===1)assert.equal(b.enemies[0].block,2);
    if(index===2)assert.equal(b.enemies[0].rally||0,0);
  }
});
suite('hex has a finite lifetime, a wrong answer is not a hit and cannot spend the curse',()=>{
  const s=controlled();
  Object.assign(s.enemies[2].intent,{damage:0,hex:3});
  const t=end(s);
  assert.equal(t.hex,3);
  const miss=play(t,false);
  assert.equal(miss.hex,3);
  const hit=play(miss),clean=play({...miss,hex:0});
  assert.equal(hit.enemy.hp+hit.enemy.block-clean.enemy.hp-clean.enemy.block,3);
  assert.equal(hit.hex||0,0);
  const noNew=reload(t);
  for(const e of noNew.enemies)e.intent.hex=0;
  assert.equal(end(sync(noNew)).hex||0,0);
});
suite('gap interruption is targeted, cannot be repeated on retarget, and reload cannot erase it',()=>{
  const s=controlled();
  const target=live(s).find(e=>globalThis.Gaps.get(choose(s,e.slot)));
  assert.ok(target);
  const x=choose(s,target.slot);
  const q=globalThis.Gaps.get(x),idx=q.options.indexOf(q.answer);
  const y=c.interrupt(x,idx),wrong=c.interrupt(x,(idx+1)%q.options.length);
  assert.equal(c.forecast(y).incoming,c.forecast(x).incoming-target.intent.damage);
  assert.equal(c.forecast(wrong).incoming,c.forecast(x).incoming);
  assert.equal(y.player.energy,x.player.energy-1);
  const z=choose(reload(y),(target.slot+1)%3);
  assert.equal(c.interrupt(z,idx),z);
  assert.equal(end(z).player.hp,z.player.hp-c.forecast(y).loss);
});
suite('all six kill orders: no premature victory, enemy action after KO, double loot, phantom turns or repeated progress',()=>{
  for(const kind of ['trio','finish'])for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
    const s=controlled(kind);
    for(const e of s.enemies)e.hp=1;
    const before=s.stats;
    const node=map.current(s.spire);
    let x=s;
    for(const i of order){
      x=choose(x,i);
      const q=c.play(x,x.hand[0].key);
      x=respond(reload(q),true,hero);
      assert.equal(x.enemies[i].hp,0);
      assert.equal(c.answer(x,0,hero),x);
      if(live(x).length){
        assert.equal(x.phase,'turn');
        assert.ok(x.enemy.hp>0);
        assert.equal(c.forecast(x).attacks[i],0);
        assert.equal(c.selectTarget(x,i),x);
        assert.equal(x.stats.kills,before.kills);
        assert.equal(x.stats.coins,before.coins);
        assert.equal(x.recovered||0,0);
        assert.ok(!x.bookmarkAvailable);
        assert.equal(c.advanceSpire(x,map.choices(x.spire)[0]?.id,options),x);
      }
    }
    assert.equal(x.phase,kind==='finish'?'complete':'victory');
    assert.equal(x.stats.kills,before.kills+1);
    assert.equal(x.stats.groupKills,(before.groupKills||0)+2);
    assert.equal(x.stats.coins,before.coins+node.reward);
    assert.equal(end(x),x);assert.equal(c.selectTarget(x,1),x);assert.equal(c.play(x,x.hand[0]?.key),x);
    const dest=map.choices(x.spire)[0];
    if(dest){
      const next=c.advanceSpire(reload(x),dest.id,options);
      assert.equal(next.stage,x.stage+1);
      assert.equal(c.advanceSpire(next,dest.id,options),next);
      assert.equal(next.stats.coins,x.stats.coins+(dest.effect?.coins||0));
      assert.equal(next.hex||0,0);
    }
  }
});
suite('all gap choices include one correct answer and three different alternatives, preserving multi-word distractors',()=>{
  const gaps=globalThis.Gaps;
  for(const row of gaps.rows){
    assert.equal(row.options.length,4,row.id);
    assert.equal(new Set(row.options).size,4,row.id);
    for(const retry of [false,true])for(let seed=1;seed<=6;seed++){
      const q=gaps.present(row,seed,retry);
      assert.equal(q.options.filter(x=>x===row.answer).length,1,row.id);
      if(row.id==='a02')assert.ok(q.options.includes('because of')&&q.answer==='because');
    }
  }
});
suite('chosen aid is interruptible by a real combo; casting on a different enemy does not cancel the support',()=>{
  const s=controlled();
  const combo=load('tower-combos');
  const pairs=s.hand.flatMap(card=>s.hand.filter(b=>b.key!==card.key&&combo.evaluate(card,b).label).map(b=>[card,b]));
  assert.ok(pairs.length);
  const [a,b]=pairs[0];
  for(const [kind,qty] of [['hex',2],['rally',2],['ward',4]]){
    Object.assign(s.enemies[2],{hp:100,maxHp:100,
      intent:{kind,counter:'combo',damage:0,block:0,label:kind,[kind]:qty,...(kind==='hex'?{}:{targetSlot:0})}});
    const first=respond(c.play(s,a.key),true,hero);
    const stop=respond(c.play(choose(first,2),b.key),true,hero);
    const ignore=respond(c.play(choose(first,1),b.key),true,hero);
    assert.ok(stop.lastCombo);
    assert.equal(stop.enemies[2].intent.kind,'stagger');
    assert.equal(ignore.enemies[2].intent.kind,kind);
    const measure=t=>kind==='hex'?t.hex:kind==='ward'?t.enemies[0].block:t.enemies[0].rally;
    assert.equal(measure(end(stop)),0);
    assert.equal(measure(end(ignore)),qty);
  }
});
suite('legacy single-target save continues without spawning extra enemies mid-question and joins the next formation',()=>{
  const solo=scene('duo');
  delete solo.enemies;delete solo.targetIndex;delete solo.hex;
  solo.enemy.hp=1;solo.enemy.block=0;
  assert.equal(map.validFormation(solo),true);
  const q=c.play(solo,solo.hand[0].key);
  assert.equal(c.selectTarget(q,1),q);
  assert.equal(map.validFormation(reload(q)),true);
  const won=respond(reload(q),true,hero);
  assert.equal(won.phase,'victory');
  assert.equal(won.stats.kills,solo.stats.kills+1);
  assert.equal(won.stats.coins,solo.stats.coins+solo.enemy.coins);
  const path=map.choices(won.spire).find(n=>n.monsterId&&n.lane!==1);
  assert.ok(path);
  const next=c.advanceSpire(reload(won),path.id,options);
  assert.equal(next.stage,solo.stage+1);
  assert.ok(next.enemies?.length>=2);
  assert.equal(map.validFormation(next),true);
});
