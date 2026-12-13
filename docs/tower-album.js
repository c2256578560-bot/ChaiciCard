/* The album reads the collection and battle engines directly. All filters are
   temporary: no new storage, currency or separate copy of the player's deck. */
(function () {
  'use strict';
  const root = $('album');
  const combos = window.ChaiciTowerCombos;
  const core = window.ChaiciBattleCore;
  if (!root || !combos || !core) return;

  const el = (tag,cls,text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const makeButton = (label, action, cls) => {
    const button = el('button',cls,label);
    button.type='button'; button.onclick=action;
    return button;
  };
  const heading = root.querySelector('.section-heading');
  heading.querySelector('.kicker').textContent='TIDE ARCHIVE   /   藏书室';
  const milestone = el('div','ta-mark');
  heading.append(milestone);
  const atlas = el('div','ta-atlas');
  atlas.setAttribute('aria-hidden','true');
  atlas.innerHTML=`<svg viewBox="0 0 280 178" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="taPaper" x2=".2" y2="1"><stop stop-color="#fff6da"/><stop offset="1" stop-color="#d3b5e4"/></linearGradient>
      <linearGradient id="taCover" x2="0" y2="1"><stop stop-color="#a093e2"/><stop offset="1" stop-color="#423276"/></linearGradient>
      <radialGradient id="taStar"><stop stop-color="#fffad8"/><stop offset="1" stop-color="#f8ad64"/></radialGradient>
      <path id="taSpark" d="M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9Z"/>
    </defs>
    <g stroke="#eac9fb" stroke-width=".7" opacity=".5">
      <circle cx="140" cy="96" r="84"/><circle cx="140" cy="96" r="77" stroke-dasharray="1 5"/>
      <ellipse cx="140" cy="96" rx="130" ry="39" transform="rotate(-21 140 96)"/>
      <path d="M6 45L55 65 80 40 114 50M185 50L216 20 237 62 270 72"/>
    </g>
    <g fill="#ffeab2"><use href="#taSpark" x="55" y="65"/><use href="#taSpark" x="216" y="20"/><use href="#taSpark" x="237" y="62"/>
      <circle cx="6" cy="45" r="2"/><circle cx="80" cy="40" r="2"/><circle cx="114" cy="50" r="2"/><circle cx="185" cy="50" r="2"/><circle cx="270" cy="72" r="2"/></g>
    <g transform="rotate(-6 140 110)" stroke-linejoin="round">
      <path d="M38 135L68 80Q100 69 140 94Q181 69 212 80L242 135Q186 132 149 153Q140 162 131 153Q94 132 38 135Z" fill="url(#taCover)" stroke="#ffcf91" stroke-width="2"/>
      <path d="M47 128L75 72Q109 69 140 92Q168 69 205 72L233 128Q185 124 140 149Q92 124 47 128Z" fill="#b691c7" stroke="#f9dabc" stroke-width="2"/>
      <path d="M52 119L78 65Q113 66 140 92Q168 63 202 65L228 119Q181 117 140 143Q100 117 52 119Z" fill="url(#taPaper)" stroke="#fff2d2" stroke-width="2"/>
      <g stroke="#9273b0" stroke-width="2" opacity=".72" stroke-linecap="round">
        <path d="M86 78Q107 79 126 92M81 88Q105 89 127 103M76 99Q99 99 127 116M72 109Q96 110 122 123"/>
        <path d="M194 78Q173 79 154 92M199 88Q175 89 153 103M204 99Q181 99 153 116M208 109Q184 110 158 123"/>
        <path d="M140 92V142"/>
      </g>
      <path d="M180 119L191 115 207 151 197 147 189 157Z" fill="#ec7966" stroke="#ffcea0"/>
    </g>
    <path d="M140 23L151 52 181 62 151 72 140 102 129 72 99 62 129 52Z" fill="#6e4a9f" stroke="#ffde9b" stroke-width="1.5"/>
    <path d="M140 31L146 56 172 62 146 68 140 92 134 68 108 62 134 56Z" fill="url(#taStar)"/>
    <circle cx="140" cy="62" r="5" fill="#fffbdc"/>
  </svg>`;
  heading.append(atlas);

  const tools = el('div','ta-tools');
  tools.innerHTML=`<div class="ta-searchbar">
    <label class="ta-search">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L21 21"/></svg>
      <input id="albumSearch" type="search" aria-label="搜索单词、释义、读音或主题" placeholder="搜单词、释义、读音或主题" autocomplete="off" spellcheck="false">
    </label>
    <button type="button" id="albumReset">重置</button>
    </div>
    <div class="ta-selects">
      <select id="albumDeck" aria-label="按语种筛选"><option value="">全部语种</option></select>
      <select id="albumPos" aria-label="按词性筛选，含兼类"><option value="">全部词性</option></select>
      <select id="albumKind" aria-label="按战斗技能筛选"><option value="">全部技能</option></select>
    </div>`;
  heading.after(tools);
  tools.append($('learningFilters'),$('filters'));
  const results = el('div','ta-results');
  results.innerHTML=`<span id="albumResultCount" role="status"></span>
    <select id="albumSort" aria-label="图鉴排序">
      <option value="">图鉴顺序</option><option value="recent">最近收集</option>
      <option value="level">强化优先</option><option value="mistake">错词优先</option>
      <option value="word">字母排序</option><option value="kind">技能归类</option>
      <option value="pos">词性归类</option>
    </select>
    <button type="button" id="albumPractice">本页复习</button>`;
  tools.after(results);
  const emptyAction = el('div','ta-empty');
  $('empty').after(emptyAction);

  const [search,deck,pos,kind,sort] = ['albumSearch','albumDeck','albumPos','albumKind','albumSort'].map($);
  const selectors = [deck,pos,kind,sort];
  for (const [id,data] of Object.entries(decks)) deck.add(new Option(data.title,id));
  const tagNames = new Map();
  const skillNames = new Map();
  const normalize = text => String(text || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const metadata = new Map();
  // POS, card type and themes are independent of enhancement level. Cache only
  // these immutable fields; visible skill stats always come from core.preview.
  function meta(entry) {
    if (metadata.has(entry.key)) return metadata.get(entry.key);
    const tags = combos.tags(entry);
    const skill = core.preview(entry);
    const names = tags.map(tag => combos.posLabel({pos:tag}));
    const searchText = [entry.word,entry.ipa,entry.meaning,entry.tier.id,decks[entry.deck].title,
      skill.label,...names,...combos.topics(entry)].map(normalize).join(' ');
    const result = {tags,kind:skill.kind,searchText};
    metadata.set(entry.key,result);
    return result;
  }
  function syncOptions() {
    const posCounts = new Map(), kindCounts = new Map();
    for (const key of collection) {
      const entry=byKey.get(key);
      if (!entry) continue;
      const data=meta(entry);
      for (const tag of data.tags) {
        if (!tagNames.has(tag)) tagNames.set(tag,combos.posLabel({pos:tag}));
        posCounts.set(tag,(posCounts.get(tag)||0)+1);
      }
      if (!skillNames.has(data.kind)) skillNames.set(data.kind,core.preview(entry).label);
      kindCounts.set(data.kind,(kindCounts.get(data.kind)||0)+1);
    }
    for (const [control,names,counts] of [[pos,tagNames,posCounts],[kind,skillNames,kindCounts]]) {
      const chosen=control.value;
      control.options.length=1;
      for (const [code,label] of names) if (counts.has(code)) control.add(new Option(label+' · '+counts.get(code),code));
      control.value=counts.has(chosen)?chosen:'';
    }
  }
  function select(list) {
    syncOptions();
    const query=normalize(search.value).split(/\s+/).filter(Boolean);
    const subset=list.filter(entry=>{
      if (deck.value && entry.deck!==deck.value) return false;
      const data=meta(entry);
      return (!pos.value || data.tags.includes(pos.value)) && (!kind.value || data.kind===kind.value) &&
        query.every(term=>data.searchText.includes(term));
    });
    const level = entry=>Number(profile.towerLevels?.[entry.key]) || 0;
    const wrong = entry=>Number(!!profile.history?.[entry.key]?.wrong);
    const order = sort.value;
    if (order==='recent') {
      const index=new Map(Array.from(collection,(key,i)=>[key,i]));
      subset.sort((a,b)=>index.get(b.key)-index.get(a.key));
    } else if (order==='level') subset.sort((a,b)=>level(b)-level(a));
    else if (order==='mistake') subset.sort((a,b)=>wrong(b)-wrong(a));
    else if (order==='word') subset.sort((a,b)=>a.word.localeCompare(b.word,'en',{sensitivity:'base'}));
    else if (order==='kind') subset.sort((a,b)=>meta(a).kind.localeCompare(meta(b).kind));
    else if (order==='pos') subset.sort((a,b)=>(meta(a).tags[0]||'').localeCompare(meta(b).tags[0]||''));
    else if (query.length===1) {
      // A word embedded in another card's example should not displace the exact hit.
      const rank = e=>normalize(e.word)===query[0] ? 0 : normalize(e.word).startsWith(query[0]) ? 1 : 2;
      subset.sort((a,b)=>rank(a)-rank(b));
    }
    return subset;
  }

  function reset() {
    for (const control of [search,...selectors]) control.value='';
    filter=learningFilter='all';
    albumPage=0;
    for (const b of $('learningFilters').children) b.setAttribute('aria-pressed', String(b.dataset.status==='all'));
  }
  function change() {albumPage=0; renderAlbum();}
  function clear() {reset(); renderAlbum(); search.focus({preventScroll:true});}
  search.addEventListener('input',change);
  for (const control of selectors) control.addEventListener('change',change);
  $('albumReset').onclick=clear;

  // Offer real pairings from the entire collection, not just this filtered page.
  const dialog = el('dialog','popup ta-dialog');
  dialog.setAttribute('aria-labelledby','albumPartnerTitle');
  root.append(dialog);
  function partners(entry) {
    const heading=el('div','ta-dhead');
    const title=el('h2','',entry.word+' 的搭档');
    title.id='albumPartnerTitle';
    heading.append(title,makeButton('关闭',()=>dialog.close(),'ta-close'));
    const options=[];
    for (const key of collection) {
      if (key===entry.key) continue;
      const other=byKey.get(key);
      if (!other) continue;
      const bonus=combos.evaluate(entry,other);
      if (!bonus.label) continue;
      const score=Number(!!bonus.resonance)*10 + bonus.damage + bonus.heal + bonus.block*.25;
      options.push({other,bonus,score});
    }
    options.sort((a,b)=>b.score-a.score);
    const intro=el('p','',options.length?'同一回合按顺序答对两张牌。以下仅列额外效果，兼类词也能联击。':'还没有合适的搭档，试着再拆一包。');
    const grid=el('div','ta-options');
    dialog.replaceChildren(heading,intro,grid);
    if (!options.length) grid.append(makeButton('去拆卡包',()=>{dialog.close();$('homeNav').click();},'ta-draft'));
    for (const {other,bonus} of options.slice(0,8)) {
      const row=el('article','ta-row');
      const art=el('div','ta-mini');
      art.append(wordArt.create(other));
      const info=el('div','ta-pair');
      info.append(el('strong','',entry.word+' → '+other.word),el('span','',bonus.label));
      const effects=[bonus.damage && '伤害 +'+bonus.damage,bonus.block && '护盾 +'+bonus.block,bonus.heal && '回复 +'+bonus.heal].filter(Boolean);
      info.append(el('b','',effects.join(' · ')));
      row.append(art,info);
      if (collection.size>=5) {
        row.append(makeButton('带去组牌',()=>{
          dialog.close();show('battle',{suggestedKeys:[entry.key,other.key]});
        },'ta-draft'));
      }
      grid.append(row);
    }
    dialog.showModal();
    dialog.scrollTop=0;
  }

  function decorate(visible,list) {
    const total=collection.size;
    const ribbons=[[5,'初见'],[25,'拾光'],[50,'摘星'],[100,'执笔'],[250,'追潮'],[500,'观星'],[750,'领航'],[1000,'博闻'],[words.length,'全图鉴']];
    const next=ribbons.findIndex(([target])=>target>total);
    const at=next===-1?ribbons.length:next;
    milestone.replaceChildren(el('b','',at?'✦ '+ribbons[at-1][1]:'✧ 序章'),
      el('span','',next===-1?'已集齐全部词卡':'再集 '+(ribbons[next][0]-total)+' 张 · 解锁「'+ribbons[next][1]+'」'));
    tools.hidden=!total;results.hidden=!total;
    $('albumResultCount').textContent='词卡 · '+list.length;
    $('albumPractice').disabled=!visible.length;
    $('albumPractice').onclick=e=>startReview(visible,e.currentTarget);
    emptyAction.hidden=!!list.length;
    if (!total) {
      const preview=el('div','ta-sample');
      preview.append(el('p','', '首包组合示例 · 尚未收集'));
      const pair=el('div','ta-sample-cards');
      for (const key of ['read','learn']) {
        const card=el('div','ta-sample-card');
        const art=el('div','ta-sample-art');
        art.append(wordArt.create(byKey.get(key)));
        card.append(art,el('b','',key));
        pair.append(card);
      }
      const bonus=combos.evaluate(byKey.get('read'),byKey.get('learn'));
      preview.append(pair,el('strong','',bonus.label+' · 伤害 +'+bonus.damage));
      emptyAction.replaceChildren(preview,makeButton('去拆第一包',()=>$('homeNav').click(),'ta-draft'));
    } else emptyAction.replaceChildren(makeButton('清空筛选',clear,'ta-draft'));
    const cards=$('albumCards').children;
    visible.forEach((entry,i)=>{
      const card=cards[i];
      const speak=card.querySelector('button[aria-label^="听"]');
      const details=card.lastElementChild;
      const practice=card.querySelector('.practice');
      const art=card.querySelector('.specimen');
      const top=card.querySelector('.card-top');
      const meaning=card.querySelector('p:nth-of-type(2)');
      const wrong=profile.history?.[entry.key]?.wrong;
      card.dataset.key=entry.key;
      if (wrong) {
        const mark=el('b','ta-missed','错词');top.append(mark);
      }
      if (speak) {
        speak.className='ta-speak';
        speak.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15M19 6Q25 12 19 18"/></svg>';
        art.append(speak);
      }
      details.className='ta-details';
      details.setAttribute('aria-label','词条详情 · '+entry.word);
      art.prepend(details);
      meaning.classList.add('ta-definition');
      const actions=el('div','ta-actions');
      practice.textContent=learned.has(entry.key)?'再练':'复习';
      const pair=makeButton('看联招',()=>partners(entry),'ta-pair-open');
      pair.setAttribute('aria-label','看联招 · '+entry.word);
      actions.append(practice,pair);
      card.append(actions);
    });
  }
  window.ChaiciTowerAlbum=Object.freeze({select,decorate,reset});
})();
