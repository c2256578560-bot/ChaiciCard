/* A single source of truth: career progress comes from the spelling log;
   the bag edits the same two slots and inventory the battle uses. */
(() => {
  'use strict';
  const root=$('personal'), market=window.ChaiciTowerMarket;
  const valid=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const stock=(p,id)=>valid(p.towerItems?.[id]);
  const own=(p,k)=>Object.prototype.hasOwnProperty.call(p,k);
  const done=r=>!r||['complete','defeat'].includes(r.phase);
  const belt=p=>{
    const ids=p.towerRun?.belt||p.towerBelt;
    return [0,1].map(i=>own(market.items,ids?.[i])?ids[i]:null);
  };
  const canEdit=r=>done(r)||r.phase==='turn'||(r.spire&&['victory','stop'].includes(r.phase));
  const spent=r=>r?.phase==='turn'?r.spentSlots||[]:[];
  let saving=false, duringStudy=null;
  function openShop(){
    $('marketNav').click();
    document.querySelector('#towerMarket [data-shelf="#tmSupply"]')?.click();
  }

  async function change(slot,id,revision) {
    if(saving)return;
    saving=true;
    let notice='道具栏有变化，请再试一次。',focus;
    try {
      await transactPack(()=>{
        const old=profile.towerRun;
        if((profile.towerRevision||0)!==revision||!canEdit(old))return;
        // Reserve a loadout even before the first pack; never consume stock here.
        const run=done(old)?{tower:true,phase:'turn',belt:belt(profile)}:old;
        const next=ChaiciBattleCore.equip(run,slot,id,stock(profile,id));
        if(next===run)return;
        const update={...profile,towerHeroId:Heroes.stats().id,towerBelt:next.belt,towerRevision:revision+1};
        if(old)update.towerRun={...old,belt:next.belt,heroId:update.towerHeroId};
        localStorage.setItem(clubKey,JSON.stringify(update));
        profile=update;
        focus=id?'[data-ph-slot="'+slot+'"]':'[data-ph-equip="'+run.belt[slot]+'"]';
        notice=id?'已装备「'+market.items[id].name+'」':'已卸下，道具库存不变。';
      });
    }catch{notice='保存失败，请检查浏览器可用空间。'}
    finally{saving=false;}
    Heroes.load();
    if(!root.hidden){
      render();
      const target=focus&&root.querySelector(focus);
      if(target&&!target.disabled)target.focus({preventScroll:true});
      toast(notice);
    }
  }

  function gear(){
    const r=profile.towerRun,rev=profile.towerRevision||0,ids=belt(profile);
    const locked=spent(r),editable=canEdit(r);
    const free=ids.findIndex((id,i)=>!id&&!locked.includes(i));
    const note=r?.phase==='question'?'回到单词塔，答完当前题再更换装备。':
      !editable?'这次远征使用旧存档，进入下一层后再调整。':
      locked.length?'本层已经使用的槽位，下一层重新开放。':
      free<0?'道具栏已满，点上方的道具即可卸下。':'每格每层限用一次，战斗中使用才扣库存。';
    const slots=ids.map((id,i)=>{
      const text=id?market.items[id].name:'空位 '+(i+1);
      const label=locked.includes(i)?'本层已用':!id?'从下方装备':!editable?'已装备':stock(profile,id)?'点击卸下':'缺货 · 可卸下';
      return `<button type="button" data-ph-slot="${i}" ${!editable||!id||locked.includes(i)?'disabled':''}>
        <span class="ph-icon" aria-hidden="true">${id?market.itemIcon(id):'＋'}</span>
        <span><b>${text}</b><small>${label}</small></span></button>`;
    }).join('');
    const items=Object.entries(market.items).map(([id,item])=>{
      const n=stock(profile,id),label=ids.includes(id)?'已装备':!n?'暂无':!editable?'锁定':free<0?'已满':'装备';
      return `<div class="ph-item"><span class="ph-icon">${market.itemIcon(id)}</span>
        <div><b>${item.name} <em>× ${n}</em></b><small>${item.effect}</small></div>
        <button type="button" data-ph-equip="${id}" aria-label="${label} · ${item.name}" ${label!=='装备'?'disabled':''}>${label}</button></div>`;
    }).join('');
    $('phGear').innerHTML=`<div class="ph-row"><h2>随身道具</h2><button type="button" id="phShop">去补给 ↗</button></div>
      <div class="ph-slots">${slots}</div><p class="ph-note">${note}</p>
      <div class="ph-items">${items}</div>`;
    $('phShop').onclick=openShop;
    for(const b of root.querySelectorAll('[data-ph-slot]'))b.onclick=()=>change(+b.dataset.phSlot,null,rev);
    for(const b of root.querySelectorAll('[data-ph-equip]'))b.onclick=()=>change(free,b.dataset.phEquip,rev);
  }

  function render(){
    const st=Heroes.stats(),j=Heroes.jobs[st.id],r=profile.towerRun;
    const signature=window.TowerSignatures?.skills.find(skill=>skill.id===st.id);
    const max=st.level>=10,next=st.level+1;
    const list=[...collection].filter(k=>!learned.has(k)).map(k=>byKey.get(k)).filter(Boolean);
    const shortDays=st.id===1&&st.tasks[0][0]<st.level*2;
    const daily=!!profile.days?.[dayKey()]?.correct?.length;
    const wordsNeeded=st.id===1?st.level*8-learned.size:st.level*10-learned.size;
    const justDays=st.id===1&&wordsNeeded<=0&&shortDays&&!max;
    const pack=st.id===2||!collection.size||(!list.length&&!justDays&&!max);
    const nextPower=st.power<3?'Lv.'+(st.power*3+1)+' 技能增强至 +'+(st.power+1):'技能已满级';
    const steps=st.tasks.map(([n,step,unit])=>{
      const label=unit==='天'?'累计学习日':unit==='词'?'不同拼对词':'收藏值';
      const goal=step*(max?9:st.level);
      return `<div class="ph-step"><div class="ph-row"><b>${label}</b><span>${n} / ${goal} ${unit}</span></div>
        <progress value="${Math.min(n,goal)}" max="${goal}" aria-label="${label}"></progress></div>`;
    }).join('');
    const label=max?'回单词塔':pack?'去抽新词':justDays&&daily?'去复习':'练拼写';
    const tip=max?'职业等级已满，可以继续练习新词。':
      st.id===2?'不同词卡计分：N 1 点、R 2 点、SR 4 点、SSR 8 点。':
      justDays&&daily?'今天已计入学习日。明天再拼对一个词，即可继续累计。':
      st.id===1?'每天拼对一个词就算学习日，同一词只计入已学一次。':
      '每拼对 10 个不同的词，自动升一级。';
    const location=!r?'准备出发':r.phase==='complete'?'已登顶':r.phase==='defeat'?'远征结束':'第 '+valid(r.stage)+' 层';
    root.style.setProperty('--ph-gem',j[5]);
    root.innerHTML=`<div class="ph-banner">
      <img src="art/job${st.id}.webp" alt="">
      <div class="ph-splash"><div id="phLock"><svg width="12" height="13" viewBox="0 0 14 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7V5a4 4 0 1 1 8 0v2M7 10v2"/><rect x="1" y="7" width="12" height="8" rx="2"/></svg> 本局职业固定</div>
      <h1 id="phHero">${st.name} <span>Lv.${st.level}</span></h1>
      <b>${j[1]}</b><p>${j[3]} +${st.power}</p>
      ${signature?`<p>主动 · ${signature.title}</p>`:''}
      <button type="button" id="phTry">技能试演　›</button></div>
    </div>
    <div class="ph-split"><div class="ph-progress ph-panel">
      <div class="ph-row"><h2>职业成长</h2><span>${max?'已满级':'升至 Lv.'+next}</span></div>
      ${steps}<p class="ph-note">${tip}</p>
      <div class="ph-row ph-gain"><small>✦ ${nextPower}</small><button type="button" id="phTrain">${label}</button></div>
    </div>
    <div class="ph-panel" id="phGear"></div>
    <div class="ph-panel ph-record"><div class="ph-row"><h2>远征记录</h2><button id="phReturn" type="button">${location}　›</button></div>
      <div class="ph-tally">${[['收藏',collection.size],['已学',learned.size],['击败',valid(profile.towerCareer?.kills)],['登顶',valid(profile.towerCareer?.wins)]].map(([name,count])=>`<div><strong>${count}</strong><small>${name}</small></div>`).join('')}</div>
      <div class="ph-links"><button type="button" id="phForge">强化元素</button><button type="button" id="phAwards">我的成就</button><button type="button" id="phLore">记忆手札</button></div>
    </div></div>`;
    $('phTry').onclick=()=>$('heroNav').click();
    $('phAwards').onclick=()=>$('awardsNav').click();
    const notes=$('phLore');
    notes.disabled=!window.TowerLoreJournal;
    if(!notes.disabled)notes.textContent='记忆手札 · '+getTowerLore().unlocked.length+' / 5';
    notes.onclick=()=>window.TowerLoreJournal?.open({unlocks:getTowerLore(),opener:notes});
    $('phReturn').onclick=()=>$('battleNav').click();
    $('phForge').onclick=()=>{$('marketNav').click();market.focusForge()};
    $('phTrain').onclick=()=>{
      if(max){$('battleNav').click();return}
      if(pack){draw=[];show('home');$('pack').focus({preventScroll:true});return}
      const targets=justDays?[byKey.get(collection.values().next().value)]:list.slice(0,Math.min(5,Math.max(1,wordsNeeded)));
      duringStudy=st;
      startReview(targets,$('phTrain'));
    };
    gear();
  }
  $('personalNav').onclick=()=>{
    if(opening||document.body.classList.contains('dealing'))return;
    profile=readProfile();Heroes.load();render();show('personal');
  };
  $('quiz').addEventListener('close',()=>{
    if(!duringStudy)return;
    const was=duringStudy;duringStudy=null;
    if(root.hidden)return;
    const now=Heroes.stats();
    render();$('phTrain').focus({preventScroll:true});
    if(now.id===was.id&&now.level>was.level)toast(now.name+' 升至 Lv.'+now.level+'！');
  });
  window.addEventListener('storage',e=>{
    if(!root.hidden&&[storageKey,learnedKey,clubKey].includes(e.key))render();
  });
})();
