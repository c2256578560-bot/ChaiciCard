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
        action('cast').click()
        if record:take('sentence-02','.ccq-outcome' if state()['phase']!='turn' else '.ccq-feedback')
    def button(id): return page.locator('#'+id)
    def top(): page.evaluate("window.scrollTo(0,0)")
    take('home')
    page.get_by_role('button',name='去撕卡包').click()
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
    action('deck').click();take('deck-01','.ccq-deckTools')
    action('cancel').click()
    play('read')
    s=play('learn')
    assert len(s.get('lastCombo',{}).get('joint',''))>0
    take('joint','.ccq-feedback')
    assert s['ultimateReady']
    spell(True)
    fight_until(lambda s:s['phase']!='turn')
    assert state()['phase']=='victory'
    take('route','.ccq-outcome')
    action('route',state()['routes'][0]['id']).click()
    action('advance',0).click()
    s=state()
    # Words from the starter pack demonstrate directed verb–noun resonance.
    for _ in range(6):
        s=state(); keys=[c['key'] for c in s['hand'] if c['cost']<=s['player']['energy']]
        if {'read','books'}<=set(keys) and s['player']['energy']>=2:
            play('read')
            if state()['phase']=='turn' and action('play','books').is_enabled():
                s=play('books')
                assert s['lastCombo']['resonance']
                take('echo','.ccq-feedback')
                break
        action('endTurn').click()
    assert (OUT/'echo.jpg').is_file()
    if state()['phase']=='turn':
        if not any(c['cost']<=state()['player']['energy'] for c in state()['hand']):
            action('endTurn').click()
        s=state()
        if s['phase']=='turn':
            card=next(c for c in s['hand'] if c['cost']<=s['player']['energy'])
            action('play',card['key']).click()
            q=state()['question']
            correct=state()['_cards'][q['key']]['meaning']
            action('answer',next(i for i,opt in enumerate(q['options']) if opt!=correct)).click()
            assert state()['lastAnswer']['correct'] is False
    fight_until(lambda s:s['phase']!='turn',True)
    assert state()['phase']=='victory'
    action('route',state()['routes'][-1]['id']).click();action('advance',1).click()
    take('boss-00')
    fight_until(lambda s:s['enemy'].get('enraged') or s['phase']!='turn')
    take('boss-01')
    fight_until(lambda s:s['phase']!='turn',True)
    assert state()['phase']=='complete'
    take('boss-02','.ccq-outcome')
    button('marketNav').click()
    take('market-00','.tm-forge')
    button('tmLevel').click()
    page.wait_for_function("Object.values(profile.towerLevels||{}).some(n=>n>0)")
    take('market-01','.tm-forge')
    button('tmBuy-guard').click();page.wait_for_function("profile.towerItems?.guard===1")
    take('market-02','.tm-shelf')
    take('shiny-00','.tm-pack')
    button('tmShiny').click();page.wait_for_function("profile.shinyPacks===1")
    take('shiny-01','.tm-pack')
    button('tmOpen').click();take('shiny-02','#stage')
    button('studyNav').click();take('study-00')
    if not page.locator('#mistakes').is_visible():
        show_mistakes=page.locator('#study').get_by_role('button',name='查看错词')
        if show_mistakes.count():show_mistakes.first.click()
    if page.locator('#mistakes').is_visible():take('study-01','#mistakes')
    button('albumNav').click();take('album-00')
    take('album-01','#albumCards')
    button('awardsNav').click();take('awards')
    button('battleNav').click();top();take('end')
    assert not errors, errors
    (OUT/'capture-log.json').write_text(json.dumps({'createdBy':'mobile Chromium actual DOM interactions','screens':len(list(OUT.glob('*.jpg'))),'coins':state()['stats']['coins'],'errors':errors},ensure_ascii=False))
    browser.close()
with sync_playwright() as p:
    main(p)
