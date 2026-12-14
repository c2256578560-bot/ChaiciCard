def skip_prologue(page):
    """Older gameplay tests intentionally skip the new optional opening."""
    skip=page.locator('#lorePrologue [data-lore-skip]')
    if skip.is_visible():
        skip.click()


def enter_game(page):
    """Reach the tower through the visible title controls in fixture-based tests."""
    if not page.locator('#loadGame').count():
        return
    page.click('#loadGame')
    page.click('#resume')
    if page.locator('#deploy').is_visible():
        page.click('#deploy')
        skip_prologue(page)
    if page.locator('#home').is_visible():
        page.click('#battleNav')
