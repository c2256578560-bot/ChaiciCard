/* Run from the repository root: node --test tests/battle-core.cjs */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {start,play,answer,endTurn,advance} = require('../docs/battle-core.js');
const source = file => fs.readFileSync(path.join(__dirname,'../docs',file),'utf8');
const list = vm.runInNewContext(source('words.js')+';'+source('decks.js')+';({wordData,decks})');
const owned = [
  ...list.wordData.map(([word,ipa,meaning])=>({key:word,deck:'cet4',word,ipa,meaning,tier:{id:'N'}})),
  ...Object.entries(list.decks).flatMap(([deck,pack])=>(pack.rows||[]).map(([word,ipa,meaning])=>
    ({key:deck+'/'+word,word,deck,ipa,meaning,tier:{id:'SSR'}})))
];
const pack = owned.slice(0,5);
const run = (entries = pack) => start(entries, {seed:'pilot'});
const pick = (s,correct=true) => s.question.options.findIndex(o => (o === s._cards[s.question.key].meaning) === correct);
const freeze = o => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    Object.values(o).forEach(freeze);
  }
  return o;
};

test('works as a classic browser script with no DOM or storage', () => {
  const context = {};
  vm.runInNewContext(source('battle-core.js'),context);
  assert.equal(context.ChaiciBattleCore.start(pack).stage, 1);
});

test('requires five owned keys and at least three distinct options; no borrowed cards', () => {
  assert.throws(() => start(pack.slice(0,4)), RangeError);
  assert.throws(() => start([pack[0], ...pack.slice(0,4)]), RangeError);
  assert.throws(() => start(pack.map((e,i)=>({...e,meaning:i%2?'太阳':'地球'}))),RangeError);
  const s = run(pack.map((e,i)=>({...e,meaning:['太阳','地球','月亮'][i%3]})));
  const q = play(s,s.hand[0].key).question;
  assert.equal(q.options.length, 3);
  assert.equal(new Set(q.options).size, 3);
  assert.deepEqual(q.options.slice().sort(), ['太阳','地球','月亮'].sort());
});

test('owned recent pack first, no duplicated or unowned preferred keys', () => {
  const entries = owned.slice(0,15);
  const recent = [entries[8],entries[4],entries[11],entries[12],entries[3]].map(e=>e.key);
  const s = start(entries,{seed:'newest',firstKeys:['not-owned',recent[0],...recent]});
  assert.deepEqual(s.hand.map(e=>e.key),recent);
  assert.equal(s.drawCount,10);
  assert.equal(s.discardCount,0);
  assert.equal(play(s,'not-owned'),s);
  assert.equal(play(s,entries[10].key),s);
  assert.deepEqual(run(entries),run(entries));
});

test('phase lock; incorrect answer spends cost, reveals correction, cannot retry or skip', () => {
  const s = freeze(run());
  const card = s.hand[0];
  const q = freeze(play(s,card.key));
  assert.equal(q.phase,'question');
  assert.equal(q.player.energy,s.player.energy-card.cost);
  assert.equal(q.question.key,card.key);
  assert.equal(play(q,q.hand[1].key),q);
  assert.equal(endTurn(q),q);
  assert.equal(advance(q),q);
  for (const i of [-1,1.2,0.5,undefined,null,'0',999,NaN]) assert.equal(answer(q,i),q);
  const after = freeze(answer(q,pick(q,false)));
  assert.equal(after.phase,'turn');
  assert.equal(after.player.energy,q.player.energy);
  assert.equal(after.enemy.hp,s.enemy.hp);
  assert.equal(after.lastAnswer.correct,false);
  assert.equal(after.stats.wrong,1);
  assert.equal(after.hand.length,4);
  assert.equal(after.discardCount,1);
  assert.equal(after.lastAnswer.meaning,s._cards[card.key].meaning);
  assert.equal(answer(after,pick(q)),after);
  assert.equal(play(after,card.key),after);
  assert.equal(advance(after),after);
  assert.equal(s.player.energy,3);
  assert.equal(s.hand.length,5);
});

test('energy cannot go below zero; unused and discarded cards form the next hands', () => {
  let s = freeze(run(owned.slice(0,7)));
  for(let t=0;t<3;t++){
    const seen = new Set();
    while(s.hand.some(c=>c.cost<=s.player.energy)) {
      const c = s.hand.find(c=>c.cost<=s.player.energy);
      assert.ok(!seen.has(c.key));
      seen.add(c.key);
      const q = play(s,c.key);
      s=freeze(answer(q,pick(q,false)));
    }
    assert.equal(play(s,s.hand[0].key),s);
    assert.ok(s.player.energy>=0);
    const previous = s;
    s=freeze(endTurn(s));
    assert.equal(s.hand.length,5);
    assert.equal(new Set(s.hand.map(c=>c.key)).size,5);
    assert.equal(s.drawCount + s.discardCount + s.hand.length,7);
    assert.equal(s.player.energy,3);
    assert.equal(s.turn,previous.turn + 1);
  }
});

