"""Exercise the real first fight in ChaiciCard desktop + phone viewports.

CHROMIUM_BIN=/path/to/chromium python tests/combat-workspace.py
The existing film gate is marked watched; no combat state, cards or flags are seeded.
"""
import os
from pathlib import Path
from smoke import launch, local_page, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SIZES = ((390,670), (320,568), (667,375), (390,844), (1280,800))
RUN = 'readProfile().towerRun'
SHOTS = os.getenv('COMBAT_SHOTS')


def act(page, verb, value=None):
    return page.locator(f'[data-battle-action="{verb}"]' +
                        (f'[data-value="{value}"]' if value is not None else '')).first


def swipe(page, strip, delta):
    """Use a touch gesture, not a synthetic scrollLeft or click."""
    frame = strip.bounding_box()
    pane = page.locator('.ccq-workbench').bounding_box()
    y = frame['y'] + (min(frame['y']+frame['height'],pane['y']+pane['height'])-frame['y'])*.55
    x = frame['x'] + (frame['width'] - 15 if delta<0 else 15)
    cdp = page.context.new_cdp_session(page)
    def send(event, at):
        cdp.send('Input.dispatchTouchEvent', {'type':event,'touchPoints':
                 [] if event=='touchEnd' else [{'id':1,'x':at,'y':y}]})
    send('touchStart',x)
    for i in range(1,12):
        send('touchMove',x+i*delta/11)
        page.wait_for_timeout(18)
    send('touchEnd',0)
    cdp.detach()


def check_portrait_hand(page):
    measure(page, True, True)
    info = page.evaluate("""()=>{
        const hand=document.querySelector('.ccq-hand'), pane=document.querySelector('.ccq-workbench');
        const bounds=hand.getBoundingClientRect(), clip=pane.getBoundingClientRect();
        const cards=[...hand.querySelectorAll('.ccq-word')], box=cards.map(c=>c.getBoundingClientRect());
        const hits=box.filter((b,i)=>b.top>=clip.top-.5 && b.bottom<=clip.bottom+.5 &&
            cards[i].contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))).length;
        const spans=box.every((r,i)=> i%2===1
            ? Math.abs(r.top-box[i-1].top)<1 && r.left>=box[i-1].right
            : i===0 || (r.top>=box[i-1].bottom-.5 && r.left===box[0].left));
        return {ordered:spans,
          fit:box.every(r=>r.left>=bounds.left-.5 && r.right<=bounds.right+.5 &&
            r.width>=bounds.width*.45 && r.width<=bounds.width*.51),
          clips:cards.some(c=>c.scrollWidth>c.clientWidth+1) || hand.scrollWidth>hand.clientWidth+1,
          hits, total:cards.length};
    }""")
    assert info['ordered'] and info['fit'] and not info['clips'] and info['hits'] >= 2,info
    arena=page.locator('.ccq-arena').bounding_box()
    end=act(page,'endTurn').bounding_box()
    workbench=page.locator('.ccq-workbench')
    before=workbench.evaluate('el=>el.scrollTop')
    rect=workbench.bounding_box()
    if workbench.evaluate('el=>el.scrollHeight-el.clientHeight') > 24:
        cdp=page.context.new_cdp_session(page)
        x=rect['x']+rect['width']*.53
        y=rect['y']+rect['height']*.81
        distance=rect['height']*.59
        cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
        for i in range(1,11):
            cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':x,'y':y-distance*i/10,'id':1}]})
            page.wait_for_timeout(18)
        cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        cdp.detach()
        page.wait_for_function("(before)=>document.querySelector('.ccq-workbench').scrollTop>before+8", arg=before)
    last=page.locator('.ccq-hand .ccq-word').last
    last.scroll_into_view_if_needed()
    assert last.evaluate("el=>{const r=el.getBoundingClientRect(),v=el.closest('.ccq-workbench').getBoundingClientRect();return r.top>=v.top-1 && r.bottom<=v.bottom+1 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}")
    assert page.locator('.ccq-arena').bounding_box()==arena and act(page,'endTurn').bounding_box()==end
    assert page.evaluate('scrollY')==0
    workbench.evaluate('el=>{el.scrollTop=0;}')
    print('PORTRAIT 2-COLUMN HAND',info,flush=True)


