const tiers = [
  {id:'SSR',label:'核心难点'}, {id:'SR',label:'进阶'},
  {id:'R',label:'常用'}, {id:'N',label:'基础'}
];
const englishTier = word => tiers[studyBands.get(word.toLowerCase()) ?? 2];
const words = wordData.map(([word, ipa, meaning, frequency, rank]) => ({
  key:word, deck:'cet4', word, ipa, meaning, frequency, rank, tier: englishTier(word),
}));
decks.cet6.rows.forEach(([word,ipa,meaning,phrase,example,translation],index) => {
  const n=word.replace(/-/g,'').length;
  words.push({key:'cet6/'+word.toLowerCase(),deck:'cet6',word,ipa,meaning,rank:index+1,
    tier:englishTier(word),
    study:[phrase?'常用搭配':'拼写提示',phrase || (n+' 个字母 · 首字母 '+word[0]),example,translation]});
});
for(const p of globalThis.PhraseBook||[])words.push({...p,tier:tiers[p.band]});
const $ = id => document.getElementById(id);
const storageKey = 'cet4-packs-collection-v1';
const learnedKey = 'cet4-packs-learned-v1';
const wordKeys = new Set(words.map(e=>e.key));
const collection = loadWords(storageKey);
const learned = loadWords(learnedKey);
let draw = [];
let revealed = new Set();
let opening = false;
let filter = 'all';
let learningFilter = 'all';
let albumPage = 0;
const albumPageSize = 24;
let quizEntry;
let battleUI;

const isRetiredWord = key => typeof key==='string' && /^(ja|fr|es)\//.test(key);
function retiredWords(key){ return loadWords(key,isRetiredWord); }
function persistWords(key,keys,legacyKeys=[]){
  // Keep retired keys in exports and preserve the coins they already earned.
  localStorage.setItem(key,JSON.stringify([...new Set([...keys,...retiredWords(key),...legacyKeys])]));
}
function loadWords(key,include=key=>wordKeys.has(key)) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return new Set(Array.isArray(saved) ? saved.filter(include) : []);
  } catch {
    return new Set();
  }
}

function refreshCount() {
  $('navCount').textContent = collection.size;
}

function show(name, options) {
  document.body.dataset.view=name;
  for (const view of ['home','result','album','study','market','awards','battle','personal']) $(view).hidden = name !== view;
  for (const view of ['home','album','study','market','awards','battle','personal']) {
    const nav = $(view+'Nav');
    if (view === name || (view==='home' && name==='result')) nav.setAttribute('aria-current','page');
    else nav.removeAttribute('aria-current');
  }
  if (name === 'battle') battleUI?.show(options);
  window.scrollTo(0, 0);
}

