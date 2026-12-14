(()=>{
 const title=document.createElement('div');
 title.id='titleScreen';
 title.innerHTML=`<div class="painting">${Heroes.jobs.map(([name],i)=>`<img src="art/job${i}.webp" alt="${name}" fetchpriority="${i?'low':'high'}">`).join('')}</div><div id="titleBody"></div>`;
 document.body.append(title);
 const panel=$('titleBody'),arts=title.querySelectorAll('img');
 let selected,revision;
 const key='chaici-quiet',started='chaici-adventure';
 try{document.body.classList.toggle('quiet',localStorage.getItem(key)==='1')}catch{}
 function paint(id){
  arts.forEach((a,i)=>a.classList.toggle('lit',id===i));
  title.style.setProperty('--accent',Heroes.jobs[id][5]);
 }
 function page(html,mode='sheet'){
  title.className=mode;panel.innerHTML=html;title.scrollTop=0;
  panel.querySelectorAll('[data-back]').forEach(b=>b.onclick=menu);
  panel.querySelector('button')?.focus({preventScroll:true});
 }
 const back='<button data-back>‹　返回</button>';
 function menu(){
  if(opening||document.body.classList.contains('dealing'))return;
  document.body.classList.remove('titleTrophies');
  document.body.classList.add('atTitle');
  show('title');
  profile=readProfile();Heroes.load();selected=Heroes.stats().id;
  revision=profile.towerRevision||0;
  paint(selected);
  page(`<div class="sigil">✦　单 词 塔　✦</div><h1>词界回响</h1>
   <div class="roman">ECHOES OF WORDS</div>
   <button id="newGame" class="gold">开始游戏</button><button id="loadGame">读取存档</button>
   <div class="twins"><button id="prefs">设置</button><button id="trophies">成就</button></div>
   <a class="title-guide" href="./guide/">官网与攻略 ↗</a>`,'front');
  $('newGame').onclick=()=>choose();
  $('loadGame').onclick=load;
  $('prefs').onclick=settings;
  $('trophies').onclick=()=>{
   document.body.classList.add('titleTrophies');
   document.body.classList.remove('atTitle');$('awardsNav').click();
  };
 }
 function settings(){
  page(back+`<h2>设置</h2><button id="audioPref"></button><button id="motionPref"></button>
    <div class="twins"><button id="replayPrologue">重看序章</button><button id="titleLoreJournal">记忆手札</button></div>
    <button id="restart">重新开始游戏</button><p>重开仅重置本次爬塔。词卡、学习记录、金币、道具、成就和手札都会保留。</p>`);
  function sync(){
   $('audioPref').textContent='游戏音效　'+($('mute').hidden?'设备不支持':$('mute').getAttribute('aria-pressed')==='true'?'关':'开');
   $('audioPref').disabled=$('mute').hidden;
   $('motionPref').textContent='减少动态效果　'+(systemMotion.matches?'跟随系统开启':reducedMotion.matches?'开':'关');
   $('motionPref').disabled=systemMotion.matches;
  }
  $('audioPref').onclick=()=>{$('mute').click();sync()};
  $('motionPref').onclick=()=>{
   const quiet=document.body.classList.toggle('quiet');
   try{localStorage.setItem(key,quiet?'1':'0')}catch{}
   sync();
  };
  const replay=$('replayPrologue'),journal=$('titleLoreJournal');
  replay.disabled=!window.TowerLorePrologue;
  journal.disabled=!window.TowerLoreJournal;
  replay.onclick=()=>{window.TowerLorePrologue?.open({replay:true,onDone:()=>replay.focus(),onSkip:()=>replay.focus()});};
  journal.onclick=()=>window.TowerLoreJournal?.open({unlocks:getTowerLore(),opener:journal});
  $('restart').onclick=()=>choose(true);sync();
 }
 function load(){
  const run=profile.towerRun,st=Heroes.stats();
  let exists=run||Number.isInteger(profile.towerHeroId)||collection.size||learned.size;
  try{exists ||= localStorage.getItem(started)}catch{}
  page(back+`<div class="sigil">本机自动存档</div><h2>${exists?st.name+' · Lv.'+st.level:'暂无存档'}</h2>
  <p>${exists?('收藏 '+collection.size+' 词　·　已学 '+learned.size+' 词<br>'+(run?(run.spire?'单词塔 · 第 '+Number(run.stage)+' 层':'旧三场玩法已下线；从新塔第一层开始，保留收藏与金币。'):'尚未进入单词塔')):'选择职业，开启你的第一次冒险。'}</p>
  <button id="resume" class="gold">${exists?'继续游戏':'开始游戏'}</button>`);
  $('resume').onclick=exists?()=>enter(false):()=>choose();
 }
 function choose(restart=false){
  paint(selected);
  const [name,skill,rule,bonus]=Heroes.jobs[selected],st=Heroes.stats(selected);
  const signature=window.TowerSignatures?.skills.find(x=>x.id===selected);
  page(back+`<div class="sigil">选择职业　/　0${selected+1}</div><h2>${name} <small>Lv.${st.level}</small></h2>
   <strong>${skill}　·　${bonus} +${st.power}</strong>
   ${signature?`<div class="title-signature"><b>Lv.1 主动技 · ${signature.title}</b><span>${signature.description.replace(/[。！？]$/,'')}。每场一次，不耗能量。</span></div>`:''}
   <p>${rule}<br>确认后本局锁定职业，重开可重新选择。</p><div class="roster">${Heroes.jobs.map(([n],i)=>`<button data-job="${i}" aria-pressed="${i===selected}"><img src="art/job${i}.webp" alt="">${n}</button>`).join('')}</div>
   <button id="deploy" class="gold">确认出战　→</button>`,'selection');
  panel.querySelectorAll('[data-job]').forEach(b=>b.onclick=()=>{
   selected=+b.dataset.job;choose(restart);panel.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  });
  $('deploy').onclick=()=>{
   const previous=readProfile();
   if(!previous.towerRun&&!Number.isInteger(previous.towerHeroId)&&!restart)return enter(true);
   page(`<h2>重新开始游戏？</h2><p>将以${name}重新出发。${previous.towerRun?'当前爬塔进度无法恢复。':''}保留收藏、学习记录、金币、道具、成就和手札。每日卡包次数不重置。</p>
    <button id="cancelNew">取消</button><button class="gold" id="confirmNew">确认重新开始</button>`);
   $('cancelNew').onclick=()=>choose(restart);
   $('confirmNew').onclick=()=>enter(true);
  };
 }
 function enter(fresh){
  let prologue=false;
  if(fresh){
   const next=readProfile();
   if((next.towerRevision||0)!==revision){menu();alert('存档已在其他页面更新，请重新读取。');return}
   try{
    // One authoritative write: a tab opened before this point cannot
    // replace this career or restore the previous expedition by accident.
    prologue=!next.towerRun&&!Number.isInteger(next.towerHeroId)&&!next.towerLorePrologue&&
      !collection.size&&!learned.size&&!localStorage.getItem(started)&&!localStorage.getItem('chaici-active-hero-v1');
    if(prologue)next.towerLorePrologue=1;
    if(next.towerRun?.belt)next.towerBelt=next.towerRun.belt.slice(0,2);
    const lore=getTowerLore(next);
    if(lore.unlocked.length)next.towerLore=lore;
    next.towerRun=null;next.towerHeroId=selected;next.towerRevision=revision+1;
    localStorage.setItem(clubKey,JSON.stringify(next));
    profile=next;Heroes.load();
   }catch{alert('无法保存，请检查浏览器存储权限和可用空间。');return}
  }
  function continuePlay(){
   profile=readProfile();Heroes.load();
   document.body.classList.remove('atTitle','titleTrophies');
   const view=collection.size<5&&!profile.towerRun?'home':'battle';
   show(view);
   if(prologue&&view==='home')$('pack')?.focus({preventScroll:true});
  }
  if(prologue&&window.TowerLorePrologue?.open({onDone:continuePlay,onSkip:continuePlay}))return;
  continuePlay();
 }
 document.querySelector('.brand').onclick=e=>{e.preventDefault();menu()};
 menu();
 const entry=new URLSearchParams(location.search).get('open');
 if(entry==='new'||entry==='load'){
  const next=new URL(location.href);
  next.searchParams.delete('open');
  history.replaceState(null,'',next.href);
  if(entry==='new')choose();else load();
 }
})();
