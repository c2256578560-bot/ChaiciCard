"""Capture real ChaiciCard controls and battles with a clean local profile."""
import os,sys,json,time,threading,functools,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root/'docs'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as browser_engine:
    browser=browser_engine.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    ctx=browser.new_context(viewport={'width':1280,'height':720},record_video_dir=str(out/'raw'),record_video_size={'width':1024,'height':576})
    pre=time.monotonic()
    page=ctx.new_page();page.set_default_timeout(9000)
    base=time.monotonic()
    page.add_init_script("localStorage.setItem('chaici-intro-pv-v1','1')")
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{srv.server_port}/')
    log={}
    def wait(s):page.wait_for_timeout(round(s*1000))
    def begin(key):log[key]=[time.monotonic()-base];print('→',key,flush=True)
    def end(key):
        log[key].append(time.monotonic()-base)
        (out/'partial.json').write_text(json.dumps(log),encoding='utf-8')
    def see(css):return page.locator(css).first.is_visible()
    def click(css):
        # Dispatch the normal HTML button action without waiting for unrelated
        # CSS animation settle time; the video still records genuine game states.
        loc=page.locator(css).first
        loc.evaluate("(el)=>{if(el.disabled)throw Error('Disabled '+el.outerHTML);el.click()}")

    def state():return page.evaluate('readProfile().towerRun')
    def action(name,value=None):
        return f'[data-battle-action="{name}"]'+(f'[data-value="{value}"]' if value is not None else '')
    def answer(key,delay=.18):
        click(action('play',key));wait(delay)
        ix=page.evaluate('(key)=>{const s=readProfile().towerRun;return s.question.options.indexOf(s._cards[key].meaning)}',key)
        assert ix>=0
        click(action('answer',ix));wait(delay)
    def mark(name,job):
        begin(name);job();end(name)
    def play_spell(pace=.08,short=False):
        click(action('ultimate'));wait(pace)
        s=state()
        bank=page.evaluate('s=>ChaiciTowerSentence.bank({entries:s.entries,correctKeys:s.correctKeys})',s)
        wanted='I read books'.split() if short else 'I can read books and I can learn English'.split()
        if not all(w in (bank['words']+bank['helpers']) for w in wanted):
            wanted=max((x for x in bank['examples'] if x),key=lambda ex:ex['damage'])['tokens']
        for word in wanted: click(action('token',word));wait(pace)
        click(action('cast'))
    def original_card():
        wait(.35);lock=page.locator('#pack .foil-head').first
        box=lock.bounding_box();x=box['x']+box['width']*.15;y=box['y']+box['height']*.50
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+.78*box['width'],y,steps=25);page.mouse.up()
        page.wait_for_function("!opening && draw.length===5",timeout=8000)
    begin('title');wait(3.4);end('title')
    click('#newGame')
    begin('careers')
    for i in (0,1,2):
        click(f'[data-job="{i}"]');wait(1.45)
    click('[data-job="0"]');wait(.85);end('careers')
    click('#deploy')
    if see('[data-lore-skip]'):click('[data-lore-skip]')
    begin('pack');original_card();wait(.9);click('#nextCard');wait(.75);click('#nextCard');wait(.75);end('pack')
    click('#battleFromReader')
    begin('quiz');wait(.65);answer('read',.91);wait(1.5);end('quiz')
    begin('react');wait(.4);click(action('signature'));wait(1.15);answer('books',.60);wait(1.65);end('react')
    assert state()['lastReaction']['id']=='forge'
    begin('spell');play_spell(.24);wait(2);end('spell')
    assert state()['phase']=='victory'
    begin('route')
    page.locator('.spireAtlas').scroll_into_view_if_needed();wait(.65)
    routes=page.locator('.saCard')
    if routes.count()>1:routes.nth(1).click();wait(.6);routes.first.click()
    wait(1.45);end('route')
    def fight():
        result=page.evaluate("""()=>{
          const click=(kind,value)=>{const btn=[...document.querySelectorAll('[data-battle-action="'+kind+'"]')].find(b=>!b.disabled&&(value===undefined||b.dataset.value===String(value)));
            if(!btn)throw Error(kind+':'+value);btn.click()};
          document.body.classList.add('quiet');
          try {
            for(let i=0;i<48;i++){
              const s=readProfile().towerRun;
              if(['victory','complete','defeat'].includes(s.phase))return s.phase;
              if(s.phase==='question'){const key=s.question.key;click('answer',s.question.options.indexOf(s._cards[key].meaning));continue;}
              if(s.ultimateReady){click('ultimate');const opts={entries:s.entries,correctKeys:s.correctKeys},bank=ChaiciTowerSentence.bank(opts);
                const best=bank.examples.filter(Boolean).sort((a,b)=>b.damage-a.damage)[0];
                if(best){best.tokens.forEach(w=>click('token',w));click('cast');continue;}
                click('cancel');}
              const cards=s.hand.filter(c=>c.cost<=s.player.energy);
              cards.sort((a,b)=>b.damage+b.block*.65+b.refund*4-a.damage-a.block*.65-a.refund*4);
              if(cards.length)click('play',cards[0].key);else click('endTurn');
            }
            return 'limit';
          } finally {document.body.classList.remove('quiet');}
        }""")
        assert result in ('victory','complete'),result
    def travel():
        choices=page.locator('.saCard')
        for kind in ('rest','shop','event','fight','boss','elite'):
            choice=choices.filter(has=page.locator('.saBadge',has_text={'rest':'休整','shop':'商店','event':'奇遇','fight':'遭遇','boss':'首领','elite':'精英'}[kind]))
            if choice.count():choice.first.click();break
        click('[data-sa-go]')
    # Use actual market and inventory, with earnings from the first encounter.
    begin('gear')
    click('#personalNav');click('#phShop')
    click('#tmBuy-guard');wait(.65)
    click('#personalNav')
    click('#phGear [data-ph-equip=guard]');wait(.5)
    page.locator('#phGear').scroll_into_view_if_needed();wait(1.25)
    end('gear')
    click('#battleNav')
    for _ in range(15):
        s=state()
        if s['stage']==8:break
        if s['phase'] in ('stop','victory'):travel()
        else:fight()
    assert state()['stage']==8
    begin('boss');wait(.4)
    fightran=0
    while state()['phase']=='turn' and fightran<3:
        s=state()
        if s['ultimateReady']:
            play_spell(.11);break
        cs=[c for c in s['hand'] if c['cost']<=s['player']['energy']]
        if cs:answer(max(cs,key=lambda x:x['damage']+x['block']*.5)['key'],.42)
        else:click(action('endTurn'));wait(.45)
        fightran+=1
    wait(1.15);end('boss')
    if state()['phase']=='turn':fight()
    begin('review')
    if see('[data-lore-prompt="8"]'):
        click('[data-lore-prompt="8"]');wait(.84);click('[data-lore-close]')
    click('#studyNav');wait(1.4);end('review')
    assert not errors,errors
    path=page.video.path()
    ctx.close();browser.close()
    (out/'capture.json').write_text(json.dumps({'source':str(path),'cuts':log,'chromePageSetup':base-pre},indent=2),encoding='utf-8')
    print('Authentic gameplay capture',path,log,flush=True)
srv.shutdown()