function buildCard(entry, review = true) {
  const card = document.createElement('article');
  card.className = `card ${entry.tier.id.toLowerCase()}`;
  if(entry.phrase)card.classList.add('phrase-card');
  card.tabIndex = -1;
  const top = document.createElement('div');
  top.className = 'card-top';
  const badge = document.createElement('b');
  badge.textContent = entry.tier.id;
  const label = document.createElement('span');
  label.textContent = (entry.phrase?'词组 · ':'')+entry.tier.label;
  top.append(badge, label);
  const title = document.createElement('h2');
  title.lang = decks[entry.deck].voice;
  title.textContent = entry.word;
  const ipa = document.createElement('p');
  ipa.textContent = entry.ipa ? `/${entry.ipa.replaceAll(';', ' · ')}/` : '';
  ipa.hidden = !entry.ipa;
  const meaning = document.createElement('p');
  meaning.textContent = entry.meaning;
  const rank = document.createElement('p');
  rank.className = 'rank';
  rank.textContent = decks[entry.deck].title+' · '+entry.tier.label;
  const art = document.createElement('div');
  art.className = 'specimen';
  art.append(wordArt.create(entry));
  card.append(top, art, title, ipa, meaning, rank);
  const core=window.ChaiciBattleCore;
  const combo=window.ChaiciTowerCombos;
  const element=core?.elements?.find(e=>e.id===core?.elementOf(entry));
  const skill=core?.preview(entry, Number(profile.towerElementLevels?.[element?.id]) || 0);
  if(skill) {
    const tile=document.createElement('div');
    const categories={strike:'⚔',guard:'◈',drain:'✚',boost:'✦',haste:'ϟ',link:'✧'};
    tile.className='word-skill';
    tile.dataset.kind=element?.id||skill.kind;
    const badge=document.createElement('b');
    const pos=combo?.posLabel(entry);
    const combat=core.paths?.find(t=>t.id===skill.path);
    badge.textContent=[element?.id==='frost'?'❄':categories[element?.id||skill.kind]||'✦',element?element.name+'元素'+(skill.level?' +'+skill.level:''):'',combat?.name||skill.label].filter(Boolean).join(' · ');
    badge.title=[pos||'未标注',skill.label,combat?.label].filter(Boolean).join(' · ');
    const effect=document.createElement('span');
    effect.textContent=[skill.cost+' 能量',skill.damage?skill.damage+' 伤害':'',skill.block?skill.block+' 护盾':'',skill.heal?skill.heal+' 回复':'',skill.boost?'强化下张伤害':'',skill.refund?'回充能量':''].filter(Boolean).join(' · ');
    tile.append(badge,effect);
    if(skill.trait){const trait=document.createElement('span');trait.className='word-trait';trait.textContent='词特性 · '+skill.trait.name+'：'+skill.trait.effect;tile.append(trait);}
    meaning.after(tile);
  }
  if ('speechSynthesis' in window) {
    const speak = document.createElement('button');
    speak.textContent = '听发音';
    speak.setAttribute('aria-label', `听 ${entry.word} 的发音`);
    speak.addEventListener('click', () => {
      const utterance = new SpeechSynthesisUtterance(entry.word);
      utterance.lang = decks[entry.deck].voice;
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    });
    card.append(speak);
  }
  if (review) {
    const practice = document.createElement('button');
    practice.className = 'practice';
    practice.textContent = learned.has(entry.key) ? '已学过 · 再练' : '拼写复习';
    practice.setAttribute('aria-label', '拼写复习 · '+decks[entry.deck].title+' · '+entry.word);
    practice.addEventListener('click', () => openQuiz(entry, practice));
    card.append(practice);
  }
  return card;
}

function renderAlbum() {
  let list = words.filter(entry => {
    if (!collection.has(entry.key) || (filter !== 'all' && entry.tier.id !== filter)) return false;
    return learningFilter === 'all' || learned.has(entry.key) === (learningFilter === 'learned');
  });
  if(window.ChaiciTowerAlbum) list=window.ChaiciTowerAlbum.select(list);
  $('progressText').textContent = `已收集 ${collection.size} / ${words.length} 张词卡 · 已学过 ${learned.size} 个`;
  $('progress').max = words.length;
  $('progress').value = collection.size;
  const pages = Math.max(1, Math.ceil(list.length / albumPageSize));
  albumPage = Math.min(albumPage, pages - 1);
  const visible = list.slice(albumPage * albumPageSize, (albumPage + 1) * albumPageSize);
  $('albumPager').hidden = pages <= 1;
  $('albumPrev').disabled = albumPage === 0;
  $('albumNext').disabled = albumPage + 1 >= pages;
  $('albumPage').textContent = '第 ' + (albumPage + 1) + ' / ' + pages + ' 页 · 共 ' + list.length + ' 张';
  $('albumCards').replaceChildren(...visible.map(entry => {
    const card=buildCard(entry);
    const details=document.createElement('button');
    details.textContent='词条详情';
    details.onclick=()=>focusCard(entry);
    card.append(details);
    return card;
  }));
  $('empty').textContent = collection.size ? '当前筛选下没有单词。' : '图鉴还没有单词，拆一包试试。';
  $('empty').hidden = list.length > 0;
  for (const button of $('filters').children) button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  window.ChaiciTowerAlbum?.decorate(visible,list);
}

