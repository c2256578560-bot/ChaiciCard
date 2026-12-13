/* 拆词 · 词境远征. Pure, serializable state. The caller supplies collected cards only.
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

  function makeCard(entry, forced) {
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
      label, cost, kind, damage, block, heal};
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
      const card = s._cards[key].card;
      hand.push({...card, damage:card.damage + s._power});
    }
    s.hand = hand;
    s.drawCount = s._draw.length;
    s.discardCount = s._discard.length;
  }

  function enterStage(s, preferred = []) {
    const foe = foes[s.stage - 1];
    s.phase = 'turn';
    s.turn = 1;
    s.player = {...s.player, block:0, energy:s.player.maxEnergy};
    s.enemy = {id:foe.id, name:foe.name, hp:foe.hp, maxHp:foe.hp, block:0, intent:intent(s.stage,1)};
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
    const pool = Object.fromEntries(keys.map(k => [k,{card:makeCard(valid.get(k)),meaning:gloss(valid.get(k).meaning)}]));
    const meanings = [...new Set(keys.map(k => pool[k].meaning))];
    if (meanings.length < 3) throw new RangeError('至少需要 3 种不同释义，请再拆一包。');

    // Even an unlucky first pack should be playable. Reserve one of each role
    // when missing; preserve the identity of every card present in the deck.
    const sorted = keys.slice().sort((a,b) => hash(a)-hash(b));
    const used = new Set();
    for (const role of ['strike','guard','drain']) {
      const k = sorted.find(k => !used.has(k) && pool[k].card.kind === role) ||
        sorted.find(k => !used.has(k));
      if (pool[k].card.kind !== role) pool[k].card = makeCard(valid.get(k),role);
      used.add(k);
    }
    const seed = options.seed ?? Math.floor(Math.random()*4294967296);
    return enterStage({
      stage:1, stages:foes.length, player:{hp:36,maxHp:36,energy:3,maxEnergy:3,block:0},
      stats:{correct:0,wrong:0,kills:0},
      _seed:hash(seed), _cards:pool, _meanings:meanings, _power:0
    }, Array.isArray(options.firstKeys) ? options.firstKeys : []);
  }

  function play(s, key) {
    if (s.phase !== 'turn') return s;
    const card = s.hand.find(c => c.key === key);
    if (!card || card.cost > s.player.energy) return s;
    const next = {...s, phase:'question', lastAnswer:null, feedback:'选出与这张词卡相符的中文释义。'};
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
      next.feedback = '答错了，词卡本次失效。' + word + '：' + meaning;
      return next;
    }

    next.stats.correct++;
    const blocked = Math.min(s.enemy.block, card.damage);
    const dealt = Math.min(s.enemy.hp, card.damage - blocked);
    const healed = Math.min(card.heal, s.player.maxHp - s.player.hp);
    next.enemy = {...s.enemy, hp:s.enemy.hp-dealt, block:s.enemy.block-blocked};
    next.player = {...s.player, hp:s.player.hp+healed, block:s.player.block+card.block};
    next.feedback = '答对！造成 ' + dealt + ' 点伤害' +
      (blocked ? '，破盾 ' + blocked : '') + (card.block ? '，护盾 +' + card.block : '') +
      (healed ? '，回复 ' + healed : '') + '。';
    if (next.enemy.hp === 0) {
      next.stats.kills++;
      next.phase = s.stage === s.stages ? 'complete' : 'victory';
      if (next.phase === 'victory') next.rewards = rewards.map(r => ({...r}));
      next.feedback = next.phase === 'complete' ? '三关告捷！词境远征完成。' : '已击败' + s.enemy.name + '，选择一枚书签继续。';
    }
    return next;
  }

  function endTurn(s) {
    if (s.phase !== 'turn') return s;
    const move = s.enemy.intent;
    const lost = Math.min(s.player.hp, Math.max(0, move.damage - s.player.block));
    const next = {...s,player:{...s.player,hp:s.player.hp-lost,block:0,energy:s.player.maxEnergy},
      lastAnswer:null, feedback:s.enemy.name + '发动攻击，你损失了 ' + lost + ' 点生命。'};
    if (next.player.hp === 0) {
      next.phase = 'defeat';
      next.feedback = '生命耗尽，远征结束。词卡仍在你的图鉴里。';
      return next;
    }
    next.turn++;
    next.enemy = {...s.enemy,block:move.block,intent:intent(s.stage,next.turn)};
    next._draw = s._draw.slice();
    next._discard = [...s._discard,...s.hand.map(c => c.key)];
    drawHand(next);
    return next;
  }

  function advance(s, rewardIndex = 0) {
    if (s.phase !== 'victory' || !Number.isInteger(rewardIndex) || !s.rewards[rewardIndex]) return s;
    const next = {...s,stage:s.stage + 1};
    if (rewardIndex === 0) next._power += 2;
    else {
      const maxHp = s.player.maxHp + 5;
      next.player = {...s.player,maxHp,hp:Math.min(maxHp,s.player.hp+15)};
    }
    return enterStage(next);
  }

  return Object.freeze({start,play,answer,endTurn,advance});
});
