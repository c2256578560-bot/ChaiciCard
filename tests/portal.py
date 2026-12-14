"""Portal: phone layout, discoverable index, existing trailer, and save-safe game links."""
from os import getenv
from pathlib import Path
from smoke import launch, local_page, sync_playwright
from entry import skip_prologue
ROOT=Path(__file__).resolve().parents[1]
with local_page(ROOT/'docs') as url,sync_playwright() as pw:
    browser=launch(pw)
    for width,height in [(320,640),(390,844),(1280,860)]:
        context=browser.new_context(viewport={'width':width,'height':height},has_touch=width<500,is_mobile=width<500)
        page=context.new_page();page.set_default_timeout(6500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
        page.goto(url+'guide/')
        page.locator('#search').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        assert page.locator('video').get_attribute('preload')=='none'
        assert page.locator('video source').get_attribute('src')=='../watch/card.mp4'
        v=context.request.get(url+'watch/card.mp4',headers={'Range':'bytes=0-2047'})
        assert v.status in (200,206) and v.headers['content-type'].startswith('video/mp4')
        shots=getenv('PORTAL_SHOTS')
        if shots:page.screenshot(path=f'{shots}/{width}-portal.png',full_page=width==390)
        assert '文字有尽，回响无终' in page.inner_text('.hero .lead')
        page.click('.top nav a[href="#story"]')
        assert page.url.endswith('/guide/#story')
        assert page.locator('#story .story-pages li').count()==3
        assert page.locator('#story').bounding_box()['y']>=page.locator('.top').bounding_box()['height']-1
        page.wait_for_function("document.querySelector('#story img').naturalWidth>0")
        assert page.locator('#story a[href*="open=new"]').get_attribute('href')==page.locator('.hero a[href*="open=new"]').get_attribute('href')
        if shots:
            page.locator('#story').screenshot(path=f'{shots}/{width}-story.png')
        page.click('#story a[href="#trailer"]')
        assert page.url.endswith('/guide/#trailer')
        page.click('.top nav a[href="#index"]')
        for term in ('LEXORIA','世界观','大遗忘','回响者'):
            page.fill('#search',term)
            assert page.locator('#entries article:visible').count()==1
            assert page.locator('#entries article:visible a').get_attribute('href')=='#story'
        page.click('#entries a[href="#story"]')
        assert page.url.endswith('/guide/#story')
        page.fill('#search','奥义')
        assert page.locator('#entries article:visible').count()>=1
        page.get_by_role('button',name='成长',exact=True).click()
        assert page.locator('#no-results').is_visible()
        page.fill('#search','装备')
        assert page.locator('#entries article:visible').count()==1
        page.fill('#search','')
        page.get_by_role('button',name='全部',exact=True).click()
        assert page.locator('#entries article:visible').count()==7
        page.locator('#share').click()
        page.wait_for_function("document.querySelector('#share-status').innerText.includes('复制')")
        assert page.locator('#share-status').is_visible()
        page.click('.hero a[href*="open=load"]')
        skip_prologue(page)
        assert '暂无存档' in page.inner_text('#titleBody')
        page.go_back()
        page.click('.hero a[href*="open=new"]')
        assert page.locator('#deploy').is_visible() and page.evaluate('readProfile().towerRun==null')
        page.click('#deploy')
        skip_prologue(page)
        page.locator('#pack').press('Enter')
        page.wait_for_function("!opening && draw.length===5")
        page.click('#battleFromReader')
        page.wait_for_function('readProfile().towerRun?.stages===40')
        page.goto(url+'guide/')
        page.click('.hero a[href*="open=load"]')
        assert '暂无存档' not in page.inner_text('#titleBody') and '第 1 层' in page.inner_text('#titleBody')
        page.click('#resume')
        assert page.locator('[data-battle-action=atlas]').is_visible()
        assert not errors,errors
        context.close();print('PASS portal',width,flush=True)
    browser.close()
