// Independently verify 引锋 in the real CET-4 corpus: node --test tests/tower-vanguard.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const core = require('../docs/battle-core.js');
const corpus = vm.runInNewContext(['words','decks','app'].map(name =>
  fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8').split('const $ =')[0]).join('\n') + ';words');
const entries = ['be','good','read','books','learn'].map(key => corpus.find(w=>w.key===key));
const lookup = key => entries.find(e=>e.key===key);
const roundtrip = state => JSON.parse(JSON.stringify(state));
const start = (opts={}) => core.start(entries,{tower:true,elements:['strike','guard','boost'],seed:602,...opts});
const card = (s,key) => s.hand.find(c=>c.key===key);
function resolve(s,key,correct=true){
  const pending = roundtrip(core.play(s,key));
  assert.equal(pending.phase,'question');
  assert.equal(pending.question.key,key);
  const index = pending.question.options.findIndex(v=>(v===pending._cards[key].meaning)===correct);
  assert.ok(index>=0);
  return core.answer(pending,index);
}
function actualHit(before,after,entry){
  const shield = before.enemy.block;
  const total = entry.damage+(after.lastCombo?.damage||0)+(after.lastReaction?.damage||0);
  assert.equal(before.enemy.hp-after.enemy.hp,Math.min(before.enemy.hp,Math.max(0,total-shield)));
}

test('引锋 on real words trades 1 immediate damage for +2 next correct; stacks with adjective skill',()=>{
  for(const key of ['be','good']){
    const word=lookup(key), old=core.preview(word,0,{legacy:true}), current=core.preview(word);
    assert.equal(current.path,'vanguard');
    assert.equal(current.damage,old.damage-1);
    assert.equal(current.boost,old.boost+2);
    const first=start();
    const next=resolve(first,key);
    actualHit(first,next,card(first,key));
    assert.equal(next.boost,key==='good'?5:2);
    const primed=card(next,'read');
    assert.equal(primed.damage,core.preview(lookup('read')).damage+next.boost);
    const hit=resolve(next,'read');
    actualHit(next,hit,primed);
    assert.equal(hit.boost,0,'consume the prime once; read has no own priming skill');
    assert.ok(hit.hand.every(c=>c.damage===hit._cards[c.key].card.damage),'remaining hand loses the prime');
  }
});

test('引锋 only activates on success, survives a failed follow-up and never crosses a turn',()=>{
  const s=start(), wrongFirst=resolve(s,'be',false);
  assert.equal(wrongFirst.boost,0);
  assert.equal(wrongFirst.enemy.hp,s.enemy.hp);

  const primed=roundtrip(resolve(s,'be'));
  const wrongFollowup=resolve(primed,'read',false);
  assert.equal(wrongFollowup.boost,2);
  assert.equal(wrongFollowup.previous,null,'miss breaks the reaction/word chain, not the next-correct prime');
  const target=card(wrongFollowup,'books');
  assert.equal(target.damage,core.preview(lookup('books')).damage+2);
  const hit=resolve(wrongFollowup,'books');
  assert.equal(hit.lastReaction,null);
  assert.equal(hit.lastCombo,null);
  actualHit(wrongFollowup,hit,target);
  assert.equal(hit.boost,0);

  const next=roundtrip(core.endTurn(primed));
  assert.equal(next.turn,primed.turn+1);
  assert.equal(next.boost,0);
  assert.ok(next.hand.every(c=>c.damage===next._cards[c.key].card.damage));
});

test('a new 引锋 prime replaces the spent one and legacy saves do not acquire it',()=>{
  const a=resolve(start(),'be'), b=resolve(a,'good');
  actualHit(a,b,card(a,'good'));
  assert.equal(b.boost,5,'spent +2 does not carry forward; adjective +3 and 引锋 +2 form a new +5');
  const legacy=start({reactionRules:false});
  assert.equal(legacy.reactionRules,undefined);
  assert.equal(card(legacy,'be').path,undefined);
  assert.equal(card(legacy,'be').damage,core.preview(lookup('be'),0,{legacy:true}).damage);
  assert.equal(resolve(legacy,'be').boost,0);
  assert.equal(resolve(legacy,'good').boost,3);
});
