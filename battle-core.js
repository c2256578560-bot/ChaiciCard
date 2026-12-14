/* 拆词 · 词境远征. Pure, serializable state. The caller supplies collected cards only.
   start(owned, {tower:true, randomPool:true, elementLevels, seed}) samples all owned cards.
   advance(run, reward, route, {entries:owned, elementLevels, weights}) refreshes a floor.
   One state = one run, including the RNG, draw/discard piles and pending question.
   No access to DOM, localStorage, currency or the spelling-review system. */
(function (host, factory) {
  'use strict';
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else host.ChaiciBattleCore = core;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const foes = [
    { id: 'slime', name: '墨滴怪', hp: 29, moves: [[6,0], [4,4], [9,0]] },
    { id: 'owl', name: '夜读枭', hp: 44, moves: [[9,0], [5,6], [13,0]] },
    { id: 'dragon', name: '噬页龙', hp: 65, moves: [[11,0], [7,7], [16,0], [8,4]] }
  ];
  // Each move lists damage, shield and (optionally) a counter condition.
  // The move once announced is binding: crossing half HP never raises the
  // forecast retroactively. Both bosses can be outplayed without buying items.
  const tower = [
    [
      {id:'slime', name:'墨滴怪', hp:35, coins:10,
        moves:[[6,0],[4,4],[9,0]], tip:'看清敌方意图，答对相近词性的词卡可以联招。'}
    ],
    [
      {id:'owl', name:'夜读枭', hp:52, coins:14,
        moves:[[7,0],[4,5],[11,0]], rest:8,
        description:'借灯休息，进场回复 8 点生命。', tip:'第三回合会猛扑，提前留意它的意图。'},
      {id:'eclipse', name:'蚀月枭', hp:67, coins:26, elite:true,
        moves:[[10,4],[6,8],[15,0]], power:1,
        description:'精英战。获胜后，本局每张词卡伤害再 +1。', tip:'每三回合猛扑一次，击败后获得额外战力。'}
    ],
    [
      {id:'dragon', name:'噬页龙', hp:124, coins:25, boss:true,
        moves:[[9,0],[0,7],[19,0,'combo']], fury:[[12,0],[5,8],[24,0,'combo']],
        description:'联招打断蓄力。半血后攻击增强。',
        tip:'蓄力时用联合技、共鸣或奥义打断重击。半血后下回合狂暴。'},
      {id:'prism', name:'镜霜龙', hp:122, coins:30, boss:true,
        moves:[[6,12],[20,0,'shield'],[8,0]], fury:[[8,17],[25,0,'shield'],[12,0]],
        description:'破盾打断蓄力。半血后护盾变厚。',
        tip:'蓄力时击破冰盾，重击就会被打断。半血后下回合狂暴。'}
    ]
  ];
  const towerFoes = Object.fromEntries(tower.flat().map(f => [f.id, f]));
  const rewards = [
    { id:'edge', label:'锋芒书签', description:'本次远征，每张词卡伤害 +2，可叠加。' },
    { id:'spring', label:'晨露书签', description:'生命上限 +5，并立即回复 15 点生命。' }
  ];
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  function hash(key) {
    let h = 2166136261;
    for (const ch of String(key)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
    return h >>> 0;
  }
  function random(s) {
    s._seed = (Math.imul(1664525, s._seed) + 1013904223) >>> 0;
    return s._seed / 4294967296;
  }
  // Only mutate new, local arrays; the previous state can safely be kept by callers.
  function shuffle(s, list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random(s) * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // Remove word-revealing examples and inflection notes. Keep the first complete
  // usable sense rather than cutting a fixed number of Chinese characters.
  function gloss(text) {
    const clean = text.normalize('NFC').replace(/[（(][^（）()]*[）)]/g,'')
      .replace(/[（(][^（）()]*[）)]/g,'') // An inflection note can itself contain a parenthesis.
      .replace(/(?:[A-Za-z]+\s+)?(?:adj|adv|vt|vi|n|v|prep|conj|pron|det|art|aux|num|interj|int)\./gi, ';');
    const pieces = clean.split(/[;；.。]/).map(x => x.trim())
      .filter(x => /[\u3400-\u9fff]/.test(x) && !/^[A-Za-z /-]+的(?:过去|比较|最高|宾格|现在|第[一二三]|复数|所有格)/.test(x));
    const sense = (pieces[0] || clean).replace(/^(?:[A-Za-z]+\s+)+/,'');
    return sense.replace(/[A-Za-z]+(?:['’‐-][A-Za-z]+)*/g,'…').replace(/\s+/g,' ').trim() || text;
  }

  const capped = (n, max) => Number.isFinite(n) ? Math.max(0,Math.min(max,Math.floor(n))) : 0;
  const levelOf = (levels, key) => levels && own(levels,key) ? capped(levels[key],5) : 0;

  function makeCard(entry, forced, level=0) {
    const {key, word, ipa, deck} = entry;
    const id = entry.tier && entry.tier.id || 'N';
    const bonus = Math.max(0, ['N','R','SR','SSR'].indexOf(id));
    const roll = hash(key) % 10;
    const type = forced || (roll < 2 ? 'heavy' : roll < 5 ? 'strike' : roll < 8 ? 'guard' : 'drain');
    const kind = type === 'heavy' ? 'strike' : type;
    const effects = {
      heavy:  ['重击', 2, 16 + bonus * 2, 0, 0],
      strike: ['突击', 1,  7 + bonus, 0, 0],
      guard:  ['守护', 1,  3 + bonus, 6 + bonus, 0],
      drain:  ['汲取', 1,  4 + bonus, 0, 2 + Math.floor(bonus / 2)]
    };
    const [label, cost, damage, block, heal] = effects[type];
    return {key, word, ipa:ipa || '', deck:deck || 'cet4', tier:{id,label:entry.tier?.label || id},
      meaning:entry.meaning, definition:entry.meaning, label, cost, kind, level, type,
      damage:damage+2*level, block:block ? block+level : 0, heal:heal ? heal+level : 0};
  }

  function comboEngine() {
    return globalThis.ChaiciTowerCombos ||
      (typeof module === 'object' && module.exports && typeof require === 'function'
        ? require('./tower-combos.js') : null);
  }

  // The first dictionary sense defines the class. Other senses can still
  // participate in a joint attack. Never reassign a tower card to fill a
  // missing role: its printed skill must match gallery, shop and battle.
  const classes = new Map([
    ['n','guard'], ['num','guard'], ['v','strike'], ['adj','boost'], ['adv','haste'],
    ['pron','drain'], ['aux','drain'], ['art','drain'], ['det','drain'], ['int','drain'],
    ['prep','link'], ['conj','link'], ['prefix','link']
  ]);
  const elements = Object.freeze([
    {id:'strike',name:'火',label:'突击'}, {id:'guard',name:'岩',label:'守护'},
    {id:'boost',name:'光',label:'蓄势'}, {id:'haste',name:'风',label:'疾风'},
    {id:'drain',name:'水',label:'汲取'}, {id:'link',name:'雷',label:'协力'},
    {id:'frost',name:'冰',label:'寒候与静止'}
  ].map(Object.freeze));
  const primaryOf = e => classes.has(e?.primary) ? e.primary : comboEngine()?.classify(e) || '';
  const baseElementOf = e => classes.get(primaryOf(e)) || 'strike';
  // A small thematic branch, not a random reshuffle: frost joins cold/weather,
  // slower movement and preservation words already in the dictionaries.
  const frostWords = new Set(('ice icy snow snowy cold frost frozen freeze freezing chill winter chilly '+
    'climate air weather conditions change environment remain remained remains maintain keeping still slow slower slowly '+
    'reduce reduction preserve preservation protect protection calm cooling temperature').split(' '));
  const frostGloss = /(?:冰雪|冰冷|冰冻|雪景|寒冷|严寒|寒冬|冷却|雪花|冰块|低温)/;
  // The CET6 list has only three function words of the water class.
  const water6 = new Set('marine irrigation hydraulic evaporate humidity drain absorb stream swamp saturate'.split(' '));
  const elementOf = e => e?.phraseElement || globalThis.PhraseMap?.get(e?.key)?.phraseElement || (e?.deck==='cet6' && water6.has(String(e.word).toLowerCase()) ? 'drain' :
    frostWords.has(String(e?.word||'').toLowerCase()) || frostGloss.test(e?.meaning || e?.definition || '')
    ? 'frost' : baseElementOf(e));
  const paths = Object.freeze([
    {id:'assault',name:'破阵',label:'伤害 +2'},
    {id:'guard',name:'守望',label:'伤害 −1，护盾 +3'},
    {id:'insight',name:'博识',label:'作为反应收尾，额外伤害 +2'},
    {id:'support',name:'调律',label:'伤害 −1，回复 +2'},
    {id:'vanguard',name:'引锋',label:'伤害 −1，本回合下一张正确词卡伤害额外 +2'},
    {id:'swift',name:'逐风',label:'伤害 −1，本回合首次返能 +1（与疾风共用）'}
  ].map(Object.freeze));
  function pathOf(entry) {
    const k = String(entry?.key || entry?.word || '');
    // Spell shape is already used by word traits; a separate stable hash
    // gives each element several tactical paths without a runtime reroll.
    return paths[hash('path/'+k)%paths.length].id;
  }
  function reactionEffect(r) {
    return [r.damage && '伤害 +'+r.damage,r.block && '护盾 +'+r.block,r.heal && '回复 +'+r.heal].filter(Boolean).join(' · ');
  }
  const reactions = Object.freeze([
    ['melt','霜融','strike','frost',5,0,0],
    ['freeze','冻结','frost','drain',0,6,0],
    ['forge','熔铸','strike','guard',2,4,0],
    ['wildfire','燎原','strike','haste',4,0,0],
    ['surge','涌雷','drain','link',4,0,1],
    ['flare','引辉','boost','link',3,3,0],
    ['squall','霜岚','haste','frost',2,3,0]
  ].map(([id,label,a,b,damage,block,heal])=>{
    const r={id,label,elements:Object.freeze([a,b]),damage,block,heal};
    return Object.freeze({...r,effect:reactionEffect(r)});
  }));
  function reactionFor(previous,current) {
    if(!previous || !current || (previous.key && previous.key===current.key))return null;
    const a=previous.element||elementOf(previous), b=current.element||elementOf(current);
    if(a===b)return null;
    const recipe=reactions.find(r=>r.elements.includes(a)&&r.elements.includes(b));
    if(!recipe)return null;
    const pathBonus=(current.path||pathOf(current))==='insight'?2:0;
    const result={...recipe,damage:recipe.damage+pathBonus,pathBonus};
    return {...result,effect:reactionEffect(result)+(pathBonus?' · 含博识 +2':'')};
  }

  // These are spelling clues, not phonetic guesses. The glyphs in the trait
  // come directly from the word. A trait adds one point, never per rank.
  function traitOf(entry) {
    const word = (entry?.word || '').trim().normalize('NFC').toLowerCase();
    const letters = Array.from(word).filter(ch => /\p{L}/u.test(ch));
    const pair = word.match(/([a-z])\1/), ending = word.match(/(tion|ment|ness|ing|ful|ly|ed|er)$/);
    const clue = pair ? ['double',pair[0]+' 双生','heal'] :
      ending ? ['tail','-'+ending[0]+' 尾印','damage'] :
      letters.length <= 3 ? ['quick',letters.length+' 字闪击','damage'] :
      letters.length >= 7 ? ['long',letters.length+' 字长城','block'] :
      /^[aeiou]/.test(word) ? ['initial',letters[0]+' 泉涌','heal'] :
      /[bcdfghjklmnpqrstvwxyz]{2}$/.test(word) ? ['cluster',word.slice(-2)+' 追击','damage'] :
      ['seal',letters.slice(-1).join('')+' 尾盾','block'];
    const [id,name,stat] = clue;
    return {id,name,effect:({damage:'伤害',heal:'回复',block:'护盾'})[stat]+' +1',
      damage:0,block:0,heal:0,[stat]:1};
  }
  function preview(entry, level=0, {legacy=false}={}) {
    const rank = capped(level,5);
    const id = entry.tier?.id || 'N';
    const bonus = Math.max(0, ['N','R','SR','SSR'].indexOf(id));
    const primary = primaryOf(entry);
    const kind = classes.get(primary) || 'strike';
    const element = legacy ? kind : elementOf(entry);
    const path = legacy ? null : pathOf(entry);
    const trait = traitOf(entry);
    // label, base damage, shield, healing, bonus to next correct card, energy refund
    const effects = {
      guard:['守护',4,6+bonus,0,0,0],
      strike:['突击',9,0,0,0,0],
      boost:['蓄势',5,0,0,3,0],
      haste:['疾风',4,0,0,0,1],
      drain:['汲取',5,0,2+Math.floor(bonus/2),0,0],
      link:['协力',4,3+bonus,1,0,0]
    };
    const [label,base,shield,healing,baseBoost,baseRefund] = effects[kind];
    const boost=baseBoost+(path==='vanguard'?2:0);
    const refund=Math.max(baseRefund,path==='swift'?1:0);
    const damage=base+bonus+2*rank+trait.damage+(path==='assault'?2:path==='insight'||!path?0:-1);
    const block=(shield ? shield+rank : 0)+trait.block+(path==='guard'?3:0);
    const heal=(healing ? healing+rank : 0)+trait.heal+(path==='support'?2:0);
    const effect = ['伤害 '+damage,block && '护盾 +'+block,heal && '回复 +'+heal,
      boost && '本回合下一张答对的牌伤害 +'+boost,refund && (legacy?'每回合首次疾风返还 1 能量':'本回合首次返能牌返还 1 能量')].filter(Boolean).join(' · ');
    return {key:entry.key, word:entry.word, ipa:entry.ipa || '', deck:entry.deck || 'cet4',
      tier:{id,label:entry.tier?.label || id}, meaning:entry.meaning, definition:entry.meaning,
      primary, label, kind, element, ...(path ? {path} : {}), trait, type:kind, level:rank, cost:1, damage, block, heal, boost, refund, effect};
  }

  // Always derive shown numbers from the base, not the preceding hand.
  function handCard(s,key) {
    const card = s._cards[key].card;
    return {...card, damage:card.damage+s._power+s.boost, refund:s.hasteUsed ? 0 : card.refund || 0};
  }

  // Permanent upgrades are absolute, not additive on refresh. Preserve
  // temporary bookmarks and primed bonuses, including mid-question.
  function syncLevels(s, levels) {
    if (!s || !levels) return s;
    let pool = s._cards;
    for (const key of Object.keys(s._cards)) {
      // Old snapshots lack s.elements. Only those understand word-keyed ranks.
      const item = s._cards[key], level = levelOf(levels,s.elements ? item.card.element || item.card.kind : key);
      if (item.card.level === level) continue;
      if (pool === s._cards) pool = {...pool};
      pool[key] = {...item,card:s.tower ? preview(item.card,level,{legacy:!s.reactionRules}) : makeCard(item.card,item.card.type,level)};
    }
    if (pool === s._cards) return s;
    const next = {...s,_cards:pool};
    next.hand = s.hand.map(c => handCard(next,c.key));
    return next;
  }

  function spireEngine() {
    return globalThis.TowerSpire || (typeof module==='object' ? require('./tower-spire.js') : null);
  }
  function bestiary() {
    return globalThis.TowerBestiary || (typeof module==='object' ? require('./tower-bestiary.js') : null);
  }
  function statusEngine() {
    return globalThis.TowerStatus || (typeof module==='object' ? require('./tower-status.js') : null);
  }
  function formationEngine() {
    return globalThis.TowerFormation || (typeof module==='object' ? require('./tower-formation.js') : null);
  }

  // Group slots never move: slot 0 owns the node, payout and journal even if
  // defeated first. Keep enemy as the selected view for legacy card/quiz UIs.
  // Do not rely on object aliasing across JSON save/load.
  function focus(s,index) {
    s.targetIndex=index;
    s.enemy=s.enemies[index];
    s.statusEffects={...s.enemy.statusEffects,...(s.statusEffects?.regen ? {regen:true} : {})};
    return s;
  }
  function selectTarget(s,index) {
    if (s?.phase!=='turn' || s.question || !s.enemies || !Number.isInteger(index) ||
        s.targetIndex===index || !(s.enemies[index]?.hp>0)) return s;
    return focus({...s,feedback:'已锁定'+s.enemies[index].name+'。'},index);
  }
  function setTarget(s,foe) {
    s.enemy=foe;
    if (s.enemies) {
      s.enemies=s.enemies.slice();
      s.enemies[s.targetIndex]=foe;
    }
  }
  function clearGroup(s) {
    delete s.enemies;
    delete s.targetIndex;
    delete s.hex;
  }
  function openFormation(s) {
    const engine=formationEngine();
    const roster=engine?.create(s,s.enemy);
    if (!roster || roster.length<2) return;
    s.enemies=roster.map(foe=>({...foe,statusEffects:{}}));
    s.hex=0;
    focus(s,0);
    s.feedback='点选目标 · 联招或奥义可以打断支援。';
  }
  function nextFormation(s,next) {
    // Two passes: expire last turn's flags, then grant *all* surviving
    // supports' announced effects before generating the next set of moves.
    const roster=next.enemies=s.enemies.map(e=>({...e,statusEffects:{},rally:0,block:e.hp>0?e.intent.block:0}));
    next.hex=0;
    for (const e of roster) {
      if (e.hp<=0) continue;
      const move=e.intent;
      if (move.hex) next.hex=Math.max(next.hex,move.hex);
      const ally=roster[move.targetSlot];
      if (!ally?.hp) continue;
      if (move.ward) ally.block+=move.ward;
      if (move.rally) ally.rally=Math.max(ally.rally,move.rally);
    }
    const engine=formationEngine();
    for (const e of roster) if (e.hp>0) e.intent=engine.intent(e,next.turn,roster);
    if (next.hex) next.feedback+=' 蚀咒：本回合首次命中 −'+next.hex+'。';
    focus(next,s.targetIndex);
  }
  function towerIntent(enemy, turn) {
    const foe = towerFoes[enemy.id] || bestiary()?.byId(enemy.id);
    const moves = enemy.enraged && foe.fury?.length ? foe.fury : foe.moves;
    const [raw, baseBlock, counter] = moves[(turn-1) % moves.length];
    const damage = raw ? raw+(enemy.force||0) : 0;
    const block = baseBlock ? baseBlock+(enemy.armor||0) : 0;
    const prefix = enemy.enraged ? '狂暴 · ' : '';
    let label = damage ? '攻击 ' + damage : '';
    if (block) label += (damage ? ' · ' : '') + '护盾 +' + block;
    if (counter) label = '蓄力 ' + damage + (counter === 'combo' ? ' · 联招可打断' : ' · 破盾可打断');
    return {kind:counter ? 'charge' : block ? 'guard' : 'attack', damage, block,
      counter:counter || '', label:prefix + label};
  }

  // Lock threat per floor. Forecast and actual hit share the same intent.
  function threat(foe,run) {
    if(!run?.randomPool)return {hp:foe.hp};
    if(run.spire) {
      const scale=Math.min(4,run.threat||0),zone=capped(foe.zone,4);
      const veteran=Math.max(0,zone-1);
      const rank=foe.boss?2:foe.elite?1:0;
      return {hp:foe.id==='slime'?40:Math.round(foe.hp*(1+veteran*.055+scale*(.04+.025*veteran)+rank*veteran*.018)),
        force:foe.id==='slime'?1:Math.floor(scale*.60)+veteran+(rank&&veteran?1:0),
        armor:Math.floor(scale*.50)+(rank===2&&veteran?1:0)};
    }
    const scale=run.threat||0;
    const base=foe.boss?1.23:foe.elite?1.25:foe.id==='slime'?1.14:1.18;
    return {hp:Math.round(foe.hp*(base+scale*.135)),
      force:1+Math.floor(scale*.55)+(foe.boss?3:foe.elite?2:0),
      armor:1+Math.floor(scale*.65)};
  }
  function routeOptions(stage,run) {
    return (tower[stage] || []).map(f => ({
      id:f.id, name:f.name, description:f.description, hp:threat(f,run).hp, coins:f.coins,
      elite:!!f.elite, boss:!!f.boss
    }));
  }

  function intent(stage, turn) {
    const moves = foes[stage-1].moves;
    const [damage, block] = moves[(turn-1) % moves.length];
    return {kind:block ? 'guard' : 'attack', damage, block,
      label:'攻击 ' + damage + (block ? ' · 获得 ' + block + ' 护盾' : '')};
  }

  function drawHand(s) {
    const hand = [];
    while (hand.length < 5) {
      if (!s._draw.length) {
        s._draw = shuffle(s, s._discard);
        if(s.randomPool && hand.length){
          const used=new Set(hand.map(c=>c.key));
          s._draw=[...s._draw.filter(k=>used.has(k)),...s._draw.filter(k=>!used.has(k))];
        }
        s._discard = [];
      }
      const key = s._draw.pop();
      hand.push(handCard(s,key));
    }
    s.hand = hand;
    if(s.randomPool)s.dealtKeys=hand.map(c=>c.key);
    s.drawCount = s._draw.length;
    s.discardCount = s._discard.length;
  }

  function enterStage(s, preferred = [], routeId) {
    const stop=s.spire ? spireEngine().current(s.spire) : null;
    const foe = stop ? (towerFoes[stop.monsterId] || bestiary().byId(stop.monsterId))
      : s.tower ? towerFoes[routeId || 'slime'] : foes[s.stage - 1];
    clearGroup(s);
    if(s.randomPool)s.spentSlots=[];
    if(s.spire){s.statusEffects={};s.floorCorrect=0;s.signatureUsed=false;s.signatureBoost=0;}
    s.phase = 'turn';
    s.turn = 1;
    s.player = {...s.player, block:0, energy:s.player.maxEnergy};
    s.enemy = {id:foe.id, name:foe.name, hp:foe.hp, maxHp:foe.hp, block:0};
    if (s.tower) {
      const stats=threat(foe,s);
      Object.assign(s.enemy,stats,{maxHp:stats.hp});
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + (foe.rest || 0));
      Object.assign(s.enemy, {coins:foe.coins, elite:!!foe.elite, boss:!!foe.boss,
        enraged:false, tip:foe.tip, ...(stop?{zone:stop.zone,pattern:foe.pattern||'突击'}:{})});
      s.enemy.intent = towerIntent(s.enemy,1);
    } else s.enemy.intent = intent(s.stage,1);
    s.routeHistory = [...s.routeHistory, foe.id];
    s.routes = [];
    s.boost = 0;
    s.hasteUsed = false;
    s.ultimateCharge = 0;
    s.ultimateReady = s.ultimateUsed = false;
    s.previous = s.lastCombo = s.lastUltimate = null;
    if(s.reactionRules)s.lastReaction=null;
    s.rewards = [];
    s.question = s.lastAnswer = null;
    delete s.breakResult;
    if(globalThis.Gaps)s.gapSeed=s._seed;
    const chosen = [...new Set(preferred)].filter(k => typeof k === 'string' && own(s._cards,k)).slice(0,s.elements ? 15 : 5);
    s._draw = shuffle(s, Object.keys(s._cards).filter(k => !chosen.includes(k))).concat(chosen.reverse());
    s._discard = [];
    s.feedback = '选择一张词卡，答对释义才能发动效果。';
    if (stop) openFormation(s);
    drawHand(s);
    return s;
  }

  // Weighted sampling without replacement (exponential race) within each
  // category. Round-robin prevents a large noun collection crowding out the
  // other equipped elements. We only persist this floor, not the dictionary.
  function elementSample(valid, ids, weights, rng, element) {
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > 3 ||
        new Set(ids).size !== ids.length || ids.some(id=>!elements.some(e=>e.id===id))) {
      throw new RangeError('请选择 1 至 3 种不同的元素。');
    }
    const decks = new Map(ids.map(id=>[id,[]]));
    for (const [key,entry] of valid) {
      const deck = decks.get(element(entry));
      if (!deck) continue;
      const w = weights && own(weights,key) ? weights[key] : 1;
      const weight = Number.isFinite(w) && w > 0 ? w : 1;
      deck.push({key,score:-Math.log1p(-random(rng))/weight});
    }
    const groups = shuffle(rng,[...decks.values()]);
    for (const group of groups) {
      if (!group.length) throw new RangeError('所选元素尚未解锁，请先拆包。');
      group.sort((a,b)=>b.score-a.score);
    }
    const keys = [];
    while (keys.length < 15 && groups.some(group=>group.length)) {
      for (const group of groups) if (group.length && keys.length < 15) keys.push(group.pop().key);
    }
    if (keys.length < 5) throw new RangeError('所选元素合计至少需要 5 个不同单词，请再选一种元素或拆包。');

    // Cross-language synonyms may collide. Rescue a quiz with too few
    // distinct answers from eligible reserves, never from another category.
    const senses = new Set(keys.map(k=>gloss(valid.get(k).meaning)));
    for (const group of groups) {
      while (senses.size < 3 && group.length) {
        const key = group.pop().key, sense = gloss(valid.get(key).meaning);
        if (senses.has(sense)) continue;
        const seen = new Set();
        let replace = -1;
        keys.forEach((k,i)=>{
          const e = valid.get(k), pair = element(e)+'/'+gloss(e.meaning);
          if (seen.has(pair)) replace = i;
          seen.add(pair);
        });
        // A full 15-card sample with <=2 meanings and <=3 elements must
        // contain a repeated element/meaning pair.
        keys[replace] = key;
        senses.add(sense);
      }
    }
    return keys;
  }

  // Seeded sampling without replacement. The ordering matters for the first
  // hand as much as pool membership does for large collections.
  function weightedOrder(rng,keys,weights,previous=new Set()) {
    if(!weights)return shuffle(rng,keys);
    return keys.map(key=>{
      const w=own(weights,key)&&Number.isFinite(weights[key])&&weights[key]>0?weights[key]:1;
      const cool=previous.has(key)?.05:1;
      return {key,score:-Math.log1p(-random(rng))/(w*cool)};
    }).sort((a,b)=>a.score-b.score).map(row=>row.key);
  }
  function makePool(entries, options, rng) {
    const valid = new Map();
    for (const e of entries || []) {
      if (e && typeof e.key === 'string' && e.key.trim() && typeof e.word === 'string' && e.word.trim() &&
          typeof e.meaning === 'string' && e.meaning.trim() && !valid.has(e.key)) valid.set(e.key, e);
    }
    const randomPool=options.tower && options.randomPool===true;
    const equipped = randomPool || (options.tower && own(options,'elements'));
    const legacy=!(equipped && options.reactionRules!==false);
    const element=legacy?baseElementOf:elementOf;
    function floorKeys(){
      const ordered=weightedOrder(rng,[...valid.keys()],options.weights);
      if(options.tutorial && options.randomPool){
        const pair=['read','books'].filter(k=>valid.has(k));
        ordered.splice(0,ordered.length,...pair,...ordered.filter(k=>!pair.includes(k)));
      }
      if(!options.weights)return ordered.slice(0,15);
      const used=new Set(), unique=[], repeats=[];
      for(const k of ordered){
        const e=valid.get(k);
        const id=['cet4','cet6'].includes(e.deck)?'en:'+e.word.toLowerCase():k;
        if(used.has(id))repeats.push(k);
        else {unique.push(k);used.add(id);}
        if(unique.length===15)break;
      }
      return unique.concat(repeats).slice(0,Math.min(15,Math.max(5,unique.length)));
    }
    const keys = randomPool ? floorKeys()
      : equipped ? elementSample(valid,options.elements,options.weights,rng,element) : [...valid.keys()];
    if(randomPool) {
      const seen=new Set(keys.map(k=>gloss(valid.get(k).meaning)));
      // Highly synonymous collections must not become stuck on a later floor.
      if(seen.size<3)for(const [k,e] of valid) {
        const m=gloss(e.meaning);
        if(seen.has(m))continue;
        keys[keys.length-(3-seen.size)]=k;seen.add(m);
        if(seen.size===3)break;
      }
    }
    if (keys.length < 5) throw new RangeError('先收集至少 5 张不同的词卡。');
    const pool = Object.fromEntries(keys.map(k => {
      const e = valid.get(k);
      const level = equipped ? levelOf(options.elementLevels,element(e)) : levelOf(options.levels,k);
      return [k,{card:options.tower ? preview(e,level,{legacy}) : makeCard(e,null,level), meaning:gloss(e.meaning)}];
    }));
    const meanings = [...new Set(keys.map(k => pool[k].meaning))];
    if (meanings.length < 3) throw new RangeError('至少需要 3 种不同释义，请再拆一包。');

    // Preserve the original standalone three-fight mode for existing callers.
    if (!options.tower) {
      const sorted = keys.slice().sort((a,b) => hash(a)-hash(b));
      const used = new Set();
      for (const role of ['strike','guard','drain']) {
        const k = sorted.find(k => !used.has(k) && pool[k].card.kind === role) ||
          sorted.find(k => !used.has(k));
        if (pool[k].card.kind !== role) pool[k].card = makeCard(valid.get(k),role,pool[k].card.level);
        used.add(k);
      }
    }
    return {
      entries:keys.map(k => {
        const {key,word,ipa,deck,meaning,tier} = pool[k].card;
        return {key,word,ipa,deck,meaning,tier};
      }),
      _cards:pool, _meanings:meanings,
      ...(randomPool && options.weights ? {floorWeights:Object.fromEntries(keys.map(k=>[k,options.weights[k]||1]))} : {}),
      ...(randomPool ? {randomPool:true,elements:[...new Set(keys.map(k=>element(valid.get(k))))]} :
        equipped ? {elements:options.elements.slice()} : {})
    };
  }

  // Swap only retired cards in a saved floor. Keep its seed, map, health
  // and turn; cancel a retired pending quiz without charging its energy.
  function replaceRetired(s, entries, isRetired, elementLevels) {
    if (!s?.spire || !Array.isArray(s.entries) || !s.entries.some(e=>isRetired(e?.key))) return s;
    if (entries.length<5) return null;
    const original = s.entries.filter(e=>!isRetired(e.key));
    const owned = new Map(entries.map(e=>[e.key,e]));
    if (!original.every(e=>owned.has(e.key))) return s;
    const used = new Set(original.map(e=>e.key));
    const substitutes = entries.filter(e=>!used.has(e.key));
    const replacements = new Map();
    const cards = {...s._cards};
    const pool = s.entries.flatMap(e=>{
      if (!isRetired(e.key)) return [e];
      const replacement=substitutes.shift();
      delete cards[e.key];
      replacements.set(e.key,replacement?.key);
      if(!replacement)return [];
      const c=preview(replacement,levelOf(elementLevels,elementOf(replacement)),{legacy:!s.reactionRules});
      cards[c.key]={card:c,meaning:gloss(c.meaning)};
      const {key,word,ipa,deck,meaning,tier}=c;
      return [{key,word,ipa,deck,meaning,tier}];
    });
    const meanings=[...new Set(pool.map(e=>cards[e.key].meaning))];
    if (meanings.length<3)return null;
    const remap = keys=>keys.map(k=>replacements.has(k)?replacements.get(k):k).filter(Boolean);
    const pending = s.phase==='question';
    const canceled = pending && isRetired(s.question?.key);
    const next = {...s, entries:pool,_cards:cards,_meanings:meanings,
      elements:[...new Set(pool.map(e=>cards[e.key].card.element||cards[e.key].card.kind))],
      _draw:remap(s._draw),_discard:remap(s._discard),
      correctKeys:s.correctKeys.filter(k=>!isRetired(k)),
      previous:isRetired(s.previous?.key)?null:s.previous,
      lastAnswer:isRetired(s.lastAnswer?.key)?null:s.lastAnswer,
      feedback:'旧外语牌已从本层替换，远征进度保留。'};
    next.hand=remap(s.hand.map(c=>c.key)).map(k=>handCard(next,k));
    next.drawCount=next._draw.length;
    next.discardCount=next._discard.length;
    if(canceled){
      const cost=s.hand.find(c=>c.key===s.question.key)?.cost||0;
      next.phase='turn';next.question=null;
      next.player={...s.player,energy:Math.min(s.player.maxEnergy,s.player.energy+cost)};
    }else if(pending){
      const answer=cards[s.question.key].meaning;
      const options=s.question.options.filter(o=>o===answer||meanings.includes(o));
      const distinct=meanings.filter(o=>!options.includes(o));
      if(options.length<3)options.push(...distinct.slice(0,3-options.length));
      next.question={...s.question,options:options.length!==s.question.options.length ||
        options.some((o,i)=>o!==s.question.options[i]) ? shuffle(next,options) : options};
    }
    return next;
  }

  const supplyIds=['potion','guard','spark'];
  function beltFor(ids) {
    const first=supplyIds.includes(ids?.[0])?ids[0]:null;
    return [first,supplyIds.includes(ids?.[1])&&ids[1]!==first?ids[1]:null];
  }
  function equip(s,slot,id,stock){
    if(!s?.tower||!['turn',...(s.spire?['victory','stop']:[])].includes(s.phase)||![0,1].includes(slot)||(s.phase==='turn'&&s.spentSlots?.includes(slot)))return s;
    const belt=beltFor(s.belt);
    if(id!==null && (!supplyIds.includes(id)||!Number.isInteger(stock)||stock<1||belt.includes(id)))return s;
    belt[slot]=id;
    return {...s,belt,spentSlots:s.spentSlots||[]};
  }
  function difficulty(entries,options){
    const mean=entries.reduce((n,e)=>n+levelOf(options.elementLevels,elementOf(e)),0)/Math.max(entries.length,1);
    return Math.min(6,mean+capped(options.heroPower,3)*.45);
  }
  function start(entries, options = {}) {
    const seed = options.seed ?? Math.floor(Math.random()*4294967296);
    const rng = {_seed:hash(seed)};
    const spire=options.tower && options.randomPool && options.spire ? spireEngine().create(seed) : null;
    const deck = makePool(entries,options,rng);
    const preferred = deck.elements ? deck.entries.map(e=>e.key) : options.firstKeys;
    return enterStage({
      stage:1, stages:spire ? spireEngine().view(spire).total : options.tower ? tower.length : foes.length, tower:!!options.tower,
      ...(spire?{spire,runSeed:seed,lastStop:null,bookmarks:0,...(options.tutorial?{tutorial:true}:{})}:{}),
      routeHistory:[], correctKeys:[],
      ...deck,
      ...(deck.randomPool?{threat:difficulty(entries,options),belt:beltFor(options.belt)}:{}),
      ...(deck.elements&&options.reactionRules!==false?{reactionRules:1}:{}),
      player:{hp:36,maxHp:36,energy:3,maxEnergy:3,block:0},
      stats:{correct:0,wrong:0,kills:0,coins:0,combos:0,ultimates:0,...(deck.elements&&options.reactionRules!==false?{reactions:0}:{})},
      _seed:rng._seed, _power:0
    }, Array.isArray(preferred) ? preferred : []);
  }

  function interrupt(s,index){
    const q=globalThis.Gaps?.get(s);
    if(!q || s.player.energy<1 || !Number.isInteger(index) || !q.options[index])return s;
    const correct=q.options[index]===q.answer;
    const next={...s,player:{...s.player,energy:s.player.energy-1},
      breakResult:{slot:q.slot,id:q.id,correct},
      feedback:(correct?'已打断':'照常结算预告攻击')+' · '+q.why};
    if (correct) setTarget(next,{...s.enemy,intent:{kind:'interrupted',counter:'',damage:0,block:0,label:'断句已打断'}});
    return next;
  }
  function play(s, key) {
    if (s.phase !== 'turn') return s;
    const card = s.hand.find(c => c.key === key);
    if (!card || card.cost > s.player.energy) return s;
    const next = {...s, phase:'question', lastAnswer:null, lastCombo:null, lastUltimate:null,...(s.reactionRules?{lastReaction:null}:{}), feedback:'选出与这张词卡相符的中文释义。'};
    // Reserve the cost before answering, so another play/end-turn cannot skip the test.
    next.player = {...s.player, energy:s.player.energy - card.cost};
    const lock=s.enemies ? {targetIndex:s.targetIndex} : {};
    const phrase=globalThis.PhraseMap?.get(key);
    if(phrase){
      const other=globalThis.PhraseBook.filter(e=>e.deck===phrase.deck && e.key!==key && e.meaning!==phrase.meaning);
      const choices=shuffle(next,other).slice(0,3).map(e=>e.word);
      next.question={...lock,key,word:phrase.gap,gap:true,hint:phrase.meaning,options:shuffle(next,[phrase.word,...choices])};
      next.feedback='根据句意选择完整搭配。';
      return next;
    }
    const correct = s._cards[key].meaning;
    const aliases = correct.split(/[，、]/).map(t => t.trim()).filter(Boolean);
    // Avoid giving the same translation in two differently punctuated choices
    // when enough other owned meanings are available.
    const decoys = shuffle(next, s._meanings.filter(value => value !== correct));
    const overlaps = text => text.split(/[，、]/).some(t => aliases.includes(t.trim()));
    const distinct = decoys.filter(text => !overlaps(text));
    const choices = distinct.length >= 2 ? distinct : decoys;
    const options = shuffle(next, [correct, ...choices.slice(0,3)]);
    next.question = {...lock,key,word:card.word,options};
    return next;
  }

  function answer(s, index, hero=null) {
    if (s.phase !== 'question' || !Number.isInteger(index) || index < 0 || index >= s.question.options.length) return s;
    if (s.enemies && s.question.targetIndex!==s.targetIndex) return s;
    const {key,word,options} = s.question;
    const card = s.hand.find(c => c.key === key);
    if (!card) return s;
    const meaning = s._cards[key].meaning;
    const correct = options[index] === (s.question.gap?card.word:meaning);
    const next = {...s,phase:'turn',question:null,lastAnswer:{key,word:card.word,meaning,correct},
      hand:s.hand.filter(c => c.key !== key),_discard:[...s._discard,key],
      discardCount:s.discardCount+1,stats:{...s.stats}};
    if (!correct) {
      next.stats.wrong++;
      next.previous = null;
      next.feedback = '答错了，词卡本次失效。' + word + '：' + meaning;
      return next;
    }

    next.stats.correct++;
    const signature=s.spire?capped(s.signatureBoost,4):0;
    if(s.spire){next.floorCorrect=(s.floorCorrect||0)+1;next.signatureBoost=0;}
    if (!s.correctKeys.includes(key)) next.correctKeys = [...s.correctKeys,key];
    if (!s.ultimateUsed) {
      next.ultimateCharge = Math.min(2,s.ultimateCharge+1);
      next.ultimateReady = next.ultimateCharge === 2;
    }
    next.previous = card;
    const combo = s.tower && s.previous ? evaluateCombo(s.previous,card) : null;
    next.lastCombo = combo;
    if (combo) next.stats.combos++;
    const reaction=s.reactionRules ? reactionFor(s.previous,card) : null;
    if(s.reactionRules)next.lastReaction=reaction;
    if(reaction)next.stats.reactions=(next.stats.reactions||0)+1;
    const power=Math.min(3,Math.max(0,Number.isInteger(hero?.power)?hero.power:0));
    const scholar=hero?.id===0 && combo ? power : 0;
    const oath=hero?.id===2 && ['SR','SSR'].includes(card.tier?.id) ? power : 0;
    const turnKey=s.stage+'-'+s.turn;
    const mage=hero?.id===1 && s.mageTurn!==turnKey ? power : 0;
    if(mage)next.mageTurn=turnKey;
    const status=s.spire?statusEngine():null;
    const before=status?.read(s);
    const vulnerability=status?.bonus(before)||0;
    if(status)next.statusEffects=status.apply(before,card.path,!!reaction);
    const damage = card.damage + scholar + (combo?.damage || 0) + (reaction?.damage || 0) + vulnerability + signature;
    const shield = card.block + oath + (combo?.block || 0) + (reaction?.block || 0);
    const healed = Math.min(card.heal + mage + (combo?.heal || 0) + (reaction?.heal || 0), s.player.maxHp - s.player.hp);
    next.player = {...s.player, hp:s.player.hp+healed, block:s.player.block+shield};
    // The first adverb each turn refunds exactly its own cost. Adjectives
    // refresh (not stack) a bonus for the next correct card this turn.
    next.boost = card.boost || 0;
    if (card.refund) {
      next.player.energy += card.refund;
      next.hasteUsed = true;
    }
    if (s.boost || next.boost || card.refund) next.hand = next.hand.map(c=>handCard(next,c.key));
    const prefix = [combo?.label,reaction?.label,vulnerability?'破绽 +'+vulnerability:'',signature?'群星标记 +'+signature:''].filter(Boolean).map(label=>label+'！').join('') || '答对！';
    return hit(next,damage,!!combo,(scholar?'群星注疏 · ':oath?'曙光祈愿 · ':mage?'流时刻印 · ':'')+prefix,
      (shield ? '，护盾 +' + shield : '') + (healed ? '，回复 ' + healed : '') +
      (next.boost ? '，下次命中 +' + next.boost : '') + (card.refund ? '，能量 +1' : ''));
  }

  function evaluateCombo(previous, current) {
    const effect = comboEngine()?.evaluate(previous,current);
    if (!effect?.label) return null;
    return {label:effect.label, joint:effect.joint || '', resonance:effect.resonance || '',
      damage:capped(effect.damage,12), block:capped(effect.block,12), heal:capped(effect.heal,8)};
  }

  // Both normal and sentence damage use the very same shield, interrupt,
  // phase-change and victory path. "next" is always a new state with new stats.
  function hit(next, damage, chain, prefix, suffix='') {
    const e = {...(next.enemies?.[next.targetIndex] || next.enemy)};
    setTarget(next,e);
    if (next.enemies) {
      const {weaken,exposed}=next.statusEffects;
      e.statusEffects={...(weaken ? {weaken:true} : {}),...(exposed ? {exposed:true} : {})};
      if (next.hex && damage>0) {
        const penalty=Math.min(next.hex,damage);
        damage-=penalty;
        prefix+='蚀咒 −'+penalty+'，';
        next.hex=0;
      }
    }
    const blocked = Math.min(e.block,damage);
    const dealt = Math.min(e.hp,damage-blocked);
    e.hp -= dealt;
    e.block -= blocked;
    next.feedback = prefix + '造成 ' + dealt + ' 点伤害' +
      (blocked ? '，破盾 ' + blocked : '') + suffix + '。';
    if (!e.hp) {
      if (next.enemies) {
        e.statusEffects={};
        e.rally=0;
        e.intent={kind:'defeated',damage:0,block:0,counter:'',label:'已击败'};
        const live=next.enemies.findIndex(foe=>foe.hp>0);
        if (live!==-1) {
          // Announced aid never silently retargets. A dead ally costs the
          // support its action, giving the player a second counterplay.
          next.enemies=next.enemies.map(foe=>{
            const m=foe.intent;
            if (!foe.hp || !(m.ward || m.rally) || m.targetSlot!==e.slot) return foe;
            return {...foe,intent:{kind:'fizzle',damage:m.damage,block:m.block,counter:'',label:'支援落空'}};
          });
          next.stats.groupKills=(next.stats.groupKills||0)+1;
          focus(next,live);
          next.feedback+=' 击败'+e.name+'，转向'+next.enemy.name+'。';
          return next;
        }
        next.statusEffects={};
        next.hex=0;
        focus(next,0);
      }
      // kills remains the number of cleared combats, for legacy milestones.
      next.stats.kills++;
      next.stats.coins += next.enemy.coins || 0;
      next.phase = next.stage === next.stages ? 'complete' : 'victory';
      if(next.spire) {
        const current=spireEngine().current(next.spire);
        const heal=Math.min(next.player.maxHp-next.player.hp, current.kind==='boss'?13:current.kind==='elite'?6:Math.max(2,5-current.zone));
        next.player={...next.player,hp:next.player.hp+heal};
        next.recovered=heal;
        if(next.phase==='victory'&&(current.kind==='boss'||current.kind==='elite'))next.bookmarkAvailable=true;
        next.feedback += (heal?' 回复 '+heal+' 生命。':'')+(next.phase==='complete'?' 词塔远征完成！':' 选择下一条路线。');
      } else {
        if (next.phase === 'victory') {
          next.rewards = rewards.map(r => ({...r}));
          if (next.tower) next.routes = routeOptions(next.stage,next);
        }
        next.feedback += next.phase === 'complete' ? '三关告捷！词境远征完成。' : '已击败' + e.name + '，选择一枚书签继续。';
      }
    } else if (e.boss || (next.spire && e.intent.counter)) {
      if ((e.intent.counter === 'combo' && chain) || (e.intent.counter === 'shield' && !e.block)) {
        const support=!!(e.intent.ward || e.intent.rally || e.intent.hex);
        const remaining=support ? 0 : Math.min(4,e.intent.damage);
        e.intent = {kind:'stagger', damage:remaining, block:0, counter:'',
          label:support ? '支援已打断' : '蓄力被打断 · 攻击 '+remaining};
        next.feedback += support ? '打断支援！' : '打断蓄力！';
      }
      if (e.boss && !e.enraged && e.hp*2 <= e.maxHp) {
        e.enraged = true;
        next.feedback += '首领狂暴，下回合招式增强！';
      }
    }
    return next;
  }

  // The sentence module validates syntax and deck membership. Here we enforce
  // turn lock, the charge, the one-per-encounter limit and an independent cap.
  function castUltimate(s, result) {
    if (!s.tower || s.phase !== 'turn' || !s.ultimateReady || s.ultimateUsed ||
        s.ultimateCharge < 2 || result?.ok !== true ||
        typeof result.sentence !== 'string' || !result.sentence.trim() ||
        !Number.isInteger(result.damage) || result.damage < 1) return s;
    const damage = Math.min(32,result.damage);
    const label = typeof result.label === 'string' && result.label ? result.label.slice(0,48) : '造句奥义';
    const next = {...s,ultimateReady:false,ultimateUsed:true,ultimateCharge:0,
      lastAnswer:null,lastCombo:null,...(s.reactionRules?{lastReaction:null}:{}),lastUltimate:{damage,label,sentence:result.sentence.slice(0,185)},
      stats:{...s.stats,ultimates:s.stats.ultimates+1}};
    return hit(next,damage,true,label+'！');
  }

  // Intent is fixed when announced. Enemy block on an intent protects the
  // enemy *next* turn; only the player's present shield absorbs this attack.
  function forecast(s) {
    if (!s || (s.phase !== 'turn' && s.phase !== 'question')) {
      return {incoming:0,absorbed:0,loss:0,lethal:false,guardUseful:false,tip:''};
    }
    const move = s.enemy.intent, status=s.spire?statusEngine():null;
    const attacks=s.enemies?.map(e=>e.hp>0 ? status.attack(e.intent.damage,e.statusEffects) : 0);
    const incoming = attacks ? attacks.reduce((n,value)=>n+value,0)
      : status?.attack(move.damage,status.read(s)) ?? move.damage;
    const absorbed = Math.min(incoming,s.player.block);
    const loss = Math.min(s.player.hp,incoming-absorbed);
    const lethal = loss >= s.player.hp;
    const guardUseful = s.phase === 'turn' && loss > 0;
    const risk = !incoming ? '本回合不受伤' : !loss ? '已全部格挡' :
      '回合末 −'+loss+' 生命'+(lethal ? '，致命' : '');
    let hint = '';
    if (move.counter === 'shield') hint = '再破 '+s.enemy.block+' 盾可打断';
    else if (move.counter === 'combo') hint = s.ultimateReady ? '联招或奥义可打断' : '联招可打断';
    else if (move.kind === 'stagger') hint = '已打断蓄力';
    else if (move.block) hint = '敌方下回合护盾 +'+move.block;
    else if (absorbed) hint = '护盾抵消 '+absorbed;
    const actual=attacks ? attacks[s.targetIndex] : incoming;
    if(actual<move.damage)hint+=(hint?' · ':'')+'虚弱减少 '+(move.damage-actual)+' 攻击';
    if (attacks) return {incoming,attacks,absorbed,loss,lethal,guardUseful,
      tip:'合计攻击 '+incoming+' · '+risk+(hint ? ' · '+hint : '')};
    return {incoming,absorbed,loss,lethal,guardUseful,tip:risk+(hint ? ' · '+hint : '')};
  }

  // The caller owns the inventory. Consume precisely one item iff next !== s.
  function useItem(s, id, stock=1) {
    if (!s.tower || s.phase !== 'turn' || !Number.isInteger(stock) || stock < 1) return s;
    const slot=s.belt?.indexOf(id)??-1;
    if((s.randomPool||s.belt) && (slot<0||s.spentSlots?.includes(slot)))return s;
    const player = {...s.player};
    let message;
    if (id === 'potion' && player.hp < player.maxHp) {
      const restored = Math.min(15,player.maxHp-player.hp);
      player.hp += restored;
      message = '生命 +' + restored;
    } else if (id === 'guard' && forecast(s).guardUseful) {
      player.block += 12;
      message = '本回合护盾 +12';
    } else if (id === 'spark' && s.hand.length && player.energy < s.hand.reduce((n,c)=>n+c.cost,0)) {
      player.energy++;
      message = '本回合能量 +1';
    } else return s;
    return {...s,...(s.belt?{spentSlots:[...(s.spentSlots||[]),slot]}:{}),player,feedback:message+'。',lastAnswer:null,lastCombo:null,...(s.reactionRules?{lastReaction:null}:{}),lastUltimate:null};
  }

  function endTurn(s,options={}) {
    if (s.phase !== 'turn') return s;
    const move = s.enemy.intent;
    const {loss:lost,incoming} = forecast(s);
    const feedback = lost ? (s.enemies?'敌方合击':s.enemy.name+'发动攻击')+'，你损失了 '+lost+' 点生命。' :
      incoming ? '护盾挡下全部 '+incoming+' 点伤害。' : move.block ?
       s.enemy.name+'获得 '+move.block+' 点护盾。' : move.damage ? '敌方这回合的攻击被虚弱抵消。' : '这一回合没有受到伤害。';
    const next = {...s,player:{...s.player,hp:s.player.hp-lost,block:0,energy:s.player.maxEnergy},
      lastAnswer:null, previous:null, lastCombo:null, lastUltimate:null,...(s.reactionRules?{lastReaction:null}:{}), boost:0, hasteUsed:false, feedback};
    if (next.player.hp === 0) {
      if(s.spire)next.statusEffects={};
      next.phase = 'defeat';
      next.feedback = '生命耗尽，远征结束。词卡仍在你的图鉴里。';
      return next;
    }
    if(s.spire){
      const status=statusEngine();
      const healing=Math.min(next.player.maxHp-next.player.hp,status?.heal(status.read(s))||0);
      next.player.hp+=healing;
      if(healing)next.feedback+=' 回春回复 '+healing+' 生命。';
      next.statusEffects={};
    }
    next.turn++;
    if (s.enemies) nextFormation(s,next);
    else next.enemy = {...s.enemy,block:move.block,
      intent:s.tower ? towerIntent(s.enemy,next.turn) : intent(s.stage,next.turn)};
    next._draw = s._draw.slice();
    next._discard = [...s._discard,...s.hand.map(c => c.key)];
    if(s.randomPool && options.weights){
      // Reconsider this floor only, so a small collection can rotate its cards.
      // _discard contains played cards too. Track the complete previous hand.
      const last=new Set(s.dealtKeys||[...s.hand.map(c=>c.key),...s._discard]);
      next._draw=weightedOrder(next,Object.keys(s._cards),options.weights,last).reverse();
      next._discard=[];
    }
    drawHand(next);
    return next;
  }

  function advanceSpire(s,id,options={}) {
    if(!s?.spire||!['victory','stop'].includes(s.phase))return s;
    const engine=spireEngine(), spire=engine.advance(s.spire,id);
    if(!spire)return s;
    const dest=engine.current(spire);
    const next={...s,spire,stage:dest.stage,tutorial:false,lastStop:null,recovered:0,bookmarkAvailable:false,statusEffects:{},
      player:{...s.player},stats:{...s.stats},lastAnswer:null,lastCombo:null,lastReaction:null,lastUltimate:null,
      previous:null,question:null,spentSlots:[]};
    if(s.bookmarkAvailable) {
      next.bookmarks=(s.bookmarks||0)+1;
      if(options.bookmark==='spring'||next._power>=7) {
        const maxHp=Math.min(60,next.player.maxHp+3);
        next.player={...next.player,maxHp,hp:Math.min(maxHp,next.player.hp+8)};
      } else next._power=Math.min(7,(next._power||0)+1);
    }
    if(!dest.monsterId) {
      const fx=dest.effect||{};
      clearGroup(next);
      next.phase='stop';
      next.player.maxHp=Math.min(60,next.player.maxHp+capped(fx.maxHp,5));
      const heal=Math.min(next.player.maxHp-next.player.hp,capped(fx.heal,20));
      next.player.hp+=heal;
      next.player.block=0;next.player.energy=next.player.maxEnergy;
      const coins=capped(fx.coins,60);
      next.stats.coins+=coins;
      next._power=Math.min(7,next._power+capped(fx.bonus,3));
      next.nextShield=Math.max(s.nextShield||0,capped(fx.shield,16));
      next.lastStop={id:dest.id,kind:dest.kind,heal,coins,shield:capped(fx.shield,16)};
      next.feedback=dest.description;
      return next;
    }
    if(!options.entries)return s;
    const deck=makePool(options.entries,{tower:true,randomPool:true,weights:options.weights,elementLevels:options.elementLevels},next);
    const result=enterStage({...next,...deck},deck.entries.map(e=>e.key),dest.monsterId);
    if(s.nextShield)result.player={...result.player,block:s.nextShield};
    result.nextShield=0;
    return result;
  }

  function advance(s, rewardIndex = 0, routeId, options = {}) {
    if (s.phase !== 'victory' || !Number.isInteger(rewardIndex) || !s.rewards[rewardIndex]) return s;
    if (s.tower) {
      routeId = routeId ?? s.routes[0]?.id;
      if (!s.routes.some(r => r.id === routeId)) return s;
    }
    const next = {...s,stage:s.stage + 1};
    if (s.tower) next._power += towerFoes[s.enemy.id].power || 0;
    if (rewardIndex === 0) next._power += 2;
    else {
      const maxHp = s.player.maxHp + 5;
      next.player = {...s.player,maxHp,hp:Math.min(maxHp,s.player.hp+15)};
    }
    if((s.randomPool||options.randomPool) && options.entries){
      const deck=makePool(options.entries,{tower:true,randomPool:true,weights:options.weights,elementLevels:options.elementLevels},next);
      return enterStage({...next,...deck,reactionRules:1,belt:beltFor(s.belt),
        threat:s.threat??difficulty(options.entries,options)},deck.entries.map(e=>e.key),routeId);
    }
    if (s.elements && options.entries) {
      const elementLevels = options.elementLevels ||
        Object.fromEntries(Object.values(s._cards).map(({card})=>[card.element||card.kind,card.level]));
      const deck = makePool(options.entries,{tower:true,elements:s.elements,elementLevels,weights:options.weights,reactionRules:!!s.reactionRules},next);
      return enterStage({...next,...deck},deck.entries.map(e=>e.key),routeId);
    }
    return enterStage(next,[],routeId);
  }

  return Object.freeze({start,play,interrupt,answer,endTurn,selectTarget,advance,advanceSpire,preview,syncLevels,replaceRetired,castUltimate,useItem,equip,
    elements,elementOf,paths,pathOf,reactions,reactionFor,traitOf,forecast,spireHp:(s,m)=>threat(m,s).hp});
});
