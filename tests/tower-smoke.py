#!/usr/bin/env python3
"""Playwright integration tests for the tower, using only loopback and disposable stores.

    CHROMIUM_BIN=/path/to/chromium python tests/tower-smoke.py [--shots /tmp/tower-shots]
    python tests/tower-smoke.py --only mobile --flow game
    python tests/tower-smoke.py --webkit --only mobile  # install Playwright WebKit first

Install Chromium with python -m playwright install chromium if CHROMIUM_BIN is unset.
No live site, cloud save, API key, or player account is used. Fixture words are real
cards. WebKit uses tap + pointer drag; only Chromium dispatches native touch drags.
Only initial inventories, legacy saves and extra test gold are seeded. Combat,
item use, shopping, and pack opening go through the UI. A read-only rule probe
covers the scoring function for arbitrary token sequences.
"""
import argparse
import json
from pathlib import Path
from os import getenv
from urllib.parse import urlsplit
from datetime import datetime, timezone
from smoke import local_page, launch, sync_playwright, ok, width, tear, session

SIZES = {"mobile": (390, 844), "desktop": (1280, 800), "small": (320, 640)}
CARDS = ["good", "bad", "read", "books", "happy"]


def action(name, value=None):
    suffix = '' if value is None else f'[data-value="{value}"]'
    return '#battle [data-battle-action="' + name + '"]' + suffix


def state(pg):
    return pg.evaluate('''() => {
      const p = readProfile(), s = p.towerRun;
      if (!s) return null;
      return {phase:s.phase, stage:s.stage, stats:s.stats, turn:s.turn,
        player:s.player, enemy:s.enemy, hand:s.hand, combo:s.lastCombo,
        last:s.lastAnswer, question:s.question, route:s.routeHistory, routes:s.routes,
        ultimate:s.lastUltimate, ready:s.ultimateReady, used:s.ultimateUsed,
        elements:s.elements||[], keys:s.entries.map(e=>e.key), balance:balance(), gold:p.towerGold||0};
    }''')


def seed_legacy(pg, extra=0):
    pg.evaluate('''({keys,extra}) => {
      const d=dayKey(), p={deck:'cet4',skin:'frost',owned:['original','frost'],
        newGoal:7,reviewGoal:6,days:{
          [dayKey(-1)]:{freeUsed:1,fresh:[],correct:keys.slice(0,4)},
          [d]:{freeUsed:3,fresh:keys,correct:['read'],lastPack:keys}},
        history:{books:{wrong:true,misses:2,due:d,streak:0}},badges:['first'],lastReceipt:keys};
      if (extra) p.towerGold=extra;
      localStorage.setItem(storageKey,JSON.stringify(keys));
      localStorage.setItem(learnedKey,JSON.stringify(['read']));
      localStorage.setItem(clubKey,JSON.stringify(p));
    }''', {"keys": CARDS, "extra": extra})
    pg.reload()
    verify = pg.evaluate('''() => collection.size===5 && learned.has('read') &&
      profile.history.books.wrong && profile.history.books.misses===2 &&
      profile.skin==='frost' && document.body.dataset.skin==='frost' && profile.owned.includes('frost') &&
      profile.newGoal===7 && profile.reviewGoal===6 && remaining()===47''')
    ok(verify and pg.evaluate('balance()') == 15 + extra, 'legacy skin, inventory, spelling, goals, quota and gold preserved')


def check_rules(pg):
    results = pg.evaluate('''keys => {
      const entries=keys.map(k=>byKey.get(k));
      const phrases=['I read books','I can read books','I can read books because I am happy',
                     'the the the','I know the word xxxunowned','I can books'];
      return phrases.map(p=>ChaiciTowerSentence.evaluate(p.split(' '), {entries}));
    }''', CARDS)
    damage = [r.get("damage") for r in results[:3] if r.get("ok")]
    ok(len(damage) == 3 and 0 < damage[0] < damage[1] < damage[2] <= 32,
       "simple < modal < complex sentence damage", results[:3])
    ok(not any(r.get('ok') for r in results[3:]), 'no ultimate for fragments or unowned words')


