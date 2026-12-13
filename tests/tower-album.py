"""Local-only Playwright checks; CHROMIUM_BIN=/path/to/chromium python tests/tower-album.py."""
from pathlib import Path
import os
from smoke import launch, local_page, width, sync_playwright

def run(browser,url,w):
    ctx=browser.new_context(viewport={'width':w,'height':930},has_touch=w<800,is_mobile=w<800,locale='zh-CN',reduced_motion='reduce')
    pg=ctx.new_page()
    errors=[]
    pg.on('pageerror',lambda e:errors.append(e))
    pg.set_default_timeout(3500)
    def shot(name):
        if os.getenv('ALBUM_SHOTS'):
            pg.screenshot(path=str(Path(os.environ['ALBUM_SHOTS'])/f'album-{name}-{w}.png'))
    pg.goto(url)
    pg.click('#albumNav')
    assert not errors,errors
    assert pg.is_visible('#album .ta-empty button')
    width(pg,'empty')
    shot('empty')
    pg.click('#album .ta-empty button')
    assert pg.is_visible('#home')
    pg.evaluate("""() => {
        localStorage.setItem(storageKey, JSON.stringify(['read','learn','books','english','good','bad','ja/水','es/agua','fr/eau']));
        localStorage.setItem(learnedKey, JSON.stringify(['learn']));
        profile.history.read={wrong:true,misses:1};
        profile.towerLevels={read:2};save();
    }""")
    pg.reload()
    pg.click('#albumNav')
    assert pg.locator('#albumCards article').count()==9
    width(pg,'9 cards');shot('owned')
    pg.select_option('#albumKind','guard')
    assert pg.locator('#albumCards article').count()==5
    pg.select_option('#albumPos','adj')
    assert pg.locator('#albumCards h2').all_text_contents()==['english']
    pg.click('#albumReset')
    pg.fill('#albumSearch','研习')
    assert 'learn' in pg.locator('#albumCards h2').all_text_contents()
    pg.fill('#albumSearch','nonsense_xyz')
    assert pg.is_visible('#empty') and pg.is_disabled('#albumPractice')
    pg.click('#album .ta-empty button')
    pg.fill('#albumSearch','みず')
    assert pg.locator('#albumCards h2').all_text_contents()==['水']
    pg.click('#albumReset')
    pg.click('#learningFilters [data-status=learned]')
    assert pg.locator('#albumCards h2').all_text_contents()==['learn']
    pg.click('#albumReset')
    pg.select_option('#albumSort','level')
    assert pg.locator('#albumCards h2').first.inner_text()=='read'
    pg.click('#albumCards [data-key=read] .ta-details')
    assert pg.is_visible('#spotlight[open]')
    pg.keyboard.press('Escape')
    pg.click('#albumCards [data-key=read] .practice')
    pg.fill('#quizAnswer','read');pg.click('#quizCheck');pg.click('#quizClose')
    pg.wait_for_selector('#albumCards [data-key=read] .practice:has-text("再练")')
    pg.click('#albumCards [data-key=read] .ta-pair-open')
    assert '研习共鸣' in pg.locator('.ta-dialog').inner_text()
    if w>390:
        assert 0 < pg.locator('.ta-mini svg').first.bounding_box()['width'] < 60
    width(pg,'partner picker');shot('pair')
    pg.click('.ta-dialog .ta-row:first-child button')
    assert pg.is_visible('#battle')
    assert '组合已排进首手' in pg.inner_text('#battle')
    selected=pg.locator('#battle [data-first=true]').all_text_contents()
    assert selected[0].startswith('read') and selected[1].startswith('learn'),selected
    pg.evaluate('''() => localStorage.setItem(storageKey,JSON.stringify(words.map(w=>w.key)))''')
    pg.reload()
    pg.click('#albumNav')
    assert pg.locator('#albumCards .card').count()==24
    width(pg,'full album');shot('all')
    pg.fill('#albumSearch','read')
    assert pg.locator('#albumCards h2').first.inner_text()=='read'
    pg.click('#albumReset')
    pg.click('#albumNext')
    assert '2 / 55' in pg.inner_text('#albumPage')
    pg.click('#filters [data-filter=SSR]')
    assert '1 /' in pg.inner_text('#albumPage')
    pg.select_option('#albumDeck','ja')
    assert pg.locator('#albumCards .card').count()==5
    pg.click('#albumPractice')
    assert pg.is_visible('#quiz[open]')
    pg.click('#quizClose')
    assert not errors,errors
    print('PASS: album',w)
    ctx.close()

if __name__=='__main__':
    with local_page(Path(__file__).resolve().parents[1]/'docs') as url, sync_playwright() as p:
        browser=launch(p)
        try:
            for w in [390,320,1280]:run(browser,url,w)
        finally:browser.close()
