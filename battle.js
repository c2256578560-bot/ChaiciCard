/* 拆词Card · 词卡远征. No dependencies beyond the local, pure battle engine.
 * All scenery and characters below were drawn specifically for this minigame.
 * No changes to the user's collection, study progress, pack count or wallet.
 */
(function (global) {
  'use strict';
  const stops = ['萤露林', '遗忘塔', '晨曦峰'];
  const signs = {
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
    n.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="' + signs[key] + '"/></svg>';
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
  function scenery(stage) {
    const field = node('div', 'field');
    field.setAttribute('aria-hidden','true');
    const idx = Math.max(1,Math.min(stage,3));
    // Background art is local and deterministic; no vocabulary text enters the SVG.
    const colors = [['#b9ffdc','#3dc7eb','#137eb8'],['#efcdff','#b789fc','#5731b3'],['#ffc885','#fa806e','#af366d']][idx-1];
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
    <svg class="ccq-foe" viewBox="0 0 260 160">
    <defs><linearGradient id="qBody${idx}" x2=".2" y2="1"><stop stop-color="${colors[0]}"/><stop offset=".53" stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[2]}"/></linearGradient></defs>
    ${monsters[idx-1]}</svg>`;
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
  function mount({root,getEntries,goHome,getFirstKeys}) {
    const core = global.ChaiciBattleCore;
    if (!core || !root || typeof getEntries !== 'function') throw new Error('词卡远征组件未就绪');
    root.classList.add('ccq');
    const heading = node('div','top');
    const home = action('back','‹  回到卡包',goHome);
    const title = node('h1','title','词卡远征');
    const progress = node('div','route');
    heading.append(home,title,progress);
    const body = node('div','body');
    root.replaceChildren(heading,body);
    let state=null, byKey=new Map(), flavor='', resetMode=false;
    const page = () => state && state.stage || 1;
    let message = '';
    function start() {
      const entries=getEntries();
      const owned = new Map(entries.map(e=>[e.key,e]));
      try {
        const firstKeys=typeof getFirstKeys==='function' ? getFirstKeys() : [...owned.keys()].slice(0,5);
        state = core.start(Array.from(owned.values()),{firstKeys, seed: Math.floor(Math.random()*4294967295)});
        byKey=owned;
        message='';
      } catch(err) {
        if (!(err instanceof RangeError)) throw err;
        state=null;
        message=owned.size<5?'收集 5 张不同的词卡就能出发。':'再收集几张不同释义的词卡就能出发。';
      }
      flavor='';
      resetMode=false;
      render();
    }
    function move(verb,param) {
      const prev=state;
      state=core[verb](prev,param);
      if (prev===state) return;
      flavor=verb==='answer' ? (state.lastAnswer?.correct?'hit':'miss') : verb==='endTurn'?'return':'';
      render();
      const active=body.querySelector('.ccq-prompt, .ccq-outcome, .ccq-turn');
      if (active) {
        active.focus({preventScroll:true});
        const r=active.getBoundingClientRect();
        if (r.top<0 || r.bottom>innerHeight) active.scrollIntoView({block:'nearest'});
      }
    }
    function scene() {
      const e=state.enemy,stage=page();
      const field=node('div','arena');
      field.dataset.stage=stage;
      field.dataset.action=flavor;
      const panel=node('div','enemy');
      const identity=node('div','identity');
      identity.append(node('strong','name',e.name),stat('heart',Math.max(0,e.hp)+' / '+e.maxHp));
      if (e.block>0) identity.append(stat('shield',e.block));
      panel.append(identity,health(e,e.name));
      const intent=node('div','intent', e.hp<=0?'已击败':'敌方意图 · '+e.intent.label);
      field.append(panel,scenery(stage),intent);
      const player=node('div','player');
      const row=node('div','identity');
      const p=state.player;
      row.append(node('strong','name','我方'),stat('heart',p.hp+' / '+p.maxHp),stat('shield','护盾 '+p.block));
      player.append(row, health(p,'我方'));
      const wrap=node('div','scene');
      wrap.append(field,player);
      return wrap;
    }
    function playCard(card) {
      const entry=byKey.get(card.key) || card;
      const button=action('word', null,()=>move('play',card.key));
      button.dataset.kind=card.kind;
      const head=node('span','wordtop');
      head.append(node('small','tier',card.tier?.id||entry.tier?.id||''),stat('bolt',card.cost));
      const tile=node('span','tile');
      if (typeof wordArt!=='undefined' && typeof wordArt.create==='function' && entry.meaning) {
        tile.append(wordArt.create(entry));
      } else {
        tile.append(icon(card.kind==='guard'?'shield':card.kind==='drain'?'heart':'spark'));
      }
      const word=node('strong','term',card.word||entry.word);
      word.lang=({cet4:'en',ja:'ja',fr:'fr',es:'es'})[entry.deck]||'';
      const values='伤 '+card.damage+(card.block?' · 盾 '+card.block:'')+(card.heal?' · 回 '+card.heal:'');
      const effects=node('span','effects',values);
      button.dataset.battleAction='play';
      button.dataset.value=card.key;
      button.append(head,tile,word,effects);
      button.setAttribute('aria-label',(card.word||entry.word)+'，'+card.label+'，'+values+'，消耗 '+card.cost+' 能量');
      button.disabled=card.cost>state.player.energy;
      button.title=button.disabled?'能量不足，结束回合后恢复':card.label;
      return button;
    }
    function turn(container) {
      const head=node('div','turn');
      head.tabIndex=-1;
      head.append(node('h2','turnTitle','第 '+state.turn+' 回合'),stat('bolt','能量 '+state.player.energy+' / '+state.player.maxEnergy));
      container.append(head);
      const hand=node('div','hand');
      state.hand.forEach(card=>hand.append(playCard(card)));
      const hasMoves=state.hand.some(card=>card.cost<=state.player.energy);
      const helper=node('p','hint',hasMoves?'点一张词卡，选对释义发动效果。':'本回合没有可用卡牌了，结束回合恢复能量。');
      const after=node('div','end');
      after.append(node('span','pile','抽牌堆 '+state.drawCount+' · 弃牌堆 '+state.discardCount),
        action(hasMoves?'minor':'primary','结束回合',()=>move('endTurn')));
      const status=node('div','feedback',flavor?state.feedback:'');
      status.setAttribute('role','status');
      if (flavor==='hit'||flavor==='miss') {
        status.dataset.kind=flavor;
        const a=state.lastAnswer;
        if (a && !a.correct && a.meaning && !status.textContent.includes(a.meaning)) {
          const meaning=node('span','correction',a.word+' · '+a.meaning);
          status.append(meaning);
        }
      }
      after.querySelector('button').dataset.battleAction='endTurn';
      if (flavor) container.append(status);
      else container.append(helper);
      container.append(hand,after);
    }
    function question(container) {
      const q=state.question;
      const stage=node('div','prompt');
      stage.tabIndex=-1;
      stage.append(node('p','eyebrow','选择正确释义'),node('h2','query',q.word));
      const options=node('div','options');
      q.options.forEach((text,i)=>{
        const button=action('option',null,()=>move('answer',i));
        button.dataset.battleAction='answer';button.dataset.value=String(i);
        button.append(node('b','letter',String.fromCharCode(65+i)),node('span','definition',text));
        options.append(button);
      });
      container.append(stage,options);
    }
    function outcome(container) {
      const won=state.phase==='complete', lost=state.phase==='defeat';
      const outcome=node('div','outcome');outcome.tabIndex=-1;
      const heading=lost?'再试一次？':won?'三关全通！':'第 '+state.stage+' 关通过';
      outcome.append(node('h2','result',heading),
        node('p','hint','击败 '+state.stats.kills+' 只怪物　答对 '+state.stats.correct+' 次　答错 '+state.stats.wrong+' 次'));
      if (won||lost) {
        outcome.append(node('p','summary',won?'你守住了这片词林。再来一局，试试其他词卡。':'卡片还在，换个出牌顺序再战。'),
          action('primary','再来一局',start), action('minor','去撕包',goHome));
      } else {
        outcome.append(node('p','summary','选一项奖励，前往'+stops[state.stage]+'。'));
        state.rewards.forEach((r,i)=>{
          const reward=action('reward',null,()=>move('advance',i));
          reward.dataset.battleAction='advance';reward.dataset.value=String(i);
          reward.append(icon('star'),node('strong','choiceName',r.label),node('span','rewardText',r.description));
          outcome.append(reward);
        });
      }
      container.append(outcome);
    }
    function render() {
      progress.replaceChildren();
      progress.setAttribute('aria-label','第 '+page()+' 关，共 3 关');
      for (let i=1;i<=3;i++) {
        const pin=node('span','pin',String(i));
        pin.dataset.mode=i<page()||state?.phase==='complete'?'done':i===page()?'current':'next';
        progress.append(pin);
      }
      if (!state) {
        const blank=node('div','empty');
        blank.append(scenery(1), node('h2','emptyTitle','带上你的词卡去打怪'),
          node('p','hint',message),action('primary','去撕一包',goHome));
        body.replaceChildren(blank);return;
      }
      const arena=scene();
      const play=node('div','play');
      const label=node('div','location');
      label.append(node('span','place',stops[page()-1]+'　/　第 '+page()+' 关'));
      if (state.phase==='turn') {
        const reset=action('reset','重新组队',()=>{resetMode=true;render();body.querySelector('.ccq-cancel').focus();});
        label.append(reset);
      }
      play.append(label);
      if(resetMode) {
        const ask=node('div','outcome');
        ask.append(node('h2','result','重新出发？'), node('p','summary','当前这局会结束。新一局会带上你最新收集的词卡，不消耗卡牌。'),
          action('primary','重新出发',start), action('cancel','继续本局',()=>{resetMode=false;render();body.querySelector('.ccq-reset')?.focus();}));
        play.replaceChildren(ask);
      } else if(state.phase==='turn') turn(play);
      else if(state.phase==='question') question(play);
      else outcome(play);
      body.replaceChildren(arena, play);
    }
    function show() {
      if (!state) start();
      else { flavor='';resetMode=false;render(); }
    }
    return {show};
  }
  global.ChaiciBattle = Object.freeze({mount});
})(window);
