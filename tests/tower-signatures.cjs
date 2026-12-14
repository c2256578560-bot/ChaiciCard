// node --test tests/tower-signatures.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const c = require('../docs/battle-core.js');
const api = require('../docs/tower-signatures.js');
const words = vm.runInNewContext(['words','decks','app'].map(name =>
  fs.readFileSync(require.resolve('../docs/'+name+'.js'),'utf8').split('const $ =')[0]
).join('\n')+';words');
const entries = words.filter(x => x.deck === 'cet4' && ['read','books','learn','english','weather'].includes(x.key));
const reload = obj => JSON.parse(JSON.stringify(obj));
const start = id => ({...c.start(entries,{tower:true,randomPool:true,spire:true,seed:29,tutorial:true,heroPower:1}),heroId:id});
function answer(s,key,correct=true) {
  const q = c.play(s,key);
  const i = q.question.options.findIndex(x => (x === q._cards[key].meaning) === correct);
  return c.answer(q,i,{id:s.heroId,power:1});
}
const ready = id => ({...answer(start(id),'read'),floorCorrect:1});
function reject(s,id) {
  assert.equal(api.canUse(s,id),false);
  assert.equal(api.use(s,id),s);
}

test('browser and CommonJS signatures: all available on the first correct tutorial word',()=>{
  const browser = {TowerSpire:require('../docs/tower-spire.js'),TowerStatus:require('../docs/tower-status.js')};
  vm.runInNewContext(fs.readFileSync(require.resolve('../docs/tower-signatures.js'),'utf8'),browser);
  assert.deepEqual(api.skills.map(k => k.title),['群星标记','流时回拨','曙光壁垒']);
  for (const {id,title} of api.skills) {
    const s = ready(id), snapshot = reload(s);
    assert.ok(api.canUse(s,id));
    const next = api.use(s,id);
    assert.notEqual(s,next);
    assert.deepEqual(reload(s),snapshot);
    assert.deepEqual(reload(browser.TowerSignatures.use(s,id)),reload(next));
    assert.ok(next.signatureUsed && next.feedback.includes(title));
    assert.equal(next.lastAnswer,null);
    for (const key of ['stats','enemy','belt','spentSlots','previous','hand','ultimateCharge','_seed','_draw','_discard','correctKeys']) {
      assert.equal(next[key],s[key],key);
    }
    reject(next,id);
    reject(reload(next),id);
    reject(c.endTurn(next),id);
  }
});

test('no use on legacy, wrong profession, stale/invalid floor, questions, deaths, or without a correct word',()=>{
  for (let id=0;id<3;++id) {
    const s=ready(id);
    reject(null,id);
    reject(start(id),id);
    reject(answer(start(id),'read',false),id);
    reject(c.play(s,'books'),id);
    for (const invalid of [3,-1,NaN,true,'0',null,undefined,(id+1)%3]) reject(s,invalid);
    for (const phase of ['victory','complete','defeat','stop','question']) reject({...s,phase},id);
    for (const patch of [
      {tower:false},{stages:3},{stage:8},{spire:null},{spire:{...s.spire,history:[]}},
      {enemy:{...s.enemy,hp:0}},{player:{...s.player,hp:0}},
      {floorCorrect:'1'},{floorCorrect:-1},{floorCorrect:0},{floorCorrect:NaN},{floorCorrect:undefined}
    ]) reject({...s,...patch},id);
  }
});

test('scholar reserves one +4, retains the chain and does not modify ordinary boost',()=>{
  const s={...ready(0),boost:3};
  const next=api.use(s,0);
  assert.equal(next.signatureBoost,4);
  assert.equal(next.boost,3);
  assert.equal(next.player,s.player);
  assert.equal(next.previous.key,'read');
  reject({...s,signatureBoost:4},0);
  assert.equal(c.endTurn(next).signatureBoost,4);
});

test('mage restores one energy, never exceeds max or wastes the cast on a funded hand',()=>{
  const s=ready(1);
  const next=api.use(s,1);
  assert.deepEqual(next.player,{...s.player,energy:s.player.energy+1});
  assert.equal(next.player.energy,next.player.maxEnergy);
  reject({...s,player:next.player},1);
  reject({...s,hand:[]},1);
  reject({...s,hand:s.hand.slice(0,1)},1);
  reject({...s,hand:[{cost:10}]},1);
  const empty={...s,player:{...s.player,energy:0}};
  assert.equal(api.use(empty,1).player.energy,1);
});

test('oath grants 6 shield against actual uncovered damage; respects weaken, full block and end turn',()=>{
  const s=ready(2);
  const next=api.use(s,2);
  assert.deepEqual(next.player,{...s.player,block:s.player.block+6});
  assert.ok(c.forecast(s).loss>0);
  assert.equal(c.forecast(next).loss,0);
  assert.equal(c.endTurn(next).player.block,0);
  reject({...s,enemy:{...s.enemy,intent:{damage:0}}},2);
  reject({...s,player:{...s.player,block:s.enemy.intent.damage}},2);
  reject({...s,player:{...s.player,block:s.enemy.intent.damage-2},statusEffects:{weaken:true}},2);
});
