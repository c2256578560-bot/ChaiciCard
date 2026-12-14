// Deterministic, offline formation tests. Does not modify a player save.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),vm = require('node:vm');
const book = require('../docs/tower-bestiary.js');
const map = require('../docs/tower-spire.js');
const formation = require('../docs/tower-formation.js');
const clone = s=>JSON.parse(JSON.stringify(s));
const count = (list,key)=>list.reduce((n,x)=>n+x[key],0);

function* stages(seed) {
  let route=map.create(seed);
  for (let stage=1;stage<=40;stage++) {
    if (stage%8===1) yield* map.view(route,foe=>foe.hp+13).rows.flat();
    const next=map.choices(route)[0];
    if (next) route=map.advance(route,next.id);
  }
}
function assemble(n,seed=0) {
  const foe=book.byId(n.monsterId);
  const lead={id:foe.id,name:foe.name,zone:n.zone,block:0,force:3,armor:1,
    hp:n.hp,maxHp:n.hp,coins:foe.coins,boss:foe.boss,elite:foe.elite};
  const s={stage:n.stage,spire:{seed,history:[n.id]},_seed:76};
  const before=clone({s,lead});
  const group=formation.create(s,lead);
  assert.deepEqual({s,lead},before);
  return group;
}

test('all map branches agree with combat: native IDs, HP and reward conserved, no repeated silhouettes or altered RNG',()=>{
  const seen=new Set(), sizes=new Map();
  for(let seed=0;seed<64;seed++) for(const n of stages(seed)) {
    const team=formation.preview(n,seed);
    if(!n.monsterId){assert.deepEqual(team,[]);continue;}
    const enemies=assemble(n,seed);
    assert.equal(team[0].id,n.monsterId);
    assert.deepEqual(enemies.map(e=>e.id),team.map(e=>e.id));
    assert.deepEqual(enemies.map(e=>e.hp),team.map(e=>e.hp));
    assert.equal(count(enemies,'hp'),n.hp);
    assert.equal(count(enemies,'coins'),n.reward);
    assert.equal(new Set(team.map(e=>book.byId(e.id).shape)).size,team.length);
    for(const [i,member] of team.entries()) {
      seen.add(member.id);
      assert.equal(member.slot,i);
      assert.equal(member.hp,member.maxHp);
      assert.ok(member.hp>0);
      assert.equal(member.monsterId,member.id);
      assert.equal(book.byId(member.id).zone,n.zone);
      if(i)assert.equal(book.byId(member.id).rank,'normal');
    }
    if(!sizes.has(n.zone))sizes.set(n.zone,new Set());
    sizes.get(n.zone).add(team.length);
    if(n.stage<=8) assert.equal(team.length,1);
    if(n.stage===9) assert.deepEqual(team.map(e=>e.role),['lead','guard']);
    if(n.stage>=17) assert.ok(team.length>=2);
    if(n.stage>=17&&n.kind==='elite') assert.equal(team.length,3);
    if(n.stage>=17&&n.kind==='fight'&&n.lane===1) assert.equal(team.length,2);
    if(n.stage>=28&&n.kind==='fight'&&n.lane!==1) assert.equal(team.length,3);
  }
  assert.equal(seen.size,book.monsters.length);
  assert.deepEqual([...sizes.values()].map(values=>[...values].sort()),[[1],[1,2],[2,3],[2,3],[2,3]]);
});

test('browser and reload match; no reroll by opening the map, swapping targets or drawing',()=>{
  const world={TowerBestiary:book};
  const source=fs.readFileSync(require.resolve('../docs/tower-formation.js'),'utf8');
  vm.runInNewContext('Math.random=()=>{throw Error("shared RNG")};\n'+source,world);
  const node=[...stages(137)].find(n=>n.stage===24);
  const group=assemble(node,137);
  const leader={...group[0],hp:node.hp,maxHp:node.hp};
  const state={stage:24,spire:{history:[node.id],seed:137}};
  for(const cursor of [0,1,2]) {
    const s={...state,_seed:824+cursor,targetIndex:cursor};
    assert.deepEqual(clone(world.TowerFormation.preview(node,137)),formation.preview(node,137));
    assert.deepEqual(clone(world.TowerFormation.create(s,leader)),group);
    assert.deepEqual(formation.create(clone(s),clone(leader)),group);
  }
  assert.deepEqual(formation.create({},leader),[leader]);
});

test('two late wings act on independent clocks; ally aid has a live target; charges and attack budget use original rhythm',()=>{
  const kits=new Set(), bosses=new Set();
  for(let seed=0;seed<12;seed++) for(const n of stages(seed)) {
    if(!n.monsterId)continue;
    const group=assemble(n,seed);
    if(group.length===1)continue;
    const first=book.byId(n.monsterId);
    if(first.boss)bosses.add(n.monsterId);
    for(let turn=1;turn<=12;turn++) {
      const roster=group.map((e,i)=>({...e,enraged:!i&&first.boss&&turn>=7}));
      const intents=roster.map(e=>formation.intent(e,turn,roster));
      const rhythm=roster[0].enraged ? first.fury : first.moves;
      const [raw,block,counter]=rhythm[(turn-1)%rhythm.length];
      const budget=raw ? raw+roster[0].force : 0;
      assert.ok(count(intents,'damage')<=budget);
      assert.equal(intents[0].counter,counter||'');
      assert.equal(intents[0].block,block ? block+roster[0].armor : 0);
      const buffed=formation.intent({...roster[0],rally:2},turn,roster);
      assert.equal(buffed.damage,intents[0].damage+(intents[0].damage ? 2 : 0));
      for(const [slot,m] of intents.entries()) {
        assert.ok(m.label&&m.kind&&Number.isInteger(m.damage)&&m.damage>=0&&m.block>=0);
        if(!slot)continue;
        if(m.ward||m.rally||m.hex) {
          kits.add(m.kind);
          assert.equal(m.counter,'combo');
          assert.equal(m.damage,0);
          assert.equal(m.targetSlot,m.hex ? undefined : 0);
        }
      }
      const noLeader=roster.map((e,i)=>i?e:{...e,hp:0});
      const surviving=noLeader.slice(1).map(e=>formation.intent(e,turn,noLeader));
      assert.ok(count(surviving,'damage')<=first.attack+roster[0].force);
      for(const move of surviving) if(move.ward || move.rally)assert.ok(noLeader[move.targetSlot].hp>0);
    }
  }
  assert.deepEqual([...kits].sort(),['hex','rally','ward']);
  assert.equal(bosses.size,8);
});

test('route tiles show the same team and scaled health as the upcoming fight; readonly cannot advance',()=>{
  const world={TowerBestiary:book,TowerFormation:formation};
  const source=fs.readFileSync(require.resolve('../docs/tower-spire-ui.js'),'utf8');
  vm.runInNewContext(source,world);
  let s=map.create(23456);
  for(let stage=1;stage<=39;stage++) {
    const v={...map.view(s,m=>m.hp+10),seed:s.seed};
    for(const node of v.choices) {
      const group=formation.preview(node,s.seed);
      if(group.length<2)continue;
      const html=world.TowerSpireUI.render({...v,selectedId:node.id});
      assert.ok(html.includes('合计 '+node.hp+' 生命'));
      assert.ok(html.includes(group.length+' 敌'));
      assert.ok(html.includes('联招可打断支援'));
      for(const member of group.slice(1))assert.ok(html.includes(member.name+' '+member.hp));
    }
    assert.ok(!world.TowerSpireUI.render({...v,readonly:true}).includes('data-sa-go'));
    s=map.advance(s,v.choices[0].id);
  }
});
