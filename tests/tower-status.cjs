'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const fx = require('../docs/tower-status.js');
const core = require('../docs/battle-core.js');
const validPath = id => core.paths.some(p=>p.id===id);

test('browser and CommonJS attach the same metadata to real card paths',()=>{
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(require.resolve('../docs/tower-status.js'),'utf8'),ctx);
  for (const path of ['assault','insight','support']) assert.ok(validPath(path));
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.TowerStatus.info)),fx.info);
  assert.equal(fx.info.exposed.target,'enemy');
  assert.equal(fx.info.weaken.target,'enemy');
  assert.equal(fx.info.regen.target,'player');
});

test('read tolerates old saves and ignores inherited/unknown/nonboolean flags',()=>{
  const saved = {exposed:true,weaken:2,regen:false,unknown:true};
  assert.deepEqual(fx.read(null),{});
  assert.deepEqual(fx.read({statusEffects:saved}),{});
  assert.deepEqual(fx.read({spire:{},statusEffects:saved}),{exposed:true});
  const inherited = Object.assign(Object.create({weaken:true}),{regen:true});
  assert.deepEqual(fx.read({spire:{},statusEffects:inherited}),{regen:true});
  assert.equal(fx.attack(8,inherited),8);
});

test('the previous exposed flag is the next word\'s bonus; assault renews but never stacks',()=>{
  let s = {};
  assert.equal(fx.bonus(s),0);
  s = fx.apply(s,'assault');
  assert.deepEqual(s,{exposed:true});
  assert.equal(fx.bonus(s),2);
  const next = fx.apply(s,'assault');
  assert.notEqual(s,next);
  assert.deepEqual(s,next);
  assert.equal(fx.bonus(fx.apply(next,'guard')),0);
  assert.equal(fx.bonus(fx.apply(next,'insight',true)),0);
});

test('weaken requires a successful reaction and clamps the attack; regen remains nonstackable',()=>{
  assert.deepEqual(fx.apply({},'insight',false),{});
  assert.deepEqual(fx.apply({},'guard',true),{});
  let s = fx.apply({},'insight',true);
  assert.deepEqual(s,{weaken:true});
  for (const [base,expected] of [[0,0],[1,0],[2,0],[3,1],[8,6]]) assert.equal(fx.attack(base,s),expected);
  s = fx.apply(fx.apply(s,'support'),'support');
  assert.deepEqual(s,{weaken:true,regen:true});
  assert.equal(fx.heal(s),2);
  assert.equal(fx.heal({regen:3}),0);
  assert.equal(fx.attack(8,fx.read({spire:{}})),8);
  assert.deepEqual(fx.read(JSON.parse(JSON.stringify({spire:{},statusEffects:s}))),s);
  assert.deepEqual(fx.apply(s,'guard'),s);
});
