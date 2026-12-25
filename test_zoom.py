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
    far = lambda: page.evaluate('controls.way.far')
    page.mouse.move(8, 380)
    # Where nobody has been, a notch opens a little at once and glides on. A
    # storm of them goes no faster than five minutes for the whole way.
    page.mouse.wheel(0, 100)
    page.wait_for_function('controls.way.far>.2')
    page.wait_for_function('!controls.way.rolling')
    assert .2 < far() < .3 and abs(at()-far()) < .06, (at(), far())
    began, clock = far(), page.evaluate('performance.now()')
    for _ in range(12):
        for _ in range(8): page.mouse.wheel(0, 100)
        page.wait_for_timeout(250)
    pace = (far()-began)/(page.evaluate('performance.now()')-clock)*1000
    assert .4 < pace <= .71, pace
    page.wait_for_function('!controls.way.rolling')
    # The slider stops at the edge of what is known.
    way = page.locator('#way').bounding_box()
    tap = lambda v: page.mouse.click(way['x']+29, way['y']+16+(way['height']-32)*v/210)
    tap(200)
    assert abs(at()-far()) < .06
    page.evaluate('controls.way.know(150)')
    tap(150); assert at() == 150
    tap(75); assert abs(at()-75) < 1, at()
    tap(1); assert at() == 0
    # In known parts it goes as fast as ever.
    page.mouse.move(8, 380)
    for _ in range(30): page.mouse.wheel(0, 100)
    assert at() == 60, at()
    page.keyboard.press('+')
    assert at() == 55, at()
    page.evaluate("""()=>{
     const touch=(type,xs)=>document.querySelector('#lagoon').dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,
      touches:xs.map((x,i)=>new Touch({identifier:i,target:document.querySelector('#lagoon'),clientX:x,clientY:300}))}));
     touch('touchstart',[400,600]);touch('touchmove',[300,700]);touch('touchend',[]);
    }""")
    assert at() == 19, at()
    assert page.evaluate('toys.size') == size
    # It is remembered, also when one of the two places that keep it is lost,
    # and when all is put back.
    page.evaluate("async()=>{explored(150);await keepsake.set('way',150);localStorage.removeItem('cove-way');forget();controls.reset()}")
    kept = page.evaluate("keepsake.get('way')")
    assert kept == 150 and far() == 150, (kept, far())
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
    # A fast GPU draws every pixel of the screen, a slow one what fits its time,
    # and one that keeps its time to itself stays where it began.
    sizes = page.evaluate("""()=>{
     const settle=(each,fixed=0)=>{
      let dots=1e6,took=0;const timer=each&&{TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};
      const m=createMeter({getExtension:()=>timer,createQuery:()=>({}),beginQuery(){},endQuery(){took=fixed+each*dots},deleteQuery(){},getParameter:()=>false,QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,getQueryParameter:(q,k)=>k===3||took*1e6},1e6);
      const seen=new Set();
      for(let i=0;i<4000;i++){dots=m.dots(8e6,2,true);seen.add(dots);m.begin();m.end()}
      return [dots,seen.size]
     };
     return [settle(1e-7),settle(1e-6),settle(4e-6),settle(0)]
    }""")
    fast, middling, slow, silent = sizes
    assert fast[0] == 8e6 and fast[1] == 2, sizes
    assert 1.6e6 < middling[0] <= 2e6 and middling[1] <= 3, sizes
    assert slow == [1e6, 1] and silent == [1e6, 1], sizes
    # Coffee keeps it awake, shows it once the tools have faded, and is remembered.
    lit = lambda: page.evaluate("[coffee.getAttribute('aria-pressed'),world.screen,getComputedStyle(quick).opacity,getComputedStyle(peek).visibility]")
    page.evaluate("coffee.click()")
    page.wait_for_function("document.body.classList.contains('dim')", timeout=15000)
    page.wait_for_timeout(700)
    assert lit() == ['true', '1', '1', 'hidden'], lit()
    page.reload()
    assert far() == 150 and at() <= 150, (at(), far())
    assert lit()[:2] == ['true', '1'], lit()
    page.evaluate('coffee.click()')
    assert lit()[:2] == ['false', '20'], lit()
    assert not errors, errors
    print('Wheel, keys, pinch, the way out and pixels passed')
    browser.close()
