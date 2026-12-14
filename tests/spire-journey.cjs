// Independent traversal through public game rules. No web APIs or mutable global data.
// node --test tests/spire-journey.cjs
// SPIRE_SIM=24 node --test tests/spire-journey.cjs  # optional multi-policy estimates
'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.env.SPIRE_ROOT||path.join(__dirname,'..'));
const mod=n=>require(path.join(root,'docs',n+'.js'));
const c=mod('battle-core'), map=mod('tower-spire'), b=mod('tower-bestiary'), spell=mod('tower-sentence');
const all=vm.runInNewContext(['words','decks','app'].map(n=>fs.readFileSync(path.join(root,'docs',n+'.js'),'utf8').split('const $ =')[0]).join('\n')+';words');
const en=all.filter(x=>x.deck==='cet4');
const first=en.filter(x=>['read','books','learn','english','weather'].includes(x.key));
const restore=x=>JSON.parse(JSON.stringify(x));
const draw=(entries,seed=0,opts={})=>c.start(entries,{tower:true,randomPool:true,spire:true,seed,...opts});
function resolve(s,key,hero,ok=true){
  const q=c.play(s,key);
  assert.equal(q.phase,'question');
  const i=q.question.options.findIndex(t=>(t===q._cards[key].meaning)===ok);
  assert.notEqual(i,-1);
  return c.answer(q,i,hero);
}

test('campaign starts with a teachable reaction; no paid gear; reject skips, abandonments and double rewards',()=>{
  const hero={id:0,power:1};
  const s=draw(first,74,{tutorial:true,heroPower:hero.power});
  assert.equal(s.player.hp,36); assert.equal(s.enemy.hp,40);
  assert.equal(s.stages,40);
  assert.equal(c.advanceSpire(s,map.choices(s.spire)[0].id,{entries:first}),s);
  const q=c.play(s,'read');
  assert.equal(c.endTurn(q),q);
  assert.equal(c.play(q,'learn'),q);
  assert.equal(c.advanceSpire(q,map.choices(q.spire)[0].id,{entries:first}),q);
  const a=resolve(s,'read',hero);
  const r=resolve(a,'books',hero);
  assert.equal(r.stats.combos,1);
  assert.equal(r.lastReaction.label,'熔铸');
  assert.equal(r.stats.reactions,1);
  assert.equal(r.ultimateReady,true);
  const tokens='I can read books and I can learn English'.split(' ');
  const candidate=spell.evaluate(tokens,r);
  assert.equal(candidate.damage,32);assert.equal(candidate.ok,true);
  const v=c.castUltimate(r,candidate);
  assert.equal(v.phase,'victory'); assert.equal(v.stats.kills,1);
  assert.equal(c.castUltimate(v,candidate),v);assert.equal(c.endTurn(v),v);
  assert.equal(c.advanceSpire(v,'not-a-real-node',{entries:first}),v);
  const paths=map.choices(v.spire); assert.ok(paths.length>1);
  const snap=JSON.stringify(v);
  for(const dest of paths){
    const next=c.advanceSpire(v,dest.id,{entries:first});
    assert.equal(map.current(next.spire).id,dest.id);
    assert.equal(next.stage,2); assert.equal(next.stats.kills,1);
    assert.equal(c.advanceSpire(next,dest.id,{entries:first}),next);
    assert.equal(JSON.stringify(v),snap);
    assert.equal(JSON.stringify(c.advanceSpire(restore(v),dest.id,{entries:first})),JSON.stringify(next));
  }
  let lost=s;
  for(let n=0;n<30 && lost.phase!=='defeat';n++)lost=c.endTurn(lost);
  assert.equal(lost.phase,'defeat'); assert.equal(lost.stats.coins,0);
  assert.equal(c.advanceSpire(lost,paths[0].id,{entries:first}),lost);
});