class UI:
    def __init__(self, pg, mode, shots):
        self.pg = pg
        self.touch = mode != "desktop"
        self.shots = shots
        self.mode = mode

    def click(self, selector):
        parent={'#albumNav':'#homeNav','#marketNav':'#homeNav','#awardsNav':'#battleNav'}.get(selector)
        if parent and self.pg.locator(selector).is_hidden():
            self.click(parent)
        btn = self.pg.locator(selector).first
        if self.touch:
            btn.tap()
        else:
            btn.click()

    def snap(self, name):
        width(self.pg, name)
        if self.shots:
            self.pg.screenshot(path=str(self.shots / f"{self.mode}-{name}.png"), full_page=True)

    def open_pack(self, shiny=False):
        p = self.pg
        before = session(p)
        stock = p.evaluate("shinyStock()")
        if self.touch:
            finger = p.context.browser.browser_type.name == 'chromium'
            tear(p, 0.07, touch=finger)
            p.wait_for_timeout(550)
            ok(before == session(p) and p.evaluate("shinyStock()") == stock, "cancelled tear: no debit")
            tear(p, 0.81, touch=finger)
        else:
            p.locator('#pack').focus()
            p.keyboard.press('Enter')
        p.wait_for_function("!opening && draw.length===5 && !$('reader').hidden")
        after = session(p)
        ok(len(set(after['draw'])) == 5 and set(after['draw']) <= set(after['keys']),
           'five distinct drawn cards immediately owned', after['draw'])
        if shiny:
            ok(before['remaining'] == after['remaining'] and p.evaluate("shinyStock()") == stock - 1,
               "shiny pack uses paid stock only")
            ok(p.evaluate("draw.some(e=>['SR','SSR'].includes(e.tier.id))"), "guaranteed SR or SSR")
        else:
            ok(before['remaining'] == after['remaining'] + 1 and after['balance'] == 10,
               "one free pack for 10 collection coins")
            ok({'read','books','learn','english'} <= set(after['draw']), 'playable starter words')
        for i in range(5):
            if self.touch:
                # Space taps so a mobile double-tap gesture cannot eat a card.
                p.wait_for_timeout(330)
                self.click("#nextCard")
            else:
                p.keyboard.press('ArrowRight')
            if i < 4:
                p.wait_for_function("n=>readingIndex===n", arg=i+1)
        p.locator('#battleFromPack').wait_for(state='visible')
        return after

    def answer(self, key, correct=True, reload=False):
        p = self.pg
        self.click(action("play", key))
        s = state(p)
        assert s["phase"] == "question" and s['question']['key'] == key, s
        if s['elements']:
            card = next(c for c in s['hand'] if c['key'] == key)
            assert p.locator('.ccq-castInfo').get_attribute('data-element') == (card.get('element') or card['kind'])
            trait = p.locator('.ccq-prompt .ccq-trait').inner_text()
            assert card['trait']['name'] in trait and card['trait']['effect'] in trait, trait
        if reload:
            p.reload()
            ok(s == state(p), "pending question, options and energy survive reload")
        q = s['question']
        answer = p.evaluate("k => readProfile().towerRun._cards[k].meaning", key)
        choices = q['options']
        assert len(choices) >= 3 and len(set(choices)) == len(choices) and answer in choices
        idx = next(i for i, v in enumerate(choices) if (v == answer) == correct)
        self.click(action('answer', idx))
        new = state(p)
        assert new['last']['correct'] == correct, new
        if not correct:
            ok(new['enemy']['hp'] == s['enemy']['hp'] and answer in p.locator('#battle').inner_text(),
               "wrong answer has correction and no damage")
        return new


