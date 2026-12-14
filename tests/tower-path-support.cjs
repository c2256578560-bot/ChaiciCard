/* Live core-flow contract for the 调律 path, using entries from the shipped vocabulary. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = require('../docs/battle-core.js');
const load = name => fs.readFileSync(require.resolve('../docs/' + name + '.js'), 'utf8');
const corpus = Array.from(vm.runInNewContext(['words','decks','app'].map(name => load(name).split('const $ =')[0]).join('\n')+';words'));
const english = corpus.filter(e => e.deck === 'cet4');
const lookup = new Map(english.map(e => [e.key,e]));
function selectType(element, path) {
  const result = english.find(e => core.elementOf(e) === element && core.pathOf(e) === path);
  assert.ok(result, 'shipped '+element+'/'+path+' card exists');
  return result;
}
function fight(entries,elements,extra={}) {
  return core.start(entries,{tower:true,seed:337,elements,...extra});
}
function respond(state,key,correct) {
  const opened = core.play(state,key);
  assert.equal(opened.phase,'question');
  const restored = JSON.parse(JSON.stringify(opened));
  const target = restored._cards[key].meaning;
  const picked = restored.question.options.findIndex(value => (value===target)===correct);
  assert.ok(picked>=0,'actual answer choice exists');
  return core.answer(restored,picked);
}
function fireStart(extra={}) {
  const words = [selectType('strike','support'), ...['read','learn','books','english'].map(key=>lookup.get(key))];
  return {entry:words[0],state:fight(words,['strike','guard'],extra)};
}
test('调律: actual correct answer trades exactly one damage for two healing; a miss cannot heal',()=>{
  const {entry,state}=fireStart();
  const before=core.endTurn(state);
  assert.ok(before.player.maxHp-before.player.hp>=2);
  const card=before.hand.find(c=>c.key===entry.key);
  assert.equal(card.path,'support');
  assert.equal(card.element,'strike');
  const legacy=core.preview(entry,0,{legacy:true});
  assert.equal(card.damage,legacy.damage-1);
  assert.equal(card.heal,legacy.heal+2);
  const miss=respond(before,entry.key,false);
  assert.equal(miss.player.hp,before.player.hp);
  assert.equal(miss.enemy.hp,before.enemy.hp);
  assert.equal(miss.player.energy,before.player.energy-card.cost);
  assert.equal(miss.lastReaction,null);
  const hit=respond(before,entry.key,true);
  assert.equal(hit.player.hp-before.player.hp,card.heal);
  assert.equal(before.enemy.hp-hit.enemy.hp,card.damage);
});
test('调律: capped at full HP, while old elemental runs still use their original card numbers',()=>{
  const {entry,state}=fireStart();
  const full=respond(state,entry.key,true);
  assert.equal(full.player.hp,state.player.maxHp);
  const previous=fireStart({reactionRules:false}).state;
  const legacy=previous._cards[entry.key].card;
  const current=state._cards[entry.key].card;
  assert.equal(previous.reactionRules,undefined);
  assert.equal(legacy.path,undefined);
  assert.equal(current.damage,legacy.damage-1);
  assert.equal(current.heal,legacy.heal+2);
  const injured=core.endTurn(previous);
  const hit=respond(injured,entry.key,true);
  assert.equal(hit.player.hp-injured.player.hp,legacy.heal);
});
test('调律: earned healing stacks with real 涌雷, but a wrong answer prevents both effects',()=>{
  const final=selectType('link','support');
  const start=selectType('drain','guard');
  const extra=english.filter(e=>e.key!==start.key&&e.key!==final.key&&
    ['drain','link'].includes(core.elementOf(e))).slice(0,3);
  const initial=fight([start,final,...extra],['drain','link']);
  const damaged=core.endTurn(initial);
  const first=respond(damaged,start.key,true);
  const reply=first.hand.find(c=>c.key===final.key);
  const prediction=core.reactionFor(first.previous,reply);
  assert.equal(prediction.label,'涌雷');
  assert.equal(prediction.heal,1);
  const wrong=respond(first,final.key,false);
  assert.equal(wrong.player.hp,first.player.hp);
  assert.equal(wrong.lastReaction,null);
  const right=respond(first,final.key,true);
  assert.equal(right.lastReaction.label,'涌雷');
  assert.equal(right.player.hp-first.player.hp,
    Math.min(first.player.maxHp-first.player.hp,reply.heal+prediction.heal+(right.lastCombo?.heal||0)));
});