function journey({seed,heroId=0,rank=0,accuracy=1,entries=first,style='safe',ults=true,verify=false}){
  const hero={id:heroId,power:rank===5?3:1};
  const opts={heroPower:hero.power,elementLevels:Object.fromEntries(c.elements.map(e=>[e.id,rank]))};
  let randState=seed;
  const rand=()=>((randState=(Math.imul(randState,1664525)+1013904223)>>>0)/4294967296);
  let s=draw(entries,seed,opts), turns=0, total=0, earned=0, bosses=0, minHp=36, events=0;
  const ids=[], line=[];
  for(let i=0;i<1800;i++){
    if(verify){
      assert.ok(s.player.hp>=0 && s.player.hp<=s.player.maxHp && s.player.maxHp<=60);
      assert.ok(s._power<=7);
      assert.equal(s.stage,map.current(s.spire).stage);
      assert.equal(s.spire.history.length,s.stage);
      assert.equal(s.stats.coins,earned);
      assert.equal(new Set(s.hand.map(c=>c.key)).size,s.hand.length);
      assert.ok(s.entries.length<=15 && s.entries.length>=5);
    }
    minHp=Math.min(minHp,s.player.hp);
    if(s.phase==='complete'||s.phase==='defeat'){
      return {win:s.phase==='complete',floor:s.stage,turns,questions:total,gold:earned,bosses,events,minHp,
        kills:s.stats.kills,ults:s.stats.ultimates,ids,line};
    }
    if(s.phase==='victory'||s.phase==='stop'){
      const choices=map.choices(s.spire);
      assert.ok(choices.length>0,'No next step at '+s.stage);
      const score=n=>{
        const hurt=s.player.maxHp-s.player.hp;
        if(style==='elite')return {elite:10,rest:6,event:5,shop:3,fight:2,boss:1}[n.kind];
        if(style==='safe')return {elite:0,rest:hurt>5?15:3,event:12,shop:6,fight:1,boss:1}[n.kind];
        return 0;
      };
      const dest=style==='random'?choices[Math.floor(rand()*choices.length)]:[...choices].sort((a,b)=>score(b)-score(a))[0];
      const a=c.advanceSpire(s,dest.id,{...opts,entries,bookmark:s.player.hp<18?'spring':'edge'});
      if(verify){
        assert.equal(a.stage,s.stage+1);
        assert.equal(map.current(a.spire).id,dest.id);
        assert.equal(a.stats.kills,s.stats.kills);
        assert.ok(map.valid(a.spire));
        assert.equal(JSON.stringify(c.advanceSpire(restore(s),dest.id,{...opts,entries,bookmark:s.player.hp<18?'spring':'edge'})),JSON.stringify(a),'reload must not reroll');
      }
      line.push(dest.kind);
      if(dest.monsterId){
        assert.equal(a.enemy.id,dest.monsterId);assert.equal(a.phase,'turn');
        assert.equal(a.enemy.hp,a.enemy.maxHp);
        assert.equal(a.turn,1);assert.equal(a.ultimateReady,false);
      }else{
        events++;
        assert.equal(a.phase,'stop');earned+=dest.effect?.coins||0;
      }
      s=a;continue;
    }
    assert.equal(s.phase,'turn');
    const forecast=c.forecast(s);
    if(ults&&s.ultimateReady){
      const candidates=spell.bank(s).examples.filter(Boolean).sort((a,b)=>b.damage-a.damage);
      if(candidates[0]){
        const valid=spell.evaluate(candidates[0].tokens,s);
        assert.equal(valid.ok,true);
        s=c.castUltimate(s,valid);
      }else throw Error('No sentence for '+s.entries.map(e=>e.word));
    }else if(s.player.energy>0&&s.hand.length){
      const score=card=>card.damage+Math.min(card.block,forecast.loss)*.92+
          4*card.refund+.6*card.boost+Math.min(card.heal,s.player.maxHp-s.player.hp);
      const card=[...s.hand].sort((x,y)=>score(y)-score(x))[0];
      total++;
      s=resolve(s,card.key,hero,rand()<accuracy);
    }else{
      const old=s;
      s=c.endTurn(s);turns++;
      const surviving=old.player.hp-forecast.loss;
      const regen=surviving>0 && old.statusEffects?.regen ? 2 : 0;
      assert.equal(s.player.hp,Math.min(old.player.maxHp,surviving+regen));
      assert.deepEqual(s.statusEffects,{});
    }
    if(s.phase==='victory'||s.phase==='complete'){
      earned+=s.enemy.coins; ids.push(s.enemy.id);
      if(s.enemy.boss)bosses++;
      if(verify)assert.equal(s.stats.coins,earned);
    }
  }
  throw new Error('Campaign stuck at '+s.stage+' / '+s.phase);
}

test('40 nodes through real battles, five zone bosses, round-trip saves and no duplicate ledger entries',()=>{
  for(const [seed,heroId,style] of [[29,0,'safe'],[17,1,'elite'],[711,2,'random']]){
    const r=journey({seed,heroId,style,verify:true});
    assert.equal(r.win,true,JSON.stringify(r));
    assert.equal(r.floor,40);assert.equal(r.bosses,5);assert.equal(r.kills+r.events,40);
    assert.ok(r.ults>=1);assert.ok(r.events>0);
    assert.ok(r.ids.every(id=>b.byId(id)));
    console.log({seed,heroId,style,kills:r.kills,events:r.events,questions:r.questions,coins:r.gold});
  }
});

if(+process.env.SPIRE_SIM>0)test('optional estimates, deterministic greedy policy, no purchases / items / retries',()=>{
  const n=Math.min(512,Number(process.env.SPIRE_SIM));
  for(const [deck,rank,accuracy,style,ults] of [
    ['starter',0,1,'safe',true],['starter',0,.80,'safe',true],['starter',0,.6,'safe',true],
    ['vocab',0,1,'safe',true],['vocab',0,.85,'safe',true],['vocab',0,.75,'safe',true],
    ['vocab',0,.6,'safe',true],['vocab',0,.5,'safe',true],['vocab',0,.75,'elite',false],['vocab',0,.85,'elite',true],['vocab',2,.85,'random',true],['vocab',5,.85,'elite',true],
    ['vocab',0,1,'safe',false],['vocab',2,.8,'random',false],
  ]){
    const result=[];
    for(let i=0;i<n;i++){
      const seed=137*(i+1),entries=deck==='starter'?first:en.slice(seed%1100,seed%1100+100);
      result.push(journey({seed,entries,rank,accuracy,heroId:i%3,style,ults}));
    }
    const avg=k=>(result.reduce((s,r)=>s+(+r[k]),0)/n).toFixed(1);
    console.log({deck,rank,accuracy,style,ults,n,wins:result.filter(r=>r.win).length,avgFloor:avg('floor'),
      avgQuestions:avg('questions'),avgCoins:avg('gold'),avgFights:avg('kills')});
  }
});
