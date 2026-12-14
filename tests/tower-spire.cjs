'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const map = require('../docs/tower-spire.js');
const book = require('../docs/tower-bestiary.js');
const roundTrip = value => JSON.parse(JSON.stringify(value));
const ids = nodes => nodes.map(n=>n.id);
const choose = s => map.advance(s,map.choices(s)[0].id);

test('browser and CommonJS regenerate the identical route without using battle RNG', () => {
  const source = fs.readFileSync(require.resolve('../docs/tower-spire.js'),'utf8');
  const sandbox = {TowerBestiary:{...book,monsters:book.monsters.slice().reverse()}};
  vm.runInNewContext('Math.random=()=>{throw Error("shared RNG")};\n'+source,sandbox);
  for (const seed of [0,1,0xffffffff,'学会这五个词']) {
    let s = map.create(seed), copy = sandbox.TowerSpire.create(seed);
    assert.equal(map.current(s).monsterId,'slime');
    assert.deepEqual(roundTrip(copy),s);
    for(let stage=1; stage<=40; ++stage) {
      assert.deepEqual(roundTrip(sandbox.TowerSpire.view(copy)),map.view(s));
      const before = roundTrip(s);
      const route = map.choices(s).at(-1);
      if (route) {
        copy = sandbox.TowerSpire.advance(roundTrip(copy),route.id);
        const moved = map.advance(s,route.id);
        assert.deepEqual(s,before);
        map.create(44); // evict cache to exercise regeneration after cold load
        assert.deepEqual(roundTrip(copy),moved);
        s = roundTrip(moved);
      }
    }
    assert.ok(map.view(s).done);
    assert.equal(s.history.length,40);
    assert.ok(JSON.stringify(s).length < 400);
  }
});

test('all visible branches reachable with uninterrupted rests and five guardians', () => {
  const seen = new Set(), storyNames = new Set(), shapes = new Set();
  for (let seed=0; seed<50; seed++) {
    let rows = [], cursor = map.create(seed);
    // Each boundary preview opens the next chapter after a victory.
    for (let i=1; i<=40; i++) {
      if (i % 8 === 1) rows.push(...map.view(cursor).rows);
      if (i<40) cursor = choose(cursor);
    }
    assert.equal(rows.length,40);
    assert.equal(rows.flat().length,103);
    shapes.add(rows.flat().map(n=>n.next.join('/')).join(','));
    const within = new Set();
    let paths = new Map([['1-1',{state:map.create(seed),chain:0}]]);
    for (const [i,row] of rows.entries()) {
      const later = new Map();
      assert.deepEqual([...paths.keys()].sort(),ids(row).sort());
      const stage = i+1, floor = i%8+1;
      if (floor===8) assert.deepEqual(row.map(n=>n.kind),['boss']);
      if ([3,7].includes(floor)) assert.deepEqual(row.map(n=>n.kind).sort(),['event','rest','shop']);
      for (const n of row) {
        const {state,chain} = paths.get(n.id);
        assert.equal(n.stage,stage);
        assert.equal(n.floor,floor);
        assert.equal(n.zone,Math.floor(i/8));
        assert.equal(n.zoneName,book.zones[n.zone]);
        assert.equal(n.id,n.stage+'-'+n.lane);
        assert.ok(n.description && n.name);
        assert.ok(map.valid(state));
        assert.equal(map.current(state).id,n.id);
        const options = map.choices(state);
        assert.deepEqual(ids(options),n.next);
        assert.equal(map.view(state).done,stage===40);
        assert.equal(map.view(state,undefined,true).zone,n.zone);
        assert.equal(map.view(state,undefined,true).done,false);
        if (stage===40) {
          assert.equal(options.length,0);
          assert.equal(map.advance(state,n.id),null);
        } else {
          assert.ok(options.length >= (floor===7?1:2));
          assert.ok(options.some(x=>x.kind!=='elite'));
          if ([2,6].includes(floor)) assert.ok(options.some(x=>x.kind==='rest'));
        }
        if (n.monsterId) {
          const m = book.byId(n.monsterId);
          assert.ok(!within.has(m.id),'no repeated foe on one map');
          seen.add(m.id); within.add(m.id);
          assert.equal(m.zone,n.zone);
          assert.equal(m.name,n.name);
          assert.equal(m.hp,n.hp);
          assert.equal(m.reward,n.reward);
          assert.equal(n.kind,m.rank==='normal'?'fight':m.rank);
          assert.ok(chain<3);
        } else {
          assert.equal(n.hp,0);
          if(n.kind==='event') storyNames.add(n.name);
          if(n.kind==='shop') assert.ok(n.effect.coins>=10);
          if(n.kind==='rest') assert.ok(n.effect.heal>=10 && n.effect.heal<=14);
          assert.equal(n.effect.coins,n.reward);
          const limits = {coins:60,shield:16,heal:20,maxHp:5,bonus:3};
          const effects = Object.entries(n.effect);
          assert.ok(effects.some(([,v])=>v>0));
          assert.ok(effects.every(([k,v])=>Number.isInteger(v) && v>=0 && v<=limits[k]));
        }
        for (const step of options) {
          assert.equal(step.stage,n.stage+1);
          assert.ok(n.monsterId || step.monsterId);
          assert.ok(Math.abs(n.lane-step.lane)<=1);
          const moved = map.advance(state,step.id);
          assert.equal(map.current(moved).id,step.id);
          later.set(step.id,{state:moved,chain:Math.max(later.get(step.id)?.chain || 0,n.monsterId?chain+1:0)});
        }
      }
      paths=later;
    }
  }
  assert.deepEqual(seen,new Set(book.monsters.map(m=>m.id)));
  assert.equal(storyNames.size,20);
  assert.ok(shapes.size>10);
});

