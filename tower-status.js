/* 词界回响 · Local one-turn status rules. The battle core owns timing:
   call apply only after an accepted correct word, use the previous flags
   for that word's bonus, and clear flags after the enemy's turn. */
(function (host, factory) {
  'use strict';
  const status = factory();
  if (typeof module === 'object' && module.exports) module.exports = status;
  else host.TowerStatus = status;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const info = Object.freeze(Object.fromEntries([
    ['exposed', '破绽', 'enemy', 2, '本回合下一张答对的词卡伤害 +2。'],
    ['weaken', '虚弱', 'enemy', 2, '本回合敌方攻击 −2，最低为 0。'],
    ['regen', '回春', 'player', 2, '本回合末若仍存活，回复 2 点生命。']
  ].map(([id,label,target,amount,description]) =>
    [id,Object.freeze({id,label,target,amount,description})])));
  const empty = Object.freeze({});
  const is = (fx,id) => !!fx && Object.prototype.hasOwnProperty.call(fx,id) && fx[id] === true;
  const amount = (fx,id) => is(fx,id) ? info[id].amount : 0;

  function read(s) {
    const saved = s?.spire && s.statusEffects;
    if (!saved) return empty;
    const active = Object.keys(info).filter(id=>is(saved,id));
    return active.length ? Object.fromEntries(active.map(id=>[id,true])) : empty;
  }

  function apply(previous,path,reacted=false) {
    const active = {};
    // Only the hit that is taking place now can consume a previous 破绽.
    // Reapplying any of these effects writes a flag, never adds another stack.
    if (path === 'assault') active.exposed = true;
    if (is(previous,'weaken') || (path === 'insight' && reacted === true)) active.weaken = true;
    if (is(previous,'regen') || path === 'support') active.regen = true;
    return active;
  }

  const attack = (base,fx) => Number.isFinite(base) ? Math.max(0,base-amount(fx,'weaken')) : 0;
  const bonus = fx => amount(fx,'exposed');
  // Resolve after damage; the caller must not use this to revive a KO.
  const heal = fx => amount(fx,'regen');

  return Object.freeze({info,read,apply,attack,bonus,heal});
});
