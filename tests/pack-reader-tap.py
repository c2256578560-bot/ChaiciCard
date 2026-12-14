"""Check a single battle transition when a fresh pack is followed by a quick tap.

CHROMIUM_BIN=/path/to/chromium python tests/pack-reader-tap.py
SPIRE_ROOT optionally points at another checkout to verify before integration.
"""
import os
from pathlib import Path
from urllib.parse import urlsplit

from entry import skip_prologue
from smoke import launch, local_page, sync_playwright, tear

ROOT=Path(os.getenv('SPIRE_ROOT',Path(__file__).resolve().parents[1])).resolve()
CTA='#battleFromReader'


def fresh(browser,url,width,mobile=True):
    page=browser.new_page(viewport={'width':width,'height':844 if mobile else 800},
                          has_touch=mobile,is_mobile=mobile,reduced_motion='reduce',locale='zh-CN')
    page.set_default_timeout(6000)
    page.route('**/*',lambda route:route.continue_()
               if urlsplit(route.request.url).netloc==urlsplit(url).netloc else route.abort())
    page.goto(url)
    activate=page.tap if mobile else page.click
    activate('#newGame')
    activate('#deploy')
    skip_prologue(page)
    page.evaluate("""() => {
      window.readerTransitions=0;
      const before=show;
      show=(name,option)=>{if(name==='battle')readerTransitions++;before(name,option);};
    }""")
    return page


def ready(page):
    page.wait_for_function("!opening && draw.length===5 && !$('reader').hidden")


def entered_once(page):
    page.wait_for_selector('#battle:visible')
    # An unexpected late browser click should not enter again.
    page.evaluate("document.querySelector('#battleFromReader').click()")
    assert page.evaluate('window.readerTransitions')==1


def quick(browser,url,width):
    page=fresh(browser,url,width)
    tear(page,.82)
    ready(page)
    page.tap(CTA)
    entered_once(page)
    page.close()


def swipe_then_tap(browser,url):
    page=fresh(browser,url,390)
    tear(page,.82)
    ready(page)
    button=page.locator(CTA)
    button.scroll_into_view_if_needed()
    box=button.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    cdp=page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent',
             {'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
    for dy in [-10,-20,-40,-65,-95]:
        cdp.send('Input.dispatchTouchEvent',
                 {'type':'touchMove','touchPoints':[{'x':x,'y':y+dy,'id':1}]})
        page.wait_for_timeout(16)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    cdp.detach()
    assert page.evaluate('window.readerTransitions')==0
    button.tap()
    entered_once(page)
    page.close()


with local_page(ROOT/'docs') as url,sync_playwright() as pw:
    browser=launch(pw)
    for width in (320,390):
        for _ in range(6):
            quick(browser,url,width)
        print(f'PASS {width}px: six immediate post-tear taps, each one transition',flush=True)
    swipe_then_tap(browser,url)
    print('PASS 390px: scroll gesture rejected, deliberate tap works',flush=True)
    for key in ('Enter','Space'):
        page=fresh(browser,url,1280,mobile=False)
        page.locator('#pack').press('Enter')
        ready(page)
        page.locator(CTA).press(key)
        entered_once(page)
        page.close()
        print(f'PASS 1280px: native {key} activation',flush=True)
    browser.close()