test('invalid moves and corrupted saves cannot skip floors or redeem a stop twice', () => {
  const start = map.create(87);
  const second = choose(start);
  const stop = choose(second);
  const unreachable = map.view(second).rows[2].find(n=>!map.current(second).next.includes(n.id));
  assert.ok(unreachable);
  assert.equal(map.advance(second,unreachable.id),null);
  assert.equal(map.advance(stop,map.current(stop).id),null);
  assert.equal(map.advance(stop,'1-1'),null);
  assert.equal(map.advance(stop,'40-1'),null);
  for (const bad of [null,{}, {stage:1,stages:3}, {...stop,version:2}, {...stop,seed:-1},
    {...stop,seed:3.2},{...stop,seed:Infinity},{...stop,seed:2**32},{...stop,history:'1-1'},
    {...stop,history:[]},{...stop,history:['1-1','2-0','3-2']},
    {...stop,history:Array(41).fill('1-1')},{...stop,history:['1-1','__proto__']}]) {
    assert.equal(map.valid(bad),false);
    assert.equal(map.current(bad),null);
    assert.deepEqual(map.choices(bad),[]);
    assert.equal(map.view(bad),null);
    assert.equal(map.advance(bad,'2-0'),null);
  }
});

test('scaled preview cannot change base stats, rewards or cached links', () => {
  const s = map.create('沿路读词');
  const natural = map.view(s);
  const preview = map.view(s,m=>m.hp+20);
  assert.equal(preview.current.hp,natural.current.hp+20);
  assert.deepEqual(preview.choices.map(n=>n.hp),natural.choices.map(n=>n.hp+20));
  assert.ok(preview.rows[2].every(n=>n.hp===0));
  preview.history.pop();
  preview.rows[0].length = 0;
  assert.throws(()=>natural.current.next.pop(),TypeError);
  assert.throws(()=>{natural.rows[2][1].effect.heal=1000;},TypeError);
  assert.deepEqual(map.view(s),natural);
});