def fresh(ui):
    p = ui.pg
    ok(p.locator('#battle').is_visible() and p.locator('#battleNav[aria-current="page"]').count() == 1
       and not p.locator(action('play')).count(), 'first visit: battle home with no borrowed cards')
    ui.snap('empty')
    ui.click('#battle .ccq-empty .ccq-primary')
    ui.snap('standard')
    after = ui.open_pack()
    ui.click('#battleFromPack')
    p.locator(action('play')).first.wait_for()
    hand = p.locator(action('play')).evaluate_all('nodes=>nodes.map(n=>n.dataset.value)')
    ok(len(hand) == 5 and set(hand) == set(after['draw']), 'drawn hand goes straight to battle')
    ui.snap('starter')
    aligned = p.locator(action('play')).evaluate_all('''buttons => buttons.every(b=>{
      const k=b.dataset.value, e=byKey.get(k), c=ChaiciBattleCore.preview(e);
      return b.dataset.kind===c.kind && b.dataset.element===c.element && b.dataset.path===c.path &&
        b.querySelector('.ccq-trait')?.innerText.includes(c.trait.name) &&
        b.querySelector('.ccq-tile [data-word]')?.dataset.word===k &&
        b.innerText.includes(c.label) && b.innerText.includes(ChaiciTowerCombos.posLabel(e));
    })''')
    s = state(p)
    ok(aligned and set(s['elements']) == {c.get('element') or c['kind'] for c in s['hand']} and len(s['elements'])<=3,
       'starter loadout, word, illustration, part of speech, element and trait agree')
    ui.answer(hand[0], correct=False, reload=True)
    ok(p.evaluate('''k=>{
        const h=profile.history[k], r=h.recall;
        return h.wrong && h.battleMisses===1 && profile.towerCareer.wrong===1 &&
          r.failed && r.due-r.reviewed===10*60000;
       }''',hand[0]), 'battle miss updates notebook, ten-minute review and career')
    for name in ['album','study','market','awards','battle']:
        ui.click('#' + name + 'Nav')
        assert p.locator('#' + name).is_visible()
        width(p, name)
        if name == 'study':
            p.locator('#tsSource').select_option('battle')
            ui.snap('mistakes')
            ui.click('#study [data-retry]')
            p.locator('#quizAnswer').fill(hand[0])
            ui.click('#quizCheck')
            ui.click('#quizClose')
            ok(p.evaluate('''k=>{
              const h=profile.history[k],r=h.recall;
              return !h.wrong && learned.has(k) && !r.failed && r.due-r.reviewed===20*60000;
            }''', hand[0]), 'independent spelling clears the mistake and starts the first interval')
        if name == 'awards':
            ui.click('#awards [data-filter=tower]')
            ui.click('#awards [data-award=kills]')
            ui.snap('achievement')
            ui.click('#awards .aw-close')
        if name == 'album':
            album = p.locator('#albumCards .card').evaluate_all('''buttons => buttons.length===5 && buttons.every(b=>{
              const k=b.querySelector('.specimen [data-word]')?.dataset.word;
              const e=byKey.get(k), c=ChaiciBattleCore.preview(e);
              const label=b.querySelector('.word-skill');
              const path=ChaiciBattleCore.paths.find(x=>x.id===c.path);
              return label?.dataset.kind===c.element && path && label.innerText.includes(path.name);
            })''')
            ok(album, 'gallery pairs every starter illustration with its combat skill')
            p.locator('#albumSort').select_option('recent')
            recent = p.locator('#albumCards .card').evaluate_all('cards=>cards.map(c=>c.dataset.key)')
            ok(recent==after['draw'][::-1], 'recent collection order survives reload')
            p.locator('#albumKind').select_option('strike')
            p.locator('#albumSearch').fill('read')
            ui.click('#albumCards [data-key=read] .ta-pair-open')
            ui.snap('partners')
            ok('books' in p.locator('.ta-dialog').inner_text(), 'album shows read + books pairing')
            ui.click('.ta-close')
            ui.click('#albumReset')
    ok(session(p)['remaining'] == 49 and state(p)['stats']['wrong'] == 1,
       "navigation preserves the active battle and free stock")
    ui.click('#marketNav')
    ok(p.locator('#tmShiny').is_disabled(), 'insufficient gold blocks purchase')


