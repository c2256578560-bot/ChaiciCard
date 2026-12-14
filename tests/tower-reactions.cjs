// node --test tests/tower-reactions.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const core=require('../docs/battle-core.js');
const load=name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8');
const all=Array.from(vm.runInNewContext(['words','decks','cet6','app'].map(n=>load(n).split('const $ =')[0]).join('\n')+';words'));
const byKey=new Map(all.map(e=>[e.key,e]));
const owned=(keys)=>keys.map(k=>byKey.get(k));
const main=owned(['read','books','learn','weather','climate']);
const selection=['strike','guard','frost'];
const start=(entries=main,elements=selection,options={})=>core.start(entries,{tower:true,elements,seed:177,...options});
const json=s=>JSON.parse(JSON.stringify(s));
function play(s,key,correct=true){
  const q=core.play(s,key);
  assert.equal(q.phase,'question');
  return core.answer(q,q.question.options.findIndex(v=>(v===q._cards[key].meaning)===correct));
}

test('real dictionaries cover all seven elements and allow six independent paths in each',()=>{
  const ids=core.elements.map(e=>e.id), paths=core.paths.map(p=>p.id);
  assert.equal(ids.length,7);
  assert.deepEqual(paths,['assault','guard','insight','support','vanguard','swift']);
  const elements=new Map(ids.map(id=>[id,[]]));
  for(const word of all)elements.get(core.elementOf(word)).push(word);
  for(const words of elements.values()){
    assert.ok(words.length>=5);
    assert.deepEqual(new Set(words.map(core.pathOf)),new Set(paths));
  }
  assert.equal(core.elementOf(byKey.get('weather')),'frost');
  assert.equal(core.preview(byKey.get('weather')).kind,'guard');
  assert.equal(core.preview(byKey.get('weather'),0,{legacy:true}).element,'guard');
  assert.ok(elements.get('frost').some(e=>e.deck==='cet4'&&['SR','SSR'].includes(e.tier.id)));
  assert.ok(elements.get('frost').some(e=>e.deck!=='cet4'));
  assert.deepEqual(new Set(core.reactions.flatMap(r=>r.elements)),new Set(ids));
});

test('paths affect actual card stats independently of element and preserve traits and level increments',()=>{
  const fire=all.filter(e=>core.elementOf(e)==='strike');
  for(const [id,dmg,shield,heal] of [['assault',2,0,0],['guard',-1,3,0],['insight',0,0,0],['support',-1,0,2],['vanguard',-1,0,0],['swift',-1,0,0]]){
    const e=fire.find(word=>core.pathOf(word)===id);
    const legacy=core.preview(e,0,{legacy:true}), newCard=core.preview(e);
    assert.equal(newCard.element,'strike');
    assert.equal(newCard.path,id);
    assert.equal(newCard.damage,legacy.damage+dmg);
    assert.equal(newCard.block,legacy.block+shield);
    assert.equal(newCard.heal,legacy.heal+heal);
    assert.equal(newCard.boost,legacy.boost+(id==='vanguard'?2:0));
    assert.equal(newCard.refund,Math.max(legacy.refund,id==='swift'?1:0));
    assert.equal(core.preview(e,3).damage,newCard.damage+6);
    assert.deepEqual(newCard.trait,legacy.trait);
  }
});

