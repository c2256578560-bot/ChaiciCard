"""Touch/save integration for the prologue and journal, on loopback only.

CHROMIUM_BIN=/path/to/chromium python tests/lore-save.py
LORE_ROOT=/another/checkout and LORE_SHOTS=/tmp/preview are optional.
The journey is played through controls, not injected saves. Two separate
pre-upgrade tests drop only the new keys from copies of those real saves.
"""
import json
import os
import runpy
from pathlib import Path
from urllib.parse import urlsplit

from entry import skip_prologue
from smoke import launch, local_page, sync_playwright, tear

ROOT = Path(os.getenv('LORE_ROOT', Path(__file__).resolve().parents[1])).resolve()
# Reuse the same deterministic answer/route strategy and both legacy fixtures.
spire = runpy.run_path(str(Path(__file__).with_name('spire-mobile.py')))
state, answer, button = (spire[k] for k in ('state', 'answer', 'button'))
PRO = '#lorePrologue'
JOURNAL = '#towerLoreJournal'
BOSSES = [8, 16, 24, 32, 40]


def page_for(browser, url, width, storage=None):
    p = browser.new_page(viewport={'width':width, 'height':568 if width == 320 else 844},
                         has_touch=True, is_mobile=True, storage_state=storage,
                         reduced_motion='reduce' if width == 320 else 'no-preference',
                         locale='zh-CN', timezone_id='Asia/Shanghai')
    errors = []
    p.set_default_timeout(9000)
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    p.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    p.route('**/*', lambda r: r.continue_() if urlsplit(r.request.url).netloc == urlsplit(url).netloc else r.abort())
    p.goto(url)
    skip_prologue(p)
    assert p.locator('#newGame').is_visible(), errors
    assert not p.locator(PRO).is_visible()
    return p, errors


def raw(p):
    # Compare the actual bytes of every value, not a subset or normalized profile.
    return p.evaluate('Object.entries(localStorage).sort(([a],[b])=>a.localeCompare(b))')


def scene(p, step):
    q = p.locator(f'{PRO}[data-step="{step}"]')
    q.wait_for()
    assert q.evaluate('e=>e.scrollWidth<=e.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1')
    assert q.locator('[data-lore-next]').is_visible()
    p.wait_for_function("document.querySelector('#lorePrologue img')?.naturalWidth > 0")
    if os.getenv('LORE_SHOTS'):
        p.screenshot(path=str(Path(os.environ['LORE_SHOTS']) / f"{p.viewport_size['width']}-intro-{step}.png"))


def watch(p, mode):
    scene(p, 1)
    if mode == 'skip':
        p.tap(PRO + ' [data-lore-skip]')
    elif mode == 'escape':
        p.keyboard.press('Escape')
    else:
        for action, step in [('next', 2), ('back', 1), ('next', 2), ('next', 3)]:
            p.tap(f'{PRO} [data-lore-{action}]')
            scene(p, step)
        p.tap(PRO + ' [data-lore-next]')
    p.locator(PRO).wait_for(state='hidden')


def replay(p, mode):
    # Called in Settings both before deployment and with a live pending quiz.
    before = raw(p)
    p.tap('#replayPrologue')
    watch(p, mode)
    p.wait_for_function("document.activeElement?.id==='replayPrologue'")
    assert p.locator('#restart').is_visible() and raw(p) == before, mode


def journal(p, opener, expected):
    before = raw(p)
    p.tap(opener)
    dialog = p.locator(JOURNAL)
    dialog.wait_for()
    levels = dialog.locator('button[data-lore-stage][data-locked="false"]').evaluate_all(
        'nodes=>nodes.map(n=>Number(n.dataset.loreStage))')
    assert levels == expected, (opener, levels, expected)
    assert dialog.locator('[aria-pressed=true]').get_attribute('data-lore-stage') == str(expected[-1] if expected else 8)
    dialog.locator('[data-lore-stage="40"]').tap()
    text = dialog.locator('[data-lore-page]').inner_text()
    assert ('尚未解锁' in text) == (40 not in expected)
    assert ('桌上那碗汤还冒着热气。' in text) == (40 in expected)
    dialog.locator('[data-lore-close]').tap()
    dialog.wait_for(state='hidden')
    assert raw(p) == before


def resume(p):
    p.tap('#loadGame')
    p.tap('#resume')
    assert not p.locator(PRO).is_visible()


def restart(p, cleared):
    before = state(p)
    p.tap('.brand')
    p.tap('#prefs')
    p.tap('#restart')
    p.tap('[data-job="1"]')
    p.tap('#deploy')
    p.tap('#cancelNew')
    assert state(p) == before
    p.tap('#deploy')
    p.tap('#confirmNew')
    assert not p.locator(PRO).is_visible() and p.locator('#battle').is_visible()
    after = state(p)
    assert after['hero'] == 1 and after['run']['stage'] == 1
    for key in ['cards','free','gold','gear','career','seen']:
        assert after[key] == before[key], key
    assert p.evaluate('readProfile().towerLore?.unlocked || []') == cleared


def before_update(browser, url, source, expected):
    # A returning player may have no prologue flag or journal data. Use a copy,
    # never modify the live playthrough and never synthesize a victory.
    store = source.context.storage_state()
    key = source.evaluate('clubKey')
    entry = next(k for k in store['origins'][0]['localStorage'] if k['name'] == key)
    profile = json.loads(entry['value'])
    profile.pop('towerLorePrologue', None)
    profile.pop('towerLore', None)
    entry['value'] = json.dumps(profile)
    p, errors = page_for(browser, url, 320, store)
    p.tap('#prefs')
    replay(p, 'skip')
    journal(p, '#titleLoreJournal', expected)
    p.tap('[data-back]')
    resume(p)
    assert state(p) == state(source)
    if not expected:
        assert p.locator('.ccq-prompt').is_visible()
    restart(p, expected)
    assert not errors, errors
    print('PASS pre-lore save:', profile['towerRun']['phase'], 'restored chapters', expected)
    p.close()


