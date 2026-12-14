"""Check the game journal in a disposable, local browser context.
CHROMIUM_BIN=/path/to/chromium python tests/tower-lore-journal.py
"""
from pathlib import Path
from entry import skip_prologue
from smoke import launch, local_page, sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "docs"
DIALOG = "#towerLoreJournal"
SPOILER = "而你，也不是第一次登上这座塔。"
PUBLIC = ["萤露林", "潮音港", "余烬城", "霜镜峰", "星穹馆"]
SECRET = ["第一枚字", "大遗忘", "失名者", "旧影", "最后的回响"]


def check(browser, base, w, h, reduce):
    context = browser.new_context(viewport={"width":w, "height":h},
                                  is_mobile=w <= 740, has_touch=True,
                                  locale="zh-CN",
                                  reduced_motion="reduce" if reduce else "no-preference")
    errors=[]
    p=context.new_page()
    p.on("pageerror",lambda err: errors.append(str(err)))
    p.set_default_timeout(5000)
    p.goto(base)
    skip_prologue(p)
    if not p.evaluate("!!window.TowerLoreJournal"):
        p.add_script_tag(url=base+"tower-lore-journal.js")
        p.add_style_tag(url=base+"tower-lore-journal.css")
    p.evaluate("""() => {
      const b = document.createElement('button');
      b.id='journalTest';
      b.textContent='记忆手札';
      b.style.cssText='position:fixed;top:0;left:0;z-index:9999;padding:16px';
      b.onclick = () => TowerLoreJournal.open({unlocks:{unlocked:[8,16]},opener:b});
      document.body.append(b);
    }""")
    before = p.evaluate("JSON.stringify(localStorage)")
    p.locator("#journalTest").tap()
    d = p.locator(DIALOG)
    sheet = d.locator("[data-lore-page]")
    assert d.is_visible()
    assert "已找回 2 / 5" in d.inner_text()
    assert "大遗忘" in sheet.inner_text()
    assert d.locator("button[data-lore-stage='16']:focus").count() == 1
    p.keyboard.press("ArrowRight")
    assert "尚未解锁" in sheet.inner_text()
    assert d.locator("button[data-lore-stage='24']:focus").count() == 1
    for i, floor in enumerate([8, 16, 24, 32, 40]):
        b=d.locator(f"button[data-lore-stage='{floor}']")
        box=b.bounding_box()
        assert box["width"] >= 44 and box["height"] >= 44, (w,h,box)
        b.tap()
        assert b.get_attribute("aria-pressed") == "true"
        assert b.get_attribute("data-locked") == ("true" if i >= 2 else "false")
        assert PUBLIC[i] in sheet.inner_text()
        assert (SECRET[i] if i < 2 else "尚未解锁") in sheet.inner_text()
        assert d.evaluate("el => el.scrollWidth <= el.clientWidth")
        # Check markup, not just visible text, so hidden nodes/attributes cannot leak the story.
        html=d.inner_html()
        assert SPOILER not in html and all(x not in html for x in SECRET[2:])
    if reduce:
        assert sheet.locator(".tlj-sheet").evaluate("el => getComputedStyle(el).animationName") == "none"
    p.keyboard.press("Escape")
    d.wait_for(state="detached")
    assert p.locator("#journalTest:focus").count()==1
    p.evaluate("TowerLoreJournal.open({unlocks:{unlocked:[]},focus:40})")
    assert "尚未解锁" in sheet.inner_text() and SPOILER not in d.inner_html()
    p.evaluate("TowerLoreJournal.open({unlocks:{unlocked:[8,16,24,32,40]}})")
    assert d.count()==1 and SPOILER in sheet.inner_text()
    assert d.evaluate("el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().bottom <= innerHeight")
    d.locator("[data-lore-close]").tap()
    d.wait_for(state="detached")
    assert p.evaluate("JSON.stringify(localStorage)") == before
    assert not errors, errors
    context.close()
    print("PASS", w, h, "reduce" if reduce else "motion", "locked pages, no spoilers, controls, focus, read only")


if __name__=="__main__":
    with local_page(ROOT) as base, sync_playwright() as pw:
        chrome=launch(pw)
        try:
            for viewport in [(320,568,True),(390,844,False),(667,375,True),(1280,800,False)]:
                check(chrome, base, *viewport)
        finally:
            chrome.close()
