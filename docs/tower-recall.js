/* Bounded, deterministic weights for interval review. The interval schedule is a
 * product choice inspired by forgetting/spacing, not a psychometric estimate. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.ChaiciRecallWeights=api;
})(globalThis,()=>{
  const minute=60000, day=1440*minute;
  const intervals=Object.freeze([20*minute,day,2*day,4*day,7*day,15*day,30*day]);
  const finite=value=>Number.isFinite(value)&&value>=0;
  const safeBox=x=>Number.isInteger(x)&&x>=0?Math.min(intervals.length-1,x):0;
  const until=(entry,now)=>{
    const raw=entry?.due;
    if(!/^\d{4}-\d\d-\d\d$/.test(raw||''))return now;
    const [y,m,d]=raw.split('-').map(Number);
    const t=new Date(y,m-1,d).getTime();
    return finite(t)?t:now;
  };
  function weight(key,{history={},now=Date.now()}={}){
    const h=history[key];
    if(!h)return 2.1;
    const r=h.recall;
    const due=finite(r?.due)?r.due:until(h,now);
    const last=finite(r?.reviewed)?r.reviewed:null;
    const dailySpan=last===null?day:Math.max(20*minute,due-last);
    const elapsed=last===null?Math.max(0,now-due):Math.max(0,now-last);
    const ratio=last===null?1+elapsed/day:elapsed/dailySpan;
    // Before due the probability is low but never zero. Beyond due, capped
    // growth avoids monopolizing the sample even in an old, large collection.
    let w=now>=due ? 2.8+2.2*(1-Math.exp(-Math.max(0,ratio-1))) :
      0.22+1.25*Math.pow(Math.min(.999,ratio),2);
    if(h.wrong)w*=now>=due?1.65:1.18;
    // Using a word very recently must not repeatedly crowd out new words.
    if(last!==null&&now-(finite(r?.lastSeen)?r.lastSeen:last)<2*minute)w*=.36;
    return Math.max(.08,Math.min(8.5,w));
  }
  // Rarity is static. A star changes only this learner's relative sampling odds.
  function priority(entry,history={},now=Date.now()){
    const h=history[entry.key];
    const english=entry.deck==='cet4'||entry.deck==='cet6';
    let w=english?({N:.045,R:1,SR:3,SSR:5}[entry.tier?.id]||1):1;
    if(h?.recall){
      w*=Math.max(.18,Math.min(1.8,weight(entry.key,{history,now})/2.1));
      if(!h.recall.failed)w/=1+.45*safeBox(h.recall.box);
    }
    if(h?.wrong || h?.recall?.failed)w*=2.4;
    if(!h?.recall && h?.due && until(h,now)<=now)w*=1.65;
    if(entry.tier?.id==='N' && h?.streak>=2)w*=.25;
    if(h?.starred)w=Math.min(24,Math.max(.32,w)*10);
    if(h?.lastDeal && now-h.lastDeal<120000)w*=h.starred ? .05 : .02;
    return w;
  }
  function record(historyEntry,correct,now=Date.now()){
    const h=historyEntry;
    const prev=h.recall;
    if(!correct){h.recall={box:0,due:now+10*minute,reviewed:now,failed:true};return h.recall;}
    if(prev&&!prev.failed&&finite(prev.due)&&now<prev.due) {
      // Repetitions before the due time must not advance the interval ladder,
      // but should still reduce the chance of an immediate repeat.
      h.recall={...prev,lastSeen:now};return h.recall;
    }
    const box=prev&&!prev.failed?Math.min(intervals.length-1,safeBox(prev.box)+1):0;
    h.recall={box,due:now+intervals[box],reviewed:now};return h.recall;
  }
  function pick(values,weightFor,random=Math.random){
    if(!values.length)return undefined;
    const weights=values.map(v=>{const w=Number(weightFor(v));return Number.isFinite(w)&&w>0?w:.08;});
    let left=Math.max(0,Math.min(1-Number.EPSILON,random()))*weights.reduce((a,b)=>a+b,0);
    for(let i=0;i<values.length;i++){left-=weights[i];if(left<0)return values[i];}
    return values[values.length-1];
  }
  function selectElement(candidates,{history={},exposures={},lastPack=[],owned=new Set(),shiny=false,now=Date.now(),random=Math.random}={}){
    if(candidates.length<5)return [];
    const high=e=>['SR','SSR'].includes(e.tier?.id);
    const left=candidates.slice(),chosen=[],recent=new Set(lastPack);
    const score=e=>priority(e,history,now)*(recent.has(e.key)?.06:1)/(1+.39*(Number(exposures[e.key])||0));
    function take(pool,scoreFn=score){
      const v=pick(pool,scoreFn,random);
      if(v){chosen.push(v);left.splice(left.indexOf(v),1);}
    }
    const wrong=v=>history[v.key]?.wrong===true && !recent.has(v.key);
    if(shiny){
      const highs=left.filter(high);
      if(!highs.length)return [];
      const highWrong=highs.filter(wrong);
      take(highWrong.length?highWrong:highs,!highWrong.length?(e=>score(e)*(owned.has(e.key)?1:1.6)):score);
    }
    while(chosen.length<5){
      const errors=left.filter(wrong);
      const review=errors.length && !chosen.some(e=>history[e.key]?.wrong);
      take(review ? errors : left, e=>score(e)*(owned.has(e.key)?1:2.5));
    }
    for(let i=chosen.length-1;i>0;i--){
      const j=Math.max(0,Math.min(i,Math.floor(random()*(i+1))));
      [chosen[i],chosen[j]]=[chosen[j],chosen[i]];
    }
    return chosen;
  }
  function migrateUpgrade(p,known){
    if(p.towerElementsMigrated===true)return p;
    const spend=Number.isSafeInteger(p.towerSpend)&&p.towerSpend>=0?p.towerSpend:0;
    let refund=0;
    for(const [key,lv] of Object.entries(p.towerLevels||{})){
      if(known.has(key)&&Number.isInteger(lv)&&lv>=1&&lv<=5)refund+=5*lv*(lv+1);
    }
    refund=Math.min(refund,spend);
    return {...p,towerSpend:spend-refund,towerElementsMigrated:true,towerWordUpgradeRefund:refund};
  }
  return Object.freeze({weight,priority,record,pick,selectElement,migrateUpgrade,intervals});
});
