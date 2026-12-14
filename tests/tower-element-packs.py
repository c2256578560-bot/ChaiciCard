"""Test element packs through the real mobile entry point, using disposable saves."""
import os, sys
from pathlib import Path
from entry import enter_game
from smoke import local_page, launch, sync_playwright, ok, width

root=Path(__file__).resolve().parents[1]
with local_page(root/'docs') as url, sync_playwright() as p:
    b=launch(p)
    pg=b.new_page(viewport={'width':320,'height':640},is_mobile=True,has_touch=True,reduced_motion='reduce')
    fail=[]
    pg.on('pageerror',lambda e:fail.append(str(e)))
    pg.goto(url)
    enter_game(pg)
    seed=pg.evaluate('''() => {
      const e=words.filter(e=>e.deck==='cet4' && ChaiciBattleCore.elementOf(e)==='strike' && ['N','R'].includes(e.tier.id)).slice(0,6);
      const saved=readProfile(),keys=e.map(w=>w.key);
      for(const key of keys)saved.history[key]={wrong:true,due:dayKey(14),misses:2,streak:0};
      saved.shinyPacks=1;
      localStorage.setItem(clubKey,JSON.stringify(saved));
      localStorage.setItem(storageKey,JSON.stringify(keys));
      return keys;
    }''')
    ok(len(seed)==6,'six known mistakes in one elemental group')
    pg.reload()
    enter_game(pg)
    pg.locator('#homeNav').click()
    pg.locator('#elementPackSelect').select_option('strike')
    ok('6 个错词优先' in pg.locator('#elementPackHint').inner_text(),'correct preview count')
    width(pg,'element pack home')
    pg.locator('#pack').press('Enter')
    pg.locator('#nextCard').wait_for()
    pg.wait_for_function('!opening')
    st=pg.evaluate('''()=>({keys:draw.map(e=>e.key),review:currentReceipt.reviewPicks.size,free:remaining(),wrong:draw.every(e=>profile.history[e.key].wrong)})''')
    ok(len(set(st['keys']))==5 and set(st['keys']).issubset(seed) and st['review']==5 and st['free']==4 and st['wrong'],'ordinary element pack prioritizes not-yet-due mistakes, no duplicate or automatic clearance')
    ok('错词优先' in pg.locator('#activeWord .card-top').inner_text(),'receipt labels weak words')
    pg.locator('#nextCard').click()
    pg.locator('#battleFromReader').click()
    pg.locator('#homeNav').click()
    if pg.locator('#home').is_hidden():
        for _ in range(4):
            if pg.locator('#nextCard').is_visible(): pg.locator('#nextCard').click()
        pg.locator('#again').click()
    pg.locator('#elementPackSelect').select_option('strike')
    pg.locator('#shinyToggle').click()
    pg.locator('#pack').press('Enter')
    pg.locator('#nextCard').wait_for()
    pg.wait_for_function('!opening')
    s=pg.evaluate('''()=>({keys:draw.map(e=>e.key),review:currentReceipt.reviewPicks.size,free:remaining(),shine:shinyStock(),
      high:draw.some(e=>['SR','SSR'].includes(e.tier.id)),same:draw.every(e=>ChaiciBattleCore.elementOf(e)==='strike'&&e.deck==='cet4')})''')
    ok(len(set(s['keys']))==5 and s['review']==4 and s['free']==4 and s['shine']==0 and s['high'] and s['same'],'elemental shiny keeps its guarantee while prioritizing all remaining slots')
    ok(not fail,'no runtime exceptions',fail)
    b.close()