def measure(page, turn=False, term=False):
    rects = page.evaluate("""({turn,term})=>{
      const measures = ['.ccq-arena .ccq-field','.ccq-arena .heroRig .avatar','.ccq-arena .ccq-foe'];
      if(turn)measures.push('.ccq-fightActions [data-battle-action=signature]','.ccq-fightActions [data-battle-action=ultimate]',
                            '.ccq-fightActions [data-battle-action=endTurn]');
      if(term)measures.push('.ccq-hand .ccq-word:first-child .ccq-term');
      const view=document.querySelector('#dock').getBoundingClientRect();
      const pads=measures.map(s=>{
        const e=document.querySelector(s), r=e?.getBoundingClientRect();
        const hit=r&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return {s,top:r?.top,bottom:r?.bottom,height:r?.height,width:r?.width,hit:!!e?.contains(hit),
          font:s.endsWith('term')&&parseFloat(getComputedStyle(e).fontSize)};
      });
      return {y:scrollY,ww:document.documentElement.scrollWidth,w:innerWidth,dock:view.top,pads};
    }""", {'turn':turn,'term':term})
    assert rects['y']==0 and rects['w']==rects['ww'],rects
    for area in rects['pads']:
        assert 0<=area['top']<area['bottom']<=rects['dock']+1,rects
        if ('action' in area['s']):
            assert area['hit'] and min(area['height'],area['width'])>=44,area
        if area['s'].endswith('term'):
            assert area['hit'] and area['font']>=16,area
    return rects['pads'][0]['top']


def sentence_visibility(page):
    metrics=page.evaluate("""()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const bank=box('.ccq-spellBank'), cast=box('[data-battle-action=cast]'), back=box('.ccq-turn [data-battle-action=cancel]');
      const tokens=[...document.querySelectorAll('.ccq-token')];
      const fullyVisible=tokens.filter(e=>{
        const r=e.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return r.top>=bank.top-1 && r.bottom<=bank.bottom+1 && e.contains(hit);
      });
      return {height:bank.height,visible:fullyVisible.length,total:tokens.length,rows:new Set(fullyVisible.map(e=>e.offsetTop)).size,
        scrollY,cast:cast.bottom,back:back.top,vh:innerHeight,ww:document.documentElement.scrollWidth,w:innerWidth};
    }""")
    assert metrics['height'] >= (170 if metrics['w']>metrics['vh'] else 300), metrics
    assert metrics['rows']>=3 or metrics['visible']==metrics['total'], metrics
    assert metrics['scrollY']==0 and metrics['ww']==metrics['w'] and metrics['cast']<=metrics['vh'] and metrics['back']>=0, metrics
    print('WORD BANK',metrics,flush=True)


