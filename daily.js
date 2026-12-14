const freeLimit = 5;
const extraPrice = 15;
const remaining = () => Math.max(0, freeLimit - (today().freeUsed || 0));
const extras = () => profile.extraPacks || 0;
const shinyStock = () => profile.shinyPacks || 0;
const paidLimit = 50;
const paidToday = () => (today().shinyBought || 0) + (today().extraBought || 0);
let shinySelected = false;
let elementSelected = 'all';
const elementPackCache = new Map();
function getElementPacks() {return window.ChaiciBattleCore.elements || [];}
function elementCandidates(deck,id){
  const phrases=document.getElementById?.('packType')?.value==='phrase';
  const eligible=e=>e.deck===deck && !!e.phrase===phrases;
  if(id==='all')return words.filter(eligible);
  const key=deck+'/'+id+'/'+phrases;
  if(!elementPackCache.has(key)&&window.ChaiciBattleCore.elementOf){
    elementPackCache.set(key,words.filter(e=>eligible(e)&&window.ChaiciBattleCore.elementOf(e)===id));
  }
  return elementPackCache.get(key)||[];
}
function qualifiesElementPack(deck,id,shiny=shinySelected){
  if(!Object.hasOwn(decks,deck))return false;
  if(id==='all')return true;
  const list=elementCandidates(deck,id);
  return list.length>=5&&(!shiny||list.some(e=>['SR','SSR'].includes(e.tier.id)));
}
function openElementPack(id){
  if(opening||!getElementPacks().some(e=>e.id===id))return;
  shinySelected=false;
  let deck=$('deckSelect').value;
  if(!qualifiesElementPack(deck,id,false))deck=null;
  if(!deck){toast('这个元素还没有够 5 张的词库');return;}
  if(deck!==profile.deck)selectDeck(deck);
  draw=[];
  elementSelected=id;
  show('home');
  updateQuota();
  $('pack').focus({preventScroll:true});
}
$('elementPackSelect').onchange=e=>{
  if(opening){e.target.value=elementSelected;return;}
  elementSelected=e.target.value;
  updateQuota();
};
function selectShinyPack() {
  if(opening)return;
  draw=[];
  shinySelected=true;
  const reset=!qualifiesElementPack($('deckSelect').value,elementSelected,true);
  if(reset)elementSelected='all';
  show('home');
  updateQuota();
  if(reset)toast('原元素没有高阶卡，已切到混合炫包；也可另选元素。');
  $('pack').focus({preventScroll:true});
}
$('shinyToggle').onclick=()=>{
  if(opening)return;
  shinySelected=!shinySelected;
  updateQuota();
};

