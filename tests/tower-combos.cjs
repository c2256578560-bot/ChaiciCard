/* node --test tests/tower-combos.cjs */
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const combo = require('../docs/tower-combos.js');
const source = file => readFileSync(path.join(__dirname,'../docs',file),'utf8');
const data = vm.runInNewContext(source('words.js')+';'+source('decks.js')+';({wordData,decks})');
const cards = [
  ...data.wordData.map(([word,,meaning]) => ({key:word, deck:'cet4', word, meaning})),
  ...Object.entries(data.decks).flatMap(([deck,pack]) => (pack.rows || []).map(([word,,meaning]) =>
    ({key:deck+'/'+word,deck,word,meaning})))
].map(Object.freeze);
const byKey = new Map(cards.map(c=>[c.key,c]));
const pair = (a,b) => combo.evaluate(byKey.get(a),byKey.get(b));

test('all 1,250 CET-4 cards have a POS; pron. is not n.; aliases and alternative POS work', () => {
  assert.equal(cards.length,1250);
  for (const card of cards) assert.ok(combo.posLabel(card),card.key);
  assert.deepEqual(combo.tags(byKey.get('you')),['pron']);
  assert.deepEqual(combo.tags(byKey.get('english')),['n','adj']);
  assert.deepEqual(combo.tags({definition:'vt. 吃(词性 adj.)；vi. 吃饭；n. 食物'}),['v','n']);
  assert.equal(combo.classify({pos:'名词'}),'n');
  assert.equal(combo.classify({word:'unclassified',meaning:'?'}),'');
  assert.equal(combo.classify({deck:'fr',word:'unlisted'}),'');
  assert.equal(pair('english','big').joint,'形容词联击');
});

test('starter hand demonstrates play order, joint moves and resonance', () => {
  assert.equal(pair('read','books').resonance,'搭配共鸣');
  assert.notEqual(pair('books','read').resonance,'搭配共鸣');
  assert.equal(pair('learn','english').resonance,'搭配共鸣');
  assert.deepEqual(pair('read','learn'),{damage:7,block:0,heal:0,joint:'动词联击',resonance:'研习共鸣',label:'动词联击 · 研习共鸣'});
  assert.equal(pair('student','you').block,2);
  assert.equal(pair('student','you').damage,2);
  assert.equal(pair('good','bad').resonance,'反义共鸣');
  assert.equal(pair('big','large').resonance,'近义共鸣');
  assert.equal(pair('work','working').resonance,'词族共鸣');
});

test('foreign nouns match curated themes and translations, not accidental spellings', () => {
  for(const [deck,word] of [['ja','電車'],['es','estación'],['fr','livre'],['ja','水'],
    ['fr','eau'],['es','pan'],['fr','pain'],['es','billete'],['ja','切符']]){
    const key=deck+'/'+word;
    byKey.set(key,{key,deck,word});
  }
  assert.equal(pair('ja/電車','es/estación').resonance,'出行共鸣');
  assert.equal(pair('fr/livre','book').resonance,'同义共鸣');
  assert.equal(pair('ja/水','fr/eau').heal,1);
  assert.equal(pair('es/pan','fr/pain').resonance,'同义共鸣');
  assert.equal(pair('es/billete','ja/切符').resonance,'同义共鸣');
  assert.equal(combo.evaluate({deck:'cet4',word:'pain',pos:'n'},byKey.get('es/pan')).resonance,'');
  assert.equal(combo.evaluate({key:'fr/eau'},{key:'ja/水'}).resonance,'同义共鸣');
});

test('no duplicate, invented or first-card combo; bonuses stay bounded', () => {
  for (const prev of [null,{},byKey.get('book'),{word:' BOOK '},{key:'book', word:'library'}])
    assert.equal(combo.evaluate(prev,byKey.get('book')).label,'');
  assert.equal(pair('and','students').label,'');
  for (let i=0;i<cards.length;i++) {
    const out = combo.evaluate(cards[i],cards[(i*71+17)%cards.length]);
    assert.ok(out.damage<=7 && out.block<=2 && out.heal<=1);
    assert.ok(out.label || !out.damage);
    assert.equal(combo.evaluate(cards[i],cards[i]).label,'');
  }
});

test('browser script with no DOM or storage produces the same bonuses as CommonJS', () => {
  const context = {};
  vm.runInNewContext(source('tower-combos.js'),context);
  const result = context.ChaiciTowerCombos.evaluate(byKey.get('read'),byKey.get('learn'));
  assert.deepEqual({...result},pair('read','learn'));
});
