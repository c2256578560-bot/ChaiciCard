/* 《词界回响》· 塔中典籍。只读摘页；练习及翻页状态随本次阅读结束。 */
(() => {
  'use strict';
  const books = [
    {
      id: 'poem', name: '无名者之诗', tag: '佚名 · 第一节', ink: '#ffe2a4',
      mark: 'M4 21 17 8M7 18C1 6 18 3 21 3c0 6-2 16-14 15Zm5-5h6',
      lines: [
        '有人继承姓氏，有人继承罪孽，',
        '有人守着祖辈留下的最后一盏灯。',
        '而他两手空空地来到这个世界，',
        '连命运也不知该如何称呼他。'
      ],
      note: '诗抄的封面写着「请归还原主」。下面写名字的地方，纸已薄得透光。'
    },
    {
      id: 'law', name: '原初言律总典', tag: '学徒抄本 · 言灵五重', ink: '#c7bcff',
      mark: 'M3 7l9-4 9 4-9 4Zm0 5 9 4 9-4M3 17l9 4 9-4',
      lines: [
        '许多文明都懂得言灵。学者将它们共通的表达编在一起，称为「原初圣语」。',
        '以油灯为例。写下 lamp，是形。知道它能照明，是义。点灯是为了等谁，是意。',
        '律，问火焰在什么条件下燃烧。源，问世上何以有火。'
      ],
      note: '页边小字：塔中的词卡承载言印。把几张卡连成一句，便能尝试施放造句奥义。'
    },
    {
      id: 'tale', name: '从前', tag: '格兰维尔传唱本 · 炉边的第三只碗', ink: '#ffc59f',
      mark: 'M3 11h18Q19 20 12 20T3 11ZM9 21h6M8 8q2-1 0-3M12 7q2-1 0-4M16 8q2-1 0-3',
      lines: [
        '从前，格兰维尔有个磨坊主。儿子出海七年，老人每晚仍摆三只碗。',
        '旅人问：「一只给自己，一只给儿子，第三只呢？」',
        '「给把他带回家的人。」'
      ],
      note: '唱到这儿，吟游诗人摘下帽子，把它搁在空凳上。'
    },
    {
      id: 'dictionary', name: '万物词典', tag: '源词手记 · 归处', ink: '#a0ecdf',
      mark: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1',
      lines: ['home　家；回家', '旅人给磨坊主的回答，缺了最后一个词。', '「我会把他带回家。」']
    }
  ];

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function button(text, cls) {
    const b = el('button', cls, text);
    b.type = 'button';
    return b;
  }

  // Deliberately separate from graded questions, currency, and the wrong-answer book.
  function practice(page) {
    const line = el('p', 'lc-gap', 'I’ll bring him ____.');
    line.lang = 'en';
    const choices = el('div', 'lc-choices');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', '补全旅人的回答');
    const hint = el('p', 'lc-note', '随页练习 · 不计分，不记入错词本。');
    hint.setAttribute('role', 'status');
    ['to home', 'home'].forEach(answer => {
      const b = button(answer);
      b.lang = 'en';
      b.dataset.codexAnswer = answer;
      b.setAttribute('aria-pressed', 'false');
      b.onclick = () => {
        const ok = answer === 'home';
        for (const item of choices.children) item.setAttribute('aria-pressed', String(item === b));
        choices.dataset.correct = String(ok);
        line.textContent = ok ? 'I’ll bring him home.' : 'I’ll bring him ____.';
        hint.textContent = ok
          ? '答对了。这里的 home 是副词，表示「回家」，前面不用 to。'
          : '再想一想：像 go home 一样，表示「回家」时，home 可以直接跟在动词或宾语后。';
        const box = page.closest('dialog');
        if (box) box.scrollTop += Math.max(0, Math.ceil(hint.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 15));
      };
      choices.append(b);
    });
    page.append(line, choices, hint);
  }

  function open({book = 'poem', opener = document.activeElement} = {}) {
    const current = document.getElementById('loreCodex');
    if (current?.open) {
      current.querySelector('[data-codex-book="' + (books.find(b => b.id === book)?.id || 'poem') + '"]').click();
      return current;
    }
    current?.remove();
    const box = el('dialog');
    box.id = 'loreCodex';
    box.setAttribute('aria-labelledby', 'lcHeading');
    const top = el('div', 'lc-top');
    const title = el('h2', null, '塔中典籍');
    title.id = 'lcHeading';
    const back = button(opener?.closest?.('#towerLoreJournal') ? '返回手札'
      : document.body.classList.contains('atTitle') ? '返回主菜单' : '返回游戏', 'lc-return');
    back.dataset.codexClose = '';
    back.onclick = () => box.close();
    top.append(title, back);
    const shelf = el('div', 'lc-shelf');
    shelf.setAttribute('role', 'group');
    shelf.setAttribute('aria-label', '选读典籍');
    const leaf = el('div', 'lc-leaf');
    leaf.setAttribute('aria-live', 'polite');
    const first = Math.max(0, books.findIndex(b => b.id === book));

    function select(index) {
      const b = books[index];
      box.style.setProperty('--lc-ink', b.ink);
      box.dataset.reading = b.id;
      Array.from(shelf.children).forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === index)));
      const page = el('article', 'lc-page');
      page.append(el('div', 'lc-tag', b.tag), el('h3', null, '《' + b.name + '》'));
      for (const line of b.lines) page.append(el('p', 'lc-text', line));
      if (b.note) page.append(el('p', 'lc-note', b.note));
      if (b.id === 'dictionary') practice(page);
      leaf.replaceChildren(page);
      box.scrollTop = 0;
    }

    books.forEach((b, i) => {
      const btn = button();
      btn.dataset.codexBook = b.id;
      btn.style.setProperty('--lc-mark', b.ink);
      // All path data are fixed bookplate designs above, never saved content.
      btn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' + b.mark + '"/></svg>';
      btn.append(el('span', null, b.name));
      btn.onclick = () => select(i);
      btn.onkeydown = event => {
        const step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-2, ArrowDown:2}[event.key];
        if (!step) return;
        event.preventDefault();
        const j = (i + step + books.length) % books.length;
        select(j);
        shelf.children[j].focus({preventScroll:true});
      };
      shelf.append(btn);
    });

    box.append(top, shelf, leaf);
    box.addEventListener('close', () => {
      box.remove();
      if (opener?.isConnected && !document.getElementById(box.id)) opener.focus?.({preventScroll:true});
    }, {once:true});
    box.onclick = event => {
      if (event.target !== box) return;
      const r = box.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) box.close();
    };
    select(first);
    document.body.append(box);
    box.showModal();
    shelf.children[first].focus({preventScroll:true});
    return box;
  }

  window.LoreCodex = Object.freeze({open});
  document.addEventListener('click', event => {
    const opener = event.target.closest?.('[data-lore-codex]');
    if (!opener || event.defaultPrevented || opener.matches(':disabled,[aria-disabled=true]')) return;
    event.preventDefault();
    open({book:opener.dataset.loreCodex, opener});
  });
})();
