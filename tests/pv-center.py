"""Exercise the official media center against the real packaged files.

    CHROMIUM_BIN=/path/to/chromium python tests/pv-center.py

Optional: PV_DOCS (default checkout/docs), PV_WIDTHS=390,1280, PV_SHOTS,
PV_WEBKIT=/path/to/pw_run.sh for a WebKit build with system H.264 support.
Only loopback connections; each run uses disposable browser contexts.
"""
import contextlib
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from smoke import launch, sync_playwright, Quiet


class Handler(Quiet):
    """Range requests are important for native Safari video playback."""
    remaining = None

    def send_head(self):
        path = Path(self.translate_path(self.path))
        requested = self.headers.get('Range', '')
        if not (path.is_file() and path.suffix == '.mp4' and requested.startswith('bytes=')):
            return super().send_head()
        start, end = requested.split('=', 1)[1].split('-', 1)
        size = path.stat().st_size
        first = int(start or '0')
        last = min(int(end) if end else size - 1, size - 1)
        if first > last:
            self.send_error(416)
            return
        self.remaining = last - first + 1
        self.send_response(206)
        self.send_header('Content-Type', 'video/mp4')
        self.send_header('Content-Length', str(self.remaining))
        self.send_header('Content-Range', f'bytes {first}-{last}/{size}')
        self.send_header('Accept-Ranges', 'bytes')
        self.end_headers()
        source = path.open('rb')
        source.seek(first)
        return source

    def copyfile(self, source, output):
        try:
            if self.remaining is None:
                return super().copyfile(source, output)
            while self.remaining > 0:
                chunk = source.read(min(self.remaining, 64 * 1024))
                if not chunk:
                    break
                output.write(chunk)
                self.remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass  # Closing the viewer intentionally stops an outstanding media transfer.


@contextlib.contextmanager
def origin():
    docs = Path(os.getenv('PV_DOCS', Path(__file__).resolve().parents[1] / 'docs'))
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(docs))) as server:
        task = Thread(target=server.serve_forever, daemon=True)
        task.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()
            task.join()


