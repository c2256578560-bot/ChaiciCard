const clubKey = 'chaici-study-club-v1';
const skinCatalog = [
  {id:'original',name:'钴蓝原版',price:0,desc:'钴蓝箔面，虹彩星屑。'},
  {id:'frost',name:'极光霜晶',price:20,desc:'冰青流光，开包时飘出雪晶。'},
  {id:'ember',name:'熔金余烬',price:50,desc:'暖铜闪箔，开包时迸出金色火花。'}
];
const skinColors = {frost:['#55ddd0','#fbfcff','#68baff'],ember:['#ff924c','#eab53b','#fdd7a4']};
const byKey = new Map(words.map(e=>[e.key,e]));
const defaultProfile = {deck:'cet4',skin:'original',owned:['original'],newGoal:5,reviewGoal:5,days:{},history:{},badges:[]};
function readProfile(){
  try {
    const saved={...structuredClone(defaultProfile),...JSON.parse(localStorage.getItem(clubKey))};
    if(!Object.hasOwn(decks,saved.deck))saved.deck='cet4';
    const known=new Set([...wordKeys,...Object.keys(saved.towerLevels||{}).filter(isRetiredWord)]);
    return window.ChaiciRecallWeights.migrateUpgrade(saved,known);
  }
  catch {return window.ChaiciRecallWeights.migrateUpgrade(structuredClone(defaultProfile),wordKeys);}
}
let profile=readProfile(), quizMissed=false, sessionQueue=[], toastTimer;
function dayKey(offset=0){
  const date=new Date();date.setDate(date.getDate()+offset);
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function today(){return profile.days[dayKey()] ||= {fresh:[],correct:[]};}
function balance(){
  const oldCollection=new Set([...retiredWords(storageKey),...(profile.lastReceipt||[]).filter(isRetiredWord)]);
  const earned=(collection.size+oldCollection.size)*2+Object.values(profile.days).reduce((n,d)=>n+d.correct.length*5,0);
  return earned+(profile.towerGold||0)-(profile.towerSpend||0)-(profile.packSpend||0)-skinCatalog.filter(s=>profile.owned.includes(s.id)).reduce((n,s)=>n+s.price,0);
}
const badges=[
  {id:'first',name:'第一张藏品',goal:1,unit:'张',value:()=>collection.size+retiredWords(storageKey).size},
  {id:'collector',name:'小小收藏家',goal:25,unit:'张',value:()=>collection.size+retiredWords(storageKey).size},
  {id:'scholar',name:'拼写能手',goal:10,unit:'词',value:()=>learned.size+retiredWords(learnedKey).size},
  ...(profile.badges.includes('polyglot')?[{id:'polyglot',name:'跨语种旅行 · 旧版纪念',goal:3,unit:'种语言',value:()=>3}]:[]),
  {id:'steady',name:'三日练习',goal:3,unit:'个学习日',value:()=>Object.values(profile.days).filter(d=>d.correct.length).length},
  {id:'style',name:'换装时刻',goal:1,unit:'款皮肤',value:()=>profile.owned.length-1}
];
function save(){
  for(const b of badges) if(b.value()>=b.goal && !profile.badges.includes(b.id)) profile.badges.push(b.id);
  try{localStorage.setItem(clubKey,JSON.stringify(profile));}catch{}
  $('wallet').textContent='◉ '+balance();
}
function toast(message){
  $('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2000);
}
function starButton(entry){
  const button=document.createElement('button');
  button.type='button';button.className='word-star';button.dataset.starKey=entry.key;
  function paint(b,on){
    b.textContent=on?'★ 已标星':'☆ 标星';
    b.setAttribute('aria-pressed',String(on));
    b.setAttribute('aria-label','标星 · '+entry.word);
    b.title=on?'取消标星':'标星后提高抽卡复习和战斗权重';
  }
  paint(button,!!profile.history[entry.key]?.starred);
  button.onclick=event=>{
    event.stopPropagation();
    const fresh=readProfile(), h=fresh.history[entry.key] ||= {};
    const on=!h.starred;
    if(on)h.starred=true;else delete h.starred;
    try{localStorage.setItem(clubKey,JSON.stringify(fresh));}
    catch{toast('标星未保存，请检查浏览器存储');return;}
    profile=fresh;
    for(const b of document.querySelectorAll('[data-star-key]')){
      if(b.dataset.starKey===entry.key)paint(b,on);
    }
    if(!on && $('albumSort')?.value==='stars' && !$('album').hidden)renderAlbum();
    toast(on?'已标星 · 抽卡复习和战斗权重提高':'已取消标星');
  };
  return button;
}
function recordMiss(entry){
  const h=profile.history[entry.key] ||= {};
  if(!quizMissed){h.misses=(h.misses||0)+1;window.ChaiciRecallWeights.record(h,false);}
  h.wrong=true;h.due=dayKey();h.streak=0;quizMissed=true;save();
  $('quizFeedback').textContent='已记入错词本。再试一次，或关闭后重新练习。';
}
function recordCorrect(entry){
  const h=profile.history[entry.key] ||= {};
  const d=today(), first=!d.correct.includes(entry.key);
  if(first)d.correct.push(entry.key);
  if(!quizMissed){
    window.ChaiciRecallWeights.record(h,true);
    h.wrong=false;
    if(h.last!==dayKey())h.streak=(h.streak||0)+1;
    h.due=dayKey([1,3,7,14][Math.min(3,Math.max(0,h.streak-1))]);
  }
  h.last=dayKey();save();
  $('quizFeedback').textContent='拼对了！'+(first?' +5 金币。':'')+(h.wrong?'下次独立拼对即可移出错词本。':'已收入「已学过」。');
  if(sessionQueue.length){$('quizNext').hidden=false;$('quizCheck').hidden=true;}
}
function dueWords(){
  return words.filter(e=>collection.has(e.key) && (profile.history[e.key]?.due || '')<=dayKey())
    .sort((a,b)=>Number(!!profile.history[b.key]?.wrong)-Number(!!profile.history[a.key]?.wrong));
}
function startReview(entries,opener){
  if(!entries.length)return;
  sessionQueue=entries.slice(1);
  openQuiz(entries[0],opener);
}
$('quizNext').onclick=()=>{
  if(!sessionQueue.length)return;
  openQuiz(sessionQueue.shift(),quizOpener);
};
$('quiz').addEventListener('close',()=>{
  sessionQueue=[];
  if(!$('study').hidden)renderStudy();
});
function button(label,action){
  const el=document.createElement('button');el.className='secondary';el.textContent=label;el.onclick=action;return el;
}
function tile(title,desc){
  const el=document.createElement('article');el.className='panel';
  const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=desc;el.append(h,p);return el;
}
function albumMode(mode){
  window.ChaiciTowerAlbum?.reset();
  $('learningFilters').querySelector('[data-status="'+mode+'"]').click();
  $('filters').firstElementChild.click();show('album');
}
function renderStudy(){
  if(window.ChaiciTowerStudy) return window.ChaiciTowerStudy.render();
  const d=today(), due=dueWords(), wrong=words.filter(e=>profile.history[e.key]?.wrong);
  $('newGoal').value=profile.newGoal;$('reviewGoal').value=profile.reviewGoal;
  $('goalProgress').replaceChildren();
  for(const [label,count,goal] of [['新词',d.fresh.length,profile.newGoal],['复习',d.correct.length,profile.reviewGoal]]){
    const line=document.createElement('div'),bar=document.createElement('progress');
    bar.max=goal;bar.value=Math.min(count,goal);bar.setAttribute('aria-label',label+'计划');
    line.append(label+' '+count+' / '+goal+' ',bar);$('goalProgress').append(line);
  }
  const cards=[
    ['每日复习',due.length+' 个词待复习，错词优先。新词次日复习，独立拼对后按 1、3、7、14 天间隔复习。','开始复习',e=>startReview(due.slice(0,Math.max(1,profile.reviewGoal-d.correct.length)),e.currentTarget),!due.length],
    ['正在学',(collection.size-learned.size)+' 个已收集的词等待拼写。','查看词卡',()=>albumMode('learning')],
    ['已学过',learned.size+' 个词已经拼对。','查看词卡',()=>albumMode('learned')],
    ['错词本',wrong.length+' 个词需要再练。','查看错词',()=>{$('mistakes').hidden=false;$('mistakes').scrollIntoView({block:'center'});}]
  ];
  $('studyTiles').replaceChildren(...cards.map(([name,desc,label,handler,disabled])=>{
    const el=tile(name,desc),btn=button(label,handler);btn.disabled=!!disabled;el.append(btn);return el;
  }));
  $('mistakeList').replaceChildren(...wrong.map(entry=>{
    const el=tile(entry.word,decks[entry.deck].title+' · '+entry.meaning);el.append(button('再练一次',e=>startReview([entry],e.currentTarget)));return el;
  }));
  if(!wrong.length)$('mistakeList').textContent='暂时没有错词。';
}
$('planForm').onsubmit=e=>{
  e.preventDefault();profile.newGoal=$('newGoal').valueAsNumber;profile.reviewGoal=$('reviewGoal').valueAsNumber;
  save();renderStudy();toast('每日计划已保存');
};
function renderAwards(){
  $('awardList').replaceChildren(...badges.map(b=>{
    const done=profile.badges.includes(b.id);
    const el=tile(b.name,(done?'已达成':'进行中')+' · '+(done?b.goal:Math.min(b.value(),b.goal))+' / '+b.goal+' '+b.unit);
    el.classList.toggle('earned',done);
    const bar=document.createElement('progress');bar.max=b.goal;bar.value=done?b.goal:b.value();el.append(bar);return el;
  }));
  window.ChaiciTowerAwards?.render();
}
function applyPack(){
  const pack=decks[profile.deck];
  document.body.dataset.skin=profile.skin;$('deckSelect').value=profile.deck;
  document.querySelector('.pack-label').textContent=pack.tag;
  document.querySelector('.pack-foot span').textContent=pack.note;
  $('pack').dataset.deck=profile.deck;
  document.querySelector('.intro .kicker').textContent=pack.title+'词汇收藏';
  document.querySelector('.intro p').textContent='每包 5 词，优先核心难点。标星可提高复习和战斗出现率。';
  document.querySelectorAll('.tiers span').forEach((span,i)=>span.textContent=tiers[i].label);
  if (typeof window.updateQuota === 'function' && window.ChaiciTowerMarket) window.updateQuota();
}
function selectDeck(id){
  if(opening||!Object.hasOwn(decks,id))return;
  profile.deck=id;draw=[];save();applyPack();show('home');
}
for(const [id,d] of Object.entries(decks))$('deckSelect').add(new Option(d.title,id));
$('deckSelect').onchange=e=>{if(opening){applyPack();return;}selectDeck(e.target.value);};
async function equip(id){
  const transact=()=>{
    profile=readProfile();
    const item=skinCatalog.find(s=>s.id===id);
    if(!profile.owned.includes(id)){
      if(balance()<item.price){toast('金币不足，完成学习可获得金币');return;}
      profile.owned.push(id);
    }
    profile.skin=id;save();applyPack();renderMarket();toast('已装备「'+item.name+'」');
  };
  if(navigator.locks)await navigator.locks.request(clubKey,transact);else transact();
}
function renderMarket(){
  updateQuota();
  $('skins').replaceChildren(...skinCatalog.map(s=>{
    const owned=profile.owned.includes(s.id),active=profile.skin===s.id;
    const el=tile(s.name,s.desc);el.dataset.preview=s.id;
    const img=document.createElement('img');img.src='art/codex-tide.svg';img.alt='';el.prepend(img);
    const cost=owned?'装备皮肤':s.price+' 金币 · 购买并装备';
    const btn=button(active?'已装备':cost,()=>equip(s.id));btn.disabled=active || (!owned && balance()<s.price);
    el.append(btn);return el;
  }));
  $('deckShop').replaceChildren(...Object.entries(decks).map(([id,d])=>{
    const el=tile(d.title,(d.rows?d.rows.length:1250)+' 词形 · '+d.note);
    el.append(button('选择卡包',()=>selectDeck(id)));return el;
  }));
  window.ChaiciTowerMarket?.render();
}
for(const [name,render] of [['study',renderStudy],['market',renderMarket],['awards',renderAwards]]){
  $(name+'Nav').onclick=()=>{if(opening)return;render();show(name);};
}
window.addEventListener('storage',e=>{
  if(![storageKey,learnedKey,clubKey].includes(e.key))return;
  for(const [set,key] of [[collection,storageKey],[learned,learnedKey]]){
    set.clear();for(const k of loadWords(key))set.add(k);
  }
  profile=readProfile();refreshCount();applyPack();$('wallet').textContent='◉ '+balance();
  if(!$('market').hidden)renderMarket();
  if(!$('study').hidden)renderStudy();
  if(!$('awards').hidden)renderAwards();
  if(!$('album').hidden)renderAlbum();
});

applyPack();save();
