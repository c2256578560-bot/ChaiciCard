// node --test tests/tower-core.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const core = require('../docs/battle-core.js');
const combos = require('../docs/tower-combos.js');
const source = name => fs.readFileSync(path.join(__dirname,'../docs',name),'utf8');
const rows = vm.runInNewContext(source('words.js')+';wordData');
const pack = ['good','bad','books','read','quickly'].map(word=>{
  const [,ipa,meaning,,rank] = rows.find(r=>r[0]===word);
  const tier = {id:rank<=100?'SSR':rank<=350?'SR':rank<=750?'R':'N'};
  return {key:word,word,ipa,meaning,deck:'cet4',tier};
});
const reload = s => JSON.parse(JSON.stringify(s));
const start = () => core.start(pack,{tower:true,firstKeys:pack.map(e=>e.key),seed:177});
function play(s,key,right=true) {
  const q = core.play(s,key);
  assert.equal(q.phase,'question');
  const choice = q.question.options.findIndex(value=>(value===q._cards[key].meaning)===right);
  return core.answer(q,choice);
}
function win(s) {
  for(let i=0;i<50 && s.phase==='turn';i++) {
    const key = ['good','bad','read','books','quickly'].find(k=>s.hand.some(c=>c.key===k && c.cost<=s.player.energy));
    s = key ? play(s,key) : core.endTurn(s);
    s = reload(s);
  }
  assert.ok(['complete','victory'].includes(s.phase));
  return s;
}
const boss = id => core.advance(win(core.advance(win(start()),0,'owl')),0,id);
const spell = {ok:true,damage:25,label:'造句奥义',sentence:'We read good books.'};

test('script context: pending questions survive reload; each correct word comes from the owned entries',()=>{
  const ctx = {};
  vm.runInNewContext(source('tower-combos.js')+';'+source('battle-core.js'),ctx);
  const browser = ctx.ChaiciBattleCore;
  const s = start();
  const pending = browser.play(reload(s),'good');
  assert.deepEqual(reload(pending),core.play(s,'good'));
  const correct = pending.question.options.indexOf(pending._cards.good.meaning);
  const next = browser.answer(reload(pending),correct);
  assert.deepEqual(reload(next),play(s,'good'));
  assert.deepEqual([...next.correctKeys],['good']);
  assert.deepEqual(next.entries.map(e=>e.key),pack.map(e=>e.key));
  assert.equal(next.previous.meaning,pack[0].meaning);
  assert.equal(s.stats.correct,0);
});

test('joint and resonance stack once; a miss or next turn breaks the chain and never reveals a free answer',()=>{
  const playOne=play(start(),'good');
  const expected=combos.evaluate(...pack.slice(0,2));
  const playTwo=play(playOne,'bad');
  assert.ok(expected.joint && expected.resonance);
  assert.deepEqual(playTwo.lastCombo,expected);
  assert.equal(playTwo.enemy.hp,playOne.enemy.hp-playOne._cards.bad.card.damage-playOne.boost-expected.damage);
  assert.equal(playTwo.stats.combos,1);
  const missed=play(playOne,'books',false);
  assert.equal(missed.previous,null);
  assert.equal(missed.enemy.hp,playOne.enemy.hp);
  assert.equal(missed.ultimateReady,false);
  assert.equal(play(missed,'bad').lastCombo,null);
  const nextTurn=core.endTurn(playOne);
  assert.equal(nextTurn.previous,null);
  assert.equal(play(nextTurn,'bad').lastCombo,null);
  assert.equal(play(nextTurn,'bad').ultimateReady,true);
});

test('sentence needs charge, obeys phase lock, caps bonus, shares kill rewards and recharges each encounter',()=>{
  const s=start();
  assert.equal(core.castUltimate(s,spell),s);
  const charged=play(play(s,'good'),'bad');
  const pending=core.play(charged,'books');
  assert.equal(core.castUltimate(pending,spell),pending);
  for(const invalid of [null,{}, {...spell,ok:false},{...spell,damage:NaN},{...spell,damage:0},{...spell,sentence:''}]) {
    assert.equal(core.castUltimate(charged,invalid),charged);
  }
  const killed=core.castUltimate(charged,{...spell,damage:999});
  assert.equal(killed.lastUltimate.damage,32);
  assert.equal(killed.phase,'victory');
  assert.equal(killed.stats.coins,killed.enemy.coins);
  assert.equal(killed.stats.ultimates,1);
  assert.equal(core.castUltimate(killed,spell),killed);
  const next=core.advance(killed,0,'eclipse');
  assert.equal(next.ultimateUsed,false);
  assert.equal(next.ultimateReady,false);
  assert.deepEqual(next.correctKeys,['good','bad']);
  const cast=core.castUltimate(play(play(next,'good'),'bad'),spell);
  assert.equal(cast.phase,'turn');
  assert.equal(cast.ultimateUsed,true);
  assert.equal(core.castUltimate(cast,spell),cast);
  const another=play(play(core.endTurn(cast),'read'),'books');
  assert.equal(another.ultimateReady,false);
});