def check(browser, root, width, height, webkit):
    mobile = width < 900
    ctx = browser.new_context(viewport={'width': width, 'height': height},
                              is_mobile=mobile, has_touch=mobile,
                              reduced_motion='reduce' if width == 320 else 'no-preference')
    pg = ctx.new_page()
    pg.set_default_timeout(60000)
    errors, sources = [], []
    pg.on('pageerror', lambda error: errors.append(str(error)))
    pg.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    pg.on('request', lambda req: sources.append(req.url))
    shots = os.getenv('PV_SHOTS')

    def picture(name):
        if shots:
            pg.screenshot(path=f'{shots}/{width}-{name}.png', animations='disabled')

    def activate(selector):
        if mobile:
            pg.tap(selector)
        else:
            pg.click(selector)

    def fits():
        assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width, pg.url)

    def playing():
        pg.wait_for_function('''() => {
          const v = document.querySelector('video');
          return v && (v.error || (v.videoWidth && v.currentTime > 0));
        }''')
        video = pg.locator('video')
        assert not video.evaluate('v => v.error?.message'), pg.url
        return video

    pg.goto(root + 'guide/')
    fits()
    activate('.top nav a[href="../pv/"]')
    pg.wait_for_url(root + 'pv/')
    pg.wait_for_selector('#featuredPlay')
    fits()
    assert pg.locator('.start').get_attribute('href') == '../?open=new'
    assert pg.locator('.guide').get_attribute('href') == '../guide/'
    assert not pg.locator('video').count()
    # Some WebKit ports probe the guide's pre-existing /watch/ clip even with
    # preload=none. Verify that no PV has been fetched before a play gesture.
    assert not any(src.startswith(root + 'pv/') and urlsplit(src).path.endswith(('.mp4', '.vtt'))
                   for src in sources), sources
    assert pg.evaluate('document.querySelector(".panorama").naturalWidth > 0')
    picture('feature')
    activate('.discover')
    pg.wait_for_url('**/#archive')
    pg.wait_for_function('''() => [...document.querySelectorAll('.film img')].slice(0,2)
                          .every(img=>img.complete && img.naturalWidth > 0)''')
    if shots:
        pg.evaluate('Promise.all([...document.querySelectorAll(".film img")].slice(0,2).map(img=>img.decode()))')
        pg.wait_for_timeout(200)
    picture('archive')
    releases = pg.evaluate("LexoriaCinema.films.filter(f=>f.published)")
    for i, film in enumerate(releases):
        fid = film['id']
        activate('[data-filter="' + film['category'] + '"]')
        assert pg.locator('#films article:visible').count() == sum(
            f['category'] == film['category'] for f in pg.evaluate('LexoriaCinema.films'))
        link = '.film[href="#' + fid + '"]'
        pg.locator(link).scroll_into_view_if_needed()
        pg.wait_for_function('selector=>document.querySelector(selector).naturalWidth > 0',
                             arg=link + ' img')
        activate(link)
        video = playing()
        assert pg.url.endswith('#' + fid)
        assert pg.locator('#screenTitle').inner_text() == film['title']
        assert abs(video.evaluate('v=>v.duration') - film['seconds']) < 1
        assert video.evaluate('v=>v.controls && v.playsInline')
        fits()
        pg.wait_for_function('''() => {
          const t=document.querySelector("video").textTracks[0];
          return t.mode==='showing' && t.language==='zh' && t.cues?.length>0;
        }''')
        pg.select_option('#language', 'en')
        pg.wait_for_function('''() => {
          const [zh,en]=document.querySelector("video").textTracks;
          return zh.mode==='disabled' && en.mode==='showing' && en.language==='en' && en.cues?.length>0;
        }''')
        if i == 0:
            picture('player')
            if not webkit and not mobile and pg.evaluate('document.fullscreenEnabled'):
                activate('#expand')
                pg.wait_for_function('document.fullscreenElement === document.querySelector("video")')
                pg.evaluate('document.exitFullscreen()')
                pg.wait_for_function('!document.fullscreenElement')
        pg.select_option('#language', 'off')
        assert video.evaluate("v=>[...v.textTracks].every(t=>t.mode==='disabled')")
        pg.select_option('#language', 'zh')
        if i == 1:
            pg.go_back()
        elif not mobile and i == 2:
            pg.keyboard.press('Escape')
        else:
            activate('#dismiss')
        pg.wait_for_url('**/#archive')
        pg.wait_for_selector('#cinema', state='hidden')
        assert not pg.locator('video').count()
        print('PASS playback + zh/en/off', width, fid, flush=True)
    activate('[data-filter=all]')
    assert pg.locator('#films article:visible').count() == len(pg.evaluate('LexoriaCinema.films'))
    assert not pg.locator('.film:not([href]) .ring').count()
    pg.locator('.story').scroll_into_view_if_needed()
    pg.wait_for_function('document.querySelector(".story img").naturalWidth>0')
    picture('lore')

    # Shared URL: load the poster, never auto-play on behalf of the visitor.
    pg.goto(root + 'pv/#' + releases[0]['id'])
    pg.wait_for_selector('#cinema[open] video')
    assert pg.locator('video').evaluate('v=>v.paused && v.preload==="none"')
    activate('#dismiss')
    pg.wait_for_url(root + 'pv/')

    # Fail the first attempt to play the hero, then verify retry and clean close.
    pg.route('**/*.mp4', lambda route: route.abort())
    activate('#featuredPlay')
    pg.wait_for_selector('#retryPanel:not([hidden])')
    pg.unroute('**/*.mp4')
    activate('#retry')
    playing()
    activate('#dismiss')
    pg.wait_for_url(root + 'pv/')
    assert not errors, errors
    assert all(urlsplit(src.removeprefix('blob:')).netloc == urlsplit(root).netloc
               for src in sources), sources
    assert pg.evaluate("localStorage.length===0"), 'media center modified game storage'
    ctx.close()
    print('PASS guide entry, filters, sharing and retry', width, flush=True)


if __name__ == '__main__':
    with origin() as root, sync_playwright() as pw:
        wk = os.getenv('PV_WEBKIT')
        browser = pw.webkit.launch(headless=True, executable_path=wk) if wk else launch(pw)
        for item in os.getenv('PV_WIDTHS', '390,1280,320,844').split(','):
            w = int(item)
            check(browser, root, w, {320:568, 390:844, 844:390}.get(w, 800), wk)
        browser.close()
