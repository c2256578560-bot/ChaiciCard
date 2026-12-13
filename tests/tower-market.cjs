// node --test tests/tower-market.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const market = require('../docs/tower-market.js');
const core = require('../docs/battle-core.js');
const owned = new Set(['water','ja/水','constructor']);
const date = '2026-12-14';
const fixture = () => ({
  days:{[date]:{fresh:['water'],correct:['water'],freeUsed:49}},
  towerGold:4000,skin:'ember',owned:['original','ember'],packSpend:40,extraPacks:1,
  history:{water:{streak:4}},towerRun:{id:'still-playing'}
});
const buy = (p, request, coins=2000, d=date) => market.purchase(p,request,{coins,owned,date:d});

test('tower items: price, stock, consume only one, no reverse credit', () => {
  let p=fixture();
  for(const [id,price] of Object.entries({potion:15,guard:10,spark:12})) {
    const before=structuredClone(p);
    assert.equal(buy(p,{id},price-1).ok,false);
    assert.equal(market.consume(p,id),false);
    const first=buy(p,{id},price);
    assert.equal(first.ok,true);
    assert.deepEqual(p,before);
    assert.equal(first.next.towerItems[id],1);
    p=buy(first.next,{id},price).next;
    assert.equal(p.towerItems[id],2);
    assert.equal(market.consume(p,id),true);
    assert.equal(p.towerItems[id],1);
    assert.equal(market.consume(p,id),true);
    assert.equal(market.consume(p,id),false);
  }
  assert.equal(p.towerSpend,74);
  for(const key of Object.keys(fixture())) assert.deepEqual(p[key],fixture()[key]);
});

test('upgrades require an owned key, quoted level, sufficient coins, persist to +5', () => {
  let p=fixture();
  assert.equal(buy(p,{id:'level',key:'unowned',expected:0}).ok,false);
  for(const key of owned) {
    for(let level=0;level<5;++level) {
      const req={id:'level',key,expected:level};
      assert.equal(buy(p,req,(level+1)*10-1).ok,false);
      const result=buy(p,req);
      assert.equal(result.cost,(level+1)*10);
      p=JSON.parse(JSON.stringify(result.next));
      assert.equal(p.towerLevels[key],level+1);
      assert.equal(buy(p,req).ok,false);
      const entry={key,word:key,deck:key==='ja/水'?'ja':'cet4',tier:{id:'R'}};
      assert.equal(core.preview(entry,p.towerLevels[key]).damage,core.preview(entry,0).damage+2*(level+1));
    }
    assert.equal(buy(p,{id:'level',key,expected:5}).ok,false);
  }
  assert.equal(p.towerSpend,450);
});

test('50 total paid packs per local day; pack inventory and prior days survive midnight', () => {
  let p=fixture();
  const req={id:'shiny',quantity:10};
  for(let i=0; i<5; ++i) p=buy(p,req).next;
  assert.equal(p.towerSpend,market.PACK_PRICE*50);
  assert.equal(p.shinyPacks,50);
  assert.equal(p.days[date].freeUsed,49);
  assert.equal(market.packRemaining(p.days[date]),0);
  assert.equal(buy(p,{id:'shiny'}).ok,false);
  const tomorrow='2026-12-15';
  p=buy(p,{id:'shiny'},market.PACK_PRICE,tomorrow).next;
  assert.equal(p.shinyPacks,51);
  assert.equal(p.days[date].shinyBought,50);
  assert.deepEqual(p.days[tomorrow],{fresh:[],correct:[],shinyBought:1});
  p.days[tomorrow].extraBought=48;
  assert.equal(buy(p,req,2000,tomorrow).ok,false);
  p=buy(p,{id:'shiny'},market.PACK_PRICE,tomorrow).next;
  assert.equal(market.packRemaining(p.days[tomorrow]),0);
});

test('invalid item, corrupt stock, unaffordable and malformed bulk order do not mutate save', () => {
  const p=fixture(), before=structuredClone(p);
  for(const id of ['__proto__','constructor','not-stock']) {
    assert.equal(buy(p,{id}).ok,false);
    assert.equal(market.consume(p,id),false);
  }
  for(const quantity of [0,-1,2.5,'1',Number.MAX_SAFE_INTEGER,51]) {
    assert.equal(buy(p,{id:'shiny',quantity}).ok,false);
  }
  assert.equal(buy(p,{id:'shiny'},market.PACK_PRICE-1).ok,false);
  assert.deepEqual(p,before);
  p.towerItems={spark:-2};
  assert.equal(buy(p,{id:'spark'}).ok,false);
  assert.equal(market.consume(p,'spark'),false);
  p.days[date].shinyBought=-2;
  assert.equal(buy(p,{id:'shiny'}).ok,false);
});
