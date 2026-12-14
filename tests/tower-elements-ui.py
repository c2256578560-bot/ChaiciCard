"""Verify random floors, item management, quota and class matrix in disposable saves."""
from pathlib import Path
from entry import enter_game
from smoke import launch,local_page,sync_playwright,width

with local_page(Path(__file__).resolve().parents[1]/'docs') as url,sync_playwright() as pw:
 b=launch(pw)
 for w,h in [(320,640),(390,844),(1280,900)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=True)
  p.set_default_timeout(5500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  enter_game(p)
  assert p.evaluate("""async()=>{
   const opened=[];
   for(let i=0;i<6;i++)opened.push(!!(await reservePack()));
   return [opened,remaining(),paidToday(),paidLimit]
  }""")==[[True]*5+[False],0,0,50]
  p.reload()
  enter_game(p)
  assert p.evaluate('remaining()')==0
  p.evaluate("""()=>{
   localStorage.setItem(storageKey,JSON.stringify(words.map(w=>w.key)));
   localStorage.setItem(clubKey,JSON.stringify({...profile,towerItems:{spark:2,potion:1,guard:3}}))
  }""")
  p.reload()
  enter_game(p)
  run=lambda:p.evaluate('readProfile().towerRun')
  first=run()
  assert first['randomPool'] and len(first['entries'])==15 and len(first['hand'])==5
  assert not p.locator('.ccq-element,[data-battle-action=deck]').count()
  p.locator('.ccq-reactionGuide summary').last.click()
  assert p.locator('.ccq-matrix [data-count]').count()==42
  assert not p.locator('.ccq-matrix [data-count="0"]').count()
  width(p,'all paths and elements')
  p.click('.ccq-top [data-battle-action=bag]')
  p.click('[data-battle-action=equip][data-value=guard]')
  p.click('[data-battle-action=equip][data-value=spark]')
  assert p.locator('[data-battle-action=equip][data-value=potion]').is_disabled()
  p.click('[data-battle-action=unequip][data-value="0"]')
  p.click('[data-battle-action=equip][data-value=potion]')
  assert p.evaluate('readProfile().towerItems')=={'guard':3,'spark':2,'potion':1}
  p.click('.ccq-loadout .ccq-reset')
  assert p.locator('[data-battle-action=useItem][data-value=potion]').is_disabled()
  p.click('[data-battle-action=useItem][data-value=spark]')
  p.reload()
  enter_game(p)
  assert run()['belt']==['potion','spark'] and run()['spentSlots']==[1]
  assert run()['hand']==first['hand'] and run()['player']['energy']==4
  assert p.evaluate('readProfile().towerItems.spark')==1
  assert p.locator('[data-battle-action=useItem][data-value=spark]').is_disabled()
  p.click('.ccq-top [data-battle-action=bag]')
  assert p.locator('[data-battle-action=unequip][data-value="1"]').is_disabled()
  p.click('.ccq-loadout .ccq-primary')
  assert p.is_visible('#tmSupply')
  p.click('#battleNav')
  p.locator('[data-battle-action=play]').first.click()
  pending=run();p.reload()
  enter_game(p)
  assert run()==pending
  p.click('#heroNav')
  p.click('#demoSpell')
  p.locator('canvas.nova').wait_for()
  assert p.evaluate("document.querySelector('canvas.nova').width")>0
  p.wait_for_timeout(2050)
  assert not p.locator('canvas.nova').count() and run()==pending
  assert not errors,errors
  print('PASS',w,'quota, 42 combinations, item inventory, pending quiz, ultimate preview',flush=True)
  p.close()
 b.close()