def career(p):
    p.tap('#newGame')
    p.tap('[data-job="0"]')
    assert not p.locator(PRO).is_visible()
    assert p.evaluate('!readProfile().towerLorePrologue && !Number.isInteger(readProfile().towerHeroId)')
    p.tap('#deploy')
    assert not p.locator(PRO).count() and p.locator('#pack').is_visible()
    assert p.evaluate('!readProfile().towerLorePrologue && readProfile().towerHeroId===0')


def first_fight(p, mode):
    p.tap('#prefs')
    replay(p, 'escape')
    replay(p, mode)  # graphic story is now opt-in; no second opening at deployment
    p.tap('[data-back]')
    career(p)
    assert p.evaluate('remaining()===5 && !collection.size && !readProfile().towerRun')
    tear(p, .82)
    p.wait_for_function("!opening && draw.length===5 && !$('reader').hidden")
    p.locator('#battleFromReader').scroll_into_view_if_needed()
    p.wait_for_timeout(350)  # allow browser suppression of post-drag taps to expire
    p.tap('#battleFromReader')
    p.locator('.ccq-lesson[data-step="1"]').wait_for()
    assert state(p)['gold'] == 10
    p.tap('#personalNav')
    p.tap('#phShop')
    p.tap('#tmBuy-guard')
    p.wait_for_function('readProfile().towerItems?.guard===1')
    p.tap('#personalNav')
    p.tap('#phGear [data-ph-equip=guard]')
    p.wait_for_function("readProfile().towerRun.belt.includes('guard')")
    p.tap('#battleNav')
    p.tap(button('play', 'read'))
    pending = state(p)
    assert pending['run']['question']['key'] == 'read'
    assert pending['gear']['guard'] == 1 and pending['free'] == 4 and pending['gold'] == 0
    p.tap('.brand')
    p.tap('#prefs')
    replay(p, 'finish')
    journal(p, '#titleLoreJournal', [])
    p.reload()
    resume(p)
    assert p.locator('.ccq-prompt').is_visible() and state(p) == pending


def journey(browser, url, p):
    before_update(browser, url, p, [])
    answer(p)
    assert p.locator('.ccq-lesson[data-step="2"]').is_visible()
    p.tap(button('play', 'books'))
    answer(p)
    assert p.locator('.ccq-lesson[data-step="3"]').is_visible()
    cleared = []
    for floor in range(1, 41):
        assert p.evaluate('readProfile().towerLore?.unlocked || []') == cleared
        step = p.evaluate(spire['STEP'])
        assert step['floor'] == floor, step
        if floor in BOSSES:
            assert step['boss'] and step['phase'] in ('victory', 'complete'), step
            cleared.append(floor)
            assert p.evaluate('readProfile().towerLore.unlocked') == cleared
            spire['equal_on_reload'](p, 'after boss ' + str(floor))
            p.tap('#personalNav')
            journal(p, '#phLore', cleared)
            p.tap('#battleNav')
            print('PASS boss, resume and journal', floor)
            if floor == 8:
                before_update(browser, url, p, [8])
    assert state(p)['run']['phase'] == 'complete'
    journal(p, '[data-lore-prompt="40"]', BOSSES)
    restart(p, BOSSES)


def old_no_expedition(browser, url):
    # Both early formats can exist before a player's first tower run.
    for seed in ["localStorage.setItem('chaici-active-hero-v1','2')",
                 "localStorage.setItem(storageKey, JSON.stringify(['read']))"]:
        p, errors = page_for(browser, url, 320)
        p.evaluate(seed)
        p.reload()
        p.tap('#newGame')
        p.tap('#deploy')
        assert not p.locator(PRO).is_visible() and p.locator('#pack').is_visible()
        assert p.evaluate('!readProfile().towerLorePrologue && remaining()===5')
        assert not errors, errors
        p.close()
    print('PASS older players without a tower checkpoint: role-only, cards-only')


def interrupted(browser, url):
    p, errors = page_for(browser, url, 320)
    career(p)
    p.tap('.brand')
    p.tap('#prefs')
    p.tap('#replayPrologue')
    p.tap(PRO + ' [data-lore-next]')
    scene(p, 2)
    p.reload()
    resume(p)
    assert p.locator('#pack').is_visible()
    assert p.evaluate('!readProfile().towerLorePrologue && remaining()===5 && !collection.size')
    assert not errors, errors
    p.close()
    print('PASS reload during second scene, no interruption or pack debit')


if __name__ == '__main__':
    with local_page(ROOT / 'docs') as url, sync_playwright() as pw:
        browser = launch(pw)
        for width, mode in [(320, 'skip'), (390, 'finish')]:
            p, errors = page_for(browser, url, width)
            first_fight(p, mode)
            print('PASS', width, mode, 'tear, tutorial, purchase, equip, pending quiz, byte-identical replay')
            if width == 390:
                journey(browser, url, p)
            else:
                restart(p, [])
            assert not errors, errors
            p.close()
        interrupted(browser, url)
        old_no_expedition(browser, url)
        spire['legacy'](browser, url)
        browser.close()