function updateQuota() {
  const deck=$('deckSelect').value;
  const select=$('elementPackSelect');
  const menu=getElementPacks();
  const plan=[['all','混合包'],...menu.map(e=>{
    const list=elementCandidates(deck,e.id), enough=qualifiesElementPack(deck,e.id);
    const reason=list.length<5?'词库不足':!enough?'暂无高阶':'';
    return [e.id,e.name+'元素'+(reason?' · '+reason:''),!enough];
  })];
  const stamp=JSON.stringify(plan);
  if(select.dataset.options!==stamp){
    select.replaceChildren(...plan.map(([id,label,disabled])=>{const o=new Option(label,id);o.disabled=!!disabled;return o;}));
    select.dataset.options=stamp;
  }
  select.value=elementSelected;
  const element=menu.find(e=>e.id===elementSelected);
  const matches=qualifiesElementPack(deck,elementSelected);
  const candidates=element?elementCandidates(deck,elementSelected):[];
  const wrong=candidates.reduce((n,e)=>n+Number(profile.history[e.key]?.wrong===true),0);
  const hint=$('elementPackHint');
  hint.textContent=element ? matches
    ? element.name+'元素 · '+(wrong?wrong+' 个错词优先':'难度与标星加权')+(shinySelected?' · 含 SR/SSR 保底':'')
    : '此词库或包型没有足够的'+element.name+'元素词，请切换元素或包型。'
    : '难点优先 · 在词卡上点 ☆ 标星，提高复习和战斗权重。';
  const summary = '今日免费 '+remaining()+' / '+freeLimit+' 包 · 普通库存 '+extras()+' · 炫包库存 '+shinyStock();
  $('quota').textContent = summary;
  $('stock').textContent = summary+' · 今日限购 '+paidToday()+'/'+paidLimit;
  const canOpen = matches && (shinySelected ? shinyStock() : remaining() || extras());
  const pack=$('pack');
  pack.dataset.kind=shinySelected?'shiny':'standard';
  pack.dataset.element=element?.id||'';
  pack.setAttribute('aria-label', !matches?'请换一个元素或包型':canOpen
    ? '横向拖动顶部封条撕开'+(element?element.name+'元素包':shinySelected?'炫卡包':'卡包')+'，也可按回车键或空格键'
    : (shinySelected?'炫卡包':'普通包')+'已用完，横向拖动封条或按回车键前往商店');
  $('shinyToggle').setAttribute('aria-pressed',String(shinySelected));
  $('shinyToggle').textContent = shinySelected ? '炫包 · 切回普通' : '炫卡包 ('+shinyStock()+')';
  pack.querySelector('.pack-title').textContent=element?element.name+(shinySelected?'元素炫包':'元素卡包'):shinySelected?'星潮炫卡包':'词界回响';
  if(shinySelected) pack.querySelector('.pack-foot span').textContent='保底一张 SR 或 SSR';
  else if(element) pack.querySelector('.pack-foot span').textContent='同元素错词优先';
  else if($('packType').value==='phrase')pack.querySelector('.pack-foot span').textContent='固定搭配 · 每包 5 张';
  else pack.querySelector('.pack-foot span').textContent=decks[$('deckSelect').value]?.note||'真题词汇收藏包';
  pack.querySelector('.foil-head .seal-copy').textContent = !matches ? '请换元素或包型' : !canOpen
    ? '去加购' : shinySelected ? '撕开炫卡包' : remaining() ? '横向撕开' : '撕开加购包';
  $('buyExtra').disabled = paidToday() >= paidLimit || balance() < extraPrice;
  $('buyExtra').textContent = paidToday() >= paidLimit ? '今日已限购 50 包' : balance() < extraPrice
    ? '还差 '+(extraPrice-balance())+' 金币' : extraPrice+' 金币购买 1 包';
}

function transactPack(action) {
  const commit = () => {
    profile = readProfile();
    for (const key of loadWords(storageKey)) collection.add(key);
    return action();
  };
  return navigator.locks ? navigator.locks.request(clubKey,commit) : commit();
}

function weightedPick(candidates,score) {
  return window.ChaiciRecallWeights.pick(candidates,score);
}
function choosePack(deck,day,date,shiny=false,element='all') {
  const candidates=elementCandidates(deck,element), history=profile.history, now=Date.now();
  if(candidates.length<5)return [];
  if(element!=='all')return window.ChaiciRecallWeights.selectElement(candidates,{
    history,exposures:day.exposures,lastPack:day.lastPack,owned:collection,shiny,now
  });
  const exposures=day.exposures||{}, recent=new Set(day.lastPack||[]);
  const seen=new Set([...day.fresh,...day.correct,...Object.keys(exposures)]);
  const chosen=[], left=candidates.slice();
  const weights=new Map(left.map(e=>[e,window.ChaiciRecallWeights.priority(e,history,now)/
    (1+(exposures[e.key]||0))**2]));
  const available=()=>left.filter(e=>!recent.has(e.key));
  function take(pool){
    if(!pool.length)return;
    const entry=weightedPick(pool,e=>weights.get(e));
    chosen.push(entry);left.splice(left.indexOf(entry),1);
  }
  const high=e=>['SSR','SR'].includes(e.tier.id);
  const unseen=e=>!seen.has(e.key)&&!collection.has(e.key);
  if(!collection.size && deck==='cet4' && !shiny && !left[0].phrase){
    for(const key of ['read','books','learn','english'])take(left.filter(e=>e.key===key));
  }
  if(shiny){
    const pool=left.filter(high);
    take(pool.some(unseen)?pool.filter(unseen):pool.some(e=>!recent.has(e.key))?pool.filter(e=>!recent.has(e.key)):pool);
  }
  // Reserve at most one focus slot before filling with new cards. Never force
  // a mastered basic word into a pack just because it has a due date.
  const focus=available().filter(e=>{
    const h=history[e.key];
    const due=h?.recall ? h.recall.due<=now : h?.due && h.due<=date;
    return collection.has(e.key) && (h?.starred || h?.wrong || due);
  });
  if(focus.length && Math.random()<.58){
    const stars=focus.filter(e=>history[e.key].starred);
    take(stars.length && Math.random()<.36 ? stars : focus);
  }
  while(chosen.length<5 && left.length){
    const eligible=available(), pool=eligible.length?eligible:left;
    const fresh=pool.filter(unseen);
    const due=pool.filter(e=>collection.has(e.key)&&!seen.has(e.key)&&history[e.key]?.due && history[e.key].due<=date);
    if(fresh.length && chosen.length===4 && !focus.length)
      take(fresh.concat(due));
    else take(fresh.length?fresh:due.length?due:pool);
  }
  for(let i=chosen.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [chosen[i],chosen[j]]=[chosen[j],chosen[i]];
  }
  return chosen;
}