def play(browser,url,w,h):
    phone = w<900
    page=browser.new_page(viewport=dict(width=w,height=h),has_touch=phone,is_mobile=phone,locale='zh-CN')
    page.set_default_timeout(9000)
    page.add_init_script("localStorage.setItem('chaici-intro-pv-v1','1')")
    press = (lambda el:el.tap()) if phone else (lambda el:el.click())
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(url,wait_until='domcontentloaded')
    press(page.locator('#newGame'))
    press(page.locator('[data-job="0"]'))
    press(page.locator('#deploy'))
    page.locator('#pack').press('Enter')
    page.wait_for_function("!opening && draw.length===5 && !$('reader').hidden")
    press(page.locator('#battleFromReader'))
    act(page,'play','read').wait_for()
    run=lambda:page.evaluate(RUN)
    snap=lambda label: SHOTS and page.screenshot(path=str(Path(SHOTS)/f'{w}-{label}.png'))
    if phone and h > w:
        snapshot=run()
        check_portrait_hand(page)
        assert run()==snapshot
    elif phone:
        before=measure(page,True,True)
        strip=page.locator('.ccq-hand')
        hand=run()['hand'][:]
        swipe(page,strip,-108)
        page.wait_for_function("document.querySelector('.ccq-hand').scrollLeft>20")
        assert measure(page,True)==before and run()['hand']==hand
        swipe(page,strip,190)
        page.wait_for_function("document.querySelector('.ccq-hand').scrollLeft<5")
    else:
        assert page.locator('.ccq-body').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length") == 2
        assert page.locator('.ccq-hand').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length") == 3
    if phone and h > w:
        locations=page.evaluate('''()=>{
          const box=s=>document.querySelector(s).getBoundingClientRect();
          const a=box('.ccq-player'), f=box('.ccq-field'), e=box('.ccq-enemy .ccq-life'), card=box('.ccq-hand .ccq-word'),
          hud=box('.ccq-enemy'), stage=box('.ccq-arena'), text=document.querySelector('.ccq-phoneCardMeta').innerText;
          return {hero:a.bottom,field:f.top,enemy:e.left,mid:(stage.left+stage.right)/2,hw:card.width,hh:card.height,text};
        }''')
        assert locations['hero'] <= locations['field'] and locations['enemy'] >= locations['mid'], locations
        assert locations['hw'] > locations['hh']*1.4 and len(locations['text']) >= 3, locations
        print('PORTRAIT HUD', locations, flush=True)
    snap('hand')

    def choose_answer(key):
        press(act(page,'play',key))
        question=run()
        q=question['question']
        assert q['key']==key and page.locator('.ccq-prompt').is_visible()
        if phone: measure(page)
        press(act(page,'answer',q['options'].index(question['_cards'][key]['meaning'])))
        assert run()['lastAnswer']['correct']
        if phone: measure(page,True)

    choose_answer('read')
    assert page.locator('.ccq-arena').get_attribute('data-action')=='hit'
    assert page.locator('.ccq-arena .ccq-burst').count()==1
    snap('hit')
    press(act(page,'signature'))
    assert run()['signatureUsed']
    if phone: measure(page,True)
    choose_answer('books')
    assert run()['ultimateReady']
    press(act(page,'ultimate'))
    if phone: sentence_visibility(page)
    # Browse to the final word, choose it, undo it, and reopen without altering the run.
    last=page.locator('.ccq-spellBank .ccq-token').last
    last.scroll_into_view_if_needed()
    press(last)
    press(act(page,'undo'))
    saved_before_cancel=run()
    press(act(page,'cancel'))
    assert run()==saved_before_cancel
    if phone: measure(page,True)
    press(act(page,'ultimate'))
    if phone: sentence_visibility(page)
    for word in ('I','read','books'):
        press(act(page,'token',word))
        if phone: sentence_visibility(page)
    assert act(page,'cast').is_enabled()
    snap('sentence')
    press(act(page,'cast'))
    assert run()['ultimateUsed'] and page.locator('.ccq-arena').get_attribute('data-action')=='spell'
    if phone: measure(page,True)
    assert page.locator('.ccq-arena .ccq-field .nova,.ccq-arena .ccq-field .ccq-damage').count()>0
    prev=run()['turn']
    press(act(page,'endTurn'))
    assert run()['turn']==prev+1 and page.locator('.ccq-arena').get_attribute('data-enemy-motion')
    if phone: measure(page,True)
    snap('enemy')
    # Current save must survive going back to the title and re-entering.
    saved=run()
    page.reload(wait_until='domcontentloaded')
    press(page.locator('#loadGame'))
    press(page.locator('#resume'))
    assert run()==saved
    if phone:measure(page,True)
    assert not errors,errors
    print('PASS',w,h,'initial hand, swipe, answers, signature, ultimate, enemy motion, save',flush=True)
    page.close()


if __name__=='__main__':
    with local_page(ROOT/'docs') as url,sync_playwright() as pw:
        browser=launch(pw)
        try:
            for dims in SIZES: play(browser,url,*dims)
        finally:
            browser.close()
