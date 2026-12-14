/* 拆词 · 星灯自习室. Keep the existing spelling queue, daily goals and save
   rules. Only the selected page of the player's notebook needs artwork. */
(function (host) {
  'use strict';
  const modes={wrong:'错词本',due:'待复习',learning:'正在学',learned:'已学过'};
  const tips={
    wrong:'战斗或拼写出错时，言印会受损。独立拼对，即可修复并移出错词本。',
    due:'错词优先。新词次日到期，独立拼对后按 1、3、7、14 天复习。',
    learning:'抽到但还没有拼对的词。当天首次拼对每个词可得 5 金币。',
    learned:'这里收录你拼对过的词。再次出错的词也会回到错词本。'
  };
  const icons={
    wrong:'M5 3H19V21L12 17L5 21ZM12 7V11M12 14V14.1',
    due:'M4 7A9 9 0 1 1 3 15M4 3V8H9M12 7V12L16 14',
    learning:'M2 5Q7 3 12 6Q17 3 22 5V19Q16 17 12 20Q7 17 2 19ZM12 6V20',
    learned:'M5 12L10 17L20 6M21 12A9 9 0 1 1 15 3.5'
  };
  const pageSize=6;
  let mode='wrong', page=0, pools={}, mounted=false, session=null;
  const core=host.ChaiciBattleCore;
  const elements=core?.elementOf && Array.isArray(core.elements) ? core.elements : [];
  const elementId=e=>elements.length ? core.elementOf(e) : '';
  function node(tag,cls,text) {
    const el=document.createElement(tag);
    if (cls) el.className='ts-'+cls;
    if (text!=null) el.textContent=text;
    return el;
  }
  const hist=e=>profile.history[e.key] || {};
  const misses=e=>Math.max(0,Number(hist(e).misses)||0);
  const battles=e=>Math.max(0,Number(hist(e).battleMisses)||0);
  const fromSpelling=e=>misses(e)>battles(e) || !battles(e);
  const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  // The live exercise is still the site's spelling quiz. This small, temporary
  // receipt observes its results without changing its grading or saved history.
  function launch(entries,button,previous) {
    if (!entries.length || $('quiz').open) return;
    session=previous || {entries,done:new Set(),corrected:new Set(),gold:0};
    session.opener=button;
    $('tsRecap').hidden=true;
    startReview(entries,button);
    newQuestion();
  }
  function newQuestion() {
    if (!session) return;
    $('tsQuizCount').hidden=session.entries.length===1;
    $('tsHint').hidden=$('tsAnswer').hidden=true;
    $('tsAnswer').textContent='';
    quizCount();
  }
  function quizCount() {
    const {entries,done,corrected}=session;
    $('tsQuizLabel').textContent='本组 '+(entries.length-sessionQueue.length)+' / '+entries.length+
      '　独立拼对 '+(done.size-corrected.size)+' · 订正 '+corrected.size;
    $('tsSteps').replaceChildren(...entries.map(({key})=>{
      const mark=node('i');
      mark.className=corrected.has(key)?'corrected':done.has(key)?'done':key===quizEntry.key?'current':'';
      return mark;
    }));
  }
  function recap(group) {
    const {entries,done,corrected,gold}=group;
    const pending=entries.filter(e=>!done.has(e.key));
    const redo=entries.filter(e=>corrected.has(e.key));
    const action=$('tsFollow');
    $('tsResult').textContent='本组完成 '+done.size+' / '+entries.length+' 词';
    $('tsStats').textContent='独立拼对 '+(done.size-corrected.size)+' · 订正 '+corrected.size+' · +'+gold+' 金币';
    if (pending.length) {
      action.textContent='继续剩下 '+pending.length+' 词';
      action.onclick=()=>launch(pending,action,group);
    } else if (redo.length) {
      action.textContent='重练订正的 '+redo.length+' 词';
      action.onclick=()=>launch(redo,action);
    } else {
      action.textContent='回单词塔';
      action.onclick=()=>$('battleNav').click();
    }
    $('tsRecap').hidden=false;
    action.focus({preventScroll:true});
    $('tsRecap').scrollIntoView({block:'nearest'});
  }
  function reset() {
    page=0;
    $('tsFind').value='';
    $('tsLanguage').value='';
    $('tsSource').value='';
    $('tsElement').value='';
    $('tsRecap').hidden=true;
  }
  function choose(key) {
    mode=key;
    reset(); paint();
  }
  function init() {
    mounted=true;
    const root=$('study'), head=root.querySelector('.club-head'), plan=root.querySelector('.plan');
    const tiles=$('studyTiles'), book=$('mistakes'), list=$('mistakeList');
    // Inline artwork is static. All dynamic text, including search and
    // collected vocabulary, is assigned through textContent below.
    head.innerHTML=`
      <div class="ts-intro"><span class="ts-kicker" id="tsDate"></span><h1>星灯自习室</h1>
      <p id="tsSubtitle"></p><button type="button" id="tsStart"></button></div>
      <svg class="ts-owl" viewBox="0 0 266 190" aria-hidden="true">
        <defs>
          <linearGradient id="tsMoon" x2=".3" y2="1"><stop stop-color="#fff9c5"/><stop offset="1" stop-color="#ffa962"/></linearGradient>
          <linearGradient id="tsPlum" x2=".3" y2="1"><stop stop-color="#d9b3ff"/><stop offset="1" stop-color="#8066c8"/></linearGradient>
        </defs>
        <circle cx="141" cy="88" r="74" fill="none" stroke="#d5b9ff" stroke-opacity=".42" stroke-dasharray="2 6"/>
        <path d="M156 18A66 66 0 1 0 204 117A62 62 0 0 1 156 18" fill="url(#tsMoon)"/>
        <ellipse cx="145" cy="165" rx="110" ry="9" fill="#11082e" opacity=".37"/>
        <g stroke="#281d54" stroke-width="3.5" stroke-linejoin="round">
          <path d="M109 62L100 36L132 49Q149 42 166 49L198 36L188 63C218 107 194 141 149 141C103 141 78 108 109 62Z" fill="url(#tsPlum)"/>
          <path d="M118 101Q151 78 181 101L179 138H116Z" fill="#f9dcbb"/>
          <path d="M105 92Q78 99 86 136L113 118M193 92Q220 99 212 136L185 118" fill="#8565c0"/>
          <circle cx="126" cy="79" r="21" fill="#332452" stroke="#ffe4a4"/><circle cx="172" cy="79" r="21" fill="#332452" stroke="#ffe4a4"/>
          <path d="M115 79Q126 68 136 79M162 79Q173 68 183 79" fill="none" stroke="#fff1cd" stroke-linecap="round"/>
          <path d="M140 95L149 107L158 95Z" fill="#ffbc62"/>
          <path d="M149 128Q104 102 51 119L61 158Q103 149 149 165Q195 149 237 158L247 119Q194 102 149 128Z" fill="#937ae3"/>
          <path d="M149 126Q109 103 56 111L68 148Q113 142 149 158Q185 142 230 148L242 111Q189 103 149 126Z" fill="#fff2d2"/>
          <path d="M149 126V158M80 123Q110 120 135 133M82 133Q108 130 125 137M219 123Q189 120 163 133M217 133Q192 130 174 137" fill="none" stroke="#c49080" stroke-width="2"/>
        </g>
        <path d="M189 110L203 109L194 149L189 142L181 151Z" fill="#de638f"/>
        <g fill="#ffe49c"><path d="M32 72L36 85L49 89L36 93L32 106L28 93L15 89L28 85Z"/><path d="M224 18L227 28L237 31L227 34L224 44L221 34L211 31L221 28Z"/><circle cx="55" cy="42" r="3"/><circle cx="241" cy="73" r="2"/><circle cx="180" cy="11" r="2"/></g>
      </svg>`;
    const form=$('planForm'), progress=$('goalProgress');
    const edit=node('details','edit');
    edit.append(node('summary',null,'调整目标'),form);
    plan.replaceChildren(progress,edit);
    tiles.setAttribute('aria-label','学习分组');
    tiles.replaceChildren();
    for (const [key,label] of Object.entries(modes)) {
      const tile=node('article'), btn=node('button','tab');
      btn.type='button'; btn.dataset.mode=key;
      btn.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[key]+'"/></svg>';
      btn.append(node('span',null,label),node('strong'));
      btn.onclick=()=>choose(key);
      tile.append(btn);tiles.append(tile);
    }
    book.hidden=false;
    book.innerHTML=`
      <section id="tsRecap" hidden>
        <div role="status"><strong id="tsResult"></strong><p id="tsStats"></p></div>
        <button id="tsFollow" aria-describedby="tsResult tsStats" type="button"></button>
      </section>
      <div class="ts-row"><h2 id="tsTitle" tabindex="-1"></h2>
        <button id="tsFocus" type="button" aria-label="练习当前筛选里失误最多的三个词">易错 3 词</button>
        <button id="tsBatch" type="button"></button>
      </div>
      <p class="ts-desc" id="tsTip"></p>
      <div class="ts-filters">
        <input type="search" autocomplete="off" id="tsFind" aria-label="搜索单词或释义" placeholder="单词或释义">
        <select id="tsLanguage" aria-label="筛选词库"><option value="">全部词库</option></select>
        <select id="tsElement" aria-label="筛选元素"><option value="">全部元素</option></select>
        <select id="tsSource" aria-label="筛选错词来源"><option value="">全部来源</option><option value="battle">战斗答错</option><option value="spelling">拼写失误</option></select>
      </div>
      <div class="ts-meta"><span id="tsCount" role="status"></span><button type="button" id="tsReset">清除筛选</button></div>`;
    book.append(node('div','gaps'),list);
    const pager=node('div','pager'); pager.id='tsPager';
    pager.innerHTML='<button type="button" id="tsPrev">上页</button><span id="tsPage"></span><button type="button" id="tsNext">下页</button>';
    book.append(pager);
    for (const [key,deck] of Object.entries(decks)) $('tsLanguage').add(new Option(deck.title,key));
    $('tsElement').hidden=!elements.length;
    for (const e of elements) $('tsElement').add(new Option(e.name+' · '+e.label,e.id));
    $('tsFind').oninput=$('tsLanguage').onchange=$('tsSource').onchange=$('tsElement').onchange=()=>{page=0; paint();};
    $('tsReset').onclick=()=>{reset(); paint(); $('tsFind').focus();};
    for (const [id,step] of [['tsPrev',-1],['tsNext',1]]) $(id).onclick=()=>{
      page+=step;paint();$('tsTitle').focus({preventScroll:true});book.scrollIntoView({block:'start'});
    };
    const count=node('div','quizCount'); count.id='tsQuizCount'; count.hidden=true;
    count.innerHTML='<span id="tsQuizLabel"></span><div id="tsSteps" aria-hidden="true"></div>';
    $('quizTitle').before(count);
    const hint=node('button'),answer=node('p');
    hint.id='tsHint'; hint.type='button'; answer.id='tsAnswer';
    hint.hidden=answer.hidden=true;
    answer.setAttribute('aria-live','polite');
    $('quizFeedback').after(hint,answer);
    hint.onclick=()=>{
      if (!session || !quizMissed || $('quizAnswer').disabled) return;
      answer.textContent=quizEntry.word+(quizEntry.ipa?' · '+quizEntry.ipa:'');
      hint.hidden=true; answer.hidden=false;
      $('quizAnswer').focus();
      $('quizAnswer').select();
    };
    $('quizNext').addEventListener('click',newQuestion);
    // Snapshot before the existing app.js submit handler, then observe the
    // resulting state. A second correct answer today won't inflate the reward.
    $('quizForm').addEventListener('submit',()=>{
      if (session) session.before=balance();
    },true);
    $('quizForm').addEventListener('submit',()=>{
      if (!session || session.done.has(quizEntry.key)) return;
      if (!$('quizAnswer').disabled) {
        const trait=core?.traitOf?.(quizEntry);
        hint.textContent=trait?'线索：'+trait.name+' · 查看拼写':'想不起来？查看拼写';
        hint.hidden=!quizMissed || !answer.hidden;
        return;
      }
      hint.hidden=answer.hidden=true;
      session.done.add(quizEntry.key);
      if (quizMissed) session.corrected.add(quizEntry.key);
      session.gold+=balance()-session.before;
      quizCount();
      if (!$('quizNext').hidden) $('quizNext').focus();
    });
    $('quiz').addEventListener('close',()=>{
      if (!session) return;
      const group=session,invoking=group.opener;
      session=null;
      count.hidden=hint.hidden=answer.hidden=true;
      answer.textContent='';
      if (root.hidden) return;
      if (group.entries.length>1 || invoking===$('tsFollow')) return recap(group);
      const key=invoking.dataset.retry;
      const next=key && [...list.querySelectorAll('[data-retry]')].find(b=>b.dataset.retry===key);
      (next || (invoking.isConnected && !invoking.disabled ? invoking : $('tsTitle'))).focus({preventScroll:true});
    });
  }

  function card(entry) {
    const el=node('article','entry');
    const art=node('div','pic');
    art.setAttribute('aria-hidden','true');art.append(wordArt.create(entry));
    const summary=node('div','summary');
    const title=node('h3',null,entry.word);
    title.lang=decks[entry.deck].voice;
    const info=[],source=node('div','source');
    source.append(node('span',null,decks[entry.deck].title));
    const kind=elementId(entry),element=elements.find(e=>e.id===kind);
    if (element) {
      const path=core.paths?.find(p=>p.id===core.preview(entry).path);
      const tag=node('span','skill',element.name+'系'+(path?' · '+path.name:''));
      tag.dataset.element=kind;
      source.append(tag);
    }
    if (hist(entry).wrong) {
      if (battles(entry)) info.push('战斗 '+battles(entry));
      if (fromSpelling(entry)) info.push('拼写 '+Math.max(1,misses(entry)-battles(entry)));
    } else if (hist(entry).due) {
      info.push(hist(entry).due<=dayKey() ? '已到期' : hist(entry).due.slice(5)+' 复习');
    }
    if (info.length) source.append(node('span',null,info.join(' · ')));
    summary.append(title,starButton(entry),source);
    const retry=node('button','retry',hist(entry).wrong?'再练一次':'练拼写');
    retry.type='button';retry.dataset.retry=entry.key;
    retry.setAttribute('aria-label',retry.textContent+'：'+entry.word);
    retry.onclick=()=>launch([entry],retry);
    const detail=node('details','meaning');
    detail.append(node('summary',null,entry.ipa ? '读音与释义' : '查看释义'),node('p',null,(entry.ipa?entry.ipa+' · ':'')+entry.meaning));
    const trait=core?.traitOf?.(entry);
    if (trait) detail.append(node('p','trait','词特性 · '+trait.name+'：'+trait.effect));
    el.append(art,summary,retry,detail);
    return el;
  }
  function paint() {
    const query=fold($('tsFind').value), lang=$('tsLanguage').value, element=$('tsElement').value;
    const kind=mode==='wrong'?$('tsSource').value:'';
    const filtered=!!(query||lang||kind||element);
    const entries=pools[mode].filter(e=>
      (!lang || lang===e.deck) &&
      (!element || elementId(e)===element) &&
      (!kind || (kind==='battle' ? battles(e)>0 : fromSpelling(e))) &&
      (!query || fold([e.word,e.ipa,e.meaning].join(' ')).includes(query))
    );
    for (const tab of $('studyTiles').querySelectorAll('[data-mode]')) {
      const key=tab.dataset.mode;
      tab.setAttribute('aria-pressed',String(mode===key));
      tab.querySelector('strong').textContent=pools[key].length+(key==='wrong'?Object.keys(profile.gapErrors||{}).length:0);
    }
    const gaps=$('mistakes').querySelector('.ts-gaps');
    gaps.replaceChildren();
    const errors=host.Gaps?.rows.filter(q=>profile.gapErrors?.[q.id])||[];
    gaps.hidden=mode!=='wrong'||!errors.length;
    if(!gaps.hidden){
      gaps.append(node('b',null,'断句错题 · 换语境再练'));
      for(const row of errors){
        const button=node('button',null,row.category+' · '+row.id.slice(1));
        button.type='button';
        button.onclick=()=>host.openGap(host.Gaps.present(row,Date.now(),true),'错词本 · 换句练习',(_,ok)=>{
          if(ok){
            const fresh=readProfile();
            if(fresh.gapErrors)delete fresh.gapErrors[row.id];
            try{localStorage.setItem(clubKey,JSON.stringify(fresh));}
            catch{return false;}
            profile=fresh;paint();
          }
          return true;
        });
        gaps.append(button);
      }
    }
    $('tsTitle').textContent=modes[mode];
    $('tsTip').textContent=tips[mode];
    $('tsSource').hidden=mode!=='wrong';
    $('tsReset').hidden=!filtered;
    const total=Math.ceil(entries.length/pageSize);
    page=Math.max(0,Math.min(page,total-1));
    const group=entries.slice(page*pageSize,(page+1)*pageSize);
    $('tsCount').textContent=(filtered?'匹配 ':'共 ')+entries.length+' 词'+(mode==='wrong' && entries.length>1?' · 失误多的排在前面':'');
    $('tsFocus').hidden=mode!=='wrong'||entries.length<=3;
    $('tsFocus').onclick=()=>launch(entries.slice(0,3),$('tsFocus'));
    $('tsBatch').textContent=group.length?'练这页 · '+group.length:'练这页';
    $('tsBatch').disabled=!group.length;
    $('tsBatch').onclick=()=>launch(group,$('tsBatch'));
    $('tsPrev').disabled=page===0;$('tsNext').disabled=page>=total-1;
    $('tsPage').textContent=(page+1)+' / '+total;
    $('tsPager').hidden=total<2;
    const list=$('mistakeList');
    list.replaceChildren(...group.map(card));
    if (group.length) return;
    const box=node('div','empty');
    const empty=!collection.size, clear=mode==='wrong'||mode==='due';
    box.append(node('b',null,filtered?'没有匹配的词':empty?'先拆出你的第一组词卡':clear?'这一页已清空':'这里还没有词卡'));
    box.append(node('p',null,filtered?'换个单词、释义或筛选条件试试。':empty?'收集到的单词会自动排进复习计划。':
      mode==='wrong'?'下次在塔里答错的词，会出现在这里。':mode==='due'?'今天没有到期的词，可以继续闯塔。':mode==='learning'?'已收集的词都拼对过了。':'独立拼对的单词会显示在这里。'));
    const go=node('button','retry',filtered?'显示全部':empty||mode==='learning'?'去拆卡':mode==='learned'?'练练新词':'回单词塔');
    go.type='button';
    go.onclick=()=>filtered?$('tsReset').click():empty||mode==='learning'?$('homeNav').click():mode==='learned'?choose('learning'):$('battleNav').click();
    box.append(go);list.append(box);
  }
  function render() {
    if (!mounted) init();
    const owned=words.filter(e=>collection.has(e.key));
    pools={
      wrong:owned.filter(e=>hist(e).wrong).sort((a,b)=>misses(b)-misses(a)),
      due:dueWords().sort((a,b)=>Number(!!hist(b).wrong)-Number(!!hist(a).wrong) ||
        misses(b)-misses(a) || String(hist(a).due||'').localeCompare(String(hist(b).due||''))),
      learning:owned.filter(e=>!learned.has(e.key)),
      learned:owned.filter(e=>learned.has(e.key))
    };
    if ($('study').hidden) {
      mode=(pools.wrong.length||Object.keys(profile.gapErrors||{}).length)?'wrong':pools.due.length?'due':pools.learning.length?'learning':'wrong';
      reset();
    }
    const day=today();
    $('tsDate').textContent=dayKey().slice(5).replace('-',' / ')+'   ·   今日计划';
    const reviewed=day.correct.filter(k=>wordKeys.has(k)).length;
    const collected=day.fresh.filter(k=>wordKeys.has(k)).length;
    const remaining=profile.reviewGoal-reviewed;
    const batch=pools.due.slice(0,remaining>0?Math.min(10,remaining):5);
    $('tsSubtitle').textContent=batch.length?'待复习 '+pools.due.length+' 词 · 错词优先':
      collection.size?'今天没有到期的词。':'拆包收集第一组词卡。';
    const start=$('tsStart');
    start.textContent=batch.length?'开始复习 · '+batch.length:collection.size?'返回单词塔':'去拆第一包';
    start.onclick=()=>batch.length?launch(batch,start):$(collection.size?'battleNav':'homeNav').click();
    for (const id of ['newGoal','reviewGoal']) if (document.activeElement!==$(id)) $(id).value=profile[id];
    $('goalProgress').replaceChildren(...[['新词',collected,profile.newGoal],['复习',reviewed,profile.reviewGoal]].map(([label,n,target])=>{
      const group=node('div'),bar=node('progress');
      bar.setAttribute('aria-label',label+'计划');bar.max=target;bar.value=Math.min(n,target);
      group.append(node('span',null,label),node('b',null,n+' / '+target),bar);return group;
    }));
    paint();
  }
  function openWrong() {
    $('studyNav').click();
    if (!$('study').hidden) { choose('wrong');$('tsTitle').focus(); }
  }
  host.ChaiciTowerStudy=Object.freeze({render,openWrong});
})(globalThis);
