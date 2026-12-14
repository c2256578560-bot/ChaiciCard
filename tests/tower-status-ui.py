"""Test actual HUD effects and interaction. Only seed a collection, not combat flags.
CHROMIUM_BIN=/path/to/chromium python tests/tower-status-ui.py
"""
import os
from pathlib import Path
from entry import skip_prologue
from smoke import launch, local_page, sync_playwright

ROOT = Path(os.getenv('SPIRE_ROOT', Path(__file__).resolve().parents[1])).resolve()
SHOTS = os.getenv('SPIRE_SHOTS')


def verify(browser,url,w,h):
    page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<800,has_touch=True,
                          reduced_motion='reduce',locale='zh-CN')
    errors=[]
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    # Use the minimum five-card collection, assembled from the shipped vocabulary.
    keys=page.evaluate("""() => {
      const c=ChaiciBattleCore;
      const keys={};
      for(const [path,element] of [['support','strike'],['insight','guard'],
                 ['assault','guard'],['vanguard','guard'],['guard','strike']]) {
        const e=words.filter(e=>e.deck==='cet4' && c.elementOf(e)===element && c.pathOf(e)===path)
          .sort((a,b)=>c.preview(a).damage-c.preview(b).damage)[0];
        keys[path]=e.key;
      }
      localStorage.setItem(storageKey,JSON.stringify(Object.values(keys)));
      return keys;
    }""")
    page.reload()
    page.click('#newGame')
    page.click('#deploy')
    skip_prologue(page)
    if page.locator('#home').is_visible(): page.tap('#battleNav')
    get=lambda:page.evaluate('readProfile().towerRun')
    button=lambda action,value:page.locator(f'[data-battle-action="{action}"][data-value="{value}"]')
    status=lambda i:page.locator(f'.tsBadge[data-status="{i}"]')
    def answer():
        run=get()
        q=run['question']
        i=q['options'].index(run['_cards'][q['key']]['meaning'])
        button('answer',i).tap()
    def snapshot(label):
        if SHOTS:
            page.locator('.ccq-scene').screenshot(path=str(Path(SHOTS)/f'status-{w}-{label}.png'))
        assert page.evaluate("""() => document.documentElement.scrollWidth<=innerWidth+1 &&
          [...document.querySelectorAll('.tsBar:not([hidden])')].every(b=>b.scrollWidth<=b.clientWidth+1) &&
          [...document.querySelectorAll('.tsBadge')].every(b=>b.offsetHeight>=44 && b.offsetWidth>=44)""")
    assert get()['spire']
    assert page.locator('.tsBar[data-empty=true]').count()==2
    button('play',keys['support']).tap()
    answer()
    assert status('regen').is_visible()
    button('play',keys['insight']).tap()
    assert status('regen').is_visible()
    answer()
    assert status('weaken').is_visible() and status('shield').is_visible()
    assert '虚弱' in page.inner_text('.ccq-intent')
    button('play',keys['assault']).tap()
    saved=get()
    page.reload()
    page.click('#loadGame')
    page.click('#resume')
    assert get()==saved
    assert status('weaken').is_visible() and status('regen').is_visible()
    answer()
    assert status('exposed').is_visible()
    before=get()
    status('exposed').tap()
    assert status('exposed').get_attribute('aria-expanded')=='true'
    status('weaken').tap()
    assert status('exposed').get_attribute('aria-expanded')=='false'
    assert '2' in page.inner_text('.tsBar[data-side=enemy] .tsTip')
    snapshot('enemy')
    status('weaken').press('Escape')
    assert page.locator('.tsBar[data-side=enemy] .tsTip').is_hidden()
    assert get()==before
    page.tap('[data-battle-action=endTurn]')
    assert not page.locator('.tsBadge').count()
    for path in ['support','vanguard']:
        button('play',keys[path]).tap()
        answer()
    assert status('boost').is_visible() and status('regen').is_visible() and status('shield').is_visible()
    assert str(get()['boost']) in status('boost').inner_text()
    assert str(get()['player']['block']) in status('shield').inner_text()
    status('boost').press('Enter')
    snapshot('player')
    assert not errors,errors
    page.close()
    print('PASS',w,'status badges, touch/keyboard, reload during question, cleanup, size')


with local_page(ROOT/'docs') as url, sync_playwright() as pw:
    browser=launch(pw)
    for size in [(320,568),(390,844),(1280,800)]:
        verify(browser,url,*size)
    browser.close()
