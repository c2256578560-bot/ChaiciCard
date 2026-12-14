"""Exercise the persistent fourth tab using the real entry point with throwaway saves."""
from pathlib import Path
from entry import skip_prologue
from smoke import launch,local_page,sync_playwright,width

with local_page(Path(__file__).resolve().parents[1]/'docs') as url,sync_playwright() as pw:
 b=launch(pw)
 for w,h in [(320,568),(390,844),(1280,800)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,locale='zh-CN',reduced_motion='reduce')
  p=ctx.new_page()
  p.set_default_timeout(15000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  click=p.click;js=p.evaluate
  run=lambda:js('readProfile().towerRun')
  click('#trophies')
  assert not p.is_visible('#dock') and not p.is_visible('#heroNav')
  p.locator('[data-award]').first.click()
  assert not p.is_visible('.aw-go')
  click('.aw-close');click('.brand')
  click('#newGame');click('[data-job="0"]');click('#deploy')
  skip_prologue(p)
  click('#personalNav')
  width(p,'empty personal')
  assert '博识者' in p.inner_text('#phHero') and p.is_visible('#phLock')
  assert p.locator('#phGear [data-ph-slot]:disabled').count()==2
  assert not p.is_enabled('[data-ph-equip=guard]')
  assert js('[0,1,2].map(i=>Heroes.stats(i).power)')==[1,1,1]
  assert js('readProfile().towerHeroId')==0
  p.screenshot(path='/tmp/ph-empty-%d.png'%w,full_page=True)
  click('#phTrain')
  assert p.is_visible('#pack')
  p.locator('#pack').press('Enter')
  p.wait_for_function("!opening && !$('result').hidden")
  click('#personalNav');click('#phShop')
  assert p.is_visible('#tmSupply')
  click('#tmBuy-guard')
  p.wait_for_function("readProfile().towerItems?.guard===1")
  click('#personalNav');click('[data-ph-equip=guard]')
  p.wait_for_function("readProfile().towerBelt?.[0]==='guard'")
  assert run()==None and js('readProfile().towerItems?.guard===1 && balance()===0')
  click('#battleNav')
  assert run()['heroId']==0 and run()['belt']==['guard',None]
  click('[data-battle-action=useItem][data-value=guard]')
  assert run()['spentSlots']==[0]
  click('#personalNav')
  assert not p.is_enabled('[data-ph-slot="0"]')
  assert '本层已用' in p.inner_text('[data-ph-slot="0"]')
  assert js('readProfile().towerItems.guard===0')
  click('#phTry')
  assert not p.locator('#careers [data-class]').count()
  click('#closeJobs')
  click('#battleNav')
  p.locator('[data-battle-action=play]').first.click()
  pending=run()
  click('#personalNav')
  assert '答完' in p.inner_text('#phGear')
  assert not p.locator('#phGear [data-ph-equip]:enabled').count()
  p.reload();click('#loadGame');click('#resume')
  assert pending==run()
  # A prior installation stored its role in a separate key only.
  js("""()=>{
   const f=readProfile();delete f.towerHeroId;delete f.towerRun.heroId;
   f.towerItems={spark:2,potion:3,guard:0};
   localStorage.setItem('chaici-active-hero-v1','1');localStorage.setItem(clubKey,JSON.stringify(f))
  }""")
  p.reload();click('#loadGame');click('#resume')
  assert js("Heroes.stats().id===1") and run()['question']==pending['question']
  i=js("()=>{const s=readProfile().towerRun;return s.question.options.indexOf(s._cards[s.question.key].meaning)}")
  click('[data-battle-action="answer"][data-value="%d"]'%i)
  assert run()['heroId']==1
  click('#personalNav')
  click('[data-ph-equip=spark]')
  p.wait_for_function("readProfile().towerRun.belt[1]==='spark'")
  assert run()['spentSlots']==[0] and js('profile.towerItems.spark===2')
  assert not p.is_enabled('[data-ph-equip=potion]')
  click('[data-ph-slot="1"]')
  p.wait_for_function("!readProfile().towerRun.belt[1]")
  click('[data-ph-equip=potion]')
  p.wait_for_function("readProfile().towerRun.belt[1]==='potion'")
  width(p,'filled personal')
  p.screenshot(path='/tmp/ph-filled-%d.png'%w,full_page=True)
  click('#battleNav')
  assert p.locator('[data-battle-action=useItem][data-value=potion]').count()==1
  click('.brand');click('#newGame');click('[data-job="2"]');click('#deploy')
  before=run();click('#cancelNew')
  assert js("Heroes.stats().id===1") and run()==before
  click('#deploy');click('#confirmNew')
  assert run()['heroId']==2 and run()['belt']==['guard','potion'] and run()['spentSlots']==[]
  # Train a single new word using a prepared nine-word checkpoint. No duplicate
  # XP ledger; the existing spelling log must level the hero once and persist.
  js("""()=>{
    const ks=words.slice(0,10).map(w=>w.key);
    const f=readProfile();f.towerRun=null;f.towerHeroId=0;delete f.lastReceipt;
    localStorage.setItem(storageKey,JSON.stringify(ks));
    localStorage.setItem(learnedKey,JSON.stringify(ks.slice(0,9)));
    localStorage.setItem(clubKey,JSON.stringify(f))
  }""")
  p.reload();click('#loadGame');click('#resume');click('#personalNav')
  assert js("Heroes.stats().level===1")
  click('#phTrain')
  p.fill('#quizAnswer',js('words[9].word'))
  click('#quizCheck');click('#quizClose')
  p.wait_for_function("$('phHero').textContent.includes('Lv.2')")
  assert js("learned.size===10 && Heroes.stats().level===2")
  p.reload();click('#loadGame');click('#resume');click('#personalNav')
  assert js("Heroes.stats().level===2 && Heroes.stats().id===0")
  assert not errors,errors
  print('PASS',w,'career lock, legacy question, equip/consume, restart and spelling growth',flush=True)
  ctx.close()
 b.close()
