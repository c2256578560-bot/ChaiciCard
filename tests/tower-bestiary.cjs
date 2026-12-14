'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const book=require('../docs/tower-bestiary.js');
const {monsters,list,byId,render,dataUri,zones}=book;

test('bestiary: 125 named combatants across five escalating chapters',()=>{
  assert.equal(zones.length,5);
  assert.equal(monsters.length,125);
  for (const k of ['id','name','tip']) assert.equal(new Set(monsters.map(m=>m[k])).size,125,k);
  assert.equal(new Set(monsters.map(m=>JSON.stringify([m.hp,m.moves]))).size,125);
  assert.equal(new Set(monsters.map(m=>m.pattern)).size,28);
  for (const [rank,count] of [['normal',18],['elite',5],['boss',2]]) {
    let prevHp=0,prevAttack=0;
    for(let i=0;i<5;i++) {
      const roster=list(i,rank);
      assert.equal(roster.length,count);
      const avg=k=>roster.reduce((t,m)=>t+m[k],0)/count;
      assert.ok(avg('hp')>prevHp);
      assert.ok(avg('attack')>prevAttack);
      prevHp=avg('hp');prevAttack=avg('attack');
      if(rank!=='normal'){
        const lower=list(i,rank==='boss'?'elite':'normal');
        assert.ok(Math.min(...roster.map(m=>m.hp))>Math.max(...lower.map(m=>m.hp)));
      }
    }
  }
  assert.deepEqual(byId('slime').moves,[[6,0],[4,4],[9,0]]);
  assert.equal(byId('slime').hp,35);
  assert.equal(list(5).length,0);
});

test('bestiary: telegraphs have a legal counter, including the turn of an enrage',()=>{
  for (const m of monsters){
    assert.equal(byId(m.id),m);
    assert.ok(Object.isFrozen(m)&&Object.isFrozen(m.moves));
    assert.ok(m.tip.length>=8&&m.trait.length>=2&&m.description.includes(m.trait));
    assert.equal(m.elite,m.rank==='elite');assert.equal(m.boss,m.rank==='boss');
    assert.equal(m.coins,m.reward);assert.ok(Number.isInteger(m.coins)&&m.coins>0);
    if(m.boss){
      assert.equal(m.moves.length,m.fury.length);
      assert.ok(m.moves.some(x=>x[2]),m.id);
      assert.ok(m.fury.some((x,i)=>x[0]>m.moves[i][0]));
    }
    for (const turnSet of [m.moves,...(m.boss?[m.fury]:[])]){
      assert.ok(turnSet.length>=2);
      for(const [i,[a,b,c]] of turnSet.entries()){
        assert.ok(Number.isInteger(a)&&a>=0&&a<=24&&Number.isInteger(b)&&b>=0&&b<=17&&a+b>0);
        if(!c)continue;
        assert.ok(m.boss&&['combo','shield'].includes(c));
        assert.equal(m.moves[i][2],m.fury[i][2]);
        if(c==='shield')assert.ok(i>0&&m.moves[i-1][1]>0&&m.fury[i-1][1]>0,m.id);
      }
    }
  }
});

test('bestiary: independent browser export and 125 distinct, safe offline SVG portraits',()=>{
  const ctx={}; vm.runInNewContext(fs.readFileSync(require.resolve('../docs/tower-bestiary.js'),'utf8'),ctx);
  const seen=new Set();
  for(const m of monsters){
    const svg=render(m);
    assert.equal(svg,ctx.TowerBestiary.render(m.id));
    assert.equal(svg,decodeURIComponent(dataUri(m).split(',')[1]));
    assert.ok(svg.includes('aria-label="'+m.name+'"')&&svg.includes('viewBox="0 0 160 160"'));
    assert.ok(svg.length>800);
    assert.doesNotMatch(svg,/undefined|NaN|<script|<image|<foreignObject|\shref=|\sid=|\son[a-z]+\s*=/i);
    seen.add(svg.replace(/aria-label="[^"]*"/,''));
  }
  assert.equal(seen.size,monsters.length);
  assert.equal(new Set(monsters.map(m=>m.shape)).size,36);
  assert.equal(render('unknown'),'');
  assert.equal(dataUri(null),'');
  assert.equal(render({id:'slime',name:'<script>'}),render('slime'));
});
