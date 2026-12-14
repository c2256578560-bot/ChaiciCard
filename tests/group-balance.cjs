// Paired encounter comparison. No DOM, network, profile, timer or wallet state.
// GROUP_ROOT=path/to/old node tests/group-balance.cjs > solo.jsonl
// GROUP_MODE=focus,random GROUP_N=32 node tests/group-balance.cjs > groups.jsonl
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.env.GROUP_ROOT || path.join(__dirname,'..'));
const file=n=>path.join(root,'docs',n+'.js');
const load=n=>require(file(n));
const browser={};
const all=Array.from(vm.runInNewContext(['words','decks','cet6','phrases','gaps','app']
  .map(n=>fs.readFileSync(file(n),'utf8').split('const $ =')[0]).join('\n')+';words',browser));
const core=load('battle-core'),map=load('tower-spire'),sig=load('tower-signatures');
const combo=load('tower-combos'),sentence=load('tower-sentence'),status=load('tower-status');
const starter=all.filter(x=>['read','books','learn','english','evidence'].includes(x.key));
const cet4=all.filter(x=>x.deck==='cet4'&&!x.phrase),cet6=all.filter(x=>x.deck==='cet6'&&!x.phrase);
const phrases=all.filter(x=>x.phrase);
const reload=x=>JSON.parse(JSON.stringify(x));
function withBrowser(fn) {
  const vars=['Gaps','PhraseBook','PhraseMap'];
  const prev=vars.map(k=>[k,globalThis[k],Object.hasOwn(globalThis,k)]);
  try{ for(const k of vars)globalThis[k]=browser[k];return fn(); }
  finally{ for(const [k,v,had] of prev)if(had)globalThis[k]=v;else delete globalThis[k]; }
}
function pool(seed){
  return [...new Set([...starter,...cet4.slice(seed%1100,seed%1100+60),
    ...cet6.slice(seed%3900,seed%3900+40),...phrases.slice(seed%175,seed%175+20)])];
}
function initial({seed,id=0,power=1,rank=0,entries=pool(seed)}){
  const options={tower:true,randomPool:true,spire:true,seed,entries,weights:{},heroPower:power,
    elementLevels:Object.fromEntries(core.elements.map(e=>[e.id,rank]))};
  const s={...core.start(entries,options),heroId:id};
  return {s,options,hero:{id,power}};
}
function respond(q,correct,hero){
  assert.equal(q.phase,'question');
  const key=q.question.key,entry=q._cards[key];
  const answer=q.question.gap?entry.card.word:entry.meaning;
  const index=q.question.options.findIndex(word=>(word===answer)===correct);
  assert.ok(index>=0);
  const next=core.answer(q,index,hero);
  assert.equal(next.lastAnswer.correct,correct);
  return next;
}
// Same seed/stage/turn/ordinal => same answer. Target RNG is disjoint. This
// compares the same cohorts, not necessarily identical later hands: the game
// itself resamples its pile as decisions, defeats and tower visits diverge.
function roll(seed,s,extra){
  let n=(seed ^ Math.imul(s.stage,0x9e3779b1) ^ Math.imul(s.turn,0x85ebca6b) ^ Math.imul(extra,0x27d4eb2d))>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
const live=s=>(s.enemies||[s.enemy]).filter(e=>e.hp>0);
function aim(s,policy,seed,ord){
  if(!s.enemies)return s;
  const targets=live(s);
  if(targets.length<2)return s;
  const t=policy==='random'?targets[Math.floor(roll(seed,s,1000+ord)*targets.length)]:
    policy==='lead'?targets[0]:targets.sort((a,b)=>(a.hp+a.block)-(b.hp+b.block)||b.intent.damage-a.intent.damage)[0];
  const chosen=core.selectTarget(s,t.slot);
  assert.equal(chosen.enemy.id,t.id);
  assert.equal(chosen.enemy.slot,t.slot);
  return chosen;
}
function run(opts){
  const {seed,id=0,accuracy=.7,challenge=false,mode='focus',verify=false,spell=true,interrupt=true,visit}=opts;
  let {s,options,hero}=initial(opts);
  const {power}=hero;
  let targetRoll=0,round=0,casts=0,gaps=0,ord=0,turns=0,damage=0,incoming=0,blocks=0,enemies=0,groupTurns=0;
  const bands=Array.from({length:5},()=>({battles:0,duos:0,trios:0,hpLost:0,groupLost:0,groupRounds:0,peak:0}));
  for(let step=0;step<3000;step++){
    if(visit?.(s,{hero,options})===false)return s;
    if(verify){
      assert.equal(s.heroId,id);assert.equal(s.stage,map.current(s.spire).stage);
      assert.ok(s.player.hp>=0&&s.player.hp<=s.player.maxHp);
      assert.equal(new Set(s.hand.map(h=>h.key)).size,s.hand.length);
      if(s.enemies&&s.phase==='turn'){
        assert.ok(s.enemy.hp>0);assert.deepEqual(reload(s.enemy),reload(s.enemies[s.targetIndex]));
      }
    }
    if(['complete','defeat'].includes(s.phase))return {
      won:+(s.phase==='complete'),floor:s.stage,turns,damage,incoming,blocks,enemies,groupTurns,casts,gaps,
      q:s.stats.correct+s.stats.wrong,right:s.stats.correct,bands,route:s.spire.history};
    if(['stop','victory'].includes(s.phase)){
      const weight=n=>({elite:challenge?12:0,rest:7,event:6,shop:4,fight:2,boss:1})[n.kind]||0;
      const dest=map.choices(s.spire).sort((a,b)=>weight(b)-weight(a))[0];
      assert.ok(dest);
      const next=core.advanceSpire(s,dest.id,{...options,bookmark:s.player.hp<18?'spring':'edge'});
      assert.equal(next.stage,s.stage+1);
      s=verify?reload(next):next;ord=0;targetRoll=0;round=0;continue;
    }
    assert.equal(s.phase,'turn');
    const band=bands[Math.floor((s.stage-1)/8)];
    if(!round){
      const count=live(s).length;
      enemies+=count;band.battles++;band.duos+=+(count===2);band.trios+=+(count===3);
      round=1;
    }
    s=aim(s,mode,seed,targetRoll);
    if(spell&&s.ultimateReady){
      const ex=sentence.bank(s).examples.filter(e=>e?.ok).sort((x,y)=>y.damage-x.damage)[0];
      if(ex){
        const valid=sentence.evaluate(ex.tokens,s);
        if(valid.ok){s=core.castUltimate(s,valid);targetRoll++;continue;}
      }
    }
    const f=core.forecast(s);
    const score=k=>{
      const card=s._cards[k].card;
      const reaction=s.previous&&core.reactionFor(s.previous,card),pair=s.previous&&combo.evaluate(s.previous,card);
      return card.damage+(reaction?.damage||0)+(pair?.damage||0)+Math.min(card.block+(reaction?.block||0)+(pair?.block||0),f.loss)
        +(!s.hasteUsed?card.refund*5:0)+card.boost*.7+Math.min(s.player.maxHp-s.player.hp,card.heal)*1.4
        +(id===0&&pair?.resonance==='搭配共鸣'?power:0);
    };
    if(s.floorCorrect&&!s.signatureUsed){
      if(id===0&&!core.scholarOptions&&sig.canUse(s,id)){s=sig.use(s,id);casts++;continue;}
      if(id===0&&core.scholarOptions&&s.player.energy>0){
        const choices=core.scholarOptions(s);
        if(choices.length){
          const values=new Map([...s.hand.map(h=>h.key),...s._draw].map(k=>[k,score(k)]));
          const diff=o=>values.get(o.drawKey)-values.get(o.dropKey);
          const pick=choices.sort((a,b)=>diff(b)-diff(a))[0];
          if(pick.matched||diff(pick)>0){const next=sig.use(s,id,pick.dropKey,pick.drawKey,pick.matched);
            assert.notEqual(next,s);casts++;s=next;continue;}
        }
      }
      if((id===1||id===2&&(!s.player.energy||!s.hand.length))&&sig.canUse(s,id)){
        const next=sig.use(s,id);assert.notEqual(next,s);casts++;s=next;continue;
      }
    }
    if(s.player.energy){
      const gap=globalThis.Gaps.get(s);
      if(interrupt&&gap&&f.loss>=8&&s.player.energy===1&&s.enemy.hp>12){
        const i=gap.options.findIndex(t=>(t===gap.answer)===(roll(seed,s,99)<accuracy));
        const next=core.interrupt(s,i);assert.notEqual(next,s);gaps++;s=next;continue;
      }
      if(s.hand.length){
        const key=s.hand.map(h=>[h.key,score(h.key)]).sort((a,b)=>b[1]-a[1])[0][0];
        s=respond(core.play(s,key),roll(seed,s,++ord)<accuracy,hero);targetRoll++;continue;
      }
    }
    const forecast=core.forecast(s),history=s;
    const next=core.endTurn(s,{weights:s.floorWeights,hero});
    if(verify){
      assert.deepEqual(reload(next),reload(core.endTurn(reload(s),{weights:s.floorWeights,hero})));
    }
    const left=history.player.hp-forecast.loss;
    const expected=left?Math.min(history.player.maxHp,left+status.heal(status.read(history))):0;
    assert.equal(next.player.hp,expected,'HP disagrees with forecast: seed '+seed+' stage '+s.stage+' turn '+s.turn);
    assert.equal(forecast.lethal,next.phase==='defeat');
    damage+=forecast.loss;incoming+=forecast.incoming;blocks+=forecast.absorbed;
    band.hpLost+=forecast.loss;band.peak=Math.max(band.peak,forecast.incoming);
    if(s.enemies){groupTurns++;band.groupRounds++;band.groupLost+=forecast.loss;}
    s=verify?reload(next):next;ord=0;targetRoll=0;turns++;
  }
  throw Error('Unfinished expedition at '+s.stage);
}
const profiles=[
  {accuracy:.65,power:1,rank:0},{accuracy:.70,power:1,rank:0},{accuracy:.80,power:1,rank:0},
  {accuracy:.70,power:3,rank:0},{accuracy:.80,power:3,rank:2,challenge:true},{accuracy:1,power:3,rank:5,challenge:true}
];
function report(){
  const n=Number(process.env.GROUP_N||16);
  const modes=(process.env.GROUP_MODE||(core.selectTarget?'focus,random':'solo')).split(',');
  const tests=(process.env.GROUP_PROFILES||'0,1,2,3,4,5').split(',').map(Number);
  const ids=(process.env.GROUP_IDS||'0,1,2').split(',').map(Number);
  for(const p of tests)for(const id of ids)for(const mode of modes){
    if(mode!=='solo')assert.equal(typeof core.selectTarget,'function','No multi-target engine');
    const profile=profiles[p];
    const params={...profile,id,mode,interrupt:process.env.GROUP_INTERRUPT!=='0',spell:process.env.GROUP_SPELL!=='0'};
    const rows=Array.from({length:n},(_,i)=>run({...params,seed:137*(i+1)}));
    const sum=(k,a=rows)=>a.reduce((t,r)=>t+r[k],0);
    const r=x=>Number(x.toFixed(3));
    const battles=rows.flatMap(s=>s.bands),groups=sum('duos',battles)+sum('trios',battles);
    const bands=Array.from({length:5},(_,zone)=>{
      const bs=rows.map(s=>s.bands[zone]);
      return {zone:zone+1,battles:sum('battles',bs),duos:sum('duos',bs),trios:sum('trios',bs),
        damage:sum('hpLost',bs),groupLost:sum('groupLost',bs),peak:Math.max(...bs.map(t=>t.peak)),
        deaths:rows.filter(t=>!t.won&&Math.floor((t.floor-1)/8)===zone).length};
    });
    const wins=sum('won');
    console.log(JSON.stringify({profile:p,...params,n,wins,winRate:r(wins/n),
      floor:r(sum('floor')/n),totalDamage:sum('damage'),battles:sum('battles',battles),groups,groupLost:sum('groupLost',battles),
      perBattle:r(sum('damage')/sum('battles',battles)),answers:sum('q'),correct:sum('right'),gaps:sum('gaps'),
      turns:sum('turns'),bands,clears:rows.map(t=>t.won).join(''),deaths:rows.map(t=>t.won?0:t.floor)}));
  }
}
module.exports={core,map,sig,sentence,status,initial,run,respond,live,withBrowser,reload,load,root};
if(require.main===module)withBrowser(report);
