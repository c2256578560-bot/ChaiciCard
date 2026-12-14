def enter_game(page):
    """Reach the tower through the visible title controls in fixture-based tests."""
    if not page.locator('#loadGame').count():
        return
    page.click('#loadGame')
    page.click('#resume')
    if page.locator('#deploy').is_visible():
        page.click('#deploy')
    if page.locator('#home').is_visible():
        page.click('#battleNav')
