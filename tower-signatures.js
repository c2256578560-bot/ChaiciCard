/* 词界回响 · 职业技. No inventory, payout, quiz or storage side effects.
   The battle core resets the three encounter flags and spends a scholar
   mark only when a word is answered correctly (never on a sentence). */
(function (host, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./tower-spire.js'),require('./tower-status.js'),()=>require('./battle-core.js'));
  } else host.TowerSignatures = factory(host.TowerSpire,host.TowerStatus,()=>host.ChaiciBattleCore);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (spire,status,getCore) {
  'use strict';
  const skills = Object.freeze([
    Object.freeze({id:0,title:'群星标记',description:'下一张答对的词卡伤害 +4。'}),
    Object.freeze({id:1,title:'流时回拨',description:'本回合回复 1 点能量，最多回满。'}),
    Object.freeze({id:2,title:'曙光壁垒',description:'本回合护盾 +6。'})
  ]);

  function canUse(s,heroId) {
    if (![0,1,2].includes(heroId) || (s?.heroId !== undefined && s.heroId !== heroId) ||
        s?.tower !== true || s.stages !== 40 || s.phase !== 'turn' ||
        !Number.isSafeInteger(s.floorCorrect) || s.floorCorrect < 1 ||
        s.signatureUsed || s.signatureBoost ||
        !Number.isFinite(s.player?.hp) || s.player.hp <= 0 ||
        !Number.isFinite(s.enemy?.hp) || s.enemy.hp <= 0) return false;
    if (!spire?.validFormation(s)) return false;
    const {energy,maxEnergy,block} = s.player;
    if (heroId === 1) {
      if (!Number.isSafeInteger(energy) || energy < 0 || !Number.isSafeInteger(maxEnergy) ||
          energy >= maxEnergy || !Array.isArray(s.hand)) return false;
      // No wasting the one cast on an empty or already fully funded hand.
      const costs = s.hand.map(c => c?.cost).filter(n => Number.isSafeInteger(n) && n > 0);
      return costs.some(n => n <= energy + 1) && costs.reduce((sum,n) => sum+n,0) > energy;
    }
    if (heroId === 2) {
      if (!status || !Number.isSafeInteger(block) || block < 0) return false;
      // A passive support unit can be selected while its allies attack.
      if (s.enemies) return getCore()?.forecast(s).incoming > block;
      return status.attack(s.enemy.intent?.damage,status.read(s)) > block;
    }
    return true;
  }

  function use(s,heroId) {
    if (!canUse(s,heroId)) return s;
    const skill = skills[heroId];
    const next = {...s,signatureUsed:true,feedback:skill.title+' · '+skill.description,
      lastAnswer:null,lastCombo:null,lastUltimate:null,...(s.reactionRules ? {lastReaction:null} : {})};
    if (heroId === 0) next.signatureBoost = 4;
    if (heroId === 1) next.player = {...s.player,energy:s.player.energy + 1};
    if (heroId === 2) next.player = {...s.player,block:s.player.block + 6};
    return next;
  }
  return Object.freeze({skills,canUse,use});
});