function openQuiz(entry, opener) {
  quizOpener = opener;
  quizEntry = entry;
  quizMissed = false;
  $('quizNext').hidden = true;
  $('quizCheck').hidden = false;
  $('quizTitle').textContent = decks[entry.deck].title+' · 拼写复习';
  $('quizMeaning').textContent = entry.meaning.replace(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g, text => {
    if (/^(n|v|vt|vi|adj|adv|prep|conj|pron|art|num|aux|interj|det|int)$/i.test(text)) return text;
    return '_____';
  });
  $('quizForm').querySelector('label').textContent = entry.phrase?'根据释义，拼写整组搭配':'根据释义，输入英文单词';
  $('quizAnswer').lang=decks[entry.deck].voice;
  $('quizAnswer').value = '';
  $('quizAnswer').disabled = false;
  $('quizCheck').disabled = false;
  $('quizFeedback').textContent = '';
  $('quizFeedback').className = '';
  if (!$('quiz').open) $('quiz').showModal();
  $('quizAnswer').focus();
}

$('quizClose').addEventListener('click', () => $('quiz').close());
$('quizForm').addEventListener('submit', event => {
  event.preventDefault();
  if ($('quizAnswer').disabled) return;
  const answer = $('quizAnswer').value.trim().toLowerCase();
  const correct = answer.replace(/\s+/g,' ').normalize('NFC') === quizEntry.word.toLowerCase().normalize('NFC');
  $('quizFeedback').textContent = correct ? '拼对了，已标记为「已学过」。' : '拼写还不对，再试一次。';
  $('quizFeedback').className = correct ? 'correct' : 'incorrect';
  if (!correct) {
    recordMiss(quizEntry);
    $('quizAnswer').select();
    return;
  }
  learned.add(quizEntry.key);
  recordCorrect(quizEntry);
  try { persistWords(learnedKey,learned); } catch {}
  $('quizAnswer').disabled = true;
  $('quizCheck').disabled = true;
  $('quizClose').focus();
});

let quizOpener;
$('quiz').addEventListener('close', () => {
  if (!$('album').hidden && learned.has(quizEntry.key)) {
    renderAlbum();
    const replacement = [...$('albumCards').querySelectorAll('.practice')].find(button => button.getAttribute('aria-label') === quizOpener.getAttribute('aria-label'));
    (replacement || $('learningFilters').querySelector('[aria-pressed=true]')).focus();
  } else if (learned.has(quizEntry.key) && quizOpener.classList.contains('practice')) {
    quizOpener.textContent = '已学过 · 再练';
  }
});

for (const button of $('learningFilters').children) {
  button.addEventListener('click', () => {
    learningFilter = button.dataset.status;
    albumPage = 0;
    for (const option of $('learningFilters').children) option.setAttribute('aria-pressed', String(option === button));
    renderAlbum();
  });
}

for (const option of [{ id: 'all', label: '全部' }, ...tiers.map(tier => ({ ...tier, label: tier.id }))]) {
  const button = document.createElement('button');
  button.textContent = option.label;
  button.dataset.filter = option.id;
    albumPage = 0;
  button.addEventListener('click', () => {
    filter = option.id;
    albumPage = 0;
    renderAlbum();
  });
  $('filters').append(button);
}

