"""星路图 component checks on the actual app entry, CSS and seeded engine.
CHROMIUM_BIN=/path/to/chromium python tests/tower-spire-ui.py
Optional SPIRE_ROOT=/path/to/checkout and SPIRE_SHOTS=/path/to/screens.
The full saved battle/journey is exercised separately in spire-mobile.py.
"""
import os
from pathlib import Path
from entry import skip_prologue
from smoke import launch, local_page, sync_playwright

ROOT = Path(os.getenv('SPIRE_ROOT', Path(__file__).resolve().parents[1])).resolve()
SHOTS = os.getenv('SPIRE_SHOTS')


def atlas(browser, url, w, h):
    page = browser.new_page(viewport={'width':w,'height':h}, has_touch=True, is_mobile=w < 800,
                            reduced_motion='reduce', locale='zh-CN')
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.goto(url)
    # Use a disposable page, mounting inside the actual battle section.
    page.click('#newGame')
    page.click('#deploy')
    skip_prologue(page)
    page.click('#battleNav')
    page.wait_for_selector('#battle:visible')
    page.evaluate("""() => {
      const screen = document.querySelector('#battle');
      const body = document.createElement('div'); body.className = 'ccq-body';
      screen.replaceChildren(body);
      window.auditAtlas = (position, readonly=false, reject=false) => {
        let s = TowerSpire.create(23456);
        for (let id=1;id<position;id++) {
          let options=TowerSpire.choices(s);
          s=TowerSpire.advance(s,(options.find(n=>n.lane===1)||options[0]).id);
        }
        const view={...TowerSpire.view(s, m=>m.hp+10),readonly};
        const host = document.createElement('div');
        host.className='ccq-spireMap';
        window.commits=[];
        const heading=TowerSpireUI.mount(host,view,n=>{
          if (!view.choices.some(c=>c.id===n.id)) throw Error('unreachable');
          commits.push(n.id);
          return !reject;
        });
        body.replaceChildren(host);
        heading.focus({preventScroll:true});
        if (document.activeElement!==heading) throw Error('missing keyboard focus');
        return view;
      }
    }""")
    for level in range(1,41):
        view = page.evaluate("n=>auditAtlas(n)",level)
        assert len(view['rows'])==8
        assert page.locator('.saFloors span').count()==8
        assert page.locator('.saCard').count()==len(view['choices'])
        assert page.locator('.saStation[data-status=locked]:is(button,a,[tabindex])').count()==0
        assert page.evaluate("""() => {
          const a=document.querySelector('.spireAtlas');
          return document.documentElement.scrollWidth<=innerWidth+1
            && a.scrollWidth<=a.clientWidth+1
            && [...a.querySelectorAll('button')].every(b=>b.offsetHeight>=44 && b.offsetWidth>=44);
        }"""), (w,level)
        if level in (1,3,7,8,17,26,38) and SHOTS:
            page.locator('.spireAtlas').screenshot(path=str(Path(SHOTS)/f'map-{w}-{level}.png'))
        if not view['choices']:
            assert level==40 and not page.locator('[data-sa-go]').count()
            continue
        if level not in (1,3,7,8,14,17,26,38):
            continue
        next_node = view['choices'][-1]
        button = page.locator('.saCard').last
        station = page.locator('.saStation[data-sa-choice]').last
        station.tap()
        assert button.get_attribute('aria-pressed')=='true'
        assert next_node['name'] in page.inner_text('.saDetail')
        if next_node['monsterId']:
            assert f"{next_node['hp']} 生命" in page.inner_text('.saDetail')
        page.locator('.saCard').first.press('Enter')
        assert page.locator('.saStation[data-sa-choice]').first.get_attribute('aria-pressed')=='true'
        button.press('Space')
        assert station.get_attribute('aria-pressed')=='true'
        assert page.evaluate('commits')==[]
        page.locator('[data-sa-go]').press('Enter')
        assert page.evaluate("() => {document.querySelector('[data-sa-go]').click();return commits}") == [next_node['id']]
    page.evaluate('auditAtlas(1,true)')
    assert not page.locator('.spireAtlas button').count()
    page.evaluate('auditAtlas(2,false,true)')
    page.locator('[data-sa-go]').tap()
    assert page.locator('[data-sa-go]').is_enabled()
    assert not errors,errors
    page.close()
    print(f'PASS {w}x{h}: 40 maps, reachable only, touch/keyboard, single commit, rejection, readonly')


with local_page(ROOT/'docs') as url, sync_playwright() as pw:
    browser=launch(pw)
    for size in [(320,568),(390,844),(1280,800)]:
        atlas(browser, url, *size)
    browser.close()
