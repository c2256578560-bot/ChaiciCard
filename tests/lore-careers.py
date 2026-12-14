"""Verify the three first-fight active abilities via real, fresh mobile saves.
Use CHROMIUM_BIN=/path/to/chromium python tests/lore-careers.py.
No injected save, debug hook or replacement battle engine.
"""
import os
import runpy
from pathlib import Path

from smoke import launch, local_page, sync_playwright

ROOT = Path(os.getenv('LORE_ROOT', Path(__file__).resolve().parents[1])).resolve()
spire = runpy.run_path(str(Path(__file__).with_name('spire-mobile.py')))
button, answer, state = (spire[k] for k in ('button','answer','state'))


def check(browser, url, hero, title):
    p, errors = spire['fresh'](browser, url, 320 if hero != 1 else 390)
    p.set_default_timeout(12000)
    p.tap('#newGame')
    p.tap(f'[data-job="{hero}"]')
    p.tap('#deploy')
    assert not p.locator('#lorePrologue').count()
    p.locator('#pack').press('Enter')
    p.wait_for_function("!opening && draw.length===5 && !$('reader').hidden")
    p.tap('#battleFromReader')
    p.locator('.ccq-lesson[data-step="1"]').wait_for()
    active = p.locator(button('signature'))
    assert active.is_disabled() and title in active.inner_text()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    p.tap(button('play', 'read'))
    assert not active.is_visible() or active.is_disabled()
    answer(p)
    before = state(p)
    first = before['run']
    assert first['heroId'] == hero and first['floorCorrect'] == 1
    assert first['turn'] == 1 and not first['signatureUsed']
    assert active.is_enabled(), (title, active.inner_text(), first['player'])
    active.tap()
    after = state(p)
    used = after['run']
    assert used['signatureUsed'] and active.is_disabled()
    assert after == {**before, 'run': used}, 'Skill changed persistent assets'
    assert used['enemy'] == first['enemy'] and used['hand'] == first['hand']
    assert used['stats'] == first['stats'] and used['turn'] == 1
    assert used['signatureBoost'] == (4 if hero == 0 else 0)
    player = first['player'].copy()
    player['energy'] += int(hero == 1)
    player['block'] += 6 * int(hero == 2)
    assert player == used['player'], (title, player, used['player'])
    spire['equal_on_reload'](p, title)
    assert active.is_disabled() and state(p) == after
    assert not p.locator('#lorePrologue').is_visible()
    p.tap(button('play', 'books'))
    answer(p)
    combo = state(p)['run']
    assert combo['signatureUsed'] and combo['signatureBoost'] == 0
    assert combo['stats']['correct'] == 2 and combo['stats']['combos'] == 1
    assert combo['lastReaction']['id'] == 'forge'
    if hero == 0:
        # The ordinary read -> books Lv.1 scholar baseline is checked by
        # spire-mobile.py. A real hit must land, not just a tooltip update.
        assert combo['enemy']['hp'] == 20 - 4 and '群星标记 +4' in combo['feedback'], combo['feedback']
    assert active.is_disabled()
    p.tap(button('endTurn'))
    new_turn = state(p)['run']
    assert new_turn['turn'] == 2 and new_turn['signatureUsed'] and active.is_disabled()
    assert new_turn['player']['block'] == 0
    assert new_turn['player']['energy'] == new_turn['player']['maxEnergy']
    assert not errors, errors
    print('PASS', title, 'first correct → use once → reload → combo → turn 2, inventory/coins unchanged', flush=True)
    p.close()


if __name__ == '__main__':
    with local_page(ROOT / 'docs') as url, sync_playwright() as pw:
        browser = launch(pw)
        for hero, title in enumerate(('群星标记','流时回拨','曙光壁垒')):
            check(browser, url, hero, title)
        browser.close()
