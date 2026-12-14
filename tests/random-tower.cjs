const assert=require('node:assert/strict'),test=require('node:test'),fs=require('fs'),vm=require('vm'),path=require('path');
const c=require('../docs/battle-core.js');
const all=vm.runInNewContext(['words','decks','app'].map(n=>fs.readFileSync(path.join(__dirname,'../docs',n+'.js'),'utf8').split('const $ =')[0]).join('\n')+';words');
const start=(entries=all,opt={})=>c.start(entries,{tower:true,randomPool:true,seed:34,...opt});
test('all six paths contain each of the seven elements',()=>{
 for(const p of c.paths)assert.equal(new Set(all.filter(w=>c.pathOf(w)===p.id).map(c.elementOf)).size,7)
});
test('weighted floors honor study priorities, ignore legacy firstKeys and elements, use distinct hands even across a reshuffle',()=>{
 const keys=new Set();let hits=0;
 for(let seed=0;seed<150;seed++){
  const a=start(all,{seed}),b=start(all,{seed,weights:{the:999},elements:['strike'],firstKeys:['the']});
  assert.deepEqual(a.entries,start(all,{seed,elements:['strike'],firstKeys:['the']}).entries);
  if(b.hand.some(e=>e.key==='the'))hits++;
  assert.equal(new Set(a.entries.map(x=>x.key)).size,15);
  a.entries.forEach(w=>keys.add(w.key));
 }
 assert.ok(keys.size>940);assert.ok(hits>130);
 for(let n=5;n<=15;n++){
  let s=start(all.slice(0,n));s.player.hp=10000;
  for(let turn=0;turn<40;turn++){
   assert.equal(new Set(s.hand.map(w=>w.key)).size,5);
   s=c.endTurn(s)
  }
 }
});
test('items must be equipped, charged only once per slot per floor, never on an ineffective use',()=>{
 let s=start();
 assert.equal(c.useItem(s,'spark',1),s);
 s=c.equip(s,0,'spark',3);s=c.equip(s,1,'potion',1);
 assert.equal(c.useItem(s,'potion',1),s);
 const t=c.useItem(s,'spark',3);
 assert.equal(t.player.energy,4);assert.deepEqual(t.spentSlots,[0]);
 assert.equal(c.equip(t,0,null),t);assert.equal(c.useItem(t,'spark',2),t);
 const v={...t,phase:'victory',rewards:[{}],routes:[{id:'owl'}]};
 const next=c.advance(v,0,'owl',{entries:all});
 assert.deepEqual(next.belt,t.belt);assert.deepEqual(next.spentSlots,[]);
 assert.notDeepEqual(next.entries,t.entries);
 assert.equal(c.useItem(next,'spark',2).player.energy,4);
});
test('threat is frozen for each run and remains consistent with announced routes',()=>{
 const s=start(all,{elementLevels:Object.fromEntries(c.elements.map(e=>[e.id,5])),heroPower:3});
 assert.ok(s.enemy.maxHp>start().enemy.maxHp);
 const q=c.play({...s,enemy:{...s.enemy,hp:1}},s.hand[0].key);
 const v=c.answer(q,q.question.options.indexOf(q._cards[q.question.key].meaning));
 for(const r of v.routes){
  const n=c.advance(v,0,r.id,{entries:all});
  assert.equal(n.enemy.maxHp,r.hp);
  assert.equal(n.threat,s.threat);
  assert.equal(c.forecast(n).loss,n.enemy.intent.damage);
 }
});
