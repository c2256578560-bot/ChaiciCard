"""Exercise the distinct path/element labels and their complete reaction UI."""
from pathlib import Path
from entry import enter_game
from smoke import local_page, launch, sync_playwright, ok, width

root = Path(__file__).resolve().parents[1]
with local_page(root / 'docs') as url, sync_playwright() as p:
    browser = launch(p)
    for w, h in [(320, 690), (390, 844), (1280, 900)]:
        page = browser.new_page(viewport={'width': w, 'height': h}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url)
        enter_game(page)
        roster = page.evaluate("""() => {
            const available=words.filter(e=>e.deck==='cet4'&&ChaiciBattleCore.elementOf(e)==='frost');
            const cold=available.find(e=>e.word==='cold')||available[0];
            const defend=words.find(e=>e.key!=='read'&&e.deck==='cet4'&&
                ChaiciBattleCore.elementOf(e)==='strike'&&ChaiciBattleCore.preview(e).path==='guard');
            const keys=['read','books','learn',cold.key,defend.key];
            localStorage.setItem(storageKey, JSON.stringify(keys));
            return {cold:cold.key,defend:defend.key};
        }""")
        page.reload()
        enter_game(page)
        page.wait_for_selector('.ccq-wordPath')
        hand = page.locator('.ccq-word')
        state = page.evaluate("readProfile().towerRun")
        assert state['reactionRules']
        ok(hand.count() == 5 and all(card['path'] for card in state['hand']), 'five cards each carry a separate combat type')
        ok(page.locator('.ccq-word[data-element=frost]').count() == 1, 'ice card exposed independently')
        page.get_by_text('战斗类型手册', exact=True).click()
        ok(page.locator('.ccq-pathName').all_inner_texts()==['破阵','守望','博识','调律','引锋','逐风'], 'all six original path names discoverable')
        page.get_by_text('元素反应手册',exact=True).click()
        ok(page.locator('.ccq-recipeName').get_by_text('霜融',exact=True).is_visible(), 'fire/ice recipe discoverable')
        width(page, 'reaction and path guide')
        page.get_by_text('战斗类型手册', exact=True).click()
        page.get_by_text('元素反应手册',exact=True).click()

        def answer():
            position = page.evaluate("""() => {
                const s=readProfile().towerRun;
                return s.question.options.indexOf(s._cards[s.question.key].meaning);
            }""")
            assert position >= 0
            page.locator(f'[data-battle-action=answer][data-value="{position}"]').click()

        guard_card = page.locator(f'[data-battle-action=play][data-value="{roster["defend"]}"]')
        ok(guard_card.get_attribute('data-element')=='strike' and guard_card.get_attribute('data-path')=='guard',
           'the same word is a fire element and 守望 combat type')
        proven = page.evaluate("""k=>{
            const s=readProfile().towerRun;
            const current=s.hand.find(c=>c.key===k), old=ChaiciBattleCore.preview(byKey.get(k),0,{legacy:true});
            return {hp:s.enemy.hp,block:current.block,damage:current.damage,
                    deltaBlock:current.block-old.block,deltaDamage:current.damage-old.damage};
        }""", roster['defend'])
        ok((proven['deltaBlock'],proven['deltaDamage'])==(3,-1), 'guard preview shows +3 shield at −1 damage')
        guard_card.click()
        ok('护盾 +3' in page.locator('.ccq-questionPath').inner_text(), 'question displays real guard tradeoff')
        answer()
        guarded=page.evaluate("readProfile().towerRun")
        ok(guarded['player']['block']==proven['block'] and guarded['enemy']['hp']==proven['hp']-proven['damage'],
           'the correct answer adds the displayed guard shield and reduced damage')
        page.locator('[data-battle-action=endTurn]').click()
        page.locator('[data-battle-action=play][data-value=read]').click()
        page.locator('.ccq-questionPath').wait_for()
        answer()
        cold = page.locator(f'[data-battle-action=play][data-value="{roster["cold"]}"]')
        ok(cold.locator('.ccq-reactionFlag').inner_text() == '霜融', 'eligible card previews its real reaction')
        width(page, 'reaction highlight after first play')
        cold.click()
        ok('霜融' in page.locator('.ccq-prompt .ccq-reactionNote').inner_text(), 'quiz displays the reaction before answer')
        width(page, 'reaction quiz')
        answer()
        ok('元素反应 · 霜融' in page.locator('.ccq-play .ccq-reactionNote').inner_text(), 'successful answer gives named feedback')
        ok(page.evaluate("readProfile().towerRun.stats.reactions") == 1, 'actual reaction counted on battle state')
        width(page, 'reaction feedback')
        ok(not errors, 'no browser runtime errors', errors)
        page.close()
    browser.close()
