// The title screen owns deployment and save eligibility. The prologue only reads its script.
(() => {
  'use strict';

  const scenes = [
    {
      art: 'ruins',
      title: '废墟',
      line: '你在废墟里醒来。有人在喊：「回响者，等等！」是个背着邮袋的孩子，手里捧着一本书。',
      action: '接过词典'
    },
    {
      art: 'dictionary',
      title: '空白词典',
      line: '封面烫着《万物词典》。你接过来，书页一片空白。孩子说：「上次翻的时候，家还在这一页。」',
      action: '望向远方'
    },
    {
      art: 'tower',
      title: '无尽之塔',
      line: '天缝下，塔门正缓缓开启。门里传来故乡的晚钟，还有一个陌生的声音：',
      voice: '「如果世界终将遗忘一切，你还愿意记住什么？」',
      action: '踏入无尽之塔'
    }
  ];

  // Returns false if the caller should continue without a dialog (e.g. older webviews).
  function open({onDone, onSkip, replay = false} = {}) {
    if (document.getElementById('lorePrologue')) return true;
    const dialog = document.createElement('dialog');
    if (!document.body || !dialog.showModal) return false;

    dialog.id = 'lorePrologue';
    dialog.setAttribute('aria-label', '词界回响 · 序章');
    dialog.setAttribute('aria-describedby', 'loreProloguePage');
    dialog.innerHTML = `
      <div class="lp-ribbon">
        <span>序章<span aria-hidden="true"> ✦ </span><span data-lore-count></span></span>
        <button type="button" data-lore-skip>${replay ? '关闭序章' : '跳过序章'}</button>
      </div>
      <div class="lp-picture" aria-hidden="true"></div>
      <div class="lp-panel">
        <div id="loreProloguePage" aria-live="polite" aria-atomic="true">
          <h2></h2><p></p><p class="lp-voice"></p>
        </div>
        <div class="lp-actions">
          <button type="button" data-lore-back>上一幕</button>
          <button type="button" autofocus data-lore-next></button>
        </div>
      </div>`;

    const find = selector => dialog.querySelector(selector);
    const back = find('[data-lore-back]');
    const next = find('[data-lore-next]');
    let step = 0;
    let resolved = false;
    function finish(skipped) {
      if (resolved) return;
      resolved = true;
      if (dialog.open) dialog.close();
      dialog.remove();
      const callback = skipped ? onSkip || onDone : onDone;
      if (typeof callback === 'function') callback();
    }

    function show(index) {
      const scene = scenes[index];
      step = index;
      dialog.dataset.step = step + 1;
      find('[data-lore-count]').textContent = '0' + (step + 1) + ' / 0' + scenes.length;
      const art = new Image();
      art.alt = '';
      art.src = 'art/lore-' + scene.art + '.svg';
      find('.lp-picture').replaceChildren(art);
      find('h2').textContent = scene.title;
      find('p').textContent = scene.line;
      find('.lp-voice').textContent = scene.voice || '';
      back.hidden = step === 0;
      next.textContent = replay && step === scenes.length - 1 ? '返回设置' : scene.action;
      dialog.scrollTop = 0;
      if (dialog.open) next.focus({preventScroll: true});
    }

    next.onclick = () => step < scenes.length - 1 ? show(step + 1) : finish(false);
    back.onclick = () => { if (step) show(step - 1); };
    find('[data-lore-skip]').onclick = () => finish(true);
    dialog.oncancel = event => {
      event.preventDefault();
      finish(true);
    };
    dialog.onclose = () => finish(true);
    dialog.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.repeat && ['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        if (event.key === 'ArrowLeft' && step) show(step - 1);
        if (event.key === 'ArrowRight' && step < scenes.length - 1) show(step + 1);
      }
    };
    show(0);
    document.body.append(dialog);
    try {
      dialog.showModal();
    } catch {
      dialog.remove();
      return false;
    }
    return true;
  }

  window.TowerLorePrologue = Object.freeze({open});
})();
