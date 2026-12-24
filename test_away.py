"""Pieces thrown or carried over the rim float off, are taken out of the bowl, and come back with Undo."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

page_file = (Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent/'Moonlit Cove.html').resolve().as_uri()
with sync_playwright() as pw:
    exe = next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'), None)
    browser = pw.chromium.launch(executable_path=str(exe) if exe else None,
                                 args=['--mute-audio']+(['--enable-gpu', '--use-angle=metal'] if sys.platform == 'darwin' else []))
    page = browser.new_page(viewport={'width': 1100, 'height': 760})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'warning' and 'Bowl' in m.text else None)
    page.goto(page_file)
    page.click('#action')
    page.wait_for_function("document.body.classList.contains('lagoon')", timeout=40000)
    page.evaluate("controls.set('screen','1')")
    size = lambda: page.evaluate('toys.size')
    outside = "(()=>{const [w,h]=waterSize(),[x,y]=toys.where(toys.all()[0]);return Math.abs(x)>w+.05||Math.abs(y)>h+.05})()"

    def one(kind=0):
        page.evaluate("kind=>{toys.drop(toys.all());toys.add([{kind,x:0,y:0,r:.13}])}", kind)
        page.wait_for_function('toys.size===1&&water.locate(toys.all()[0])')
        page.wait_for_timeout(500)
        return page.evaluate('water.locate(toys.all()[0])')

    def drag(to, steps):
        x, y, _ = one()
        page.mouse.move(x, y)
        page.mouse.down()
        for i in range(1, steps+1):
            page.mouse.move(x+(to-x)*i/steps, y)
            page.wait_for_timeout(16)
        page.mouse.up()

    # Carried over by hand, on the water and in space.
    for scale in (0, 210):
        page.evaluate("v=>controls.set('scale',v)", scale)
        drag(1085, 45)
        page.wait_for_function(outside, timeout=3000)
        page.wait_for_function('toys.size===0', timeout=40000)
        page.evaluate('toys.undo()')
        page.wait_for_timeout(400)
        assert size() == 1 and not page.evaluate(outside), (scale, size())
    page.evaluate("controls.set('scale',0)")
    # Brought to the wall and held there, it stays in.
    drag(960, 45)
    page.wait_for_timeout(1500)
    assert size() == 1 and not page.evaluate(outside)
    # Thrown, it flies over.
    # A busy machine may move the pointer too slowly for a throw, so try again.
    for _ in range(3):
        drag(900, 6)
        page.wait_for_timeout(1500)
        if page.evaluate(outside): break
    assert page.evaluate(outside)
    # Left alone, a full bowl keeps every piece.
    page.evaluate("toys.drop(toys.all());toys.fill(96,sandbox.anywhere)")
    page.wait_for_timeout(6000)
    assert size() == 96, size()
    assert not errors, errors
    print('Carried, thrown, held and left alone passed')
    browser.close()
