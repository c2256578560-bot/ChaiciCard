"""Offline notebook UI smoke and migration tests. Set CHROMIUM_BIN if needed."""
import pathlib
import sys
from entry import enter_game
from smoke import launch,local_page,width,sync_playwright

def run(b,url,size):
    ctx=b.new_context(viewport={'width':size,'height':820},has_touch=size<700,is_mobile=size<700,locale='zh-CN',reduced_motion='reduce')
    pg=ctx.new_page()
    errors=[]
    pg.on('pageerror', lambda e:errors.append(str(e)))
    pg.set_default_timeout(5000)
    pg.goto(url)
    enter_game(pg)
    pg.locator('#studyNav').click()
    pg.locator('#tsStart').wait_for(state='visible')
    width(pg,'empty study')
    assert pg.locator('#studyTiles article').count()==4
    assert pg.locator('#tsStart').inner_text()=='去拆第一包'
    pg.locator('#tsStart').click()
    assert pg.locator('#home').is_visible()
    pg.evaluate("""()=>{
      const keys=['read','books','english','cet6/abandonment','cet6/abnormally','cet6/abolish','learn','think','questions','students'];
      localStorage.setItem(storageKey,JSON.stringify(keys));
      localStorage.setItem(learnedKey,JSON.stringify(['read']));
      const p=readProfile(); p.days[dayKey()]={fresh:keys.slice(0,3),correct:['read']};
      p.history=Object.fromEntries(keys.slice(0,9).map((k,i)=>[k,{wrong:true,misses:i===0?4:1,battleMisses:i%2===0?1:0,streak:0,due:dayKey()}]));
      localStorage.setItem(clubKey, JSON.stringify(p));
    }""")
    pg.reload()
    enter_game(pg)
    pg.locator('#studyNav').click()
    pg.locator('#tsStart').wait_for(state='visible')
    width(pg,'study with errors')
    assert pg.locator('#tsTitle').inner_text()=='错词本'
    assert pg.locator('#mistakeList article').count()==6
    assert pg.locator('#mistakeList h3').first.inner_text()=='read'
    if len(sys.argv)>1:
        pg.screenshot(path=sys.argv[1]+'/study-'+str(size)+'.png',full_page=True)
    pg.locator('#tsNext').click()
    assert pg.locator('#mistakeList article').count()==3
    pg.locator('#tsPrev').click()
    pg.locator('#tsFind').fill('abnormally')
    assert pg.locator('#mistakeList h3').inner_text()=='abnormally'
    assert pg.evaluate('document.activeElement.id')=='tsFind'
    pg.locator('#tsReset').click()
    pg.locator('#tsLanguage').select_option('cet6')
    assert set(pg.locator('#mistakeList h3').all_text_contents())=={'abandonment','abnormally','abolish'}
    pg.locator('#tsSource').select_option('battle')
    assert pg.locator('#mistakeList h3').all_text_contents()==['abnormally']
    pg.locator('#tsReset').click()
    pg.locator('#tsSource').select_option('spelling')
    assert pg.locator('#mistakeList article').count()==5
    pg.locator('#tsSource').select_option('battle')
    assert pg.locator('#mistakeList article').count()==5
    pg.locator('#tsBatch').click()
    assert '1 / 5' in pg.locator('#tsQuizCount').inner_text()
    pg.locator('#quizAnswer').fill('read')
    pg.locator('#quizCheck').click()
    pg.locator('#quizNext').click()
    assert '2 / 5' in pg.locator('#tsQuizCount').inner_text()
    pg.locator('#quizClose').click()
    pg.wait_for_function('document.querySelectorAll("#mistakeList article").length===4')
    assert not pg.evaluate('profile.history.read.wrong')
    assert pg.locator('#tsSource').input_value()=='battle'
    pg.locator('#tsReset').click()
    pg.locator('#tsFind').fill('abandonment')
    pg.locator('[data-retry="cet6/abandonment"]').click()
    pg.locator('#quizAnswer').fill('wrong')
    pg.locator('#quizCheck').click()
    pg.locator('#quizAnswer').fill('ABANDONMENT')
    pg.locator('#quizCheck').click()
    pg.locator('#quizClose').click()
    pg.wait_for_function('document.activeElement.dataset.retry==="cet6/abandonment"')
    assert pg.evaluate("profile.history['cet6/abandonment'].wrong")
    pg.locator('[data-retry="cet6/abandonment"]').click()
    pg.locator('#quizAnswer').fill('abandonment')
    pg.locator('#quizCheck').click()
    pg.locator('#quizClose').click()
    pg.wait_for_function("profile.history['cet6/abandonment'].wrong===false")
    pg.locator('#study [data-mode=learning]').click()
    pg.locator('#study [data-mode=learned]').click()
    assert pg.locator('#mistakeList article').count()==2
    pg.locator('#study [data-mode=due]').click()
    assert pg.locator('#tsSource').is_hidden()
    pg.locator('.ts-edit summary').click()
    pg.locator('#newGoal').fill('7')
    pg.locator('#reviewGoal').fill('8')
    pg.locator('#planForm button').click()
    width(pg,'study target edit')
    pg.reload()
    enter_game(pg)
    pg.locator('#studyNav').click()
    assert pg.locator('#newGoal').input_value()=='7'
    assert pg.locator('#reviewGoal').input_value()=='8'
    assert pg.evaluate('profile.history.read.wrong===false && profile.history["cet6/abandonment"].wrong===false')
    assert not errors,errors
    ctx.close()
    print(' PASS notebook',size,flush=True)

if __name__=='__main__':
    with local_page(pathlib.Path(__file__).resolve().parent.parent/'docs') as url, sync_playwright() as p:
        browser=launch(p)
        try:
            for size in [390,320,1280]:run(browser,url,size)
        finally:browser.close()
