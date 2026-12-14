/* 词界回响：星路图。Only the owning battle controller commits movement.
 * mount(host, TowerSpire.view(run.spire), node => travel(node.id))
 * The view can be read-only. A failed commit should return false or remount.
 */
(function (world) {
  'use strict';
  const labels = { fight:'遭遇', elite:'精英', boss:'首领', rest:'休整', event:'奇遇', shop:'商店' };
  const paths = {
    fight:'M11 3C8 7 3 8 3 15C3 23 21 23 21 15C21 9 16 8 15 5C14 7 12 6 11 3ZM7 13L10 15M17 13L14 15',
    elite:'M3 5L8 8L12 4L16 8L21 5L19 16L12 21L5 16Z M8 12L10 14M16 12L14 14',
    boss:'M3 8L8 12L12 4L16 12L21 8L19 17H5ZM6 20H18',
    rest:'M3 10H17V15Q17 21 10 21Q3 21 3 15ZM17 11C23 10 23 17 17 17M7 3Q5 5 7 7M13 3Q11 5 13 7',
    event:'M12 2Q13 10 21 12Q13 14 12 22Q10 14 3 12Q10 10 12 2ZM19 2V6M17 4H21',
    shop:'M2 10L5 4H19L22 10Q20 14 17 11Q14 14 12 11Q9 14 7 11Q4 14 2 10ZM4 14V21H20V14M10 21V16H14V21',
    check:'M4 12L10 18L20 6', flag:'M6 22V3M7 5Q10 2 13 5Q16 7 20 5V14Q16 16 13 14Q10 11 7 14',
    arrow:'M4 12H20M13 5L20 12L13 19',lock:'M5 11H19V21H5ZM8 11V7A4 4 0 0 1 16 7V11M12 15V17'
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const kind = n => Object.hasOwn(labels, n.kind) ? n.kind : 'fight';
  const badge = n => labels[kind(n)];
  const icon = key => '<svg aria-hidden="true" class="saGlyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[key] + '"/></svg>';
  const pad = n => String(n).padStart(2, '0');
  const num = n => Math.max(0, Number(n) || 0);
  const isFight = n => ['fight','elite','boss'].includes(n.kind);
  const safeView = v => ({...v, rows:v.rows || [], choices:v.done ? [] : (v.choices || [])});
  const currentID = v => v.current?.id;
  const activeChoice = v => v.choices.find(n => n.id === v.selectedId) || v.choices[0];
  const controllers = new WeakMap();

  // Layered silhouettes are intentionally separate from the playable SVG paths.
  function horizon(zone) {
    const scenes = [
      'M0 116L23 63L16 62L33 32L45 63L39 64L63 116L55 117L70 80L64 80L78 53L90 78L85 78L119 141L160 175L290 155L320 78L314 78L335 38L351 78L346 78L366 119L378 60L372 60L386 29L400 62V180H0Z',
      'M0 122L45 138L57 121L57 70L52 70L62 57L72 70L68 70L75 131L121 144L183 145L177 137L215 137L210 144L302 141L288 134L339 134L333 141L400 126L400 180H0ZM199 106L199 134L182 134ZM205 115L205 134L215 134ZM305 84L305 130L286 130ZM311 104L311 130L338 130Z',
      'M0 110L19 97V52L14 52L30 26L46 52H41V94L57 103V66L70 51L83 66V111L133 110L200 149L311 101V67L329 29L347 67V103H362V77H373V87H384V77H400V180H0Z',
      'M0 96L46 35L79 71L87 61L160 135L235 122L295 52L309 66L339 22L384 90L400 76L400 180H0Z',
      'M0 126H17V89H29V54H26L34 38L43 54H40V88H56V69H71Q90 0 112 69H127V90H138V119L195 154L294 129V100H309V73H331Q347 26 364 73H387V102H400V180H0Z'
    ];
    return '<svg class="saHorizon" viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 115L80 76L114 87L201 160L301 91L400 60V180H0Z" fill="#302761" opacity=".45"/>' +
      '<path fill="#161732" opacity=".72" d="'+(scenes[zone] || scenes[0])+'"/>' +
      '<path d="M0 112Q45 130 79 132T214 150T304 137T400 110V180H0Z" fill="#11152f" opacity=".68"/>' +
      Array.from({length:45},(_,i)=>'<circle cx="'+((i*i*39+79*i+32)%401)+'" cy="'+((i*i*17+71*i+3)%143)+'" r="'+(i%5===0?1:.55)+'" fill="#fff3c4" opacity=".55"/>').join('')+'</svg>';
  }

  function graph(v, selected) {
    const points = new Map(), walked = new Set(v.history || []), offered = new Set(v.choices.map(n => n.id));
    v.rows.forEach((row,col) => row.forEach(n => points.set(n.id,{x:100*col+50,y:50+100*num(n.lane),n})));
    const edges = [], stations = [];
    function edge(a,b,mode,who) {
      const mx = (a.x+b.x)/2;
      edges.push('<path class="saEdge" data-status="'+mode+'" data-via="'+esc(who)+'" data-lit="'+(!!who && selected?.id === who)+'" vector-effect="non-scaling-stroke" d="M'+a.x+' '+a.y+' C'+mx+' '+a.y+' '+mx+' '+b.y+' '+b.x+' '+b.y+'"/>');
    }
    for (const {x,y,n} of points.values()) {
      const here = n.id === currentID(v), open = offered.has(n.id), past = walked.has(n.id);
      const state = here ? 'here' : past ? 'passed' : open ? 'open' : 'locked';
      const canPick = open && !v.readonly;
      if (open && !points.has(currentID(v))) edge({x:-25,y:150},{x,y},'next',n.id);
      for (const to of n.next || []) {
        const end = points.get(to); if (!end) continue;
        const mode = past && walked.has(to) ? 'passed' : here && offered.has(to) ? 'next' : 'future';
        edge({x,y},end,mode,mode === 'next' ? to : open ? n.id : '');
      }
      const title = '第 '+n.stage+' 层，'+badge(n)+'，'+n.name+'，'+
        (here ? '当前位置' : past ? '已通过' : open ? (canPick?'可选择':'下一站') : '未开放');
      const tag = canPick ? 'button' : 'span';
      const attrs = canPick ? 'type="button" data-sa-choice="'+esc(n.id)+'" aria-pressed="'+(n.id === selected?.id)+'"' :
        'role="img"'+(here ? ' aria-current="step"' : '');
      stations.push('<'+tag+' class="saStation" '+attrs+' style="left:'+x/(v.rows.length)+'%;top:'+y/3+'%" data-kind="'+kind(n)+'" data-status="'+state+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+
        '<span class="saOrb">'+icon(here ? 'flag' : past ? 'check' : kind(n))+'</span></'+tag+'>');
    }
    const width = Math.max(1,v.rows.length)*100;
    return '<div class="saChart">'+horizon(v.zone)+'<div class="saTracks"><svg aria-hidden="true" class="saWires" viewBox="0 0 '+width+' 300" preserveAspectRatio="none" fill="none">'+edges.join('')+'</svg>'+
      stations.join('')+'</div><div class="saFloors" aria-hidden="true">'+v.rows.map(row =>
        '<span data-hot="'+(row[0]?.stage === selected?.stage)+'">'+pad(row[0]?.stage)+'</span>').join('')+'</div></div>';
  }

  // Preview and resolver share the same seed, encounter and scaled HP.
  // No fight is rolled by opening a map. Legacy maps stay fully functional.
  function formation(v,n) {
    if (!n.monsterId || !Number.isInteger(v.seed)) return [];
    return world.TowerFormation?.preview(n,v.seed) || [];
  }

  function routeCard(v,n,selected) {
    const roster = formation(v,n);
    const multi = roster.length > 1;
    const caption = badge(n)+(multi ? ' · '+roster.length+' 敌' : '');
    let picture = '';
    const bestiary = world.TowerBestiary;
    if (n.monsterId && bestiary?.byId?.(n.monsterId) && bestiary.dataUri) {
      picture = (multi ? roster.map(e=>e.id) : [n.monsterId]).map(id=>{
        const uri = bestiary.dataUri(id);
        return uri.startsWith('data:image/svg+xml') ? '<img alt="" src="'+esc(uri)+'">' : '';
      }).join('');
    }
    const gain = isFight(n) ? '<span class="saStats"><span>'+num(n.hp)+' 生命</span><span>+'+num(n.reward)+' 金币</span></span>' : '';
    return '<button class="saCard" type="button" data-sa-choice="'+esc(n.id)+'" data-kind="'+kind(n)+'" aria-pressed="'+(n.id === selected?.id)+'">'+
      '<span class="saPicture'+(multi?' saTeam':'')+'" aria-hidden="true">'+(picture || icon(kind(n)))+'</span><span class="saBadge">'+caption+'</span>'+
      '<strong>'+esc(n.name)+'</strong>'+gain+'<span class="saChosen" aria-hidden="true">'+icon('check')+'</span></button>';
  }

  function detail(v, n) {
    const after = v.rows.flat().filter(f => n.next?.includes(f.id));
    const kinds = [...new Set(after.map(badge))];
    const roster = formation(v,n);
    const multi = roster.length>1;
    const reward = isFight(n) ? (multi ? '合计 ' : '')+num(n.hp)+' 生命 · +'+num(n.reward)+' 金币' : '';
    const escorts = multi ? '<div class="saWings">'+roster.slice(1).map(e=>
      '<span><b>'+esc(e.roleLabel)+'</b> '+esc(e.name)+' '+num(e.hp)+'</span>').join('')+'</div>' : '';
    const counter = multi ? '联招可打断支援。' : '';
    const description = n.description || world.TowerBestiary?.byId?.(n.monsterId)?.description || '';
    return '<div class="saDetailTitle">'+icon(kind(n))+'<b>'+esc(n.name)+'</b><span>'+reward+'</span></div>'+
      escorts+'<div class="saDescription">'+esc(counter+description)+'</div>'+
      (kinds.length ? '<span class="saBeyond">之后可去：'+kinds.join(' / ')+'</span>' : '');
  }

  function render(input) {
    const v = safeView(input), selected = activeChoice(v);
    const zone = Math.min(4,num(v.zone)), numZone = zone+1;
    const crossing = v.current && v.current.zone !== zone;
    const current = v.current ? (crossing ? '来自 · ' : '当前 · ')+v.current.name : '准备出发';
    const side = v.done ? '已到塔顶' : v.readonly ? '后续路线' : '选择下一站';
    const pos = v.current?.stage || v.stage || 0;
    const progress = '<div class="saChapters" aria-label="第 '+numZone+' 章，共 5 章" role="img">'+
      Array.from({length:5},(_,i)=>'<i data-progress="'+(i===zone?'here':i<zone?'past':'next')+'"></i>').join('')+'</div>';
    return '<section class="spireAtlas" data-zone="'+zone+'" data-readonly="'+!!v.readonly+'" aria-label="单词塔路线">'+
      '<div class="saSky"><div class="saHead"><div><div class="saKicker">'+(crossing?'下一章 · ':'')+'第 '+pad(numZone)+' 章</div><h2 tabindex="-1" data-sa-focus>'+esc(v.zoneName)+'</h2></div>'+
      '<div class="saProgress"><b>第 '+num(pos)+' / '+num(v.total)+' 层</b>'+progress+'</div></div>'+
      graph(v,v.readonly ? null : selected)+
      '<div class="saLegend">'+Object.keys(labels).map(key=>'<span>'+icon(key)+labels[key]+'</span>').join('')+'</div>'+
      '<div class="saLegendNote"><span>'+icon('flag')+esc(current)+'</span><span>'+icon('lock')+'暗色节点未开放</span></div></div>'+
      '<div class="saRight"><div class="saNext"><strong>'+side+'</strong>'+(selected?'<span>第 '+num(selected.stage)+' 层</span>':'')+'</div>'+
      (selected && !v.readonly ? '<div class="saCards" role="group" aria-label="选择路线">'+v.choices.map(n=>routeCard(v,n,selected)).join('')+'</div>'+
        '<div class="saDetail" aria-live="polite" aria-atomic="true">'+detail(v,selected)+'</div>'+
        '<button type="button" class="saTravel" data-sa-go>前往'+esc(selected.name)+icon('arrow')+'</button>' :
        (v.done && v.current ? [v.current] : v.choices).map(n=>'<div class="saDetail">'+detail(v,n)+'</div>').join(''))+'</div></section>';
  }

  function bind(host, input, onPick) {
    const atlas = host.querySelector('.spireAtlas');
    if (!atlas) return null;
    const focus = atlas.querySelector('[data-sa-focus]');
    const old = controllers.get(atlas); if (old) atlas.removeEventListener('click',old);
    const v = safeView(input);
    const go = atlas.querySelector('[data-sa-go]');
    if (!go || v.readonly) return focus;
    if (typeof onPick !== 'function') { go.disabled = true; return focus; }
    let selected = activeChoice(v), busy = false;
    function lock(value) {
      busy = value;
      atlas.querySelectorAll('button').forEach(el=>{el.disabled=value;});
    }
    function choose(n) {
      selected = n;
      atlas.querySelectorAll('[data-sa-choice]').forEach(el=>
        el.setAttribute('aria-pressed',String(el.dataset.saChoice === n.id)));
      atlas.querySelectorAll('.saEdge').forEach(el=>{el.dataset.lit=String(el.dataset.via === n.id);});
      atlas.querySelector('.saDetail').innerHTML = detail(v,n);
      go.innerHTML = '前往'+esc(n.name)+icon('arrow');
    }
    function handle(event) {
      const control = event.target.closest('[data-sa-choice],[data-sa-go]');
      if (!control || !atlas.contains(control) || busy || control.disabled) return;
      if (control !== go) {
        const next = v.choices.find(n=>n.id === control.dataset.saChoice);
        if (next && next !== selected) choose(next);
        return;
      }
      if (!selected || !atlas.isConnected) return;
      lock(true);
      try {
        const result = onPick(selected);
        if (result === false) lock(false);
        else if (result && typeof result.then === 'function') result.then(ok=>{if(ok===false) lock(false);},()=>lock(false));
      } catch (error) { lock(false); throw error; }
    }
    controllers.set(atlas,handle);
    atlas.addEventListener('click', handle);
    return focus;
  }
  function mount(host, view, onPick) { host.innerHTML = render(view); return bind(host, view, onPick); }
  const api = Object.freeze({render,bind,mount});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else world.TowerSpireUI = api;
})(typeof window !== 'undefined' ? window : globalThis);
