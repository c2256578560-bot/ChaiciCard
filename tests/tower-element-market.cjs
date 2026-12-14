// node --test tests/tower-element-market.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const market = require('../docs/tower-market.js');
const core = require('../docs/battle-core.js');
const byKey = new Map([
  ['read','v','阅读'], ['learn','v','学习'], ['books','n','书籍'], ['time','n','时间'],
  ['good','adj','好的'], ['often','adv','经常'], ['the','art','这'], ['to','prep','向'],
  ['weather','n','天气'], ['run','v','跑步']
].map(([key, primary, gloss]) => [key,{
  key, word:key, primary, deck:'cet4', tier:{id:'N'}, meaning:primary + '.' + gloss
}]));
const owned = new Set([...byKey.keys()].filter(k => k !== 'run'));
const date = '2026-12-14';
const quote = (key,expected=0) => ({id:'element',key,expected});
const buy = (p,req,overrides) => market.purchase(p,req,{coins:100,owned,date,byKey,...overrides});
const initial = () => ({
  towerElementsMigrated:true, towerSpend:25, towerLevels:{read:2}, towerWordUpgradeRefund:30,
  days:{[date]:{extraBought:49,shinyBought:1}}, shinyPacks:1, towerItems:{potion:1}
});

test('forge: one purchase levels every word of the chosen element, even future draws', () => {
  const p=initial(), entries=[...owned].map(key=>byKey.get(key));
  const setup={tower:true,elements:['strike','guard','boost'],seed:41};
  p.towerRun=core.start(entries,setup);
  const snapshot=structuredClone(p);
  const result=buy(p,quote('strike'),{coins:10});
  assert.equal(result.ok,true);
  assert.equal(result.cost,10);
  const {next}=result;
  assert.deepEqual(p,snapshot);
  assert.deepEqual(next,{...p,towerSpend:35,towerElementLevels:{strike:1}});
  const synced=core.syncLevels(next.towerRun,next.towerElementLevels);
  for(const key of ['read','learn']) {
    const card=synced._cards[key].card;
    assert.equal(card.damage, p.towerRun._cards[key].card.damage+2);
    assert.equal(card.level,1);
  }
  assert.deepEqual(synced._cards.books,p.towerRun._cards.books);
  const later=core.start([...byKey.values()],{...setup,elementLevels:next.towerElementLevels});
  assert.equal(later._cards.run.card.level,1);
  assert.equal(market.packRemaining(next.days[date]),0);
});

test('forge: seven independent +5 caps, unchanged prices and stale quote protection', () => {
  let p=initial();
  for (const {id} of core.elements) {
    for (let level=0;level<5;level++) {
      const request=quote(id,level), cost=(level+1)*10;
      assert.equal(buy(p,request,{coins:cost-1}).ok,false);
      const result=buy(p,request,{coins:cost});
      assert.equal(result.cost,cost);
      p=JSON.parse(JSON.stringify(result.next));
      assert.equal(p.towerElementLevels[id],level+1);
      assert.equal(buy(p,request).ok,false);
    }
    assert.equal(buy(p,quote(id,5)).ok,false);
  }
  assert.equal(p.towerSpend,25+core.elements.length*150);
  assert.equal(p.towerLevels.read,2);
});

test('forge: no word-level purchases after migration, no unknown or unowned classes', () => {
  const p=initial(), before=structuredClone(p);
  for (const key of ['read', 'constructor','__proto__',null,'']) {
    assert.equal(buy(p,quote(key)).ok,false);
  }
  assert.equal(buy(p,{id:'level',key:'read',expected:2}).ok,false);
  assert.equal(buy(p,{...quote('strike'),quantity:2}).ok,false);
  assert.equal(buy(p,quote('strike'),{owned:new Set(['books','strike'])}).ok,false);
  assert.equal(buy(p,quote('strike'),{byKey:new Map()}).ok,false);
  for (const lv of [-1,1.5,6,'2',null]) {
    assert.equal(buy({...p,towerElementLevels:{strike:lv}},quote('strike',lv)).ok,false);
  }
  assert.deepEqual(p,before);
});
