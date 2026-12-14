"""Mobile integration QA of the actual static project in isolated Chromium.
CHROMIUM_BIN=/path/to/chromium python tests/spire-mobile.py
Optional SPIRE_ROOT=/checkout, SPIRE_SHOTS=/tmp/qa. No live URL or user store.
First fight and branch are touch-driven. The long run uses in-page button clicks
with deterministic correct answers for speed, not a claim of human balance.
"""
import json, os
from pathlib import Path
from urllib.parse import urlsplit
from entry import skip_prologue
from smoke import launch, local_page, sync_playwright, tear
ROOT=Path(os.getenv('SPIRE_ROOT',Path(__file__).resolve().parents[1])).resolve()
SHOTS=os.getenv('SPIRE_SHOTS')

def fresh(browser,url,w):
    p=browser.new_page(viewport={'width':w,'height':640 if w==320 else 844},
                       has_touch=True,is_mobile=True,reduced_motion='reduce',locale='zh-CN')
    p.set_default_timeout(6500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    p.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).netloc==urlsplit(url).netloc else r.abort())
    p.goto(url)
    assert p.locator('#newGame').is_visible(),errors
    return p,errors

def snap(p,name):
    dims=p.evaluate('() => [document.documentElement.scrollWidth,innerWidth]')
    assert dims[0]<=dims[1]+1,(name,dims)
    if SHOTS:
        p.screenshot(path=str(Path(SHOTS)/f'{dims[1]}-{name}.png'),full_page=True)

def state(p):
    return p.evaluate('''() => {const pr=readProfile();return {run:pr.towerRun, hero:Heroes.stats().id,
      gold:balance(),wallet:pr.towerGold||0,free:remaining(),cards:[...collection],gear:pr.towerItems||{},
      career:pr.towerCareer||{},seen:pr.towerBestiary||{}}}''')

def resume(p):
    p.reload()
    p.tap('#loadGame')
    p.tap('#resume')
    p.wait_for_selector('#battle:visible')

def equal_on_reload(p,label):
    s=state(p)
    resume(p)
    after=state(p)
    assert after==s,(label,[key for key in s if after[key]!=s[key]])
    return after

def button(verb,value=None):
    selector=f'#battle [data-battle-action="{verb}"]'
    return selector+(f'[data-value="{value}"]' if value is not None else '')

def answer(p):
    s=state(p)['run'];q=s['question']
    p.tap(button('answer',q['options'].index(s['_cards'][q['key']]['meaning'])))

def legacy(browser,url):
    for fixture in ['tower-legacy-pending','tower-elemental-before-reactions']:
        p,errors=fresh(browser,url,320)
        data=json.loads((ROOT/'tests'/'fixtures'/(fixture+'.json')).read_text('utf8'))
        old=data['towerRun']
        data['towerCareer']={'kills':3,'correct':12,'coins':88}
        p.evaluate("""d=>{
            localStorage.setItem(storageKey,JSON.stringify(d.towerRun.entries.map(e=>e.key)));
            localStorage.setItem('chaici-active-hero-v1','2');
            localStorage.setItem(clubKey,JSON.stringify(d))
        }""",data)
        p.reload()
        prior=state(p)
        p.tap('#loadGame')
        assert '旧三场' in p.inner_text('#titleBody')
        p.tap('#resume')
        p.wait_for_selector('#battle:visible')
        a=equal_on_reload(p,fixture)
        assert a['hero']==2 and a['run']['heroId']==2
        assert a['run']['stage']==1 and a['run']['stages']==40 and a['run']['phase']=='turn'
        assert not a['run']['question'] and a['run']['spire']['history']
        assert not p.locator('.ccq-prompt').count()
        assert a['gear']==data['towerItems'] and a['wallet']==data['towerGold']
        assert a['gold']==prior['gold']  # net wallet includes prior purchases and migration refunds
        assert a['career']==data['towerCareer'] and a['free']==prior['free']
        assert set(a['cards'])==set(e['key'] for e in old['entries'])
        assert p.evaluate("readProfile().towerLegacyArchive.question")==old['question']
        p.tap('#personalNav')
        assert '圣词誓者' in p.inner_text('#phHero')
        p.tap('#battleNav')
        p.tap(button('play',a['run']['hand'][0]['key']))
        answer(p)
        v=equal_on_reload(p,'new tutorial checkpoint')
        assert v['run']['stats']['correct']==1 and v['career']['correct']==13
        assert v['hero']==2 and v['run']['spire']==a['run']['spire']
        assert p.evaluate("readProfile().towerLegacyArchive.question")==old['question']
        assert not errors,errors
        print('PASS',fixture,'old run archived / assets and career preserved / new chapter / answer + reload',flush=True)
        p.close()

