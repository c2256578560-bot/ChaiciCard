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
  function scenery(stage, variant, enraged) {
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
${foeArt(idx,variant,'qBody'+idx)}`;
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
  const supplies = [
    ['potion','生命 +15','heart'], ['guard','护盾 +12','shield'], ['spark','能量 +1','bolt']
  ];
  const POOL_LIMIT=15, ELEMENT_LIMIT=3;
  const seals={
    strike:['fire','和冰、岩或风触发反应'], guard:['rock','和火触发熔铸'],
    boost:['light','和雷触发引辉'], haste:['wind','与火、冰触发反应'],
    drain:['water','与冰、雷触发反应'], link:['thunder','与水、光触发反应'],
    frost:['frost','搭配火、水触发反应']
  };
  const glyph={strike:'strike',guard:'shield',boost:'boost',haste:'haste',drain:'heart',link:'link'};
  const SCORE = c=>'伤 '+c.damage+(c.block?' · 盾 '+c.block:'')+(c.heal?' · 回 '+c.heal:'')+
    (c.boost?' · 蓄 +'+c.boost:'')+(c.refund?' · 能 +1':'');
  function mount({root,getEntries,goHome,getFirstKeys=()=>[],goMarket,goElementPack,
    getItems=()=>({}),getLevels=()=>({}),getElementLevels=()=>({}),
    getRecallWeights=()=>({}),loadRun=()=>null,saveRun=()=>true}) {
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
    let state=null, byKey=new Map(), flavor='', damage=0, mode='', routeId='', selection=[], latest=[];
    let lastSpell='', lastChain='';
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
      for(const info of paths.values()){
        const name=node('dt','pathName',info.name);name.dataset.path=info.id;
        list.append(name,node('dd','pathDescription',info.label));
      }
      guide.append(node('p','hint','元素决定能和谁反应，类型决定这张牌擅长什么。同一种元素可以有多种战斗类型。'),list);
      return guide;
    }
    const names=ids=>ids.map(id=>elements.get(id)?.name).filter(Boolean).join('·');
    const draftMode=()=>['deck','fresh','suggest'].includes(mode);
    const active=()=>state && !['complete','defeat'].includes(state.phase);
    const owned=()=>[...byKey.values()];
    const page=()=>state?.stage||1;
    const fromKeys=ks=>[...new Set(ks.filter(k=>byKey.has(k)).map(k=>core.elementOf(byKey.get(k))))];
    // The editor never stores an ordered list of words. Even a suggestion
    // from the album is a category preference, not a guaranteed first hand.
    const groups=new Map();
    const poolSize=ids=>ids.reduce((n,id)=>n+(groups.get(id)?.length||0),0);
    function recommend(preferred=[]) {
      const ids=[...new Set(preferred.filter(id=>groups.get(id)?.length))].slice(0,ELEMENT_LIMIT);
      const largest=[...groups.keys()].filter(id=>!ids.includes(id)&&groups.get(id).length)
        .sort((a,b)=>groups.get(b).length-groups.get(a).length);
      for(const id of largest) {
        if(ids.length===ELEMENT_LIMIT || poolSize(ids)>=5) break;
        ids.push(id);
      }
      return ids;
    }
    const sampling=()=>({weights:getRecallWeights(),elementLevels:getElementLevels()});
    const pos=e=>combos?.posLabel(e)||'';
    function focusPanel() {
      const p=body.querySelector('.ccq-play, .ccq-empty');
      if(!p) return;
      p.tabIndex=-1;
      p.focus({preventScroll:true});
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
      if(notice.getBoundingClientRect().top<0) notice.scrollIntoView({block:'nearest'});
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
    function start(chosen) {
      let next;
      try {
        next=core.start(owned(),{tower:true,elements:[...chosen],...sampling(),
          seed:Math.floor(Math.random()*4294967295)});
      } catch(err) {
        if(!(err instanceof RangeError)) throw err;
        if(!draftMode()) {
          selection=recommend(chosen);mode='deck';
          render();
        }
        fail(err.message);
        return;
      }
      if(!commit(next)) {
        if(!state && !draftMode()) { mode='deck';render(); }
        return;
      }
      mode=flavor=lastSpell=lastChain=routeId=''; damage=0;
      render();
    }
    function move(verb,...params) {
      const prev=state;
      if(verb==='advance' && prev.elements) params.push({entries:owned(),...sampling()});
      let next;
      if(verb==='answer')params.push(window.Heroes.stats());
      try { next=core[verb](prev,...params); }
      catch(err) {
        if(verb!=='advance' || !(err instanceof RangeError)) throw err;
        fail(err.message);return;
      }
      if(next===prev) {
        if(verb==='useItem') fail('现在用不了这件道具。');
        return;
      }
      const victory=['victory','complete'].includes(next.phase) && prev.phase!==next.phase;
      const coins=victory ? next.enemy.coins||0 : 0;
      const item=verb==='useItem'?params[0]:null;
      if(!commit(next,coins,item)) return;
      lastSpell=verb==='castUltimate'?params[0].sentence:'';
      lastChain=verb==='answer' && next.lastAnswer?.correct && next.lastCombo?.label ?
        prev.previous?.word+' + '+next.lastAnswer.word+' · '+next.lastCombo.label:'';
      flavor=verb==='answer'?(next.lastAnswer?.correct?'hit':'miss'):
        verb==='endTurn'?'return':verb==='castUltimate'?'spell':item?'item':'';
      damage=Math.max(0,prev.enemy.hp-state.enemy.hp);
      mode=routeId='';
      render();
      window.Heroes.perform(body.querySelector('.ccq-field'),verb==='answer'?next.previous:null,flavor);
      focusPanel();
    }
    function switchMode(next) {
      mode=next; flavor=lastSpell=lastChain=notice.textContent=''; damage=0;
      render(); focusPanel();
    }
    function selectElements() {
      selection=recommend(state?.elements||fromKeys(state.entries.map(e=>e.key)));
      switchMode('deck');
    }
    function top() {
      const title=node('h1','title','词塔远征');
      const tools=node('div','tools');
      tools.append(control('tool','撕包','pack',goHome,null,'pouch'),
        control('tool','强化','market',shop,null,'coin'));
      progress.replaceChildren();
      progress.setAttribute('aria-label','第 '+page()+' 层，共 3 层');
      for(let i=1;i<=3;i++) {
        const pin=node('span','pin',i===3?'首领':stops[i-1]);
        pin.prepend(icon(['flag','star','peak'][i-1]));
        pin.dataset.mode=i<page()||state?.phase==='complete'?'done':i===page()?'current':'next';
        progress.append(pin);
      }
      heading.replaceChildren(title,progress,tools);
    }
    function scene() {
      const e=state.enemy,stage=page();
      const field=node('div','arena');
      field.dataset.stage=stage;
      field.dataset.foe=e.id;
      field.dataset.action=flavor;
      const panel=node('div','enemy');
      const identity=node('div','identity');
      if(e.elite||e.boss) identity.append(node('span','rank',e.enraged?'狂暴':e.boss?'首领':'精英'));
      identity.append(node('strong','name',e.name),stat('heart',Math.max(0,e.hp)+' / '+e.maxHp));
      if(e.block>0) identity.append(stat('shield',e.block));
      panel.append(identity,health(e,e.name));
      const intent=node('div','intent', e.hp<=0?'已击败 · +'+(e.coins||0)+' 金币':'意图 · '+e.intent.label);
      intent.dataset.kind=e.intent.kind;
      const landscape=scenery(stage,e.id,e.enraged);
      if(flavor==='hit' && state.previous) {
        const burst=node('span','burst');burst.dataset.kind=state.previous.kind;
        if(state.lastReaction)burst.dataset.reaction='true';
        burst.append(icon(state.lastReaction?'spark':iconForElement(elementOfCard(state.previous)?.id)));
        landscape.append(burst);
      }
      if(damage) landscape.append(node('b','damage',(flavor==='spell'?'奥义 ':'')+'−'+damage));
      field.append(panel,landscape,intent);
      const player=node('div','player');
      const row=node('div','identity');
      const p=state.player;
      const hero=window.Heroes.stats();
      row.append(node('strong','name',hero.name+' Lv.'+hero.level),stat('heart',p.hp+' / '+p.maxHp),stat('shield','护盾 '+p.block));
      player.append(row,health(p,'我方'));
      const wrap=node('div','scene');
      wrap.append(field,player);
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
      b.dataset.kind=card.kind;
      const head=node('span','wordtop');
      const lv=card.level||0;
      head.append(node('small','tier',(card.tier?.id||'')+(lv?' +'+lv:'')),stat('bolt',card.cost));
      const tile=node('span','tile');
      if(typeof wordArt!=='undefined' && typeof wordArt.create==='function' && entry.meaning) {
        tile.append(wordArt.create(entry));
      } else tile.append(icon(card.kind==='guard'?'shield':card.kind==='drain'?'heart':'spark'));
      const word=node('strong','term',card.word||entry.word);
      word.lang=({cet4:'en',ja:'ja',fr:'fr',es:'es'})[entry.deck]||'';
      const skill=[pos(entry),card.label].filter(Boolean).join(' · ');
      const preview=state.previous && combos?.evaluate(state.previous,entry);
      const label=preview?.label?preview.label+'，额外'+SCORE(preview):'';
      const badge=node('small','skill',skill);
      badge.prepend(icon(glyph[card.kind]||'star'));
      b.append(head,tile,word,badge);
      const element=state.elements && elementOfCard(card);
      const path=state.reactionRules && pathOfCard(card);
      const reaction=reactionFor(card);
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
        identity.append(line);b.dataset.path=path.id;
      }
      if(identity.childElementCount)b.append(identity);
      b.append(node('span','effects',SCORE(card)));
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
    function consumables(container) {
      const inventory=getItems()||{};
      const bag=node('div','bag');
      for(const [id,txt,sign] of supplies) {
        const stock=Number(inventory[id])||0;
        if(stock<=0) continue;
        const b=control('flask',txt+' ×'+stock,'useItem',()=>move('useItem',id,stock),id,sign);
        b.disabled=(id==='potion' && state.player.hp>=state.player.maxHp)||
          (id==='guard' && core.forecast?.(state)?.guardUseful===false)||
          (id==='spark' && state.player.energy>=state.hand.reduce((n,c)=>n+c.cost,0));
        b.title=b.disabled?(id==='potion'?'生命已满':id==='guard'?'本回合不会受到伤害':'能量足够打出所有手牌'):'立即使用一件，'+txt;
        bag.append(b);
      }
      if(bag.childElementCount) container.append(bag);
    }
    function turn(container) {
      const head=node('div','turn');
      head.append(node('h2','turnTitle','第 '+state.turn+' 回合'),stat('bolt','能量 '+state.player.energy+' / '+state.player.maxEnergy));
      container.append(head);
      const hand=node('div','hand');
      state.hand.forEach(card=>hand.append(playCard(card)));
      const hasMoves=state.hand.some(card=>card.cost<=state.player.energy);
      if(flavor) feedback(container);
      else {
        const demo=state.stage===1 && state.turn===1 && ['read','books','learn'].every(k=>state.hand.some(c=>c.key===k));
        container.append(node('p','hint',demo?(state.reactionRules?'read 后接 books 可触发「熔铸」，还会搭配共鸣。':'read 后接 books 共鸣，接 learn 联击。'):
          hasMoves?'选一张词卡，答对释义发动技能。':'结束回合即可恢复能量、重新抽牌。'));
      }
      const after=node('div','end');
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
      if(state.previous) {
        const prev=byKey.get(state.previous.key)||state.previous;
        const desc=[prev.word,elementOfCard(state.previous)?.name,pos(prev)].filter(Boolean).join(' · ');
        container.append(node('div','prev','上张：'+desc+(hand.querySelector('[data-reaction]:enabled')?'　接闪光标签可反应':hand.querySelector('[data-combo]:enabled')?'　可接亮框词卡':'')+
          (state.boost?'　蓄势 +'+state.boost:'')));
      }
      // Fill the sixth slot in a five-card hand so the turn controls are
      // reachable without scrolling past an extra row on mobile.
      if(state.hand.length>=4) {
        hand.append(after);
        container.append(hand);
      } else container.append(hand,after);
      consumables(container);
      const rules=node('details','rules');
      rules.append(node('summary','pile','玩法与牌堆　·　抽牌 '+state.drawCount+'　弃牌 '+state.discardCount),
        node('p','hint',state.elements?'携带的是元素，不是固定词卡。每层从这些元素的已收集单词中抽取最多 15 词，到期、容易忘的词更常出现。每个词的特性已计入牌面数值。':'本局沿用原牌组，重新开局时可选元素。'),
        node('p','hint','右上角闪电是能量消耗。答错也会消耗能量，回合结束时敌人按意图行动，之后护盾清零并补满能量。'),
        node('p','hint','词性决定基础技能，元素决定可触发哪种反应，战斗类型再补强这张牌的伤害、护盾、反应或回复。三个标签各自独立。'),
        node('p','hint','同回合连续答对，词性相同或搭配合适可联技，相关词还会共鸣。亮框显示额外伤害，两种效果可叠加。'),
        node('p','hint','每层答对两次即可造句，奥义每层一次，不耗能量。在商店用金币强化整个元素或补充道具。'));
      if(state.reactionRules){
        rules.append(node('p','hint','战斗类型与元素分开：同一元素可以同时有输出、护盾、反应和回复的词卡。'));
        const guide=reactionGuide(state.elements);
        if(guide)container.append(guide);
        if(paths.size)container.append(pathGuide());
      } else if(state.elements)rules.append(node('p','hint','当前远征延用旧规则，新开一局即可体验战斗类型与元素反应。'));
      container.append(rules);
      const labelText=state.elements?'调整元素 · '+names(state.elements):'选择元素并重新开局';
      container.append(control('tool',labelText,'deck',selectElements,null,'deck'));
    }
    function question(container) {
      const q=state.question;
      const prompt=node('div','prompt');
      const card=state.hand.find(c=>c.key===q.key);
      const preview=state.previous&&combos?.evaluate(state.previous,byKey.get(q.key));
      prompt.append(node('p','eyebrow','选择正确释义　·　能量 −'+(card?.cost||0)),node('h2','query',q.word));
      if(card) {
        const summary=node('div','castInfo',[pos(card),card.label,SCORE(card)].filter(Boolean).join(' · '));
        summary.dataset.kind=card.kind;
        summary.prepend(icon(glyph[card.kind]||'star'));prompt.append(summary);
        const element=state.elements && elementOfCard(card);
        const path=state.reactionRules && pathOfCard(card);
        if(path){
          const role=node('p','questionPath',path.name+' · '+(path.label||'战斗类型'));
          role.dataset.path=path.id;prompt.append(role);
        }
        if(element && card.trait) {
          summary.dataset.element=element.id;
          const trait=node('p','trait',element.name+' · '+card.trait.name+'　'+card.trait.effect+'（已计入）');
          trait.dataset.kind=element.id;
          trait.prepend(icon(iconForElement(element.id)));prompt.append(trait);
        }
      }
      if(preview?.label) prompt.append(node('p','chain',preview.label+' · 额外'+SCORE(preview)));
      const reaction=card&&reactionFor(card), react= reactionNote(reaction,true);
      if(react)prompt.append(react);
      const options=node('div','options');
      q.options.forEach((text,i)=>{
        const button=control('option',null,'answer',()=>move('answer',i),i);
        button.append(node('b','letter',String.fromCharCode(65+i)),node('span','definition',text));
        options.append(button);
      });
      container.append(prompt,options);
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
      paneTitle(container,'造句奥义');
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
        verdict.textContent=result.ok?result.label+' · '+tokens.length+' 词 · '+result.damage+' 伤害':
          tokens.length?result.reason:'至少用一张自己的词卡，长句和复杂句威力更高。';
        cast.textContent=result.ok?'施放 · '+result.damage+' 伤害':'施放奥义';
        cast.disabled=!result.ok;
        undo.disabled=clear.disabled=!tokens.length;
        for(const b of container.querySelectorAll('.ccq-token')) b.disabled=tokens.length>=15;
      }
      const actions=node('div','spellActions');
      actions.append(undo,clear,cast);
      const tray=node('div','spellTray');
      tray.append(line,verdict,actions);container.append(tray);
      function row(values,title,type) {
        const row=node('div','tokens'); row.dataset.kind=type;
        for(const w of values) {
          const token=control('token',w,'token',()=>{
            if(tokens.length<15){tokens.push(w);update();}
          },w);
          row.append(token);
        }
        if(values.length) container.append(node('h3','sub',title),row);
      }
      row(bank.words,'本层词卡','owned');
      row(bank.helpers,'辅助词 · 不消耗卡牌','helper');
      const examples=node('details','examples');
      const hints=bank.examples.slice(0,4);
      examples.append(node('summary','pile','参考句式 · '+hints.length));
      for(const ex of hints) {
        const example=node('div','example');
        example.append(node('strong','exampleText',ex.sentence),node('span','price',ex.damage+' 伤害'));
        examples.append(example);
      }
      if(hints.length) {
        examples.open=true;
        container.append(examples);
      }
      update();
    }
    function elementPanel(container) {
      const header=node('div','turn');
      const title=mode==='suggest'?'推荐元素':mode==='fresh'?'新包元素':'选择元素';
      header.append(node('h2','turnTitle',title));
      if(state || mode==='suggest') {
        header.append(control('reset',active()?'继续本局':state?'返回':'返回图鉴','cancel',()=>{
          if(state) switchMode('');
          else document.getElementById('albumNav')?.click();
        }));
      }
      const intro=node('p','hint','选 1–3 种元素，合计至少 5 词。每层从已收集的词中抽取最多 15 个，到期、容易忘的词更常出现。');
      const list=node('div','elementGrid');
      list.setAttribute('role','group');list.setAttribute('aria-label','可携带的元素');
      const levels=getElementLevels()||{};
      for(const {id,name,label} of elements.values()) {
        const words=groups.get(id), sample=words[0];
        const unlock=!words.length && !!goElementPack;
        const option=control('element',null,unlock?'elementPack':'toggle',()=>{
          if(unlock) return goElementPack(id);
          if(selection.includes(id)) selection=selection.filter(selected=>selected!==id);
          else if(selection.length<ELEMENT_LIMIT && words.length) selection.push(id);
          update();
        },id);
        option.dataset.kind=option.dataset.element=id;
        const [sign,role]=seals[id]||['star',label||'元素词卡'];
        const seal=node('span','seal');seal.append(icon(sign));
        const nameplate=node('strong','elementName',name+'元素');
        const rank=levels[id]?' +'+levels[id]:'';
        const qty=node('small','elementQty',words.length?words.length+' 词'+rank:'未收集');
        const skill=node('span','elementRole',role);
        option.append(seal,nameplate,qty,skill);
        if(sample) {
          const clue=core.traitOf(sample);
          const example=node('span','sample');
          const path=pathOfCard(core.preview(sample));
          example.append(node('b','sampleWord',sample.word),node('span','sampleTrait',path?.name||clue.name));
          example.title=sample.word+' · '+clue.name+' · '+clue.effect;
          option.append(example);
        } else {
          option.dataset.locked='true';
          const more=node('span','sample',unlock?'去撕'+name+'系包 ↗':'请先撕包收集');
          option.append(more);
        }
        list.append(option);
      }
      const controls=node('div','deckTools');
      const clear=control('reset','清空','clear',()=>{selection=[];update();});
      controls.append(control('reset','推荐搭配','shuffle',()=>{
        selection=recommend(['strike','guard']);
        if(poolSize(selection)<5) selection=recommend();
        update();
      }));
      if(latest.length) controls.append(control('reset','最近一包','latest',()=>{selection=recommend(fromKeys(latest));update();}));
      controls.append(clear);
      const summary=node('div','summaryBox');
      const info=node('div','summaryText');info.setAttribute('role','status');
      const count=node('strong','count'), tip=node('span','draftTip');
      const submit=control('primary',active()?'确认重开':'开始远征','start',()=>{
        start(selection);focusPanel();
      },null,'peak');
      info.append(count,tip);summary.append(info,submit);
      let guide;
      function update() {
        const wasOpen=guide?.open;
        if(guide)guide.remove();
        guide=reactionGuide(selection);
        if(guide){guide.open=!!wasOpen;container.append(guide);}
        const n=poolSize(selection), max=selection.length===ELEMENT_LIMIT;
        count.textContent=selection.length+' / '+ELEMENT_LIMIT+' 元素 · '+n+' 词';
        tip.textContent=n<5?(poolSize(recommend())<5?'请再撕一包收集词卡':max?'先取消一项，再换更多词的元素':'还需 '+(5-n)+' 词，点选上方元素'):
          max?'已选满 · 取消一项可替换':'每层抽取 '+Math.min(POOL_LIMIT,n)+' 词';
        submit.disabled=n<5;
        clear.disabled=!selection.length;
        for(const btn of list.children) {
          const id=btn.dataset.element, selected=selection.includes(id);
          if(btn.dataset.battleAction==='elementPack') continue;
          btn.setAttribute('aria-pressed',String(selected));
          btn.disabled=!groups.get(id).length||(!selected&&max);
        }
      }
      container.append(header,intro,list,controls);
      if(active()) container.append(node('p','draftCaution',
        (!state.reactionRules?'可以返回继续本局。':'')+'确认重开才会结束本局，已得金币保留。'));
      container.append(summary);
      if(paths.size)container.append(pathGuide());
      if(goElementPack) {
        const packs=node('details','packList');
        const links=node('div','packLinks');
        for(const {id,name} of elements.values()) {
          const link=control('packLink',name+'系包','elementPack',()=>goElementPack(id),id,iconForElement(id));
          link.dataset.kind=id;links.append(link);
        }
        packs.append(node('summary','pile','定向补词 · 去选元素包'),links);
        container.append(packs);
      }
      update();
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
        outcome.append(results,control('primary','再来一局','replay',()=>{
          if(state.elements) { start(state.elements);focusPanel(); }
          else selectElements();
        }),control('minor','去商店强化元素','market',shop),control('reset','更换元素','deck',selectElements));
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
        node('p','hint','先撕开一包，收集 5 张不同的词卡。'),
        control('primary','去撕卡包','pack',goHome,null,'pouch'));
      const steps=node('div','steps');
      for(const [sign,head,desc] of [['book','携带元素','每层换词，答对出招'],['spark','连出两张','元素反应，词义共鸣'],['peak','造句登顶','组合词句，释放奥义']]) {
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
      body.dataset.view=draftMode()?'draft':'battle';
      if(!state && !draftMode()) { empty();return; }
      const play=node('div','play');
      if(draftMode()) elementPanel(play);
      else if(mode==='sentence') composer(play);
      else if(state.phase==='turn') turn(play);
      else if(state.phase==='question') question(play);
      else outcome(play);
      if(state) body.replaceChildren(scene(),play);
      else {
        // Album → first draft: don't write a placeholder run before consent.
        const preview=node('div','scene');
        const arena=node('div','arena');arena.append(scenery(1));
        preview.append(arena,node('div','player','萤露林 · 携带元素，挑战墨滴怪'));
        body.replaceChildren(preview,play);
      }
    }
    // Never reconstruct missing owned cards from a run snapshot. If a save is
    // unrelated to the current collection or predates the tower rules, start clean.
    function validRun(s) {
      const has=k=>typeof k==='string'&&byKey.has(k)&&s._cards?.[k]?.card?.key===k;
      return !!(s?.tower && ['turn','question','victory','complete','defeat'].includes(s.phase)
        && [1,2,3].includes(s.stage) && s.enemy?.intent && s.player && s.stats
        && Array.isArray(s._meanings) && Array.isArray(s.correctKeys) && Array.isArray(s.routeHistory)
        && Array.isArray(s.entries) && s.entries.length>=5 && s.entries.length<=POOL_LIMIT
        && (s.elements===undefined || (Array.isArray(s.elements) && s.elements.length>0 && s.elements.length<=ELEMENT_LIMIT
          && new Set(s.elements).size===s.elements.length && s.elements.every(id=>elements.has(id))
          && s.entries.every(e=>{
            const card=s._cards?.[e?.key]?.card;
            return s.elements.includes(card?.element||card?.kind)
              && (!s.reactionRules||paths.has(card?.path));
          })))
        && s.entries.every(e=>has(e?.key)) && Array.isArray(s.hand) && s.hand.every(e=>has(e?.key))
        && Array.isArray(s._draw) && s._draw.every(has) && Array.isArray(s._discard) && s._discard.every(has)
        && (s.phase!=='question'||(s.question?.options?.length&&has(s.question.key)))
        && (s.phase!=='victory'||(s.stage<3 && Array.isArray(s.routes) && s.routes.length &&
          Array.isArray(s.rewards) && s.rewards.length)));
    }
    function show(options={}) {
      byKey=new Map(getEntries().map(e=>[e.key,e]));
      for(const id of elements.keys()) groups.set(id,[]);
      for(const e of byKey.values()) groups.get(core.elementOf(e)).push(e);
      const saved=loadRun();
      state=validRun(saved)?core.syncLevels(saved,saved.elements?getElementLevels():getLevels()):null;
      const newKeys=getFirstKeys();
      latest=[...new Set(Array.isArray(newKeys)?newKeys:[])].filter(k=>byKey.has(k));
      notice.textContent='';
      flavor=mode=lastChain=lastSpell=''; damage=0;
      if(!Array.isArray(state?.routes)||!state.routes.some(r=>r.id===routeId)) routeId='';
      const suggested=Array.isArray(options?.suggestedElements)?options.suggestedElements.filter(id=>groups.get(id)?.length):
        Array.isArray(options?.suggestedKeys)?fromKeys(options.suggestedKeys):[];
      if(suggested.length) {
        selection=recommend(suggested);
        mode='suggest';
      } else if(!state && byKey.size>=5) {
        // One starter pack has only one viable combination. Introduce the
        // picker as soon as there is a choice; never overwrite a live run.
        selection=recommend(latest.length?fromKeys(latest):['strike','guard']);
        if(poolSize(selection)<5) selection=recommend();
        if(byKey.size===5 && poolSize(selection)===5) { start(selection);return; }
        mode='deck';
      } else if(state && options?.fromPack && latest.length) {
        selection=recommend(fromKeys(latest));mode='fresh';
      }
      render();
    }
    return Object.freeze({show,redraw:render});
  }
  global.ChaiciBattle=Object.freeze({mount});
})(window);