def buy(ui, selector, condition):
    ui.click(selector)
    ui.pg.wait_for_function(condition)


def shop(ui):
    p = ui.pg
    # 23:59 → 00:01 in the browser's local UTC+8 timezone, with no device clock changes.
    p.clock.set_fixed_time(datetime(2026, 12, 13, 15, 59, tzinfo=timezone.utc))
    seed_legacy(p, 2000)
    ui.click('#marketNav')
    ui.snap('shop')
    p.locator('#tmQuantity').select_option('10')
    for n in range(10, 51, 10):
        buy(ui, '#tmShiny', f'paidToday()==={n}')
    ok(p.evaluate("shinyStock()===50 && balance()===765 && remaining()===47"), '50 paid packs, correct balance')
    p.reload()
    ui.click('#marketNav')
    ok(p.locator('#tmShiny').is_disabled() and p.locator('#buyExtra').is_disabled(),
       'both purchase buttons block pack 51 after reload')
    # Exercise actual guarded transactions too, not just button state, against an old UI.
    for selector in ['#tmShiny', '#buyExtra']:
        p.locator(selector).evaluate("b=>{b.disabled=false;b.click()}")
        p.evaluate("() => navigator.locks?.request(clubKey,()=>true)")
    ok(p.evaluate("shinyStock()===50 && !extras() && balance()===765 && paidToday()===50"),
       'stale controls cannot overspend or exceed cap')
    p.clock.set_fixed_time(datetime(2026, 12, 13, 16, 1, tzinfo=timezone.utc))
    p.evaluate("window.dispatchEvent(new Event('focus'))")
    p.wait_for_function("!$('tmShiny').disabled && !$('buyExtra').disabled && paidToday()===0")
    buy(ui, '#buyExtra', 'paidToday()===1 && extras()===1')
    buy(ui, '#tmShiny', 'paidToday()===2 && shinyStock()===51')
    ok(p.evaluate("balance()===725 && remaining()===50 && today().shinyBought===1 && today().extraBought===1"),
       'local midnight resets shared daily cap without discarding stock')
    ui.click('#tmOpen')
    p.wait_for_function("$('pack').dataset.kind==='shiny'")
    ui.snap('shiny')
    ui.open_pack(shiny=True)
    p.reload()
    ok(p.evaluate('shinyStock()===50 && paidToday()===2 && remaining()===50 && extras()===1'),
       'new-day inventory and both quotas persist')


def cast(ui, s):
    p = ui.pg
    tokens = p.evaluate('''() => {
       const s=readProfile().towerRun;
       return ChaiciTowerSentence.bank({entries:s.entries,correctKeys:s.correctKeys}).examples[0].tokens;
    }''')
    ui.click(action('ultimate'))
    for i, token in enumerate(tokens):
        ui.click(action('token', token))
        if i == 0:
            btn = p.locator(action('cast'))
            ok(not btn.is_visible() or btn.is_disabled(), 'single token cannot cast')
    ui.snap('ultimate')
    ui.click(action('cast'))
    after = state(p)
    ok(after['stats']['ultimates'] == s['stats']['ultimates'] + 1 and after['used']
       and after['enemy']['hp'] < s['enemy']['hp'], 'once-per-encounter sentence ultimate', after['ultimate'])
    return after


