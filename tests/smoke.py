#!/usr/bin/env python3
"""ChaiciCard browser smoke test. python smoke.py [path/to/checkout] [--baseline].
Requires Python Playwright and a local browser; set CHROMIUM_BIN if needed.
Serves only loopback, uses disposable contexts, rejects external requests.
"""
import contextlib, argparse, pathlib, os, re, json, threading, functools, sys
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
from time import sleep
from urllib.parse import urlsplit

from entry import enter_game
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

@contextlib.contextmanager
def local_page(root):
    srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
    thread=threading.Thread(target=srv.serve_forever,daemon=True); thread.start()
    try: yield 'http://127.0.0.1:%s/' % srv.server_port
    finally:srv.shutdown();srv.server_close();thread.join(2)

def launch(p):
    opts={'headless':True,'args':['--disable-dev-shm-usage','--disable-gpu','--no-zygote']}
    executable=os.getenv('CHROMIUM_BIN')
    if executable:opts['executable_path']=executable
    return p.chromium.launch(**opts)

def ok(condition,thing,obs=''):
    if not condition: raise AssertionError(f'{thing}: {obs}')
    print(' PASS',thing,obs,flush=True)

def session(pg):
    return pg.evaluate('''() => ({size:collection.size, remaining:remaining(), keys:[...collection], draw:draw.map(e=>e.key), opening,
       balance:balance(), used:today().freeUsed||0, last:today().lastPack||[], saved:JSON.parse(localStorage.getItem(storageKey)||'[]'),
       controls:document.querySelectorAll('#open').length, words:words.length})''')

def tear(page,frac,touch=True,release=True):
    head=page.locator('#pack .foil-head:not(.fragment)').first
    head.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})");page.wait_for_timeout(125)
    b=head.bounding_box();x=b['x']+.12*b['width'];y=b['y']+.5*b['height']
    if touch:
        cdp=page.context.new_cdp_session(page)
        def send(ev,xx):
            points=[] if ev=='touchEnd' else [dict(x=xx,y=y,id=1)]
            cdp.send('Input.dispatchTouchEvent',dict(type=ev,touchPoints=points))
        send('touchStart',x);page.wait_for_timeout(35)
        for i in range(1,11):
            send('touchMove',x+frac*b['width']*i/10)
            page.wait_for_timeout(16)
        if release:send('touchEnd',0)
        cdp.detach()
    else:
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+frac*b['width'],y,steps=10)
        if release:page.mouse.up()

def width(pg,name):
    val=pg.evaluate("() => ({browser:innerWidth, rendered:document.documentElement.scrollWidth})")
    ok(val['rendered']<=val['browser']+2,'no page overflow: '+name,val)

