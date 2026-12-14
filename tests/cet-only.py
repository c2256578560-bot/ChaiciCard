"""Exercise the deployed entry point with clean and legacy saves."""
import os
from pathlib import Path
from entry import enter_game
from smoke import local_page, launch, sync_playwright

def run(b,url,mobile):
    options = dict(reduced_motion='reduce', viewport=dict(width=390 if mobile else 1280,height=730),
                   is_mobile=mobile, has_touch=mobile)
    pg=b.new_page(**options)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.set_default_timeout(7000)
    pg.goto(url)
    enter_game(pg)
    pg.locator('#homeNav').click()
    def values(sel):
        return pg.locator(sel+' option').evaluate_all('opts=>opts.map(o=>o.value)')
    assert values('#deckSelect')==['cet4','cet6']
    assert pg.evaluate('words.filter(e=>!e.phrase).length===5241 && PhraseBook.length===200 && choosePack("fr",{},"").length===0')
    for deck in ['cet4','cet6']:
        pg.locator('#marketNav').click()
        pg.locator('#deckShop button').nth(int(deck=='cet6')).click()
        pg.locator('#pack').press('Enter')
        pg.wait_for_function("d=>!opening&&draw.length===5&&draw.every(e=>e.deck===d)",arg=deck)
    pg.locator('#marketNav').click()
    assert pg.locator('#deckShop h3').all_text_contents()==['英语四级','英语六级']
    pg.locator('#albumNav').click()
    assert values('#albumDeck')==['','cet4','cet6']
    pg.locator('#studyNav').click()
    assert values('#tsLanguage')==['','cet4','cet6']
    pg.evaluate("""() => {
      const bank=['read','learn','books','english','good','bad'].map(k=>byKey.get(k));
      const french={key:'fr/eau',deck:'fr',word:'eau',meaning:'水'};
      const old=ChaiciBattleCore.start([french,...bank.slice(0,4)],{spire:true,tower:true,randomPool:true,seed:99});
      const q=ChaiciBattleCore.play(old,french.key);
      const p=readProfile();p.deck='fr';p.towerRun={...q,heroId:0};p.towerHeroId=0;p.towerGold=100;p.lastReceipt=[];p.badges=['polyglot'];
      p.history[french.key]={wrong:true};p.history.read={wrong:true};
      localStorage.setItem(clubKey,JSON.stringify(p));
      localStorage.setItem(storageKey,JSON.stringify([...bank.map(e=>e.key),french.key,'ja/水','es/agua']));
      localStorage.setItem(learnedKey,JSON.stringify(['read',french.key]));
      window._legacy = q;
    }""")
    old=pg.evaluate('window._legacy')
    pg.reload()
    enter_game(pg)
    new=pg.evaluate('readProfile().towerRun')
    assert new['stage']==old['stage'] and new['turn']==old['turn'] and new['spire']==old['spire']
    assert new['enemy']==old['enemy'] and new['player']['hp']==old['player']['hp']
    assert new['phase']=='turn' and new['question'] is None and new['player']['energy']==old['player']['energy']+1
    assert len(new['hand'])==5 and all(e['deck']=='cet4' for e in new['entries'])
    assert pg.evaluate("profile.deck==='cet4' && profile.towerGold===100 && balance()===118 && collection.size===6 && learned.size===1 && profile.history['fr/eau'].wrong")
    pg.locator('#studyNav').click()
    assert pg.locator('[data-retry="fr/eau"]').count()==0
    pg.locator('[data-retry="read"]').click()
    pg.locator('#quizAnswer').fill('read')
    pg.locator('#quizCheck').click()
    pg.locator('#quizClose').click()
    assert 'fr/eau' in pg.evaluate('JSON.parse(localStorage.getItem(learnedKey))')
    assert set(pg.evaluate('JSON.parse(localStorage.getItem(storageKey))')) >= {'ja/水','fr/eau','es/agua'}
    pg.locator('#battleNav').click()
    assert pg.evaluate('readProfile().towerRun.spire')==old['spire']
    assert not errors,errors
    pg.close()
    print(f'PASS CET-only clean and legacy flows; mobile={mobile}',flush=True)

if __name__=='__main__':
    with local_page(Path(__file__).resolve().parents[1]/'docs') as local, sync_playwright() as p:
        b=launch(p)
        try:
            for mobile in [True,False]:run(b,os.getenv('CET_URL',local),mobile)
        finally:b.close()
