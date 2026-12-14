const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(__dirname+'/../docs/'+p+'.js','utf8');
const fields={},saved={};
const ctx=vm.createContext({assert,console,window:null,document:{getElementById(id){
  return fields[id]??={addEventListener(name,fn){this[name]=fn},select(){},focus(){}};
}},localStorage:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v}});
ctx.window=ctx;
for(const p of ['words','decks','cet6','tower-recall','tower-combos','tower-sentence','battle-core'])vm.runInContext(read(p),ctx);
const app=read('app'),daily=read('daily');
vm.runInContext(app.split('function refreshCount')[0]+
  app.slice(app.indexOf("$('quizForm').addEventListener"),app.indexOf('let quizOpener'))+
  daily.split('function openElementPack')[0]+daily.slice(daily.indexOf('function weightedPick'),daily.indexOf('function reservePack'))+
`
const byKey=new Map(words.map(x=>[x.key,x])),profile={history:{}},pool=words.filter(x=>x.deck==='cet6');
assert.equal(words.length,byKey.size);
assert.equal(pool.length,3991);
assert.equal(words.filter(x=>x.deck==='cet4').length,1250);
assert(pool.every(x=>x.key.startsWith('cet6/') && x.tier.label && x.meaning && x.study[1]));
for(const e of pool){
  assert(e.ipa.trim() && e.study[2].toLowerCase().includes(e.word.toLowerCase()),e.word);
  assert(/[一-鿿]/.test(e.study[3]),e.word);
}
const core=ChaiciBattleCore;
for(let i=0;i<100;i++){
  const cards=choosePack('cet6',{fresh:[],correct:[]},'2026-12-14',!!(i%2));
  assert.equal(new Set(cards.map(x=>x.key)).size,5);
  assert(cards.every(x=>x.deck==='cet6'));
  if(i%2)assert(cards.some(x=>['SSR','SR'].includes(x.tier.id)));
}
for(const e of core.elements){
  console.log(e.id,elementCandidates("cet6",e.id).length);
  const cards=choosePack('cet6',{fresh:[],correct:[]},'2026-12-14',false,e.id);
  assert.equal(cards.length,5);
  assert(cards.every(x=>x.deck==='cet6'&&core.elementOf(x)===e.id));
}
const entries=pool.slice(0,25);
const run=core.start(entries,{tower:true,randomPool:true,seed:42});
const q=core.play(run,run.hand[0].key).question;
assert(q.key.startsWith('cet6/')&&q.options.length>=2);
assert(ChaiciTowerSentence.bank({entries}).available);
let misses=0,hits=0;
function recordMiss(){misses++}
function recordCorrect(){hits++}
quizEntry=entries[0];
for(const value of ['wrong',quizEntry.word.toUpperCase()]){
  $('quizAnswer').value=value;
  $('quizForm').submit({preventDefault(){}});
}
assert(misses===1&&hits===1&&learned.has(quizEntry.key));
console.log('CET6 OK',pool.length,core.elements.length,q);
`,ctx);
