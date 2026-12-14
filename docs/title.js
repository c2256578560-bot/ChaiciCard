(()=>{
 const title=document.createElement('div');
 title.id='titleScreen';
 title.innerHTML=`<div class="painting">${Heroes.jobs.map(([name],i)=>`<img src="art/job${i}.webp" alt="${name}" fetchpriority="low">`).join('')}</div><div id="titleBody"></div>`;
 document.body.append(title);
 const panel=$('titleBody'),arts=title.querySelectorAll('img');
 // The key art and its light sources share an aspect ratio, so the glow
 // stays on the book and the rift even when the viewport crops the edges.
 const vista=document.createElement('div');
 vista.className='echo-scene';
 vista.setAttribute('aria-hidden','true');
 vista.innerHTML='<div class="echo-world"><img src="title-echo.webp" alt="" fetchpriority="high"><i class="rift"></i><i class="folio"></i></div><div class="embers"></div>';
 title.prepend(vista);
 const motes=vista.querySelector('.embers');
 for(let i=0;i<48;i++){
   const mote=document.createElement('i');
   mote.style.cssText=`left:${Math.random()*100}%;top:${15+Math.random()*100}%;--drift:${Math.floor(Math.random()*60)-30}px;--size:${i%7?1+Math.random()*2:5}px;animation-duration:${6+Math.random()*9}s;animation-delay:-${Math.random()*15}s`;
   motes.append(mote);
 }
 const symbols={
   load:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
   prefs:'M12 1l3 4 5-.2-.2 5 3.2 2.2-3.2 2.2.2 5-5-.2-3 4-3-4-5 .2.2-5L1 12l3.2-2.2-.2-5 5 .2Z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
   trophies:'M6 3h12v6c0 9-12 9-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 4v5m-5 0h10',
   guide:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.5 7.5l-3 6-6 3 3-6Z'
 };
 const symbol=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.4"><path d="${symbols[id]}"/></svg>`;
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
  page(`<div class="sigil">单词塔</div>
   <h1>词界回响</h1><div class="roman">ECHOES OF WORDS</div>
   <button id="newGame"><span>开始游戏</span></button>
   <nav aria-label="主菜单" class="echo-links">
    <button id="loadGame">${symbol('load')}读取存档</button>
    <button id="prefs">${symbol('prefs')}设置</button>
    <button id="titleCodex" type="button" data-lore-codex="poem" aria-haspopup="dialog">${symbol('load')}塔中典籍</button>
    <button id="trophies">${symbol('trophies')}成就</button>
    <a class="title-guide" href="./guide/">${symbol('guide')}官网与攻略</a>
   </nav>`,'front');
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
    <button id="replayIntro">重播序章 PV　·　15 秒</button>
    <div class="twins"><button id="replayPrologue">图文序章</button><button id="titleLoreJournal">记忆手札</button></div>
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
  $('replayIntro').onclick=()=>openIntro(true);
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
  if(fresh){
   const next=readProfile();
   if((next.towerRevision||0)!==revision){menu();alert('存档已在其他页面更新，请重新读取。');return}
   try{
    // One authoritative write: a tab opened before this point cannot
    // replace this career or restore the previous expedition by accident.
    if(next.towerRun?.belt)next.towerBelt=next.towerRun.belt.slice(0,2);
    const lore=getTowerLore(next);
    if(lore.unlocked.length)next.towerLore=lore;
    next.towerRun=null;next.towerHeroId=selected;next.towerRevision=revision+1;
    localStorage.setItem(clubKey,JSON.stringify(next));
    profile=next;Heroes.load();
   }catch{alert('无法保存，请检查浏览器存储权限和可用空间。');return}
  }
  profile=readProfile();Heroes.load();
  document.body.classList.remove('atTitle','titleTrophies');
  const view=collection.size<5&&!profile.towerRun?'home':'battle';
  show(view);
  if(fresh&&view==='home')$('pack')?.focus({preventScroll:true});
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
 // The destination is ready beneath the film. Media never gates game startup.
 openIntro(false);

 function openIntro(replay){
  const key='chaici-intro-pv-v1';
  const motionLimited=()=>typeof reducedMotion==='undefined'||reducedMotion.matches;
  if($('introPV'))return;
  if(!replay){
   try{if(localStorage.getItem(key)==='1')return}catch{}
   try{if(sessionStorage.getItem(key)==='1')return}catch{}
   if(motionLimited()||navigator.connection?.saveData)return;
  }
  // Never read, migrate or write a game save here. Explicit replay is read-only.
  function remember(reason){
   if(replay)return;
   // A network failure should not delay every reload, or permanently mark
   // an unseen film as watched. Permit another attempt in a new session.
   if(reason!=='failed'){
    try{localStorage.setItem(key,'1');return}catch{}
   }
   try{sessionStorage.setItem(key,'1')}catch{}
  }
  $('introNotice')?.remove();
  const previous=document.activeElement;
  const box=document.createElement('dialog');
  box.id='introPV';
  box.setAttribute('aria-label','词界回响 · 序章，15 秒');
  box.innerHTML=`
   <div class="ip-frame">
    <div class="ip-label" aria-hidden="true">LEXORIA　/　PROLOGUE</div>
    <video muted playsinline webkit-playsinline preload="auto" disablepictureinpicture aria-label="序章动画"></video>
    <div class="ip-time" aria-hidden="true"><i></i></div>
    <div class="ip-sub" aria-live="off"></div>
   </div>
   <div class="ip-controls">
    <button type="button" data-pv-sound aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4 6 9H3v6h3l6 5z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path d="m16 9 6 6m0-6-6 6"/></svg><span>开启声音</span></button>
    <button type="button" data-pv-sub>字幕 · 中</button>
    <button type="button" autofocus data-pv-skip>跳过 <span aria-hidden="true">››</span></button>
   </div>
   <div class="ip-state" role="status" hidden>正在载入序章…</div>
   <button type="button" data-pv-play hidden>▶　点击播放</button>`;
  const find=selector=>box.querySelector(selector);
  const video=find('video'),sound=find('[data-pv-sound]'),play=find('[data-pv-play]');
  const sub=find('.ip-sub'),toggle=find('[data-pv-sub]'),line=find('.ip-time i'),status=find('.ip-state');
  let ended=false,deadline,loading,request=0,lastTime=0;
  function close(reason){
   if(ended)return;
   ended=true;
   clearTimeout(deadline);clearTimeout(loading);
   window.removeEventListener('pagehide',leave);
   remember(reason);
   if(box.open)box.close();
   box.remove();
   previous?.focus?.({preventScroll:true});
   try{video.pause();video.removeAttribute('src');video.load()}catch{}
   if(reason==='failed'&&replay){
    const note=document.createElement('p');
    note.setAttribute('role','status');
    note.textContent='序章暂时无法播放，请稍后重试。';
    note.id='introNotice';
    $('replayIntro')?.after(note);
   }
  }
  function leave(){close('skip')}
  function timeout(ms){
   clearTimeout(deadline);
   deadline=setTimeout(()=>close('failed'),ms);
  }
  function blocked(){
   clearTimeout(loading);
   status.hidden=true;
   play.hidden=false;
   timeout(8000);
  }
  function start(){
   const attempt=++request;
   play.hidden=true;
   timeout(4500);
   try{
    video.play()?.catch(error=>{
     if(ended||attempt!==request)return;
     if(error.name==='NotSupportedError')close('failed');else blocked();
    });
   }catch{close('failed')}
  }
  play.onclick=start;
  find('[data-pv-skip]').onclick=leave;
  box.oncancel=e=>{e.preventDefault();leave()};
  box.onclose=leave;
  sound.onclick=()=>{
   video.muted=!video.muted;
   sound.setAttribute('aria-pressed',String(!video.muted));
   find('[data-pv-sound] span').textContent=video.muted?'开启声音':'静音';
   if(video.paused)start();
  };
  video.onerror=()=>close('failed');
  video.onpause=()=>{if(!ended&&!video.ended&&video.paused)blocked()};
  video.onended=()=>{
   if(ended)return;
   clearTimeout(deadline);
   if(motionLimited()){close('ended');return}
   box.classList.add('ip-end');
   setTimeout(()=>close('ended'),260);
  };
  video.onplaying=()=>{
   if(ended)return;
   clearTimeout(loading);status.hidden=true;play.hidden=true;
   timeout(4500);
  };
  // A tiny local transcript keeps a muted, first-visit film intelligible even
  // when a subtitle file is slow or blocked. Use the final VTT timing if ready.
  const lines=[
   [.18,2.80,'文字赋予世界意义，','Words gave the world meaning.'],
   [3,5.95,'遗忘却让万物归于虚无。','Oblivion took it all away.'],
   [6.05,8.65,'当文明即将熄灭，','As civilization flickered out,'],
   [8.88,11.56,'回响者应运而生。','the Echo-bearers arose.'],
   [11.88,14.62,'以词为刃，重写命运。','Wield words as blades. Rewrite fate.']
  ];
  let lang=0;
  const tracks=[];
  function caption(){
   if(ended)return;
   const t=video.currentTime,track=tracks[lang];
   const text=lang===2?'':track?.readyState===2&&track.track?.activeCues
    ?track.track.activeCues?.[0]?.text:lines.find(([a,b])=>a<=t&&t<b)?.[lang+2];
   sub.textContent=text||'';
  }
  function setSubtitles(){
   toggle.textContent=['字幕 · 中','CC · EN','字幕 · 关'][lang];
   sub.lang=['zh-CN','en',''][lang];
   if(lang!==2&&!tracks[lang]){
    const track=document.createElement('track');
    const code=['zh','en'][lang];
    track.kind='subtitles';track.srclang=code;
    track.src='./pv/media/intro.'+code+'.vtt';
    tracks[lang]=track;
    video.append(track);
    if(track.track){
     track.track.mode='hidden';
     track.track.oncuechange=caption;
    }
   }
   caption();
  }
  toggle.onclick=()=>{lang=(lang+1)%3;setSubtitles()};
  video.ontimeupdate=()=>{
   if(ended)return;
   const t=video.currentTime;
   if(t>lastTime){lastTime=t;timeout(4500)}
   line.style.transform='scaleX('+Math.min(1,t/(video.duration||15))+')';
   caption();
  };
  try{
   document.body.append(box);
   box.showModal();
   window.addEventListener('pagehide',leave,{once:true});
   loading=setTimeout(()=>{status.hidden=false},500);
   video.muted=true;
   video.playsInline=true;
   video.poster='./pv/media/intro.jpg';
   video.src='./pv/media/intro.mp4';
   setSubtitles();
   start();
  }catch{close('failed')}
 }
})();
