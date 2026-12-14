/* Read-only battle companion. Guides never play a card, grade an answer or
   change a saved run. UI preferences are deliberately separate from the save. */
(function (global) {
  'use strict';
  const skipKey = 'chaici-intro-v1';
  let skipped = false, expanded = false;
  try { skipped = localStorage.getItem(skipKey) === 'skip'; } catch {}
  const active = s => !skipped && s.tutorial === true && s.stage === 1 && !['victory','defeat','complete','stop'].includes(s.phase);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    n.className = 'ccq-' + cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const button = (name, label, cb) => {
    const b = el('button',name,label);
    b.type = 'button';
    b.addEventListener('click',cb);
    return b;
  };
  function setHero(root) {
    const id = global.Heroes?.stats().id;
    if ([0,1,2].includes(id)) root.dataset.portrait = id;
  }

  // Keep the word's full type and skill legible on demand, before spending
  // energy. One control opens the whole hand for comparison, even at 0 energy.
  function inspect(container, head, hand, state) {
    const inspect = button('inspect','牌面详情', () => {
      const sheet = el('dialog','handSheet');
      sheet.setAttribute('aria-label','手牌详情');
      const bar = el('div','sheetBar');
      const close = button('sheetClose','关闭',()=>sheet.close());
      bar.append(el('h2','sheetTitle','手牌详情'),close);
      const toggle = button('sheetToggle','', () => {
        expanded = !expanded;
        sync();
      });
      function sync() {
        toggle.setAttribute('aria-pressed',String(expanded));
        toggle.textContent = expanded ? '已展开 · 改用精简牌面' : '在牌面显示全部标签';
        hand.classList.toggle('ccq-expanded',expanded);
      }
      sync();
      const info = el('p','sheetHint','战斗类型和拼写特性已计入牌面。连招、反应与职业加成另算。');
      sheet.append(bar,info,toggle);
      for (const card of state.hand) {
        const source = [...hand.querySelectorAll('.ccq-word')].find(b=>b.dataset.value === card.key);
        if (!source) continue;
        const item = el('section','inspectCard');
        item.dataset.kind = card.kind;
        const row = el('div','inspectTop');
        row.append(el('strong','inspectTerm',card.key === 'english' ? 'English' : source.querySelector('.ccq-term').textContent),
          el('span','inspectRank',[card.tier?.id,card.level?'+'+card.level:'',card.cost+' 能量'].filter(Boolean).join(' · ')));
        item.append(row,el('b','inspectScore',source.querySelector('.ccq-effects').textContent));
        const meta = source.querySelector('.ccq-cardMeta');
        if (meta) item.append(meta.cloneNode(true));
        const path = meta?.querySelector('.ccq-wordPath')?.title;
        if (path) item.append(el('p','inspectRule',path));
        if (state.elements && card.trait?.effect) item.append(el('p','inspectRule','词特性：' + card.trait.effect));
        const combo = source.querySelector('.ccq-comboTag')?.textContent;
        const reaction = state.reactionRules && global.ChaiciBattleCore.reactionFor(state.previous,card);
        if (combo || reaction) item.append(el('b','inspectBonus',[combo,reaction && reaction.label+' · '+reaction.effect].filter(Boolean).join('　')));
        sheet.append(item);
      }
      sheet.addEventListener('close',()=>{
        sheet.remove();
        if (inspect.isConnected) inspect.focus({preventScroll:true});
      },{once:true});
      container.append(sheet);
      sheet.showModal();
    });
    inspect.setAttribute('aria-haspopup','dialog');
    inspect.disabled = !state.hand.length;
    head.querySelector('.ccq-turnTitle').after(inspect);
    hand.classList.toggle('ccq-expanded',expanded);
  }

  function mark(panel,target) {
    for (const b of panel.querySelectorAll('[data-lesson]')) {
      b.removeAttribute('data-lesson');
      b.removeAttribute('aria-describedby');
    }
    if (target && !target.disabled) {
      target.dataset.lesson = 'next';
      target.setAttribute('aria-describedby','ccq-lesson-tip');
    }
  }

  function banner(panel, step, text, onSkip) {
    const wrap = el('div','lesson');
    wrap.dataset.step = step;
    const count = el('b','lessonStep',step + '/4');
    count.setAttribute('aria-label','入门引导，第 ' + step + ' 步，共 4 步');
    const tip = el('span','lessonTip',text);
    tip.id = 'ccq-lesson-tip';
    tip.setAttribute('role','status');
    const skip = button('lessonSkip','跳过',()=>{
      const target = panel.querySelector('[data-lesson]');
      skipped = true;
      try { localStorage.setItem(skipKey,'skip'); } catch {}
      mark(panel,null);
      wrap.remove();
      onSkip?.();
      (target || panel).focus({preventScroll:true});
    });
    skip.setAttribute('aria-label','跳过入门引导，继续战斗');
    wrap.append(count,tip,skip);
    panel.append(wrap);
    return tip;
  }

  function guide(container, hand, s, end, spell) {
    if (!active(s)) return;
    const playable = [...hand.querySelectorAll('.ccq-word:enabled')];
    const find = key => playable.find(b=>b.dataset.value === key);
    const first = find('read'), second = find('books');
    let step = s.ultimateCharge ? 2 : 1, text, target;
    if (s.ultimateReady) {
      step = 3;
      target = spell;
      text = '点「造句奥义」，不耗能量。';
    } else if (!playable.length) {
      if (s.ultimateUsed) step = 4;
      target = end;
      text = '点「结束回合」，补能抽牌。';
    } else if (s.ultimateUsed) {
      step = 4;
      const damage = b => s.hand.find(card=>card.key === b.dataset.value)?.damage || 0;
      const needed = s.enemy.hp + (s.enemy.block || 0);
      const learn = find('learn');
      target = learn && damage(learn) >= needed ? learn :
        playable.reduce((a,b)=>damage(a) >= damage(b) ? a : b);
      const name = target.querySelector('.ccq-term').textContent;
      text = '点 '+name+(damage(target) >= needed ? '，答对即可过关。' : '，答对继续进攻。');
    } else if ((s.previous?.key === 'read' && second) || (s.previous?.key === 'books' && first)) {
      target = s.previous.key === 'read' ? second : first;
      text = '点 '+target.querySelector('.ccq-term').textContent+'，答对触发熔铸。';
    } else if (first && second && !s.ultimateCharge) {
      target = first;
      text = '点 read，选出正确释义。';
    } else {
      target = playable.find(b=>b.dataset.reaction) || playable[0];
      text = '点 '+target.querySelector('.ccq-term').textContent+(s.ultimateCharge ? '，答对解锁奥义。' : '，选出正确释义。');
    }
    banner(container,step,text);
    // Both the hand and the toolbar can be detached while a turn is built.
    mark(container,target);
    // app.show() resets scroll after the first render. On short phones the
    // fixed dock can then cover the very control the hint is pointing at.
    if (target && innerWidth <= 820) requestAnimationFrame(() => {
      if (!target.isConnected || !target.dataset.lesson || !target.getClientRects().length) return;
      if (target.closest('.ccq[data-combat]')) {
        const strip=target.closest('.ccq-hand');
        if(strip) {
          const list=strip.getBoundingClientRect(), card=target.getBoundingClientRect();
          if(card.right>list.right+1)strip.scrollLeft+=card.right-list.right+4;
          else if(card.left<list.left-1)strip.scrollLeft-=list.left-card.left+4;
        }
        return;
      }
      const dock = document.getElementById('dock');
      const edge = dock?.getClientRects().length ? dock.getBoundingClientRect().top : innerHeight;
      const overlap = target.getBoundingClientRect().bottom + 10 - Math.min(edge,innerHeight);
      if (overlap > 0 && edge > 0) global.scrollBy({top:Math.ceil(overlap),behavior:'instant'});
    });
  }

  // Even an open hint cannot give a complete sentence outside the first tutorial.
  function clues(panel, hints, s) {
    if (!hints.length) return;
    const words = new Set(s.entries.map(e=>e.word.toLowerCase()));
    const half = s.stage <= 3;
    const list = el('details','examples');
    list.append(el('summary','pile',half ? '需要提示？看半句' : '需要提示？看关键词'));
    const seen = new Set();
    for (const ex of hints) {
      const keywords = [...new Set(ex.tokens.filter(w=>words.has(w.toLowerCase())))];
      const count = Math.max(1, Math.floor(ex.tokens.length / 2));
      const message = half ? ex.tokens.slice(0,count).join(' ')+' ____' :
        keywords.slice(0,Math.min(count,2)).join(' · ')+'  /  '+ex.tokens.length+' 词';
      if (seen.has(message)) continue;
      seen.add(message);
      const row = el('div','example');
      row.append(el('strong','exampleText',message),el('span','price',ex.label));
      list.append(row);
    }
    panel.append(list);
  }

  function composer(panel,s,bank,cast,verdict,hintPanel=panel) {
    const hints = bank.examples.slice(0,4);
    if (!active(s) || !hints.length) {
      clues(hintPanel,hints,s);
      return;
    }
    const target = hints.find(ex=>ex.tokens.join(' ').toLowerCase()==='i read books') || hints[0];
    let original;
    const refresh = () => {
      clues(hintPanel,hints,s);
      if (original) verdict.textContent = original;
    };
    const tip = banner(panel,3,'',refresh);
    if(hintPanel===panel)panel.querySelector('.ccq-turn').after(tip.parentNode);
    else hintPanel.prepend(tip.parentNode);
    return (tokens,result) => {
      if (!panel.contains(tip)) return;
      original = verdict.textContent;
      const matches = tokens.length < target.tokens.length && tokens.every((w,i)=>w === target.tokens[i]);
      const next = matches && target.tokens[tokens.length];
      const word = next && [...panel.querySelectorAll('.ccq-token')].find(b=>b.dataset.value===next);
      if (word) {
        tip.textContent = '点 '+next+'，拼出 '+target.sentence;
        if (!result.ok) verdict.textContent = '下一词：' + next;
        mark(panel,word);
      } else if (result.ok) {
        tip.textContent = '点「施放」，打出 '+result.damage+' 伤害。';
        mark(panel,cast);
      } else {
        tip.textContent = '点「撤销」，换一个词试试。';
        mark(panel,panel.querySelector('[data-battle-action=undo]'));
      }
    };
  }
  global.ChaiciTowerIntro = Object.freeze({active,setHero,inspect,guide,composer});
})(window);