def game(ui):
    p = ui.pg
    seed_legacy(p)
    check_rules(p)
    s = state(p)
    ok(set(s['keys']) == set(CARDS) and set(s['elements']) == {'boost','guard','strike'},
       'legacy collection enters tower with the three corresponding elements')
    old_damage = next(c['damage'] for c in s['hand'] if c['key'] == 'good')
    ui.click('#marketNav')
    ok(not p.locator('#tmEquip').count() and p.locator('[data-tm-element]').count()==7,
       'forge selects an element, not a word')
    ui.click('[data-tm-element="boost"]')
    buy(ui, '#tmLevel', 'balance()===5 && profile.towerElementLevels?.boost===1')
    ui.snap('forge')
    ui.click('#tmBack')
    for c in s['hand']:
        gain = 2 if c['key'] in ['good','bad','happy'] else 0
        label = p.locator(action('play',c['key'])).get_attribute('aria-label')
        assert '伤 ' + str(c['damage'] + gain) in label, label
    ok(p.evaluate("!profile.towerLevels?.good && profile.towerSpend===10"),
       'one purchase upgrades three matching cards and leaves both other classes unchanged')
    s = ui.answer('good', reload=True)
    ok(s['enemy']['maxHp'] - s['enemy']['hp'] == old_damage + 2, 'upgraded damage applied to enemy')
    s = ui.answer('bad')
    ok(s['combo']['joint'] and s['combo']['resonance'] and s['ready'], 'POS joint + semantic resonance', s['combo'])
    ui.snap('combo')
    cast(ui, s)
    routes = ['eclipse','prism'] if ui.mode == 'desktop' else ['owl','dragon']
    charged = False
    enraged = False
    used = False
    for _ in range(65):
        s = state(p)
        if s['phase'] == 'complete':
            break
        if s['phase'] == 'victory':
            ok(len(s['routes']) == 2, 'branch choices after victory')
            ui.snap('path-' + str(s['stage']))
            r = routes[s['stage']-1]
            ui.click(action('route', r))
            ui.click(action('advance', 0))
            assert state(p)['enemy']['id'] == r
            if s['stage'] == 2:
                ui.snap('boss')
            continue
        assert s['phase'] == 'turn' and s['enemy']['intent']['label'], s
        if s['enemy']['boss']:
            assert s['enemy']['intent']['label'] in p.locator('#battle .ccq-intent').inner_text()
            charged |= s['enemy']['intent']['kind'] == 'charge'
            enraged |= s['enemy']['enraged']
            # An upgraded 5-card deck can win before the first charge. Let the
            # boss take its opening action so the forecast and counter are covered.
            if s['turn'] == 1 and not charged:
                ui.click(action('endTurn'))
                continue
        if s['stage'] == 2 and not used:
            # 5 initial coins plus first victory: buy an item using actual boss-route earnings.
            sold = s['balance']
            ui.click('#marketNav')
            buy(ui, '#tmBuy-guard', 'profile.towerItems?.guard===1')
            ui.click('#tmBack')
            ui.click(action('useItem', 'guard'))
            p.reload()
            post = state(p)
            ok(post['player']['block'] == s['player']['block'] + 12 and post['balance'] == sold - 10 and
               p.evaluate('profile.towerItems.guard===0'), 'battle earnings buy a shield; effect and consumption persist')
            used = True
            continue
        plays = [c for c in s['hand'] if c['cost'] <= s['player']['energy']]
        if plays:
            key = max(plays, key=lambda c: (c['damage']/c['cost'], c['block']))['key']
            ui.answer(key)
        else:
            ui.click(action('endTurn'))
    s = state(p)
    ok(s['phase'] == 'complete' and s['route'] == ['slime', *routes] and s['stats']['kills'] == 3,
       'cleared chosen route', [s['route'], s['stats']])
    ok(enraged and charged, 'saw the boss change phase and telegraph a heavy attack')
    ui.snap('complete')
    p.reload()
    career = p.evaluate("profile.towerCareer")
    ok(all(career[k]==s['stats'][k] for k in ('coins','correct','kills','combos','ultimates'))
       and career['wins']==1 and career.get('elite',0)==int(routes[0]=='eclipse'),
       'career counters match actual run',career)
    ui.click('#awardsNav')
    ui.click('#awards [data-filter=tower]')
    ok(int(p.locator('#awards [data-award=wins]').get_attribute('data-rank'))>0, 'win medal lit after refresh')
    ui.click('#battleNav')
    ok(state(p)['phase'] == 'complete' and p.evaluate('balance()') == s['balance'] == 15 + s['stats']['coins'] - 20
       and session(p)['remaining'] == 47, 'no duplicate clear reward or lost inventory on reload')


