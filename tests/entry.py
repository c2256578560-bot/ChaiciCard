def skip_prologue(page):
    """Exercise either version's real skip controls, never synthetic save flags."""
    pv=page.locator('#introPV [data-pv-skip]')
    if pv.is_visible():
        pv.click()
    skip=page.locator('#lorePrologue [data-lore-skip]')
    if skip.is_visible():
        skip.click()


def enter_game(page):
    """Reach the tower through the visible title controls in fixture-based tests."""
    skip_prologue(page)
    if not page.locator('#loadGame').count():
        return
    page.click('#loadGame')
    page.click('#resume')
    if page.locator('#deploy').is_visible():
        page.click('#deploy')
        skip_prologue(page)
    if page.locator('#home').is_visible():
        page.click('#battleNav')
