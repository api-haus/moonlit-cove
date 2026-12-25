"""The wheel, two fingers, the keys and the dial widen the picture. The balls stay."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

page_file = Path(sys.argv[1] if len(sys.argv) > 1 else 'Moonlit Cove.html').resolve().as_uri()
with sync_playwright() as pw:
    exe = next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'), None)
    browser = pw.chromium.launch(executable_path=str(exe) if exe else None,
                                 args=['--mute-audio']+(['--enable-gpu', '--use-angle=metal'] if sys.platform == 'darwin' else []))
    page = browser.new_context(viewport={'width': 1100, 'height': 760}, has_touch=True).new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'warning' and 'Bowl' in m.text else None)
    page.goto(page_file)
    page.click('#action')
    page.wait_for_function("document.body.classList.contains('lagoon')", timeout=40000)
    at = lambda: page.evaluate('world.scale')
    assert at() == 0
    size = page.evaluate('toys.size')
    page.mouse.move(8, 380)
    for _ in range(30): page.mouse.wheel(0, 100)
    assert at() == 60, at()
    for _ in range(80): page.mouse.wheel(0, 100)
    assert at() == 210, at()
    page.wait_for_timeout(1500)
    assert page.evaluate('toys.size') == size
    page.keyboard.press('+')
    assert at() == 205, at()
    page.evaluate("""()=>{
     const touch=(type,xs)=>document.querySelector('#lagoon').dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,
      touches:xs.map((x,i)=>new Touch({identifier:i,target:document.querySelector('#lagoon'),clientX:x,clientY:300}))}));
     touch('touchstart',[400,600]);touch('touchmove',[300,700]);touch('touchend',[]);
    }""")
    assert at() == 169, at()
    page.evaluate("controls.set('scale',0)")
    page.wait_for_timeout(6000)
    # The camera draws back while the wheel turns, then settles about the pool.
    near = lambda: page.evaluate('scene.camera[0]')
    close = near()
    for _ in range(12):
        page.mouse.wheel(0, 100); page.wait_for_timeout(60)
    moving = near()
    page.wait_for_function('c=>scene.camera[0]>c*1.05', arg=moving, timeout=15000)
    page.wait_for_timeout(6000)
    settled = near()
    assert moving < settled <= close, (close, moving, settled)
    # The pointer still finds the water under it.
    spot = page.evaluate("""()=>{const [w,h]=water.size(),[x,y]=water.point({clientX:innerWidth*.8,clientY:innerHeight*.3}),[k,s,c,inv]=scene.camera;
     return [.5+.5*x*k/(w*(1-s*y*inv)),.5-.5*(-y*c*k/(h*(1-s*y*inv))+s*inv*h*.9)]}""")
    assert abs(spot[0]-.8) < .001 and abs(spot[1]-.3) < .001, spot
    assert not errors, errors
    print('Wheel, keys, pinch and dial passed')
    browser.close()
