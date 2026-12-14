'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const S = require('../docs/tower-sentence.js');
const load = name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8');
const rows = vm.runInNewContext(['words','decks','cet6','app'].map(n=>load(n).split('const $ =')[0]).join('\n')+'\n;words');
const real = keys => ({ entries:keys.split(' ').map(k=>rows.find(e=>e.key===k)) });
const fixture = real('read books learn english good happy student students study healthy english science quickly interesting study story book a an very about');
const cast = (s,deck=fixture)=>S.evaluate(s.split(' '),deck);

test('longer phrases, modifiers and compound sentences gain bounded damage',()=>{
  const results=['I read books','I can read books','I can read books because I am happy','I can read books and I can learn English'].map(t=>cast(t));
  assert.ok(results.every(r=>r.ok && r.damage<=32));
  assert.ok(results.slice(1).every((r,i)=>r.damage>results[i].damage));
  assert.equal(cast('WE LEARN english.').sentence,'We learn English.');
  assert.ok(cast('I study science').ok);
  assert.ok(cast('I read the interesting book quickly').ok);
  assert.ok(cast('The student is happy').ok);
  assert.ok(cast('The students are very healthy').ok);
  assert.ok(cast('I am a student').ok);
});

test('reject bad agreement, fragments, filler, repeated cards and unsupported words',()=>{
  for (const text of ['the','the the the','I can books','I can read because','and I read books','I can can read',
    'I am very a student','I read an book','I read a books','I read book','I is happy','we am happy',
    'students is happy','the student study science','read books','I read books books','I can read books and I read books',
    'I am happy because I am happy','I know the word unicorn','I know the word books and the word books',
    'I read books because I like ghosts','I can unowned books','I can read books!','I read books. I study.','I read books .']) {
    const result=cast(text);
    assert.equal(result.ok,false,text);
    assert.equal(result.damage,0,text);
    assert.ok(result.reason);
  }
  assert.equal(cast('I can study',real('read')).ok,false);
  assert.equal(cast('I know the word word',real('read')).ok,false);
});

test('private deck boundary and untrusted or malformed input',()=>{
  for (const tokens of [null,{},'I study science',Array(20).fill('read'), ['I',null], [123,{word:'read'}],
    ['I','know','the','word','<img>'], ['I','read','books\u200b'], ['I','read','__proto__'], ['I','read', 'a'.repeat(500)]]) {
    assert.equal(S.evaluate(tokens,fixture).ok,false);
  }
  assert.equal(S.evaluate(['I','read'],{}).ok,false);
  assert.equal(S.bank().available,false);
  assert.equal(S.bank({entries:[{},null,{word:'<script>'}]}).available,false);
  const d={entries:[{key:'ja/水',word:'水',deck:'ja'},{key:'fr/chat',word:'chat',deck:'fr'},{key:'es/agua',word:'agua',deck:'es'}]};
  assert.ok(cast('I know the word 水',d).ok);
  assert.ok(cast('I know the word chat and the word agua',d).damage>cast('I know the word 水',d).damage);
  assert.equal(cast('I study the chat',d).ok,false);
});

test('browser API: every available 5-card pack has playable hints composed exclusively of visible tokens',()=>{
  const ctx={}; vm.runInNewContext(load('tower-sentence'),ctx);
  const module=ctx.ChaiciTowerSentence;
  assert.equal(rows.length,5241);
  function check(entries) {
    const opts={entries,correctKeys:entries.slice(-2).map(e=>e.key)};
    const bank=module.bank(opts), available=new Set([...bank.words,...bank.helpers]);
    assert.ok(bank.available && bank.examples.length>=1 && bank.examples.length<=4);
    assert.ok(bank.words.length<=15);
    for (const ex of bank.examples) {
      assert.ok(ex.tokens.every(t=>available.has(t)),ex.sentence);
      const r=module.evaluate(ex.tokens,opts);
      assert.ok(r.ok && r.damage===ex.damage && r.sentence===ex.sentence, ex.sentence);
      assert.ok(r.damage>=1 && r.damage<=32);
    }
  }
  for (let i=0;i<rows.length;i+=5) check(rows.slice(i,i+5));
  check(rows.slice(0,15));
  check(rows.slice(-15));
  check(rows);
});

test('real core state can cast exactly once per encounter after two correct answers',()=>{
  const core=require('../docs/battle-core.js');
  let s=core.start(real('read books learn english happy').entries,{tower:true,seed:1});
  const result=cast('I can read books',{entries:s.entries});
  assert.ok(result.ok);
  assert.equal(core.castUltimate(s,result),s);
  for(let i=0;i<2;i++){
    const card=s.hand.slice().sort((a,b)=>a.damage-b.damage)[0];
    s=core.play(s,card.key);
    s=core.answer(s,s.question.options.indexOf(s._cards[card.key].meaning));
  }
  assert.equal(s.ultimateReady,true);
  const next=core.castUltimate(s,result);
  assert.equal(next.ultimateUsed,true);
  assert.ok(s.enemy.hp>next.enemy.hp);
  assert.equal(core.castUltimate(next,result),next);
});
