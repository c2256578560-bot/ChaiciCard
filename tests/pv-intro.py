"""Opening-film integration on loopback, not a substitute for final-media QA.

CHROMIUM_BIN=... python tests/pv-intro.py
Optional: PV_SHOTS=...; --webkit uses the installed Playwright WebKit.
Short, synthetic H.264 test media are served only to disposable test profiles.
"""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit
from smoke import launch, local_page, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
INTRO = '#introPV'
SKIP = INTRO + ' [data-pv-skip]'
PLAY = INTRO + ' [data-pv-play]'
KEY = 'chaici-intro-pv-v1'
shots = os.getenv('PV_SHOTS')


def sample(folder):
    movie = Path(folder) / 'clip.mp4'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'lavfi', '-i',
                    'color=c=0x343254:s=640x360:r=24:d=15',
                    '-f', 'lavfi', '-i', 'anullsrc=d=15:cl=stereo:r=44100',
                    '-c:v', 'libx264', '-threads', '1', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
                    '-movflags', '+faststart', str(movie)], check=True)
    return movie.read_bytes()


def page(browser, width=390, height=844, fail=False, init='', reduced=False):
    touch = width < 900
    p = browser.new_page(viewport={'width':width, 'height':height}, has_touch=touch,
                         is_mobile=touch, locale='zh-CN',
                         reduced_motion='reduce' if reduced else 'no-preference')
    p.set_default_timeout(30000)
    errors, requests = [], []
    p.on('pageerror',lambda e:errors.append(str(e)))
    if init:
        p.add_init_script(init)

    def media(route):
        req = route.request
        name = Path(urlsplit(req.url).path).name
        requests.append(name)
        if name == 'intro.mp4':
            if fail:
                return route.fulfill(status=404, body=b'')
            # WebKit probes bytes 0-1 before requesting a larger range.
            headers = {'Accept-Ranges':'bytes'}
            data, status = clip, 200
            if req.headers.get('range','').startswith('bytes='):
                a,b = req.headers['range'][6:].split('-',1)
                start = int(a or 0)
                end = min(int(b) if b else len(clip)-1, len(clip)-1)
                headers['Content-Range'] = f'bytes {start}-{end}/{len(clip)}'
                data, status = clip[start:end+1], 206
            route.fulfill(status=status, headers=headers, content_type='video/mp4', body=data)
        elif name == 'intro.jpg':
            route.fulfill(content_type='image/webp', body=(ROOT/'docs/art/job0.webp').read_bytes())
        elif name in ('intro.zh.vtt','intro.en.vtt'):
            line = '字幕测试' if name == 'intro.zh.vtt' else 'Subtitle test'
            route.fulfill(content_type='text/vtt', body=f'WEBVTT\n\n00:00:00.010 --> 00:00:14.900\n{line}\n')
        else:
            errors.append(name)
            route.abort()
    p.route('**/pv/media/**', media)
    return p, errors, requests


def ready(p):
    p.locator(SKIP).wait_for()
    p.wait_for_function("document.querySelector('#introPV video')?.currentTime>0.02")
    assert p.evaluate("document.querySelector('#introPV video').playsInline")
    assert p.evaluate("document.querySelector('#introPV video').muted")
    assert p.locator(INTRO).evaluate("""d=>d.scrollWidth<=innerWidth+1 && d.scrollHeight<=innerHeight+1 &&
      Array.from(d.querySelectorAll('button:not([hidden])')).every(b=>{
        const r=b.getBoundingClientRect();
        return r.left>=0 && r.right<=innerWidth+1 && r.height>=44 && r.top>=0 && r.bottom<=innerHeight+1;
      })""")
    if shots:
        p.screenshot(path=f"{shots}/intro-{p.viewport_size['width']}.png")


def gone(p):
    p.locator(INTRO).wait_for(state='detached')
    assert not p.locator('video').count()


def seen(p):
    return p.evaluate("k=>localStorage.getItem(k)",KEY)=='1'


def expect_no_media_on_reload(p, requests):
    requests.clear()
    p.reload()
    gone(p)
    assert p.locator('#newGame').is_visible()
    assert not requests, requests


def visit(browser, url, width, height):
    p, errors, requests = page(browser,width,height)
    p.goto(url,wait_until="domcontentloaded")
    ready(p)
    p.get_by_text('字幕测试',exact=True).wait_for()
    p.click('[data-pv-sub]')
    p.get_by_text('Subtitle test',exact=True).wait_for()
    p.click('[data-pv-sub]')
    assert not p.inner_text('.ip-sub')
    p.click('[data-pv-sub]')
    p.click('[data-pv-sound]')
    assert not p.evaluate("document.querySelector('#introPV video').muted")
    p.click('[data-pv-sound]')
    assert p.evaluate("document.querySelector('#introPV video').muted")
    if width == 390:
        p.evaluate("document.querySelector('#introPV video').currentTime=14.3")
        gone(p)  # Real playback to the ended event, not a synthetic dispatch.
    elif width <= 900:
        p.tap(SKIP)
    else:
        p.keyboard.press('Escape')
    gone(p)
    assert seen(p)
    assert p.locator('#newGame').is_visible() and p.evaluate("document.activeElement.id==='newGame'")
    assert p.evaluate("""() => {
      const title=document.querySelector('#titleBody h1');
      return title.clientHeight <= parseFloat(getComputedStyle(title).lineHeight)+1
        && document.querySelector('#prefs').getBoundingClientRect().bottom<=innerHeight+1;
    }""")
    expect_no_media_on_reload(p, requests)
    p.click('#prefs')
    saved = p.evaluate('JSON.stringify(localStorage)')
    p.click('#replayIntro')
    ready(p)
    p.click(SKIP)
    gone(p)
    assert p.evaluate("document.activeElement.id==='replayIntro'")
    p.click('#replayPrologue')
    p.click('[data-lore-skip]')
    assert p.evaluate('JSON.stringify(localStorage)') == saved
    p.click('[data-back]')
    activate = p.tap if width < 900 else p.click
    activate('#newGame')
    activate('#deploy')
    assert not p.locator('#lorePrologue').count() and p.locator('#pack').is_visible()
    assert not errors,errors
    p.close()
    print('PASS',width,height,'autoplay • captions • audio • dismiss • no repeat download • replays • no duplicate story',flush=True)


