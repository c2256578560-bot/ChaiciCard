"""Check navigation, profile-derived levels, every motion and real combat in isolated saves."""
from pathlib import Path
from entry import enter_game, skip_prologue
from smoke import local_page,launch,sync_playwright
with local_page(Path(__file__).resolve().parents[1]/'docs') as url,sync_playwright() as pw:
 browser=launch(pw)
 for w,h in [(320,640),(390,844),(1280,900)]:
  a=browser.new_page(viewport={'width':w,'height':h},has_touch=True)
  a.set_default_timeout(4500)
  errors=[]
  a.on('pageerror',lambda e:errors.append(str(e)))
  a.goto(url)
  skip_prologue(a)
  a.click('#newGame')
  a.click('[data-job="2"]')
  a.click('#deploy')
  skip_prologue(a)
  a.click('#battleNav')
  assert not a.locator('a[href*="watch"],video').count()
  assert a.locator('#dock button').count()==4
  a.click('#heroNav')
  assert a.evaluate('Heroes.stats().level')==1
  assert a.evaluate('Heroes.stats().power')==1
  assert not a.locator('#careers [data-class]').count()
  assert '切换' not in a.inner_text('#careers')
  assert a.evaluate('document.documentElement.scrollWidth<=innerWidth')
  a.click('#chooseJob')
  a.reload()
  enter_game(a)
  assert a.evaluate('Heroes.stats().id')==2
  a.click('#heroNav')
  assert a.evaluate("""()=>{let n=0; for(const p of ChaiciBattleCore.paths)for(const e of ChaiciBattleCore.elements){
  $('showPath').value=p.id;$('showElement').value=e.id;$('tryAction').click();
  const rig=document.querySelector('.demo .heroRig');
  if(rig.dataset.path===p.id&&rig.dataset.element===e.id&&document.querySelector('.demo .impact')&&rig.getAnimations().length)n++;
  }return n}""")==42
  a.click('#closeJobs')
  a.click('#homeNav')
  assert a.evaluate("document.querySelector('#pack').getBoundingClientRect().bottom < document.querySelector('.open-actions').getBoundingClientRect().top")
  for tab in ['album','market','study','wrong','goal','battle','awards','battle']:
   a.click('#'+tab+'Nav')
   assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'),tab
  a.evaluate("""()=>{
   const keys=words.slice(0,10).map(w=>w.key);
   localStorage.setItem(storageKey,JSON.stringify(keys));
   localStorage.setItem(learnedKey,JSON.stringify(keys));
   localStorage.setItem(clubKey,JSON.stringify({...profile,days:{'2026-01-01':{fresh:[],correct:keys},'2026-01-05':{fresh:[],correct:[keys[0]]}}}));
  }""")
  a.reload()
  enter_game(a)
  assert a.evaluate('[0,1,2].map(i=>Heroes.stats(i).level)')==[2,2,3]
  a.evaluate("localStorage.setItem(storageKey,JSON.stringify(['read','learn','english','market','books']))")
  a.reload()
  enter_game(a)
  a.click('[data-battle-action="play"][data-value="read"]')
  choice=a.evaluate("()=>{const s=readProfile().towerRun;return s.question.options.indexOf(s._cards.read.meaning)}")
  a.click('[data-battle-action="answer"][data-value="%d"]'%choice)
  assert a.locator('.ccq-field .heroRig[data-path][data-element]').count()==1
  assert a.locator('.ccq-field .spellFX').count()==1
  assert not a.locator('.ccq-top [data-battle-action=deck]').count()
  assert not a.locator('.ccq-play [data-battle-action=deck]').count()
  assert a.locator('.ccq-satchel button').count()==2
  assert not errors,errors
  print('PASS',w,'3 jobs, 42 previews, growth, persistence, navigation, combat')
  a.close()
 browser.close()