test('two routes per fork, tradeoffs, no skip, all four routes winnable and exact one-time payout',()=>{
  const first=win(start());
  assert.deepEqual(first.routes.map(r=>r.id),['owl','eclipse']);
  assert.equal(core.advance(first,0,'prism'),first);
  assert.equal(core.advance(first,5,'owl'),first);
  const injured={...first, player:{...first.player,hp:10}};
  assert.equal(core.advance(injured,0,'owl').player.hp,18);
  assert.equal(core.advance(injured,0,'eclipse').player.hp,10);
  for(const route of first.routes) {
    const second=win(core.advance(first,0,route.id));
    assert.deepEqual(second.routes.map(r=>r.id),['dragon','prism']);
    assert.equal(second.enemy.elite,route.elite);
    for(const end of second.routes) {
      const last=core.advance(second,0,end.id);
      assert.deepEqual(last.routeHistory,['slime',route.id,end.id]);
      assert.equal(last._power,route.elite ? 5 : 4);
      assert.equal(last.enemy.boss,true);
      const complete=win(last);
      assert.equal(complete.phase,'complete');
      assert.equal(complete.stats.coins,first.enemy.coins+route.coins+end.coins);
      assert.equal(complete.stats.kills,3);
      assert.equal(core.advance(complete),complete);
      assert.equal(core.endTurn(complete),complete);
      assert.equal(core.useItem(complete,'guard'),complete);
    }
  }
});

test('two bosses: interrupt combo/ultimate vs shield-break; enrage cannot retroactively raise telegraphed damage',()=>{
  const red=core.endTurn(core.endTurn(boss('dragon')));
  assert.equal(red.enemy.intent.counter,'combo');
  const first=play(red,'good');
  assert.equal(first.enemy.intent.kind,'charge');
  const second=play(first,'bad');
  assert.equal(second.enemy.intent.kind,'stagger');
  assert.ok(second.enemy.intent.damage < red.enemy.intent.damage);
  const charged=play(play(red,'bad'),'quickly');
  const cast=core.castUltimate(charged,spell);
  assert.equal(cast.enemy.intent.kind,'stagger');
  const blue=core.endTurn(boss('prism'));
  assert.equal(blue.enemy.intent.counter,'shield');
  const bruise=play(blue,'good');
  assert.ok(bruise.enemy.block>0);
  assert.equal(bruise.enemy.hp,blue.enemy.hp);
  assert.equal(bruise.enemy.intent.kind,'charge');
  const broken=play(bruise,'bad');
  assert.equal(broken.enemy.block,0);
  assert.equal(broken.enemy.intent.kind,'stagger');
  const rage=core.castUltimate(broken,{...spell,damage:32});
  const before=play(rage,'quickly');
  assert.equal(before.enemy.enraged,true);
  assert.equal(before.enemy.intent.damage,broken.enemy.intent.damage);
  const after=core.endTurn(before);
  assert.match(after.enemy.intent.label,/狂暴/);
  assert.ok(after.enemy.intent.damage>8);
});

test('permanent rank boosts preserve temporary bookmarks, pending questions and deck identity',()=>{
  const initial=start();
  const s=core.advance(win(initial),0,'owl');
  const levels={good:3,bad:6,read:1,books:3};
  const upgraded=core.syncLevels(s,levels);
  assert.equal(core.syncLevels(upgraded,levels),upgraded);
  const lookup=(state,key)=>state.hand.find(c=>c.key===key);
  assert.equal(lookup(upgraded,'books').block,lookup(s,'books').block+3);
  assert.equal(lookup(upgraded,'good').damage,lookup(s,'good').damage+6);
  assert.equal(lookup(upgraded,'read').damage,lookup(s,'read').damage+2);
  assert.equal(lookup(upgraded,'bad').level,5);
  assert.equal(lookup(upgraded,'bad').damage,core.preview(pack[1],5,{legacy:true}).damage+2);
  assert.equal(lookup(s,'good').level,0);
  const pending=core.play(s,'read');
  const restored=core.syncLevels(reload(pending),levels);
  assert.deepEqual(restored.question,pending.question);
  assert.equal(restored.player.energy,pending.player.energy);
  assert.equal(lookup(restored,'read').level,1);
  const boosted=core.start(pack,{tower:true,levels,seed:177});
  assert.equal(lookup(boosted,'good').damage,lookup(upgraded,'good').damage-2);
});