test('defence, enemy intent, timed shield expiration, damage absorbed before HP, capped healing', () => {
  const first = run();
  const shield = first.hand.find(c=>c.kind==='guard');
  const q = play(first,shield.key);
  const defended = answer(q,pick(q));
  assert.equal(defended.player.block,shield.block);
  let s = endTurn(defended);
  assert.equal(s.player.hp, first.player.hp - Math.max(0, first.enemy.intent.damage - shield.block));
  assert.equal(s.player.block,0);
  const heal = s.hand.find(c=>c.kind==='drain');
  let a = play(s,heal.key);
  s = answer(a,pick(a));
  assert.equal(s.player.hp,s.player.maxHp);
  const move = s.enemy.intent;
  assert.ok(move.block > 0);
  const enemyTurn=endTurn(s);
  assert.equal(enemyTurn.enemy.block, move.block);
  const strike=enemyTurn.hand.find(c=>c.kind==='strike');
  a=play(enemyTurn,strike.key);
  const hit=answer(a,pick(a));
  assert.equal(hit.enemy.hp,Math.max(0,enemyTurn.enemy.hp-Math.max(0,strike.damage-move.block)));
  assert.equal(hit.enemy.block,Math.max(0,move.block-strike.damage));
  assert.equal(hit.stats.correct,3);
});

test('loss is final and does not alter the collection', () => {
  const input = freeze(structuredClone(pack));
  const snapshot = JSON.stringify(input);
  let s = run(input);
  for(let i=0; i<20 && s.phase==='turn';i++) s=freeze(endTurn(s));
  assert.equal(s.phase,'defeat');
  assert.equal(s.player.hp,0);
  assert.equal(advance(s),s);
  assert.equal(play(s,s.hand[0].key),s);
  assert.equal(endTurn(s),s);
  assert.equal(answer(s,0),s);
  assert.equal(JSON.stringify(input),snapshot);
});

function win(entries, reward) {
  let s=run(entries);
  for(let i=0;i<100;i++) {
    if (s.phase==='turn') {
      const c=s.hand.filter(c=>c.cost<=s.player.energy).sort((a,b)=>b.damage/b.cost-a.damage/a.cost)[0];
      s=c?play(s,c.key):endTurn(s);
    } else if (s.phase==='question') s=answer(s,pick(s));
    else if (s.phase==='victory') {
      assert.equal(s.stats.kills,s.stage);
      assert.equal(s.rewards.length,2);
      assert.equal(s.enemy.hp,0);
      assert.equal(play(s,s.hand[0]?.key),s);
      assert.equal(endTurn(s),s);
      assert.equal(advance(s,-1),s);
      assert.equal(advance(s,2),s);
      const next=advance(freeze(s),reward);
      assert.equal(next.phase,'turn');
      assert.equal(next.stage,s.stage+1);
      assert.equal(next.player.energy,next.player.maxEnergy);
      assert.equal(next.player.block,0);
      assert.equal(advance(next),next);
      if(reward===0) assert.equal(next._power,s._power+2);
      if(reward===1) assert.equal(next.player.hp,Math.min(s.player.maxHp+5,s.player.hp+15));
      s=next;
    } else break;
  }
  assert.equal(s.phase,'complete');
  assert.equal(s.stage,3);
  assert.equal(s.stats.kills,3);
  assert.equal(s.stats.wrong,0);
  assert.equal(advance(s),s);
  assert.equal(play(s,s.hand[0]?.key),s);
  assert.equal(endTurn(s),s);
  assert.equal(answer(s,0),s);
  return s;
}
test('five-card decks can clear all three encounters, no repeated reward', () => {
  for (let i=0;i<owned.length;i+=5) {
    const five=owned.slice(i,i+5);
    if(five.length===5){win(five,0);win(five,1);}
  }
});

test('every word can challenge with distinct owned Chinese options; no leaked Latin answers', () => {
  const s = run(owned);
  assert.equal(Object.keys(s._cards).length,owned.length);
  for(const entry of owned) {
    const card = s._cards[entry.key].card;
    const q = play({...s,hand:[card]},card.key);
    assert.ok(q.question.options.includes(s._cards[entry.key].meaning));
    assert.equal(q.question.options.length,4);
    assert.equal(new Set(q.question.options).size,4);
    assert.ok(q.question.options.every(x => /[\u3400-\u9fff]/.test(x) && !/[A-Za-z]/.test(x)));
  }
});