def skills(ui):
    p = ui.pg
    roles = {'quickly':'haste', 'and':'link', 'the':'drain', 'read':'strike', 'books':'guard',
             'good':'boost', 'learn':'strike', 'walk':'strike'}
    p.evaluate('''keys=>{
      localStorage.setItem(storageKey, JSON.stringify(keys));
      localStorage.setItem(clubKey, JSON.stringify({...profile, towerGold:45}));
    }''', list(roles))
    p.reload()
    expected = p.evaluate('''() => Object.fromEntries([...collection]
                        .map(k=>[k,ChaiciBattleCore.elementOf(byKey.get(k))]))''')
    ok(expected==roles, 'existing fixture words retain their expected elements', expected)
    ok(state(p) is None and p.locator(action('toggle')).count()==len(set(roles.values()))
       and p.locator('.ccq-element').count()==7,
       'multiple loadouts: no run written before choosing elements')
    ui.click(action('clear'))
    selected = ['haste','link','strike']
    for i, kind in enumerate(selected):
        if ui.touch:
            ui.click(action('toggle', kind))
        else:
            p.locator(action('toggle',kind)).press('Space')
        assert p.locator(action('toggle',kind)).get_attribute('aria-pressed')=='true'
        assert p.locator(action('start')).is_disabled() == (i<2)
    ok(p.locator(action('toggle','boost')).is_disabled() and
       not p.locator('#battle [data-first], #battle input[type=search], #battle .ccq-deckEntry').count(),
       'maximum three classes, no exact-word or opening-hand controls')
    ui.snap('selection')
    ui.click(action('start'))
    s = state(p)
    eligible = {k for k in roles if roles[k] in selected}
    ok(set(s['elements'])==set(selected) and set(s['keys'])==eligible=={c['key'] for c in s['hand']},
       'only words in the three chosen elements are eligible')
    ui.click(action('deck'))
    ui.click(action('clear'))
    ui.click(action('toggle','boost'))
    ui.click(action('cancel'))
    ok(state(p)==s and p.locator(action('play')).count()==5, 'cancel preserves run and loadout')
    ui.click('#marketNav')
    buy(ui, '#tmBuy-potion', 'profile.towerItems?.potion===1')
    buy(ui, '#tmBuy-spark', 'profile.towerItems?.spark===1')
    ui.click('#tmBack')
    ok(p.locator(action('useItem','potion')).is_disabled(), 'potion blocked at full health')
    ui.click(action('useItem','spark'))
    assert state(p)['player']['energy'] == 4
    after = ui.answer('quickly')
    ok(after['player']['energy']==4, 'adverb refunded its energy cost')
    after = ui.answer('and')
    ok(after['player']['block']>0, 'conjunction gained protection')
    ui.click(action('endTurn'))
    if state(p)['player']['hp'] == state(p)['player']['maxHp']:
        ui.click(action('endTurn'))
    ui.click(action('useItem','potion'))
    p.reload()
    s = state(p)
    ok(s['player']['hp']==s['player']['maxHp'] and p.evaluate('!profile.towerItems.potion && !profile.towerItems.spark'),
       'spark and potion applied and consumed once')
    for _ in range(15):
        if state(p)['phase']=='defeat':
            break
        ui.click(action('endTurn'))
    ok(state(p)['phase']=='defeat', 'intentional loss')
    ui.click(action('replay'))
    s=state(p)
    ok(s['phase']=='turn' and set(s['elements'])==set(selected) and set(s['keys'])==eligible
       and session(p)['size']==len(roles), 'replay after loss keeps elements and collection')
    p.evaluate('''() => localStorage.setItem(storageKey, JSON.stringify(words.map(e=>e.key)))''')
    p.reload()
    ui.click('#albumNav')
    ui.snap('full-album')
    assert p.locator('#albumCards .word-skill').count() == 24
    ui.click('#albumNext')
    ui.click('#marketNav')
    ui.snap('full-market')
    ok(p.evaluate('collection.size===1310'), 'full album opens and paginates; shop fits screen')


