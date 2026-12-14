#!/usr/bin/env python3
"""Independent QA of 词界回响 through the UI, using only a loopback server and disposable saves."""
import json
from pathlib import Path
from urllib.parse import urlsplit

from entry import enter_game
from smoke import launch, local_page, ok, sync_playwright, width

ROOT = Path(__file__).resolve().parents[1]
STARTER = ['read', 'learn', 'books', 'english', 'weather']


def action(page, verb, value=None):
    attr = '' if value is None else f'[data-value="{value}"]'
    return page.locator(f'#battle [data-battle-action="{verb}"]{attr}')


def save(page):
    return page.evaluate('''() => {
      const p=readProfile(); return {
        run:p.towerRun, revision:p.towerRevision, items:p.towerItems,
        levels:p.towerElementLevels, gold:balance(), free:remaining(),
        history:p.history, collection:[...collection]
      };
    }''')


def page_for(browser, url, w):
    page = browser.new_page(viewport={'width': w, 'height': 640 if w == 320 else 844},
                            has_touch=True, is_mobile=True, reduced_motion='reduce')
    errors = []
    page.set_default_timeout(8000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', lambda r: r.continue_() if urlsplit(r.request.url).netloc
               == urlsplit(url).netloc else r.abort())
    page.goto(url)
    enter_game(page)
    return page, errors


def seed(page, keys=STARTER, legacy=None):
    page.evaluate('''({keys, legacy}) => {
      const p = legacy || {towerGold:80,towerItems:{guard:2},towerElementLevels:{},towerElementsMigrated:true};
      localStorage.setItem(storageKey, JSON.stringify(keys));
      localStorage.setItem(clubKey, JSON.stringify(p));
    }''', {'keys': keys, 'legacy': legacy})
    page.reload()
    enter_game(page)
    if not legacy and not action(page, 'play').count():
        action(page, 'start').tap()


def play(page, key, correct=True):
    action(page, 'play', key).tap()
    st = save(page)['run']
    q = st['question']
    right = q['options'].index(st['_cards'][key]['meaning'])
    chosen = right if correct else (right + 1) % len(q['options'])
    action(page, 'answer', chosen).tap()
    return st, save(page)['run']


def reactions(browser, url, w):
    page, errors = page_for(browser, url, w)
    ok('词界回响' in page.title(), 'new title')
    seen = page.evaluate('''() => {
      const c=ChaiciBattleCore, byElement={};
      for (const e of words.filter(e=>e.deck==='cet4')) {
        const x=c.preview(e);
        (byElement[x.element] ||= new Set()).add(x.path);
      }
      return {elements:c.elements.map(e=>e.id),paths:c.paths.map(x=>x.id),
              counts:Object.fromEntries(Object.entries(byElement).map(([id,s])=>[id,s.size]))};
    }''')
    ok(len(seen['elements']) == 7 and 'frost' in seen['elements'] and len(set(seen['paths'])) == 6
        and seen['counts']['strike'] == 6 and seen['counts']['frost'] == 6, 'seven elements, six independent paths', seen)
    seed(page)
    before = save(page)
    ok(before['run']['reactionRules'] and {'strike', 'guard', 'frost'} == set(before['run']['elements']),
       'new elemental rule starts; only owned cards enter the pool')
    hand = action(page, 'play', 'weather')
    ok(hand.get_attribute('data-element') == 'frost' and hand.get_attribute('data-path'),
       'hand displays independent ice/path labels')
    width(page, 'hand before reactions')
    play(page, 'read')
    ok(hand.get_attribute('data-reaction') is not None, 'valid next card previews elemental reaction')
    action(page, 'play', 'weather').tap()
    saved_question = save(page)
    ok(page.locator('.ccq-questionPath').count() > 0 and page.locator('.ccq-reactionNote').count() > 0,
       'question shows both path and currently possible reaction')
    page.reload()
    enter_game(page)
    ok(save(page) == saved_question, 'pending new reaction question restores exactly')
    st = saved_question['run']
    q = st['question']
    right = q['options'].index(st['_cards']['weather']['meaning'])
    action(page, 'answer', right).tap()
    after = save(page)
    r = after['run']['lastReaction']
    card = next(x for x in st['hand'] if x['key'] == 'weather')
    combo = after['run'].get('lastCombo') or {}
    expected = min(st['enemy']['hp'], max(0, card['damage'] + r['damage'] + combo.get('damage', 0) - st['enemy']['block']))
    ok(r['label'] and r['damage'] > 0 and after['run']['stats']['reactions'] == 1
       and st['enemy']['hp'] - after['run']['enemy']['hp'] == expected,
       'fire + ice reaction adds measured real damage', r)
    ok(page.get_by_text(r['label'], exact=False).count() > 0,
       'reaction appears in actual resolution feedback')
    ok(after['free'] == before['free'] and after['items'] == before['items'], 'reaction spends no pack or inventory')
    width(page, 'first reaction feedback')
    credit = after['gold']
    page.locator('#homeNav').tap()
    page.locator('#marketNav').tap()
    ok(page.locator('#tmElements [data-tm-element]').count() == 7, 'shop includes all seven elements')
    page.locator('[data-tm-element=frost]').tap()
    page.locator('#tmLevel').tap()
    page.wait_for_function("readProfile().towerElementLevels.frost===1")
    page.locator('#battleNav').tap()
    # Reopening syncs the displayed hand; the next committed action persists
    # the new battle preview while the category ledger was already persisted.
    option = action(page, 'play').first
    if not option.count():
        raise AssertionError('expected active hand after first reaction')
    option.tap()
    purchased = save(page)
    ok(purchased['gold'] == credit - 10 and purchased['levels']['frost'] == 1
       and purchased['run']['_cards']['weather']['card']['level'] == 1
       and purchased['run']['_cards']['books']['card']['level'] == 0,
       'category upgrade applies to ice only and spends once')
    ok(not errors, 'no page errors', errors)
    page.close()