def opening(browser,url,w):
    p,errors=fresh(browser,url,w)
    p.tap('#newGame')
    p.tap('[data-job="0"]')
    assert 'Lv.2 解锁' not in p.inner_text('#titleBody')
    p.tap('#deploy')
    skip_prologue(p)
    assert p.evaluate('Heroes.stats().power')==1
    tear(p,.82)
    p.wait_for_function("!opening && draw.length===5 && !$('reader').hidden")
    # Simulate reading / scrolling the revealed card. A synthetic tap <100ms
    # after finishing the foil drag can be suppressed as the end of a gesture
    # by Chromium (touchend, no click). Tap once after the reader settles.
    p.locator('#battleFromReader').scroll_into_view_if_needed()
    p.wait_for_timeout(350)
    p.tap('#battleFromReader')
    p.wait_for_selector('#battle:visible')
    fresh_state=state(p)
    assert set(['read','learn','books','english'])<=set(fresh_state['cards'])
    assert fresh_state['free']==4 and fresh_state['gold']==10
    assert fresh_state['run']['stages']==40 and fresh_state['run']['heroId']==0
    assert p.locator('#dock button:visible').count()==4
    assert p.locator('.ccq-lesson[data-step="1"]').is_visible()
    snap(p,'first')
    p.tap('.ccq-inspect')
    assert p.locator('.ccq-handSheet .ccq-inspectCard').count()==5
    snap(p,'details')
    p.tap('.ccq-sheetClose')
    p.tap(button('atlas'))
    assert p.locator('.spireAtlas[data-readonly=true]').is_visible()
    assert not p.locator('[data-sa-go]').count()
    p.tap(button('atlas'))
    p.tap(button('codex'))
    assert p.locator('.ccq-spireCodex').is_visible() and p.locator('.ccq-codexCard').count()>=20
    assert '墨滴怪' in p.inner_text('.ccq-spireCodex')
    snap(p,'codex')
    p.locator('.ccq-spireCodex button').first.tap()
    p.tap('#heroNav')
    assert not p.locator('#jobBody [data-class]').count()
    assert '切换为' not in p.inner_text('#jobBody')
    p.tap('#closeJobs')
    p.tap('#personalNav')
    assert '博识者' in p.inner_text('#phHero') and p.locator('#phLock').is_visible()
    snap(p,'personal')
    p.tap('#phShop')
    p.tap('#tmBuy-guard')
    p.wait_for_function('readProfile().towerItems?.guard===1')
    p.tap('#personalNav')
    p.tap('#phGear [data-ph-equip=guard]')
    p.wait_for_function("readProfile().towerRun.belt.includes('guard')")
    p.tap('#battleNav')
    equipped=equal_on_reload(p,'equipped')
    assert equipped['gold']==0 and equipped['gear']['guard']==1
    p.tap(button('useItem','guard'))
    assert state(p)['gear'].get('guard',0)==0
    assert state(p)['run']['player']['block']>=12
    p.tap(button('play','read'))
    pending=equal_on_reload(p,'pending quiz')
    assert pending['run']['question']['key']=='read'
    p.tap('#personalNav')
    assert not p.locator('#personal [data-class]').count()
    p.tap('#battleNav')
    assert state(p)==pending
    answer(p)
    assert p.locator('.ccq-lesson[data-step="2"]').is_visible()
    p.tap(button('play','books'))
    answer(p)
    combo=state(p)['run']
    assert combo['lastReaction']['label']=='熔铸' and combo['stats']['combos']==1
    assert combo['enemy']['hp']==20,('Lv.1 scholar +1 on successful combo',combo['enemy'])
    assert p.locator('.ccq-lesson[data-step="3"]').is_visible()
    snap(p,'combo')
    p.tap(button('ultimate'))
    for token in 'I can read books and I can learn English'.split():
        p.tap(button('token',token))
    assert '32' in p.inner_text(button('cast'))
    p.tap(button('cast'))
    v=equal_on_reload(p,'victory')
    assert v['run']['phase']=='victory' and v['run']['stats']['ultimates']==1
    assert v['gold']==v['run']['stats']['coins'] and v['seen']['slime']==1
    snap(p,'branch')
    cards=p.locator('.saCard[data-sa-choice]')
    assert cards.count()>1
    target=cards.last
    selected=target.get_attribute('data-sa-choice')
    target.tap()
    assert target.get_attribute('aria-pressed')=='true'
    assert state(p)==v,('preview not commit',selected)
    p.tap('[data-sa-go]')
    next_state=equal_on_reload(p,'branch committed')
    assert next_state['run']['stage']==2 and next_state['run']['spire']['history'][-1]==selected
    assert next_state['gold']==next_state['run']['stats']['coins']
    assert not p.locator('.ccq-lesson').count()
    snap(p,'next')
    assert not errors,errors
    print('PASS',w,'touch opening, career lock, profile purchase/equip/use, reaction, spell, preview/commit, reload',flush=True)
    return p,errors

