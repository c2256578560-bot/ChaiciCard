"""Exercise title, local save, pending quiz and restart on disposable browser profiles."""
from pathlib import Path
from entry import skip_prologue
from smoke import launch, local_page, sync_playwright

with local_page(Path(__file__).resolve().parents[1]/'docs') as url, sync_playwright() as pw:
    browser = launch(pw)
    for w,h in [(320,568),(390,844),(1280,800)]:
        page = browser.new_page(viewport={'width':w,'height':h},has_touch=True)
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        click = page.click
        js = page.evaluate
        page.goto(url)
        skip_prologue(page)
        assert page.locator('#newGame').is_visible()
        assert not page.locator('#dock').is_visible()
        click('#loadGame')
        assert '暂无存档' in page.inner_text('#titleBody')
        click('[data-back]')
        click('#prefs')
        click('#audioPref')
        click('#motionPref')
        page.reload()
        assert js("reducedMotion.matches && $('mute').getAttribute('aria-pressed')==='true'")
        click('#trophies')
        assert page.locator('#awards').is_visible()
        click('.brand')
        click('#newGame')
        for i in range(3):
            click(f'[data-job="{i}"]')
            assert js("document.querySelector('.lit').naturalWidth>0 && $('titleScreen').scrollWidth<=innerWidth")
        click('#deploy')
        skip_prologue(page)
        page.locator('#pack').press('Enter')
        page.wait_for_function("!opening && !$('result').hidden")
        click('#battleFromReader')
        page.locator('[data-battle-action=play]').first.click()
        saved = js('readProfile().towerRun')
        assert saved['phase']=='question'
        inventory = js('[[...collection], [...learned], balance(), remaining(), readProfile().badges]')
        page.reload()
        click('#loadGame')
        click('#resume')
        assert js('readProfile().towerRun')==saved
        assert page.locator('.ccq-prompt').is_visible()
        click('.brand')
        click('#prefs')
        click('#restart')
        click('[data-job="1"]')
        click('#deploy')
        click('#cancelNew')
        assert js("Heroes.stats().id===2") and js('readProfile().towerRun')==saved
        click('#deploy')
        click('#confirmNew')
        assert js("Heroes.stats().id===1 && readProfile().towerRun.phase==='turn'")
        assert js('[[...collection], [...learned], balance(), remaining(), readProfile().badges]')==inventory
        assert not errors,errors
        page.close()
        print('PASS',w)
    browser.close()
