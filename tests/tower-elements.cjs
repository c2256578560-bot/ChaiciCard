// node --test tests/tower-elements.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const core = require('../docs/battle-core.js');
const load = name => fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8');
const all = Array.from(vm.runInNewContext(
  ['words','decks','cet6','app'].map(n=>load(n).split('const $ =')[0]).join('\n')+';words'));
const pack = ['read','books','learn','english','good'].map(key=>all.find(e=>e.key===key));
const ids = ['strike','guard','boost'];
const start = (owned=pack,opts={}) => core.start(owned,{tower:true,elements:ids,seed:177,...opts});
const reload = s => JSON.parse(JSON.stringify(s));
const turn = s => {
  const f=core.forecast(s), next=core.endTurn(s);
  assert.equal(f.loss,s.player.hp-next.player.hp);
  assert.equal(f.lethal,next.phase==='defeat');
  return next;
};
function play(s,key,correct=true) {
  const q=reload(core.play(s,key));
  assert.equal(q.phase,'question');
  return core.answer(q,q.question.options.findIndex(v=>(v===q._cards[key].meaning)===correct));
}
function win(s) {
  for(let i=0;i<40&&s.phase==='turn';i++) {
    const next=s.hand.filter(c=>c.cost<=s.player.energy).sort((a,b)=>b.damage-a.damage)[0];
    s=reload(next ? play(s,next.key) : turn(s));
  }
  assert.ok(['victory','complete'].includes(s.phase));
  return s;
}

test('element selection is owned-only; no borrowing, duplicate cards, hidden first picks or personal boosts',()=>{
  const elements=core.elements.map(e=>e.id);
  assert.deepEqual(new Set(all.map(core.elementOf)),new Set(elements));
  for(const bad of [null,[],['bogus'],['strike','strike'],['strike'],['strike','haste'],[...ids,'link']])
    assert.throws(()=>start([...pack,...pack],{elements:bad}),RangeError);
  const onlyOneGloss=pack.map(e=>({...e,meaning:'n.字'}));
  assert.throws(()=>start(onlyOneGloss,{elements:['guard']}),/释义/);
  const s=start(all,{firstKeys:['quickly','and','the'],levels:{read:5},elementLevels:{strike:2,guard:1}});
  assert.deepEqual(s.elements,ids);
  assert.equal(new Set(s.entries.map(e=>e.key)).size,15);
  assert.equal(Object.keys(s._cards).length,15);
  assert.equal(new Set(s.hand.map(e=>e.kind)).size,3);
  for(const [i,id] of ids.entries()) {
    const cards=Object.values(s._cards).map(e=>e.card).filter(c=>c.kind===id);
    assert.equal(cards.length,5);
    assert.ok(cards.every(c=>c.level===2-i));
  }
  assert.deepEqual(s,start(all,{elementLevels:{strike:2,guard:1}}));
  const single=start(all,{elements:['haste']});
  assert.ok(single.entries.every(e=>core.elementOf(e)==='haste'));
  assert.equal(single.hand.length,5);
  const skewed=start([...pack,...all.filter(e=>core.elementOf(e)==='guard')]);
  assert.equal(skewed.entries.length,15);
  assert.ok(skewed.hand.some(c=>c.key==='good'));
  assert.equal(start(pack,{levels:{read:5}})._cards.read.card.level,0);
});

test('weighted seeded draws favor due words without excluding others; 3 distinct translations required',()=>{
  const owned=all.filter(e=>core.elementOf(e)==='strike').slice(0,30);
  const target=owned[0].key, elements=['strike'];
  let boosted=0, normal=0, stillFresh=0;
  for(let seed=1;seed<=120;seed++) {
    const sampled=w=>start(owned,{elements,seed,weights:{[target]:w}}).hand.some(c=>c.key===target);
    boosted+=sampled(8);
    normal+=sampled(1);
    stillFresh+=sampled(.5);
  }
  assert.ok(boosted>normal*2 && normal>stillFresh && stillFresh>0);
  const aliases=owned.map((e,i)=>({...e,meaning:'n.'+(i<28?'相同':i===28?'不同':'变化')}));
  const weights=Object.fromEntries(aliases.slice(0,28).map(e=>[e.key,1000]));
  const s=start(aliases,{elements:['guard'],weights});
  assert.equal(s._meanings.length,3);
  assert.equal(core.play(s,s.hand[0].key).question.options.length,3);
});