for (const [id, offset] of [['albumPrev', -1], ['albumNext', 1]]) {
  $(id).addEventListener('click', () => {
    albumPage = Math.max(0, albumPage + offset);
    renderAlbum();
    $('albumCards').firstElementChild?.focus({preventScroll:true});
    $('albumCards').scrollIntoView({block:'start',behavior:'auto'});
  });
}
$('homeNav').addEventListener('click', () => show(draw.length ? 'result' : 'home'));
// Wallet, item use and the run checkpoint commit in one localStorage write.
let towerRevision = 0;
function readTowerRun() {
  const saved=readProfile();
  towerRevision=saved.towerRevision||0;
  const run=saved.towerRun;
  // JSON breaks aliases. The selected unit is the same object in memory,
  // but keep malformed data unmodified for the UI's read-only error path.
  if(run?.enemies && window.TowerSpire?.validFormation?.(run))
    run.enemy=run.enemies[run.targetIndex];
  return run||null;
}
function getTowerLore(p=readProfile()) {
  const journal=window.TowerLoreJournal;
  return journal?.recover?.(p.towerLore,p.towerRun)||journal?.normalize(p.towerLore)||{unlocked:[]};
}
function saveTowerRun(next,{coins=0,item=null}={}) {
  const fresh=readProfile();
  if((fresh.towerRevision||0)!==towerRevision) {
    toast('另一页面更新了战斗，请刷新后继续。');
    return false;
  }
  if(item && !window.ChaiciTowerMarket?.consume(fresh,item)) {
    toast('道具不足');
    return false;
  }
  const previous=fresh.towerRun;
  if(next?.enemies && next.phase!=='stop' && !window.TowerSpire?.validFormation?.(next))return false;
  const result=next?.breakResult;
  if(result && !result.correct && previous?.phase==='turn' &&
    previous.breakResult?.slot!==result.slot){
    (fresh.gapErrors ||= {})[result.id]=true;
  }
  const journal=window.TowerLoreJournal;
  if(journal){
    const lore=journal.award(getTowerLore(fresh),previous,next);
    if(lore.unlocked.length>journal.count(fresh.towerLore))fresh.towerLore=lore;
  }
  if(previous?.tower&&!previous.spire&&next?.spire&&!fresh.towerLegacyArchive)
    fresh.towerLegacyArchive=previous;
  // Compare stable slots, not the active target: an individual KO may
  // immediately retarget, and the final target need not be the leader.
  const entered=previous?.spire && previous.spire.seed===next?.spire?.seed;
  const sameFight=entered && previous.stage===next.stage &&
    ['turn','question'].includes(previous.phase);
  const oldFoes=previous?.enemies || [previous?.enemy];
  const foes=next?.enemies || [next?.enemy];
  let kills=0;
  if(next?.spire && next.phase!=='stop'){
    const ledger=fresh.towerBestiary={...fresh.towerBestiary};
    foes.forEach((e,i)=>{
      if(!window.TowerBestiary?.byId(e?.id))return;
      const fell=sameFight && oldFoes[i]?.id===e.id && oldFoes[i].hp>0 && e.hp===0;
      ledger[e.id]=Math.max(0,Number(ledger[e.id])||0)+(fell?1:0);
      if(fell)kills++;
    });
  }
  // A reward goes with the transition, never a replay of the checkpoint.
  const won=kills>0 && ['victory','complete'].includes(next.phase) && foes.every(e=>e.hp===0);
  const stop=entered && next.phase==='stop' && next.stage===previous.stage+1 &&
    ['victory','stop'].includes(previous.phase);
  const delta=(won||stop)?next.stats.coins-previous.stats.coins:0;
  const earned=Number.isSafeInteger(coins)&&Number.isSafeInteger(delta)?Math.max(0,Math.min(coins,delta,100)):0;
  fresh.towerGold=(fresh.towerGold||0)+earned;
  const career=fresh.towerCareer={...fresh.towerCareer};
  const add=(key,value)=>{if(value>0)career[key]=(career[key]||0)+value;};
  if(previous && next?.stats && previous.stats && next.stats.correct>=previous.stats.correct) {
    add('kills',kills);
    for(const key of ['correct','wrong','combos','ultimates','reactions']) {
      add(key,(next.stats[key]||0)-(previous.stats[key]||0));
    }
  }
  if(earned) {
    add('coins',earned);
    if(won && foes[0].elite)add('elite',1);
    if(next.phase==='complete')add('wins',1);
  }
  if(next?.phase==='turn' && (!previous || next.turn!==previous.turn || next.stage!==previous.stage || previous.phase==='stop')) {
    const now=Date.now();
    for(const card of next.hand||[]) if(collection.has(card.key)){
      const h=fresh.history[card.key] ||= {};
      h.lastDeal=now;
    }
  }
  if(previous?.phase==='question' && next?.lastAnswer && previous.question?.key===next.lastAnswer.key) {
    const {key,correct}=next.lastAnswer;
    if(collection.has(key)) {
      const history=fresh.history[key] ||= {};
      window.ChaiciRecallWeights.record(history,correct);
      if(!correct){
        history.wrong=true;
        history.misses=(history.misses||0)+1;
        history.battleMisses=(history.battleMisses||0)+1;
        history.due=dayKey();
        history.streak=0;
      }
    }
  }
  // The career belongs to this expedition, not to a mutable UI selection.
  if(next) {
    const id=window.Heroes.stats().id;
    next={...next,heroId:id};
    fresh.towerHeroId=id;
    if(Array.isArray(next.belt)) fresh.towerBelt=next.belt.slice(0,2);
  }
  fresh.towerRun=next;
  fresh.towerRevision=towerRevision+1;
  try { localStorage.setItem(clubKey,JSON.stringify(fresh)); }
  catch { toast('无法保存战斗，请检查浏览器存储'); return false; }
  towerRevision=fresh.towerRevision;
  profile=fresh;
  $('wallet').textContent='◉ '+balance();
  if(next?.lastUltimate && !previous?.lastUltimate) tearSound.battle('spell');
  else if(previous?.stage===next?.stage && next?.signatureUsed && !previous.signatureUsed) tearSound.battle('signature');
  else if(earned) tearSound.battle(next.phase==='complete'?'win':'loot');
  else if(item) tearSound.battle('item');
  else if(previous?.phase==='question'&&next?.lastAnswer) {
    tearSound.battle(next.lastAnswer.correct?(next.lastReaction?'reaction':next.lastCombo?'combo':'hit'):'miss',next.lastReaction?.id);
  } else if(previous?.stage===next?.stage && next.turn>previous.turn) tearSound.battle('return');
  return true;
}
battleUI = window.ChaiciBattle.mount({
  root: $('battle'),
  starButton:entry=>starButton(entry),
  getWeights: entries => {
    const {history}=readProfile(),now=Date.now();
    return Object.fromEntries(entries.map(e=>[e.key,window.ChaiciRecallWeights.priority(e,history,now)]));
  },
  getLevels: () => profile.towerLevels || {},
  getElementLevels: () => readProfile().towerElementLevels || {},
  getItems: () => profile.towerItems || {},
  isNewPlayer: () => !(readProfile().towerCareer?.kills),
  getMonsterLog: () => readProfile().towerBestiary||{},
  getLore: getTowerLore,
  loadRun: readTowerRun,
  isRetiredWord,
  saveRun: saveTowerRun,
  goMarket: () => { $('marketNav').click(); window.ChaiciTowerMarket?.focusForge?.(); },
  getEntries: () => words.filter(entry=>collection.has(entry.key)),
  goHome: () => {
    if (opening) return;
    draw = [];
    show('home');
    $('pack').focus({preventScroll:true});
  },
});
for (const id of ['battleNav','battleFromPack']) {
  $(id).addEventListener('click', () => {
    if (!opening) show('battle', {fromPack:id!=='battleNav'});
  });
}
$('albumNav').addEventListener('click', () => {
  if (opening) return;
  renderAlbum();
  show('album');
});
$('rules').textContent = '四、六级词卡按学习难度和阅读价值分档。SSR 核心难点、SR 进阶、R 常用、N 基础。考频不参与计算。标星提权，卡阶不变，也不保证抽到。开包优先新词，兼顾错词和到期词。战斗只用已收藏的卡，近期出场和已掌握的基础词降权。词组默认不参战，开启后下场生效。每包 5 张不重复，单词和词组共享每日 5 个免费包及 50 包付费上限。';
refreshCount();

