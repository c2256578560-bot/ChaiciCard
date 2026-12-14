// node --test tests/group-counterplay.cjs
// Jump through legal edges to exercise the real first-turn kits in isolation.
// These are rule tests, not simulated clears. No browser or save side effects.
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const docs=path.resolve(process.env.GROUP_ROOT || path.join(__dirname,'..'),'docs');
const c=require(path.join(docs,'battle-core.js'));
const spire=require(path.join(docs,'tower-spire.js'));
const sentence=require(path.join(docs,'tower-sentence.js'));
const entries=['read','books','learn','english','evidence'].map((word,i)=>({
  key:word,word,meaning:['v.阅读','n.书籍','v.学习','n.英语','n.证据'][i]
}));
const reload=s=>JSON.parse(JSON.stringify(s));
function fixture(stage) {
  let s=c.start(entries,{tower:true,spire:true,randomPool:true,seed:137});
  while(s.stage<stage) {
    const dest=spire.choices(s.spire)[0];
    s=c.advanceSpire({...s,phase:'victory'},dest.id,{entries});
    assert.equal(s.stage,dest.stage);
  }
  return s;
}
function answer(s,key) {
  const q=c.play(s,key);
  assert.equal(q.phase,'question');
  const i=q.question.options.indexOf(s._cards[key].meaning);
  assert.ok(i>=0);
  const next=c.answer(reload(q),i);
  assert.ok(next.lastAnswer.correct);
  return next;
}

test('read → books can interrupt each support without touching the other intents, even after a pending quiz reload',()=>{
  const kinds=new Set();
  for(const stage of [9,16,24,32,40]) {
    const s=fixture(stage), snapshot=JSON.stringify(s), baseline=c.endTurn(s);
    for(const unit of s.enemies.slice(1)) {
      const m=unit.intent;
      if(!m.ward && !m.rally && !m.hex)continue;
      kinds.add(m.kind);
      const opened=answer(s,'read'), locked=c.selectTarget(opened,unit.slot);
      const t=answer(locked,'books');
      assert.equal(t.lastCombo.resonance,'搭配共鸣');
      assert.equal(t.targetIndex,unit.slot);
      assert.equal(t.enemy.intent.kind,'stagger');
      assert.equal(t.enemy.intent.damage,0);
      for(const ally of s.enemies)if(ally.slot!==unit.slot)
        assert.deepEqual(t.enemies[ally.slot].intent,ally.intent);
      const next=c.endTurn(reload(t));
      assert.equal(next.enemies[0].block,baseline.enemies[0].block-(m.ward||0));
      assert.equal(next.enemies[0].rally,baseline.enemies[0].rally-(m.rally||0));
      assert.equal(next.hex,baseline.hex-(m.hex||0));
      assert.equal(JSON.stringify(s),snapshot);
    }
  }
  assert.deepEqual([...kinds].sort(),['hex','rally','ward']);
});

test('a validated sentence can stop a second support on the same turn, without extra energy or an extra word play',()=>{
  const s=fixture(40);
  let t=answer(c.selectTarget(answer(s,'read'),1),'books');
  t=c.selectTarget(t,2);
  const example=sentence.bank(t).examples.find(x=>x?.ok);
  const spell=sentence.evaluate(example.tokens,t);
  assert.ok(spell.ok);
  const next=c.castUltimate(reload(t),spell);
  assert.ok(next.ultimateUsed);
  assert.equal(next.player.energy,t.player.energy);
  assert.equal(next.stats.correct,2);
  assert.equal(c.castUltimate(next,spell),next);
  assert.equal(c.endTurn(next).enemies[0].rally,0);
  assert.equal(c.endTurn(next).enemies[0].block,s.enemy.intent.block);
});

test('kill the announced recipient first: no silent transfer of buffs, no payout, no boss bookmark',()=>{
  const s=fixture(40);
  const leader={...s.enemy,hp:1};
  const t=answer({...s,enemies:[leader,...s.enemies.slice(1)],enemy:leader},'read');
  assert.equal(t.phase,'turn');
  assert.equal(t.targetIndex,1);
  assert.equal(t.enemies[0].hp,0);
  for(const support of t.enemies.slice(1)) assert.equal(support.intent.kind,'fizzle');
  assert.equal(c.forecast(t).incoming,0);
  assert.equal(t.stats.coins,s.stats.coins);
  assert.equal(t.stats.kills,s.stats.kills);
  assert.equal(t.stats.groupKills,1);
  assert.ok(!t.bookmarkAvailable);
  const advanced=c.endTurn(t);
  assert.equal(advanced.enemies[0].hp,0);
  assert.ok(advanced.enemies.slice(1).every(e=>e.block===0 && !e.rally));
});

test('a pre-group mid-battle save remains solo until its next encounter, no pending question retarget',()=>{
  const s=fixture(9),solo=reload(s);
  delete solo.enemies;delete solo.targetIndex;delete solo.hex;
  solo.enemy.hp=1;
  const q=reload(c.play(solo,'read'));
  assert.equal(c.selectTarget(q,1),q);
  const result=c.answer(q,q.question.options.indexOf(q._cards.read.meaning));
  assert.equal(result.phase,'victory');
  assert.ok(!result.enemies);
  const n=spire.choices(result.spire).find(n=>n.kind==='fight'&&n.lane!==1);
  assert.ok(n);
  const t=c.advanceSpire(result,n.id,{entries});
  assert.equal(t.enemies.length,2);
  assert.strictEqual(t.enemy,t.enemies[0]);
  const pending=c.play(t,'read');
  const corrupted={...pending,targetIndex:1,enemy:t.enemies[1]};
  assert.equal(c.answer(corrupted,0),corrupted);
});
