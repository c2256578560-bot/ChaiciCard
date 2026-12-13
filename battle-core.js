/* 拆词 · 词境远征. Pure, serializable state. The caller supplies collected cards only.
   start(entries, {tower:true, levels, firstKeys, seed}) enables branching encounters.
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
  // Only mutate new, local arrays; the previous state can safely be kept by callers.
  function shuffle(s, list) {
    for (let i = list.length - 1; i > 0; i--) {
      s._seed = (Math.imul(1664525, s._seed) + 1013904223) >>> 0;
      const j = Math.floor(s._seed / 4294967296 * (i + 1));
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
  function preview(entry, level=0) {
    const rank = capped(level,5);
    const id = entry.tier?.id || 'N';
    const bonus = Math.max(0, ['N','R','SR','SSR'].indexOf(id));
    const primary = comboEngine()?.classify(entry) || '';
    const kind = classes.get(primary) || 'strike';
    // label, base damage, shield, healing, bonus to next correct card, energy refund
    const effects = {
      guard:['守护',4,6+bonus,0,0,0],
      strike:['突击',9,0,0,0,0],
      boost:['蓄势',5,0,0,3,0],
      haste:['疾风',4,0,0,0,1],
      drain:['汲取',5,0,2+Math.floor(bonus/2),0,0],
      link:['协力',4,3+bonus,1,0,0]
    };
    const [label,base,shield,healing,boost,refund] = effects[kind];
    const damage=base+bonus+2*rank, block=shield ? shield+rank : 0, heal=healing ? healing+rank : 0;
    const effect = ['伤害 '+damage,block && '护盾 +'+block,heal && '回复 +'+heal,
      boost && '本回合下一张答对的牌伤害 +'+boost,refund && '每回合首次疾风返还 1 能量'].filter(Boolean).join(' · ');
    return {key:entry.key, word:entry.word, ipa:entry.ipa || '', deck:entry.deck || 'cet4',
      tier:{id,label:entry.tier?.label || id}, meaning:entry.meaning, definition:entry.meaning,
      primary, label, kind, type:kind, level:rank, cost:1, damage, block, heal, boost, refund, effect};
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
      const item = s._cards[key], level = levelOf(levels,key);
      if (item.card.level === level) continue;
      if (pool === s._cards) pool = {...pool};
      pool[key] = {...item,card:s.tower ? preview(item.card,level) : makeCard(item.card,item.card.type,level)};
    }
    if (pool === s._cards) return s;
    const next = {...s,_cards:pool};
    next.hand = s.hand.map(c => handCard(next,c.key));
    return next;
  }

  function towerIntent(enemy, turn) {
    const foe = towerFoes[enemy.id];
    const moves = enemy.enraged ? foe.fury : foe.moves;
    const [damage, block, counter] = moves[(turn-1) % moves.length];
    const prefix = enemy.enraged ? '狂暴 · ' : '';
    let label = damage ? '攻击 ' + damage : '';
    if (block) label += (damage ? ' · ' : '') + '护盾 +' + block;
    if (counter) label = '蓄力 ' + damage + (counter === 'combo' ? ' · 联招可打断' : ' · 破盾可打断');
    return {kind:counter ? 'charge' : block ? 'guard' : 'attack', damage, block,
      counter:counter || '', label:prefix + label};
  }

  function routeOptions(stage) {
    return (tower[stage] || []).map(f => ({
      id:f.id, name:f.name, description:f.description, hp:f.hp, coins:f.coins,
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
        s._discard = [];
      }
      const key = s._draw.pop();
      hand.push(handCard(s,key));
    }
    s.hand = hand;
    s.drawCount = s._draw.length;
    s.discardCount = s._discard.length;
  }

  function enterStage(s, preferred = [], routeId) {
    const foe = s.tower ? towerFoes[routeId || 'slime'] : foes[s.stage - 1];
    s.phase = 'turn';
    s.turn = 1;
    s.player = {...s.player, block:0, energy:s.player.maxEnergy};
    s.enemy = {id:foe.id, name:foe.name, hp:foe.hp, maxHp:foe.hp, block:0};
    if (s.tower) {
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + (foe.rest || 0));
      Object.assign(s.enemy, {coins:foe.coins, elite:!!foe.elite, boss:!!foe.boss,
        enraged:false, tip:foe.tip});
      s.enemy.intent = towerIntent(s.enemy,1);
    } else s.enemy.intent = intent(s.stage,1);
    s.routeHistory = [...s.routeHistory, foe.id];
    s.routes = [];
    s.boost = 0;
    s.hasteUsed = false;
    s.ultimateCharge = 0;
    s.ultimateReady = s.ultimateUsed = false;
    s.previous = s.lastCombo = s.lastUltimate = null;
    s.rewards = [];
    s.question = s.lastAnswer = null;
    const chosen = [...new Set(preferred)].filter(k => typeof k === 'string' && own(s._cards,k)).slice(0,5);
    s._draw = shuffle(s, Object.keys(s._cards).filter(k => !chosen.includes(k))).concat(chosen.reverse());
    s._discard = [];
    s.feedback = '选择一张词卡，答对释义才能发动效果。';
    drawHand(s);
    return s;
  }

  function start(entries, options = {}) {
    const valid = new Map();
    for (const e of entries || []) {
      if (e && typeof e.key === 'string' && e.key.trim() && typeof e.word === 'string' && e.word.trim() &&
          typeof e.meaning === 'string' && e.meaning.trim() && !valid.has(e.key)) valid.set(e.key, e);
    }
    if (valid.size < 5) throw new RangeError('先收集至少 5 张不同的词卡。');
    const keys = [...valid.keys()];
    const pool = Object.fromEntries(keys.map(k => [k,{
      card:options.tower ? preview(valid.get(k),levelOf(options.levels,k)) : makeCard(valid.get(k),null,levelOf(options.levels,k)),
      meaning:gloss(valid.get(k).meaning)
    }]));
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
    const seed = options.seed ?? Math.floor(Math.random()*4294967296);
    return enterStage({
      stage:1, stages:options.tower ? tower.length : foes.length, tower:!!options.tower,
      routeHistory:[], correctKeys:[],
      entries:keys.map(k => {
        const {key,word,ipa,deck,meaning,tier} = pool[k].card;
        return {key,word,ipa,deck,meaning,tier};
      }),
      player:{hp:36,maxHp:36,energy:3,maxEnergy:3,block:0},
      stats:{correct:0,wrong:0,kills:0,coins:0,combos:0,ultimates:0},
      _seed:hash(seed), _cards:pool, _meanings:meanings, _power:0
    }, Array.isArray(options.firstKeys) ? options.firstKeys : []);
  }

  function play(s, key) {
    if (s.phase !== 'turn') return s;
    const card = s.hand.find(c => c.key === key);
    if (!card || card.cost > s.player.energy) return s;
    const next = {...s, phase:'question', lastAnswer:null, lastCombo:null, lastUltimate:null, feedback:'选出与这张词卡相符的中文释义。'};
    // Reserve the cost before answering, so another play/end-turn cannot skip the test.
    next.player = {...s.player, energy:s.player.energy - card.cost};
    const correct = s._cards[key].meaning;
    const aliases = correct.split(/[，、]/).map(t => t.trim()).filter(Boolean);
    // Avoid giving the same translation in two differently punctuated choices
    // when enough other owned meanings are available.
    const decoys = shuffle(next, s._meanings.filter(value => value !== correct));
    const overlaps = text => text.split(/[，、]/).some(t => aliases.includes(t.trim()));
    const distinct = decoys.filter(text => !overlaps(text));
    const choices = distinct.length >= 2 ? distinct : decoys;
    const options = shuffle(next, [correct, ...choices.slice(0,3)]);
    next.question = {key,word:card.word,options};
    return next;
  }

  function answer(s, index) {
    if (s.phase !== 'question' || !Number.isInteger(index) || index < 0 || index >= s.question.options.length) return s;
    const {key,word,options} = s.question;
    const card = s.hand.find(c => c.key === key);
    if (!card) return s;
    const meaning = s._cards[key].meaning;
    const correct = options[index] === meaning;
    const next = {...s,phase:'turn',question:null,lastAnswer:{key,word,meaning,correct},
      hand:s.hand.filter(c => c.key !== key),_discard:[...s._discard,key],
      discardCount:s.discardCount+1,stats:{...s.stats}};
    if (!correct) {
      next.stats.wrong++;
      next.previous = null;
      next.feedback = '答错了，词卡本次失效。' + word + '：' + meaning;
      return next;
    }

    next.stats.correct++;
    if (!s.correctKeys.includes(key)) next.correctKeys = [...s.correctKeys,key];
    if (!s.ultimateUsed) {
      next.ultimateCharge = Math.min(2,s.ultimateCharge+1);
      next.ultimateReady = next.ultimateCharge === 2;
    }
    next.previous = card;
    const combo = s.tower && s.previous ? evaluateCombo(s.previous,card) : null;
    next.lastCombo = combo;
    if (combo) next.stats.combos++;
    const damage = card.damage + (combo?.damage || 0);
    const shield = card.block + (combo?.block || 0);
    const healed = Math.min(card.heal + (combo?.heal || 0), s.player.maxHp - s.player.hp);
    next.player = {...s.player, hp:s.player.hp+healed, block:s.player.block+shield};
    // The first adverb each turn refunds exactly its own cost. Adjectives
    // refresh (not stack) a bonus for the next correct card this turn.
    next.boost = card.boost || 0;
    if (card.refund) {
      next.player.energy += card.refund;
      next.hasteUsed = true;
    }
    if (s.boost || next.boost || card.refund) next.hand = next.hand.map(c=>handCard(next,c.key));
    const prefix = combo ? combo.label + '！' : '答对！';
    return hit(next,damage,!!combo,prefix,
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
    const e = next.enemy = {...next.enemy};
    const blocked = Math.min(e.block,damage);
    const dealt = Math.min(e.hp,damage-blocked);
    e.hp -= dealt;
    e.block -= blocked;
    next.feedback = prefix + '造成 ' + dealt + ' 点伤害' +
      (blocked ? '，破盾 ' + blocked : '') + suffix + '。';
    if (!e.hp) {
      next.stats.kills++;
      next.stats.coins += e.coins || 0;
      next.phase = next.stage === next.stages ? 'complete' : 'victory';
      if (next.phase === 'victory') {
        next.rewards = rewards.map(r => ({...r}));
        if (next.tower) next.routes = routeOptions(next.stage);
      }
      next.feedback += next.phase === 'complete' ? '三关告捷！词境远征完成。' : '已击败' + e.name + '，选择一枚书签继续。';
    } else if (e.boss) {
      if ((e.intent.counter === 'combo' && chain) || (e.intent.counter === 'shield' && !e.block)) {
        e.intent = {kind:'stagger', damage:4, block:0, counter:'',label:'蓄力被打断 · 攻击 4'};
        next.feedback += '打断蓄力！';
      }
      if (!e.enraged && e.hp*2 <= e.maxHp) {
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
      lastAnswer:null,lastCombo:null,lastUltimate:{damage,label,sentence:result.sentence.slice(0,185)},
      stats:{...s.stats,ultimates:s.stats.ultimates+1}};
    return hit(next,damage,true,label+'！');
  }

  // The caller owns the inventory. Consume precisely one item iff next !== s.
  function useItem(s, id, stock=1) {
    if (!s.tower || s.phase !== 'turn' || !Number.isInteger(stock) || stock < 1) return s;
    const player = {...s.player};
    let message;
    if (id === 'potion' && player.hp < player.maxHp) {
      const restored = Math.min(15,player.maxHp-player.hp);
      player.hp += restored;
      message = '生命 +' + restored;
    } else if (id === 'guard') {
      player.block += 12;
      message = '本回合护盾 +12';
    } else if (id === 'spark' && s.hand.length && player.energy < s.hand.reduce((n,c)=>n+c.cost,0)) {
      player.energy++;
      message = '本回合能量 +1';
    } else return s;
    return {...s,player,feedback:message+'。',lastAnswer:null,lastCombo:null,lastUltimate:null};
  }

  function endTurn(s) {
    if (s.phase !== 'turn') return s;
    const move = s.enemy.intent;
    const lost = Math.min(s.player.hp, Math.max(0, move.damage - s.player.block));
    const next = {...s,player:{...s.player,hp:s.player.hp-lost,block:0,energy:s.player.maxEnergy},
      lastAnswer:null, previous:null, lastCombo:null, lastUltimate:null, boost:0, hasteUsed:false, feedback:s.enemy.name + '发动攻击，你损失了 ' + lost + ' 点生命。'};
    if (next.player.hp === 0) {
      next.phase = 'defeat';
      next.feedback = '生命耗尽，远征结束。词卡仍在你的图鉴里。';
      return next;
    }
    next.turn++;
    next.enemy = {...s.enemy,block:move.block,
      intent:s.tower ? towerIntent(s.enemy,next.turn) : intent(s.stage,next.turn)};
    next._draw = s._draw.slice();
    next._discard = [...s._discard,...s.hand.map(c => c.key)];
    drawHand(next);
    return next;
  }

  function advance(s, rewardIndex = 0, routeId) {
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
    return enterStage(next,[],routeId);
  }

  return Object.freeze({start,play,answer,endTurn,advance,preview,syncLevels,castUltimate,useItem});
});
