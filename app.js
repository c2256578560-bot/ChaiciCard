const tiers = [
  { id: 'SSR', label: '超高频', end: 100, chance: 12 },
  { id: 'SR', label: '高频', end: 350, chance: 23 },
  { id: 'R', label: '常考', end: 750, chance: 35 },
  { id: 'N', label: '拓展', end: 1250, chance: 30 },
];
const words = wordData.map(([word, ipa, meaning, frequency, rank]) => ({
  key:word, deck:'cet4', word, ipa, meaning, frequency, rank, tier: tiers.find(tier => rank <= tier.end),
}));
for (const [deck,pack] of Object.entries(decks)) {
  (pack.rows || []).forEach(([word,ipa,meaning],index) => {
    const theme = Math.floor(index/5);
    words.push({key:deck+'/'+word, deck, word, ipa, meaning, rank:index+1, tier:{...tiers[3-theme],label:themes[theme]}});
  });
}
const $ = id => document.getElementById(id);
const storageKey = 'cet4-packs-collection-v1';
const learnedKey = 'cet4-packs-learned-v1';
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

function loadWords(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return new Set(words.filter(entry => Array.isArray(saved) && saved.includes(entry.key)).map(entry => entry.key));
  } catch {
    return new Set();
  }
}

function refreshCount() {
  $('navCount').textContent = collection.size;
}

function show(name) {
  for (const view of ['home','result','album','study','market','awards','battle']) $(view).hidden = name !== view;
  for (const view of ['home','album','study','market','awards','battle']) {
    const nav = $(view+'Nav');
    if (view === name || (view==='home' && name==='result')) nav.setAttribute('aria-current','page');
    else nav.removeAttribute('aria-current');
  }
  if (name === 'battle') battleUI?.show();
  window.scrollTo(0, 0);
}

function buildCard(entry, review = true) {
  const card = document.createElement('article');
  card.className = `card ${entry.tier.id.toLowerCase()}`;
  card.tabIndex = -1;
  const top = document.createElement('div');
  top.className = 'card-top';
  const badge = document.createElement('b');
  badge.textContent = entry.tier.id;
  const label = document.createElement('span');
  label.textContent = entry.tier.label;
  top.append(badge, label);
  const title = document.createElement('h2');
  title.lang = decks[entry.deck].voice;
  title.textContent = entry.word;
  const ipa = document.createElement('p');
  ipa.textContent = entry.ipa ? `/${entry.ipa.replaceAll(';', ' · ')}/` : '';
  if (entry.deck === 'ja') ipa.textContent = entry.ipa;
  ipa.hidden = !entry.ipa;
  const meaning = document.createElement('p');
  meaning.textContent = entry.meaning;
  const rank = document.createElement('p');
  rank.className = 'rank';
  rank.textContent = entry.deck !== 'cet4' ? decks[entry.deck].title+' · '+entry.tier.label : `考频第 ${entry.rank} 位${entry.frequency ? ` · ${entry.frequency}/31 套` : ''}`;
  const art = document.createElement('div');
  art.className = 'specimen';
  art.append(wordArt.create(entry));
  card.append(top, art, title, ipa, meaning, rank);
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
  const list = words.filter(entry => {
    if (!collection.has(entry.key) || (filter !== 'all' && entry.tier.id !== filter)) return false;
    return learningFilter === 'all' || learned.has(entry.key) === (learningFilter === 'learned');
  });
  $('progressText').textContent = `已收集 ${collection.size} / ${words.length} 个单词 · 已学过 ${learned.size} 个`;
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
  $('quizForm').querySelector('label').textContent = entry.deck === 'ja' ? '输入日语词形或假名读音' : '根据释义，输入'+(entry.deck === 'cet4' ? '英文' : decks[entry.deck].title.replace('入门',''))+'单词';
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
  const correct = answer.normalize('NFC') === quizEntry.word.toLowerCase().normalize('NFC') || (quizEntry.deck==='ja' && answer===quizEntry.ipa);
  $('quizFeedback').textContent = correct ? '拼对了，已标记为「已学过」。' : '拼写还不对，再试一次。';
  $('quizFeedback').className = correct ? 'correct' : 'incorrect';
  if (!correct) {
    recordMiss(quizEntry);
    $('quizAnswer').select();
    return;
  }
  learned.add(quizEntry.key);
  recordCorrect(quizEntry);
  try { localStorage.setItem(learnedKey, JSON.stringify([...learned])); } catch {}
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
battleUI = window.ChaiciBattle.mount({
  root: $('battle'),
  getFirstKeys: () => draw.map(entry => entry.key),
  getEntries: () => {
    const fresh = draw.filter(entry => collection.has(entry.key));
    const keys = new Set(fresh.map(entry => entry.key));
    return [...fresh, ...words.filter(entry => collection.has(entry.key) && !keys.has(entry.key))];
  },
  goHome: () => {
    if (opening) return;
    draw = [];
    show('home');
    $('pack').focus({preventScroll:true});
  },
});
for (const id of ['battleNav','battleFromPack']) {
  $(id).addEventListener('click', () => {
    if (!opening) show('battle');
  });
}
$('albumNav').addEventListener('click', () => {
  if (opening) return;
  renderAlbum();
  show('album');
});
$('rules').textContent = '用 2021–2025 年 31 套四级真题的跨卷出现排名（按原始词形统计）分档。SSR 为第 1–100 位，SR 为 101–350 位，R 为 351–750 位，N 为 751–1250 位。每日共享 50 包，优先抽当天未见的新词。每包穿插 1–2 个到期词，错词优先。新词不足时用旧词补齐，词库用尽后优先轮换出现次数较少的词。同包不重复。各档基础抽取权重为 12、23、35、30，随可选词调整。';
refreshCount();

