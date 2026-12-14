const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const c=require('../docs/battle-core.js');
const entries=vm.runInNewContext(['words','decks','app'].map(n=>fs.readFileSync(path.join(__dirname,'../docs',n+'.js'),'utf8').split('const $ =')[0]).join('\n')+';words').filter(e=>['read','books','learn','english','market'].includes(e.key));
function start(){
 const s=c.start(entries,{tower:true,seed:78,elements:[...new Set(entries.map(c.elementOf))]});
 s.enemy.hp=s.enemy.maxHp=200;s.player.hp=12;return s;
}
function use(s,k,id,power=2,correct=true){
 const q=c.play(s,k);
 return c.answer(q,q.question.options.findIndex(x=>(x===q._cards[k].meaning)===correct),{id,power});
}
test('scholar applies only to a successful combo',()=>{
 const s=use(start(),'read',0);
 assert.equal(s.enemy.hp,use(start(),'read',0,0).enemy.hp);
 assert.equal(use(s,'learn',0).enemy.hp,use(s,'learn',0,0).enemy.hp-2);
});
test('mage heals once on success, persisted across a reload',()=>{
 const s=start(),t=use(s,'read',1);
 assert.equal(t.player.hp,use(s,'read',1,0).player.hp+2);
 assert.equal(use(JSON.parse(JSON.stringify(t)),'books',1).player.hp,use(t,'books',1,0).player.hp);
 assert.equal(use(s,'read',1,3,false).player.hp,s.player.hp);
});
test('oath protects only on a high rarity correct answer',()=>{
 const s=start();
 for(const card of s.hand){
  const bonus=['SR','SSR'].includes(card.tier.id)?2:0;
  assert.equal(use(s,card.key,2).player.block,card.block+bonus);
  assert.equal(use(s,card.key,2,2,false).player.block,0);
 }
});
