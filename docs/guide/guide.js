(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const entries = [...$('entries').children];
  const controls = document.querySelector('.index-head');
  const keys = ['全部','出发','战斗','成长'];
  let group = '全部';
  const filter = () => {
    const terms = $('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const entry of entries) {
      const words = (entry.textContent+' '+entry.dataset.keys).toLowerCase();
      const yes = (group==='全部'||group===entry.dataset.group)&&terms.every(term=>words.includes(term));
      entry.hidden=!yes;
      shown+=Number(yes);
    }
    $('index-result').textContent = shown+' 项内容';
    $('no-results').hidden=!!shown;
  };
  for (const key of keys) {
    const b=document.createElement('button');
    b.type='button';b.textContent=key;b.setAttribute('aria-pressed',String(key===group));
    b.onclick=()=>{
      group=key;
      for (const item of $('filters').children)item.setAttribute('aria-pressed',String(item===b));
      filter();
    };
    $('filters').append(b);
  }
  $('search').oninput=filter;controls.hidden=false;filter();
  $('share').hidden=false;
  $('share').onclick=async()=>{
    const url=new URL('./',location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      $('share-status').textContent='已复制，发给朋友就行。';
    } catch {
      const a=document.createElement('input');
      a.type='url';a.value=url;a.readOnly=true;a.setAttribute('aria-label','分享网址');
      $('share-status').replaceChildren(document.createTextNode('长按复制：'),a);
      a.focus();a.select();
    }
  };
})();
