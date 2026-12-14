"""Verify optional localized narration on the shipped opener only."""
import importlib.util
import os
from pathlib import Path
from smoke import sync_playwright,launch

spec=importlib.util.spec_from_file_location("pv_center",Path(__file__).with_name("pv-center.py"))
center=importlib.util.module_from_spec(spec);spec.loader.exec_module(center)

def matches(p, end, progress=0):
    p.wait_for_function("""([end,progress])=>{
        const v=document.querySelector('#screen video');
        return v && v.currentSrc.endsWith(end) && v.videoWidth===1920 && v.currentTime>=progress;
    }""",arg=[end,progress])

with center.origin() as url, sync_playwright() as pw:
    b=launch(pw)
    for width,height in [(320,568),(390,844),(1280,800)]:
        m=width<900
        p=b.new_page(viewport={'width':width,'height':height},has_touch=m,is_mobile=m)
        p.set_default_timeout(16000)
        failures=[]
        p.on('pageerror',lambda e:failures.append(str(e)))
        p.goto(url+'pv/')
        p.locator('a.film[href="#intro"]').click()
        matches(p,'/intro.mp4',.05)
        assert p.locator('#audioVersionWrap').is_visible()
        signed=p.locator('#screen video')
        signed.evaluate("v=>v.currentTime=4.6")
        p.locator('#audioVersion').select_option('voice')
        matches(p,'/intro-voice-a.mp4',4.5)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert '空灵女声' in p.locator('#voiceCredit').inner_text()
        p.wait_for_function("""() => {
          const a=document.querySelector('#screen video').textTracks[0];
          return a.mode==='showing' && a.cues?.length===4 && a.cues[0].text.includes('当文字被遗忘');
        }""")
        p.locator('#language').select_option('en')
        p.wait_for_function("document.querySelector('#screen video').textTracks[1]?.mode==='showing'")
        signed.evaluate("v=>v.pause()")
        p.locator('#audioVersion').select_option('score')
        matches(p,'/intro.mp4',4.5)
        assert signed.evaluate("v=>v.paused")
        assert not p.locator('#voiceCredit').is_visible()
        p.route('**/intro-voice-a.mp4',lambda route: route.abort())
        p.locator('#audioVersion').select_option('voice')
        # A fresh play request starts a preload-none video when it was paused.
        try: signed.evaluate("v=>v.play()")
        except Exception:pass
        p.wait_for_function("document.querySelector('#audioVersion').value==='score'")
        assert '已切回无旁白版' in p.locator('#playerMessage').inner_text()
        p.unroute('**/intro-voice-a.mp4')
        p.locator('#dismiss').click()
        assert not p.locator('#screen video').count()
        p.locator('a.film[href="#world"]').click()
        matches(p,'/world.mp4',.05)
        assert not p.locator('#audioVersionWrap').is_visible()
        assert not failures,failures
        p.close()
        print(f'PASS {width}x{height}: default score, dubbed Chinese/English, seek & pause, unavailable track fallback, only shown for opener',flush=True)
    b.close()
