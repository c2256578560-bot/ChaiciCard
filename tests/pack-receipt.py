"""Check visible bilingual text after a real pack opening at multiple widths."""
from pathlib import Path
from smoke import local_page, launch, sync_playwright
from entry import enter_game
from playwright.sync_api import expect
with local_page(Path(__file__).resolve().parents[1]/'docs') as url, sync_playwright() as p:
    b=launch(p)
    for w in (320,390,430,1280):
      pg=b.new_page(viewport={'width':w,'height':740},is_mobile=w<600,has_touch=w<600,reduced_motion='reduce')
      errors=[]
      pg.on('pageerror',lambda e:errors.append(str(e)))
      pg.goto(url)
      enter_game(pg)
      for typ in ('phrase','word'):
        pg.locator('#homeNav').click()
        pg.locator('#packType').select_option(typ)
        pg.locator('#pack').press('Enter')
        pg.wait_for_function('!opening && draw.length === 5 && !document.querySelector("#reader").hidden')
        for i in range(5): pg.locator('#nextCard').click()
        cards=pg.locator('#cards .card')
        expect(cards).to_have_count(5)
        results=pg.evaluate("""() => [...document.querySelectorAll('#cards .card')].map((c,i)=>{
          const box = c.getBoundingClientRect();
          const ref = draw[i];
          return [c.querySelector('h2').textContent, ...[c.querySelector('h2'),[...c.querySelectorAll('p')].find(e=>e.textContent===ref.meaning)].map(el=>{
            const r=document.createRange();r.selectNodeContents(el);
            const g=r.getBoundingClientRect(), e=el.getBoundingClientRect(), style=getComputedStyle(el);
            return !!el.textContent && e.height>=g.height*.82 && e.height>10 && g.top>=box.top-1 && g.bottom<=box.bottom+1 && g.left>=box.left-1 && g.right<=box.right+1 && style.visibility==='visible';
          })];
        })""")
        print(w,typ,results,flush=True)
        assert all(a and b for _,a,b in results),results
        assert pg.evaluate('document.documentElement.scrollWidth === innerWidth')
        cards.first.locator('.inspect').click()
        expect(pg.locator('#spotlight')).to_be_visible()
        pg.locator('#spotlight form button').click()
        if typ=='phrase':
          pg.evaluate('''() => {
            draw=words.filter(e=>e.phrase&&e.deck==='cet6')
              .sort((a,b)=>(b.word.length+b.meaning.length)-(a.word.length+a.meaning.length)).slice(0,5);
            finishReading();
          }''')
          assert pg.evaluate('''() => [...document.querySelectorAll('#cards .card')].every(c=>{
            const box=c.getBoundingClientRect();
            return [...c.querySelectorAll('.receipt-word,.receipt-meaning')].every(el=>{
              const range=document.createRange();range.selectNodeContents(el);const r=range.getBoundingClientRect();
              return r.height>10&&r.top>=box.top&&r.bottom<=box.bottom&&r.left>=box.left&&r.right<=box.right;
            });
          })''')
        pg.locator('#again').click()
      assert not errors,errors
      pg.close()
    b.close()