test('stable spelling traits count exactly once on a correct answer, never on a miss',()=>{
  for(const e of all) {
    const c=core.preview(e), max=core.preview(e,5), t=core.traitOf(e);
    assert.deepEqual(t,c.trait);
    assert.deepEqual(t,max.trait);
    assert.equal(c.element,core.elementOf(e));
    assert.equal(t.damage+t.block+t.heal,1);
    assert.equal(max.damage,c.damage+10);
  }
  const fresh=turn(start());
  const missed=play(fresh,'books',false);
  assert.equal(missed.player.block,0);
  assert.equal(missed.player.hp,fresh.player.hp);
  assert.equal(play(fresh,'books').player.hp,Math.min(fresh.player.maxHp,fresh.player.hp+core.preview(pack[1]).heal));
  assert.equal(play(fresh,'read').player.block,core.preview(pack[0]).block);
  assert.equal(play(fresh,'learn').enemy.hp,fresh.enemy.hp-core.preview(pack[2]).damage);
});

test('element upgrades travel to every word, hand and reserve, surviving a pending question and a fresh floor',()=>{
  const q=core.play(start(),'read'), after=core.syncLevels(reload(q),{strike:3,read:5});
  assert.deepEqual(after.question,q.question);
  assert.equal(after.player.energy,q.player.energy);
  assert.equal(after._cards.read.card.level,3);
  assert.equal(after._cards.learn.card.level,3);
  assert.equal(after._cards.books.card.level,0);
  assert.equal(core.syncLevels(after,{strike:3}),after);
  const next=core.answer(after,after.question.options.indexOf(after._cards.read.meaning));
  assert.equal(next.enemy.hp,q.enemy.hp-core.preview(pack[0],3).damage);
  const first=win(next), snapshot=reload(first), options={entries:all};
  const owl=core.advance(first,0,'owl',options);
  assert.deepEqual(first,snapshot);
  assert.deepEqual(owl,core.advance(reload(first),0,'owl',options));
  assert.equal(owl.entries.length,15);
  assert.deepEqual(owl.elements,ids);
  assert.equal(owl.stats.coins,10);
  assert.deepEqual(owl.correctKeys,first.correctKeys);
  assert.ok(owl.hand.every(c=>c.damage===owl._cards[c.key].card.damage+2));
  assert.ok(Object.values(owl._cards).every(({card})=>card.level===(card.kind==='strike'?3:0)));
  const legacy=core.start(pack,{tower:true,seed:177,levels:{read:2}});
  const old=core.advance(win(legacy),0,'owl',options);
  assert.equal(old.elements,undefined);
  assert.equal(old._cards.read.card.level,2);
  assert.equal(old._cards.learn.card.level,0);
  assert.equal(old.entries.length,5);
});

test('all starter routes clear after reloading every answer; both charge interrupts update net HP forecast',()=>{
  const first=win(start());
  for(const [route,purse] of [['owl',14],['eclipse',26]]) {
    const second=win(core.advance(first,0,route,{entries:pack}));
    for(const [id,coins] of [['dragon',25],['prism',30]]) {
      const boss=core.advance(second,0,id,{entries:pack});
      const done=win(boss);
      assert.equal(done.phase,'complete');
      assert.equal(done.stats.coins,10+purse+coins);
      assert.equal(core.forecast(done).loss,0);
      const charge=id==='dragon'? turn(turn(boss)):turn(boss);
      assert.equal(charge.enemy.intent.kind,'charge');
      assert.match(core.forecast(charge).tip,id==='dragon'?/联招/:/再破 12 盾/);
      const staggered=play(play(charge,'read'),'learn');
      assert.equal(staggered.enemy.intent.kind,'stagger');
      assert.equal(core.forecast(staggered).incoming,4);
      turn(staggered);
    }
  }
});

test('risk and guards use present shields only; overkill is capped and pointless items cannot be spent',()=>{
  const s=start(), partial=play(s,'read'), safe=core.useItem(partial,'guard');
  const shield=core.preview(pack[0]).block;
  assert.equal(core.forecast(partial).loss,s.enemy.intent.damage-shield);
  assert.equal(core.forecast(partial).absorbed,shield);
  assert.equal(core.forecast(safe).guardUseful,false);
  assert.equal(core.useItem(safe,'guard'),safe);
  assert.equal(turn(safe).player.hp,36);
  const wounded={...partial,player:{...partial.player,hp:2}};
  assert.equal(core.forecast(wounded).loss,2);
  assert.equal(turn(wounded).phase,'defeat');
  const boss=core.advance(win(core.advance(win(s),0,'owl')),0,'dragon');
  const rest=turn(boss);
  assert.equal(core.forecast(rest).incoming,0);
  assert.equal(core.useItem(rest,'guard'),rest);
  assert.equal(turn(rest).enemy.block,7);
});
