const freeLimit = 50;
const extraPrice = 15;
const remaining = () => Math.max(0, freeLimit - (today().freeUsed || 0));
const extras = () => profile.extraPacks || 0;
const shinyStock = () => profile.shinyPacks || 0;
const paidLimit = 50;
const paidToday = () => (today().shinyBought || 0) + (today().extraBought || 0);
let shinySelected = false;
function selectShinyPack() {
  if(opening)return;
  draw=[];
  shinySelected=true;
  show('home');
  updateQuota();
  $('pack').focus({preventScroll:true});
}
$('shinyToggle').onclick=()=>{
  if(opening)return;
  shinySelected=!shinySelected;
  updateQuota();
};

function updateQuota() {
  const summary = '今日免费 '+remaining()+' / '+freeLimit+' 包 · 普通库存 '+extras()+' · 炫包库存 '+shinyStock();
  $('quota').textContent = summary;
  $('stock').textContent = summary+' · 今日限购 '+paidToday()+'/'+paidLimit;
  const canOpen = shinySelected ? shinyStock() : remaining() || extras();
  const pack=$('pack');
  pack.dataset.kind=shinySelected?'shiny':'standard';
  pack.setAttribute('aria-label', canOpen
    ? '横向拖动顶部封条撕开'+(shinySelected?'炫卡包':'卡包')+'，也可按回车键或空格键'
    : (shinySelected?'炫卡包':'普通包')+'已用完，横向拖动封条或按回车键前往商店');
  $('shinyToggle').setAttribute('aria-pressed',String(shinySelected));
  $('shinyToggle').textContent = shinySelected ? '炫包 · 切回普通' : '炫卡包 ('+shinyStock()+')';
  pack.querySelector('.pack-title').textContent=shinySelected?'星潮炫卡包':'拆词Card';
  if(shinySelected) pack.querySelector('.pack-foot span').textContent='保底一张 SR 或 SSR';
  else pack.querySelector('.pack-foot span').textContent=decks[$('deckSelect').value]?.note||'真题词汇收藏包';
  pack.querySelector('.foil-head .seal-copy').textContent = !canOpen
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

function weightedPick(candidates) {
  const pools = tiers.map(tier=>candidates.filter(entry=>entry.tier.id===tier.id));
  let roll = Math.random()*pools.reduce((sum,pool,i)=>sum+(pool.length?tiers[i].chance:0),0);
  for(const [i,pool] of pools.entries()) {
    if(!pool.length) continue;
    roll -= tiers[i].chance;
    if(roll<0) return pool[Math.floor(Math.random()*pool.length)];
  }
  return candidates[0];
}

function choosePack(deck,day,date,shiny=false) {
  const candidates = words.filter(entry=>entry.deck===deck);
  const exposures = day.exposures || {};
  const seen = new Set([...day.fresh,...day.correct,...Object.keys(exposures)]);
  const unseen = candidates.filter(e=>!seen.has(e.key));
  const fresh = unseen.filter(e=>!collection.has(e.key));
  const due = unseen.filter(e=>collection.has(e.key) && (profile.history[e.key]?.due || '')<=date);
  const mistakes = due.filter(e=>profile.history[e.key]?.wrong);
  const chosen = [];
  function take(pool) {
    const options = pool.filter(e=>!chosen.includes(e));
    if(options.length) chosen.push(weightedPick(options));
  }
  // The first free English pack gives a playable sentence hand, not borrowed cards.
  if(!shiny && deck==='cet4' && ![...collection].some(key=>byKey.get(key)?.deck==='cet4')) {
    for(const key of ['read','books','learn','english']) {
      const card=byKey.get(key);
      if(card) chosen.push(card);
    }
  }
  if(shiny) {
    const high = candidates.filter(e=>['SR','SSR'].includes(e.tier.id));
    const newHigh = high.filter(e=>!collection.has(e.key));
    take(newHigh.length?newHigh:high);
  }
  if(chosen.length<5) take(mistakes.length ? mistakes : due);
  if(chosen.length<5 && mistakes.length && due.length>1) take(due);
  for(const pool of [fresh,due,unseen]) {
    while(chosen.length<5 && pool.some(e=>!chosen.includes(e))) take(pool);
  }
  // Exhausted decks cycle through the least frequently shown words first.
  while(chosen.length<5) {
    const available = candidates.filter(e=>!chosen.includes(e));
    const count = e=>exposures[e.key] || 1;
    const minimum = Math.min(...available.map(count));
    const least = available.filter(e=>count(e)===minimum);
    const older = least.filter(e=>!day.lastPack?.includes(e.key));
    take(older.length ? older : least);
  }
  for(let i=chosen.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [chosen[i],chosen[j]]=[chosen[j],chosen[i]];
  }
  return chosen;
}

function reservePack() {
  const deck = $('deckSelect').value, shiny = shinySelected;
  return transactPack(()=>{
    if(shiny ? !shinyStock() : !remaining() && !extras()) return null;
    const day = today(), date = dayKey();
    const cards = choosePack(deck,day,date,shiny);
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
    localStorage.setItem(storageKey,JSON.stringify([...collection]));
    save();
    return {cards,fresh,shiny};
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
try { localStorage.setItem(storageKey,JSON.stringify([...collection])); } catch {}
refreshCount();
save();
updateQuota();
window.addEventListener('storage',updateQuota);
window.addEventListener('focus',updateQuota);
setInterval(updateQuota,30000);

document.addEventListener('DOMContentLoaded',()=>show('battle'),{once:true});
