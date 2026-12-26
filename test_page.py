"""Open the actual local HTML. Check real-time sound, pause, dark mode and stop."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
    exe=next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'),None)
    b=pw.chromium.launch(executable_path=str(exe) if exe else None,headless=True,args=['--mute-audio']+(['--enable-gpu','--use-angle=metal'] if sys.platform=='darwin' else []))
    p=b.new_page(viewport=dict(width=1280,height=790))
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:print(m.text[:180]) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url[:55]) if r.url.startswith(('http:','https:')) else None)
    p.goto((Path(__file__).parent/'Night Water.html').resolve().as_uri())
    p.wait_for_url("**/Moonlit%20Cove.html")
    assert p.title()=="Moonlit Cove"
    assert p.locator("body").inner_text().split()==["Bowl","Water","Light","Sound","Year","Rest"]
    assert p.get_by_role("button",name="Play Moonlit Cove").count()==1
    click=lambda k:p.locator('#'+k).click()
    topic=lambda name:p.click(f'#rail [data-topic={name}]')
    slide=lambda name:p.get_by_role('slider',name=name,exact=True)
    run=p.evaluate
    # Tap away from the glyph on the far side of the water.
    p.mouse.click(120,round(790*.70))
    p.wait_for_function("mode==='live'||id('error').textContent")
    assert run("mode==='live'"),p.inner_text('#error')
    assert run("world.level===100 && session.output.gain.value===1")
    assert run("seconds()===0 && surf()===.19 && session.node.channelCount===2")
    first=run("session.seed")
    run("""()=>{
     const tap=window.tap=session.ctx.createAnalyser();tap.fftSize=4096;
     session.output.connect(tap);
     window.peak=()=>{let a=new Float32Array(tap.fftSize);tap.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))}
    }""")
    p.wait_for_function('session.played>3&&peak()>.002')
    print('live signal',run('[session.played,peak(),session.ctx.sampleRate]'),flush=True)
    # Wake the controls after they recede into the underwater view.
    p.mouse.move(22,42)
    topic('Sound')
    # The purr shapes the surf, so it shows up along with it.
    purr=slide('Purr in the surf')
    for name in ['Surf','Drone']:slide(name).fill('0')
    assert not purr.is_visible() and not slide('Drone flutter').is_visible()
    slide('Surf').fill('57')
    assert purr.is_visible() and run('purrDepth()')==.273
    run("""()=> {
      const port = session.node.port;
      const post = port.postMessage.bind(port);
      window.purrMessages = [];
      port.postMessage = message => {
        if ('purr' in message) purrMessages.push(message.purr);
        post(message);
      };
    }""")
    for position, depth in [('0', '0.000'), ('50', '0.456'), ('100', '1.100'), ('93.3', '1.000')]:
        purr.fill(position)
        assert run('purrDepth()')==float(depth)
    assert run('purrMessages') == [0, .456, 1.1, 1]
    # Isolate the drone, then check its live mute and restore.
    drone = slide('Drone')
    assert drone.input_value() == '0'
    drone.fill('100')
    p.wait_for_function('peak()>.001')
    assert slide('Drone flutter').is_visible()
    for name in ['Surf','Balls','Water','Slime voices','Drone','Places around']:slide(name).fill('0')
    assert drone.get_attribute('aria-valuetext')=='0%'
    # The opening surf control eases toward zero independently.
    p.wait_for_function('peak()<1e-6')
    drone.fill('100')
    p.wait_for_function('peak()>.001')
    for name in ['Balls','Water','Slime voices']:slide(name).dblclick()
    assert run('world.woodVolume===100&&world.water===94')
    for name,value in [('Volume',32),('Drone flutter',83),('Surf',0),('Surf',61)]:slide(name).fill(str(value))
    assert run("surf()===.61") and slide('Surf').get_attribute('aria-valuetext')=='61%'
    topic('Rest')
    p.click('#length [value="90"]')
    assert run('seconds()===5400')
    p.click('#length [value="600"]')
    assert run('seconds()===36000')
    p.click('#length [value="0"]')
    p.click('#screen [value="1"]')
    click('close')
    p.wait_for_function("document.body.classList.contains('dim')")
    assert run("getComputedStyle(id('sea')).opacity==='1' && peak()>.001")
    p.mouse.move(12,12)
    topic('Rest')
    p.click('#screen [value="20"]')
    click('close');click('action')
    p.wait_for_function("mode==='paused'")
    at=run("session.ctx.currentTime")
    p.wait_for_timeout(350)
    assert run("session.ctx.currentTime")==at
    click('action')
    p.wait_for_function("mode==='live'")
    assert run('session.seed')==first
    p.wait_for_function("document.body.classList.contains('dark')",timeout=26000)
    p.wait_for_timeout(4200)
    assert run("getComputedStyle(id('sea')).opacity==='0' && !visualsOn && session.ctx.currentTime>25 && peak()>.001")
    p.mouse.move(25,27)
    assert run("!document.body.classList.contains('dark')")
    # Bare water: only the button that brings the tools back is left.
    shown=lambda:run("[...document.querySelector('main').children].filter(e=>getComputedStyle(e).pointerEvents!=='none'&&+getComputedStyle(e).opacity>.1&&e.offsetWidth).map(e=>e.id)")
    topic('Sound');click('peek');p.mouse.move(600,300)
    p.wait_for_function("+getComputedStyle(rail).opacity<.01")
    assert shown()==['quick'],shown()
    assert run('panel.hidden')
    click('peek');p.wait_for_function("+getComputedStyle(rail).opacity>.99")
    click('peek');p.keyboard.press('Escape')
    assert run("!document.body.classList.contains('bare')&&mode==='live'")
    # Lights out: moving wakes nothing, one press wakes the picture and only that.
    for wake in (lambda:p.mouse.click(640,400),lambda:p.keyboard.press('Space')):
        click('lights')
        # darken() lets the picture fade for 4.1 seconds.
        p.wait_for_function("document.body.classList.contains('blackout')",timeout=6000)
        p.mouse.move(300,300);p.mouse.move(640,400);p.wait_for_timeout(150)
        assert run("document.body.classList.contains('blackout')&&peak()>.0005")
        size=run('toys.size');wake()
        assert run("!document.body.classList.contains('dark')&&visualsOn&&mode==='live'")
        assert run('toys.size')==size and not run('sandbox.held')
    p.keyboard.press('Escape')
    p.wait_for_function("mode==='idle'")
    p.set_viewport_size(dict(width=390,height=844))
    p.emulate_media(reduced_motion='reduce')
    assert run('document.body.scrollWidth<=innerWidth')
    click('action');p.wait_for_function("mode==='live'")
    assert run("session.seed")!=first
    # Shorten the deadline only for end-of-playback coverage in this test.
    run("document.body.classList.add('dark'); session.node.port.postMessage({timer:1.2})")
    p.wait_for_function("mode==='idle'")
    assert run("document.body.classList.contains('dark')")
    assert not errors,errors
    print('Local audio, gain, timers, pause, darkness, restart and fade passed.')
    p.goto((Path(__file__).parent/'Moonlit Cove.html').resolve().as_uri())
    assert p.title()=="Moonlit Cove"
    assert not errors,errors
    p.focus('#action')
    p.keyboard.press('Enter')
    p.wait_for_function("mode==='live'")
    topic('Rest')
    p.click('text=End playback')
    p.wait_for_function("mode==='idle' && panel.hidden")
    assert not errors,errors
    # Once the bowl shows, what it can do without follows, one at a time. The
    # picture may ask for one more in between: a sleeper blows a bubble.
    p=b.new_page(viewport=dict(width=1280,height=790))
    p.add_init_script('''{const fresh=new Set(),late=window.lateOnes=[],P=WebGL2RenderingContext.prototype,{linkProgram,useProgram}=P;
     P.linkProgram=function(one){fresh.add(one);return linkProgram.call(this,one)};
     P.useProgram=function(one){if(fresh.delete(one)&&document.body.classList.contains('lagoon'))late.push(performance.now());return useProgram.call(this,one)}}''')
    p.goto((Path(__file__).parent/'Moonlit Cove.html').resolve().as_uri())
    p.click('#action')
    p.wait_for_function("document.body.classList.contains('lagoon')",timeout=60000)
    p.wait_for_timeout(2500)
    late=p.evaluate("lateOnes")
    assert all(c-a>200 for a,c in zip(late,late[2:])),late
    assert p.evaluate("+getComputedStyle(id('wait')).getPropertyValue('--full')")==1
    # A piece whose program is not ready yet shows as a pearl, never as a hole.
    p.evaluate("()=>{controls.set('sky','day',true);toys.drop(toys.all())}")
    for kind in p.evaluate("beadKinds.map((_,kind)=>kind).filter(kind=>![...toys.all()].length&&!scene.fit(kind))")[:4]:
        p.evaluate("kind=>{toys.drop(toys.all());window.big=toys.add([{kind,x:0,y:0,r:.4,still:1,ice:-2,mix:0,layers:[],scheme:-2,tint:'#ffffff'}])[0]}",kind)
        p.wait_for_function("water.locate(big)")
        # A canvas that is empty all over was read between two frames: only drawn ones count.
        darkest=p.evaluate('''()=>new Promise(done=>{let n=0,least=255;const small=document.createElement('canvas'),to=small.getContext('2d');small.width=small.height=1;
         const read=(...part)=>{to.drawImage(lagoon,...part,0,0,1,1);return Math.max(...to.getImageData(0,0,1,1).data.slice(0,3))};
         const look=()=>{const [x,y,r]=water.locate(big),by=lagoon.width/innerWidth;
          if(read(0,0,lagoon.width,lagoon.height)){least=Math.min(least,read((x-.3*r)*by,(y-.3*r)*by,.6*r*by,.6*r*by));n++}
          n<20?requestAnimationFrame(look):done(least)};requestAnimationFrame(look)})''')
        assert darkest>25,(kind,darkest)
    print('All the first bowl needs was ready before it showed. The rest followed in turn, with no holes.')
    b.close()
