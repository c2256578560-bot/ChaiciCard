// Offline tuning and regression: no fixtures or profile writes.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const core=require('../docs/battle-core.js');
const spire=require('../docs/tower-spire.js');
const sentence=require('../docs/tower-sentence.js');
const src=name=>fs.readFileSync(path.join(__dirname,'../docs',name+'.js'),'utf8');
const english=vm.runInNewContext(['words','decks','app'].map(name=>src(name).split('const $ =')[0]).join('\n')+';words').filter(w=>w.deck==='cet4');
const startWords=new Set(['read','learn','books','english','evidence']);
function run(seed,accuracy,collection='growing',rank=0,challenge=false){
  const starter=english.filter(w=>startWords.has(w.key));
  const pool=collection==='starter'?starter:starter.concat(english.slice(seed%900,(seed%900)+(collection==='small'?25:120)).filter(w=>!startWords.has(w.key)));
  let rnd=seed;
  const chance=()=>((rnd=(Math.imul(1664525,rnd)+1013904223)>>>0)/4294967296);
  const options={entries:pool,seed,spire:true,tower:true,randomPool:true,elementLevels:Object.fromEntries(core.elements.map(e=>[e.id,rank])),heroPower:1};
  let s=core.start(pool,options),turns=0;
  for(let count=0;count<2800;count++){
    if(s.phase==='complete'||s.phase==='defeat')return {win:s.phase==='complete',stage:s.stage,kills:s.stats.kills,turns,hp:s.player.hp};
    if(s.phase==='victory'||s.phase==='stop'){
      const choices=spire.choices(s.spire);
      const scoreRoute=n=>n.kind==='rest'?(s.player.hp<24?10:3):n.kind==='elite'?(challenge?12:0):n.kind==='fight'?2:5;
      const dest=[...choices].sort((a,b)=>scoreRoute(b)-scoreRoute(a))[0];
      if(!dest)throw Error('No linked route at '+s.stage);
      const next=core.advanceSpire(s,dest.id,{...options,bookmark:s.player.hp<20?'spring':'edge'});
      if(next===s || next.stage!==s.stage+1)throw Error('Advance failed at '+s.stage);
      s=JSON.parse(JSON.stringify(next));
      continue;
    }
    if(s.ultimateReady){
      const opts={entries:s.entries,correctKeys:s.correctKeys};
      const ex=sentence.bank(opts).examples.filter(Boolean).sort((a,b)=>b.damage-a.damage)[0];
      if(ex){
        const next=core.castUltimate(s,sentence.evaluate(ex.tokens,opts));
        if(next!==s){s=next;continue;}
      }
    }
    if(s.hand.length&&s.player.energy){
      const f=core.forecast(s);
      const score=c=>{
        const r=s.previous&&core.reactionFor(s.previous,c);
        const incoming=Math.max(0,f.incoming-s.player.block);
        return c.damage+(r?.damage||0)+Math.min(c.block+(r?.block||0),incoming)*.75+
          (!s.hasteUsed?c.refund*5:0)+c.boost+(s.player.hp<s.player.maxHp?c.heal*1.5:0);
      };
      const key=[...s.hand].sort((a,b)=>score(b)-score(a))[0].key;
      const q=core.play(s,key),ok=chance()<accuracy;
      s=core.answer(q,q.question.options.findIndex(o=>(o===q._cards[key].meaning)===ok),{id:seed%3,power:1});
    } else {s=core.endTurn(s);turns++;}
  }
  throw Error('expedition never resolved');
}
if(require.main===module&&!process.env.NODE_TEST_CONTEXT){
  const count=Number(process.argv[2]||48);
  for(const [accuracy,collection,rank,challenge] of [[.64,'starter',0,false],[.80,'starter',0,false],[.82,'small',0,false],[.90,'growing',0,false],[1,'growing',0,false],[.86,'growing',2,true],[1,'growing',5,true]]){
    const sessions=Array.from({length:count},(_,i)=>run((i+1)*137,accuracy,collection,rank,challenge));
    const mean=k=>(sessions.reduce((sum,x)=>sum+x[k],0)/count).toFixed(1);
    console.log(JSON.stringify({accuracy,collection,rank,challenge,sessions:count,winRate:(sessions.filter(s=>s.win).length/count).toFixed(2),stage:mean('stage'),kills:mean('kills'),turns:mean('turns')}));
  }
}
module.exports={run};
