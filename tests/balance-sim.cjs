// Seeded, automatic comparison for tuning. No vocabulary answers are sent anywhere.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=f=>fs.readFileSync(path.join(__dirname,'../docs',f+'.js'),'utf8');
const words=vm.runInNewContext(['words','decks','app'].map(f=>src(f).split('const $ =')[0]).join('\n')+';words').filter(w=>w.deck==='cet4');
const core=require('../docs/battle-core.js');
function run(seed,accuracy,rank,withItems,baseline=false){
 let x=seed,rand=()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/4294967296);
 const entries=words.slice(seed%1070,seed%1070+110);
 const opt={tower:true,seed,randomPool:true,elementLevels:Object.fromEntries(core.elements.map(e=>[e.id,rank])),heroPower:rank?Math.ceil(rank/2):0,entries,belt:['potion','guard']};
 let s=core.start(entries,opt),turns=0,items=0;
 function restore(){
  if(!baseline)return;
  const e=s.enemy;e.maxHp=e.hp={slime:35,owl:52,eclipse:67,dragon:124,prism:122}[e.id];
  e.intent.damage-=e.force;e.intent.block=Math.max(0,e.intent.block-e.armor);e.force=e.armor=0;
 }
 restore();
 for(let n=0;n<200;n++){
  if(['complete','defeat'].includes(s.phase))return [+(s.phase==='complete'),turns];
  if(s.phase==='victory'){
   s=core.advance(s,0,s.routes[(seed>>(s.stage-1))%2].id,opt);restore();continue;
  }
  if(s.hand.length&&s.player.energy){
   const score=c=>c.damage+Math.min(c.block,core.forecast(s).loss)*.65+2*c.refund+c.boost;
   const k=[...s.hand].sort((a,b)=>score(b)-score(a))[0].key;
   const q=core.play(s,k),ok=rand()<accuracy;
   s=core.answer(q,q.question.options.findIndex(o=>(o===q._cards[k].meaning)===ok),{id:seed%3,power:opt.heroPower});
  }else{
   if(withItems&&items<2&&core.forecast(s).loss>=7){
    const t=core.useItem(s,s.player.hp<22?'potion':'guard',1);
    if(t!==s){items++;s=t}
   }
   turns++;s=core.endTurn(s);
  }
 }
 throw Error('run timed out');
}
if(require.main===module){
 const count=Number(process.argv[2]||200);
 for(const [accuracy,level,items] of [[.65,0,false],[.8,0,false],[.8,0,true],[1,0,false],[.8,2,false],[.8,5,false],[1,5,false]]){
  const result=[true,false].map(base=>{
   let wins=0,turns=0;
   for(let i=1;i<=count;i++){const [win,t]=run(i*137,accuracy,level,items,base);wins+=win;turns+=t}
   return (100*wins/count).toFixed(1)+'% / '+(turns/count).toFixed(1);
  });
  console.log({accuracy,level,items,before:result[0],after:result[1]});
 }
}
