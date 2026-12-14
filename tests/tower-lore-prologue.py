"""Isolate the optional prologue from title's first-run eligibility and persistence."""
import os
from pathlib import Path
from entry import skip_prologue
from smoke import launch, local_page, sync_playwright

def exercise(browser, url, w, h, reduce):
    pg = browser.new_page(viewport={'width':w,'height':h}, has_touch=w<820,
                          reduced_motion='reduce' if reduce else 'no-preference', locale='zh-CN')
    pg.set_default_timeout(4500)
    errors = []
    pg.on('pageerror',lambda e: errors.append(str(e)))
    pg.goto(url)
    skip_prologue(pg)
    if not pg.evaluate("!!window.TowerLorePrologue"):
        pg.add_style_tag(url=url+'tower-lore-prologue.css')
        pg.add_script_tag(url=url+'tower-lore-prologue.js')
    before = pg.evaluate("JSON.stringify(localStorage)")
    pg.locator('#newGame').focus()
    assert pg.evaluate("""() => {
        window.results = [];
        window.openStory = replay => TowerLorePrologue.open({
            replay, onDone:()=>results.push('done'), onSkip:()=>results.push('skip')
        });
        return openStory(false);
    }""")
    pg.evaluate('openStory(false)')
    box = pg.locator('#lorePrologue')
    assert box.count() == 1
    assert pg.evaluate('document.activeElement.hasAttribute("data-lore-next")')
    for i, name in enumerate(['废墟','空白词典','无尽之塔'], 1):
        assert box.get_attribute('data-step') == str(i)
        assert box.locator('h2').inner_text() == name
        pg.wait_for_function('document.querySelector("#lorePrologue img").naturalWidth > 0')
        assert box.evaluate("""el => el.scrollWidth <= el.clientWidth+1
          && el.scrollHeight <= el.clientHeight+1 && [...el.querySelectorAll('button:not([hidden])')].every(b=>{
            const r=b.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight && r.height>=44;
          })"""), (w,i,box.evaluate('e=>[e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight]'))
        if reduce:
            assert not box.evaluate('el => el.getAnimations({subtree:true}).length')
        if i == 3:
            assert '「如果世界终将遗忘一切，你还愿意记住什么？」' in box.inner_text()
        if os.getenv('LORE_SHOTS'):
            pg.screenshot(path=f'{os.environ["LORE_SHOTS"]}/lp-{w}-{i}.png', animations='disabled')
        if i==2:
            box.locator('[data-lore-back]').click()
            assert box.get_attribute('data-step') == '1'
            pg.keyboard.press('ArrowRight')
        if w<820: box.locator('[data-lore-next]').tap()
        else: pg.keyboard.press('Enter')
    assert not box.count()
    assert pg.evaluate('document.activeElement.id') == 'newGame'
    assert pg.evaluate('openStory(true)')
    pg.keyboard.press('ArrowRight')
    pg.keyboard.press('ArrowLeft')
    assert box.get_attribute('data-step') == '1'
    pg.keyboard.press('Escape')
    assert pg.evaluate('openStory(true)')
    box.locator('[data-lore-skip]').click()
    assert pg.evaluate('openStory(true)')
    box.locator('[data-lore-next]').click()
    box.locator('[data-lore-next]').click()
    assert box.locator('[data-lore-next]').inner_text() == '返回设置'
    box.locator('[data-lore-next]').click()
    assert pg.evaluate("""() => {
        document.body.classList.add('quiet');
        return TowerLorePrologue.open({onDone:()=>results.push('fallback')});
    }""")
    assert not box.evaluate('el => el.getAnimations({subtree:true}).length')
    box.locator('[data-lore-skip]').click()
    assert pg.evaluate('results') == ['done','skip','skip','done','fallback']
    assert pg.evaluate('JSON.stringify(localStorage)') == before
    assert not errors,errors
    print('PASS prologue', w,h,flush=True)
    pg.close()

if __name__=='__main__':
    with local_page(Path(__file__).resolve().parents[1]/'docs') as url, sync_playwright() as pw:
        browser = launch(pw)
        for w,h in [(320,568),(390,844),(667,375),(568,320),(1280,800)]:
            exercise(browser,url,w,h,w!=390)
        browser.close()
