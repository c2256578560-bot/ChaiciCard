"""Local study regression: filtered sprints, correction, interruption and gold."""
import pathlib
import sys
from entry import enter_game
from smoke import launch, local_page, width, sync_playwright


def run(browser, url, size):
    ctx = browser.new_context(viewport={'width': size, 'height': 740},
                              has_touch=size < 700, is_mobile=size < 700,
                              locale='zh-CN', timezone_id='Asia/Shanghai', reduced_motion='reduce')
    pg = ctx.new_page()
    pg.set_default_timeout(5000)
    errors = []
    pg.on('pageerror', lambda e: errors.append(e.stack))
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    pg.goto(url)
    enter_game(pg)
    pg.evaluate("""()=>{
      const keys=['books','learn','english','read','think','students','questions','cet6/abandonment'];
      localStorage.setItem(storageKey,JSON.stringify(keys));
      const p=readProfile();
      // The highest count is a spelling-only mistake. It must not slip into
      // the battle sprint even though it is a strong candidate for daily review.
      p.history=Object.fromEntries(keys.map((key,i)=>[key,{
        wrong:true, misses:[5,6,2,7,9,1,4,3][i], battleMisses:i===4?0:1,
        due:dayKey(), streak:0
      }]));
      localStorage.setItem(clubKey,JSON.stringify(p));
    }""")
    pg.reload()
    enter_game(pg)
    loc = pg.locator
    loc('#studyNav').click()
    loc('#tsStart').click()
    assert pg.evaluate('quizEntry.key') == 'think'
    loc('#quizClose').click()
    loc('#tsRecap').wait_for()
    loc('#tsSource').select_option('battle')
    loc('#tsLanguage').select_option('cet4')
    assert loc('#tsElement option').count() == 8 and loc('#tsElement option[value=frost]').count() == 1
    loc('#tsElement').select_option('strike')
    assert pg.evaluate("""() => {
      const rows=[...document.querySelectorAll('#study [data-retry]')];
      return rows.some(b=>b.dataset.retry==='read') && rows.every(b=>{
        const e=byKey.get(b.dataset.retry);
        return e.deck==='cet4' && ChaiciBattleCore.elementOf(e)==='strike' &&
          profile.history[e.key].battleMisses>0 && b.closest('article').textContent.includes('火');
      });
    }""")
    loc('#tsElement').select_option('')
    assert pg.evaluate("""[...document.querySelectorAll('#mistakeList article')].every(row=>{
      const e=byKey.get(row.querySelector('[data-retry]').dataset.retry);
      return row.querySelector('.ts-trait').textContent.includes(ChaiciBattleCore.traitOf(e).name);
    })""")
    width(pg, 'filtered sprint')
    initial = pg.evaluate('balance()')
    loc('#tsFocus').click()
    assert pg.evaluate('quizEntry.key') == 'read'
    assert '1 / 3' in loc('#tsQuizCount').inner_text() and loc('#tsHint').is_hidden()
    answer = loc('#quizAnswer')

    def submit(word):
        answer.fill(word)
        answer.press('Enter')

    submit('raed')
    submit('reaad')
    assert pg.evaluate('profile.history.read.misses') == 8
    assert pg.evaluate("document.getElementById('tsHint').textContent.includes(ChaiciBattleCore.traitOf(quizEntry).name)")
    loc('#tsHint').click()
    assert 'read' in loc('#tsAnswer').inner_text()
    assert pg.evaluate('document.activeElement.id') == 'quizAnswer'
    width(pg, 'visible hint')
    submit('read')
    assert pg.evaluate('profile.history.read.wrong && profile.history.read.recall.failed')
    assert pg.evaluate('document.activeElement.id') == 'quizNext'
    pg.keyboard.press('Enter')
    assert pg.evaluate('quizEntry.key') == 'learn'
    assert loc('#tsAnswer').is_hidden() and loc('#tsAnswer').text_content() == ''
    assert loc('#tsSteps .corrected').count() == 1
    submit('learn')
    pg.keyboard.press('Enter')
    assert pg.evaluate('quizEntry.key') == 'books'
    loc('#quizClose').click()
    loc('#tsRecap').wait_for()
    assert '2 / 3' in loc('#tsResult').inner_text()
    assert '独立拼对 1 · 订正 1 · +10 金币' in loc('#tsStats').inner_text()
    assert '继续剩下 1 词' == loc('#tsFollow').inner_text()
    width(pg, 'partial recap')
    assert pg.evaluate('document.activeElement.id') == 'tsFollow'
    pg.keyboard.press('Enter')
    assert '3 / 3' in loc('#tsQuizCount').inner_text() and pg.evaluate('quizEntry.key') == 'books'
    submit('books')
    assert pg.evaluate('document.activeElement.id') == 'quizClose'
    pg.keyboard.press('Enter')
    loc('#tsRecap').wait_for()
    assert '独立拼对 2 · 订正 1 · +15 金币' in loc('#tsStats').inner_text()
    assert '重练订正的 1 词' == loc('#tsFollow').inner_text()
    assert pg.evaluate('balance()') == initial + 15
    if len(sys.argv) > 1:
        pg.screenshot(path=str(pathlib.Path(sys.argv[1]) / f'recap-{size}.png'), full_page=True)
    loc('#tsFollow').click()
    assert pg.evaluate('quizEntry.key') == 'read'
    assert loc('#tsHint').is_hidden()
    submit('read')
    loc('#quizClose').click()
    loc('#tsRecap').wait_for()
    assert '独立拼对 1 · 订正 0 · +0 金币' in loc('#tsStats').inner_text()
    assert loc('#tsFollow').inner_text() == '回单词塔'
    assert loc('#tsSource').input_value() == 'battle'
    assert pg.evaluate('balance()') == initial + 15
    loc('#tsFollow').click()
    loc('#battle').wait_for()
    pg.reload()
    enter_game(pg)
    loc('#studyNav').click()
    assert loc('#tsRecap').is_hidden()
    assert pg.evaluate("""!profile.history.read.wrong && !profile.history.read.recall.failed &&
      today().correct.length===3 && profile.history.think.wrong""")
    # Quizzes started outside study must not inherit sprint controls.
    loc('#homeNav').click()
    loc('#albumNav').click()
    loc('#albumCards .practice').first.click()
    submit('zzzzzzzz')
    assert loc('#tsHint').is_hidden() and loc('#tsQuizCount').is_hidden()
    loc('#quizClose').click()
    assert not errors, errors
    ctx.close()
    print(' PASS study sprint, correction, resume, reward and isolation', size, flush=True)


if __name__ == '__main__':
    with local_page(pathlib.Path(__file__).resolve().parent.parent / 'docs') as url, sync_playwright() as pw:
        browser = launch(pw)
        try:
            for size in [320, 390, 1280]:
                run(browser, url, size)
        finally:
            browser.close()
