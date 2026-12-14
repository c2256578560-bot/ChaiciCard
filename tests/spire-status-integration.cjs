const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../docs/battle-core.js');
const fixture=[
 {key:'read',word:'read',meaning:'v.阅读'},
 {key:'books',word:'books',meaning:'n.书籍'},
 {key:'learn',word:'learn',meaning:'v.学习'},
 {key:'english',word:'english',meaning:'n.英语'},
 {key:'evidence',word:'evidence',meaning:'n.证据'},
];
const game=spire=>core.start(fixture,{tower:true,randomPool:true,spire,seed:1});
const choose=(s,k,ok=true)=>{
 const q=core.play(s,k), right=q._cards[k].meaning;
 return core.answer(q,q.question.options.findIndex(t=>(t===right)===ok));
};
function forced(s,key,path) {
 s.hand=s.hand.map(c=>c.key===key?{...c,path}:c);
 return s;
}
test('破绽增加下一张正确卡的伤害、错误不消费、旧规则不添加此状态',()=>{
 let s=game(true);s=choose(forced(s,'read','assault'),'read');
 assert.equal(s.statusEffects.exposed,true);
 s=choose(s,'english',false);assert.equal(s.statusEffects.exposed,true);
 const card=s.hand.find(c=>c.key==='evidence');
 let expected=s.enemy.hp-card.damage-2;
 s=choose(forced(s,'evidence','guard'),'evidence');
 assert.equal(s.statusEffects.exposed,undefined);
 assert.equal(s.enemy.hp,expected);
 const legacy=choose(forced(game(false),'read','assault'),'read');
 assert.equal(legacy.statusEffects,undefined);
});
test('虚弱同步预报与伤害；回春在敌人行动后结算且不能复活',()=>{
 let s=game(true);s.enemy={...s.enemy,hp:99,maxHp:99};
 s=choose(forced(s,'read','support'),'read');
 s=choose(forced(s,'books','insight'),'books');
 assert.equal(s.statusEffects.weaken,true);
 assert.equal(s.statusEffects.regen,true);
 s.player={...s.player,hp:20,block:0};
 const {loss}=core.forecast(s);
 assert.equal(loss,s.enemy.intent.damage-2);
 const next=core.endTurn(JSON.parse(JSON.stringify(s)));
 assert.equal(next.player.hp,20-loss+2);
 assert.deepEqual(next.statusEffects,{});
 s.player.hp=1;
 const lose=core.endTurn(s);
 assert.equal(lose.phase,'defeat');
 assert.equal(lose.player.hp,0);
 assert.deepEqual(lose.statusEffects,{});
});
