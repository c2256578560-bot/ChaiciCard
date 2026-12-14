/* The album reads the collection and battle engines directly. All filters are
   temporary: no new storage, currency or separate copy of the player's deck. */
(function () {
  'use strict';
  const root = $('album');
  const combos = window.ChaiciTowerCombos;
  const core = window.ChaiciBattleCore;
  if (!root || !combos || !core?.elements) return;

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
  heading.querySelector('.kicker').textContent='《万物词典》 · 原初圣语';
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
      <input id="albumSearch" type="search" aria-label="搜索单词、释义、读音、主题、元素、战斗类型或特性" placeholder="搜单词、元素、战斗类型或特性" autocomplete="off" spellcheck="false">
    </label>
    <button type="button" id="albumReset">重置</button>
    </div>
    <div class="ta-selects">
      <select id="albumDeck" aria-label="按词库筛选"><option value="">全部词库</option></select>
      <select id="albumPos" aria-label="按词性筛选，含兼类"><option value="">全部词性</option></select>
      <select id="albumPath" aria-label="按战斗类型筛选"><option value="">全部类型</option></select>
      <select id="albumKind" aria-label="按元素筛选"><option value="">全部元素</option></select>
    </div>`;
  heading.after(tools);
  tools.append($('learningFilters'),$('filters'));
  const results = el('div','ta-results');
  results.innerHTML=`<span id="albumResultCount" role="status"></span>
    <select id="albumSort" aria-label="图鉴排序">
      <option value="">图鉴顺序</option><option value="stars">★ 只看标星</option><option value="recent">最近收集</option>
      <option value="level">元素强化</option><option value="mistake">错词优先</option>
      <option value="word">字母排序</option><option value="kind">元素归类</option>
      <option value="pos">词性归类</option>
    </select>
    <button type="button" id="albumPractice">本页复习</button>`;
  tools.after(results);
  const emptyAction = el('div','ta-empty');
  $('empty').after(emptyAction);

  const [search,deck,pos,kind,path,sort] = ['albumSearch','albumDeck','albumPos','albumKind','albumPath','albumSort'].map($);
  const selectors = [deck,pos,kind,path,sort];
  for (const [id,data] of Object.entries(decks)) deck.add(new Option(data.title,id));
  const tagNames = new Map();
  const elements = new Map(core.elements.map(item=>[item.id,item]));
  const elementNames = new Map(core.elements.map(item=>[item.id,item.name+'系']));
  const pathNames = new Map((core.paths||[]).map(item=>[item.id,item.name]));
  const level = id=>Math.min(5,Math.max(0,Math.floor(Number(profile.towerElementLevels?.[id])||0)));
  function elementLabel(id) {
    const {name}=elements.get(id);
    return name+'元素'+(level(id)?' +'+level(id):'');
  }
  const normalize = text => String(text || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const metadata = new Map();
  // POS, card type and themes are independent of enhancement level. Cache only
  // these immutable fields; visible skill stats always come from core.preview.
  function meta(entry) {
    if (metadata.has(entry.key)) return metadata.get(entry.key);
    const tags = combos.tags(entry);
    const kind = core.elementOf(entry);
    const trait = core.traitOf(entry), preview=core.preview(entry);
    const role=preview.path||'';
    const names = tags.map(tag => combos.posLabel({pos:tag}));
    const searchText = [entry.word,entry.ipa,entry.meaning,entry.tier.id,decks[entry.deck].title,
      elements.get(kind).label,elementNames.get(kind),elements.get(kind).name+'元素',pathNames.get(role),trait.name,trait.effect,
      ...names,...combos.topics(entry)].map(normalize).join(' ');
    const result = {tags,kind,trait,role,preview,searchText};
    metadata.set(entry.key,result);
    return result;
  }
  function syncOptions() {
    const posCounts = new Map(), kindCounts = new Map(), pathCounts = new Map();
    for (const key of collection) {
      const entry=byKey.get(key);
      if (!entry) continue;
      const data=meta(entry);
      for (const tag of data.tags) {
        if (!tagNames.has(tag)) tagNames.set(tag,combos.posLabel({pos:tag}));
        posCounts.set(tag,(posCounts.get(tag)||0)+1);
      }
      kindCounts.set(data.kind,(kindCounts.get(data.kind)||0)+1);
      pathCounts.set(data.role,(pathCounts.get(data.role)||0)+1);
    }
    for (const [control,names,counts] of [[pos,tagNames,posCounts],[kind,elementNames,kindCounts],[path,pathNames,pathCounts]]) {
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
      if(sort.value==='stars' && !profile.history[entry.key]?.starred)return false;
      if (deck.value && entry.deck!==deck.value) return false;
      const data=meta(entry);
      return (!pos.value || data.tags.includes(pos.value)) && (!kind.value || data.kind===kind.value) && (!path.value || data.role===path.value) &&
        query.every(term=>data.searchText.includes(term));
    });
    const wrong = entry=>Number(!!profile.history?.[entry.key]?.wrong);
    const order = sort.value;
    if (order==='recent') {
      const index=new Map(Array.from(collection,(key,i)=>[key,i]));
      subset.sort((a,b)=>index.get(b.key)-index.get(a.key));
    } else if (order==='level') subset.sort((a,b)=>level(meta(b).kind)-level(meta(a).kind));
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
  dialog.addEventListener('close',()=>{if (!dialog.open) dialog.replaceChildren();});
  root.append(dialog);
  function partners(entry) {
    const heading=el('div','ta-dhead');
    const title=el('h2','',entry.word+' 的搭档');
    title.id='albumPartnerTitle';
    heading.append(title,makeButton('关闭',()=>dialog.close(),'ta-close'));

    const source=meta(entry);
    const identity=el('div','ta-identity');
    identity.dataset.kind=source.kind;
    identity.append(el('strong','',[elementLabel(source.kind),pathNames.get(source.role)].filter(Boolean).join(' · ')),el('span','',source.trait.name+' · '+source.trait.effect));
    const options=[], counts=new Map();
    const run=profile.towerRun;
    const floor=new Set(run?.elements && ['turn','question'].includes(run.phase) && Array.isArray(run.entries)
      ?run.entries.map(e=>e?.key):[]);
    // Check both directions once per owned word: books → read may miss the
    // phrase "read books". Present the stronger order, one row per partner.
    const score=b=>Number(!!b.resonance)*10 + b.damage + b.heal + b.block*.25;
    for (const key of collection) {
      if (key===entry.key) continue;
      const other=byKey.get(key);
      if (!other) continue;
      const data=meta(other);
      const forward=combos.evaluate(entry,other), backward=combos.evaluate(other,entry);
      const rForward=core.reactionFor?.(source.preview,data.preview), rBackward=core.reactionFor?.(data.preview,source.preview);
      if (!forward.label && !backward.label && !rForward && !rBackward) continue;
      const f=score(forward)+(rForward?score(rForward)+7:0), b=score(backward)+(rBackward?score(rBackward)+7:0);
      const reverse=b>f || (b===f && backward.resonance==='搭配共鸣' && forward.resonance!=='搭配共鸣');
      const bonus=reverse?backward:forward, reaction=reverse?rBackward:rForward;
      counts.set(data.kind,(counts.get(data.kind)||0)+1);
      const onFloor=floor.has(entry.key) && floor.has(key);
      options.push({other,bonus,reaction,reverse,onFloor,score:reverse?b:f,text:data.searchText+' '+normalize([bonus.label,reaction?.label].filter(Boolean).join(' '))});
    }
    options.sort((a,b)=>b.score-a.score);
    const intro=el('p','',options.length?'每层随机发牌。同回合按箭头连续答对，可叠加元素反应和词语联招。':'暂时没有搭档，试试同元素的卡包。');
    const grid=el('div','ta-options');
    dialog.replaceChildren(heading,identity,intro);
    if(run?.phase && !['complete','defeat'].includes(run.phase) && !run.reactionRules)intro.append(' 进行中的旧远征要等下一局才启用元素反应。');
    if (!options.length || collection.size<5) {
      if (options.length) intro.append(' 集齐 5 张词卡后可进塔战斗。');
      dialog.append(makeButton('去拆'+elements.get(source.kind).name+'元素包',()=>{dialog.close();openElementPack(source.kind);},'ta-draft'));
    }

    function rowFor({other,bonus,reaction,reverse}) {
      const row=el('article','ta-row');
      row.dataset.partner=other.key;
      const {kind,trait,role}=meta(other);
      row.dataset.kind=kind;
      const art=el('div','ta-mini');
      art.append(wordArt.create(other));
      const info=el('div','ta-pair');
      const sequence=reverse?[other,entry]:[entry,other];
      info.append(el('strong','',sequence.map(e=>e.word).join(' → ')));
      if(reaction)info.append(el('span','ta-reaction',reaction.label+' · 元素反应'));
      if(bonus.label)info.append(el('span','',bonus.label));
      const effects=[['damage','伤害'],['block','护盾'],['heal','回复']]
        .map(([key,label])=>{const value=(bonus[key]||0)+(reaction?.[key]||0);return value?label+' +'+value:'';}).filter(Boolean);
      info.append(el('b','',effects.join(' · ')),el('small','',[elementLabel(kind),pathNames.get(role),trait.name].filter(Boolean).join(' · ')));
      row.append(art,info);
      if (collection.size>=5) {
        const suggestedElements=[...new Set([source.kind,kind])];
        const action=makeButton('前往单词塔',()=>{
          dialog.close();show('battle');
        },'ta-draft');
        action.setAttribute('aria-label','前往单词塔 · '+suggestedElements.map(id=>elementNames.get(id)).join('、')+' · '+other.word);
        row.append(action);
      }
      return row;
    }

    if (options.length) {
      const tools=el('div','ta-find');
      const input=el('input','ta-lookup');
      input.type='search';input.autocomplete='off';input.spellcheck=false;
      input.placeholder='搜词、反应或共鸣';
      input.setAttribute('aria-label','搜索已收集的搭档、特性或联招');
      const picker=el('select','ta-affinity');
      picker.setAttribute('aria-label','按搭档元素或本层词池筛选');
      picker.add(new Option('全部搭档',''));
      if(options.some(x=>x.reaction))picker.add(new Option('只看元素反应','reactions'));
      const here=options.filter(item=>item.onFloor).length;
      if (here) picker.add(new Option('本层 · '+here,'floor'));
      for (const [id,name] of elementNames) if (counts.has(id)) picker.add(new Option(name+' · '+counts.get(id),id));
      tools.append(input,picker);

      // Paginate the result set, not the candidates. Only visible rows need SVGs.
      let page=0, matches=options;
      const size=5;
      const pager=el('div','ta-pages');
      const status=el('span','ta-status');
      status.setAttribute('role','status');
      const prev=makeButton('上页',()=>{page--;paint();},'ta-prev');
      const next=makeButton('下页',()=>{page++;paint();},'ta-next');
      pager.append(status,prev,next);
      function paint() {
        const pages=Math.ceil(matches.length/size);
        status.textContent='已收集搭档 '+matches.length+(pages>1?' · '+(page+1)+' / '+pages:'');
        prev.hidden=next.hidden=pages<=1;
        prev.disabled=page===0;next.disabled=page+1>=pages;
        grid.replaceChildren(...matches.slice(page*size,(page+1)*size).map(rowFor));
        if (!matches.length) {
          grid.append(makeButton('清空搭档筛选',()=>{input.value=picker.value='';find();input.focus();},'ta-draft'));
        }
        dialog.scrollTop=0;
      }
      function find() {
        const query=normalize(input.value);
        const terms=query.split(/\s+/).filter(Boolean);
        const group=picker.value;
        matches=options.filter(({other,onFloor,reaction,text})=>
          (!group || (group==='floor'?onFloor:group==='reactions'?!!reaction:meta(other).kind===group)) && terms.every(term=>text.includes(term)));
        if (query) matches.sort((a,b)=>Number(normalize(b.other.word)===query)-Number(normalize(a.other.word)===query));
        page=0;paint();
      }
      input.oninput=picker.onchange=find;
      dialog.append(tools,pager,grid);
      paint();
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
      $('empty').textContent='拆开第一包词卡，找回失落的言印。';
      const preview=el('div','ta-sample');
      preview.append(el('p','', '联招组合示例 · 尚未收集'));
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
      actions.append(practice,pair,starButton(entry));
      card.append(actions);
    });
  }
  window.ChaiciTowerAlbum=Object.freeze({select,decorate,reset});
})();
