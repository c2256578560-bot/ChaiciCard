"""Check the 引锋 path with actual quiz taps and reload at narrow mobile widths."""
from pathlib import Path
from entry import enter_game
from smoke import local_page, launch, sync_playwright, ok, width

root = Path(__file__).resolve().parents[1]
with local_page(root / 'docs') as url, sync_playwright() as p:
    browser = launch(p)
    for viewport in (320, 390):
        pg = browser.new_page(viewport={'width': viewport, 'height': 740}, is_mobile=True, has_touch=True, reduced_motion='reduce')
        errors = []
        pg.on('pageerror', lambda err: errors.append(str(err)))
        pg.goto(url)
        enter_game(pg)
        pg.evaluate("""() => localStorage.setItem(storageKey,JSON.stringify(['be','good','read','books','learn']))""")
        pg.reload()
        enter_game(pg)
        def state():
            return pg.evaluate("readProfile().towerRun")
        def play(key):
            pg.locator('[data-battle-action=play][data-value="' + key + '"]').tap()
        def answer(correct):
            index = pg.evaluate("""correct => {
              const s = readProfile().towerRun, q = s.question;
              return q.options.findIndex(v => (v === s._cards[q.key].meaning) === correct);
            }""", correct)
            ok(index >= 0, 'quiz has a matching or distractor answer')
            pg.locator(f'[data-battle-action=answer][data-value="{index}"]').tap()
        be = pg.locator('[data-battle-action=play][data-value="be"]')
        ok(be.get_attribute('data-path') == 'vanguard' and '引锋' in be.inner_text(), 'fire word be explicitly advertises 引锋')
        play('be')
        ok('引锋' in pg.locator('.ccq-questionPath').inner_text(), 'quiz advertises the same path')
        answer(True)
        ok(state()['boost'] == 2, 'correct answer primes +2')
        ok('下次命中 +2' in pg.locator('.ccq-play').inner_text(), 'feedback exposes +2 before next action')
        play('read')
        pg.reload()
        enter_game(pg)
        ok(state()['question']['key'] == 'read' and state()['boost'] == 2, 'pending card and primed bonus survive reload')
        answer(False)
        missed = state()
        ok(missed['boost'] == 2 and missed['previous'] is None, 'miss breaks the chain but leaves the next-correct bonus')
        books = next(c for c in missed['hand'] if c['key'] == 'books')
        play('books')
        answer(True)
        done = state()
        ok(missed['enemy']['hp'] - done['enemy']['hp'] == books['damage'] and done['boost'] == 0,
           'next correctly answered word deals exact boosted damage and spends the bonus')
        width(pg,'vanguard at mobile width')
        ok(not errors, 'no mobile runtime errors', errors)
        pg.close()
    browser.close()
