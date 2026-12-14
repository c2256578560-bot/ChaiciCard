/* The next turn is already saved when this renderer starts. Use the resolved
   intent, not the freshly drawn one, including weakness, shields and regen. */
(function (host) {
  'use strict';
  const os = host.matchMedia('(prefers-reduced-motion: reduce)');
  const running = new WeakMap();
  const poses = {
    attack: [[0,'none'],[.18,'translate(11%,4%) scale(1.06,.91)'],[.42,'translate(-87%,-9%) rotate(-11deg) scale(1.12,.98)'],[.57,'translate(-68%,6%) rotate(-4deg)'],[1,'none']],
    guard: [[0,'none'],[.30,'translateY(11%) scale(1.16,.82)'],[.52,'translateY(-5%) scale(.94,1.08)'],[1,'none']],
    charge: [[0,'none'],[.25,'translate(8%,8%) scale(.90,1.04)'],[.49,'translate(14%,-6%) scale(1.04)'],[.58,'translate(-24%,-6%) rotate(-9deg) scale(1.05)'],[.72,'translate(9%,2%) scale(.96)'],[1,'none']],
    stagger: [[0,'none'],[.25,'translate(9%,4%) rotate(13deg)'],[.47,'translate(-45%,9%) rotate(-8deg) scaleY(.9)'],[1,'none']]
  };
  const timing = {attack:[610,256],guard:[650,280],charge:[900,587],stagger:[560,263]};
  const svgNS = 'http://www.w3.org/2000/svg';
  const make = (tag, attributes={}) => {
    const node = document.createElementNS(svgNS,tag);
    for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
    return node;
  };
  const shape = (parent,d,attrs={}) => parent.appendChild(make('path',{d,...attrs}));
  const text = (parent,cls,value) => {
    const node = document.createElement('span');
    node.className = cls;
    node.textContent = value;
    parent.append(node);
  };

  function draw(field, kind, incoming, loss, absorbed, armor, animate, hitAt) {
    const fx = make('svg',{class:'ccq-enemyFX',viewBox:'0 0 450 180',preserveAspectRatio:'none','aria-hidden':'true'});
    field.append(fx);
    function ward(x,y,delay,player) {
      const group = make('g',{class:player?'ccq-wardenHero':'ccq-wardenFoe',transform:'translate('+x+' '+y+')'});
      fx.append(group);
      const shield = shape(group,'M0 -41Q21 -37 34 -30V-5Q31 20 0 37Q-31 20 -34 -5V-30Q-21 -37 0 -41Z',
        {stroke:'currentColor','stroke-width':2.6,fill:'currentColor','fill-opacity':.18,'stroke-linejoin':'round'});
      shape(group,'M0 -23L4 -7 20 -2 4 3 0 19 -4 3 -20 -2 -4 -7Z',{fill:'currentColor','fill-opacity':.74});
      shield.setAttribute('vector-effect','non-scaling-stroke');
      animate(group,[{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.49},{opacity:0}],425,delay);
    }
    const trace = (d,width,delay,duration) => {
      const path = shape(fx,d,{fill:'none',stroke:'currentColor','stroke-width':width,'stroke-linecap':'round',pathLength:1,'stroke-dasharray':1});
      animate(path,[{strokeDashoffset:'1',opacity:0},{opacity:.8,offset:.30},{strokeDashoffset:'-1',opacity:0}],duration,delay,'ease-out');
    };
    if (kind==='charge') {
      const ring = make('ellipse',{cx:333,cy:84,rx:35,ry:14,transform:'rotate(-24 333 84)',fill:'none',stroke:'currentColor','stroke-width':3});
      fx.append(ring);
      animate(ring,[{opacity:0},{opacity:.80,offset:.43},{opacity:0}],461,10);
    }
    if (incoming && (kind==='charge' || kind==='guard')) {
      const bolt = make('g');
      fx.append(bolt);
      shape(bolt,'M-17 0L-5 -8 6 -4 29 -10 19 0 29 10 6 4 -5 8Z',{fill:'currentColor'});
      animate(bolt,[{opacity:0,transform:'translate(329px,82px) scale(.70)'},{opacity:1,offset:.24},
        {opacity:.96,offset:.94},{opacity:0,transform:'translate(111px,119px)'}],220,hitAt-220,'cubic-bezier(.47,.18,.75,.53)');
      trace('M324 82Q228 72 110 119',kind==='charge'?7:3,hitAt-190,270);
    } else if (incoming) {
      trace(kind==='stagger'?'M228 103Q184 147 111 117':'M252 72Q188 154 104 115',kind==='stagger'?4:7,hitAt-146,338);
    }
    if(absorbed) ward(116,105,hitAt-30,true);
    if(armor) ward(333,95,hitAt+75,false);
    if(loss) {
      const impact = shape(fx,'M103 115L132 82 120 106 143 101 116 123 129 129 99 125 85 136 94 119 78 118Z',
        {fill:'#ffd4bf','stroke':'#ee845d','stroke-width':2});
      animate(impact,[{opacity:0},{opacity:.94,offset:.26},{opacity:0}],235,hitAt);
    }
    return fx;
  }

  function play(field, previous, next) {
    const intent = previous?.enemy?.intent;
    if (!field?.isConnected || !intent || previous.phase !== 'turn' || !next || next === previous ||
        !['turn','defeat'].includes(next.phase) || previous.enemy.id!==next.enemy?.id ||
        (next.phase==='turn' && next.turn <= previous.turn)) return;
    const arena = field.closest('.ccq-arena');
    const foe = field.querySelector('.ccq-foe');
    if (!arena || !foe) return;
    running.get(field)?.();
    const forecast = host.ChaiciBattleCore?.forecast(previous);
    const n = value => Math.max(0,Math.floor(Number(value)||0));
    const loss = n(forecast?.loss ?? (previous.player.hp - next.player.hp));
    const incoming = n(forecast?.incoming ?? intent.damage);
    const absorbed = n(forecast?.absorbed ?? Math.min(previous.player.block,incoming));
    const armor = next.phase==='defeat'?0:Math.min(n(intent.block),n(next.enemy.block));
    const kind = Object.hasOwn(poses,intent.kind)?intent.kind:'attack';
    const mutedMotion = os.matches || document.body.classList.contains('quiet') || typeof foe.animate !== 'function';
    const actor = field.querySelector('.heroRig');
    const badge = document.createElement('div');
    badge.className = 'ccq-enemyResult';
    badge.dataset.result = loss?'hit':absorbed?'block':'clear';
    badge.setAttribute('role','status');
    badge.setAttribute('aria-atomic','true');
    const timers = [], animations = [];
    let fx = null;
    const schedule = (fn,delay) => timers.push(setTimeout(fn,delay));
    function animate(node, frames, duration, delay=0, easing='ease-in-out') {
      animations.push(node.animate(frames,{duration,delay,easing,fill:'both'}));
    }
    function describe() {
      if(!badge.isConnected)return;
      const name = {charge:'蓄力释放',guard:armor?'怪物架盾':'怪物出招',stagger:'蓄力打断',attack:'怪物突袭'}[kind];
      text(badge,'ccq-enemyMove',name);
      if(loss) text(badge,'ccq-enemyLoss','生命 −'+loss);
      if(absorbed) text(badge,'ccq-enemyBlock','格挡 '+absorbed);
      if(armor) text(badge,'ccq-enemyArmor','敌盾 +'+armor);
      if(!loss && !absorbed && !armor) text(badge,'ccq-enemyBlock','未受伤');
    }
    function clean() {
      timers.forEach(clearTimeout);
      animations.forEach(a=>a.cancel());
      fx?.remove();
      if(actor) delete actor.dataset.enemyHit;
      badge.remove();
      arena.dataset.enemyMotion='idle';
      running.delete(field);
    }
    running.set(field,clean);
    arena.dataset.enemyMotion=mutedMotion?'static':kind;
    field.append(badge);
    if(mutedMotion) {
      describe();
      schedule(clean,2700);
      return;
    }
    const [duration,hitAt] = timing[kind];
    animate(foe,poses[kind].map(([offset,transform])=>({offset,transform})),duration);
    if(loss && actor) {
      actor.dataset.enemyHit='true';
      animate(actor,[[0,'none'],[.23,'translate(-19%,3%) rotate(-10deg)'],[.58,'translate(-9%,-3%) rotate(4deg)'],[1,'none']]
        .map(([offset,transform])=>({offset,transform})),365,hitAt);
      schedule(()=>delete actor.dataset.enemyHit,hitAt+370);
    }
    fx = draw(field,kind,incoming,loss,absorbed,armor,animate,hitAt);
    schedule(describe,hitAt);
    schedule(()=>fx.remove(),hitAt+520);
    schedule(clean,hitAt+2360);
  }
  host.TowerEnemyMotion = Object.freeze({play});
})(window);