def run_one(browser,url,size,touch,baseline,shots):
    ctx=browser.new_context(viewport=dict(width=size[0],height=size[1]),is_mobile=touch,has_touch=touch,
      reduced_motion='no-preference' if touch else 'reduce',locale='zh-CN',timezone_id='Asia/Shanghai')
    errors=[]; blocked=[]; failed=[]
    pg=ctx.new_page();pg.set_default_timeout(30000);pg.set_default_navigation_timeout(65000)
    pg.on('pageerror',lambda ex:errors.append(str(ex)))
    pg.on('response',lambda r:failed.append((r.status,r.url)) if r.status>=400 else None)
    def block(route):
        if urlsplit(route.request.url).netloc==urlsplit(url).netloc:route.continue_()
        else:
            blocked.append(route.request.url);route.abort()
    pg.route('**/*',block)
    def take(name):
        if shots: pg.screenshot(path=str(shots/(str(size[0])+'-'+name+'.png')),full_page=True)
    try:
        print('Testing',size,'touch' if touch else 'keyboard',flush=True)
        pg.goto(url);pg.wait_for_load_state('load');pg.wait_for_timeout(125)
        enter_game(pg)
        ok(not errors,'page startup',errors)
        s=session(pg)
        ok(s['size']==0 and s['used']==0 and s['remaining']==5,'clean browser: 5 packs, 0 cards')
        ok(s['words']>=5241,'word library loaded',s['words'])
        width(pg,'home');take('home')
        if baseline: print(' Baseline standalone opener present:',bool(s['controls']),flush=True)
        else:
            ok(not s['controls'],'no standalone opener')
            pg.locator('#battleNav').click()
            pg.locator('#battle').wait_for(state='visible')
            ok(pg.locator('#battle .ccq-empty').is_visible() and not pg.locator('#battle .ccq-word').count(),'no free cards before collection')
            take('empty')
            pg.locator('#homeNav').click()
        if touch:
            tear(pg,.075);pg.wait_for_timeout(540)
            s=session(pg)
            ok(s['size']==0 and s['used']==0 and not s['opening'],'cancel short drag: no debit')
            if not baseline:
                b=pg.locator('#pack').bounding_box();pg.touchscreen.tap(b['x']+b['width']*.5,b['y']+b['height']*.5);pg.wait_for_timeout(360)
                s=session(pg)
                ok(s['size']==0 and s['used']==0 and not s['opening'],'pack tap does not auto-open')
            tear(pg,.82)
        else:
            pg.locator('#pack').focus();pg.keyboard.press('Enter')
        pg.wait_for_function('!opening && draw.length===5 && !document.getElementById("reader").hidden')
        pg.wait_for_timeout(150)
        s=session(pg)
        ok(s['used']==1 and s['remaining']==4 and s['balance']==10,'consume exactly one, +10 coins',s['used'])
        ok(s['size']==5 and len(set(s['draw']))==5 and set(s['keys'])==set(s['saved'])==set(s['last'])==set(s['draw']),'five drawn words saved exactly')
        width(pg,'reader');take('reader')
        for i in range(5):
            ok(pg.locator('#activeWord .specimen svg,#activeWord .specimen canvas,#activeWord .specimen img').count()>0,'reader art #'+str(i+1))
            if i==0 and not baseline and pg.locator('#activeWord .remix').count():
                before=pg.locator('#activeWord .specimen').evaluate("art=>art.querySelector('canvas')?.toDataURL() || art.innerHTML")
                pg.locator('#activeWord .remix').click()
                pg.wait_for_timeout(90)
                after=pg.locator('#activeWord .specimen').evaluate("art=>art.querySelector('canvas')?.toDataURL() || art.innerHTML")
                ok(before!=after,'remix illustration')
            pg.locator('#nextCard').click()
        pg.locator('#again').wait_for(state='visible')
        pg.wait_for_timeout(500)
        ok(pg.locator('#cards .slot').count()==5,'five-card result')
        width(pg,'summary');take('result')
        pg.locator('#homeNav').click()
        pg.locator('#albumNav').click()
        ok(pg.locator('#albumCards article.card').count()==5,'album count')
        width(pg,'album');take('album')
        pg.locator('#albumCards .practice').first.click()
        reply=pg.evaluate('quizEntry.word')
        pg.locator('#quizAnswer').fill('xxxxx_xyz');pg.locator('#quizCheck').click()
        ok(pg.evaluate('profile.history[quizEntry.key].wrong===true'),'incorrect spelling recorded')
        pg.locator('#quizAnswer').fill(reply);pg.locator('#quizCheck').click()
        pg.locator('#quizClose').click()
        pg.locator('#studyNav').click()
        ok(pg.locator('#studyTiles article').count()>=4,'study cards')
        width(pg,'study')
        pg.locator('#homeNav').click()
        pg.locator('#marketNav').click()
        pg.wait_for_timeout(180)
        ok(pg.locator('#skins img').evaluate_all('images=>images.every(i=>i.complete && i.naturalWidth>0)'),'market art loads')
        width(pg,'market')
        pg.reload();pg.wait_for_load_state('load')
        enter_game(pg)
        news=session(pg)
        ok(news['size']==5 and news['remaining']==4 and news['used']==1 and set(news['saved'])==set(s['saved']),'refresh retains progress')
        if not baseline:
            battle(pg,s['keys'],take)
            ok(session(pg)['used']==1,'battle does not consume packs')
        ok(not blocked,'no external assets',blocked)
        ok(not failed,'local assets load',failed)
        ok(not errors,'no page errors',errors)
    except Exception:
        take('failure')
        print('ERRORS:',errors,'FAILED:',failed,'BLOCKED:',blocked,flush=True)
        print('Visible text:',pg.locator('body').inner_text()[:1200],flush=True)
        raise
    finally:ctx.close()

