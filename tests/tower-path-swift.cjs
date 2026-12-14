// node --test tests/tower-path-swift.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const core=require('../docs/battle-core.js');
const all=vm.runInNewContext(['words','decks','app'].map(n=>fs.readFileSync(path.join(__dirname,'../docs',n+'.js'),'utf8').split('const $ =')[0]).join('\n')+';words');
const keys=['just','more','learn','only','read'];
const owned=keys.map(k=>all.find(e=>e.key===k));
const byKey=k=>owned.find(e=>e.key===k);
const start=options=>core.start(owned,{tower:true,elements:['haste','strike'],seed:177,...options});
const reload=s=>JSON.parse(JSON.stringify(s));
const choice=(q,correct)=>q.question.options.findIndex(v=>(v===q._cards[q.question.key].meaning)===correct);
function ask(state,key) {
  const q=core.play(reload(state),key);
  assert.equal(q.phase,'question',key+' must be in hand and playable');
  assert.equal(q.player.energy,state.player.energy-1);
  return reload(q);
}
function answer(q,correct=true) {
  const i=choice(q,correct);
  assert.ok(i>=0);
  return reload(core.answer(q,i));
}

test('逐风 is a role, not the wind element; native haste and same-card 逐风 never add two refunds',()=>{
  const learning=core.preview(byKey('learn')), oldLearning=core.preview(byKey('learn'),0,{legacy:true});
  assert.equal(learning.path,'swift');
  assert.equal(learning.element,'strike');
  assert.equal(learning.damage,oldLearning.damage-1);
  assert.equal(oldLearning.refund,0);
  assert.equal(learning.refund,1);
  const both=core.preview(byKey('just')), oldBoth=core.preview(byKey('just'),0,{legacy:true});
  assert.equal(both.path,'swift');
  assert.equal(both.kind,'haste');
  assert.equal(both.damage,oldBoth.damage-1);
  assert.equal(both.refund,1);
  const ordinaryWind=core.preview(byKey('more'));
  assert.notEqual(ordinaryWind.path,'swift');
  assert.equal(ordinaryWind.refund,1);
  assert.equal(answer(ask(start(),'just')).player.energy,3);
});

test('逐风 and native haste share one persisted return per round, then the lock resets',()=>{
  for(const [first,second] of [['learn','more'],['more','just']]) {
    const before=start();
    const q=ask(before,first);
    assert.equal(q.player.energy,2);
    assert.equal(core.endTurn(q),q);
    const restored=answer(q);
    assert.equal(restored.player.energy,3);
    assert.equal(restored.hasteUsed,true);
    assert.equal(restored.hand.find(c=>c.key===second).refund,0);
    const upgraded=reload(core.syncLevels(restored,{haste:1}));
    assert.equal(upgraded.hasteUsed,true);
    assert.equal(upgraded.hand.find(c=>c.key===second).refund,0);
    const noSecond=answer(ask(upgraded,second));
    assert.equal(noSecond.player.energy,2);
    assert.equal(noSecond.hasteUsed,true);
    const refreshed=reload(core.endTurn(noSecond));
    assert.equal(refreshed.turn,2);
    assert.equal(refreshed.hasteUsed,false);
    assert.equal(refreshed.hand.find(c=>c.key===second).refund,1);
    assert.equal(answer(ask(refreshed,second)).player.energy,3);
  }
});

test('wrong 逐风 answers spend energy, provide no benefit, and leave the first-qualifying refund available',()=>{
  const s=start(), q=ask(s,'learn'), miss=answer(q,false);
  assert.equal(miss.player.energy,2);
  assert.equal(miss.player.block,s.player.block);
  assert.equal(miss.player.hp,s.player.hp);
  assert.equal(miss.enemy.hp,s.enemy.hp);
  assert.equal(miss.hasteUsed,false);
  assert.equal(miss.stats.wrong,1);
  assert.equal(miss.hand.find(c=>c.key==='more').refund,1);
  const recovered=answer(ask(miss,'more'));
  assert.equal(recovered.player.energy,2);
  assert.equal(recovered.hasteUsed,true);
  const noExtra=answer(ask(recovered,'just'));
  assert.equal(noExtra.player.energy,1);
  assert.equal(noExtra.hasteUsed,true);
  assert.equal(core.answer(noExtra,0),noExtra);
});
