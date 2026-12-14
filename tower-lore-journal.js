/* 词界回响 · 记忆手札. Only the caller writes the resulting towerLore,
   together with the same atomic checkpoint as the encounter and its coins. */
(function (host, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tower-spire.js'));
  else host.TowerLoreJournal = factory(host.TowerSpire);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (spire) {
  'use strict';
  const pages = [
    {stage:8, zone:'萤露林', title:'第一枚字', ink:'#95f3c6', text:[
      '《从前》里那则《炉边的第三只碗》，在格兰维尔有好几种唱法。唯独你在塔里拾到的这本，夹了一张折过的《万物词典》残页。',
      'I’ll bring him home. 我会带他回家。',
      '背面是孩子的笔迹：「爷爷，第三只碗别收。我不吃洋葱。」',
      '页边小注：home 此处作副词，前面不加 to。'
    ]},
    {stage:16, zone:'潮音港', title:'大遗忘', ink:'#96dcff', text:[
      '「遗历317年。今早，大副说海图上从来没有这座岛。」',
      '航海日志里夹着一张旧船票。你把票对着日光，岛名的针孔一个也没少。'
    ]},
    {stage:24, zone:'余烬城', title:'失名者', ink:'#ffc197', text:[
      '你拂去灰烬。壁画上的守门人戴着蚀词者的面具，一手举灯，一手领着逃难的孩子。',
      '名字被人刮去了。灯下还留着一句：「他领我们回家。」'
    ]},
    {stage:32, zone:'霜镜峰', title:'旧影', ink:'#b9cbff', text:[
      '冰面两侧各有一座格兰维尔。一边的磨坊还在转，另一边只剩半堵墙。',
      '你敲了敲冰。两边都有人来开门。'
    ]},
    {stage:40, zone:'星穹馆', title:'最后的回响', ink:'#f6d59a', text:[
      '勘图人的笔只画到第四十层。你沿原路折返，楼梯尽头却多了一扇门。',
      '一大一小两串湿脚印，通向磨坊的炉边。桌上那碗汤还冒着热气。',
      '你翻开手札。先前走过的那条路，仍清清楚楚地留在纸上。'
    ]}
  ];
  const stages = pages.map(p => p.stage);
  function normalize(lore) {
    const ids = Array.isArray(lore) ? lore : lore?.unlocked;
    return {unlocked: Array.isArray(ids) ? stages.filter(n => ids.includes(n)) : []};
  }
  const count = lore => normalize(lore).unlocked.length;

  // The path proves earlier guardians were cleared: they cannot be skipped.
  // Verify the combat log too. Stops keep the *previous* enemy in the save.
  function checkpoint(run) {
    if (run?.tower !== true || run.stages !== 40 || !spire?.valid(run.spire) ||
        !Array.isArray(run.routeHistory) || !Number.isSafeInteger(run.stats?.kills)) return null;
    const here = spire.current(run.spire);
    if (here.stage !== run.stage) return null;
    const won = run.phase === (here.stage === 40 ? 'complete' : 'victory');
    if (!here.monsterId) {
      if (run.phase !== 'stop' || run.lastStop?.id !== here.id) return null;
    } else {
      // The selected enemy may be a support unit, even after the boss
      // goes down. Only a cleared encounter unlocks its guardian page.
      const leader = run.enemies?.[0] || run.enemy;
      if (!spire.validFormation(run) || (here.kind === 'boss') !== leader.boss ||
          !Number.isFinite(run.enemy.hp)) return null;
      if (won ? run.enemy.hp !== 0 : !['turn','question','defeat'].includes(run.phase) || run.enemy.hp <= 0) return null;
    }
    const path = {...run.spire,history:[]};
    let fights = 0;
    for (const id of run.spire.history) {
      path.history.push(id);
      const foe = spire.current(path).monsterId;
      if (foe && run.routeHistory[fights++] !== foe) return null;
    }
    if (fights !== run.routeHistory.length || run.stats.kills !== fights - (here.monsterId && !won ? 1 : 0)) return null;
    return {here,won};
  }

  function recover(lore, run) {
    const saved = normalize(lore);
    if (!(run?.stage >= 8) || saved.unlocked.length === stages.length) return saved;
    const proof = checkpoint(run);
    if (!proof) return saved;
    return {unlocked:stages.filter(n => saved.unlocked.includes(n) || n < run.stage ||
      (n === run.stage && proof.won && proof.here.kind === 'boss'))};
  }

  function award(lore, previous, next) {
    const saved = normalize(lore);
    if (!stages.includes(next?.stage) || saved.unlocked.includes(next.stage) ||
        previous?.stage !== next.stage || !['question','turn'].includes(previous.phase) ||
        !['victory','complete'].includes(next.phase)) return saved;
    const before = checkpoint(previous), after = checkpoint(next);
    if (!before || !after?.won || after.here.kind !== 'boss' ||
        previous.spire.seed !== next.spire.seed ||
        previous.spire.history.some((id,i) => next.spire.history[i] !== id) ||
        previous.stats.kills + 1 !== next.stats.kills) return saved;
    return normalize([...saved.unlocked,next.stage]);
  }

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  // Original linework for the five bookmarks. Only the landscape and the
  // floor number are visible before a page has been recovered.
  const marks = [
    '<path d="M12 21V10M12 15C6 15 3 12 3 7c5 0 9 2 9 8Zm0-5c0-5 3-7 9-7 0 5-4 7-9 7Zm0 8c0-4 4-6 9-6-1 5-4 6-9 6Z"/>',
    '<path d="M3 15q3-3 6 0t6 0t6 0M3 20q3-3 6 0t6 0t6 0M5 11a7 7 0 0 1 14 0H5Z"/>',
    '<path d="M4 18c-2-6 3-8 4-11l2 3c3-2 4-5 3-8 7 5 10 15 3 19H8l-4-3Zm6 3c-3-4 2-6 3-9 2 3 4 6 1 9"/>',
    '<path d="m2 19 9-16 5 9 2-3 4 10H2Zm5-9 4 2 3-3M12 19l4-7"/>',
    '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/><circle cx="12" cy="12" r="8"/>'
  ];
  const lock = '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>';
  const book = '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1"/>';
  function icon(paths) {
    const wrap = node('span','tlj-icon');
    wrap.setAttribute('aria-hidden','true');
    // paths consists exclusively of the literal SVG fragments above.
    wrap.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">'+paths+'</svg>';
    return wrap;
  }
  function button(label) {
    const el = node('button',null,label);
    el.type = 'button';
    return el;
  }

  function open({unlocks,focus,opener} = {}) {
    const {unlocked} = normalize(unlocks);
    const selected = stages.includes(focus) ? focus : unlocked[unlocked.length-1] || 8;
    const prior = document.getElementById('towerLoreJournal');
    const source = opener || document.activeElement;
    prior?.close();
    prior?.remove();
    const dialog = node('dialog');
    dialog.id = 'towerLoreJournal';
    dialog.setAttribute('aria-labelledby','towerLoreHeading');
    const head = node('div','tlj-bar');
    const title = node('h2',null,'记忆手札');
    title.id = 'towerLoreHeading';
    const close = button('关闭');
    close.dataset.loreClose = '';
    close.addEventListener('click',() => dialog.close());
    head.append(title,node('span','tlj-count','已找回 '+unlocked.length+' / 5'),close);
    const tabs = node('div','tlj-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','选择记忆所在的楼层');
    const page = node('article');
    page.dataset.lorePage = '';
    page.setAttribute('aria-live','polite');
    page.setAttribute('aria-atomic','true');

    function show(i) {
      const p = pages[i], found = unlocked.includes(p.stage);
      dialog.style.setProperty('--tlj-ink',p.ink);
      Array.from(tabs.children).forEach((b,j) => b.setAttribute('aria-pressed',String(i === j)));
      const sheet = node('div','tlj-sheet');
      const seal = node('div','tlj-seal');
      seal.append(icon(found ? marks[i] : lock));
      sheet.append(seal,node('div','tlj-zone',p.zone+' · 第 '+p.stage+' 层'),
        node('h3',null,found ? p.title : '尚未解锁'));
      if (found) {
        for (const line of p.text) sheet.append(node('p',null,line));
      } else {
        sheet.append(node('p','tlj-locked','击败第 '+p.stage+' 层的守关首领，就能找回这一页记忆。'));
      }
      page.replaceChildren(sheet);
    }
    pages.forEach((p,i) => {
      const found = unlocked.includes(p.stage);
      const b = button();
      b.dataset.loreStage = p.stage;
      b.dataset.locked = String(!found);
      b.setAttribute('aria-label',p.zone+'，第 '+p.stage+' 层，'+(found ? '已找回' : '尚未解锁'));
      b.append(icon(found ? marks[i] : lock),node('span',null,p.stage+' 层'));
      b.addEventListener('click',() => show(i));
      b.addEventListener('keydown',ev => {
        const offset = {ArrowLeft:-1, ArrowRight:1}[ev.key];
        if (!offset) return;
        ev.preventDefault();
        const j = (i + offset + pages.length) % pages.length;
        tabs.children[j].focus();
        show(j);
      });
      tabs.append(b);
    });
    show(stages.indexOf(selected));
    dialog.append(head,tabs);
    // The sung tale is public; only the earned page contains its handwritten reply.
    if (typeof window.LoreCodex?.open === 'function') {
      const tale = button('读《从前》· 炉边的第三只碗');
      tale.dataset.loreCodex = 'tale';
      tale.setAttribute('aria-haspopup','dialog');
      tale.prepend(icon(book));
      dialog.append(tale);
    }
    dialog.append(page);
    dialog.addEventListener('close',() => {
      dialog.remove();
      if (source?.isConnected && !document.getElementById(dialog.id)) source.focus?.({preventScroll:true});
    },{once:true});
    dialog.addEventListener('click',ev => {
      if (ev.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) dialog.close();
    });
    document.body.append(dialog);
    dialog.showModal();
    tabs.children[stages.indexOf(selected)].focus({preventScroll:true});
    return dialog;
  }

  function prompt(run,lore) {
    if (!stages.includes(run?.stage) || !normalize(lore).unlocked.includes(run.stage) ||
        !checkpoint(run)?.won || typeof document === 'undefined') return null;
    const b = button();
    b.dataset.lorePrompt = run.stage;
    b.setAttribute('aria-haspopup','dialog');
    b.append(icon(book),node('span',null,'翻阅记忆 · '+pages.find(p => p.stage === run.stage).zone));
    b.addEventListener('click',() => open({unlocks:lore,focus:run.stage,opener:b}));
    return b;
  }

  return Object.freeze({normalize,count,recover,award,open,prompt});
});
