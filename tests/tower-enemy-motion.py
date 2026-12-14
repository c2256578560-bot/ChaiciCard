"""Enemy attack choreography against the local game with disposable saves."""
import os
from pathlib import Path
from entry import skip_prologue
from smoke import launch, local_page, sync_playwright, width

ROOT = Path(os.environ.get('SPIRE_ROOT', Path(__file__).resolve().parents[1])).resolve()
RESULT = '.ccq-enemyResult'
ACTION = '[data-battle-action="endTurn"]'
FORECAST = 'ChaiciBattleCore.forecast(readProfile().towerRun)'

def open_first_fight(p,url):
    p.goto(url)
    skip_prologue(p)
    p.click('#newGame')
    p.click('#deploy')
    skip_prologue(p)
    p.locator('#pack').press('Enter')
    p.wait_for_function("!opening && !$('result').hidden")
    p.click('#battleFromReader')
    p.locator('.ccq-foe').wait_for()

def take_turn(p, kind, cue):
    forecast = p.evaluate(FORECAST)
    p.click(ACTION)
    assert p.locator('.ccq-arena').get_attribute('data-enemy-motion') == kind
    assert p.locator(RESULT).get_attribute('role') == 'status'
    has_recoil = p.locator('.heroRig').evaluate('el => el.getAnimations().some(a => !a.animationName)')
    if kind == 'static':
        assert not has_recoil and not p.locator('.ccq-enemyFX').count()
        assert p.locator('.ccq-foe').evaluate('el => el.getAnimations().length') == 0
    else:
        assert has_recoil == bool(forecast['loss'])
        assert p.locator('.ccq-enemyFX').count() == 1
        assert p.locator('.ccq-foe').evaluate('el => el.getAnimations().some(a => !a.animationName)')
        if forecast['absorbed']:
            assert p.locator('.ccq-wardenHero').count() == 1
    p.get_by_text(cue, exact=True).wait_for()
    status = p.locator(RESULT)
    if forecast['loss']:
        assert '生命 −'+str(forecast['loss']) in status.inner_text()
        assert status.get_attribute('data-result')=='hit'
    elif forecast['incoming']:
        assert '格挡 '+str(forecast['absorbed']) in status.inner_text()
    width(p, kind+' enemy motion')

def synthetic_intent(p, data):
    # Keep the real state machine, but use an isolated saved fixture to stage a
    # later enemy's charge in this fight. No game actions are substituted.
    p.evaluate("""v => {
      const s = readProfile();
      Object.assign(s.towerRun.enemy.intent,v);
      localStorage.setItem(clubKey,JSON.stringify(s));
    }""", data)
    p.reload()
    p.click('#loadGame')
    p.click('#resume')

def run(p,url,system_reduce=False,app_reduce=False):
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    open_first_fight(p,url)
    if app_reduce:
        p.evaluate("document.body.classList.add('quiet')")
    if system_reduce or app_reduce:
        take_turn(p,'static','怪物突袭')
    else:
        take_turn(p,'attack','怪物突袭')
        assert p.evaluate('readProfile().towerRun.turn') == 2
        p.click('[data-battle-action=play][data-value=books]')
        idx = p.evaluate("""() => {
          const s=readProfile().towerRun;
          return s.question.options.indexOf(s._cards.books.meaning);
        }""")
        p.click(f'[data-battle-action=answer][data-value="{idx}"]')
        assert p.evaluate(FORECAST)['loss'] == 0
        take_turn(p,'guard','怪物架盾')
        assert '敌盾 +4' in p.locator(RESULT).inner_text()
        synthetic_intent(p, dict(kind='charge', damage=11, counter='combo', block=0))
        take_turn(p,'charge','蓄力释放')
        synthetic_intent(p, dict(kind='stagger', damage=4, counter='', block=0))
        take_turn(p,'stagger','蓄力打断')
        # Quick interactions never keep a stale visual layer on a new turn.
        p.locator(ACTION).click()
        p.locator(ACTION).click()
        assert p.locator('.ccq-enemyFX').count() <= 1
    assert not errors, errors
    print('PASS',p.viewport_size,'OS reduced' if system_reduce else 'game reduced' if app_reduce else 'attack/guard/charge/stagger')

if __name__ == '__main__':
    with local_page(ROOT / 'docs') as url, sync_playwright() as pw:
        b = launch(pw)
        for w, h, mode in [(390,844,'animate'),(320,568,'os'),(1280,800,'game')]:
            page = b.new_page(viewport={'width':w,'height':h}, has_touch=w<800,
                              reduced_motion='reduce' if mode=='os' else 'no-preference')
            page.set_default_timeout(7000)
            run(page,url,mode=='os',mode=='game')
            page.close()
        b.close()
