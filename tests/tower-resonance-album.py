"""Browser integration: rename, independent type filter, reaction partners and ice packs."""
from pathlib import Path
from entry import enter_game
from smoke import local_page, launch, sync_playwright, ok, width

with local_page(Path(__file__).resolve().parents[1]/'docs') as url, sync_playwright() as p:
    b=launch(p)
    page=b.new_page(viewport={'width':320,'height':680},is_mobile=True,has_touch=True,reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    enter_game(page)
    ok(page.title()=='词界回响 · 单词塔','new display name without moving webpage')
    page.evaluate('''()=>{
      localStorage.setItem(storageKey, JSON.stringify(['read','learn','books','good','change','climate','still']));
    }''')
    page.reload()
    enter_game(page)
    page.locator('#homeNav').click()
    page.locator('#albumNav').click()
    page.locator('#albumKind').select_option('strike')
    ok(page.locator('#albumCards .card').count()==2,'filter fire independently')
    role=page.evaluate("ChaiciBattleCore.preview(byKey.get('read')).path")
    page.locator('#albumPath').select_option(role)
    names=page.locator('#albumCards .card').evaluate_all("(es)=>es.map(e=>e.dataset.key)")
    ok('read' in names and page.evaluate("(keys)=>keys.every(k=>ChaiciBattleCore.elementOf(byKey.get(k))==='strike' && ChaiciBattleCore.preview(byKey.get(k)).path===ChaiciBattleCore.preview(byKey.get('read')).path)",names),'fire and combat role filters intersect')
    page.locator('[data-key="read"] .ta-pair-open').click()
    page.locator('.ta-affinity').select_option('reactions')
    page.locator('.ta-lookup').fill('change')
    row=page.locator('[data-partner="change"]')
    row.wait_for()
    ok('霜融' in row.inner_text() and '元素反应' in row.inner_text(),'fire and ice pair shown in collection')
    width(page,'reaction partner on 320')
    page.get_by_role('button',name='关闭').click()
    page.locator('#homeNav').click()
    page.locator('#elementPackSelect').select_option('frost')
    page.locator('#pack').press('Enter')
    page.locator('#activeWord .card').wait_for()
    ok(page.evaluate("draw.length===5 && draw.every(e=>ChaiciBattleCore.elementOf(e)==='frost')"),'new ice pack is really ice, not a label')
    width(page,'ice pack receipt on 320')
    ok(not errors,'no page errors',errors)
    b.close()
