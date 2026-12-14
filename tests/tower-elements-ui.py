#!/usr/bin/env python3
"""Element loadout browser regression. Run locally; only temporary profiles.
CHROMIUM_BIN=/path/to/chromium python tests/tower-elements-ui.py
WEBKIT_BIN=/path/to/pw_run.sh python tests/tower-elements-ui.py --webkit
"""
import argparse
from os import getenv
from pathlib import Path
from urllib.parse import urlsplit

from smoke import launch, local_page, ok, sync_playwright, width


def action(pg, verb, value=None):
    suffix = '' if value is None else f'[data-value="{value}"]'
    return pg.locator(f'#battle [data-battle-action="{verb}"]{suffix}')


def snapshot(pg):
    return pg.evaluate('''() => {
      const p=readProfile();
      return [p.towerRun, p.towerRevision, p.towerItems, balance(), remaining()];
    }''')


def run(browser, url):
    errors = []
    pg = browser.new_page(viewport={'width': 320, 'height': 640}, has_touch=True,
                          is_mobile=True, reduced_motion='reduce')
    pg.set_default_timeout(6000)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.route('**/*', lambda r: r.continue_() if urlsplit(r.request.url).netloc
             == urlsplit(url).netloc else r.abort())
    pg.goto(url)
    # Real words across five elements. One missing school and a few small
    # categories exercise both the unlock path and the combined five-word gate.
    pg.evaluate('''() => {
      const core=ChaiciBattleCore;
      const keys=core.elements.flatMap(({id},i)=>words.filter(w=>core.elementOf(w)===id)
        .slice(0,[22,21,3,2,1,0][i]).map(w=>w.key));
      localStorage.setItem(storageKey,JSON.stringify(keys));
      localStorage.setItem(clubKey,JSON.stringify({...profile,towerItems:{guard:2},towerElementLevels:{guard:1}}));
    }''')
    pg.reload()
    before = snapshot(pg)
    ok(not before[0] and not action(pg, 'play').count(), 'opening an editor writes no run')
    width(pg, '320px loadout')
    pg.locator('.ccq-element[data-element=link]').tap()
    ok(pg.input_value('#elementPackSelect') == 'link' and snapshot(pg) == before,
       'missing school goes to its pack without spending a pack or gold')
    pg.locator('#battleNav').tap()
    action(pg, 'clear').tap()
    action(pg, 'toggle', 'boost').tap()
    ok(action(pg, 'start').is_disabled(), 'three words cannot start a battle')
    haste = action(pg, 'toggle', 'haste')
    haste.focus()
    pg.keyboard.press('Space')
    ok(haste.get_attribute('aria-pressed') == 'true' and not action(pg, 'start').is_disabled()
       and haste.evaluate('b=>document.activeElement===b'), 'keyboard selects the fifth word’s school, preserves focus')
    action(pg, 'toggle', 'guard').tap()
    ok(action(pg, 'toggle', 'strike').is_disabled() and snapshot(pg) == before,
       'a fourth school is blocked and unsaved changes do not mutate progress')
    action(pg, 'toggle', 'haste').tap()
    action(pg, 'toggle', 'boost').tap()
    action(pg, 'start').tap()
    current = snapshot(pg)
    run = current[0]
    ok(run['elements'] == ['guard'] and len(run['entries']) == 15 and
       all(i['card']['kind'] == 'guard' and i['card']['level'] == 1 for i in run['_cards'].values()),
       'guard-only floor samples 15 eligible words and inherits element upgrades')
    ok(pg.locator('.ccq-word[data-element=guard] .ccq-trait').count() == 5,
       'all five school badges include individual spelling traits')
    width(pg, '320px hand')
    for w in (390, 1280, 320):
        pg.set_viewport_size({'width': w, 'height': 844 if w > 320 else 640})
        width(pg, f'{w}px live resize')
    key = run['hand'][0]['key']
    action(pg, 'play', key).tap()
    pending = snapshot(pg)
    pg.reload()
    trait = run['_cards'][key]['card']['trait']
    detail = pg.locator('.ccq-prompt .ccq-trait').inner_text()
    ok(snapshot(pg) == pending and trait['name'] in detail and trait['effect'] in detail,
       'pending question, reserved energy and exact trait survive reload')
    choice = pending[0]['question']['options'].index(run['_cards'][key]['meaning'])
    action(pg, 'answer', choice).tap()
    ok(pg.locator('.ccq-intel').get_attribute('data-loss') == '0'
       and action(pg, 'useItem', 'guard').is_disabled(), 'guard forecasts zero loss and protects stock')
    before = snapshot(pg)
    action(pg, 'deck').tap()
    action(pg, 'clear').tap()
    action(pg, 'toggle', 'strike').tap()
    ok('重开' in action(pg, 'start').inner_text() and snapshot(pg) == before, 'restart is explicitly labelled')
    action(pg, 'cancel').tap()
    ok(snapshot(pg) == before, 'cancelling restores the active turn without spending or rerolling')
    action(pg, 'deck').tap()
    pg.locator('.ccq-packList summary').tap()
    pg.locator('.ccq-packLink[data-value="strike"]').tap()
    ok(pg.input_value('#elementPackSelect') == 'strike' and snapshot(pg) == before,
       'targeted pack link preserves current run')
    # Simulate a pre-element tower with a reserved question, not just an old collection.
    pg.evaluate('''() => {
      const core=ChaiciBattleCore, keys=[...collection].slice(0,5);
      const old=core.start(keys.map(k=>byKey.get(k)),{tower:true,firstKeys:keys,seed:72});
      for(const c of [...old.hand,...Object.values(old._cards).map(i=>i.card)]) {
        delete c.element;delete c.trait;
      }
      const p=readProfile();
      p.towerRun=core.play(old,keys[0]);
      localStorage.setItem(clubKey,JSON.stringify(p));
    }''')
    pg.reload()
    legacy = snapshot(pg)
    pg.evaluate("show('battle',{suggestedElements:['guard']})")
    ok(action(pg, 'toggle', 'guard').get_attribute('aria-pressed') == 'true'
       and not pg.locator('.ccq-word').count() and '可以返回继续本局' in pg.inner_text('#battle') and not pg.locator('.ccq-top [data-battle-action=deck]').count(),
       'album suggestions select a school, not a promised opening hand')
    action(pg, 'cancel').tap()
    ok(snapshot(pg) == legacy and action(pg, 'answer').count() >= 3, 'legacy mid-question save is resumable')
    action(pg, 'answer').first.tap()
    action(pg, 'deck').tap()
    action(pg, 'clear').tap()
    action(pg, 'toggle', 'strike').tap()
    action(pg, 'start').tap()
    final = snapshot(pg)
    ok(final[0]['elements'] == ['strike'] and final[2:] == legacy[2:],
       'only explicit restart replaces legacy progress, keeping wallet, inventory and quota')
    ok(not errors, 'no uncaught page errors', errors)
    pg.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--webkit', action='store_true')
    args = parser.parse_args()
    with local_page(Path(__file__).resolve().parents[1] / 'docs') as address, sync_playwright() as p:
        webkit = {'executable_path': getenv('WEBKIT_BIN')} if getenv('WEBKIT_BIN') else {}
        browser = p.webkit.launch(**webkit) if args.webkit else launch(p)
        try:
            run(browser, address)
        finally:
            browser.close()