# No snapshots injected here. Click the application's active controls, including the
# route preview and confirmation. A bounded batch allows checkpoints between zones.
STEP="""() => {
 const requireOK=(ok,msg)=>{if(!ok)throw Error(msg)};
 const tap=(sel)=>{const n=document.querySelector(sel);requireOK(n&&!n.disabled&&n.getClientRects().length,'Missing or disabled '+sel);n.click()};
 const use=(action,value)=>tap('#battle [data-battle-action="'+action+'"]'+(value==null?'':'[data-value="'+CSS.escape(String(value))+'"]'));
 const run=()=>readProfile().towerRun;
 const s=run();
 const floor=s.stage;
 const boss=!!s.enemy.boss;
 const health=s.enemy.maxHp;
 const before=s.stats.coins;
 for(let i=0;i<150;i++){
  const r=run();
  if(['complete','defeat','victory','stop'].includes(r.phase))break;
  if(r.phase==='question'){
   const idx=r.question.options.indexOf(r._cards[r.question.key].meaning);
   use('answer',idx);
  }else if(r.ultimateReady){
   use('ultimate');
   const txt='I can read books and I can learn English';
   if(r.stage>3)requireOK(!document.querySelector('.ccq-examples')?.innerText.includes(txt),'No free complete answer after intro');
   for(const t of txt.split(' '))use('token',t);
   use('cast');
  }else if(r.hand.length&&r.player.energy){
   const score=card=>({read:4,books:3,learn:2,english:1}[card.key]||0);
   use('play',[...r.hand].sort((a,b)=>score(b)-score(a))[0].key);
  }else use('endTurn');
 }
 const v=run();
 requireOK(v.phase!=='defeat' && v.phase!=='turn','Bad phase '+v.phase+' on '+floor);
 if(['victory','stop'].includes(v.phase)){
  const all=[...document.querySelectorAll('.saCard[data-sa-choice]')];
  const score=n=>({elite:0,rest:5,event:4,shop:3,fight:1,boss:1}[n.dataset.kind]);
  const target=all.sort((a,b)=>score(b)-score(a))[0];
  requireOK(target,'No next node at '+floor);
  const id=target.dataset.saChoice;
  target.click();
  const preview=document.querySelector('.saDetailTitle')?.innerText;
  tap('[data-sa-go]');
  const after=run();
  requireOK(after.stage===floor+1&&after.spire.history.at(-1)===id,'Bad route '+floor);
  if(after.phase==='turn'){
   const hp=after.enemies?.reduce((n,e)=>n+e.maxHp,0)??after.enemy.maxHp;
   requireOK(preview.includes(hp+' 生命'),'Preview mismatch '+preview+' vs '+hp);
  }
 }
 const next=readProfile();
 requireOK(next.towerGold===next.towerRun.stats.coins && next.towerCareer.coins===next.towerGold,'Gold mismatch '+floor);
 requireOK(next.towerCareer.kills===next.towerRun.stats.kills+(next.towerRun.stats.groupKills||0),'Kill mismatch '+floor);
 requireOK(next.towerRun.heroId===0,'Changed class');
 return {floor,boss,health,phase:v.phase,after:next.towerRun.phase,earned:v.stats.coins-before};
}"""
def finish(p,errors):
    cleared_bosses=[];stops=0; checked_stop=False
    for floor in range(2,41):
        result=p.evaluate(STEP)
        assert result['floor']==floor,result
        if result['phase']=='stop':
            stops+=1
        elif result['boss']:
            cleared_bosses.append(floor)
            snap(p,'boss-'+str(floor))
        if result['after']=='stop' and not checked_stop:
            equal_on_reload(p,'noncombat node')
            snap(p,'stop')
            checked_stop=True
        if floor in (7,8,24,39,40):
            equal_on_reload(p,'chapter/finish '+str(floor))
    final=state(p)
    assert cleared_bosses==[8,16,24,32,40],cleared_bosses
    assert final['run']['phase']=='complete' and final['career']['wins']==1
    assert final['run']['stats']['kills']+stops==40 and stops>0
    assert sum(final['seen'].values())==final['run']['stats']['kills']+final['run']['stats'].get('groupKills',0)
    assert not errors,errors
    print('PASS 40 floors',cleared_bosses,stops,'noncombat nodes',final['wallet'],'gold',flush=True)

def restart(p,errors):
    before=state(p)
    p.tap('.brand')
    p.tap('#prefs')
    p.tap('#restart')
    p.tap('[data-job="1"]')
    p.tap('#deploy')
    p.tap('#cancelNew')
    assert state(p)==before
    p.tap('#deploy')
    p.tap('#confirmNew')
    after=state(p)
    assert after['hero']==1 and after['run']['heroId']==1 and after['run']['stage']==1
    assert not p.locator('.ccq-lesson').count()
    for k in ['free','gold','gear','cards','seen','career']:
        assert before[k]==after[k],k
    assert not errors,errors
    print('PASS cancel unchanged and confirmed restart keeps rewards, collection and quota',flush=True)

if __name__=='__main__':
    with local_page(ROOT/'docs') as url,sync_playwright() as pw:
        browser=launch(pw)
        legacy(browser,url)
        if not os.getenv('SPIRE_ONLY_OLD'):
            for w in (320,390):
                page,errors=opening(browser,url,w)
                if w==390:
                    finish(page,errors)
                restart(page,errors)
                page.close()
        browser.close()