test('inventory: zero stock and unnecessary uses are no-ops, effects are turn-scoped, defeat is terminal',()=>{
  const s=start();
  assert.equal(core.useItem(s,'potion'),s);
  assert.equal(core.useItem(s,'guard',0),s);
  assert.equal(core.useItem(s,'other'),s);
  const q=core.play(s,'good');
  assert.equal(core.useItem(q,'guard',3),q);
  const protectedTurn=core.useItem(s,'guard',1);
  assert.equal(protectedTurn.player.block,12);
  const boosted=core.useItem(protectedTurn,'spark',1);
  assert.equal(boosted.player.energy,4);
  const full=core.useItem(boosted,'spark');
  assert.equal(core.useItem(full,'spark'),full);
  const refreshed=core.endTurn(full);
  assert.equal(refreshed.player.energy,3);
  assert.equal(refreshed.player.block,0);
  assert.equal(refreshed.player.hp,s.player.hp);
  let injured=core.endTurn(s);
  assert.equal(core.useItem(injured,'potion').player.hp,s.player.hp);
  for(let i=0;i<12 && injured.phase==='turn';i++) injured=core.endTurn(injured);
  assert.equal(injured.phase,'defeat');
  assert.equal(injured.stats.coins,0);
  assert.equal(core.useItem(injured,'potion'),injured);
});

test('all 1,250 CET-4 cards have a stable POS class and match the shop preview, even in homogeneous decks',()=>{
  const decks=vm.runInNewContext(source('decks.js')+';decks');
  const all=[
    ...Array.from(rows,([word,ipa,meaning])=>({key:word,word,ipa,meaning,deck:'cet4'})),
    ...Object.entries(decks).flatMap(([deck,d])=>Array.from(d.rows||[],([word,ipa,meaning])=>({key:deck+'/'+word,word,ipa,meaning,deck})))
  ];
  const seen = new Set();
  assert.equal(all.length,1250);
  const lookup={n:'guard',num:'guard',v:'strike',adj:'boost',adv:'haste',pron:'drain',aux:'drain',
    art:'drain',det:'drain',int:'drain',prep:'link',conj:'link',prefix:'link'};
  for(let i=0;i<all.length;i+=5) {
    const group=all.slice(i,i+5);
    const s=core.start(group,{tower:true});
    for(const entry of group) {
      const card=core.preview(entry,0,{legacy:true});
      assert.equal(card.kind,lookup[card.primary]);
      assert.equal(card.primary,combos.classify(entry));
      assert.deepEqual(s._cards[entry.key].card,card);
      assert.ok(card.effect && card.damage>0 && card.cost>0);
      seen.add(card.kind);
    }
  }
  assert.equal(seen.size,6);
});

test('adjectives empower next successful play, not a miss; adverbs refund only once per turn',()=>{
  const now=['not','also','quickly','now','only'].map(key=>{
    const [word,ipa,meaning] = rows.find(r=>r[0]===key);
    return {key,word,ipa,meaning};
  });
  const s=core.start(now,{tower:true});
  const first=play(s,'not');
  assert.equal(first.player.energy,s.player.energy);
  assert.ok(first.hasteUsed);
  assert.ok(first.hand.every(c=>c.refund===0));
  const second=play(first,'also');
  assert.equal(second.player.energy,2);
  const fresh=core.endTurn(second);
  assert.ok(fresh.hand.every(c=>c.refund===1));
  assert.equal(play(fresh,'not',false).player.energy,2);
  const boosted=play(start(),'good');
  assert.equal(boosted.boost,3);
  const missed=play(boosted,'bad',false);
  assert.equal(missed.boost,3);
  const reader=missed.hand.find(c=>c.key==='read');
  assert.equal(reader.damage,missed._cards.read.card.damage+3);
  const result=play(missed,'read');
  assert.equal(result.boost,0);
  assert.equal(result.enemy.hp,missed.enemy.hp-reader.damage);
  assert.equal(core.endTurn(boosted).boost,0);
});
