#!/usr/bin/env node
// All decks combined as if collected. No localStorage or live-site mutations.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]??process.cwd(),'docs');
const core=require(path.join(dir,'battle-core.js'));
const src=['words.js','decks.js','cet6.js','notes.js','app.js'].map(name=>{
  const s=fs.readFileSync(path.join(dir,name),'utf8');
  return name==='app.js'?s.split('const $ =')[0]:s;
}).join('\n');
const {words,notes}=vm.runInNewContext(src+'\n;({words,notes})');
assert.equal(words.length,5241); assert.equal(new Set(words.map(w=>w.key)).size,words.length);
assert.ok(words.every(e=>Array.isArray(e.study||notes[e.key]||notes[e.word.toLowerCase()])));
const s=core.start(words,{seed:42});
const keys=Object.keys(s._cards), bad=keys.filter(k=>!/[一-龥]/.test(s._cards[k].meaning));
console.log('All decks:',keys.length,'distinct glosses',s._meanings.length,'without Han chars',bad.length,bad.slice(0,10));
let shown=0;
for(const deck of ['cet4','cet6']){
 const deckWords=words.filter(w=>w.deck===deck);
 for(let n=0;n+5<=deckWords.length;n+=5){
  const owned=deckWords.slice(n,n+5);
  const state=core.start(owned,{seed:n+1});
  assert.equal(state.hand.length,5);
  for(const card of state.hand){
   const q=core.play(state,card.key);
   const a=q.question.options;
   assert.ok(a.length>=3 && new Set(a).size===a.length);
   const good=a.indexOf(q._cards[card.key].meaning);assert.notEqual(good,-1);
   assert.equal(core.answer(q,good).lastAnswer.correct,true);
   assert.equal(core.answer(q,(good+1)%a.length).lastAnswer.correct,false);
   shown++;
  }
 }
}
console.log('Verified distinct owned-card options and right/wrong answer for '+shown+' cards in '+(shown/5)+' disjoint 5-word collections.');
