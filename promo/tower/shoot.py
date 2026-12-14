#!/usr/bin/env python3
"""Capture the reel through real app interactions in an isolated mobile browser."""
import functools, http.server, threading, os, sys, json, pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
OUT=pathlib.Path(sys.argv[1]);OUT.mkdir(parents=True,exist_ok=True)
class Silent(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Silent,directory=ROOT/'docs'))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
def main(p):
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':390,'height':794},device_scale_factor=1.5,is_mobile=True,has_touch=True)
    errors=[];page.on('pageerror',lambda error: errors.append(str(error)))
    page.set_default_timeout(12000)
    page.goto(url);page.wait_for_timeout(180)
    action=lambda name,value=None: page.locator(f'[data-battle-action="{name}"]'+(f'[data-value="{value}"]' if value is not None else '')).first
    state=lambda:page.evaluate("JSON.parse(localStorage.getItem('chaici-study-club-v1'))?.towerRun")
    def take(name,target=None):
        if target:
            el=page.locator(target).first
            el.scroll_into_view_if_needed()
            b=el.bounding_box()
            if b and b['height']<page.viewport_size['height']-25:
                page.evaluate('(y)=>window.scrollBy(0,y)',int(b['y']-25))
        page.wait_for_timeout(60)
        page.screenshot(path=OUT/(name+'.jpg'),quality=91)
    def play(word):
        action('play',word).click()
        if word=='read' and not (OUT/'quiz.jpg').exists():
            take('quiz')
            (OUT/'answer.txt').write_text(str(state()['question']['options'].index(state()['_cards'][word]['meaning'])))
        s=state();q=s['question'];meaning=s['_cards'][word]['meaning']
        action('answer',q['options'].index(meaning)).click()
        return state()
    def fight_until(done,allow_spell=False):
        for i in range(65):
            s=state()
            if done(s):return s
            assert s['phase']=='turn',s['phase']
            if allow_spell and s.get('ultimateReady') and not s.get('ultimateUsed'):
                spell(False);continue
            cards=[c for c in s['hand'] if c['cost']<=s['player']['energy']]
            if cards:
                def strength(c):
                    value=c['damage']+min(c['block'],max(0,s['enemy']['intent']['damage']-s['player']['block']))*.7
                    if s['previous']:
                        value+=page.evaluate("([a,b])=>ChaiciTowerCombos.evaluate(a,b).damage",[s['previous'],c])
                    return value/c['cost']
                play(max(cards,key=strength)['key'])
            else: action('endTurn').click()
        raise AssertionError('Battle exceeded bounded turn count')
    def spell(record):
        s=state()
        assert s['ultimateReady'] and not s['ultimateUsed'],s['phase']
        action('ultimate').click()
        result=page.evaluate("s=>ChaiciTowerSentence.bank({entries:s.entries,correctKeys:s.correctKeys})",s)
        tokens=['I','can','read','books','and','I','can','learn','English']
        if any(w not in result['words']+result['helpers'] for w in tokens):
            tokens=max(result['examples'],key=lambda e:e['damage'])['tokens']
        for w in tokens: action('token',w).click()
        if record:take('sentence-01','.ccq-line')
        page.evaluate("""()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>{
          if(f.name==='paint'){window.drawSpell=f;window.startSpell??=performance.now();return 0}
          return raf(f)}}""")
        action('cast').click()
        top()
        for i in range(108):
            page.evaluate("i=>drawSpell(startSpell+i*1000/60)",i)
            page.screenshot(path=OUT/f'spell-{i:03}.jpg',quality=93)
        if record:take('sentence-02','.ccq-outcome' if state()['phase']!='turn' else '.ccq-feedback')
    def button(id): return page.locator('#'+id)
    def top(): page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(900)
    take('title')
    button('newGame').click()
    for i in range(3):
        page.click(f'[data-job="{i}"]')
        page.wait_for_timeout(950)
        take(f'hero{i}')
    button('deploy').click()
    top()
    # Sample the live peel and flight on a fixed 60 Hz timeline.
    page.add_style_tag(content='.pack,.emblem,.foil-body:before{animation:none!important}')
    page.evaluate("""()=>{const native=Element.prototype.animate;window.anims=[];
    Element.prototype.animate=function(...args){let a=native.apply(this,args);
    if(window.hold){a.pause();a.currentTime=0;anims.push(a)}return a};window.hold=true}""")
    import math
    for i in range(49):
        page.evaluate("p=>{makeStrip();bend(p)}",.5-.5*math.cos(math.pi*i/48))
        page.screenshot(path=OUT/f'peel-{i:03}.jpg',quality=95)
    page.evaluate("()=>{openPack(true)}")
    page.wait_for_function("anims.length>30")
    for i in range(54):
        page.evaluate("t=>anims.forEach(a=>a.currentTime=t)",1000*i/60)
        page.screenshot(path=OUT/f'fly-{i:03}.jpg',quality=95)
    page.evaluate("()=>{window.hold=false;anims.forEach(a=>a.play())}")
    page.wait_for_function("!opening && !document.getElementById('result').hidden",timeout=6500)
    (OUT/'learn.txt').write_text(str(page.evaluate("draw.findIndex(e=>e.word.toLowerCase()==='learn')")))
    take('card-00','#activeWord')
    for i in range(1,5):
        button('nextCard').click();page.wait_for_timeout(370)
        take(f'card-{i:02}','#activeWord')
    button('nextCard').click()
    button('battleFromPack').click()
    assert {'read','books','learn','english'}<={c['key'] for c in state()['hand']}
    take('deck-00')
    play('read')
    take('joint')
    play('learn')
    take('echo')
    assert state()['ultimateReady']
    spell(True)
    page.click('.brand')
    button('loadGame').click()
    take('save')
    page.click('[data-back]')
    button('trophies').click()
    take('awards')
    assert not errors,errors
    browser.close()
with sync_playwright() as p:main(p)
