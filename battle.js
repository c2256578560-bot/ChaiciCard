/* 拆词Card · 词塔远征. The app owns the collection, inventory and save slot.
   Each successful transition is committed through one wallet + run callback.
   Original SVG scenery: no network requests or dynamic text in the artwork. */
(function (global) {
  'use strict';
  const stops = ['萤露林', '遗忘塔', '晨曦峰'];
  const signs = {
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
  const LANG = {cet4:'四级',ja:'日语',fr:'法语',es:'西语'};
  const DECK_LIMIT=15;
  const glyph={strike:'strike',guard:'shield',boost:'boost',haste:'haste',drain:'heart',link:'link'};
  const SCORE = c=>'伤 '+c.damage+(c.block?' · 盾 '+c.block:'')+(c.heal?' · 回 '+c.heal:'')+
    (c.boost?' · 蓄 +'+c.boost:'')+(c.refund?' · 能 +1':'');
  function mount({root,getEntries,goHome,getFirstKeys=()=>[],goMarket,
    getItems=()=>({}),getLevels=()=>({}),loadRun=()=>null,saveRun=()=>true}) {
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
    let state=null, byKey=new Map(), flavor='', damage=0, mode='', error='', routeId='', selection=[], latest=[];
    let lastSpell='', lastChain='';
    const level=k=>Number(getLevels()?.[k])||0;
    const active=()=>state && !['complete','defeat'].includes(state.phase);
    const owned=()=>[...byKey.values()];
    const page=()=>state?.stage||1;
    const keys=()=>state?.entries?.map(e=>e.key)||Object.keys(state?._cards||{});
    const firstDeck=()=>[...new Set([...latest,...byKey.keys()])].slice(0,DECK_LIMIT);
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
    function start(chosen=firstDeck()) {
      const team=[...new Set(chosen)].map(k=>byKey.get(k)).filter(Boolean).slice(0,DECK_LIMIT);
      if(team.length<5) {
        if(state) return fail('请先选够 5 张不同的词卡。');
        error='先撕开一包，收集 5 张不同的词卡。';
        render(); return;
      }
      let next;
      try {
        next=core.start(team,{tower:true,levels:getLevels(),firstKeys:team.slice(0,5).map(e=>e.key),
          seed:Math.floor(Math.random()*4294967295)});
      } catch(err) {
        if(!(err instanceof RangeError)) throw err;
        if(state||mode==='suggest') return fail(err.message);
        error=err.message; render(); return;
      }
      if(!commit(next)) { if(!state) render(); return; }
      mode=flavor=error=lastSpell=lastChain=routeId=''; damage=0;
      render();
    }
    function move(verb,...params) {
      const prev=state;
      const next=core[verb](prev,...params);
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
      focusPanel();
    }
    function switchMode(next) {
      mode=next; flavor=lastSpell=lastChain=''; damage=0;
      render(); focusPanel();
    }
    function selectDeck(fresh=false) {
      selection=fresh?firstDeck():keys();
      switchMode(fresh?'fresh':'deck');
    }
    function top() {
      const title=node('h1','title','词塔远征');
      const tools=node('div','tools');
      if(state && state.phase!=='question') {
        tools.append(control('tool','牌组 '+keys().length,'deck',()=>selectDeck(),null,'deck'));
      }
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
        burst.append(icon(glyph[state.previous.kind]||'spark'));
        landscape.append(burst);
      }
      if(damage) landscape.append(node('b','damage',(flavor==='spell'?'奥义 ':'')+'−'+damage));
      field.append(panel,landscape,intent);
      const player=node('div','player');
      const row=node('div','identity');
      const p=state.player;
      row.append(node('strong','name','我方'),stat('heart',p.hp+' / '+p.maxHp),stat('shield','护盾 '+p.block));
      player.append(row,health(p,'我方'));
      const wrap=node('div','scene');
      wrap.append(field,player);
      if(e.tip && (e.elite||e.boss) && e.hp>0) wrap.append(node('p','intel',e.tip));
      return wrap;
    }
    function playCard(card) {
      const entry=byKey.get(card.key)||card;
      const b=control('word',null,'play',()=>move('play',card.key),card.key);
      b.dataset.kind=card.kind;
      const head=node('span','wordtop');
      const lv=level(card.key);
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
      b.append(head,tile,word,badge,node('span','effects',SCORE(card)));
      if(label) {
        const bonus=node('span','comboTag',(preview.resonance?'共鸣':'联技')+' +'+preview.damage);
        b.dataset.combo=preview.resonance?'resonance':'joint';
        head.firstChild.replaceWith(bonus);
      }
      const accessible=[card.word,lv?'强化 '+lv+' 级':'',skill,SCORE(card),'消耗 '+card.cost+' 能量',
        card.boost?'本回合下次答对伤害提高':'',card.refund?'本回合首次疾风返还能量':'',label].filter(Boolean).join('，');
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
          (id==='spark' && state.player.energy>=state.hand.reduce((n,c)=>n+c.cost,0));
        b.title=b.disabled?(id==='potion'?'生命已满':'能量足够打出所有手牌'):'立即使用一件，'+txt;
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
        container.append(node('p','hint',demo?'read 后接 books 共鸣，接 learn 联击。':
          hasMoves?'选一张词卡，答对释义发动技能。':'结束回合即可恢复能量、重新抽牌。'));
      }
      const after=node('div','end');
      const label=state.ultimateUsed?'本层已施放':state.ultimateReady?'造句奥义':'奥义 '+(state.ultimateCharge||0)+'/2';
      const ultimate=control('ultimate',label,'ultimate',()=>switchMode('sentence'),null,'spark');
      ultimate.disabled=!state.ultimateReady||state.ultimateUsed;
      ultimate.title=state.ultimateUsed?'下一层重置':state.ultimateReady?'用词卡造句，无需能量':'本层答对两次解锁';
      after.append(ultimate,control(hasMoves?'minor':'primary','结束回合','endTurn',()=>move('endTurn')));
      if(state.previous) {
        const prev=byKey.get(state.previous.key)||state.previous;
        const desc=[prev.word,pos(prev)].filter(Boolean).join(' · ');
        container.append(node('div','prev','上张：'+desc+(hand.querySelector('[data-combo]:enabled')?'　可接亮框词卡':'')+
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
        node('p','hint','右上角闪电是能量消耗。答错也会消耗能量，回合结束时敌人按意图行动，之后护盾清零并补满能量。'),
        node('p','hint','词卡按主要词性定技能：动词突击，名词和数词加盾，形容词给本回合下一张答对的牌加伤。副词每回合首次答对返还 1 能量，汲取会回血，协力同时回血加盾。'),
        node('p','hint','同回合连续答对，词性相同或搭配合适可联技，相关词还会共鸣。亮框显示额外伤害，两种效果可叠加。'),
        node('p','hint','每层答对两次即可造句，奥义每层一次，不耗能量。在商店用金币永久强化词卡或补充道具。'));
      container.append(rules);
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
      }
      if(preview?.label) prompt.append(node('p','chain',preview.label+' · 额外'+SCORE(preview)));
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
      row(bank.words,'牌组词卡','owned');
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
    function deckPanel(container) {
      paneTitle(container,mode==='fresh'?'带新卡出战？':mode==='suggest'?'组合已排进首手':'编辑牌组',active()?'继续本局':'返回');
      const intro=node('p','hint',mode==='fresh'?'本包词卡已排在最前面。换牌开局会结束本局，已得金币保留。':
        '选 5–15 张已收集的词卡，前 5 张先上手。'+(active()?'重新开局会结束本局。':''));
      const selected=node('div','selection');
      const tools=node('div','deckTools');
      const count=node('strong','count');
      const submit=control('primary',active()?'重开本局':'开始远征','start',()=>{
        start(selection);focusPanel();
      });
      const clear=control('reset','清空','clear',()=>{selection=[];update();});
      const latestButton=control('reset','最近抽到','latest',()=>{selection=latest.slice(0,5);update();});
      const random=control('reset','随机 10 张','shuffle',()=>{
        const all=[...byKey.keys()];
        for(let i=all.length-1;i>0;i--) {
          const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]];
        }
        selection=all.slice(0,10);update();
      });
      if(byKey.size<=10) random.textContent='打乱顺序';
      tools.append(count,submit);
      const controls=node('div','deckTools');
      controls.append(clear,random);
      if(latest.length>=5) controls.append(latestButton);
      const search=node('input','search');
      search.type='search';search.placeholder='搜索已拥有的单词或释义';
      search.setAttribute('aria-label',search.placeholder);
      const list=node('div','deckList');
      const pager=node('div','deckTools');
      let offset=0;
      const size=8;
      const prev=action('reset','上一页',()=>{offset=Math.max(0,offset-size);update();});
      const next=action('reset','下一页',()=>{offset+=size;update();});
      const pageNum=node('span','count');
      pager.append(prev,pageNum,next);
      function toggle(key) {
        const fromList=document.activeElement?.classList.contains('ccq-deckEntry');
        if(selection.includes(key)) selection=selection.filter(k=>k!==key);
        else if(selection.length<DECK_LIMIT) selection.push(key);
        update();
        if(fromList) [...list.children].find(n=>n.dataset.value===key)?.focus({preventScroll:true});
      }
      function update() {
        count.textContent='上阵 '+selection.length+' / '+DECK_LIMIT;
        submit.disabled=selection.length<5;
        clear.disabled=selection.length===0;
        selected.replaceChildren();
        for(const key of selection) {
          const n=control('selected',byKey.get(key).word+' ×','remove',()=>toggle(key),key);
          n.dataset.first=String(selection.indexOf(key)<5);
          n.title='移出牌组'; selected.append(n);
        }
        const q=search.value.trim().toLowerCase();
        const results=owned().filter(e=>!q||(e.word+' '+e.meaning).toLowerCase().includes(q));
        list.replaceChildren();
        for(const e of results.slice(offset,offset+size)) {
          const key=e.key;
          const added=selection.includes(key);
          const badge=level(key);
          const option=control('deckEntry',null,'toggle',()=>toggle(key),key);
          option.setAttribute('aria-pressed',String(added));
          option.disabled=!added && selection.length===DECK_LIMIT;
          const skill=core.preview(e,badge);
          const abbr=node('strong','abbr',e.word+(badge?' +'+badge:''));
          abbr.prepend(icon(glyph[skill.kind]||'star'));option.dataset.kind=skill.kind;
          option.append(abbr,node('small','meta',[pos(e)||LANG[e.deck],skill.label,added?'已选':'添加'].filter(Boolean).join(' · ')),
            node('span','deckEffect',SCORE(skill)));
          option.title=e.meaning;list.append(option);
        }
        if(!results.length) list.append(node('p','hint','没有找到已收藏的词卡。'));
        pager.hidden=results.length<=size;
        prev.disabled=offset===0;next.disabled=offset+size>=results.length;
        pageNum.textContent=(1+Math.floor(offset/size))+' / '+Math.ceil(results.length/size);
      }
      search.addEventListener('input',()=>{offset=0;update();});
      container.append(intro,tools,selected,controls,search,list,pager); update();
    }
    function outcome(container) {
      const won=state.phase==='complete', lost=state.phase==='defeat', stats=state.stats;
      const outcome=node('div','outcome');
      const title=lost?'远征暂止':won?'登顶成功！':'第 '+state.stage+' 层通过';
      outcome.append(node('h2','result',title));
      if(lastSpell||lastChain) outcome.append(node('strong','chain',lastSpell?'奥义 · '+lastSpell:lastChain));
      if(won||lost) {
        outcome.append(node('p','hint',lost?'生命耗尽，词卡和已得金币都还在。':'晨曦照亮了塔顶，词卡都回到了你的书里。'));
        const results=node('div','results');
        for(const [name,num] of [['金币','+'+stats.coins],['答对',stats.correct],['答错',stats.wrong],['联招',stats.combos],['奥义',stats.ultimates]]) {
          const col=node('span','resultCol',name);
          col.prepend(node('b','resultNum',num));results.append(col);
        }
        outcome.append(results,control('primary','再来一局','replay',()=>{start(keys());focusPanel();}),
          control('minor','去商店强化词卡','market',shop),control('reset','组一套新牌','deck',()=>selectDeck()));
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
        node('p','hint',error||'先撕开一包，收集 5 张不同的词卡。'),
        control('primary','去撕卡包','pack',goHome,null,'pouch'));
      const steps=node('div','steps');
      for(const [sign,head,desc] of [['book','选词出招','答对释义，发动技能'],['spark','连出两张','同类联击，关联共鸣'],['peak','造句登顶','组合词句，释放奥义']]) {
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
      if(!state && mode!=='suggest') { empty();return; }
      const play=node('div','play');
      if(mode==='deck'||mode==='fresh'||mode==='suggest') deckPanel(play);
      else if(mode==='sentence') composer(play);
      else if(state.phase==='turn') turn(play);
      else if(state.phase==='question') question(play);
      else outcome(play);
      if(state) body.replaceChildren(scene(),play);
      else {
        // Album → first draft: don't write a placeholder run before consent.
        const preview=node('div','scene');
        const arena=node('div','arena');arena.append(scenery(1));
        preview.append(arena,node('div','player','萤露林 · 用你的词卡挑战墨滴怪'));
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
        && Array.isArray(s.entries) && s.entries.length>=5 && s.entries.length<=DECK_LIMIT
        && s.entries.every(e=>has(e?.key)) && Array.isArray(s.hand) && s.hand.every(e=>has(e?.key))
        && Array.isArray(s._draw) && s._draw.every(has) && Array.isArray(s._discard) && s._discard.every(has)
        && (s.phase!=='question'||(s.question?.options?.length&&has(s.question.key)))
        && (s.phase!=='victory'||(s.stage<3 && Array.isArray(s.routes) && s.routes.length &&
          Array.isArray(s.rewards) && s.rewards.length)));
    }
    function show(options={}) {
      byKey=new Map(getEntries().map(e=>[e.key,e]));
      const saved=loadRun();
      state=validRun(saved)?core.syncLevels(saved,getLevels()):null;
      const newKeys=getFirstKeys();
      latest=[...new Set(Array.isArray(newKeys)?newKeys:[])].filter(k=>byKey.has(k));
      notice.textContent='';
      flavor=mode=error=lastChain=lastSpell=''; damage=0;
      if(!Array.isArray(state?.routes)||!state.routes.some(r=>r.id===routeId)) routeId='';
      const suggested=Array.isArray(options?.suggestedKeys) ?
        [...new Set(options.suggestedKeys.filter(k=>byKey.has(k)))] : [];
      if(!state && (!suggested.length||byKey.size<5)) { start();return; }
      if(suggested.length) {
        selection=[...new Set([...suggested,...keys(),...firstDeck()])].slice(0,Math.min(DECK_LIMIT,Math.max(5,keys().length,suggested.length)));
        mode='suggest';
      } else if(options?.fromPack && latest.length) {
        if(!active()) { start();return; }
        selection=firstDeck();mode='fresh';
      }
      render();
    }
    return Object.freeze({show});
  }
  global.ChaiciBattle=Object.freeze({mount});
})(window);
