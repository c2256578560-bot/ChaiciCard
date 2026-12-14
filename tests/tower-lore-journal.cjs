// node --test tests/tower-lore-journal.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const rules = require('../docs/battle-core.js');
const spire = require('../docs/tower-spire.js');
const journal = require('../docs/tower-lore-journal.js');
const sentence = require('../docs/tower-sentence.js');
const words = vm.runInNewContext(['words','decks','app'].map(name =>
  fs.readFileSync(require.resolve('../docs/'+name+'.js'),'utf8').split('const $ =')[0]
).join('\n')+';words');
const entries = words.filter(x => x.deck === 'cet4' && ['read','books','learn','english','weather'].includes(x.key));
const stages = [8,16,24,32,40];
const restored = value => JSON.parse(JSON.stringify(value));

function move(s) {
  if (s.phase === 'victory' || s.phase === 'stop') {
    const rank = {rest:5,event:4,fight:3,shop:2,elite:1,boss:0};
    const dest = spire.choices(s.spire).sort((a,b) => rank[b.kind] - rank[a.kind])[0];
    return rules.advanceSpire(s,dest.id,{entries,bookmark:'edge'});
  }
  if (s.phase === 'question') {
    const i = s.question.options.indexOf(s._cards[s.question.key].meaning);
    return rules.answer(s,i,{id:0,power:1});
  }
  if (s.ultimateReady && (s.stage !== 8 || s.enemy.hp + s.enemy.block <= 32)) {
    const best = sentence.bank(s).examples.filter(Boolean).sort((a,b) => b.damage-a.damage)[0];
    return rules.castUltimate(s,sentence.evaluate(best.tokens,s));
  }
  if (s.player.energy && s.hand.length) {
    const card = [...s.hand].sort((a,b) => b.damage-a.damage)[0];
    return rules.play(s,card.key);
  }
  return rules.endTurn(s);
}

test('journal fields are normalized without modifying the incoming profile', () => {
  const input = Object.freeze({unlocked:Object.freeze([32,8,8,7,'40',null,NaN,99,{},true])});
  assert.deepEqual(journal.normalize(input),{unlocked:[8,32]});
  assert.equal(journal.count(input),2);
  for (const invalid of [null,false,{},undefined,'40',{unlocked:'8'}]) {
    assert.deepEqual(journal.normalize(invalid),{unlocked:[]});
    assert.equal(journal.count(invalid),0);
  }
  assert.deepEqual(journal.recover(input,{stage:3,stages:3,tower:true,phase:'complete'}),{unlocked:[8,32]});
  assert.deepEqual(journal.award(input,null,null),{unlocked:[8,32]});
});

test('play 40 floors; award and recover only after each verified guardian kill', () => {
  let s = rules.start(entries,{tower:true,randomPool:true,spire:true,seed:29,heroPower:1});
  let lore = journal.normalize(null);
  const wins = [], kills = new Set();
  for (let i=0;i<1400 && s.phase !== 'complete';i++) {
    assert.notEqual(s.phase,'defeat','defeat on '+s.stage);
    const old = restored(s);
    const next = move(s);
    assert.notEqual(s,next,'got stuck on '+s.stage+' '+s.phase);
    const before = restored(lore);
    const result = journal.award(lore,old,next);
    assert.deepEqual(lore,before);
    assert.deepEqual(s,old);
    if (next.enemy.boss && ['victory','complete'].includes(next.phase)) {
      wins.push(next.stage);
      kills.add(s.phase);
      assert.deepEqual(journal.award(result,s,next),result);
      assert.deepEqual(journal.award(before,next,next),before);
      assert.deepEqual(journal.award(before,{...old,stage:1},next),before);
      assert.deepEqual(journal.award(before,old,{...next,stats:old.stats}),before);
      // Old saves: boss arrival or defeat is not victory. Prior boss
      // memories are still recoverable even on a failed attempt.
      let lost = s.phase === 'turn' ? s : rules.answer(s,s.question.options.indexOf(s._cards[s.question.key].meaning)===0?1:0);
      for (let j=0;j<80 && lost.phase==='turn';j++) lost = rules.endTurn(lost);
      assert.equal(lost.phase,'defeat');
      assert.deepEqual(journal.recover(null,lost),before);
      assert.deepEqual(journal.award(before,old,lost),before);
      for (const broken of [
        {...next,stage:40,stages:3},
        {...next,enemy:{...next.enemy,hp:1}},
        {...next,enemy:{...next.enemy,boss:false}},
        {...next,enemy:{...next.enemy,id:'fake'}},
        {...next,spire:{...next.spire,history:next.spire.history.slice(1)}},
        {...next,routeHistory:[]},
        {...next,phase:next.phase==='victory'?'complete':'victory'}
      ]) {
        assert.deepEqual(journal.recover(null,broken),{unlocked:[]});
        assert.deepEqual(journal.award(before,old,broken),before);
      }
    }
    assert.deepEqual(result.unlocked,wins);
    assert.deepEqual(journal.recover(null,restored(next)),result);
    assert.deepEqual(journal.recover(result,null),result);
    lore = restored(result);
    s = next;
  }
  assert.equal(s.phase,'complete');
  assert.deepEqual(wins,stages);
  assert.deepEqual([...kills].sort(),['question','turn']);
  assert.equal(journal.count(lore),5);
});
