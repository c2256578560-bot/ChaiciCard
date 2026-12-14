/* 词界回响 · 蚀词者阵列。地图和战斗共同读取，不消耗抽牌、出题或路线 RNG。
   Keep the original encounter as the budget and reward owner. Slot 0 is
   always the node monster, including after KO. No saved sprite or HTML. */
(function (host, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tower-bestiary.js'));
  else host.TowerFormation = factory(host.TowerBestiary);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (book) {
  'use strict';
  const labels = {lead:'主攻',guard:'护卫',bard:'鼓舞',hexer:'咒师'};
  const tips = {
    guard:'为同伴施盾。联招命中护卫可阻止施盾。',
    bard:'让同伴下回合攻击增强。联招命中鼓舞者可打断。',
    hexer:'削弱下一次出牌伤害。联招命中咒师可打断。'
  };
  // 1-based positions in the existing regional ledger. Silhouettes favour
  // armour for guards, bells / flying singers for bards, spectres for curses.
  const escorts = [
    null,
    {guard:[2,5,13,15,17], bard:[4,7,9,11,14], hexer:[6,10,12,16]},
    {guard:[6,8,9,14,15], bard:[1,3,7,12,17], hexer:[4,5,10,11,13]},
    {guard:[3,6,13,15], bard:[1,5,9,12,16], hexer:[2,7,10,11,17,18]},
    {guard:[9,14,15,17], bard:[5,8,10,16,18], hexer:[3,4,7,11,12,13]}
  ];
  const pairings = [['guard','bard'],['bard','hexer'],['guard','hexer']];
  const bossWings = [[],['bard'],['bard','hexer'],['guard','hexer'],['guard','bard']];
  const pick = (salt,count) => {
    let h = 2166136261;
    for (const ch of salt) h = Math.imul(h ^ ch.codePointAt(0),16777619);
    return (h >>> 0) % count;
  };
  function team(node) {
    const {zone,stage,lane,kind} = node;
    if (!zone || stage <= 8) return [];
    if (kind === 'boss') return bossWings[zone];
    if (stage === 9) return ['guard']; // teach targeting before introducing curses
    if (zone === 1) {
      if (lane === 1 && kind === 'fight') return [];
      if (stage < 13) return [(lane === 0) !== (stage === 10) ? 'guard' : 'bard'];
      return [kind === 'elite' || lane === 2 ? 'hexer' : 'guard'];
    }
    const trio = kind === 'elite' || (lane !== 1 && (zone === 4 || (zone === 3 && stage >= 28)));
    const rotation = (stage+lane+zone) % 3;
    return trio ? pairings[rotation] : [['guard','bard','hexer'][rotation]];
  }

  // Pass TowerSpire.view's adjusted hp and s.spire.seed for a precise preview.
  function preview(node,seed=0) {
    const first = book?.byId(node?.monsterId);
    if (!first || first.zone !== node.zone || node.stage < 1 || node.stage > 40) return [];
    const roles = ['lead', ...team(node)];
    const used = new Set([first.shape]);
    const total = node.hp || first.hp;
    // The display's encounter total is exact. Remainders stay with the lead.
    const portions = roles.length === 3 ? (first.boss ? [0,17,15] : [0,24,21])
      : roles.length === 2 ? [0,first.boss ? 22 : 31] : [0];
    const hp = portions.map(p=>Math.round(total*p/100));
    hp[0] = total - (hp[1] || 0) - (hp[2] || 0);
    return roles.map((role,slot)=>{
      let foe = first;
      if (slot) {
        const options = escorts[node.zone][role]
          .map(i=>book.byId('echo-'+node.zone+'-'+String(i).padStart(2,'0')))
          .filter(m=>m && !used.has(m.shape));
        foe = options[pick('wings:1:'+seed+':'+node.id+':'+first.id+':'+role,options.length)];
        used.add(foe.shape);
      }
      return {id:foe.id,monsterId:foe.id,name:foe.name,slot,role,roleLabel:labels[role],
        hp:hp[slot],maxHp:hp[slot]};
    });
  }

  function create(s,lead) {
    const first = book?.byId(lead?.id), id = s?.spire?.history?.at(-1);
    if (!first || !id || s.stage <= 8 || !id.startsWith(s.stage+'-')) return [lead];
    const group = preview({monsterId:first.id,id,lane:Number(id.split('-')[1]),stage:s.stage,
      zone:first.zone,kind:first.rank === 'normal' ? 'fight' : first.rank,hp:lead.maxHp},s.spire.seed);
    if (group.length < 2) return [lead];
    const all = group.map(unit=> unit.slot === 0 ? {...lead,...unit} : {
      ...unit,zone:first.zone,pattern:book.byId(unit.id).pattern,elite:false,boss:false,enraged:false,
      force:0,armor:0,coins:0,block:0,tip:tips[unit.role]
    });
    return all.map(foe=>({...foe,intent:intent(foe,1,all)}));
  }

  // Per-round budget follows the *original* move and fury cycle. Removing a
  // wing never redirects its attack into the other units. Buff lasts one turn;
  // only an announced rally is allowed to raise a damaging move (by at most 2).
  function intent(foe,turn,all) {
    const lead = all[0], first = book.byId(lead.id);
    const moves = lead.enraged && first.fury ? first.fury : first.moves;
    const [raw,shield,stop] = moves[(turn-1)%moves.length];
    const total = raw ? raw+(lead.force||0) : 0;
    const share = first.zone === 1 ? .78 : all.length === 3 ? .84 : .90;
    const main = all.length === 1 ? total : Math.round(total*share);
    const reserve = total-main;
    const ally = all.find(o=>o.slot !== foe.slot && o.hp>0);
    const isLead = foe.slot === 0;
    if (!isLead && (turn-1) % (foe.slot === 2 ? 2 : 3) === 0) {
      const special = {damage:0,block:0,counter:'combo'};
      if (foe.role === 'guard' && ally) {
        const ward = 2+first.zone;
        return {...special,kind:'ward',ward,targetSlot:ally.slot,label:'援盾 +'+ward};
      }
      if (foe.role === 'bard' && ally) {
        return {...special,kind:'rally',rally:2,targetSlot:ally.slot,label:'鼓舞 +2'};
      }
      if (foe.role === 'hexer') {
        return {...special,kind:'hex',hex:2,label:'蚀咒 −2'};
      }
    }
    let damage = main, block = shield ? shield+(lead.armor||0) : 0;
    const counter = isLead && stop || '';
    if (!isLead) {
      damage = all.length === 2 ? reserve : foe.slot === 1 ? Math.ceil(reserve/2) : Math.floor(reserve/2);
      // After the leader falls the escorts change tactics. A bard is
      // more aggressive than a guard or hexer; they share at most the
      // original base attack plus the stage's normal force modifier.
      if (lead.hp <= 0) {
        const ratio = foe.role === 'bard' ? .66 : foe.role === 'guard' ? .53 : .47;
        const budget = first.attack+(lead.force||0);
        damage = ally ? Math.floor(budget/2) : Math.round(budget*ratio);
      }
      block = !damage || (foe.role === 'guard' && turn % 3 === 0) ? 2+Math.floor(first.zone/2) : 0;
    }
    if (damage && foe.rally>0) damage += Math.min(2,foe.rally);
    let label = damage ? '攻击 '+damage : '';
    if (block) label += (damage ? ' · ' : '')+'护盾 +'+block;
    if (counter) label = '蓄力 '+damage+(counter === 'combo' ? ' · 联招可打断' : ' · 破盾可打断');
    return {kind:counter ? 'charge' : block ? 'guard' : 'attack',damage,block,counter,
      label:(isLead && lead.enraged ? '狂暴 · ' : !isLead && !lead.hp ? '反扑 · ' : '')+label};
  }
  return Object.freeze({create,preview,intent});
});
