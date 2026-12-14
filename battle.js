/* 词界回响 · 词塔远征. The app owns the collection, inventory and save slot.
   Each successful transition is committed through one wallet + run callback.
   Original SVG scenery: no network requests or dynamic text in the artwork. */
(function (global) {
  'use strict';
  const stops = ['萤露林', '遗忘塔', '晨曦峰'];
  const signs = {
    // Original elemental silhouettes; the labels stay readable without colour.
    fire:'M12 1Q12 5 8 8Q5 10 5 13L3 11Q1 21 11 23Q5 16 13 11Q13 15 16 16Q18 19 14 23C26 20 21 8 17 6Q18 11 15 11Q17 7 12 1Z',
    rock:'M1 17 6 7 13 3 20 7 23 17 18 21 6 21ZM5 16 10 13 12 6 8 9ZM13 13 19 16 17 9 14 7ZM12 15 7 18 17 18Z',
    light:'M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9ZM12 8 10 12 12 16 14 12ZM5 1 6 4 9 5 6 6 5 9 4 6 1 5 4 4ZM19 15 20 18 23 19 20 20 19 23 18 20 15 19 18 18Z',
    water:'M12 0Q20 10 20 15A8 8 0 1 1 4 15Q4 10 12 0ZM7 13Q5 20 12 20L12 18Q8 18 9 13Z',
    wind:'M1 8H11C17 8 16 0 11 1Q8 1 8 5H10Q11 2 12 5Q12 6 11 6H1ZM3 10H19C22 10 21 6 19 6Q18 6 18 8H16C16 2 24 3 24 8Q24 13 19 13H3ZM1 15H14C20 15 20 23 14 23Q10 23 10 19H13Q14 22 16 20Q17 18 14 18H1Z',
    thunder:'M13 1 1 15 10 14 8 24 23 8 14 10 19 1Z',
    frost:'M11 1H13V8L17 4 19 6 15 10H22V12H15L20 17 18 19 13 14V22H11V14L6 19 4 17 9 12H2V10H9L5 6 7 4 11 8Z',
    book:'M1 4Q6 2 11 5V21Q7 18 1 20ZM13 5Q18 2 23 4V20Q17 18 13 21Z',
    deck:'M5 1H20V3H5ZM3 5H22V7H3ZM1 9H23V22H1ZM12 11 8 15.5 12 20 16 15.5Z',
    pouch:'M2 3H22V7H2ZM3 9H21L22 22H2ZM12 11 10.5 14 7 15.5 10.5 17 12 20 13.5 17 17 15.5 13.5 14Z',
    coin:'M12 1A11 11 0 1 0 12 23A11 11 0 1 0 12 1ZM12 5 17 12 12 19 7 12Z',
    flag:'M4 1H6V4Q10 1 14 4T23 4L20 10L23 15Q19 18 14 15T6 15V23H4Z',
    peak:'M1 21 9 6 11 10 16 2 23 21ZM13 12 16 10 19 12 16 6Z',
    strike:'M4 4 11 8 16 1 15 9 23 8 17 14 22 21 13 18 8 24 8 16 0 15 7 11Z',
    boost:'M2 12 12 1 22 12 19 15 12 8 5 15ZM2 20 12 10 22 20 19 23 12 16 5 23Z',
    haste:'M1 4H16C25 4 25 15 17 15H13V11H17C20 11 20 8 17 8H1ZM4 10H11V14H4ZM0 16H13V20H0Z',
    link:'M9 3H15V7H9C2 7 2 17 9 17H11V21H9C-3 21-3 3 9 3ZM15 3H17C27 3 27 21 15 21H13V17H15C22 17 22 7 17 7H15ZM7 10H17V14H7Z',
    heart:'M12 21 3.5 12.6C-2 6.5 6.4-1 12 5.7 17.6-1 26 6.5 20.5 12.6Z',
    shield:'M12 2 21 5V11Q21 18 12 22 3 18 3 11V5Z',
    bolt:'M14 1 4 14H10L9 23 20 9H14Z',
    spark:'M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z',
    star:'M12 1 15.4 8 23 9.1 17.4 14.5 18.8 22 12 18.5 5.2 22 6.6 14.5 1 9.1 8.6 8Z'
  };
  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = 'ccq-' + cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function action(cls, title, callback) {
    const n = node('button', cls, title);
    n.type = 'button';
    n.addEventListener('click', () => { if (n.isConnected && !n.disabled) callback(); });
    return n;
  }
  function icon(key) {
    const n = node('span', 'icon');
    n.setAttribute('aria-hidden','true');
    n.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="' + signs[key] + '"/></svg>';
    return n;
  }
  const monsters = [
    // A pair of unruly sprouts on a jelly of blue river glass.
    `<path d="M132 30Q103 -1 74 9Q93 45 132 32Q156 0 174 5Q159 36 132 30" fill="#c7ffa4" stroke="#1d6372" stroke-width="3"/>
    <path d="M134 32 92 15M134 32 161 12" fill="none" stroke="#4f9477" stroke-width="3" stroke-linecap="round"/>
    <path fill="url(#qBody1)" stroke="#202557" stroke-width="4" d="M37 118C46 103 40 79 70 57 87 41 99 28 131 29 175 30 207 61 211 89Q213 105 224 116C246 141 217 146 192 145L67 146Q13 146 37 118Z"/>
    <path fill="#0b99bf" d="M46 127Q82 124 99 132 114 136 138 130 156 124 182 131 201 132 218 124 218 140 195 141L63 141Z"/>
    <path fill="#e0fff7" opacity=".83" d="M65 86C63 72 92 47 111 44 121 43 113 55 107 58 91 67 90 78 74 88Q66 94 65 86"/>
    <circle cx="59" cy="101" r="5" fill="#efffcd"/><path fill="#ffaece" d="M79 114q9-10 18 0-9 7-18 0m84 0q9-10 18 0-9 7-18 0"/>
    <path d="M94 89 111 96M163 88 149 95M121 111Q127 102 138 110" fill="none" stroke="#123553" stroke-linecap="round" stroke-width="5"/>
    <ellipse cx="104" cy="100" rx="5" ry="8" fill="#123553"/><ellipse cx="155" cy="100" rx="5" ry="8" fill="#123553"/>`,
    // A book-eating owl, woodland robes, two gold spectacles, gathered wings.
    `<path d="M78 146 115 147M140 147H181" stroke="#ffcb77" stroke-linecap="round" stroke-width="10"/>
    <path d="M54 15Q85 23 99 42 128 30 158 42L201 15Q207 53 194 68C219 137 179 148 131 148 79 148 37 135 64 68Q50 46 54 15Z" fill="url(#qBody2)" stroke="#241455" stroke-width="5"/>
    <path d="M80 128Q110 66 131 83 154 69 180 128Q131 160 80 128Z" fill="#ede3ff"/>
    <path d="M74 83Q35 86 31 139Q62 136 90 103M188 82Q230 87 232 142Q187 131 173 102" fill="#8055cc" stroke="#38215e" stroke-width="4"/>
    <g fill="#301e59" stroke="#ffde8b" stroke-width="5"><circle cx="98" cy="71" r="28"/><circle cx="161" cy="71" r="28"/></g>
    <path d="M127 68h6M64 60 52 54M192 60 208 54" stroke="#ffde8b" stroke-width="5"/>
    <path d="M119 94 130 111 141 94 130 87Z" fill="#efa04f"/>
    <path d="M80 37Q98 32 119 53L79 44ZM177 38Q150 35 141 53L181 44Z" fill="#ffd998"/>
    <path d="M85 71Q97 63 110 71M149 71Q161 63 173 71" fill="none" stroke="#f9f5ff" stroke-width="6" stroke-linecap="round"/>
    <path d="M108 116l7 5 7-5m15 0 7 5 7-5m-29 13 7 5 7-5" fill="none" stroke="#b7a3df" stroke-width="3"/>`,
    // A herald of dawn, coral horns and translucent sunrise wings.
    `<path d="M127 100Q61 7 10 42L37 68 8 87Q48 86 40 122L109 134M137 101Q206 4 251 42L229 69 255 90Q211 86 219 122L155 139" fill="#d25282" stroke="#581c53" stroke-width="4"/>
    <path d="m97 105-49-42 15 40 34 16m69-13 44-42-12 45-36 13" fill="#ffa890"/>
    <path d="M156 141Q225 132 232 110Q239 107 235 128Q215 155 157 148" fill="#fa8c66" stroke="#551951" stroke-width="3"/>
    <path d="M95 45Q66 32 72 5 91 22 115 29M165 45Q192 32 187 5 168 22 146 29" fill="#ffe7a3" stroke="#65254e" stroke-width="4"/>
    <path d="M81 72 55 55 62 83 80 96Q67 121 76 137 86 153 128 147 215 158 179 96L202 84 207 54 179 70C173 7 87 10 81 72Z" fill="url(#qBody3)" stroke="#551951" stroke-width="4"/>
    <path d="M101 142Q94 94 129 96 160 96 156 142Z" fill="#ffebb9"/>
    <path d="M107 66 78 56 84 75Q94 87 107 66M151 66 180 56 174 75Q166 87 151 66" fill="#fff5ad" stroke="#622453" stroke-width="3"/>
    <path d="M129 25 140 47 128 58 117 46Z" fill="#ffe7a3"/><g fill="#5d204d"><circle cx="95" cy="69" r="5"/><circle cx="163" cy="69" r="5"/></g>
    <path d="M107 84Q108 75 129 76 151 75 152 84L148 96Q129 106 110 96Z" fill="#ffaf8b" stroke="#64224b" stroke-width="3"/>
    <path d="M119 82l1 4m18-4-1 4" stroke="#602552" stroke-linecap="round" stroke-width="4"/><path d="M107 116H152M103 129H154" stroke="#e2a065" stroke-width="3"/>`
  ];
  // The second path changes the skyline and the opponent, not just its name.
  const crest = {
    eclipse: `<g stroke="#49346a" stroke-width="3"><path d="M93 34 80 3 107 19 129 -5 150 19 174 2 166 34 128 42Z" fill="#ffd369"/><path d="M118 25 129 8 139 25 129 36Z" fill="#b478ff"/></g>
      <path d="M89 60Q94 81 111 74A14 14 0 1 1 89 60M152 60Q157 81 174 74A14 14 0 1 1 152 60" fill="#ffdf83"/>`,
    prism: `<g fill="#82effd" stroke="#363467" stroke-width="3" stroke-linejoin="round"><path d="M36 115 3 88 25 91 2 45 57 65 79 88 40 77 61 101Z"/><path d="M224 115 257 88 235 91 258 45 203 65 181 88 220 77 199 101Z"/>
      <path d="M103 37 77 -8 115 19 129 -13 142 19 181 -8 155 37 130 53Z"/>
      <path fill="#efeaff" d="M129 -9 116 27 129 46 142 27Z"/><path fill="#8d97fa" d="M129 -9 129 46 142 27Z"/></g>`
  };
  function foeArt(idx,variant,id) {
    const colors = variant==='prism'?['#f4f4ff','#71defa','#4a51b8']:[['#b9ffdc','#3dc7eb','#137eb8'],['#efcdff','#b789fc','#5731b3'],['#ffc885','#fa806e','#af366d']][idx-1];
    const body=`<svg class="ccq-foe" viewBox="0 0 260 160">
    <defs><linearGradient id="${id}" x2=".2" y2="1"><stop stop-color="${colors[0]}"/><stop offset=".53" stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[2]}"/></linearGradient></defs>
    ${variant==='prism' ? monsters[2].replaceAll('#d25282','#6453b4').replaceAll('#ffa890','#9eb1ff').replaceAll('#ffaf8b','#b9ddff').replaceAll('#551951','#312968') : monsters[idx-1]}${Object.hasOwn(crest,variant)?crest[variant]:''}</svg>`;
    return body.replace('url(#qBody'+idx+')','url(#'+id+')');
  }
  function scenery(stage, variant, enraged, group=false) {
    const field = node('div', 'field');
    field.setAttribute('aria-hidden','true');
    field.dataset.variant=variant||'';
    if(enraged) field.dataset.rage='yes';
    const idx = Math.max(1,Math.min(stage,3));
    // Background art is local and deterministic; no vocabulary text enters the SVG.
    const sparks = Array.from({length:26},(_,i)=>{
      const x=10+(i*107)%435, y=3+(i*73)%118;
      return '<circle cx="'+x+'" cy="'+y+'" r="'+(i%4===0?1.35:.7)+'"/>';
    }).join('');
    field.innerHTML = `<svg class="ccq-scenery" viewBox="0 0 450 185" preserveAspectRatio="xMidYMax slice">
    <g fill="#f3e5ff" opacity=".8">${sparks}</g>
    <circle cx="315" cy="63" r="48" fill="#fff0b7" opacity=".92"/><circle cx="315" cy="63" r="55" fill="none" stroke="#ffeead" opacity=".28"/>
    <path d="M0 106 64 64 94 100 173 43 302 114 361 71 396 99 450 74V185H0Z" fill="#bdaffa" opacity=".27"/>
    <path d="M0 120 70 97 111 123 207 88 326 127 397 95 450 112V185H0Z" fill="#1e2054" opacity=".52"/>
    <path d="M42 147V88H58V47L64 34 73 47V85H103V64L113 49 121 64V150M357 154V98H367V71L376 57 386 71V110H410V40L417 23 425 40V138" fill="#292247" opacity=".75"/>
    <path d="M62 56v8m0 12v5m52-8v8m262-5v8m42-34v8m0 15v8" stroke="#ffce86" stroke-width="3"/>
    <path d="M0 117Q42 152 92 139T205 144Q270 128 309 135T450 114V185H0Z" fill="#24213e"/>
    <path d="M0 164Q100 144 139 155T268 160Q353 137 450 166V185H0Z" fill="#191931"/>
    <ellipse cx="225" cy="159" rx="119" ry="15" fill="#afa9ed" opacity=".2"/>
    <ellipse cx="225" cy="159" rx="73" ry="9" fill="#130d2d" opacity=".6"/>
    <g fill="none" stroke="#ffdb91" opacity=".6"><path d="M78 168l5-10 4 8m281-17 2-6 5 7m-36 21 4-12 4 7M40 134l4-9 6 9"/></g></svg>
${group?'':variant&&global.TowerBestiary?.byId(variant)&&variant!=='slime'?global.TowerBestiary.render(variant):foeArt(idx,variant,'qBody'+idx)}`;
    window.Heroes.place(field);
    return field;
  }
  function stat(type, text) {
    const s = node('span','value',text);
    s.prepend(icon(type));
    s.dataset.stat = type;
    return s;
  }
  function health(entity, label) {
    const box = node('div', 'meter');
    const hp = node('div', 'life');
    hp.style.setProperty('--ccq-hp', Math.max(0, Math.min(100,entity.hp/entity.maxHp*100))+'%');
    hp.setAttribute('role','meter'); hp.setAttribute('aria-label',label+'生命');
    hp.setAttribute('aria-valuemin','0');hp.setAttribute('aria-valuemax',String(entity.maxHp));
    hp.setAttribute('aria-valuenow',String(Math.max(0,entity.hp)));
    box.append(hp);
    return box;
  }
  function control(cls, text, name, run, value, sign) {
    const b=action(cls,text,run);
    b.dataset.battleAction=name;
    if (value!=null) b.dataset.value=String(value);
    if (sign) b.prepend(icon(sign));
    return b;
  }
  const POOL_LIMIT=15;
  const seals={
    strike:['fire','和冰、岩或风触发反应'], guard:['rock','和火触发熔铸'],
    boost:['light','和雷触发引辉'], haste:['wind','与火、冰触发反应'],
    drain:['water','与冰、雷触发反应'], link:['thunder','与水、光触发反应'],
    frost:['frost','搭配火、水触发反应']
  };
  const glyph={strike:'strike',guard:'shield',boost:'boost',haste:'haste',drain:'heart',link:'link'};
  const SCORE = c=>'伤 '+c.damage+(c.block?' · 盾 '+c.block:'')+(c.heal?' · 回 '+c.heal:'')+
    (c.boost?' · 蓄 +'+c.boost:'')+(c.refund?' · 能 +1':'');
  function mount({root,getEntries,goHome,goMarket,starButton,getWeights=()=>undefined,
    getItems=()=>({}),getLevels=()=>({}),getElementLevels=()=>({}),
    loadRun=()=>null,saveRun=()=>true, isNewPlayer=()=>true, isRetiredWord=()=>false, getMonsterLog=()=>({}), getLore=()=>({unlocked:[]})}) {
    const core=global.ChaiciBattleCore, combos=global.ChaiciTowerCombos, sentence=global.ChaiciTowerSentence;
    if (!core || !root || typeof getEntries!=='function') throw new Error('词塔远征组件未就绪');
    root.classList.add('ccq');
    const shop=goMarket||(()=>document.getElementById('marketNav')?.click());
    const heading=node('div','top');
    const progress=node('div','route');
    const body=node('div','body');
    const notice=node('div','notice');
    notice.setAttribute('role','alert');
    root.replaceChildren(heading,notice,body);
    let state=null, byKey=new Map(), flavor='', damage=0, hitSlot=0, mode='', routeId='';
    let lastSpell='', lastChain='', spireBookmark='', mapOpen=false, handOffset=0, handTop=0;
    const smallScreen=matchMedia('(max-width: 820px)');
    const fixedArena=()=>smallScreen.matches && !!root.dataset.combat;
    const portraitHand=matchMedia('(max-width: 820px) and (orientation: portrait)');
    function rememberHand() {
      const pane=body.querySelector('.ccq-workbench');
      if(!fixedArena()||!pane)return;
      if(portraitHand.matches)handTop=pane.scrollTop;
      else handOffset=pane.querySelector('.ccq-hand')?.scrollLeft||0;
    }
    const elements=new Map(core.elements.map(e=>[e.id,e]));
    const paths=new Map((core.paths||[]).map(p=>[p.id,p]));
    const elementOfCard=c=>elements.get(c?.element||c?.kind);
    const iconForElement=id=>seals[id]?.[0]||'star';
    const pathOfCard=c=>paths.get(c?.path);
    const reactionFor=c=>state.reactionRules&&state.previous?core.reactionFor?.(state.previous,c):null;
    const extrasText=e=>[
      e?.damage?'伤害 +'+e.damage:'',e?.block?'护盾 +'+e.block:'',
      e?.heal?'回复 +'+e.heal:''
    ].filter(Boolean).join(' · ');
    function reactionNote(r,preview=false) {
      if(!r?.label)return null;
      const out=node('span','reactionNote');
      const tag=node('strong','reactionLabel',(preview?'可触发 · ':'元素反应 · ')+r.label);
      tag.prepend(icon('spark'));
      out.append(tag);
      const effect=(extrasText(r)||r.effect||'')+(r.pathBonus?'（博识加成）':'');
      if(effect)out.append(node('span','reactionEffect',effect));
      return out;
    }
    function reactionGuide(ids) {
      const data=Array.isArray(core.reactions)?core.reactions:[];
      if(!data.length)return null;
      const sheet=node('details','reactionGuide');
      sheet.append(node('summary','pile','元素反应手册'));
      const guide=node('div','reactionRecipes');
      const chosen=rows=>rows.every(id=>ids?.includes(id));
      const pairs=data.map(r=>({r,ids:r.elements||r.pair||[r.a,r.b]})).filter(x=>x.ids.every(id=>elements.has(id)));
      pairs.sort((a,b)=>Number(chosen(b.ids))-Number(chosen(a.ids)));
      guide.append(node('p','hint','同一回合连续答对两种相配的元素才会触发。顺序不限；反应可以和联招、共鸣叠加。'));
      for(const {r,ids} of pairs){
        const recipe=node('div','recipe');
        if(chosen(ids))recipe.dataset.equipped='true';
        const words=node('span','recipeElements',ids.map(id=>elements.get(id).name).join(' ＋ '));
        recipe.append(words,node('strong','recipeName',r.label),node('span','recipePower',extrasText(r)||r.effect||''));
        guide.append(recipe);
      }
      sheet.append(guide);return sheet;
    }
    function pathGuide() {
      const guide=node('details','reactionGuide');
      guide.append(node('summary','pile','战斗类型手册'));
      const list=node('dl','pathRecipes');
      const statuses={assault:' · 命中施加破绽',insight:' · 反应后施加虚弱',support:' · 答对获得回春'};
      for(const info of paths.values()){
        const name=node('dt','pathName',info.name);name.dataset.path=info.id;
        list.append(name,node('dd','pathDescription',info.label+(state?.spire?statuses[info.id]||'':'')));
      }
      guide.append(node('p','hint','每个战斗大类都有七种元素。下表为已收藏词数，元素可跨类型触发反应。'));
      const matrix=node('div','matrix');
      matrix.append(node('b',null,'大类'));
      for(const e of elements.values())matrix.append(node('b',null,e.name));
      const counts=new Map();
      for(const word of owned()){
        const k=core.pathOf(word)+'/'+core.elementOf(word);
        counts.set(k,(counts.get(k)||0)+1);
      }
      for(const p of paths.values()){
        matrix.append(node('b',null,p.name));
        for(const e of elements.values()){
          const n=counts.get(p.id+'/'+e.id)||0, cell=node('span',null,n);
          cell.dataset.count=n;cell.title=p.name+' · '+e.name+'系 '+n+' 词';matrix.append(cell);
        }
      }
      guide.append(matrix,list);
      return guide;
    }
    const owned=()=>[...byKey.values()].filter(e=>!e.phrase||document.getElementById('mixPhrases')?.checked);
    const page=()=>state?.stage||1;
    const sampling=()=>({randomPool:true,weights:getWeights(owned()),elementLevels:getElementLevels(),heroPower:window.Heroes.stats().power});
    const pos=e=>combos?.posLabel(e)||'';
    function focusPanel() {
      const p=body.querySelector('.ccq-play, .ccq-empty');
      if(!p) return;
      p.tabIndex=-1;
      p.focus({preventScroll:true});
      if(fixedArena())return;
      // Keep the opponent and forecast in sight on a phone after a long
      // sentence, route selection or a return from the deck editor.
      const r=p.getBoundingClientRect();
      const arena=body.querySelector('.ccq-scene');
      if(!mode && state?.phase==='turn' && arena && innerWidth<=820) {
        const stage=arena.getBoundingClientRect();
        const buttons=p.querySelector('.ccq-end')?.getBoundingClientRect();
        if(stage.top < -30 || buttons?.bottom > innerHeight-5) arena.scrollIntoView({block:'start'});
      } else if(r.top<0 || r.top>innerHeight*.58) p.scrollIntoView({block:'start'});
    }
    function fail(msg) {
      notice.textContent=msg;
      if(!fixedArena() && notice.getBoundingClientRect().top<0) notice.scrollIntoView({block:'nearest'});
    }
    function commit(next,coins=0,item=null) {
      if(saveRun(next,{coins,item})===false) {
        fail('存档或库存有变，这一步未生效。请刷新页面后再试。');
        return false;
      }
      state=next;
      notice.textContent='';
      return true;
    }
    function start(belt=readProfile().towerBelt) {
      let next;
      if(!global.TowerStatus||!global.TowerSpireUI||!global.TowerSpire||!global.TowerBestiary?.monsters?.length) {
        render();fail('地图资源还没载入。刷新网页再试，存档不会被覆盖。');return;
      }
      try {
        next=core.start(owned(),{tower:true,belt,...sampling(),spire:!!global.TowerSpire,
          tutorial:!state&&isNewPlayer(),seed:Math.floor(Math.random()*4294967295)});
      } catch(err) {
        if(!(err instanceof RangeError)) throw err;
        if(!state)empty();
        fail(owned().length<5?'可出战的词卡不足 5 张。请在抽卡页开启词组混入，或补充单词卡。':err.message);return;
      }
      if(!commit(next)){if(!state)empty();return;}
      mode=flavor=lastSpell=lastChain=routeId=spireBookmark=''; damage=0; mapOpen=false;
      render();
    }
    function move(verb,...params) {
      const prev=state;
      if(prev.phase==='turn') rememberHand();
      if(['endTurn','advance','advanceSpire'].includes(verb)) handOffset=handTop=0;
      // A saved floor keeps its selection odds. Legacy hands finish their existing draw pile.
      if(verb==='endTurn'&&prev.randomPool && prev.floorWeights)params.push({weights:prev.floorWeights});
      if(verb==='advance') params.push({entries:owned(),...sampling()});
      if(verb==='advanceSpire') params.push({entries:owned(),...sampling(),bookmark:spireBookmark||'edge'});
      let next;
      if(verb==='answer')params.push(window.Heroes.stats());
      try { next=verb==='signature'?(global.TowerSignatures?.use(prev,...params)||prev):core[verb](prev,...params); }
      catch(err) {
        if(!['advance','advanceSpire'].includes(verb) || !(err instanceof RangeError)) throw err;
        fail(owned().length<5?'可出战的词卡不足 5 张。请在抽卡页开启词组混入，或补充单词卡。':err.message);return;
      }
      if(next===prev) {
        if(verb==='useItem') fail('现在用不了这件道具。');
        return;
      }
      const victory=['victory','complete'].includes(next.phase) && prev.phase!==next.phase;
      const coins=victory ? next.enemy.coins||0 : verb==='advanceSpire' ? Math.max(0,next.stats.coins-prev.stats.coins) : 0;
      const item=verb==='useItem'?params[0]:null;
      if(!commit(next,coins,item)) return;
      lastSpell=verb==='castUltimate'?params[0].sentence:'';
      lastChain=verb==='answer' && next.lastAnswer?.correct && next.lastCombo?.label ?
        prev.previous?.word+' + '+next.lastAnswer.word+' · '+next.lastCombo.label:'';
      flavor=verb==='answer'?(next.lastAnswer?.correct?'hit':'miss'):
        verb==='endTurn'?'return':verb==='castUltimate'?'spell':verb==='signature'?'signature':item?'item':'';
      hitSlot=prev.targetIndex??0;
      damage=Math.max(0,prev.enemy.hp-(state.enemies?.[hitSlot]||state.enemy).hp);
      mode=routeId=spireBookmark=''; mapOpen=false;
      render();
      if(verb==='selectTarget'){
        body.querySelector('.ccq-unit[aria-pressed=true]')?.focus({preventScroll:true});
        return true;
      }
      focusPanel();
      if(verb==='advanceSpire') {
        const map=body.querySelector('.ccq-spireMap');
        if(map && state.phase==='stop') body.querySelector('.ccq-spireOutcome')?.scrollIntoView({block:'nearest'});
        return true;
      }
      const field=body.querySelector('.ccq-field');
      if(!field)return true;
      if(verb==='castUltimate'){
        if(!fixedArena() && innerWidth<=820)field.closest('.ccq-scene').scrollIntoView({block:'start',behavior:'instant'});
        window.spellShow(field,lastSpell,window.Heroes.stats().id);
      }else if(verb==='endTurn'&&prev.enemies){
        squadMotion(field,prev);
      }else if(verb==='endTurn'&&global.TowerEnemyMotion) {
        if(!fixedArena() && innerWidth<=820 && field.getBoundingClientRect().bottom<60)field.closest('.ccq-scene')?.scrollIntoView({block:'start',behavior:'instant'});
        global.TowerEnemyMotion.play(field,prev,next);
      }else {
        window.Heroes.perform(field,verb==='answer'?next.previous:null,flavor);
        // Align the existing 450×180 spell trail with the slot that was
        // hit, not the unit automatically selected after a knockout.
        const pulse=field.querySelector('.spellFX');
        const target=field.querySelector('[data-struck] .ccq-unitArt');
        if(target&&pulse){
          const box=target.getBoundingClientRect(),r=field.getBoundingClientRect();
          if(r.width)pulse.style.width=(box.left-r.left+box.width/2)/r.width*450/333*100+'%';
        }
      }
    }
    function switchMode(next) {
      if(next==='sentence') rememberHand();
      mode=next; flavor=lastSpell=lastChain=notice.textContent=''; damage=0;
      render(); focusPanel();
    }
    function top() {
      const title=node('h1','title','词塔远征');
      const tools=node('div','tools');
      if(state?.phase==='turn'&&!mode)tools.append(control('tool','道具栏','bag',()=>openBelt(),null,'pouch'));
      else tools.append(control('tool','撕包','pack',goHome,null,'pouch'));
      tools.append(
        control('tool','强化','market',shop,null,'coin'));
      progress.replaceChildren();
      if(state?.spire) {
        const current=global.TowerSpire.current(state.spire);
        const label='第 '+page()+' 层 / '+state.stages;
        progress.setAttribute('aria-label',label);
        const mapRequired=['victory','stop'].includes(state.phase);
        const atlas=control('tool',current.zoneName+' · '+label,'atlas',()=>{
          if(!mapRequired){mapOpen=!mapOpen;render();}
          if(mapOpen||mapRequired){
            const target=body.querySelector('.spireAtlas h2, .spireAtlas h3');
            target?.focus({preventScroll:true});
            target?.scrollIntoView({block:'start'});
          }else if(fixedArena())window.scrollTo(0,0);
        },null,'flag');
        atlas.setAttribute('aria-expanded',String(mapOpen||mapRequired));
        progress.append(atlas);
        tools.append(control('tool','怪物图鉴','codex',openCodex,null,'book'));
        heading.replaceChildren(title,progress,tools);return;
      }
      progress.setAttribute('aria-label','第 '+page()+' 层，共 3 层');
      for(let i=1;i<=3;i++) {
        const pin=node('span','pin',i===3?'首领':stops[i-1]);
        pin.prepend(icon(['flag','star','peak'][i-1]));
        pin.dataset.mode=i<page()||state?.phase==='complete'?'done':i===page()?'current':'next';
        progress.append(pin);
      }
      heading.replaceChildren(title,progress,tools);
    }
    // Slots remain in place after a KO, so a second tap never hits a different monster.
    const slotMark=i=>['①','②','③'][i];
    function intentText(foe,damage,full=false) {
      const m=foe.intent;
      if(!foe.hp)return '已击败';
      if(m.ward||m.rally) {
        const who=slotMark(m.targetSlot)+(full?state.enemies[m.targetSlot].name:'');
        return (m.ward?'援盾 +'+m.ward:'鼓舞 +'+m.rally)+' → '+who;
      }
      if(m.hex)return '蚀咒 −'+m.hex+(full?' → 我方':'');
      if(m.kind==='fizzle'&&!damage&&!m.block)return '支援落空';
      if(full&&m.label&&/狂暴|反扑/.test(m.label))return m.label.replace(/(攻击|蓄力) \d+/,(_,tag)=>tag+' '+damage);
      if(m.kind==='interrupted'||m.kind==='stagger'&&!m.damage)return '已打断';
      const attacks=m.damage?(m.counter?'蓄力 ':m.block?'攻 ':'攻击 ')+damage:'';
      return [attacks,m.block?'盾 +'+m.block:''].filter(Boolean).join(' · ')||'待机';
    }
    function statuses(e) {
      if(!e.hp)return [];
      return [
        e.rally>0 && ['rally','鼓舞 +'+e.rally,'攻+'+e.rally,'本回合攻击增强，已计入攻击预告。'],
        e.statusEffects?.exposed && ['exposed','破绽 +2','破+2','本回合下一张答对且命中此目标的词卡伤害 +2。'],
        e.statusEffects?.weaken && ['weaken','虚弱 −2','弱−2','本回合攻击降低，已计入攻击预告。']
      ].filter(Boolean);
    }
    function squadHint(e) {
      if(!e.hp)return '';
      const m=e.intent;
      return m.counter==='shield'?'破盾可打断':m.counter==='combo'?'联招或奥义打断':
        m.kind==='stagger'?'已打断':m.kind==='fizzle'?'支援落空':'';
    }
    function squadDetails(opener,forecast) {
      const d=node('dialog','loadout ccq-squadSheet');
      d.setAttribute('aria-label','战场详情');
      const head=node('div','turn');
      head.append(node('h2','turnTitle','战场详情'),action('reset','关闭',()=>d.close()));
      d.append(head,node('p','hint','点击怪物切换目标。出牌后锁定，击败后自动转向。怪物头顶是本回合行动，下方是当前生命、护盾与状态。'));
      d.append(node('h3','sub','我方 · '+forecast.tip));
      for(const [,label,,description] of playerEffects()) d.append(node('p','hint',label+' · 1 回合 · '+description));
      for(const [i,e] of state.enemies.entries()) {
        const section=node('section','unitSheet');
        const title=node('h3','sub',slotMark(i)+' '+e.name+' · '+(e.boss?'首领':e.elite?'精英':e.roleLabel)+(i===state.targetIndex?' · 目标':''));
        section.append(title);
        if(e.hp){
          const m=e.intent;
          const desc=[intentText(e,forecast.attacks[i],true),squadHint(e)].filter(Boolean).join(' · ');
          section.append(node('b','unitSummary',e.hp+'/'+e.maxHp+' 生命 · 护盾 '+e.block),node('p','hint','意图：'+desc));
          const next=m.ward?'下回合为同伴加盾。':m.rally?'同伴下回合攻击增强。':m.hex?'下回合我方首次命中时降低伤害。':m.block?'预告的护盾下回合生效。':'';
          if(next)section.append(node('p','hint',next));
          if(e.block)section.append(node('p','hint','护盾 · 1 回合 · 本回合可抵挡 '+e.block+' 点伤害。'));
          for(const [,label,,description] of statuses(e))section.append(node('p','hint',label+' · 1 回合 · '+description));
          if(e.tip&&e.role==='lead')section.append(node('p','hint',e.tip));
        }else section.append(node('p','hint','已击败'));
        d.append(section);
      }
      root.append(d);
      d.addEventListener('close',()=>{d.remove();if(opener.isConnected)opener.focus({preventScroll:true});},{once:true});
      d.showModal();
    }
    function playerEffects() {
      return [
        state.hex>0&&['hex','蚀咒 −'+state.hex,'咒−'+state.hex,'本回合首次造成伤害时生效。'],
        state.statusEffects?.regen&&['regen','回春 +2','回春+2','本回合末仍存活时回复生命。'],
        state.boost>0&&['boost','蓄力 +'+state.boost,'蓄+'+state.boost,'本回合下次答对增伤。'],
        state.oathCounter>0&&['oathCounter','反击 +'+state.oathCounter,'反+'+state.oathCounter,'本回合首次答对时生效。']
      ].filter(Boolean);
    }
    function timed(items) {
      const row=node('span','unitStatuses');
      row.setAttribute('aria-label',items.map(a=>a[1]+'，1 回合').join('，'));
      for(const [id,label,short,description] of items){
        const mark=node('span','unitStatus',items.length>1?short:label);
        mark.dataset.status=id;mark.dataset.turns='1';
        mark.title=label+' · 1 回合 · '+description;
        row.append(mark);
      }
      if(items.length)row.append(node('span','unitTimer','1回合'));
      return row;
    }
    function squadScene() {
      const {enemies,targetIndex,player:p}=state,hero=global.Heroes.stats(),e=state.enemy;
      const live=['turn','question'].includes(state.phase);
      const forecast=core.forecast(state),active=live&&!mode;
      const wrap=node('div','scene ccq-formation');
      const player=node('div','player');
      const row=node('div','identity');
      row.append(node('strong','name',hero.name+' Lv.'+hero.level),stat('heart',p.hp+'/'+p.maxHp),stat('shield',p.block));
      const view=node('span','targetHint',!live?'战斗结束':state.phase==='question'||mode?'已锁定 '+slotMark(targetIndex):slotMark(targetIndex)+' · 点怪换目标');
      row.append(view);
      player.append(row,health(p,'我方'));
      const buffs=playerEffects();
      if(live&&buffs.length)player.append(timed(buffs));
      const field=node('div','arena');
      field.dataset.stage=page();field.dataset.zone=enemies[0].zone;field.dataset.foe=e.id;
      field.dataset.action=flavor;
      const landscape=scenery(Math.min(enemies[0].zone+1,3),enemies[0].id,false,true);
      landscape.removeAttribute('aria-hidden');
      for(const child of landscape.children)child.setAttribute('aria-hidden','true');
      const line=node('div','squad');
      line.setAttribute('role','group');line.setAttribute('aria-label','敌方阵列，使用左右方向键或点击选择目标');
      line.dataset.count=enemies.length;
      const showEffects=live&&enemies.some(f=>statuses(f).length);
      for(const [i,foe] of enemies.entries()){
        const target=foe.hp>0&&i===targetIndex;
        const unit=control('unit',null,'selectTarget',()=>move('selectTarget',i),i);
        unit.dataset.foe=foe.id;
        unit.dataset.slot=i;
        unit.dataset.role=foe.role;
        unit.dataset.dead=String(!foe.hp);
        unit.disabled=!foe.hp||!active||state.phase!=='turn';
        unit.setAttribute('aria-pressed',String(target));
        const attack=forecast.attacks?.[i]??foe.intent.damage;
        const label=foe.hp&&!live?'战斗结束':intentText(foe,attack);
        const signal=node('span','unitIntent',label);
        signal.dataset.kind=foe.intent.kind;
        const art=node('span','unitArt');
        art.innerHTML=global.TowerBestiary.render(foe.id);
        art.setAttribute('aria-hidden','true');
        const title=node('span','unitName',foe.name);
        if(foe.name.length>=5)title.dataset.long='true';
        title.prepend(node('b','unitNo',slotMark(i)));
        const stats=node('span','unitStats',foe.hp+'/'+foe.maxHp);
        if(foe.block>0&&foe.hp>0){
          stats.append(stat('shield',foe.block));
          if(foe.maxHp>=100)stats.dataset.wide='true';
        }
        const effects=statuses(foe);
        const description=[slotMark(i),foe.name,foe.roleLabel,foe.hp+'/'+foe.maxHp+' 生命','护盾 '+foe.block,
          live?intentText(foe,attack,true):label,live?squadHint(foe):'',...effects.map(a=>a[1]+'，1 回合')].filter(Boolean).join('，');
        unit.setAttribute('aria-label',description);unit.title=description;
        unit.append(signal,art,title,stats,health(foe,foe.name));
        if(showEffects)unit.append(timed(effects));
        if(i===hitSlot&&['spell','hit'].includes(flavor)){
          unit.dataset.struck='true';
          if(damage)art.append(node('b','damage','−'+damage));
        }
        line.append(unit);
      }
      line.addEventListener('keydown',ev=>{
        if(!['ArrowLeft','ArrowRight'].includes(ev.key)||ev.altKey||ev.ctrlKey||ev.metaKey)return;
        const units=[...line.querySelectorAll('button:enabled')];
        const k=units.indexOf(ev.target);
        if(k<0)return;
        ev.preventDefault();
        units[(k+(ev.key==='ArrowRight'?1:-1)+units.length)%units.length].click();
      });
      landscape.append(line);
      if(live){
        const info=control('squadInfo','战况 ›','formationDetails',()=>squadDetails(info,forecast));
        info.setAttribute('aria-haspopup','dialog');
        landscape.append(info);
      }
      field.append(landscape);
      const rail=node('div','formationIntel');
      const risk=forecast.lethal?'致命 −'+forecast.loss:forecast.loss?'生命 −'+forecast.loss:'无伤';
      const text=live?'合攻 '+forecast.incoming+' · 挡 '+forecast.absorbed+' · '+risk:
        p.hp>0?'全敌击败 · +'+e.coins+' 金币':'战斗结束';
      const tip=node('p','intel',text);
      tip.setAttribute('role','status');
      tip.dataset.loss=forecast.loss;
      tip.dataset.incoming=forecast.incoming;
      tip.dataset.risk=forecast.lethal?'lethal':forecast.loss?'hit':'safe';
      if(live){tip.title=forecast.tip;tip.setAttribute('aria-label',forecast.tip);}
      rail.append(tip);
      if(active) {
        const hint=squadHint(e);
        if(hint)rail.append(node('span','unitHint',hint));
        const gap=global.Gaps?.get(state);
        if(gap)rail.append(interruptButton(gap,e.name+' · '+intentText(e,forecast.attacks[targetIndex]),true));
      }
      wrap.append(player,field,rail);
      return wrap;
    }
    function interruptButton(gap,label,compact=false) {
      const btn=control('break',compact?'断句 · 1 能':'断句 · 1 能量','interrupt',()=>{
        const before=state;
        global.openGap(gap,'断句 · '+label+' · 消耗 1 能量',i=>{
          if(state!==before)return false;
          move('interrupt',i);
          return state!==before && state.breakResult?.slot===gap.slot;
        });
      });
      btn.disabled=state.player.energy<1;
      return btn;
    }
    function squadMotion(field,prev) {
      if(global.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('quiet'))return;
      const forecast=core.forecast(prev);
      const units=field.querySelectorAll('.ccq-unit');
      const pulse=(unit,hit,delay)=>unit?.querySelector('.ccq-unitArt')?.animate?.(
        [{transform:'none'},{transform:hit?'translate(-30%, -6%) rotate(-9deg)':'translateY(-7%) scale(1.09)',filter:hit?'brightness(1.4)':'drop-shadow(0 0 6px #8ce7ff)'},{transform:'none'}],
        {duration:360,delay,easing:'ease-out'});
      for(const [i,e] of prev.enemies.entries()){
        if(!e.hp)continue;
        const m=e.intent;
        if(forecast.attacks[i]||m.block||m.ward||m.rally||m.hex)pulse(units[i],forecast.attacks[i]>0,i*90);
        if(m.ward||m.rally)pulse(units[m.targetSlot],false,i*90+230);
      }
      if(forecast.loss)global.Heroes.perform(field,null,'return');
    }
    function scene() {
      if(state.enemies?.length>1)return squadScene();
      const e=state.enemy,stage=page();
      const field=node('div','arena');
      field.dataset.stage=stage;
      if(e.zone!=null)field.dataset.zone=e.zone;
      field.dataset.foe=e.id;
      field.dataset.action=flavor;
      const panel=node('div','enemy');
      const identity=node('div','identity');
      if(e.elite||e.boss) identity.append(node('span','rank',e.enraged?'狂暴':e.boss?'首领':'精英'));
      identity.append(node('strong','name',e.name),stat('heart',Math.max(0,e.hp)+' / '+e.maxHp));
      if(e.block>0) identity.append(stat('shield',e.block));
      panel.append(identity,health(e,e.name));
      const debuffed=state.spire&&state.statusEffects?.weaken;
      const attackLabel=debuffed&&e.intent.damage ? e.intent.label.replace(/(攻击|蓄力) \d+/,(_,tag)=>tag+' '+Math.max(0,e.intent.damage-2))+' · 虚弱' : e.intent.label;
      const intent=node('div','intent', e.hp<=0?'已击败 · +'+(e.coins||0)+' 金币':'意图 · '+attackLabel);
      intent.dataset.kind=e.intent.kind;
      const gap=global.Gaps?.get(state);
      if(gap && !mode)intent.append(interruptButton(gap,attackLabel));
      const landscape=scenery(e.zone==null?stage:Math.min(e.zone+1,3),e.id,e.enraged);
      if(flavor==='hit' && state.previous) {
        const burst=node('span','burst');burst.dataset.kind=state.previous.kind;
        if(state.lastReaction)burst.dataset.reaction='true';
        burst.append(icon(state.lastReaction?'spark':iconForElement(elementOfCard(state.previous)?.id)));
        landscape.append(burst);
      }
      if(damage) landscape.append(node('b','damage',(flavor==='spell'?'奥义 ':'')+'−'+damage));
      if(state.spire) {
        const enemyStatus=global.TowerStatusUI?.bar(state,'enemy');
        if(enemyStatus)panel.append(enemyStatus);
      }
      field.append(panel,landscape,intent);
      const player=node('div','player');
      const row=node('div','identity');
      const p=state.player;
      const hero=window.Heroes.stats();
      row.append(node('strong','name',hero.name+' Lv.'+hero.level),stat('heart',p.hp+' / '+p.maxHp),stat('shield','护盾 '+p.block));
      player.append(row,health(p,'我方'));
      if(state.spire) {
        const playerStatus=global.TowerStatusUI?.bar(state,'player');
        if(playerStatus)player.append(playerStatus);
      }
      const wrap=node('div','scene');
      wrap.append(field,player);
      if(e.tip && state.spire && e.id!=='slime' && e.hp>0) {
        const guide=node('details','enemyGuide');
        guide.append(node('summary','hint','招式提示'),node('p','hint',e.tip));wrap.append(guide);
      }
      if(e.hp>0 && p.hp>0) {
        const forecast=core.forecast?.(state);
        if(forecast?.tip) {
          const tip=node('p','intel',forecast.tip);
          tip.dataset.loss=String(forecast.loss);
          tip.dataset.risk=forecast.lethal?'lethal':forecast.loss?'hit':'safe';
          tip.prepend(icon(forecast.loss?'heart':'shield'));wrap.append(tip);
        } else if(e.tip && (e.elite||e.boss)) wrap.append(node('p','intel',e.tip));
      }
      return wrap;
    }
    function playCard(card) {
      const entry=byKey.get(card.key)||card;
      const b=control('word',null,'play',()=>move('play',card.key),card.key);
      if(entry.phrase)b.dataset.phrase='true';
      b.dataset.kind=card.kind;
      const head=node('span','wordtop');
      const lv=card.level||0;
      head.append(node('small','tier',(card.tier?.id||'')+(lv?' +'+lv:'')),stat('bolt',card.cost));
      const tile=node('span','tile');
      if(typeof wordArt!=='undefined' && typeof wordArt.create==='function' && entry.meaning) {
        tile.append(wordArt.create(entry));
      } else tile.append(icon(card.kind==='guard'?'shield':card.kind==='drain'?'heart':'spark'));
      const word=node('strong','term',card.word||entry.word);
      word.lang='en';
      const posName=pos(entry);
      const skill=[posName,card.label].filter(Boolean).join(' · ');
      const preview=state.previous && combos?.evaluate(state.previous,entry);
      const label=preview?.label?preview.label+'，额外'+SCORE(preview):'';
      const badge=node('small','skill',skill);
      badge.prepend(icon(glyph[card.kind]||'star'));
      const meta=node('span','cardMeta');
      meta.append(badge);
      b.append(head,tile,word,meta);
      const element=state.elements && elementOfCard(card);
      const path=state.reactionRules && pathOfCard(card);
      const reaction=reactionFor(card);
      // The compact phone face shows combat information, never the answer.
      // Keep the original detailed metadata/desktop face and single tap target.
      const phoneMeta=node('span','phoneCardMeta');
      const phoneAffinity=node('span','phoneCardAffinity',element?.name||card.tier?.id||'');
      if(element)phoneAffinity.prepend(icon(iconForElement(element.id)));
      const phoneType=node('span','phoneCardType',[path?.name,posName].filter(Boolean).join(' · ')||card.label);
      phoneMeta.append(phoneAffinity,phoneType,stat('bolt',card.cost));
      phoneMeta.setAttribute('aria-hidden','true');
      b.append(phoneMeta);
      const tier=(card.tier?.id||'')+(lv?' +'+lv:'');
      if(tier && element){
        const phoneTier=node('small','phoneCardTier',tier);
        phoneTier.setAttribute('aria-hidden','true');
        tile.append(phoneTier);
      }
      if(word.textContent.length>=13)b.dataset.longTerm='true';
      const identity=node('span','cardIdentity');
      if(element) {
        b.dataset.element=element.id;
        const mark=node('span','trait',element.name+(card.trait?' · '+card.trait.name:''));
        mark.prepend(icon(iconForElement(element.id)));identity.append(mark);
      }
      if(path){
        const line=node('span','wordPath',path.name);
        line.dataset.path=path.id;
        line.title=path.label||'';
        identity.prepend(line);b.dataset.path=path.id;
      }
      if(identity.childElementCount)meta.append(identity);
      if(element) {
        const seal=node('span','elementTag',element.name);
        seal.prepend(icon(iconForElement(element.id)));
        head.firstChild.replaceWith(seal);
      }
      const powers=node('span','effects');
      const effects=[
        ['damage',card.damage,'伤害'],['block',card.block,'护盾'],['heal',card.heal,'回血'],
        ['refund',card.refund,'返能'],['boost',card.boost,'蓄势']
      ].filter(x=>x[1]>0);
      if(!effects.length)effects.push(['damage',0,'伤害']);
      const compactEffect={damage:'伤',block:'盾',heal:'疗',refund:'能+',boost:'蓄+'};
      effects.forEach(([kind,n,label],i)=>{
        const value=node('span','effectValue',n+label);value.dataset.effect=kind;
        value.dataset.short=compactEffect[kind]+n;
        if(i>0)powers.append(node('span','effectSep',' · '));
        powers.append(value);
      });
      if(state.signatureBoost) {
        powers.append(node('span','effectSep',' · '));
        const extra=node('span','effectValue','群星 +'+state.signatureBoost);extra.dataset.effect='signature';
        extra.dataset.short='群星+'+state.signatureBoost;
        powers.append(extra);
      }
      b.append(powers);
      if(label) {
        const bonus=node('span','comboTag',(preview.resonance?'共鸣':'联技')+' +'+preview.damage);
        b.dataset.combo=preview.resonance?'resonance':'joint';
        head.firstChild.replaceWith(bonus);
      }
      if(reaction?.label){
        const flag=node('span','reactionFlag',reaction.label);
        flag.prepend(icon('spark'));
        b.append(flag);
        b.dataset.reaction=reaction.id||reaction.label;
      }
      if(label||reaction?.label){
        const echo=node('span','phoneCardEcho');
        if(label)echo.append(node('small','phoneCombo',[preview.resonance&&'共鸣',preview.joint&&'联技'].filter(Boolean).join('·')+' +'+preview.damage));
        if(reaction?.label){
          const mark=node('small','phoneReaction',reaction.label);
          mark.prepend(icon('spark'));echo.append(mark);
        }
        echo.setAttribute('aria-hidden','true');b.append(echo);
      }
      const accessible=[card.word,element?element.name+'元素':'',path?path.name+'类型，'+(path.label||''):'',lv?'强化 '+lv+' 级':'',skill,
        element && card.trait?card.trait.name+'，'+card.trait.effect:'',SCORE(card),'消耗 '+card.cost+' 能量',
        card.boost?'本回合下次答对伤害提高':'',card.refund?'本回合首次疾风返还能量':'',label,reaction?.label?'可触发'+reaction.label+'，'+extrasText(reaction):''].filter(Boolean).join('，');
      b.setAttribute('aria-label',accessible);
      b.disabled=card.cost>state.player.energy;
      b.title=b.disabled?'能量不足，结束回合后恢复':accessible;
      return b;
    }
    function feedback(container) {
      if(!flavor) return;
      const text=lastChain && state.feedback.startsWith(state.lastCombo.label+'！')?
        state.feedback.slice(state.lastCombo.label.length+1):state.feedback;
      const status=node('div','feedback',text);
      status.setAttribute('role','status');
      status.dataset.kind=flavor;
      if(flavor==='miss') {
        const a=state.lastAnswer;
        if(a && !a.correct && a.meaning && !status.textContent.includes(a.meaning)) {
          status.append(node('span','correction',a.word+' · '+a.meaning));
        }
        status.append(node('span','correction','已记入学习页的错词本。'));
      }
      if(flavor==='hit'&&state.lastReaction){
        const label=reactionNote(state.lastReaction);if(label)status.insertBefore(label,status.firstChild);
      }
      if(lastSpell||lastChain) {
        status.prepend(node('strong','chain',lastSpell?'奥义 · '+lastSpell:lastChain));
      }
      container.append(status);
    }
    const itemInfo=()=>window.ChaiciTowerMarket.items;
    function itemArt(id){
      const img=node('span','itemArt');
      if(id && Object.hasOwn(itemInfo(),id))img.innerHTML=window.ChaiciTowerMarket.itemIcon(id);
      else img.textContent='+';
      return img;
    }
    function openBelt(){
      if(state.phase!=='turn')return;
      const dialog=node('dialog','loadout');
      dialog.setAttribute('aria-label','道具栏');
      const head=node('div','turn');
      head.append(node('h2','turnTitle','道具栏'),action('reset','完成',()=>dialog.close()));
      const slots=node('div','loadSlots');
      const shelf=node('div','shelf');
      const hint=node('p','hint','带两种道具，每格每层可用一次。装卸不扣库存，使用才消耗。');
      const buy=action('primary','去市场补给',()=>{
        dialog.close();
        document.getElementById('marketNav').click();
        document.getElementById('tmSupply')?.scrollIntoView({block:'center'});
      });
      dialog.append(head,hint,slots,shelf,buy);
      root.append(dialog);
      dialog.addEventListener('close',()=>dialog.remove(),{once:true});
      function set(slot,id){
        const next=core.equip(state,slot,id,getItems()[id]);
        if(next===state)return;
        if(!commit(next)){dialog.close();return}
        flavor='';damage=0;render();paint();
      }
      function paint(){
        const used=state.spentSlots||[],belt=state.belt||[null,null],inventory=getItems();
        slots.replaceChildren();shelf.replaceChildren();
        for(const i of [0,1]){
          const id=belt[i],info=itemInfo()[id],spent=used.includes(i);
          const b=control('slot',null,'unequip',()=>set(i,null),i);
          b.append(itemArt(id),node('strong',null,info?.name||'空位 '+(i+1)),node('small',null,spent?'本层已用':info?'点击卸下':'等待装入'));
          b.disabled=!id||spent;slots.append(b);
        }
        const slot=[0,1].find(i=>!belt[i]&&!used.includes(i));
        for(const [id,info] of Object.entries(itemInfo())){
          const n=inventory[id]||0, row=node('div','supply'),text=node('span','supplyText');
          text.append(node('b',null,info.name+' × '+n),node('small',null,info.effect));
          const label=belt.includes(id)?'已装入':!n?'暂无':slot==null?'已满':'装入';
          const button=control('tool',label,'equip',()=>set(slot,id),id);
          button.disabled=label!=='装入';row.append(itemArt(id),text,button);shelf.append(row);
        }
      }
      paint();dialog.showModal();
    }
    function consumables(container) {
      const inventory=getItems(),bag=node('div','satchel');
      bag.setAttribute('aria-label','随身道具');
      for(const i of [0,1]){
        const id=state.belt?.[i],info=itemInfo()[id],stock=inventory[id]||0,spent=state.spentSlots?.includes(i);
        const empty=!info||!stock;
        const reason=spent?'本层已用':!info?'装入道具':!stock?'库存不足':
          id==='potion'&&state.player.hp>=state.player.maxHp?'生命已满':
          id==='guard'&&!core.forecast(state).guardUseful?'无需护盾':
          id==='spark'&&state.player.energy>=state.hand.length?'能量足够':'';
        const b=control('quickItem',null,empty?'bag':'useItem',empty?()=>openBelt():()=>move('useItem',id,stock),id||i);
        const txt=node('span','supplyText');
        txt.append(node('b',null,info?.name||'道具槽 '+(i+1)),node('small',null,reason||info.effect));
        b.append(itemArt(id),txt);b.disabled=spent||(!empty&&!!reason);
        b.title=reason||info?.effect;
        bag.append(b);
      }
      container.append(bag);
    }
    function turn(play) {
      const container=node('div','workbench');
      const after=node('div','end');
      after.classList.add('ccq-fightActions');
      after.setAttribute('role','group');
      after.setAttribute('aria-label','战斗技能与回合');
      play.append(container,after);
      const intro=global.ChaiciTowerIntro;
      intro?.setHero(root);
      const summary=node('div','portraitHandBar'),head=node('div','turn');
      const count=node('span','portraitHandCount','手牌 '+state.hand.length+' 张');
      head.append(node('h2','turnTitle','第 '+state.turn+' 回合'),count,stat('bolt','能量 '+state.player.energy+' / '+state.player.maxEnergy));
      summary.append(head);
      container.append(summary);
      const hand=node('div','hand');
      const lesson=!!intro?.active(state);
      const priority=c=>({read:0,books:1,learn:2,english:3})[c.key]??4;
      const cards=lesson?[...state.hand].sort((a,b)=>priority(a)-priority(b)):state.hand;
      cards.forEach(card=>hand.append(playCard(card)));
      intro?.inspect(container,head,hand,state);
      hand.setAttribute('role','group');
      hand.setAttribute('aria-label','手牌，共 '+cards.length+' 张');
      const handHint=node('span','handHint','横滑手牌 ↔');
      handHint.hidden=cards.length<=2;
      handHint.setAttribute('aria-hidden','true');
      container.append(handHint,hand);
      if(handOffset||handTop)requestAnimationFrame(()=>{
        if(!hand.isConnected||!fixedArena())return;
        if(portraitHand.matches)container.scrollTop=handTop;
        else hand.scrollLeft=handOffset;
      });
      const hasMoves=state.hand.some(card=>card.cost<=state.player.energy);
      if(flavor) feedback(container);
      else if(!intro?.active(state)) {
        const demo=!intro && state.stage===1 && state.turn===1 && ['read','books','learn'].every(k=>state.hand.some(c=>c.key===k));
        container.append(node('p','hint',demo?(state.reactionRules?'read 后接 books 可触发「熔铸」，还会搭配共鸣。':'read 后接 books 共鸣，接 learn 联击。'):
          hasMoves?'难点与标星优先 · 答对释义发动技能。':'结束回合即可恢复能量、重新抽牌。'));
      }
      const sig=state.spire&&global.TowerSignatures;
      const roleId=global.Heroes.stats().id, skill=sig?.skills.find(x=>x.id===roleId);
      if(skill){
        const active=control('careerSkill',null,'signature',()=>move('signature',roleId),roleId,'spark');
        const unlocked=sig.canUse(state,roleId);
        active.disabled=!unlocked;
        active.dataset.ready=String(unlocked);
        const effect=['下次答对 +4 伤害','能量 +1','护盾 +6'][roleId];
        const status=state.signatureUsed?(state.signatureBoost?'下次答对 +'+state.signatureBoost+' 伤害':'本战已用'):
          state.floorCorrect?unlocked?effect:roleId===1?'需要空闲能量格':roleId===2?'无需额外护盾':'当前不可用':'答对一张后可用';
        active.title=skill.description+' · 每场一次';
        active.setAttribute('aria-label',skill.title+'：'+skill.description+' '+status);
        active.append(node('span','signatureName',skill.title),node('small','signatureState',status));
        after.append(active);
      }
      const label=state.ultimateUsed?'本层已施放':state.ultimateReady?'造句奥义':'奥义 '+(state.ultimateCharge||0)+'/2';
      const ultimate=control('ultimate',label,'ultimate',()=>switchMode('sentence'),null,'spark');
      ultimate.disabled=!state.ultimateReady||state.ultimateUsed;
      ultimate.title=state.ultimateUsed?'下一层重置':state.ultimateReady?'用词卡造句，无需能量':'本层答对两次解锁';
      const end=control(hasMoves?'minor':'primary','结束回合','endTurn',()=>move('endTurn'));
      if(core.forecast?.(state)?.lethal) {
        end.dataset.risk='lethal';
        end.append(node('small','warning','将落败'));
      }
      after.append(ultimate,end);
      intro?.guide(play,hand,state,end,ultimate);
      const lessonBanner=play.querySelector('.ccq-lesson');
      if(lessonBanner)summary.append(lessonBanner);
      if(state.previous && !intro?.active(state)) {
        const prev=byKey.get(state.previous.key)||state.previous;
        const desc=[prev.word,elementOfCard(state.previous)?.name,pos(prev)].filter(Boolean).join(' · ');
        container.append(node('div','prev','上张：'+desc+(hand.querySelector('[data-reaction]:enabled')?'　接闪光标签可反应':hand.querySelector('[data-combo]:enabled')?'　可接亮框词卡':'')+
          (state.boost?'　蓄势 +'+state.boost:'')));
      }
      if(!lesson||state.belt?.some(Boolean))consumables(container);
      const rules=node('details','rules');
      rules.append(node('summary','pile',lesson?'更多玩法':'玩法与牌堆　·　抽牌 '+state.drawCount+'　弃牌 '+state.discardCount),
        node('p','hint',state.randomPool?'每层按难度、标星与复习情况选最多 15 个词，起手 5 张。下一回合降低上手词的权重。':'保留当前层的手牌。进入下一层时将从全收藏加权抽取。'),
        node('p','hint','右上角闪电是能量消耗。答错也会消耗能量，回合结束时敌人按意图行动，之后护盾清零并补满能量。'),
        node('p','hint','词性决定基础技能，元素决定可触发哪种反应，战斗类型再补强这张牌的伤害、护盾、反应或回复。三个标签各自独立。'),
        node('p','hint','同回合连续答对，词性相同或搭配合适可联技，相关词还会共鸣。亮框显示额外伤害，两种效果可叠加。'),
        node('p','hint','每层答对两次即可造句，奥义每层一次，不耗能量。在商店用金币强化整个元素或补充道具。'));
      if(state.reactionRules){
        rules.append(node('p','hint','战斗类型与元素分开：同一元素可以同时有输出、护盾、反应和回复的词卡。'));
        const guide=reactionGuide(state.elements);
        if(guide)(lesson?rules:container).append(guide);
        if(paths.size)(lesson?rules:container).append(pathGuide());
      } else if(state.elements)rules.append(node('p','hint','当前远征延用旧规则，新开一局即可体验战斗类型与元素反应。'));
      container.append(rules);
    }
    function question(container) {
      global.ChaiciTowerIntro?.setHero(root);
      const q=state.question;
      const prompt=node('div','prompt');
      const tutoring=global.ChaiciTowerIntro?.active(state);
      const detail=node(tutoring?'details':'div','questionDetail');
      if(tutoring)detail.append(node('summary','hint','查看出牌细节'));
      const notes=node('div','questionNotes');
      const card=state.hand.find(c=>c.key===q.key);
      const preview=state.previous&&combos?.evaluate(state.previous,byKey.get(q.key));
      prompt.append(node('p','eyebrow',(q.gap?'选搭配 · '+q.hint:'选择正确释义')+' · 能量 −'+(card?.cost||0)),node('h2','query',q.word));
      if(q.gap)prompt.querySelector('.ccq-query').dataset.gap='true';
      if(!q.gap && starButton && byKey.has(q.key))prompt.querySelector('.ccq-eyebrow').append(starButton(byKey.get(q.key)));
      if(card) {
        const summary=node('div','castInfo',[pos(card),card.label,SCORE(card)].filter(Boolean).join(' · '));
        summary.dataset.kind=card.kind;
        summary.prepend(icon(glyph[card.kind]||'star'));detail.append(summary);
        const element=state.elements && elementOfCard(card);
        const path=state.reactionRules && pathOfCard(card);
        if(path){
          const role=node('p','questionPath',path.name+' · '+(path.label||'战斗类型'));
          role.dataset.path=path.id;notes.append(role);
        }
        if(element && card.trait) {
          summary.dataset.element=element.id;
          const trait=node('p','trait',element.name+' · '+card.trait.name+'　'+card.trait.effect+'（已计入）');
          trait.dataset.kind=element.id;
          trait.prepend(icon(iconForElement(element.id)));detail.append(trait);
        }
      }
      notes.append(detail);
      if(preview?.label) notes.append(node('p','chain',preview.label+' · 额外'+SCORE(preview)));
      const reaction=card&&reactionFor(card), react= reactionNote(reaction,true);
      if(react)notes.append(react);
      prompt.append(notes);
      const options=node('div','options');
      q.options.forEach((text,i)=>{
        const button=control('option',null,'answer',()=>move('answer',i),i);
        button.append(node('b','letter',String.fromCharCode(65+i)),node('span','definition',text));
        options.append(button);
      });
      prompt.append(options);
      container.append(prompt);
    }
    function paneTitle(container,text,back='返回战斗') {
      const header=node('div','turn');
      header.append(node('h2','turnTitle',text),control('reset',state?back:'返回图鉴','cancel',()=>{
        if(!state) document.getElementById('albumNav')?.click();
        else switchMode('');
      }));
      container.append(header);
    }
    function composer(container) {
      global.ChaiciTowerIntro?.setHero(root);
      paneTitle(container,'造句奥义');
      const foe=state.enemy, hero=state.player;
      const summary=node('div','spellStatus');
      summary.setAttribute('aria-label','当前战况');
      summary.append(
        node('span','spellStat',(state.enemies?'目标 '+slotMark(state.targetIndex):'')+foe.name+' '+Math.max(0,foe.hp)+'/'+foe.maxHp),
        node('span','spellStat','我方 '+hero.hp+'/'+hero.maxHp+(hero.block?' · 盾 '+hero.block:''))
      );
      container.append(summary);
      const opts={entries:state.entries,correctKeys:state.correctKeys};
      const bank=sentence.bank(opts), tokens=[];
      const line=node('div','line');
      const verdict=node('p','verdict');
      verdict.setAttribute('role','status');
      const cast=control('primary','施放奥义','cast',()=>{
        const result=sentence.evaluate(tokens,opts);
        if(result.ok) move('castUltimate',result);
      });
      const undo=control('minor','撤销','undo',()=>{tokens.pop();update();});
      const clear=control('reset','清空','clear',()=>{tokens.length=0;update();});
      function update() {
        const result=sentence.evaluate(tokens,opts);
        line.textContent=tokens.length?(result.ok?result.sentence:tokens.join(' ')):'按顺序选词…';
        line.dataset.ok=result.ok?'yes':'no';
        line.scrollTop=line.scrollHeight;
        const base=Math.min(32,result.damage||0),curse=Math.min(state.hex||0,base);
        const strike=base-curse+' 伤害';
        verdict.textContent=result.ok?result.label+' · '+tokens.length+' 词 · '+strike+(curse?'（蚀咒 −'+curse+'）':''):
          tokens.length?result.reason:'至少用一张自己的词卡，长句和复杂句威力更高。';
        cast.textContent=result.ok?'施放 · '+strike:'施放奥义';
        cast.disabled=!result.ok;
        undo.disabled=clear.disabled=!tokens.length;
        for(const b of bankPanel.querySelectorAll('.ccq-token')) b.disabled=tokens.length>=15;
        guide?.(tokens,result);
      }
      const actions=node('div','spellActions');
      actions.append(undo,clear,cast);
      const tray=node('div','spellTray');
      tray.append(line,verdict,actions);container.append(tray);
      const bankPanel=node('div','spellBank');
      bankPanel.setAttribute('role','group');
      bankPanel.setAttribute('aria-label','造句词库');
      container.append(bankPanel);
      function row(values,title,type) {
        const row=node('div','tokens'); row.dataset.kind=type;
        for(const w of values) {
          const token=control('token',w,'token',()=>{
            if(tokens.length<15){tokens.push(w);update();}
          },w);
          row.append(token);
        }
        if(values.length) bankPanel.append(node('h3','sub',title),row);
      }
      row(bank.words,'本层词卡','owned');
      row(bank.helpers,'辅助词 · 不消耗卡牌','helper');
      const guide=global.ChaiciTowerIntro?.composer(container,state,bank,cast,verdict,bankPanel);
      update();
    }
    function spireOutcome(container) {
      const current=global.TowerSpire.current(state.spire);
      const stop=state.phase==='stop',c=node('section','outcome ccq-spireOutcome');
      c.append(node('span','chapter',current.zoneName+' · '+state.stage+' / '+state.stages),
        node('h2','result',stop?current.name:'第 '+state.stage+' 层通过'));
      if(lastSpell||lastChain)c.append(node('strong','chain',lastSpell?'奥义 · '+lastSpell:lastChain));
      if(flavor==='hit'&&state.lastReaction){const nr=reactionNote(state.lastReaction);if(nr)c.append(nr);}
      const gains=state.lastStop;
      const payout=stop ? [gains?.heal?'生命 +'+gains.heal:'',gains?.coins?'金币 +'+gains.coins:'',gains?.shield?'下场开局护盾 +'+gains.shield:''].filter(Boolean).join(' · ') :
        '+'+state.enemy.coins+' 金币'+(state.recovered?' · 回复 '+state.recovered+' 生命':'');
      if(stop){
        c.append(node('p','hint',current.description),stat('heart',state.player.hp+' / '+state.player.maxHp+' 生命'));
      }
      if(payout)c.append(node('p','loot',payout));
      if(stop&&current.kind==='shop')c.append(control('primary','进入行商铺 · 买道具或强化','market',shop,null,'coin'));
      const journal=global.TowerLoreJournal?.prompt(state,getLore());
      if(journal)c.append(journal);
      if(state.bookmarkAvailable) {
        c.append(node('h3','sub','战利书签 · 选一枚'));
        const rewards=node('div','spireBookmarks');
        const buttons=[];
        const select=id=>{spireBookmark=id;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===id)))};
        for(const [id,name,description] of [
          ['edge','锋芒','本局每张词卡 +1 伤害，最多累计 +7'],
          ['spring','晨露','生命上限 +3（最多 60），立即回复 8 生命']
        ]) {
          const atLimit=(state._power||0)>=7&&id==='edge';
          const b=control('reward',null,'bookmark',()=>select(id),id);
          b.append(icon('star'),node('strong','choiceName',name),node('span','rewardText',atLimit?'已达伤害强化上限':description));
          b.disabled=atLimit;buttons.push(b);rewards.append(b);
        }
        select(spireBookmark||((state._power||0)>=7?'spring':'edge'));c.append(rewards);
      }
      c.append(control('minor','选下一站 ↓','mapJump',()=>{
        const map=body.querySelector('.spireAtlas h2');
        map?.focus({preventScroll:true});map?.scrollIntoView({block:'start'});
      }));
      container.append(c);
    }
    function openCodex(){
      const best=global.TowerBestiary;
      if(!best?.monsters?.length)return;
      const log=getMonsterLog();
      const seen=best.monsters.filter(m=>Object.hasOwn(log,m.id)).length;
      const d=node('dialog','loadout ccq-spireCodex');
      d.setAttribute('aria-label','怪物图鉴');
      const head=node('div','turn');
      head.append(node('h2','turnTitle','怪物图鉴 · '+seen+' / '+best.monsters.length),
        action('reset','关闭',()=>d.close()));
      const selector=node('select','codexZone');
      selector.setAttribute('aria-label','怪物图鉴区域');
      const zone=state?.spire?global.TowerSpire.current(state.spire).zone:0;
      for(let i=0;i<5;i++){
        const name=best.zones?.[i];
        const option=node('option',null,(typeof name==='string'?name:name?.name)||'区域 '+(i+1));
        option.value=i;selector.append(option);
      }
      selector.value=zone;
      const grid=node('div','codexGrid');
      function update(){
        grid.replaceChildren();
        const rows=best.monsters.filter(m=>m.zone===Number(selector.value));
        for(const m of rows) {
          const found=Object.hasOwn(log,m.id), card=node('article','codexCard');
          const art=node('span','codexArt');
          if(found){
            const svg=node('img');svg.setAttribute('alt','');svg.src=best.dataUri(m.id);art.append(svg);
          } else art.textContent='？';
          card.append(art,node('strong',null,found?m.name:'尚未遇见'),
            node('small',null,m.boss?'首领':m.elite?'精英':'普通'));
          if(found)card.append(node('p','hint',m.tip),node('small',null,log[m.id]>0?'已击败 '+log[m.id]+' 次':'已遇见'));
          grid.append(card);
        }
      }
      d.append(head,node('p','hint','遇到怪物后解锁资料。换条路走，可能碰见新的对手。'),selector,grid);
      selector.onchange=update;update();
      root.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
    }
    function spireMap(readonly=false){
      const atlas=node('div','spireMap');
      const view=global.TowerSpire.view(state.spire,m=>core.spireHp(state,m),readonly);
      global.TowerSpireUI?.mount(atlas,{...view,readonly},target=>move('advanceSpire',target.id)===true);
      return atlas;
    }
    function outcome(container) {
      const won=state.phase==='complete', lost=state.phase==='defeat', stats=state.stats;
      const outcome=node('div','outcome');
      const title=lost?'远征暂止':won?'登顶成功！':'第 '+state.stage+' 层通过';
      outcome.append(node('h2','result',title));
      if(lastSpell||lastChain) outcome.append(node('strong','chain',lastSpell?'奥义 · '+lastSpell:lastChain));
      if(flavor==='hit'&&state.lastReaction){const nr=reactionNote(state.lastReaction);if(nr)outcome.append(nr);}
      if(won||lost) {
        outcome.append(node('p','hint',lost?'生命耗尽，词卡和已得金币都还在。':'晨曦照亮了塔顶，词卡都回到了你的书里。'));
        const results=node('div','results');
        for(const [name,num] of [['金币','+'+stats.coins],['答对',stats.correct],['答错',stats.wrong],['联招',stats.combos],['奥义',stats.ultimates],...(state.reactionRules?[['反应',stats.reactions||0]]:[])]) {
          const col=node('span','resultCol',name);
          col.prepend(node('b','resultNum',num));results.append(col);
        }
        outcome.append(results);
        if(won){
          const journal=global.TowerLoreJournal?.prompt(state,getLore());
          if(journal)outcome.append(journal);
        }
        outcome.append(control('primary','再来一局','replay',()=>{
          if(state.spire)document.querySelector('header .brand').click();
          else {start(state.belt);focusPanel();}
        }),control('minor','去商店强化元素','market',shop));
      } else {
        const roads=node('div','fork');
        const label=node('h3','sub');
        const routes=state.routes;
        const mark=id=>{
          routeId=id;
          for(const n of roads.children) n.setAttribute('aria-pressed',String(n.dataset.value===id));
          label.textContent='02　选一枚书签，挑战'+routes.find(r=>r.id===id).name;
        };
        for(const r of routes) {
          const option=control('routeChoice',null,'route',()=>mark(r.id),r.id);
          const avatar=node('span','portrait');
          avatar.setAttribute('aria-hidden','true');
          avatar.innerHTML=foeArt(page()+1,r.id,'qPath'+roads.childElementCount);
          option.append(avatar,node('strong','choiceName',r.name),node('span','loot',r.hp+' 生命 · '+r.coins+' 金币'),
            node('span','rewardText',r.description));
          roads.append(option);
        }
        mark(routeId||routes[0].id);
        const payout=node('div','payout');
        payout.append(node('span','loot','+'+state.enemy.coins+' 金币 · 本局 '+stats.coins),
          control('tool','用金币强化','market',shop,null,'coin'));
        outcome.append(payout,node('h3','sub','01　选择下一条路'),roads,label);
        state.rewards.forEach((r,i)=>{
          const reward=control('reward',null,'advance',()=>move('advance',i,routeId),i);
          reward.append(icon('star'),node('strong','choiceName',r.label),node('span','rewardText',r.description));
          outcome.append(reward);
        });
      }
      container.append(outcome);
    }
    function empty() {
      const blank=node('div','empty');
      const world=scenery(1);
      const stars=node('span','chapter','序章  /  萤露林');
      world.append(stars);
      const note=node('div','intro');
      note.append(node('h2','emptyTitle','第一场战斗，从一包词卡开始'),
        node('p','hint',byKey.size>=5?'已收藏词组。前往抽卡页勾选「词组混入战斗」，或收集 5 张单词卡。':'集齐 5 张可出战的词卡即可进塔，难点和标星词优先。'),
        control('primary','去撕卡包','pack',goHome,null,'pouch'));
      const steps=node('div','steps');
      for(const [sign,head,desc] of [['book','加权出牌','标星优先，答对出招'],['spark','连出两张','元素反应，词义共鸣'],['peak','造句登顶','组合词句，释放奥义']]) {
        const step=node('div','step');
        const explanation=node('span','stepDesc');
        for(const phrase of desc.split('，')) explanation.append(node('span','phrase',phrase));
        step.append(icon(sign),node('b','stepTitle',head),explanation);steps.append(step);
      }
      blank.append(world,note,steps);
      body.replaceChildren(blank);
    }
    function render() {
      top();
      body.dataset.view='battle';
      if(!state){delete root.dataset.combat;empty();return;}
      const phase=mode==='sentence'?'sentence':state.phase;
      if(!mapOpen && phase!=='stop')root.dataset.combat=phase;
      else delete root.dataset.combat;
      const play=node('div','play');
      const nextRoute=state.spire&&['victory','stop'].includes(state.phase);
      if(nextRoute)spireOutcome(play);
      else if(mode==='sentence')composer(play);
      else if(state.phase==='turn')turn(play);
      else if(state.phase==='question')question(play);
      else outcome(play);
      if(nextRoute) {
        play.classList.add('spireRoutePanel');
        if(state.phase==='stop')body.replaceChildren(play,spireMap(false));
        else {
          const route=spireMap(false);
          if(fixedArena()){play.append(route);body.replaceChildren(scene(),play);}
          else body.replaceChildren(scene(),play,route);
        }
      } else {
        const stage=scene();
        body.replaceChildren(stage,play);
        const guide=stage.querySelector('.ccq-enemyGuide');
        if(guide && fixedArena() && phase!=='sentence')(play.querySelector('.ccq-workbench')||play).append(guide);
        if(state.spire && mapOpen)body.append(spireMap(true));
      }
    }
    // Never reconstruct missing owned cards from a run snapshot. If a save is
    // unrelated to the current collection or predates the tower rules, start clean.
    function validRun(s) {
      const has=k=>typeof k==='string'&&byKey.has(k)&&s._cards?.[k]?.card?.key===k;
      const current=s?.spire&&global.TowerSpire?.valid(s.spire)?global.TowerSpire.current(s.spire):null;
      const pathOK=s?.spire ? current?.stage===s.stage && s.stages===global.TowerSpire.view(s.spire).total &&
        (s.phase==='stop'?!current.monsterId&&s.lastStop?.id===current.id:global.TowerSpire.validFormation(s))
        : [1,2,3].includes(s?.stage)&&s.phase!=='stop';
      return !!(s?.tower && ['turn','question','victory','complete','defeat','stop'].includes(s.phase)
        && pathOK && (s.phase==='stop'||s.enemy?.intent) && s.player && s.stats
        && Array.isArray(s._meanings) && Array.isArray(s.correctKeys) && Array.isArray(s.routeHistory)
        && Array.isArray(s.entries) && s.entries.length>=5 && s.entries.length<=POOL_LIMIT
        && (s.elements===undefined || (Array.isArray(s.elements) && s.elements.length>0 && s.elements.length<=(s.randomPool?elements.size:3)
          && new Set(s.elements).size===s.elements.length && s.elements.every(id=>elements.has(id))
          && s.entries.every(e=>{
            const card=s._cards?.[e?.key]?.card;
            return s.elements.includes(card?.element||card?.kind)
              && (!s.reactionRules||paths.has(card?.path));
          })))
        && s.entries.every(e=>has(e?.key)) && Array.isArray(s.hand) && s.hand.every(e=>has(e?.key))
        && Array.isArray(s._draw) && s._draw.every(has) && Array.isArray(s._discard) && s._discard.every(has)
        && (s.phase!=='question'||(s.question?.options?.length&&has(s.question.key)))
        && (s.phase!=='victory'||(s.spire?s.stage<s.stages:(s.stage<3 && Array.isArray(s.routes) && s.routes.length &&
          Array.isArray(s.rewards) && s.rewards.length))));
    }
    function show() {
      byKey=new Map(getEntries().map(e=>[e.key,e]));
      let saved=loadRun();
      notice.textContent='';
      flavor=mode=lastChain=lastSpell=spireBookmark='';damage=0;mapOpen=false;handOffset=handTop=0;
      if(saved?.spire && saved.entries?.some(e=>isRetiredWord(e?.key))){
        let migrated;
        try { migrated=core.replaceRetired(saved,owned(),isRetiredWord,getElementLevels()); }
        catch { migrated=saved; }
        if(migrated===null){
          state=null;render();
          fail('先集齐可用的四六级词卡，再继续这份远征。原进度已保留。');
          return;
        }
        if(migrated!==saved&&validRun(migrated)){
          state=null;
          if(!commit(migrated)){render();fail('无法更新旧词卡，原远征存档未被覆盖。');return;}
          saved=migrated;
        }
      }
      if(saved?.spire && (!global.TowerStatus||!global.TowerSpireUI||!global.TowerSpire||!global.TowerBestiary?.monsters?.length||!validRun(saved))) {
        state=null;delete root.dataset.combat;top();body.replaceChildren();
        fail('暂时读不了这份远征存档，进度没有被覆盖。试着刷新页面，或从设置确认重开。');
        return;
      }
      const retired=!!(saved?.tower&&!saved.spire);
      state=retired?null:validRun(saved)?core.syncLevels(saved,saved.elements?getElementLevels():getLevels()):null;
      if(retired && owned().length>=5){
        start(saved.belt||readProfile().towerBelt);
        if(state?.spire)fail('旧三场已下线，从新版第 1 层出发。原词卡、道具、金币和学习进度均保留。');
        return;
      }
      if(!Array.isArray(state?.routes)||!state.routes.some(r=>r.id===routeId))routeId='';
      if(!state && owned().length>=5){start();return}
      render();
    }
    return Object.freeze({show,redraw:render});
  }
  global.ChaiciBattle=Object.freeze({mount});
})(window);
