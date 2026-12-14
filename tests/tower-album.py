"""Local-only Playwright checks; CHROMIUM_BIN=/path/to/chromium python tests/tower-album.py."""
from pathlib import Path
import os
from smoke import launch, local_page, width, sync_playwright

def run(browser,url,w):
    ctx=browser.new_context(viewport={'width':w,'height':640 if w==320 else 930},has_touch=w<800,is_mobile=w<800,locale='zh-CN',reduced_motion='reduce')
    pg=ctx.new_page()
    errors=[]
    pg.on('pageerror',lambda e:errors.append(e))
    pg.set_default_timeout(3500)
    def shot(name):
        if os.getenv('ALBUM_SHOTS'):
            pg.screenshot(path=str(Path(os.environ['ALBUM_SHOTS'])/f'album-{name}-{w}.png'))
    pg.goto(url)
    pg.click('#homeNav')
    pg.click('#albumNav')
    assert not errors,errors
    assert pg.is_visible('#album .ta-empty button')
    width(pg,'empty')
    shot('empty')
    pg.click('#album .ta-empty button')
    assert pg.is_visible('#home')
    pg.evaluate("localStorage.setItem(storageKey,JSON.stringify(['read']))")
    pg.reload()
    pg.click('#homeNav')
    pg.click('#albumNav')
    pg.click('#albumCards [data-key=read] .ta-pair-open')
    assert not pg.locator('.ta-row').count()
    pg.click('.ta-dialog .ta-draft')
    assert pg.is_visible('#home') and pg.input_value('#elementPackSelect')=='strike'
    assert pg.evaluate("collection.size")==1
    pg.evaluate("""() => {
        localStorage.setItem(storageKey, JSON.stringify(['read','learn','books','english','good','bad','ja/水','es/agua','fr/eau']));
        localStorage.setItem(learnedKey, JSON.stringify(['learn']));
        profile.history.read={wrong:true,misses:1};
        profile.towerElementLevels={strike:2};save();
    }""")
    pg.reload()
    pg.click('#homeNav')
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
    assert set(pg.locator('#albumCards h2').all_text_contents()[:2])=={'read','learn'}
    pg.fill('#albumSearch','火元素')
    assert set(pg.locator('#albumCards h2').all_text_contents())=={'read','learn'}
    assert all('+2' in text for text in pg.locator('#albumCards .word-skill b').all_text_contents())
    pg.fill('#albumSearch','oo 双生')
    assert set(pg.locator('#albumCards h2').all_text_contents())=={'books','good'}
    pg.fill('#albumSearch','read')
    pg.click('#albumCards [data-key=read] .ta-details')
    assert pg.is_visible('#spotlight[open]')
    pg.keyboard.press('Escape')
    pg.click('#albumCards [data-key=read] .practice')
    pg.fill('#quizAnswer','read');pg.click('#quizCheck');pg.click('#quizClose')
    pg.wait_for_selector('#albumCards [data-key=read] .practice:has-text("再练")')
    pg.click('#albumCards [data-key=read] .ta-pair-open')
    assert '研习共鸣' in pg.locator('.ta-dialog').inner_text()
    assert '火元素 +2' in pg.inner_text('.ta-identity')
    assert pg.evaluate("ChaiciBattleCore.paths.find(x=>x.id===ChaiciBattleCore.preview(byKey.get('read')).path).name") in pg.inner_text('.ta-identity')
    assert 'read → books' in pg.inner_text('.ta-row[data-partner=books]')
    assert pg.eval_on_selector('.ta-dialog','d=>d.scrollWidth<=d.clientWidth+1')
    if w>390:
        assert 0 < pg.locator('.ta-mini svg').first.bounding_box()['width'] < 60
    width(pg,'partner picker');shot('pair')
    pg.select_option('.ta-affinity','guard')
    assert pg.locator('.ta-row[data-partner=books] .ta-reaction').count()==1
    pg.fill('.ta-lookup','研习共鸣')
    assert pg.locator('.ta-row').count()==0
    pg.click('.ta-options button')
    assert pg.locator('.ta-row').count()>=2
    pg.click('.ta-close')
    assert pg.input_value('#albumSearch')=='read'
    pg.fill('#albumSearch','books')
    pg.click('#albumCards [data-key=books] .ta-pair-open')
    pg.fill('.ta-lookup','read')
    row=pg.locator('.ta-row[data-partner=read]')
    assert 'read → books' in row.inner_text() and '搭配共鸣' in row.inner_text()
    row.locator('.ta-draft').click()
    assert pg.is_visible('#battle')
    assert '推荐元素' in pg.inner_text('#battle')
    selected=pg.locator('#battle [data-battle-action=toggle][aria-pressed=true]').evaluate_all('bs=>bs.map(b=>b.dataset.element)')
    assert set(selected)=={'strike','guard'},selected
    assert not pg.locator('#battle [data-first]').count()
    pg.click('#battle [data-battle-action=start]')
    run=pg.evaluate('readProfile().towerRun')
    assert run['phase']=='turn' and set(run['elements'])==set(selected)
    assert all(c['element'] in selected for c in run['hand'])
    pg.evaluate('''() => localStorage.setItem(storageKey,JSON.stringify(words.map(w=>w.key)))''')
    pg.reload()
    pg.click('#homeNav')
    pg.click('#albumNav')
    assert pg.locator('#albumCards .card').count()==24
    width(pg,'full album');shot('all')
    pg.fill('#albumSearch','read')
    assert pg.locator('#albumCards h2').first.inner_text()=='read'
    pg.click('#albumCards [data-key=read] .ta-pair-open')
    assert pg.locator('.ta-row').count()==5
    assert pg.eval_on_selector('.ta-dialog','d=>d.scrollWidth<=d.clientWidth+1')
    assert '1 /' in pg.inner_text('.ta-status')
    shot('full-pairs')
    pg.select_option('.ta-affinity','floor')
    on_floor=pg.locator('.ta-row').evaluate_all('rows=>rows.map(row=>row.dataset.partner)')
    assert {'books','learn'}<=set(on_floor)<={e['key'] for e in run['entries']}
    pg.select_option('.ta-affinity','')
    pg.click('.ta-next')
    assert '2 /' in pg.inner_text('.ta-status')
    pg.click('.ta-next')
    later=pg.locator('.ta-row').first.get_attribute('data-partner')
    pg.fill('.ta-lookup',pg.evaluate('key=>byKey.get(key).word',later))
    assert pg.locator('.ta-row').first.get_attribute('data-partner')==later
    pg.fill('.ta-lookup','learn')
    pg.click('.ta-row[data-partner=learn] .ta-draft')
    assert '推荐元素' in pg.inner_text('#battle')
    assert pg.locator('#battle [data-battle-action=toggle][aria-pressed=true]').count()==1
    assert pg.evaluate('readProfile().towerRun')==run
    pg.click('#battle [data-battle-action=cancel]')
    assert pg.evaluate('readProfile().towerRun')==run
    pg.click('#homeNav')
    pg.click('#albumNav')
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
