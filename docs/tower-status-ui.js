/* 词界回响 · status is derived from the run. Inspecting a badge never mutates a turn. */
(function (global) {
  'use strict';
  let serial=0;
  const iconPaths={
    exposed:'M11 2L3 10L11 22L21 11L15 5M14 2L10 9L15 11L10 17',
    weaken:'M5 5L12 11L19 5M5 12L12 18L19 12',
    regen:'M12 20V11M12 15C4 15 3 10 3 6C9 6 12 10 12 15ZM12 12C12 5 16 3 21 3C21 9 17 12 12 12Z',
    boost:'M5 12L12 5L19 12M5 19L12 12L19 19',
    shield:'M12 2Q16 5 20 5V12Q20 18 12 22Q4 18 4 12V5Q8 5 12 2Z'
  };
  const part=(name,cls,text)=>{
    const n=document.createElement(name);
    n.className=cls;
    if(text!=null)n.textContent=text;
    return n;
  };
  function effects(s,side) {
    const flags=global.TowerStatus?.read(s)||s.statusEffects||{}, items=[];
    const add=(id,name,value,explain)=>items.push({id,name,value,explain});
    if(side==='enemy') {
      if(flags.exposed) add('exposed','破绽','+2','破阵命中后，本回合下一张答对的词卡额外造成 2 点伤害，触发后移除。');
      if(flags.weaken) add('weaken','虚弱','−2','博识触发元素反应，本回合敌方攻击伤害减少 2 点，最低为 0。');
    } else {
      if(flags.regen) add('regen','回春','+2','调律命中后，回合末仍存活时回复 2 点生命，不超过生命上限。');
      if(s.boost>0) add('boost','蓄力','+'+s.boost,'本回合下一张答对的词卡伤害增加 '+s.boost+' 点，触发后移除。');
      if(s.player?.block>0) add('shield','护盾',s.player.block,'抵挡本回合最多 '+s.player.block+' 点伤害，回合结束后清空。');
    }
    return items;
  }
  function bar(s,side) {
    const box=part('div','tsBar');
    if (!s?.spire || !['turn','question'].includes(s.phase) || !['enemy','player'].includes(side)) {
      box.hidden=true;
      return box;
    }
    const enemy=side==='enemy', title=enemy?'减益':'增益', list=effects(s,side);
    box.dataset.side=side;
    box.dataset.empty=String(!list.length);
    box.setAttribute('role','group');
    box.setAttribute('aria-label',(enemy?'敌方':'我方')+title);
    const line=part('div','tsLine');
    line.append(part('span','tsTitle',title));
    box.append(line);
    if(!list.length) {
      const sockets=part('span','tsSockets');
      sockets.setAttribute('aria-hidden','true');
      for(let i=0;i<(enemy ? 2 : 3);i++) sockets.append(part('i','tsSocket'));
      line.append(sockets,part('span','tsNone','暂无'));
      return box;
    }
    const tip=part('div','tsTip');
    tip.id='tower-status-note-'+(++serial);
    tip.setAttribute('role','status');
    tip.hidden=true;
    box.append(tip);
    let active=null;
    function close() {
      if(active) active.setAttribute('aria-expanded','false');
      active=null;
      tip.hidden=true;
      tip.textContent='';
    }
    for (const item of list) {
      const label=item.name+' '+item.value;
      const b=part('button','tsBadge');
      b.type='button';
      b.dataset.status=item.id;
      b.setAttribute('aria-controls',tip.id);
      b.setAttribute('aria-expanded','false');
      b.setAttribute('aria-label',label+'，1 回合。'+item.explain);
      b.title=item.explain;
      const head=part('span','tsLabel');
      const glyph=part('span','tsSymbol');
      glyph.setAttribute('aria-hidden','true');
      glyph.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="'+iconPaths[item.id]+'"/></svg>';
      head.append(glyph,part('b','tsName',label));
      b.append(head,part('span','tsTime','1 回合'));
      b.addEventListener('click',()=>{
        const wasOpen=active===b;
        close();
        if(!wasOpen) {
          b.setAttribute('aria-expanded','true');
          tip.textContent=item.name+' · '+item.explain;
          tip.hidden=false;
          active=b;
        }
      });
      line.append(b);
    }
    box.addEventListener('keydown',e=>{
      if(e.key==='Escape' && active) {
        e.stopPropagation(); e.preventDefault();
        const prev=active; close(); prev.focus();
      }
    });
    return box;
  }
  global.TowerStatusUI=Object.freeze({bar});
})(window);