test('successful mixed-element answers execute real damage or shield and stack with word combinations',()=>{
  const s=start(), first=play(s,'read');
  assert.equal(first.lastReaction,null);
  const books=first.hand.find(c=>c.key==='books');
  const saved=json(core.play(first,'books'));
  const next=core.answer(saved,saved.question.options.indexOf(saved._cards.books.meaning));
  const forge=core.reactionFor(first.previous,books);
  assert.equal(forge.id,'forge');
  assert.deepEqual(next.lastReaction,forge);
  assert.equal(next.stats.reactions,1);
  assert.ok(next.lastCombo?.label);
  assert.equal(next.enemy.hp,first.enemy.hp-books.damage-(next.lastCombo?.damage||0)-forge.damage);
  assert.equal(next.player.block,first.player.block+books.block+(next.lastCombo?.block||0)+forge.block);
  const second=play(first,'climate');
  assert.equal(second.lastReaction.id,'melt');
  const finishing=first.hand.find(c=>c.key==='climate');
  assert.equal(second.lastReaction.damage,5+(finishing.path==='insight'?2:0));
  assert.equal(second.lastReaction.pathBonus,finishing.path==='insight'?2:0);
  const iceWater=start(owned(['read','learn','the','a','climate']),['strike','drain','frost']);
  const ice=play(iceWater,'climate'), water=play(ice,'the');
  assert.equal(water.lastReaction.id,'freeze');
  assert.equal(water.lastReaction.block,6);
  assert.ok(water.player.block>=ice.player.block+6);
});

test('first card, same element, wrong answer or turn change never trigger a reaction',()=>{
  const s=start(), hit=play(s,'read');
  assert.equal(play(hit,'learn').lastReaction,null);
  const miss=play(hit,'books',false);
  assert.equal(miss.lastReaction,null);
  assert.equal(miss.stats.reactions,0);
  assert.equal(miss.previous,null);
  assert.equal(play(miss,'climate').lastReaction,null);
  const turn=core.endTurn(hit);
  assert.equal(turn.lastReaction,null);
  assert.equal(play(turn,'books').lastReaction,null);
  assert.equal(core.reactionFor(hit.previous,hit.previous),null);
});

test('old elemental rounds retain old allocation, stats and continuation; new frost uses its actual level',()=>{
  const words=main;
  const old=start(words,['strike','guard'],{reactionRules:false,elementLevels:{strike:2,guard:1,frost:5}});
  assert.equal(old.reactionRules,undefined);
  assert.equal(old._cards.weather.card.element,'guard');
  assert.equal(old._cards.weather.card.level,1);
  assert.equal(old._cards.weather.card.path,undefined);
  const pending=json(core.play(old,'weather'));
  const upgraded=core.syncLevels(pending,{strike:2,guard:3,frost:5});
  assert.deepEqual(upgraded.question,pending.question);
  assert.equal(upgraded._cards.weather.card.element,'guard');
  assert.equal(upgraded._cards.weather.card.level,3);
  assert.equal(play(play(old,'read'),'books').lastReaction,undefined);
  let victory=old;
  while(victory.phase==='turn'){
    const next=victory.hand.find(c=>c.cost<=victory.player.energy);
    victory=next?play(victory,next.key):core.endTurn(victory);
  }
  assert.equal(victory.phase,'victory');
  const floor=core.advance(victory,0,'owl',{entries:words});
  assert.equal(floor._cards.weather.card.element,'guard');
  assert.equal(floor._cards.weather.card.level,1);
  assert.equal(floor.reactionRules,undefined);
  const latest=start(main,selection,{elementLevels:{strike:1,guard:2,frost:3}});
  assert.equal(latest.reactionRules,1);
  for(const [key,level] of [['weather',3],['climate',3],['books',2],['read',1]])
    assert.equal(latest._cards[key].card.level,level);
  assert.equal(core.syncLevels(json(latest),{frost:5})._cards.weather.card.level,5);
});

test('破阵: correct battle entry does two more damage, a miss gets no effect or reaction',()=>{
  const fire=all.filter(e=>core.elementOf(e)==='strike');
  const lead=fire.find(e=>core.pathOf(e)==='assault');
  const entries=[lead,...fire.filter(e=>e.key!==lead.key).slice(0,4)];
  const s=start(entries,['strike']);
  const older=core.preview(lead,0,{legacy:true});
  assert.equal(s.hand.find(x=>x.key===lead.key).path,'assault');
  assert.equal(play(s,lead.key).enemy.hp,s.enemy.hp-older.damage-2);
  const wrong=play(s,lead.key,false);
  assert.equal(wrong.enemy.hp,s.enemy.hp);
  assert.equal(wrong.player.block,s.player.block);
  assert.equal(wrong.stats.reactions,0);
});