def migration(ui):
    # A real snapshot from pre-element 995f8472: read +1, bad +2, one guard,
    # and a reserved question. Do not synthesize it with the new core.
    p=ui.pg
    old=json.loads((Path(__file__).parent/'fixtures/tower-legacy-pending.json').read_text(encoding='utf-8'))
    run=old['towerRun']
    p.evaluate('''old=>{
       const keys=old.towerRun.entries.map(e=>e.key);
       old.days={[dayKey()]:{fresh:keys,correct:[],freeUsed:38,shinyBought:13,extraBought:21}};
       localStorage.setItem(storageKey,JSON.stringify(keys));
       localStorage.setItem(clubKey,JSON.stringify(old));
    }''',old)
    p.reload()
    s=state(p)
    ok(not s['elements'] and s['question']==run['question'] and s['player']==run['player']
       and s['hand']==run['hand'] and p.locator(action('answer')).count()==len(run['question']['options']),
       'pre-element in-flight question, energy, ranks and answer options survive migration')
    ok(p.evaluate('''()=>{
      const p=JSON.parse(localStorage.getItem(clubKey));
      return p.towerElementsMigrated && p.towerWordUpgradeRefund===40 && p.towerSpend===10 &&
        p.towerGold===68 && balance()===68 && p.towerItems.guard===1 &&
        remaining()===12 && paidToday()===34;
    }'''), 'exact +1 and +2 refunds, no refund of guard purchase or reset of either quota')
    ui.snap('migrated')
    ui.click('#marketNav')
    ui.click('[data-tm-element="boost"]')
    buy(ui,'#tmLevel','balance()===58 && profile.towerElementLevels?.boost===1')
    ui.click('#tmBack')
    p.reload()
    ok(state(p)['hand']==s['hand'] and state(p)['question']==s['question']
       and p.evaluate("profile.towerSpend===20 && balance()===58 && profile.towerWordUpgradeRefund===40"),
       'new forge charge persists; reload neither grants a second refund nor alters a legacy hand')
    q=run['question']
    ui.click(action('answer',q['options'].index(run['_cards'][q['key']]['meaning'])))
    s=state(p)
    ok(s['last']['correct'] and run['enemy']['hp']-s['enemy']['hp']==13,
       'pending legacy answer keeps its original damage')
    ui.click(action('deck'))
    ui.click(action('start'))
    p.reload()
    s=state(p)
    ok(set(s['elements'])=={'boost','guard','strike'} and
       all(c['level']==int((c.get('element') or c['kind'])=='boost') and c.get('trait') for c in s['hand']) and
       p.evaluate("balance()===58 && profile.towerItems.guard===1 && paidToday()===34"),
       'after restart, only category upgrades apply; inventory and spend remain intact')


