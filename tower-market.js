/* 星潮商行. One atomic save for goods + coins; same profile lock as the pack opener.
   The ledger functions are also testable in Node without a DOM or a storage backend. */
(function (host, factory) {
  'use strict';
  const market = factory();
  if (typeof module === 'object' && module.exports) module.exports = market;
  else host.ChaiciTowerMarket = market;
})(globalThis, function () {
  'use strict';
  const PACK_CAP = 50, PACK_PRICE = 25, MAX_LEVEL = 5;
  const items = Object.freeze({
    potion: {name: '星露药水', price: 15, effect: '回复 15 点生命'},
    guard:  {name: '潮汐护符', price: 10, effect: '立刻获得 12 点护盾'},
    spark:  {name: '引星火种', price: 12, effect: '本回合能量 +1'}
  });
  const has = (obj, key) => obj != null && Object.prototype.hasOwnProperty.call(obj, key);
  const valid = n => Number.isSafeInteger(n) && n >= 0;
  const count = (obj, key) => !has(obj, key) ? 0 : valid(obj[key]) ? obj[key] : NaN;
  const levelOf = (p, key) => count(p.towerLevels, key);
  const upgradePrice = lv => (lv + 1) * 10;
  const packRemaining = day => Math.max(0, PACK_CAP - count(day, 'extraBought') - count(day, 'shinyBought'));
  const fail = reason => ({ok: false, reason});
  const corrupt = () => fail('存档异常，未扣金币');

  // A caller may compare a displayed quote against the level read inside the lock.
  // Invalid and failed purchases never mutate the old profile or its nested maps.
  function purchase(p, request, {coins, owned, date}) {
    if (!p || !valid(coins) || !p.days || !/^\d{4}-\d\d-\d\d$/.test(date)) return corrupt();
    const {id, key, quantity = 1, expected} = request;
    let cost, label, add;
    if (id === 'shiny') {
      if (![1, 5, 10].includes(quantity)) return fail('购买数量无效');
      const day = p.days[date] || {fresh: [], correct: []};
      const left = packRemaining(day), stock = count(p, 'shinyPacks') + quantity;
      if (!valid(left) || !valid(stock)) return corrupt();
      if (left < quantity) return fail(left ? '今日只可再买 ' + left + ' 包' : '今日已买满 50 包');
      label = '炫卡包 ×' + quantity;
      cost = PACK_PRICE * quantity;
      const updated = {...day, shinyBought: count(day, 'shinyBought') + quantity};
      add = {shinyPacks: stock, days: {...p.days, [date]: updated}};
    } else if (id === 'level') {
      if (typeof key !== 'string' || !owned?.has(key)) return fail('只能强化已收藏的词卡');
      const level = levelOf(p, key);
      if (!valid(level)) return corrupt();
      if (level >= MAX_LEVEL) return fail('这张词卡已满级');
      if (expected !== level) return fail('等级已变化，已刷新价格');
      cost = upgradePrice(level);
      label = '词卡强化至 +' + (level + 1);
      add = {towerLevels: {...p.towerLevels, [key]: level + 1}};
    } else if (has(items, id)) {
      const stock = count(p.towerItems, id) + 1;
      if (!valid(stock)) return corrupt();
      cost = items[id].price;
      label = items[id].name + ' ×1';
      add = {towerItems: {...p.towerItems, [id]: stock}};
    } else return fail('商品不存在');
    if (coins < cost) return fail('还差 ' + (cost - coins) + ' 金币');
    const spent = count(p, 'towerSpend') + cost;
    if (!valid(spent)) return corrupt();
    return {ok: true, cost, label, next: {...p, ...add, towerSpend: spent}};
  }

  // Battle calls this on the transaction's fresh profile ONLY after a successful
  // item action. The battle snapshot and decremented inventory persist together.
  function consume(p, id) {
    if (!has(items, id) || !(count(p?.towerItems, id) > 0)) return false;
    p.towerItems = {...p.towerItems, [id]: p.towerItems[id] - 1};
    return true;
  }

  const el = id => document.getElementById(id);
  let pending = false, entries = [], quote = null, dayShown, team = new Set();
  const art = {
    potion: '<path d="M22 10h20v9l-2 2v4c8 4 14 10 14 18 0 13-10 17-22 17S10 56 10 43c0-8 6-14 14-18v-4l-2-2z" fill="#fbece4"/><path d="M15 40q11-7 17-2t17-2c6 15-6 20-17 20s-20-5-17-16" fill="#dc4464" stroke="none"/><path d="M22 42q-3 6 3 8M24 19h16" fill="none"/><path d="M25 6h14v8H25z" fill="#f4ab55"/>',
    guard: '<path d="m32 5 22 9-1 18c-1 12-9 20-21 27-12-7-20-15-21-27l-1-18z" fill="#a7e7da"/><path d="m32 12 15 6v13q-1 12-15 20z" fill="#379c9a" stroke="none"/><path d="m32 18 3 9 9 4-9 4-3 9-3-9-9-4 9-4z" fill="#fff5cc"/>',
    spark: '<circle cx="31" cy="32" r="22" fill="#ffe3a2"/><path d="M36 3 16 37l12-1-1 25 22-35-14 1z" fill="#ef9b21"/><path d="m13 7 1 6 5 1-5 2-1 5-2-5-5-2 5-1zM51 40l2 5 5 2-5 1-2 6-1-6-6-1 6-2z" fill="#fff6c1" stroke-width="1.5"/>'
  };

  // Only constants enter the markup. Words, meanings and receipts use DOM text.
  function mount(root) {
    root.innerHTML = `
      <div class="tm-wallet">
        <strong id="tmCash"></strong>
        <button id="tmBack" type="button">返回战斗 <span aria-hidden="true">↗</span></button>
      </div>
      <div class="tm-aisles" role="group" aria-label="跳到商店分区">
        <button type="button" data-shelf=".tm-forge">强化</button>
        <button type="button" data-shelf="#tmSupply">道具</button>
        <button type="button" data-shelf=".tm-pack">炫包</button>
        <button type="button" data-shelf=".refill">普通包</button>
        <button type="button" data-shelf="#skins">皮肤</button>
        <button type="button" data-shelf="#deckShop">词库</button>
      </div>
      <div class="tm-stalls">
        <article class="tm-pack">
          <div class="tm-sky" aria-hidden="true">
            <i></i><i></i><i></i>
            <div class="tm-foil"><b>星 潮<span>✦</span></b><img src="art/codex-tide.svg" alt=""><small>HOLO　 /　05</small></div>
          </div>
          <div class="tm-pack-title"><h2>星潮炫卡包</h2><strong id="tmStock"></strong></div>
          <p>每包 5 张，保底 1 张 SR 或 SSR。<br>25 金币 / 包，不占免费额度。</p>
          <div class="tm-sale">
            <select id="tmQuantity" aria-label="购买炫卡包数量"><option value="1">1 包</option><option value="5">5 包</option><option value="10">10 包</option></select>
            <button type="button" id="tmShiny"></button>
            <button type="button" id="tmOpen">去撕炫包</button>
          </div>
          <p id="tmCap"></p>
        </article>
        <article class="tm-forge">
          <div class="tm-forge-head"><h2>词卡强化</h2><strong id="tmForgeGold"></strong></div>
          <p>永久强化，最高 +5。在队词卡优先。</p>
          <div id="tmForgeBody">
            <label id="tmMatches" for="tmSearch" aria-live="polite"></label>
            <div class="tm-pick">
              <input type="search" autocomplete="off" id="tmSearch" aria-label="按单词或释义查找已收藏词卡" placeholder="搜单词或释义">
              <select id="tmEquip" aria-label="选择要强化的已收藏词卡"></select>
            </div>
            <div class="tm-sample" id="tmSample">
              <div id="tmArt" aria-hidden="true"></div>
              <div class="tm-info">
                <h3 id="tmWord"></h3><p id="tmGloss"></p><div id="tmRank"></div>
              </div>
            </div>
            <p id="tmEffect"></p>
            <div class="tm-forge-actions">
              <button type="button" id="tmLevel"></button>
              <button type="button" id="tmContinue">回到战斗</button>
            </div>
            <p id="tmConfirmed" aria-live="polite" hidden></p>
          </div>
          <div id="tmEmpty">
            <p>先撕一包，抽到的单词就能在这里强化。</p>
            <button type="button" id="tmGetCards">去抽卡</button>
          </div>
        </article>
      </div>
      <h2 id="tmSupply">战斗道具</h2>
      <p>每用一次消耗 1 件，没用完的留到下次远征。</p>
      <div class="tm-shelf">${Object.entries(items).map(([id, item]) => `
        <article class="tm-item tm-${id}">
          <div class="tm-icon"><svg viewBox="0 0 64 64" stroke="#242845" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[id]}</svg></div>
          <div class="tm-stock"><h3>${item.name}</h3><b id="tmCount-${id}"></b><p>${item.effect}</p></div>
          <button type="button" id="tmBuy-${id}"></button>
        </article>`).join('')}</div>
      <p id="tmReceipt" role="status" aria-live="polite"></p>`;
    root.querySelectorAll('[data-shelf]').forEach(button => {
      button.onclick = () => {
        const shelf = el('market').querySelector(button.dataset.shelf);
        const target = shelf.matches('#skins, #deckShop') ? shelf.previousElementSibling : shelf;
        target.tabIndex = -1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      };
    });
    el('tmSearch').addEventListener('input', () => filterCards());
    el('tmEquip').addEventListener('change', renderUpgrade);
    el('tmContinue').onclick = el('tmBack').onclick = () => el('battleNav').click();
    el('tmGetCards').onclick = () => el('homeNav').click();
    el('tmQuantity').onchange = renderStock;
    el('tmOpen').onclick = () => selectShinyPack();
    el('tmShiny').onclick = () => buy({id: 'shiny', quantity: Number(el('tmQuantity').value)});
    el('tmLevel').onclick = () => { if (quote) buy(quote); };
    for (const id of Object.keys(items)) el('tmBuy-' + id).onclick = () => buy({id});
  }

  function priced(btn, action, cost, alternative = '') {
    const gap = cost - balance();
    btn.disabled = pending || !!alternative || !Number.isFinite(gap) || gap > 0;
    btn.textContent = alternative || (gap > 0 ? cost + ' 金币 · 差 ' + gap : cost + ' 金币 · ' + action);
    btn.setAttribute('aria-label', alternative || action + '，' + cost + ' 金币' + (gap > 0 ? '，还差 ' + gap + ' 金币' : ''));
  }

  function renderStock() {
    const qty = Number(el('tmQuantity').value), stock = count(profile, 'shinyPacks');
    dayShown = dayKey();
    const left = packRemaining(profile.days[dayShown]), invalid = !valid(left) || !valid(stock);
    el('tmCap').textContent = invalid ? '存档异常，暂不可购买' :
      '普通包与炫包共限 50 包 / 天 · 还可买 ' + left + ' 包';
    el('tmStock').textContent = '库存 ' + (valid(stock) ? stock : '—') + ' 包';
    el('tmOpen').hidden = !(stock > 0);
    el('tmOpen').disabled = pending;
    el('tmQuantity').disabled = pending || invalid || !left;
    priced(el('tmShiny'), '购买', PACK_PRICE * qty,
      invalid ? '暂不可购买' : !left ? '今日已售罄' : qty > left ? '仅余 ' + left + ' 包' : '');
    el('tmShiny').setAttribute('aria-label', '星潮炫卡包 ' + qty + ' 包，' + el('tmShiny').getAttribute('aria-label'));
  }

  function filterCards() {
    const term = el('tmSearch').value.trim().toLowerCase();
    const options = entries.filter(e => !term || (e.word + ' ' + e.meaning).toLowerCase().includes(term));
    const selector = el('tmEquip'), previous = selector.value;
    el('tmMatches').textContent = term ? '匹配 ' + options.length + ' / ' + entries.length + ' 张词卡'
      : '已收藏 ' + entries.length + ' 张' + (team.size ? ' · 当前牌组 ' + team.size + ' 张' : '');
    // On a full 1,310-word album, buying a supply must not rebuild the native
    // picker and displace the current word on every purchase.
    const signature = options.map(e => e.key + ':' + levelOf(profile,e.key) + (team.has(e.key) ? '+' : '')).join('|');
    if (selector._tmSignature === signature) return renderUpgrade();
    selector._tmSignature = signature;
    const choices = document.createDocumentFragment();
    for (const e of options) {
      const detail = team.has(e.key) ? '已入队' : decks[e.deck].title;
      choices.append(new Option(e.word + ' · ' + detail + ' +' + levelOf(profile, e.key), e.key));
    }
    selector.replaceChildren(choices);
    if (!options.length) selector.add(new Option('没有匹配的词卡', ''));
    selector.disabled = !options.length;
    if (options.some(e => e.key === previous)) selector.value = previous;
    renderUpgrade();
  }

  function renderUpgrade() {
    const key = el('tmEquip').value, entry = byKey.get(key);
    quote = null;
    el('tmConfirmed').hidden = true;
    el('tmSample').hidden = el('tmLevel').hidden = el('tmEffect').hidden = !entry;
    if (!entry) return;
    const level = levelOf(profile, key);
    const maxed = level >= MAX_LEVEL;
    el('tmWord').textContent = entry.word;
    el('tmWord').lang = decks[entry.deck].voice;
    el('tmGloss').textContent = entry.meaning;
    if (el('tmArt').dataset.key !== key) {
      el('tmArt').replaceChildren(wordArt.create(entry));
      el('tmArt').dataset.key = key;
    }
    el('tmRank').textContent = entry.tier.id + '　/　强化 +' + (valid(level) ? level : '—');
    if (!valid(level) || level > MAX_LEVEL) {
      el('tmEffect').textContent = '存档异常';
      priced(el('tmLevel'), '', 0, '无法强化');
      return;
    }
    const core = globalThis.ChaiciBattleCore;
    const current = core.preview(entry, level), next = core.preview(entry, Math.min(MAX_LEVEL, level + 1));
    const pos = globalThis.ChaiciTowerCombos?.posLabel(entry);
    const effects = [['damage','伤害'], ['block','护盾'], ['heal','回复']]
      .filter(([field]) => current[field])
      .map(([field,label]) => label + ' ' + current[field] + (maxed ? '' : ' → ' + next[field]));
    if (current.boost) effects.push('本回合下次答对伤害 +' + current.boost);
    if (current.refund) effects.push('每回合首次疾风返还 ' + current.refund + ' 能量');
    el('tmEffect').textContent = (pos ? pos + ' · ' : '') + current.label + '　' + effects.join('　');
    quote = {id: 'level', key, expected: level};
    priced(el('tmLevel'), '强化', upgradePrice(level), maxed ? '已满级' : '');
    el('tmLevel').setAttribute('aria-label', entry.word + '，' + el('tmLevel').getAttribute('aria-label'));
  }

  // Keep the original purchase handlers intact. The regular booster, owned skins
  // and language packs are the same DOM controls, not a second store or wallet.
  function dressCatalog() {
    const refill = el('market').querySelector('.refill');
    if (refill && !refill.querySelector('.tm-ordinary')) {
      const icon = document.createElement('span');
      icon.className = 'tm-ordinary';
      icon.setAttribute('aria-hidden', 'true');
      refill.prepend(icon);
      refill.querySelector('h3').textContent = '普通卡包';
      refill.querySelector('p').textContent =
        '每天免费 50 包，用完后才消耗普通加购包。每包 5 张，不保底。普通与炫包合计限购 50 包，按本地时间零点重置。库存可跨天保留。';
      el('deckShop').previousElementSibling.textContent = '选择词库';
    }
    for (const item of el('skins').children) {
      const img = item.querySelector('img');
      if (!img || item.querySelector('.tm-coat')) continue;
      const stage = document.createElement('div');
      stage.className = 'tm-coat'; stage.setAttribute('aria-hidden','true');
      const wrap = document.createElement('span');
      wrap.className = 'tm-skin';
      img.replaceWith(stage); stage.append(wrap); wrap.append(img);
      if (item.dataset.preview === profile.skin) item.classList.add('tm-equipped');
    }
    const deckIds = Object.keys(decks);
    [...el('deckShop').children].forEach((tile, i) => {
      if (tile.querySelector('.tm-lex')) return;
      const id = deckIds[i], deck = decks[id];
      if (!deck) return;
      const label = document.createElement('div');
      label.className = 'tm-lex'; label.dataset.lex = id;
      label.textContent = deck.tag;
      const cards = words.filter(e => e.deck === id);
      const progress = document.createElement('span');
      progress.textContent = cards.filter(e => collection.has(e.key)).length + ' / ' + cards.length;
      label.append(progress); tile.prepend(label);
      tile.querySelector('p').textContent = deck.note;
      tile.querySelector('button').setAttribute('aria-label','选择' + deck.title + '卡包');
    });
  }

  function render() {
    const root = el('towerMarket');
    if (!root) return;
    if (!el('tmShiny')) mount(root);
    dressCatalog();
    el('tmCash').textContent = '金币余额　◉ ' + balance();
    el('tmForgeGold').textContent = '◉ ' + balance();
    el('tmForgeGold').setAttribute('aria-label', '余额 ' + balance() + ' 金币');
    const run = profile.towerRun;
    team = new Set(run && Array.isArray(run.hand) && !['complete','defeat'].includes(run.phase)
      ? Object.keys(run._cards || {}).filter(k => collection.has(k) && run._cards[k]?.card?.key === k) : []);
    const latest = Array.isArray(profile.lastReceipt) ? profile.lastReceipt.filter(k => collection.has(k)) : [];
    const order = new Set([...team, ...latest, ...Array.from(collection).reverse()]);
    entries = Array.from(order, k => byKey.get(k)).filter(Boolean);
    el('tmContinue').hidden = !team.size;
    el('tmForgeBody').hidden = !entries.length;
    el('tmEmpty').hidden = !!entries.length;
    renderStock();
    filterCards();
    for (const [id, item] of Object.entries(items)) {
      el('tmCount-' + id).textContent = '× ' + count(profile.towerItems, id);
      const btn = el('tmBuy-' + id);
      priced(btn, '购买', item.price);
      btn.setAttribute('aria-label', item.name + '，' + btn.getAttribute('aria-label'));
    }
  }

  // Battle's 强化 action goes straight to the forge. The regular market tab
  // still opens the entire shop from the top.
  function focusForge() {
    if (!el('tmForgeBody') || el('market').hidden) return;
    el('tmSearch').value = '';
    filterCards();
    if (team.size && !team.has(el('tmEquip').value)) {
      el('tmEquip').value = team.values().next().value;
      renderUpgrade();
    }
    el('towerMarket').querySelector('[data-shelf=".tm-forge"]').click();
  }

  async function buy(request) {
    if (pending) return;
    pending = true;
    let receipt, upgraded = false;
    try {
      await transactPack(() => {
        const result = purchase(profile, request, {
          coins: balance(), owned: collection, date: dayKey()
        });
        if (!result.ok) { receipt = result.reason; return; }
        // Publish the new profile to the app only AFTER a successful disk write.
        localStorage.setItem(clubKey, JSON.stringify(result.next));
        profile = result.next;
        upgraded = request.id === 'level';
        receipt = result.label + ' · −' + result.cost + ' 金币';
      });
    } catch { receipt = '无法保存，请检查浏览器存储'; }
    finally { pending = false; }
    el('wallet').textContent = '◉ ' + balance();
    renderMarket();
    if (upgraded && el('tmEquip').value === request.key) {
      const e = byKey.get(request.key), level = levelOf(profile, request.key);
      const damage = globalThis.ChaiciBattleCore.preview(e, level).damage;
      const prior = globalThis.ChaiciBattleCore.preview(e, level - 1).damage;
      el('tmConfirmed').hidden = false;
      el('tmConfirmed').textContent = e.word + ' 已强化 +' + level + ' · 伤害 ' + prior + '→' + damage +
        ' · −' + upgradePrice(level - 1) + ' 金币';
      el('tmReceipt').textContent = '';
    } else {
      el('tmReceipt').textContent = receipt;
      toast(receipt);
    }
  }

  function refreshDate() {
    if (el('tmShiny') && !el('market').hidden && dayKey() !== dayShown) renderStock();
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('focus', refreshDate);
    window.setInterval(refreshDate, 30000);
  }
  return Object.freeze({render, focusForge, consume, purchase, packRemaining, MAX_LEVEL, PACK_PRICE, PACK_CAP});
});
