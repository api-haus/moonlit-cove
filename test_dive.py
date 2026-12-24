"""Use real browser input on the release, including touch and autoplay restrictions."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    exe = next((Path.home()/'Library/Caches/ms-playwright').glob(
        'chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'), None)
    browser = pw.chromium.launch(executable_path=str(exe) if exe else None,
                                args=['--mute-audio', '--autoplay-policy=user-gesture-required']+(['--enable-gpu','--use-angle=metal'] if sys.platform=='darwin' else []))
    url=(Path(__file__).parent/(sys.argv[1] if len(sys.argv)>1 else 'dist/index.html')).resolve().as_uri()
    for touch in [False, True]:
        page = browser.new_page(has_touch=touch, viewport=dict(width=390 if touch else 1080,height=760))
        page.set_default_timeout(8000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url)
        action = page.locator('#action')
        if touch:
            client = page.context.new_cdp_session(page)
            for kind, y in [('touchStart',450),('touchMove',320),('touchEnd',None)]:
                client.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=
                    [dict(x=180,y=y)] if y else []))
        else:
            page.mouse.wheel(0,120)

        page.wait_for_function("document.body.matches('.blocked,.playing')")
        if page.locator('body.blocked').count():
            assert not touch
            page.mouse.click(24,84)
        page.wait_for_function("document.body.classList.contains('playing')")
        page.wait_for_timeout(6000)
        assert page.locator('body.lagoon').count()==1
        assert page.locator('#rail').evaluate("m=>getComputedStyle(m).opacity==='0'")
        # Left alone, it keeps its pace: 60 a second, never the old 24.
        rate=page.evaluate("""()=>new Promise(done=>{
         const gl=lagoon.getContext('webgl2'),bind=gl.bindFramebuffer;let n=0;
         gl.bindFramebuffer=function(a,to){if(!to)n++;return bind.call(this,a,to)};
         setTimeout(()=>{gl.bindFramebuffer=bind;done(n/2)},2000)})""")
        assert rate>35,rate
        page.mouse.move(15,15)
        action.click()
        page.wait_for_function("document.querySelector('#action').ariaLabel==='Resume'")
        page.mouse.click(24,84)
        page.wait_for_function("document.body.classList.contains('playing')")
        assert not errors,errors
        print('Passed', 'touch' if touch else 'wheel', flush=True)
        page.close()
    for case in ['tap','down','sideways','mouse','wheel-up','pending','rejected']:
        page=browser.new_page(has_touch=True,viewport=dict(width=390,height=760))
        page.set_default_timeout(8000)
        if case in ('pending','rejected'):
            page.add_init_script("""{
                const Native=AudioContext
                window.AudioContext=class extends Native {
                    constructor(...args){super(...args);window.created=(window.created||0)+1}
                    get state(){return this.locked===false?super.state:'suspended'}
                    resume(){
                        if(this.attempted){this.locked=false;return super.resume()}
                        this.attempted=true
                        return FIRST
                    }
                }
            }""".replace('FIRST','new Promise(()=>{})' if case=='pending' else 'Promise.reject(new DOMException("blocked","NotAllowedError"))'))
        page.goto(url)
        if case=='tap':
            page.touchscreen.tap(14,93)
        elif case=='mouse':
            page.mouse.click(365,727)
        elif case in ('sideways','down'):
            client=page.context.new_cdp_session(page)
            for kind,x,y in [('touchStart',35,95),('touchMove',155 if case=='sideways' else 35,120),('touchEnd',0,0)]:
                client.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=y)] if y else []))
        else:
            page.mouse.wheel(0,-8 if case=='wheel-up' else 5)
            page.wait_for_function("document.body.matches('.blocked,.playing')")
            if case!='wheel-up':
                page.wait_for_timeout(850)
                assert page.locator('#tap').is_visible()
                assert page.locator('#tap').evaluate('e=>getComputedStyle(e).opacity')=='1'
            if page.locator('body.blocked').count():
                page.touchscreen.tap(21,99)
        page.wait_for_function("document.body.matches('.playing')")
        page.wait_for_timeout(450)
        assert page.locator('body.playing').count() and not page.locator('#tap').is_visible(),case
        if case in ('pending','rejected'):
            assert page.evaluate('created===1')
        print('Passed',case,flush=True)
        page.close()
    browser.close()
