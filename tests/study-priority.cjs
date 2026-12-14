const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(__dirname+'/../docs/'+n+'.js','utf8');
const context=vm.createContext({assert,console,localStorage:{getItem(){return null}},document:{}});
context.window=context;
for(const p of ['words','decks','cet6','tower-recall','tower-combos','battle-core'])vm.runInContext(read(p),context);
const d=read('daily'),club=read('club');
vm.runInContext(read('app').split('function refreshCount')[0]+d.split('function openElementPack')[0]+
 d.slice(d.indexOf('function weightedPick'),d.indexOf('function reservePack'))+
 club.slice(club.indexOf('function starButton'),club.indexOf('function recordMiss'))+`
let seed=137;
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const byKey=new Map(words.map(e=>[e.key,e])), core=ChaiciBattleCore, recall=ChaiciRecallWeights;
let profile={history:{}};
const day={fresh:[],correct:[],exposures:{}},date='2026-12-14';
const pack=()=>choosePack('cet4',day,date);
const weights=(list,h={})=>Object.fromEntries(list.map(e=>[e.key,recall.priority(e,h)]));
for(const k of ['the','at','took','have','read','books','learn','english'])assert.equal(byKey.get(k).tier.id,'N',k);
const tutorial=pack().map(e=>e.key);
for(const k of ['read','books','learn','english'])assert(tutorial.includes(k));
collection.add('cet6/abandon');
const counts={N:0,R:0,SR:0,SSR:0};
for(let i=0;i<1000;i++){
 const p=pack();
 assert.equal(new Set(p.map(e=>e.key)).size,5);
 p.forEach(e=>counts[e.tier.id]++);
}
console.log('CET4 fresh, 5000 cards',counts);
assert(counts.N<500);
const list=['at','took','the','of','in','evidence','impact','critical','decline','contribute','approach','assume','potential','benefit','complex','mental','academic','financial','demand','shift'].map(k=>byKey.get(k));
let base=0,star=0,baseline=0,hard=0,repeat=0;
for(let i=0;i<1000;i++){
 const start=weights=>core.start(list,{tower:true,randomPool:true,seed:i,weights});
 const has=(s,k)=>s.hand.some(c=>c.key===k);
 const a=start(weights(list)),b=start(weights(list,{at:{starred:true}}));
 base+=has(a,'at')+has(a,'took');
 baseline+=has(start(undefined),'at')+has(start(undefined),'took');
 star+=has(b,'at');hard+=has(a,'impact');
 const after=core.endTurn(a,{weights:weights(a.entries)});
 repeat+=after.hand.filter(e=>has(a,e.key)).length;
 assert.equal(new Set(after.hand.map(x=>x.key)).size,5);
}
console.log({baseline,base,star,hard,repeat});
assert(base<baseline/5 && star>base*4 && hard>base*4 && repeat<1000);
const clubKey='test',toast=()=>{},readProfile=()=>JSON.parse(localStorage.state||'{"history":{}}');
const controls=[];
document.createElement=()=>({dataset:{},setAttribute(k,v){this[k]=v}});
document.querySelectorAll=()=>controls;
document.getElementById=()=>null;
localStorage.setItem=(_,s)=>localStorage.state=s;
collection.add('at');
const btn=starButton(byKey.get('at'));controls.push(btn);
btn.onclick({stopPropagation(){}});
assert(readProfile().history.at.starred && btn['aria-pressed']==='true');
const appearances=Array.from({length:50},()=>pack()).filter(p=>p.some(e=>e.key==='at')).length;
assert(appearances>5 && appearances<47);
day.lastPack=['at'];assert(!pack().some(e=>e.key==='at'));
btn.onclick({stopPropagation(){}});
assert(!readProfile().history.at.starred && btn['aria-pressed']==='false');
assert.equal(byKey.get('at').tier.id,'N');
for(const deck of ['cet4','cet6']){
 const candidates=words.filter(e=>e.deck===deck);
 for(let i=0;i<60;i++){
   const p=choosePack(deck,day,date,true);
   assert(p.some(e=>['SR','SSR'].includes(e.tier.id)));
   assert.equal(new Set(p.map(x=>x.key)).size,5);
 }
 for(const el of core.elements){
   const pool=elementCandidates(deck,el.id);
   if(pool.length>=5)assert.equal(choosePack(deck,day,date,false,el.id).length,5);
 }
}
`,context);
