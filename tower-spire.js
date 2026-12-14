/* 词界回响 · 五卷远征
   Battle-core owns victory, balances and payouts. This module owns the map.
   Only version, seed and traversed IDs go in the save; a backtrack, duplicate
   or forged node is never offered. Keep this generator/roster for v1 saves
   when introducing future layouts. Legacy three-floor saves have no .spire. */
(function (host, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tower-bestiary.js'),()=>require('./tower-formation.js'));
  else host.TowerSpire = factory(host.TowerBestiary,()=>host.TowerFormation);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (book,getFormation) {
  'use strict';

  const version = 1, perZone = 8, total = 40;
  const empty = Object.freeze({heal:0, maxHp:0, bonus:0, coins:0, shield:0});
  const camps = ['苔灯小屋','听潮栈桥','炉边小憩','温泉雪窟','月下书房'];
  const stalls = ['林中书摊','浮舟商铺','铜铃货站','雪线驿站','星轨商队'];
  // A visit is resolved once, when entering the node. Each page presents
  // three of its four local encounters. Their outcomes are visible up front.
  const stories = [
    [
      ['迷路的书虫','送它回到扉页。',{coins:7,heal:4}],
      ['苔藓小径','捡起一块树皮。',{shield:9}],
      ['林间飞信','读完树洞里的信。',{maxHp:2,heal:3}],
      ['露珠灯会','在灯下交换笔记。',{coins:5,shield:5}]
    ],[
      ['潮汐邮局','捎一封信去彼岸。',{shield:7,coins:6}],
      ['海盐茶','与水手分一杯茶。',{heal:6,maxHp:2}],
      ['回声螺','听见浪花里的低语。',{shield:12}],
      ['搁浅的货箱','帮商会搬运书箱。',{coins:9,heal:4}]
    ],[
      ['重铸笔尖','用余火淬炼笔锋。',{bonus:1,coins:3}],
      ['铜雀报时','在钟声中读完一页。',{maxHp:3,heal:3}],
      ['熔岩玻璃','将余烬封入镜片。',{shield:10,coins:4}],
      ['灰烬花园','拾起未焚尽的花。',{heal:7,coins:7}]
    ],[
      ['雪狐引路','踏着爪印走出风雪。',{heal:5,shield:9}],
      ['雪镜残章','拼合冰下的诗句。',{coins:10,maxHp:2,heal:2}],
      ['冰晶刻印','把雪花封进书里。',{shield:15}],
      ['极光长廊','沿着极光穿过山口。',{heal:8,maxHp:2}]
    ],[
      ['落星墨水','给词卡添一笔星芒。',{bonus:1,coins:6}],
      ['沉睡的星鲸','在它背上休息片刻。',{heal:9,shield:8}],
      ['封存的星图','循着星光抄下坐标。',{maxHp:3,heal:6,coins:4}],
      ['星环回廊','借星轨的力量前行。',{shield:16,coins:3}]
    ]
  ];

  function normalize(seed) {
    if (Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff) return seed >>> 0;
    let n = 2166136261;
    for (const ch of String(seed)) n = Math.imul(n ^ ch.codePointAt(0), 16777619);
    return n >>> 0;
  }
  // Integer-only choices and canonical input order: no Date, Math.random,
  // locale collation or battle deck RNG participates in route generation.
  function dice(seed) {
    let state = seed;
    return n => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) % n;
    };
  }
  function shuffle(list, roll) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = roll(i+1);
      [out[i],out[j]] = [out[j],out[i]];
    }
    return out;
  }
  function describe(fx) {
    return [
      fx.maxHp && '生命上限 +'+fx.maxHp+'（上限 60）',
      fx.heal && '回复 '+fx.heal+' 生命',
      fx.shield && '下场初始护盾 +'+fx.shield,
      fx.bonus && '本局词卡伤害 +'+fx.bonus+'（上限 +7）',
      fx.coins && '金币 +'+fx.coins
    ].filter(Boolean).join('，')+'。';
  }

  // The two common stops break long battles into runs of at most three.
  // Rest is always reachable. The adjacent lanes grant access to different
  // opportunities, and a branch is never forced to face an elite.
  function chapter(zone, seed) {
    const roll = dice(normalize('spire:'+version+':'+seed+':'+zone));
    const branch = (a,b,c) => roll(2) ? [a,b,c] : [c,b,a];
    const supply = () => branch('shop','rest','event');
    const types = [
      zone ? ['fight',null,'fight'] : [null,'fight',null],
      zone ? branch('elite','fight','fight') : ['fight',null,'fight'],
      supply(),
      branch('elite','fight','fight'),
      branch('fight','fight','event'),
      branch('fight','fight','elite'),
      supply(),
      [null,'boss',null]
    ];
    const zoneName = book.zones[zone];
    const locals = book.monsters.filter(m => m.zone === zone)
      .sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const pool = (rank, kind) => {
      const count = types.flat().filter(t => t === kind).length;
      const roster = locals.filter(m => m.rank === rank && m.id !== 'slime');
      const starter = !zone && rank === 'normal' ? [locals.find(m => m.id === 'slime')] : [];
      // Sample before sorting so every monster can appear, including in the
      // very first zone. Later slots introduce progressively heavier enemies.
      const picks = shuffle(roster,roll).slice(0,count-starter.length)
        .sort((a,b) => a.hp - b.hp);
      return starter.concat(picks);
    };
    const monsters = {fight:pool('normal','fight'),elite:pool('elite','elite'),boss:pool('boss','boss')};
    const events = shuffle(stories[zone],roll);
    return types.map((row,i) => {
      const stage = zone*perZone+i+1;
      return row.flatMap((kind,lane) => {
        if (!kind) return [];
        const base = {id:stage+'-'+lane,stage,floor:i+1,lane,zone,zoneName,kind};
        if (monsters[kind]) {
          const foe = monsters[kind].shift();
          if (!foe) throw new RangeError(zoneName+' 缺少怪物：'+kind);
          return [{...base,monsterId:foe.id,name:foe.name,hp:foe.hp,reward:foe.reward,
            description:foe.description || foe.tip || foe.trait, effect:empty}];
        }
        let name, text, fx;
        if (kind === 'rest') {
          name = camps[zone]; text = ''; fx = {heal:10+zone};
        } else if (kind === 'shop') {
          name = stalls[zone]; text = '可进市场补给。'; fx = {coins:10+zone};
        } else {
          [name,text,fx] = events.pop();
        }
        const effect = Object.freeze({...empty,...fx});
        return [{...base,monsterId:null,name,hp:0,reward:effect.coins,description:text+describe(effect),effect}];
      });
    });
  }

  // A single map is enough for a live session. Every object reachable from
  // the cache is frozen, so preview labels cannot alter rewards or topology.
  let cached;
  function mapFor(seed) {
    if (cached?.seed === seed) return cached;
    const rows = Array.from({length:total/perZone},(_,z) => chapter(z,seed)).flat();
    const index = new Map();
    const forks = dice(normalize("bridges:"+seed));
    rows.forEach((row,i) => {
      const next = rows[i+1] || [];
      row.forEach(n => {
        let links = next.filter(m => Math.abs(n.lane-m.lane) <= 1);
        // A broken outer bridge sometimes narrows a three-way crossing.
        // Both side paths still reach that branch; the centre remains safe.
        if (links.length === 3 && forks(3) !== 0) links = forks(2) ? links.slice(1) : links.slice(0,2);
        n.next = Object.freeze(links.map(m => m.id));
        index.set(n.id,Object.freeze(n));
      });
      Object.freeze(row);
    });
    cached = {seed,rows,index};
    return cached;
  }

  function create(seed=0) {
    const key = normalize(seed);
    return {version,seed:key,history:[mapFor(key).rows[0][0].id]};
  }
  function current(s) {
    if (s?.version !== version || !Number.isInteger(s.seed) || s.seed < 0 || s.seed > 0xffffffff ||
        !Array.isArray(s.history) || !s.history.length || s.history.length > total) return null;
    const map = mapFor(s.seed);
    let n = map.rows[0][0];
    if (s.history[0] !== n.id) return null;
    for (let i=1; i<s.history.length; i++) {
      if (!n.next.includes(s.history[i])) return null;
      n = map.index.get(s.history[i]);
    }
    return n;
  }
  const valid = s => !!current(s);
  // A legacy encounter intentionally stays solo even if this particular
  // node would roll a group on a fresh visit. Never regenerate saved HP,
  // intent, targeting, or pending choices from the seed.
  function validFormation(s) {
    const node=current(s?.spire);
    if (!node?.monsterId || node.stage!==s.stage) return false;
    const {enemies,targetIndex,enemy}=s;
    if (enemies===undefined) return targetIndex===undefined &&
      s.question?.targetIndex===undefined && node.monsterId===enemy?.id;
    if (!Array.isArray(enemies) || enemies.length<2 || enemies.length>3 ||
        !Number.isInteger(targetIndex) || !enemies[targetIndex] ||
        (s.phase==='question' && s.question?.targetIndex!==targetIndex)) return false;
    const roster=getFormation()?.preview(node,s.spire.seed);
    const count=n=>Number.isSafeInteger(n) && n>=0;
    if (roster?.length!==enemies.length) return false;
    for (let i=0;i<enemies.length;i++) {
      const e=enemies[i];
      if (!e || e.slot!==i || e.id!==roster[i].id || e.role!==roster[i].role ||
          !count(e.hp) || !count(e.maxHp) || !e.maxHp || e.hp>e.maxHp || !count(e.block) ||
          !count(e.intent?.damage) || !count(e.intent.block)) return false;
    }
    const selected=enemies[targetIndex];
    if (enemy?.id!==selected.id || enemy.slot!==targetIndex || enemy.hp!==selected.hp ||
        enemy.boss!==selected.boss || node.monsterId!==enemies[0].id) return false;
    return ['victory','complete'].includes(s.phase)
      ? targetIndex===0 && enemies.every(e=>e.hp===0)
      : selected.hp>0;
  }
  function choices(s) {
    const n = current(s);
    return n ? n.next.map(id => mapFor(s.seed).index.get(id)) : [];
  }
  function advance(s,id) {
    const n = current(s);
    if (!n?.next.includes(id)) return null;
    return {version,seed:s.seed,history:s.history.concat(id)};
  }
  function view(s,hpFn,readonly=false) {
    const here = current(s);
    if (!here) return null;
    // While a guardian is still alive, do not mark its chapter completed.
    const next = readonly && here.kind === 'boss' ? [] : choices(s);
    const focus = next[0] || here;
    const offset = focus.zone*perZone;
    const rows = mapFor(s.seed).rows.slice(offset,offset+perZone);
    const adjust = n => {
      if (typeof hpFn !== 'function' || !n.monsterId) return n;
      const hp = hpFn(book.byId(n.monsterId));
      return Number.isFinite(hp) && hp > 0 ? {...n,hp:Math.round(hp)} : n;
    };
    return {seed:s.seed,zone:focus.zone,zoneName:focus.zoneName,stage:here.stage,total,
      rows:rows.map(row=>row.map(adjust)), current:adjust(here), choices:next.map(adjust),
      history:s.history.slice(),done:!readonly && !next.length};
  }
  return Object.freeze({version,perZone,total,create,valid,validFormation,current,choices,advance,view});
});
