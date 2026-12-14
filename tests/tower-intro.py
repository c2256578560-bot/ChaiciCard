"""Exercise the first-run companion from a clean profile and the real start screen."""
from pathlib import Path
from entry import skip_prologue
from smoke import launch, local_page, sync_playwright, width


def start(page, url, career):
    page.goto(url)
    page.click('#newGame')
    page.click(f'[data-job="{career}"]')
    page.click('#deploy')
    skip_prologue(page)
    page.locator('#pack').press('Enter')
    page.wait_for_function("!opening && !$('result').hidden")
    page.click('#battleFromReader')
    page.locator('.ccq-lesson[data-step="1"]').wait_for()
    assert page.locator('.ccq').get_attribute('data-portrait') == str(career)


def resume(page):
    saved = page.evaluate('readProfile().towerRun')
    page.reload()
    page.click('#loadGame')
    page.click('#resume')
    assert page.evaluate('readProfile().towerRun') == saved


def answer(page, correct=True):
    idx = page.evaluate("""ok => {
      const s = readProfile().towerRun, q = s.question;
      return q.options.findIndex(o => (o === s._cards[q.key].meaning) === ok);
    }""", correct)
    assert idx >= 0
    page.click(f'[data-battle-action=answer][data-value="{idx}"]')


def projected_hints(page):
    # Isolate stage-specific spoiler rules using real examples and a detached
    # view. Do not mutate the saved route or claim we played to the 8th floor.
    assert page.evaluate("""() => {
      const run = readProfile().towerRun;
      const bank = ChaiciTowerSentence.bank({entries:run.entries,correctKeys:run.correctKeys});
      for (const stage of [1,2,3,4,8,40]) {
        const panel = document.createElement('section');
        ChaiciTowerIntro.composer(panel,{...run,stage,tutorial:false},bank);
        const list = panel.querySelector('.ccq-examples'), text = list.querySelector('.ccq-exampleText');
        if (list.open || list.querySelector('.ccq-revealHint')) return false;
        list.querySelector('summary').click();
        if (!list.open || !text.textContent.includes(stage <= 3 ? '____' : '词')) return false;
        if (bank.examples.some(ex=>list.textContent.includes(ex.sentence))) return false;
      }
      return JSON.stringify(readProfile().towerRun) === JSON.stringify(run);
    }""")


def guided(page):
    def follow(action, key=None):
        target = page.locator('[data-lesson=next]')
        assert target.get_attribute('data-battle-action') == action
        if key is not None:
            assert target.get_attribute('data-value') == key
        target.click()

    before = page.evaluate('readProfile().towerRun')
    assert before['tutorial'] and before['stage'] == 1
    page.wait_for_function("""() => document.querySelector('[data-lesson]').getBoundingClientRect().bottom
        <= document.querySelector('#dock').getBoundingClientRect().top || innerWidth > 820""")
    page.click('.ccq-inspect')
    assert page.locator('.ccq-inspectCard').count() == len(before['hand'])
    assert '词特性' in page.locator('.ccq-handSheet').inner_text()
    page.click('.ccq-sheetToggle')
    assert page.locator('.ccq-hand.ccq-expanded').count() == 1
    page.keyboard.press('Escape')
    page.locator('.ccq-handSheet').wait_for(state='detached')
    page.click('.ccq-inspect')
    page.click('.ccq-sheetToggle')
    page.click('.ccq-sheetClose')
    assert page.evaluate('readProfile().towerRun') == before
    width(page, 'first hand')
    follow('play', 'read')
    resume(page)
    answer(page)
    assert page.locator('.ccq-lesson[data-step="2"]').is_visible()
    page.click('.ccq-inspect')
    assert '熔铸' in page.locator('.ccq-handSheet').inner_text()
    page.click('.ccq-sheetClose')
    follow('play', 'books')
    answer(page)
    assert page.locator('.ccq-lesson[data-step="3"]').is_visible()
    ready = page.evaluate('readProfile().towerRun')
    assert ready['lastReaction']['id'] == 'forge' and ready['ultimateReady']
    follow('ultimate')
    projected_hints(page)
    width(page, 'sentence')
    for key in ['I', 'read', 'books']:
        follow('token', key)
    assert '15' in page.locator('[data-lesson]').inner_text()
    follow('cast')
    cast = page.evaluate('readProfile().towerRun')
    assert cast['ultimateUsed'] and cast['lastUltimate']['damage'] == 15
    assert cast['enemy']['hp'] == ready['enemy']['hp'] - 15
    assert cast['player']['energy'] == ready['player']['energy']
    assert page.locator('.ccq-lesson[data-step="4"]').is_visible()
    assert 'learn' in page.locator('.ccq-lessonTip').inner_text()
    follow('play','learn')
    answer(page)
    assert page.evaluate('readProfile().towerRun.phase') == 'victory'
    assert not page.locator('.ccq-lesson').count()


def alternate(page):
    # Ignoring the highlight and giving an incorrect answer are both legal.
    page.click('[data-battle-action=play][data-value=learn]')
    answer(page, False)
    assert page.locator('.ccq-correction').first.is_visible()
    page.click('[data-battle-action=play][data-value=books]')
    answer(page)
    page.click('[data-battle-action=play][data-value=read]')
    answer(page)
    page.click('[data-battle-action=ultimate]')
    before = page.evaluate('readProfile().towerRun')
    page.click('.ccq-lessonSkip')
    assert not page.locator('.ccq-lesson,[data-lesson]').count()
    assert '下一词' not in page.locator('.ccq-verdict').inner_text()
    assert not page.locator('.ccq-examples').evaluate('el => el.open')
    assert page.evaluate('readProfile().towerRun') == before
    page.click('[data-battle-action=cancel]')
    resume(page)
    assert not page.locator('.ccq-lesson,[data-lesson]').count()
    assert page.locator('[data-battle-action=ultimate]').is_enabled()


if __name__ == '__main__':
    with local_page(Path(__file__).resolve().parents[1]/'docs') as url, sync_playwright() as pw:
        browser = launch(pw)
        for i, (w, h) in enumerate([(320,568), (390,844), (1280,800), (375,667)]):
            page = browser.new_page(viewport={'width':w,'height':h}, has_touch=w<820,
                                    locale='zh-CN', reduced_motion='reduce')
            page.set_default_timeout(20000)
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            start(page, url, i % 3)
            (guided if i < 3 else alternate)(page)
            assert not errors, errors
            print('PASS', w, 'guided' if i < 3 else 'alternate')
            page.close()
        browser.close()
