const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(__dirname+'/../docs/'+n+'.js','utf8');
const picker={value:'word'};
const ctx=vm.createContext({assert,console,picker,document:{getElementById:id=>id==='packType'?picker:null},localStorage:{getItem(){return null}}});
ctx.window=ctx;
for(const n of ['words','decks','cet6','phrases','gaps','tower-recall','tower-combos','tower-sentence','battle-core'])vm.runInContext(read(n),ctx);
const daily=read('daily');
vm.runInContext(read('app').split('function refreshCount')[0]+daily.split('function openElementPack')[0]+
 daily.slice(daily.indexOf('function weightedPick'),daily.indexOf('function reservePack'))+`
const core=ChaiciBattleCore, recall=ChaiciRecallWeights;
const profile={history:{}}, all=new Map(words.map(e=>[e.key,e]));
const empty=()=>({fresh:[],correct:[],exposures:{},lastPack:[]});
const date='2026-12-14',now=Date.parse(date);
Date.now=()=>now;
assert.equal(PhraseMap.size,200);
assert.equal(new Set(PhraseBook.map(p=>p.word)).size,200);
for(const p of PhraseBook){
  assert(p.study.every(Boolean)&&p.sources.length&&p.gap.includes('___'));
  const opts={entries:[all.get(p.key)]},bank=ChaiciTowerSentence.bank(opts);
  const tokens=bank.examples[0].tokens;
  assert(tokens.includes(p.word));
  assert(ChaiciTowerSentence.evaluate(tokens,opts).ok,p.word);
  assert(!ChaiciTowerSentence.evaluate([...tokens,p.word],opts).ok);
}
for(const deck of ['cet4','cet6']){
  picker.value='phrase';
  assert.equal(elementCandidates(deck,'all').length,deck==='cet4'?120:80);
  for(const kind of ['phrase','word']){
    picker.value=kind;
    for(const el of ['all',...core.elements.map(e=>e.id)]){
      const pool=elementCandidates(deck,el);
      if(pool.length<5)continue;
      const target=pool[0];
      profile.history[target.key]={starred:true,wrong:true};
      for(const shiny of [true,false]){
        if(!qualifiesElementPack(deck,el,shiny))continue;
        const group=choosePack(deck,empty(),date,shiny,el);
        assert.equal(new Set(group.map(e=>e.key)).size,5);
        assert(group.every(e=>e.deck===deck && !!e.phrase===(kind==='phrase') && pool.includes(e)));
        if(shiny)assert(group.some(e=>['SR','SSR'].includes(e.tier.id)));
        if(!shiny&&el!=='all')assert(group.includes(target));
      }
    }
  }
}
const sample=words.filter(e=>e.phrase).slice(0,5);
const open=entries=>core.start(entries,{seed:731,tower:true,randomPool:true});
const a=open(sample);
for(const card of a.hand){
 const p=core.play(a,card.key);
 assert(p.question.gap && p.question.options.length===4);
 const played=core.answer(JSON.parse(JSON.stringify(p)),p.question.options.indexOf(card.word));
 assert(played.lastAnswer.correct);
}
assert.equal(new Set(Gaps.rows.map(q=>q.id)).size,40);
for(const q of Gaps.rows){
 assert(q.text!==q.retry&&q.retry.includes('___')&&q.text.includes('___'));
 assert.equal(new Set(q.options).size,4);
}
assert.equal(Gaps.rows.filter(q=>q.type==='p').length,20);
const basic=open(words.slice(0,8));
for(const role of ['normal','elite','boss']){
 const s={...basic,enemy:{...basic.enemy,[role]:true}};
 const q=Gaps.get(s);
 assert(({normal:'p',elite:'r',boss:'ao'})[role].includes(q.type));
 const idx=q.options.indexOf(q.answer);
 const ok=core.interrupt(s,idx),bad=core.interrupt(s,(idx+1)%4);
 assert.equal(ok.player.energy,s.player.energy-1);
 assert.equal(bad.player.energy,s.player.energy-1);
 assert.equal(core.endTurn(ok).player.hp,s.player.hp);
 assert.equal(bad.player.hp,s.player.hp);
 assert.equal(core.endTurn(bad).player.hp,s.player.hp-core.forecast(s).loss);
 assert.equal(core.endTurn(bad).player.hp,core.endTurn(s).player.hp);
 assert.equal(core.interrupt(bad,idx),bad);
 assert.equal(core.interrupt(ok,idx),ok);
}
const keys='at took the of in read books learn english evidence impact critical decline contribute approach assume potential benefit complex mental academic financial demand shift'.split(' ');
const list=keys.map(k=>all.get(k));
keys.forEach(k=>collection.add(k));
picker.value='word';
// Paired fixed collection. Update only recency to isolate the effect of one star.
function simulate(mode,starred){
 let seed=20261214;
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const day=empty(), target='impact';
 const history=profile.history=Object.fromEntries(keys.map(k=>[k,{due:date,starred:k===target&&starred}]));
 let hit=0,base=0,repeated=0;
 for(let i=0;i<1000;i++){
   const group=mode==='pack'?choosePack('cet4',day,date):
     core.start(list,{tower:true,randomPool:true,seed:i+20261214,
       weights:Object.fromEntries(list.map(e=>[e.key,recall.priority(e,history,now)]))}).hand;
   assert.equal(new Set(group.map(e=>e.key)).size,5);
   const next=group.map(e=>e.key);
   hit+=next.includes(target);
   base+=group.filter(e=>e.tier.id==='N').length;
   repeated+=next.filter(k=>day.lastPack.includes(k)).length;
   if(mode==='battle')for(const k of keys)history[k].lastDeal=next.includes(k)?now:0;
   day.lastPack=next;
 }
 console.log({mode,starred,hit,base,repeated});
 assert(base<500 && hit<850);
 return hit;
}
for(const mode of ['pack','battle']){
 const before=simulate(mode,false),after=simulate(mode,true);
 assert(after>before*1.5);
}
`,ctx);
