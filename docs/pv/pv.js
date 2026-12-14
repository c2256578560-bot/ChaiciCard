(() => {
  'use strict';
  if (!window.LexoriaCinema) return;
  const {films, categories} = window.LexoriaCinema;
  const $ = id => document.getElementById(id);
  const duration = seconds => [Math.floor(seconds / 60), seconds % 60]
    .map(part => String(part).padStart(2, '0')).join(':');
  const dated = (node, film) => {
    node.dateTime = film.published;
    node.textContent = film.published.replaceAll('-', '.');
  };
  const media = (film, extension) => film[extension] || 'media/' + film.id + '.' + extension;
  const released = films.filter(f => f.published);
  const featured = released.slice().sort((a,b) => b.published.localeCompare(a.published))[0];
  const modal = $('cinema');
  const language = $('language'), audioVersion = $('audioVersion');
  let active = null;
  let player = null;
  let opener = null;
  let loadingNotice = 0;

  if (featured) {
    $('featuredTitle').textContent = featured.title;
    $('featuredKind').textContent = featured.kind;
    $('featuredEnglish').textContent = featured.english;
    $('featuredHook').textContent = featured.hook || featured.desc;
    $('featuredDuration').textContent = duration(featured.seconds);
    $('featuredPlay').href = '#' + featured.id;
    $('featuredPlay').setAttribute('aria-label', '播放《' + featured.title + '》');
    $('fallback').hidden = true;
    $('feature').hidden = false;
  }

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // A single lightweight shimmer layer. No autoplay, render loop or animation library.
    for (let n = 0; n < (innerWidth < 700 ? 16 : 32); n++) {
      const mote = document.createElement('i');
      mote.style.left = ((n * 31) % 101) + '%';
      mote.style.top = ((n * 43) % 88 + 10) + '%';
      mote.style.setProperty('--s', 1 + n % 3 + 'px');
      mote.style.setProperty('--t', 7 + n % 9 + 's');
      mote.style.setProperty('--d', -(n * 2.77 % 11) + 's');
      $('dust').append(mote);
    }
  }

  for (const film of films) {
    const article = $('filmTemplate').content.firstElementChild.cloneNode(true);
    const get = selector => article.querySelector(selector);
    const link = get('a');
    article.dataset.category = film.category;
    get('h3').textContent = film.title;
    get('.kind').textContent = film.kind;
    get('.serial').textContent = film.serial;
    get('p').textContent = film.desc;
    if (film.published) {
      const art = get('img');
      if ($('films').childElementCount < 2) {
        // Pre-decode the first row at low priority while the hero is on screen.
        art.loading = 'eager';
        art.fetchPriority = 'low';
      }
      art.src = media(film, 'jpg');
      get('.runtime').textContent = duration(film.seconds);
      dated(get('time'), film);
      link.href = '#' + film.id;
      link.setAttribute('aria-haspopup', 'dialog');
      link.setAttribute('aria-label', '播放《' + film.title + '》，' + film.kind + '，' + duration(film.seconds));
    } else {
      get('img').remove();
      get('.ring').remove();
      get('time').remove();
      get('.runtime').textContent = '敬请期待';
    }
    $('films').append(article);
  }

  const future = [];
  for (const [key, label] of Object.entries({all:'全部', ...categories})) {
    if (key !== 'all' && !films.some(f => f.category === key)) {
      future.push(label);
      continue;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.filter = key;
    button.textContent = label;
    button.setAttribute('aria-pressed', String(key === 'all'));
    button.onclick = () => {
      let count = 0;
      for (const item of $('films').children) {
        item.hidden = key !== 'all' && key !== item.dataset.category;
        if (!item.hidden) count++;
      }
      for (const control of $('filters').children) {
        control.setAttribute('aria-pressed', String(control === button));
      }
      $('results').textContent = label + '，共 ' + count + ' 部';
    };
    $('filters').append(button);
  }
  if (future.length) {
    $('upcoming').textContent = future.join('、') + '，敬请期待。';
    $('upcoming').hidden = false;
  }

  // Every open creates a fresh element; a late error or play() promise from the
  // previous film must never interrupt the new film or leak audio after close.
  function releasePlayer() {
    clearTimeout(loadingNotice);
    if (!player) return;
    const old = player;
    player = null;
    old.pause();
    old.remove();
    old.removeAttribute('src');
    old.replaceChildren();
    old.load();
  }

  function applyLanguage(video) {
    const selected = language.value;
    for (const track of video.textTracks) {
      track.mode = track.language === selected ? 'showing' : 'disabled';
    }
  }

  function playFilm(film, autoplay, startAt=0, variant='score') {
    const voiced = variant==='voice' && film.voice?.mp4 ? film.voice : null;
    if (audioVersion) { audioVersion.value=voiced?'voice':'score'; $('audioVersionWrap').hidden=!film.voice?.mp4; }
    const credit=$('voiceCredit');
    if(credit){credit.hidden=!voiced;credit.textContent=voiced?.credit||'中文旁白由 AI 合成。';}
    const movie=voiced?.mp4||media(film,'mp4');
    releasePlayer();
    const video = document.createElement('video');
    player = video;
    video.preload = startAt > 0 && !autoplay ? 'metadata' : 'none';
    video.controls = true;
    video.playsInline = true;
    video.setAttribute('aria-label', film.title + ' · ' + film.kind);
    video.poster = film.poster || media(film,'jpg');
    const message = $('playerMessage');
    message.textContent = '';
    $('retryPanel').hidden = true;
    $('expand').hidden = true;
    $('direct').href = movie;

    for (const opt of language.options) opt.disabled = false;
    for (const [code,label] of [['zh','简体中文'],['en','English']]) {
      const track = document.createElement('track');
      track.kind = 'subtitles';
      track.label = label;
      track.srclang = code;
      track.src = voiced?.tracks?.[code] || media(film,code + '.vtt');
      track.default = code === language.value;
      track.onerror = () => {
        if (player !== video || video.error) return;
        language.querySelector('option[value=' + code + ']').disabled = true;
        if (language.value === code) {
          language.value = 'off';
          applyLanguage(video);
        }
        message.textContent = label + ' 字幕暂时无法加载，影片仍可播放。';
      };
      video.append(track);
    }

    video.onloadedmetadata = () => {
      if (player !== video) return;
      if(startAt>0) try { video.currentTime=Math.min(startAt,Math.max(0,video.duration-.04)); } catch {}
      applyLanguage(video);
      $('expand').hidden = !(video.requestFullscreen && document.fullscreenEnabled ||
        video.webkitEnterFullscreen || video.webkitRequestFullscreen);
      // Also reflect CC changes made in the device's native controls.
      video.textTracks.onchange = () => {
        if (player !== video) return;
        const track = Array.from(video.textTracks).find(t => t.mode === 'showing');
        if (!track || ['zh','en'].includes(track.language)) language.value = track?.language || 'off';
      };
    };
    video.onerror = () => {
      if (player !== video) return;
      clearTimeout(loadingNotice);
      if(voiced){
        playFilm(film,autoplay||!video.paused,video.currentTime||startAt,'score');
        message.textContent='配音版暂时无法加载，已切回无旁白版。';
        return;
      }
      message.textContent = '影片加载失败，请检查网络后重试，或直接打开视频。';
      $('retryPanel').hidden = false;
    };
    const delayMessage = '影片加载较慢，可继续等待或重新加载。';
    const tapMessage = '轻点画面中的播放键开始观看。';
    video.onwaiting = () => {
      clearTimeout(loadingNotice);
      loadingNotice = setTimeout(() => {
        if (player !== video || video.error || video.paused) return;
        message.textContent = delayMessage;
        $('retryPanel').hidden = false;
      }, 12000);
    };
    video.onplaying = () => {
      if (player !== video) return;
      clearTimeout(loadingNotice);
      if ([delayMessage,tapMessage].includes(message.textContent)) message.textContent = '';
      $('retryPanel').hidden = true;
    };
    video.src = movie;
    $('screen').replaceChildren(video);
    applyLanguage(video);
    if (autoplay) {
      // Keep this call synchronous with the trusted click for mobile Safari.
      video.play()?.catch(error => {
        if (player === video && !video.error && error.name === 'NotAllowedError') {
          message.textContent = tapMessage;
        }
      });
    }
  }

  language.onchange = () => { if (player) applyLanguage(player); };
  if(audioVersion)audioVersion.onchange=()=>{
    if(!active?.voice?.mp4 || !player)return;
    playFilm(active,!player.paused,player.currentTime||0,audioVersion.value);
  };
  $('retry').onclick = () => { if (active) playFilm(active, true, player?.currentTime||0, audioVersion?.value); };
  $('expand').onclick = async () => {
    const video = player;
    if (!video) return;
    try {
      if (video.requestFullscreen && document.fullscreenEnabled) await video.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else video.webkitRequestFullscreen();
    } catch {
      if (player === video) $('playerMessage').textContent = '请用视频播放栏中的全屏按钮，或在系统浏览器打开。';
    }
  };

  function openFilm(film, autoplay) {
    active = film;
    modal.classList.toggle('portrait', !!film.portrait);
    $('screenTitle').textContent = film.title;
    $('screenDesc').textContent = film.desc;
    dated($('screenDate'),film);
    if (!modal.hasAttribute('open')) {
      document.documentElement.classList.add('watching');
      if (modal.showModal) modal.showModal();
      else {
        modal.classList.add('legacy');
        modal.setAttribute('open','');
        $('dismiss').focus();
      }
    }
    modal.scrollTop = 0;
    playFilm(film, autoplay);
  }

  function closeFilm() {
    active = null;
    releasePlayer();
    if (modal.close) modal.close();
    else modal.removeAttribute('open');
    document.documentElement.classList.remove('watching');
    if (opener) opener.focus({preventScroll:true});
    opener = null;
  }

  function requestClose() {
    closeFilm();
    if (history.state?.lexoriaFilm) history.back();
    else history.replaceState(null, '', location.pathname + location.search);
  }

  $('dismiss').onclick = requestClose;
  modal.oncancel = event => { event.preventDefault(); requestClose(); };
  modal.onclick = event => {
    if (event.target !== modal) return;
    const box = modal.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) requestClose();
  };

  function readRoute() {
    const film = released.find(item => '#' + item.id === location.hash);
    if (film && active !== film) openFilm(film,false);
    if (!film && active) closeFilm();
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[aria-haspopup="dialog"]');
    if (!link || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const film = released.find(item => '#' + item.id === link.hash);
    if (!film) return;
    event.preventDefault();
    opener = link;
    history.pushState({lexoriaFilm:film.id},'',link.hash);
    openFilm(film,true);
  });
  window.addEventListener('hashchange', readRoute);
  window.addEventListener('pagehide', () => player?.pause());
  readRoute();
})();