def wrong_answers(browser, url, w):
    page, errors = page_for(browser, url, w)
    seed(page)
    play(page, 'read')
    st, miss = play(page, 'weather', False)
    ok(miss.get('previous') is None and not miss.get('lastReaction')
       and miss['enemy']['hp'] == st['enemy']['hp'] and miss['stats'].get('reactions', 0) == 0,
       'wrong answer breaks elemental chain without applying any attack')
    h = save(page)['history']['weather']
    ok(h['wrong'] is True and h['battleMisses'] == 1 and h['recall']['due'] > h['recall']['reviewed'],
       'miss still recorded for weighted review')
    _, follow = play(page, 'books')
    ok(not follow.get('lastReaction') and follow['stats'].get('reactions', 0) == 0,
       'correct next answer cannot bridge the broken chain')
    ok(not errors, 'no page errors', errors)
    page.close()


def insight_finisher(browser, url, w):
    for reverse in (False, True):
        page, errors = page_for(browser, url, w)
        pair = page.evaluate("""() => {
          const c=ChaiciBattleCore;
          const vocab=words.filter(x=>x.deck==='cet4').map(w=>c.preview(w));
          const a=vocab.find(c=>c.element==='strike' && c.path==='assault');
          const b=vocab.find(c=>c.element==='frost' && c.path==='insight');
          return [a?.key,b?.key];
        }""")
        ok(all(pair), 'real fire assault and ice insight entries available', pair)
        seed(page, list(dict.fromkeys(pair + STARTER))[:5])
        first, second = pair[::-1] if reverse else pair
        play(page, first)
        action(page,'play',second).tap()
        question = save(page)['run']
        q = question['question']
        card = next(x for x in question['hand'] if x['key'] == second)
        promised = page.locator('.ccq-reactionNote').first.inner_text()
        expected_bonus = 0 if reverse else 2
        ok(str(5+expected_bonus) in promised
           and ('博识' in page.locator('.ccq-questionPath').inner_text()) == (not reverse),
           'quiz preview matches finisher-only insight effect', promised)
        right = q['options'].index(question['_cards'][second]['meaning'])
        action(page,'answer',right).tap()
        resolved = save(page)['run']
        r = resolved['lastReaction']
        bonus = (resolved.get('lastCombo') or {}).get('damage',0)
        expected_hp_drop = min(question['enemy']['hp'], max(0,card['damage'] + bonus + 5 + expected_bonus - question['enemy']['block']))
        ok(r['pathBonus'] == expected_bonus and r['damage'] == 5+expected_bonus
           and question['enemy']['hp']-resolved['enemy']['hp'] == expected_hp_drop,
           'insight adds two actual damage only as reaction finisher', [first,second,r])
        ok(not errors, 'no page errors', errors)
        page.close()


def legacy_runs(browser, url):
    directory = ROOT/'tests'/'fixtures'
    for filename in ['tower-legacy-pending.json', 'tower-elemental-before-reactions.json']:
        page, errors = page_for(browser, url, 320)
        old = json.loads((directory/filename).read_text())
        run = old['towerRun']
        keys = [x['key'] for x in run['entries']]
        question = run['question']
        seed(page, keys, old)
        observed = save(page)
        r = observed['run']
        ok(r['phase'] == 'question' and r['question'] == question
           and r['player']['energy'] == run['player']['energy']
           and r['_cards'][question['key']]['card'] == run['_cards'][question['key']]['card']
           and r.get('elements') == run.get('elements') and not r.get('reactionRules'),
           'genuine pending legacy snapshot retains classification and question: '+filename)
        option = question['options'].index(run['_cards'][question['key']]['meaning'])
        action(page, 'answer', option).tap()
        advanced = save(page)
        ok(advanced['run']['stats']['correct'] == run['stats']['correct'] + 1
           and advanced['items'] == observed['items'] and advanced['gold'] == observed['gold'],
           'saved question can be answered without lost money or inventory')
        ok(not errors, 'no page errors', errors)
        page.close()


if __name__ == '__main__':
    with local_page(ROOT/'docs') as url, sync_playwright() as p:
        b = launch(p)
        try:
            for w in (320, 390):
                reactions(b, url, w)
                wrong_answers(b, url, w)
                insight_finisher(b, url, w)
            legacy_runs(b, url)
        finally:
            b.close()