def blocked(browser,url):
    p, errors, requests = page(browser,init="""{
      const play=HTMLMediaElement.prototype.play;
      let first=true;
      HTMLMediaElement.prototype.play=function(){
        if(first){first=false;return Promise.reject(new DOMException('No gesture','NotAllowedError'))}
        return play.call(this);
      };
    }""")
    p.goto(url+'?open=new&v=preserved#start')
    p.tap(PLAY)
    ready(p)
    p.tap(SKIP)
    gone(p)
    assert p.locator('#deploy').is_visible() and p.url==url+'?v=preserved#start'
    assert seen(p) and not errors,errors
    p.close()
    print('PASS autoplay denied → tap to play → skip to ?open=new, preserve other URL data',flush=True)


def failure(browser,url):
    p, errors, requests = page(browser,fail=True)
    p.goto(url+'?open=load')
    gone(p)
    assert p.locator('#resume').is_visible() and requests and not errors, (requests, errors)
    p.click('[data-back]')
    p.click('#prefs')
    p.click('#replayIntro')
    p.locator('#introNotice').wait_for()
    p.click('[data-back]')
    assert p.locator('#newGame').is_visible()
    assert not seen(p)  # no permanent mark on failure
    expect_no_media_on_reload(p, requests)
    p.close()
    print('PASS 404 → load screen; failed replay → actionable settings',flush=True)

    p,errors,_=page(browser,init='HTMLMediaElement.prototype.play=function(){return new Promise(()=>{})}')
    p.goto(url)
    p.locator(SKIP).wait_for()
    begin=time.monotonic()
    gone(p)
    assert time.monotonic()-begin<6 and not errors, errors
    p.click('#newGame')
    assert p.locator('#deploy').is_visible()
    p.close()
    print('PASS 4.5 s startup watchdog; no impact on character selection',flush=True)

    p,errors,_=page(browser,init="""{
      const f=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
       if(k==='chaici-intro-pv-v1')throw new DOMException('Storage denied','QuotaExceededError');
       return f.call(this,k,v);
      }
    }""")
    p.goto(url)
    p.click(SKIP)
    gone(p)
    p.click('#newGame')
    assert p.locator('#deploy').is_visible() and not errors,errors
    p.close()
    print('PASS intro marker write denied → menu still interactive',flush=True)


def reduce(browser,url):
    for system in (True,False):
        p,errors,requests=page(browser,reduced=system,init='' if system else "localStorage.setItem('chaici-quiet','1')")
        p.goto(url)
        assert p.locator('#newGame').is_visible() and not requests
        p.tap('#prefs')
        p.tap('#replayIntro')
        ready(p)
        p.tap(SKIP)
        gone(p)
        assert not errors,errors
        p.close()
    print('PASS OS and in-game reduced motion → no automatic media; explicit replay works',flush=True)


def pending(browser,url):
    p,errors,requests=page(browser)
    p.goto(url)
    p.tap(SKIP)
    p.tap('#newGame')
    p.tap('#deploy')
    p.locator('#pack').press('Enter')
    p.wait_for_function("!opening && !$('result').hidden")
    p.tap('#battleFromReader')
    p.locator('[data-battle-action=play]').first.tap()
    p.wait_for_function("readProfile().towerRun?.phase==='question'")
    p.evaluate("k=>localStorage.removeItem(k)",KEY)  # this browser predates the PV
    raw = "k=>Object.entries(localStorage).filter(([name])=>name!==k).sort()"
    saved=p.evaluate(raw,KEY)
    p.goto(url+'?open=load')
    ready(p)
    assert p.evaluate(raw,KEY) == saved
    p.tap(SKIP)
    gone(p)
    assert seen(p) and p.evaluate(raw,KEY) == saved
    p.tap('#resume')
    assert p.locator('.ccq-prompt').is_visible()
    p.tap('.brand')
    p.tap('#prefs')
    p.tap('#replayIntro')
    p.keyboard.press('Escape')
    gone(p)
    assert p.evaluate(raw,KEY)==saved
    assert not errors,errors
    p.close()
    print('PASS genuine pending quiz resumed via ?open=load; every preexisting storage value byte-identical',flush=True)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as temp, local_page(ROOT/'docs') as url, sync_playwright() as pw:
        clip=sample(temp)
        browser = pw.webkit.launch(executable_path=os.getenv('WEBKIT_BIN')) if '--webkit' in sys.argv else launch(pw)
        try:
            for dims in ((320,568),(390,844),(667,375),(1280,800)):
                visit(browser,url,*dims)
            blocked(browser,url)
            failure(browser,url)
            reduce(browser,url)
            pending(browser,url)
        finally:
            browser.close()