def rotation(ui):
    """A pack acquired mid-fight must enter the *next* floor with the existing rank."""
    p=ui.pg
    # Exactly one previously owned verb, four nouns. A five-verb pack must
    # introduce at least four new eligible cards, even if it includes read.
    previous=p.evaluate('''()=>{
      const keys=['read',...words.filter(w=>w.deck==='cet4' &&
        ChaiciBattleCore.elementOf(w)==='guard').slice(0,4).map(w=>w.key)];
      localStorage.setItem(storageKey,JSON.stringify(keys));
      return keys;
    }''')
    p.reload()
    start=state(p)
    assert set(start['keys'])==set(previous) and set(start['elements'])=={'strike','guard'}
    ui.click('#marketNav')
    ui.click('[data-tm-element="strike"]')
    buy(ui,'#tmLevel','balance()===0 && profile.towerElementLevels.strike===1')
    ui.click('#tmElementPack')
    ok(p.locator('#elementPackSelect').input_value()=='strike' and session(p)['remaining']==50,
       'forge shortcut selects a matching pack without opening it')
    ui.snap('targeted')
    if ui.touch:
        tear(p,0.82,touch=p.context.browser.browser_type.name=='chromium')
    else:
        p.locator('#pack').press('Space')
    p.wait_for_function("!opening && draw.length===5 && !$('reader').hidden")
    cards=session(p)
    gained=set(cards['draw'])-set(previous)
    ok(len(gained)>=4 and cards['balance']==2*len(gained) and cards['remaining']==49 and
       p.evaluate("draw.every(e=>e.deck==='cet4' && ChaiciBattleCore.elementOf(e)==='strike')"),
       'all five words match the selected element; only new words earn gold')
    if ui.touch:
        p.locator('#battleFromReader').scroll_into_view_if_needed()
        p.wait_for_timeout(330)
    ui.click('#battleFromReader')
    ok(p.locator(action('toggle','strike')).get_attribute('aria-pressed')=='true' and
       set(state(p)['keys'])==set(previous), 'new pack proposes categories without replacing the live floor')
    ui.click(action('cancel'))
    for _ in range(12):
        s=state(p)
        if s['phase']=='victory':
            break
        assert s['phase']=='turn' and set(s['keys'])==set(previous)
        if s['hand'] and s['player']['energy']:
            ui.answer(s['hand'][0]['key'])
        else:
            ui.click(action('endTurn'))
    assert state(p)['phase']=='victory'
    ui.click(action('route','owl'))
    ui.click(action('advance',0))
    p.reload()
    s=state(p)
    ok(s['stage']==2 and s['elements']==start['elements'] and set(s['keys'])==set(previous)|gained
       and p.evaluate('''()=>Object.values(readProfile().towerRun._cards)
           .every(({card})=>card.level===((card.element||card.kind)==='strike'?1:0))''') and
       s['balance']==cards['balance']+10 and session(p)['remaining']==49,
       'next floor admits newly collected verbs at +1, old nouns stay +0; one clear reward')


def run(browser, url, name, flow, shots):
    w,h = SIZES[name]
    ctx = browser.new_context(viewport=dict(width=w,height=h), is_mobile=name!='desktop', has_touch=name!='desktop',
        locale='zh-CN', timezone_id='Asia/Shanghai', reduced_motion='reduce' if name!='mobile' else 'no-preference')
    pg = ctx.new_page()
    pg.set_default_timeout(12000)
    ui = UI(pg, name, shots)
    errors = []
    pg.on('pageerror', lambda err: errors.append(str(err)))
    pg.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    pg.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)

    def block(route):
        if urlsplit(route.request.url).netloc != urlsplit(url).netloc:
            errors.append('External request: ' + route.request.url)
            route.abort()
        else:
            route.continue_()
    pg.route('**/*', block)
    try:
        print('Testing', name, flow.__name__, flush=True)
        pg.goto(url)
        flow(ui)
        ok(not errors, 'no missing files, external requests, console or page errors', errors)
    except Exception:
        if shots:
            pg.screenshot(path=str(shots / f'{name}-{flow.__name__}-failure.png'), full_page=True)
        print('Errors:', errors, '\nVisible:', pg.locator('body').inner_text()[:1400], flush=True)
        raise
    finally:
        ctx.close()


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('repo', nargs='?', type=Path, default=Path(__file__).resolve().parent.parent)
    cli.add_argument('--webkit', action='store_true')
    cli.add_argument('--only', choices=list(SIZES))
    flows = (fresh, game, shop, skills, migration, rotation)
    cli.add_argument('--flow', choices=[f.__name__ for f in flows])
    cli.add_argument('--shots', type=Path)
    args = cli.parse_args()
    if args.shots:
        args.shots.mkdir(parents=True,exist_ok=True)
    root = args.repo.resolve()
    if (root/'docs/index.html').is_file():
        root = root/'docs'
    if not (root/'index.html').is_file():
        cli.error('expected docs/index.html or index.html')
    with local_page(root) as local, sync_playwright() as pw:
        b = pw.webkit.launch(headless=True, executable_path=getenv('WEBKIT_BIN')) if args.webkit else launch(pw)
        try:
            print(b.browser_type.name, b.version, flush=True)
            for mode in SIZES:
                for test in flows:
                    if (args.only is None or args.only == mode) and (not args.flow or args.flow == test.__name__):
                        run(b, local, mode, test, args.shots)
        finally:
            b.close()