function reservePack() {
  const deck = $('deckSelect').value, shiny = shinySelected, element=elementSelected;
  return transactPack(()=>{
    if(!qualifiesElementPack(deck,element,shiny))return null;
    if(shiny ? !shinyStock() : !remaining() && !extras()) return null;
    const day = today(), date = dayKey();
    const cards = choosePack(deck,day,date,shiny,element);
    if(cards.length!==5)return null;
    const reviewPicks=new Set(cards.filter(e=>profile.history[e.key]?.wrong===true).map(e=>e.key));
    const fresh = new Set(cards.filter(e=>!collection.has(e.key)).map(e=>e.key));
    if(shiny) profile.shinyPacks=shinyStock()-1;
    else if(remaining()) day.freeUsed=(day.freeUsed || 0)+1;
    else profile.extraPacks--;
    day.exposures ||= {};
    day.lastPack = cards.map(e=>e.key);
    for(const key of day.lastPack) {
      day.exposures[key]=(day.exposures[key]||0)+1;
      if(fresh.has(key)) {
        day.fresh.push(key);
        profile.history[key]={due:dayKey(1),streak:0};
      }
    }
    // Save the receipt with the quota so a reload during the tear keeps the cards.
    profile.lastReceipt=day.lastPack;
    localStorage.setItem(clubKey,JSON.stringify(profile));
    for(const key of day.lastPack) collection.add(key);
    persistWords(storageKey,collection);
    save();
    return {cards,fresh,shiny,element,reviewPicks};
  });
}

$('buyExtra').onclick=async()=>{
  $('buyExtra').disabled=true;
  try {
    await transactPack(()=>{
      if(paidToday()>=paidLimit){toast('今天已买满 50 包，明天可再买');return;}
      if(balance()<extraPrice) return;
      profile.extraPacks=extras()+1;
      today().extraBought=(today().extraBought||0)+1;
      profile.packSpend=(profile.packSpend||0)+extraPrice;
      localStorage.setItem(clubKey,JSON.stringify(profile));
      save();
      renderMarket();
      toast('已加购 1 包，免费额度用完后自动使用');
    });
  } catch { toast('无法保存购买，请检查浏览器存储'); }
  updateQuota();
};
$('toMarket').onclick=()=>$('marketNav').click();
for(const key of profile.lastReceipt || []) if(byKey.has(key)) collection.add(key);
try { persistWords(storageKey,collection,(profile.lastReceipt||[]).filter(isRetiredWord)); } catch {}
refreshCount();
save();
updateQuota();
$('packType').onchange=()=>{elementSelected='all';updateQuota();};
$('mixPhrases').checked=!!profile.mixPhrases;
$('mixPhrases').onchange=e=>{
  const fresh=readProfile();
  fresh.mixPhrases=e.target.checked;
  try{localStorage.setItem(clubKey,JSON.stringify(fresh));profile=fresh;}
  catch{e.target.checked=!fresh.mixPhrases;toast('战斗设置保存失败');}
};
window.addEventListener('storage',updateQuota);
window.addEventListener('focus',updateQuota);
setInterval(updateQuota,30000);
