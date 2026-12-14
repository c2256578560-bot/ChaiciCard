"""320×640 touch-mode browser regression for the 调律 combat path."""
from pathlib import Path
from urllib.parse import urlsplit
from entry import enter_game
from smoke import local_page, launch, sync_playwright, ok, width

ROOT = Path(__file__).resolve().parents[1]
with local_page(ROOT / 'docs') as url, sync_playwright() as pw:
    browser = launch(pw)
    page = browser.new_page(viewport={'width': 320, 'height': 640},
                            is_mobile=True, has_touch=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/*', lambda route: route.continue_() if
               urlsplit(route.request.url).netloc == urlsplit(url).netloc else route.abort())
    page.goto(url)
    enter_game(page)
    key = page.evaluate("""() => {
      const core=ChaiciBattleCore, holders=['read','learn','books','english'];
      const e=words.find(e=>e.deck==='cet4' && !holders.includes(e.key) &&
        core.elementOf(e)==='strike' && core.pathOf(e)==='support');
      localStorage.setItem(storageKey, JSON.stringify([...holders,e.key]));
      return e.key;
    }""")
    page.reload()
    enter_game(page)
    play = page.locator(f'[data-battle-action=play][data-value="{key}"]')
    play.wait_for()
    ok(play.get_attribute('data-element') == 'strike' and
       play.get_attribute('data-path') == 'support', 'fire and 调律 labels coexist')
    width(page, '调律 in 320px hand')

    def answer(correct):
        play.tap()
        label = page.locator('.ccq-questionPath').inner_text()
        ok('调律' in label and '回复 +2' in label, 'actual question displays 调律 tradeoff', label)
        pick = page.evaluate("""correct=>{
          const s=readProfile().towerRun, q=s.question, valid=s._cards[q.key].meaning;
          return q.options.findIndex(text=>(text===valid)===correct);
        }""", correct)
        assert pick >= 0
        page.locator(f'[data-battle-action=answer][data-value="{pick}"]').tap()
        return page.evaluate('readProfile().towerRun')

    card = page.evaluate('k=>readProfile().towerRun._cards[k].card', key)
    page.locator('[data-battle-action=endTurn]').tap()
    injured = page.evaluate('readProfile().towerRun')
    wrong = answer(False)
    ok(wrong['player']['hp'] == injured['player']['hp'] and
       wrong['enemy']['hp'] == injured['enemy']['hp'], 'wrong answer does not heal or damage')

    page.locator('[data-battle-action=endTurn]').tap()
    injured = page.evaluate('readProfile().towerRun')
    right = answer(True)
    healed = right['player']['hp'] - injured['player']['hp']
    ok(healed == card['heal'] and healed >= 2, 'correct answer actually restores HP', healed)
    ok('回复 ' + str(healed) in page.locator('.ccq-feedback').inner_text(), 'healing shown in battle feedback')
    ok(not errors, 'no page errors', errors)
    browser.close()
