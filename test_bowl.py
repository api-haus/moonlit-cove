"""Default bowl, real AudioWorklet, stir, pause, release and disable."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys

target=sys.argv[1] if len(sys.argv)>1 else 'Moonlit Cove.html'
url=target if target.startswith(('http://','https://')) else Path(target).resolve().as_uri()
with sync_playwright() as pw:
    exe=next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'),None)
    b=pw.chromium.launch(executable_path=str(exe) if exe else None,args=['--mute-audio'])
    for w,h in [(1080,680),(390,790)]:
        p=b.new_page(viewport=dict(width=w,height=h), has_touch=w<500)
        p.set_default_timeout(7800);errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.add_init_script('''
            window.AudioWorkletNode=class extends AudioWorkletNode {
                constructor(...args){
                    super(...args);
                    this.port.addEventListener('message',({data})=>{
                        if(data.poses)window.beadPoses=data.poses;
                    });
                }
            };
        ''')
        p.goto(url)
        assert p.is_checked('#pool')
        p.click('#action')
        p.wait_for_selector('body.playing',state='attached')
        p.wait_for_function('document.querySelector("#basin").width===innerWidth && document.querySelector("#basin").height===innerHeight')
        # Count timber draws per frame. Each shape has its own tile while
        # all beads share the lighting, lamp and shadow tiles.
        p.evaluate("""() => {
            const c=document.querySelector('#basin').getContext('2d')
            const draw=c.drawImage,clear=c.clearRect,sizes=new Map()
            c.clearRect=function(...args){
                window.radii=[...sizes.values()].filter(Boolean)
                sizes.clear()
                return clear.apply(this,args)
            }
            c.drawImage=function(texture,x,y,w,h){
                if(w<300)sizes.set(texture,sizes.has(texture)?0:w/900)
                return draw.call(this,texture,x,y,w,h)
            }
        }""")
        p.wait_for_timeout(2200)
        sizes=p.evaluate("window.radii")
        assert len(sizes)==16 and sum(x>.25 for x in sizes)==2 and sum(x>.16 for x in sizes)==5
        p.evaluate("""() => {
            window.strokes=[]
            const send=MessagePort.prototype.postMessage
            MessagePort.prototype.postMessage=function(m,...args){
                if(m?.stir)strokes.push(m.stir)
                return send.call(this,m,...args)
            }
        }""")
        if w<500:
            client=p.context.new_cdp_session(p)
            for k in range(15):
                client.send("Input.dispatchTouchEvent",dict(
                    type="touchStart" if k==0 else "touchMove",
                    touchPoints=[dict(x=(.025+k*.065)*w,y=.12*h)]))
            client.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
        else:
            p.mouse.move(.02*w,.15*h)
            p.mouse.down()
            p.mouse.move(.96*w,.85*h,steps=22)
            p.mouse.up()
        assert p.evaluate("strokes.length>3 && strokes[0][2] && !strokes.at(-1)[2]")
        # Use the live pose of a large bead to grab it on screens of both sizes.
        x,y=p.evaluate('''() => {
            const scale=Math.min(innerWidth,innerHeight)/2;
            return [innerWidth/2+beadPoses[70]*scale,innerHeight/2+beadPoses[71]*scale];
        }''')
        tx=x+(w*.15 if x<w/2 else -w*.15)
        ty=y+(h*.12 if y<h/2 else -h*.12)
        if w<500:
            client.send("Input.dispatchTouchEvent",dict(type="touchStart",touchPoints=[dict(x=x,y=y)]))
            client.send("Input.dispatchTouchEvent",dict(type="touchMove",touchPoints=[dict(x=tx,y=ty)]))
        else:
            p.mouse.move(x,y)
            p.mouse.down()
            p.mouse.move(tx,ty,steps=8)
        assert p.locator('body.holding-bead').count()==1
        p.wait_for_function('''([x,y]) => {
            const scale=Math.min(innerWidth,innerHeight)/2;
            return Math.hypot(innerWidth/2+beadPoses[70]*scale-x,
                              innerHeight/2+beadPoses[71]*scale-y) < .11*scale;
        }''',arg=[tx,ty])
        if w<500:
            client.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
        else:
            p.mouse.up()
        assert p.locator('body.holding-bead').count()==0

        p.wait_for_timeout(900)
        assert p.locator('body.pool.playing').count()==1
        p.click('#settings')
        p.get_by_text('Bowl tuning', exact=True).click()
        for label, value, readout in [
            ('Wood volume', '0', '0%'), ('Water volume', '137', '137%'),
            ('Wood median pitch', '-5.5', '-5.5 st'), ('Wood pitch spread', '0', '0%'),
            ('Bed volume', '66', '66%'), ('Bed tone', '5', '+5 st'),
            ('Bed bandwidth', '52', '52%'), ('Bed texture', '180', '180%'),
        ]:
            slider = p.get_by_role('slider', name=label, exact=True)
            slider.fill(value)
            assert slider.get_attribute('aria-valuetext') == readout
        p.get_by_text('Bowl tuning', exact=True).click()
        p.click('#close')
        p.screenshot(path=f'/tmp/bowl{w}.jpg')
        p.click('#action')
        p.wait_for_selector('body:not(.playing)',state='attached')
        p.click('#action')
        p.wait_for_selector('body.playing',state='attached')
        p.click('#settings')
        p.uncheck('#pool')
        p.click('#close')
        assert p.locator('body.playing:not(.pool)').count()==1
        p.wait_for_function("getComputedStyle(document.querySelector('#basin')).opacity==='0'")
        p.click('#settings')
        p.check('#pool')
        p.click('#close')
        p.wait_for_function("getComputedStyle(document.querySelector('#basin')).opacity==='1'")
        assert not errors, errors
        print(w,'OK')
        p.close()
    b.close()
