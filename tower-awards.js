/* 拆词 · 成就星图.  Read-only view of the original badges and tower career.
   No duplicate rewards or counters on reload. All insignia drawn in this file. */
(function(global) {
  'use strict';
  let category = 'all';
  const groups = {all:'全部',tower:'远征',study:'学习',album:'收藏'};
  const inventory = {
    first:    ['album','收集词卡','homeNav'],
    collector:['album','收集不同词卡','homeNav'],
    scholar:  ['study','独立拼对单词','studyNav'],
    polyglot: ['album','旧版已获得的跨语种收藏成就','homeNav'],
    steady:   ['study','累计学习天数','studyNav'],
    style:    ['album','解锁新皮肤','marketNav']
  };
  const artwork = {
    kills:'M27 24v11q0 12 13 12t13-12V24ZM27 28H20q0 14 10 12m23-12h7q0 14-10 12M40 47v9m-8 0h16M36 32l4 4 4-4',
    wins:'M23 53h34M29 53l3-23h16l3 23M27 30h26L40 18ZM37 53v-8a3 3 0 0 1 6 0v8M40 34v4M26 22l-2-3m30 3 2-3',
    combos:'M37 35l6-6a8 8 0 0 1 11 11l-6 6a8 8 0 0 1-11 0m6-1-6 6a8 8 0 0 1-11-11l6-6a8 8 0 0 1 11 0M35 45l10-10M31 25l-3-4m21 34 3 4',
    ultimates:'M21 29q8-3 19 3 11-6 19-3v23q-10-3-19 2-9-5-19-2ZM40 32v22M26 35l8 2m-8 4 8 2m12-6 8-2m-8 8 8-2M40 20v5m-8-3 2 3m12 0 2-3',
    elite:'M22 24l13 5q5-2 10 0l13-5-3 11q5 16-15 20-20-4-15-20ZM29 39a5 5 0 1 0 10 0 5 5 0 1 0-10 0m12 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M38 46l2 3 2-3M37 20l3 4 3-4',
    coins:'M53 32c0-6-28-6-28 0s28 6 28 0v16c0 7-28 7-28 0V32m0 8c0 7 28 7 28 0M38 20v5m-8-3 2 3m13 0 2-3',
    correct:'M23 38a17 17 0 1 0 33-3M23 38q2-18 22-15M31 38l8 9 18-22',
    upgrades:'M32 23h16l11 12-19 20-19-20ZM21 35h38M40 55l-8-20 8-12 8 12-8 20M24 23v5m-3-2h6m28 21v7m-3-3h6',
    first:'M26 22h28v35H26ZM40 29l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
    collector:'M32 26h22v29H32ZM27 50l-5-26 23-5m-7 16h10m-10 6h10m-10 6h6',
    scholar:'M22 53h33M26 46l3-10 17-16 9 9-17 16-12 1Zm4-10 8 9m3-20 9 9',
    polyglot:'M23 39a17 17 0 1 0 34 0 17 17 0 1 0-34 0M23 39h34M40 22c-10 8-10 26 0 34 10-8 10-26 0-34M27 29q13 7 26 0m-26 20q13-7 26 0',
    steady:'M23 27h34v28H23ZM32 21v10m16-10v10M23 35h34M32 44l6 6 11-10',
    style:'M24 26l10 3 6-9 6 9 10-3-4 21H28ZM29 53h22M40 32l3 5-3 5-3-5Z'
  };
  const destinations = {battleNav:'去单词塔',marketNav:'去逛市场',studyNav:'去学习',homeNav:'去撕卡包'};
  const node = (tag,cls,text) => {
    const el=document.createElement(tag);
    if(cls) el.className='aw-'+cls;
    if(text!=null) el.textContent=text;
    return el;
  };
  const count = n => Number.isSafeInteger(n) && n>=0 ? n : 0;

  function milestones() {
    const c=profile.towerCareer||{};
    const raised=[...Object.values(profile.towerLevels||{}),...Object.values(profile.towerElementLevels||{})].reduce((sum,l)=>sum+Math.min(5,count(l)),0);
    const series=[
      ['kills','初露锋芒','击败怪物','只',[1,10,50]],
      ['combos','连锁星光','触发联招、共鸣或元素反应','次',[1,20,100]],
      ['ultimates','落笔成章','施放造句奥义','次',[1,10,50]],
      ['wins','破晓登塔','击败塔顶首领','次',[1,5,20]],
      ['elite','蚀月猎手','击败精英蚀月枭','次',[1,5,20]],
      ['coins','星币满袋','远征赚取金币','枚',[50,500,2500]],
      ['upgrades','星辉工匠','累计强化（含旧版）','次',[1,10,30]],
      ['correct','见词知意','在战斗中答对释义','次',[10,50,250]]
    ].map(([id,name,desc,unit,goals])=>({id,name,desc,unit,goals,
      group:id==='correct'?'study':'tower',nav:id==='upgrades'?'marketNav':'battleNav',
      value:id==='upgrades'?raised:id==='combos'?count(c.combos)+count(c.reactions):count(c[id])}));
    const study=badges.map(b=>{
      const [group,desc,nav]=inventory[b.id]||['study',b.name,'studyNav'];
      const earned=(profile.badges||[]).includes(b.id);
      return {id:b.id,name:b.name,desc,unit:b.unit,goals:[b.goal],group,nav,
        value:Math.max(earned?b.goal:0,count(b.value()))};
    });
    return [...series,...study].map(m=>{
      const rank=m.goals.filter(n=>m.value>=n).length;
      const next=m.goals[Math.min(rank,m.goals.length-1)];
      return {...m,rank,next,full:rank===m.goals.length};
    });
  }

  // Enamel pins: lacquer, ribbon, beveled octagon, etched laurels, rank stars.
  function seal(m) {
    const pin=node('span','seal');
    pin.setAttribute('aria-hidden','true');
    const stars=m.goals.map((_,i)=>{
      const x=40+(i-(m.goals.length-1)/2)*13;
      return '<path transform="translate('+x+' 74)" fill="'+(i<m.rank?'#ffe48b':'#818197')+'" d="M0-5 1.6-1.7 5-1.4 2.5 1 3 4.5 0 2.8-3 4.5-2.5 1-5-1.4-1.6-1.7Z"/>';
    }).join('');
    pin.innerHTML='<svg viewBox="0 0 80 86" fill="none">'+
      '<path d="M17 46 10 81 23 74 31 84 37 55M63 46 70 81 57 74 49 84 43 55" fill="var(--ribbon)" stroke="var(--edge)" stroke-width="1.5"/>'+
      '<path d="M19 59 15 76m46-17 4 17" stroke="var(--flash)" opacity=".62"/>'+
      '<path d="M40 3 63 11 76 31 72 54 54 70H26L8 54 4 31 17 11Z" fill="var(--edge)" stroke="var(--shadow)" stroke-width="2"/>'+
      '<path d="M40 7 61 14 72 32 68 52 52 66H28L12 52 8 32 19 14Z" fill="var(--flash)"/>'+
      '<circle cx="40" cy="37" r="27" fill="var(--lacquer)" stroke="var(--shadow)" stroke-width="2"/>'+
      '<path d="M15 40A25 25 0 0 1 64 30Q30 20 15 40" fill="white" opacity=".11"/>'+
      '<path d="M14 43q1 14 17 20M66 43q-1 14-17 20" stroke="var(--flash)" stroke-dasharray="1 3" stroke-width="3"/>'+
      '<path stroke="var(--flash)" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" d="'+(artwork[m.id]||artwork.first)+'"/>'+
      '<path d="M14 68Q40 60 66 68L64 81Q40 76 16 81Z" fill="var(--shadow)" stroke="var(--edge)" stroke-width="1.4"/>'+stars+'</svg>';
    return pin;
  }

  function skyline() {
    const art=node('div','sky');
    art.setAttribute('aria-hidden','true');
    const stars=Array.from({length:54},(_,i)=>
      '<circle cx="'+(8+(i*137)%448)+'" cy="'+(5+(i*47)%170)+'" r="'+(i%4===0?1.6:.82)+'" />').join('');
    art.innerHTML='<svg viewBox="0 0 460 230" preserveAspectRatio="xMaxYMid slice" fill="none">'+
      '<g fill="#fff1c5" opacity=".8">'+stars+'</g>'+
      '<path d="m76 112 43-40 59 18 37-56 50 41M354 50l33 21 37-38" stroke="#d8daff" stroke-width=".8" opacity=".5"/>'+
      '<g fill="#ffdfa0"><circle cx="119" cy="72" r="3"/><circle cx="178" cy="90" r="2.5"/><circle cx="215" cy="34" r="3.5"/><circle cx="387" cy="71" r="2.5"/><circle cx="424" cy="33" r="3.5"/></g>'+
      '<circle cx="307" cy="98" r="84" stroke="#fff5ce" opacity=".22"/><circle cx="307" cy="98" r="71" stroke="#fff5ce" stroke-dasharray="3 5" opacity=".55"/>'+
      '<circle cx="307" cy="98" r="61" fill="#ffdda0"/><path d="M252 118a59 59 0 0 1 85-72q-55-17-85 72" fill="#ffefbe"/>'+
      '<path d="M10 177 117 137 154 141 220 95 282 153 367 99 381 111 430 84 460 121V230H0Z" fill="#8881c2"/>'+
      '<path d="M0 151 114 185 200 137 265 152 328 157 432 123 460 145V230H0" fill="#4a438a"/>'+
      '<path d="M118 214 236 162 270 172 291 149 323 159 348 145 397 164 460 125V230H92" fill="#211943"/>'+
      '<path d="M284 166V92l23-49 23 49v74M256 174v-51l14-29 14 29v51m48-14v-47l13-28 12 28v46" fill="#261944"/>'+
      '<path d="M283 91h48l-24-48Zm-29 32h32l-16-29Zm77-10h28l-14-28Z" fill="#60428b"/>'+
      '<path d="M305 47V22l23 6-23 8" stroke="#ffda88" stroke-width="2" fill="#fd9277"/>'+
      '<path d="M296 96v13m11-13v13m11-13v13m-11 28v20m-37-35v10m75-19v11" stroke="#ffdc89" stroke-width="4"/>'+
      '<path d="M235 230q114-40 54-46t18-28" stroke="#e9b979" stroke-width="4"/>'+
      '<g fill="#fff3bc"><path d="m184 29 3 10 9 3-9 3-3 11-3-11-9-3 9-3Zm202 61 2 6 6 2-6 2-2 7-2-7-6-2 6-2Z"/></g></svg>';
    return art;
  }
  function ratio(value,max,label) {
    const bar=node('progress','meter');
    bar.max=max;bar.value=Math.min(value,max);
    bar.setAttribute('aria-label',label);
    return bar;
  }
  function inspect(m,root) {
    const mobile=node('dialog','detail');
    mobile.dataset.rank=m.rank;
    const title=node('h2','name',m.name);
    title.id='award-title';
    mobile.setAttribute('aria-labelledby',title.id);
    const close=node('button','close','×');
    close.type='button';close.setAttribute('aria-label','关闭成就详情');
    close.onclick=()=>mobile.close();
    const list=node('ol','tiers');
    for (const [index,goal] of m.goals.entries()) {
      const row=node('li','target');
      const complete=index<m.rank;
      row.dataset.complete=String(complete);
      row.append(node('b','grade',complete?'✓':String(index+1)),node('span','goal',m.desc+' '+goal+' '+m.unit),
        node('span','left',complete?'已点亮':'还差 '+(goal-m.value)));
      list.append(row);
    }
    const go=node('button','go',destinations[m.nav]);
    go.type='button';
    go.onclick=()=>{mobile.close();document.getElementById(m.nav)?.click();};
    mobile.append(close,seal(m),title,node('p','total','累计 '+m.value+' '+m.unit),list,go);
    mobile.addEventListener('click',e=>{if(e.target===mobile) {
      const box=mobile.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom) mobile.close();
    }});
    mobile.addEventListener('close',()=>mobile.remove(),{once:true});
    root.append(mobile);mobile.showModal();
  }
  function card(m,root) {
    const card=node('button','card');
    card.type='button';
    card.dataset.rank=m.rank;card.dataset.award=m.id;
    if(m.rank) card.classList.add('earned');
    card.setAttribute('aria-haspopup','dialog');
    const progress=m.full?'已达成':m.value+' / '+m.next+' '+m.unit;
    card.setAttribute('aria-label',m.name+'，'+m.desc+'，'+progress+'，点亮 '+m.rank+' 枚，查看详情');
    const text=node('span','info');
    text.append(node('strong','name',m.name),node('span','desc',m.desc));
    const line=node('span','line');
    line.append(node('b','number',progress),node('span','more','›'));
    text.append(ratio(m.value,m.next,m.name),line);
    card.append(seal(m),text);
    card.onclick=()=>inspect(m,root);
    return card;
  }
  function render() {
    const root=document.getElementById('awards');
    const head=root.querySelector('.club-head');
    const list=document.getElementById('awardList');
    const all=milestones();
    const total=all.reduce((n,m)=>n+m.goals.length,0);
    const earned=all.reduce((n,m)=>n+m.rank,0);
    root.classList.add('aw-book');
    const title=node('div','cover');
    const counter=node('p','counter');
    counter.append(node('strong','sum',String(earned)),node('span','of',' / '+total+' 枚勋章'));
    title.append(node('span','kicker','词界回响　/　远征手记'),node('h1','heading','成就星图'),counter,
      ratio(earned,total,'已获得的勋章'));
    const stats=node('div','stats');
    const c=profile.towerCareer||{};
    for(const [id,label] of [['wins','登顶'],['combos','联招'],['ultimates','奥义'],['coins','远征金币']]) {
      const cell=node('div','summary');
      cell.append(node('b','count',String(count(c[id]))),node('span','legend',label));stats.append(cell);
    }
    const stage=node('div','stage');
    stage.append(skyline(),title,stats);
    const filter=node('div','filter');
    filter.setAttribute('role','group');filter.setAttribute('aria-label','筛选成就');
    function change(id) {
      category=id;
      for(const b of filter.children) b.setAttribute('aria-pressed',String(b.dataset.filter===category));
      list.replaceChildren(...all.filter(m=>category==='all'||category===m.group).map(m=>card(m,root)));
    }
    for(const [id,label] of Object.entries(groups)) {
      const button=node('button','tab',label);
      button.dataset.filter=id;button.type='button';button.onclick=()=>change(id);
      filter.append(button);
    }
    head.replaceChildren(stage,filter);change(category);
  }
  global.ChaiciTowerAwards=Object.freeze({render});
})(window);
