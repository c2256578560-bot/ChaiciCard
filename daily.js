const freeLimit = 50;
const extraPrice = 40;
const remaining = () => Math.max(0, freeLimit - (today().freeUsed || 0));
const extras = () => profile.extraPacks || 0;

function updateQuota() {
  const summary = '今日免费 '+remaining()+' / '+freeLimit+' 包 · 加购库存 '+extras()+' 包';
  $('quota').textContent = summary;
  $('stock').textContent = summary;
  const canOpen = remaining() || extras();
  $('pack').setAttribute('aria-label', canOpen
    ? '横向拖动顶部封条撕包，或按回车键、空格键开启'+(remaining() ? '' : '加购包')
    : '卡包已用完，横向拖动封条或按回车键前往加购');
  document.querySelector('#pack > .foil-head .seal-copy').textContent = !canOpen
    ? '去加购' : remaining() ? '横向撕开' : '撕开加购包';
  $('buyExtra').disabled = balance() < extraPrice;
  $('buyExtra').textContent = balance() < extraPrice
    ? '还差 '+(extraPrice-balance())+' 金币' : '40 金币购买 1 包';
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

function choosePack(deck,day,date) {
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
  take(mistakes.length ? mistakes : due);
  if(mistakes.length && due.length>1) take(due);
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
  const deck = $('deckSelect').value;
  return transactPack(()=>{
    if(!remaining() && !extras()) return null;
    const day = today(), date = dayKey();
    const cards = choosePack(deck,day,date);
    const fresh = new Set(cards.filter(e=>!collection.has(e.key)).map(e=>e.key));
    if(remaining()) day.freeUsed=(day.freeUsed || 0)+1;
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
    return {cards,fresh};
  });
}

$('buyExtra').onclick=async()=>{
  $('buyExtra').disabled=true;
  try {
    await transactPack(()=>{
      if(balance()<extraPrice) return;
      profile.extraPacks=extras()+1;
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
