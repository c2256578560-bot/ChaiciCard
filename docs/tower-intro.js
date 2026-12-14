/* Read-only battle companion. Guides never play a card, grade an answer or
   change a saved run. UI preferences are deliberately separate from the save. */
(function (global) {
  'use strict';
  const skipKey = 'chaici-intro-v1';
  let skipped = false, expanded = false;
  try { skipped = localStorage.getItem(skipKey) === 'skip'; } catch {}
  const active = s => !skipped && s.tutorial === true && s.stage === 1 && !s.ultimateUsed;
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
    const count = el('b','lessonStep',step + '/3');
    count.setAttribute('aria-label','入门引导，第 ' + step + ' 步，共 3 步');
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
      text = s.lastReaction ? s.lastReaction.label+'成功！点「造句奥义」，不耗能量。' : '已答对两次，点「造句奥义」试试。';
    } else if (!playable.length) {
      target = end;
      text = '点「结束回合」恢复能量、重抽手牌。';
    } else if ((s.previous?.key === 'read' && second) || (s.previous?.key === 'books' && first)) {
      target = s.previous.key === 'read' ? second : first;
      text = '再答对 '+target.querySelector('.ccq-term').textContent+'，火与岩就能触发「熔铸」。';
    } else if (s.previous && playable.some(b=>b.dataset.reaction)) {
      target = playable.find(b=>b.dataset.reaction);
      text = '接着打出 '+target.querySelector('.ccq-term').textContent+'，触发「'+target.querySelector('.ccq-reactionFlag').textContent+'」。';
    } else if (first && second) {
      target = first;
      text = '点 read，选对释义出招。';
    } else {
      target = playable[0];
      text = s.ultimateCharge ? '再答对一次就能解锁造句奥义。' : '点一张词卡，选对释义才能出招。';
    }
    banner(container,step,text);
    // Both the hand and the toolbar can be detached while a turn is built.
    mark(container,target);
    // app.show() resets scroll after the first render. On short phones the
    // fixed dock can then cover the very control the hint is pointing at.
    if (target && innerWidth <= 820) requestAnimationFrame(() => {
      if (!target.isConnected || !target.dataset.lesson || !target.getClientRects().length) return;
      const dock = document.getElementById('dock');
      const edge = dock?.getClientRects().length ? dock.getBoundingClientRect().top : innerHeight;
      const overlap = target.getBoundingClientRect().bottom + 10 - Math.min(edge,innerHeight);
      if (overlap > 0 && edge > 0) global.scrollBy({top:Math.ceil(overlap),behavior:'instant'});
    });
  }

  function clues(container, hints, s) {
    if (!hints.length) return;
    const wordKeys = new Set(s.entries.map(e=>e.word.toLowerCase()));
    const list = el('details','examples');
    const initial = active(s);
    // The first encounter teaches a complete sentence; later ones train
    // retrieval, with a controlled escape hatch for any language or word mix.
    const names = initial ? '跟读句式' : s.stage <= 3 ? '补全例句' : '关键词提示';
    list.append(el('summary','pile',names+' · '+hints.length));
    list.open = initial || (s.stage > 1 && s.stage <= 3);
    for (const ex of hints) {
      const row = el('div','example');
      const owned = ex.tokens.filter(w=>wordKeys.has(w.toLowerCase()));
      const target = owned.at(-1);
      let message = ex.sentence;
      if (!initial && target) {
        if (s.stage <= 3) {
          const mask = [...ex.tokens];
          mask[mask.lastIndexOf(target)] = '____';
          message = mask.join(' ') + '.';
        } else {
          message = [...new Set(owned)].join(' · ') + '  /  ' + ex.tokens.length +' 词';
        }
      }
      const phrase = el('strong','exampleText',message);
      const meta = el('span','price',initial ? ex.damage+' 伤害' : ex.label);
      row.append(phrase,meta);
      if (!initial && target) {
        const reveal = button('revealHint','看例句',()=>{
          const opening = reveal.getAttribute('aria-expanded') !== 'true';
          reveal.setAttribute('aria-expanded',String(opening));
          reveal.textContent = opening ? '收起' : '看例句';
          phrase.textContent = opening ? ex.sentence : message;
          meta.textContent = opening ? ex.damage+' 伤害' : ex.label;
        });
        reveal.setAttribute('aria-expanded','false');
        row.append(reveal);
      }
      list.append(row);
    }
    container.append(list);
    return list;
  }
  function composer(panel,s,bank,cast,verdict) {
    const hints = bank.examples.slice(0,4);
    const list = clues(panel,hints,s);
    if (!active(s) || !hints.length) return;
    const target = hints.find(ex=>ex.tokens.join(' ').toLowerCase()==='i read books') || hints[0];
    let original;
    const refresh = () => {
      list?.remove();
      clues(panel,hints,s);
      if (original) verdict.textContent = original;
    };
    const tip = banner(panel,3,'',refresh);
    panel.querySelector('.ccq-turn').after(tip.parentNode);
    return (tokens,result) => {
      if (!panel.contains(tip)) return;
      original = verdict.textContent;
      if (result.ok && tokens.length >= target.tokens.length) {
        tip.textContent = '句子完成！可以施放，或用 and 接第二句增伤。';
        mark(panel,cast);
        return;
      }
      const matches = tokens.length < target.tokens.length && tokens.every((w,i)=>w === target.tokens[i]);
      const next = matches && target.tokens[tokens.length];
      const word = next && [...panel.querySelectorAll('.ccq-token')].find(b=>b.dataset.value===next);
      if (word) {
        tip.textContent = '按顺序点词：' + target.sentence;
        if (!result.ok) verdict.textContent = '下一词：' + next;
      } else {
        tip.textContent = result.ok ? '已成句，可以施放。' : '可以自由造句，或撤销后按提示拼句。';
      }
      mark(panel,word || (result.ok ? cast : null));
    };
  }
  global.ChaiciTowerIntro = Object.freeze({active,setHero,inspect,guide,composer});
})(window);
