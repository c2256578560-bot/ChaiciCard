// node tests/group-summary.cjs solo.jsonl groups.jsonl
// Compare the same ordered seed/career cohorts, not independent human trials.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const files=process.argv.slice(2);if(!files.length)throw Error('Pass one or more JSONL reports.');
const rows=files.flatMap(f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s)));
const sum=(rs,k)=>rs.reduce((n,r)=>n+r[k],0);
const ratio=(a,b)=>b?(a/b).toFixed(2):'—';
console.log('profile,mode,wins,rate%,hp/battle,hp/group,zoneHp/battle[1:5],zoneDeaths[1:5],duos,trios,turns,pairedGains:Losses_vsSolo');
for(const p of new Set(rows.map(r=>r.profile))){
  const sample=rows.filter(r=>r.profile===p);
  for(const mode of new Set(sample.map(r=>r.mode))){
    const rs=sample.filter(r=>r.mode===mode);
    assert.equal(rs.length,new Set(rs.map(r=>r.id)).size);
    const bands=rs.flatMap(r=>r.bands);
    const byZone=Array.from({length:5},(_,i)=>bands.filter(b=>b.zone===i+1));
    let gains=0,losses=0,paired=false;
    for(const r of rs){
      const base=sample.find(b=>b.id===r.id&&b.mode==='solo');
      if(!base||mode==='solo')continue;
      paired=true;
      assert.equal(r.n,base.n);assert.equal(r.interrupt,base.interrupt);assert.equal(r.spell,base.spell);
      for(let i=0;i<r.n;i++){
        gains+=r.clears[i]>base.clears[i];losses+=r.clears[i]<base.clears[i];
      }
    }
    console.log([p,mode,sum(rs,'wins')+'/'+sum(rs,'n'),ratio(100*sum(rs,'wins'),sum(rs,'n')),
      ratio(sum(rs,'totalDamage'),sum(rs,'battles')),ratio(sum(rs,'groupLost'),sum(rs,'groups')),
      byZone.map(bs=>ratio(sum(bs,'damage'),sum(bs,'battles'))).join('/'),
      byZone.map(bs=>sum(bs,'deaths')).join('/'),sum(bands,'duos'),sum(bands,'trios'),sum(rs,'turns'),
      paired?gains+':'+losses:'—'].join(','));
  }
}