def battle(pg,keys,take):
    pg.locator('#battleNav').click()
    pg.locator('#battle .ccq-word').first.wait_for(state='visible')
    owned=pg.evaluate("""() => {
        const all=words.filter(w=>collection.has(w.key));
        const elements=[...new Set(all.map(ChaiciBattleCore.elementOf))];
        const ref=ChaiciBattleCore.start(all,{seed:12,tower:true,elements});
        return Object.fromEntries(all.map(e=>[e.word,ref._cards[e.key].meaning]));
    }""")
    hand=pg.locator('.ccq-word .ccq-term').all_text_contents()
    ok(len(owned)==5 and len(hand)==5 and set(hand)==set(owned),'first battle uses all five owned entries',hand)
    ok(pg.locator('.ccq-word').evaluate_all("""cards=>{
        const elements=readProfile().towerRun.elements;
        return elements.length>=1 && elements.length<=3 && cards.every(b=>{
            const word=byKey.get(b.dataset.value),kind=ChaiciBattleCore.elementOf(word);
            return elements.includes(kind) && b.dataset.element===kind &&
                b.querySelector('.ccq-trait')?.innerText.includes(ChaiciBattleCore.traitOf(word).name);
        });
    }"""),'starter hand matches carried elements and spelling traits')
    ok(pg.locator('#battle .ccq-intent').is_visible(),'enemy intent visible')
    width(pg,'battle');take('battle')
    for i in range(2):
        play=pg.locator('.ccq-word:not(:disabled)').first
        if not play.count():pg.locator('[data-battle-action=endTurn]').click()
        word=play.locator('.ccq-term').inner_text()
        play.click()
        pg.locator('.ccq-option').first.wait_for(state='visible')
        options=pg.locator('.ccq-option .ccq-definition').all_text_contents()
        ok(len(options)>=3 and len(options)==len(set(options)) and set(options)<=set(owned.values()) and owned[word] in options,'valid distinct options for '+word,options)
        if i==0:width(pg,'question');take('question')
        idx=next(n for n,v in enumerate(options) if (v==owned[word])==(i==1))
        pg.locator('.ccq-option').nth(idx).click()
        if pg.locator('.ccq-outcome').is_visible() and i==1:break
        result=pg.locator('.ccq-feedback')
        expected='hit' if i else 'miss'
        ok(result.get_attribute('data-kind')==expected,'battle feedback: '+expected,result.inner_text())
        if i==0:ok(owned[word] in result.inner_text(),'wrong answer shows correction')
    if pg.locator('[data-battle-action=endTurn]').is_visible():
        old=pg.locator('.ccq-turnTitle').inner_text()
        pg.locator('[data-battle-action=endTurn]').click()
        ok(old!=pg.locator('.ccq-turnTitle').inner_text(),'end turn increments counter')
    pg.locator('#homeNav').click()
    pg.locator('#albumNav').click()
    ok(not pg.locator('#battle').is_visible() and set(session(pg)['keys'])==set(keys),'no data loss after battle')


def main():
    a=argparse.ArgumentParser();a.add_argument('repo',type=pathlib.Path,nargs='?',default=pathlib.Path.cwd())
    a.add_argument('--baseline',action='store_true');a.add_argument('--shots',type=pathlib.Path)
    a.add_argument('--only',choices=['mobile','desktop','small'])
    ns=a.parse_args()
    root=ns.repo.resolve()
    if (root/'docs/index.html').is_file():root=root/'docs'
    if not (root/'index.html').is_file():a.error('expected docs/index.html or index.html')
    if ns.shots:ns.shots.mkdir(parents=True,exist_ok=True)
    with local_page(root) as url,sync_playwright() as p:
        b=launch(p); print('Chromium',b.version,'BASELINE' if ns.baseline else 'INTEGRATION',flush=True)
        try:
            for name,size,touch in [('mobile',(390,844),True),('desktop',(1280,800),False),('small',(320,640),True)]:
                if not ns.only or ns.only==name: run_one(b,url,size,touch,ns.baseline,ns.shots)
        finally:b.close()
    print('PASS: browser smoke complete')
if __name__=='__main__':main()
