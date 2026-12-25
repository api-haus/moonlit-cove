"""Exercise the real audio worklet with simulated visibility and OS controls."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

target = Path(sys.argv[1] if len(sys.argv)>1 else 'Moonlit Cove.html')
with sync_playwright() as pw:
    exe = next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'), None)
    browser = pw.chromium.launch(executable_path=str(exe) if exe else None, args=['--mute-audio']+(['--enable-gpu','--use-angle=metal'] if sys.platform=='darwin' else []))
    page = browser.new_page(viewport=dict(width=390,height=844),has_touch=True)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script("""
    window.remote={};
    Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}});
    Object.defineProperty(navigator,'mediaSession',{value:{
      setActionHandler(key,fn){remote[key]=fn}
    }});
    window.setHidden=hidden=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
      document.dispatchEvent(new Event('visibilitychange'))
    };
    window.counts={frames:0,poses:0,draws:0};
    const raf=window.requestAnimationFrame;
    window.requestAnimationFrame=fn=>{counts.frames++;return raf(fn)};
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(...args){counts.draws++;return post.apply(this,args)};
    window.AudioContext=class extends AudioContext{
      constructor(opts){
        window.initialType=navigator.audioSession.type;
        super(opts);window.audioClock=this;
        window.tap=this.createAnalyser();
        // A single short window can land between two quiet taps.
        tap.fftSize=16384
      }
      createGain(){const gain=super.createGain();gain.connect(tap);return gain}
    };
    window.AudioWorkletNode=class extends AudioWorkletNode{
      constructor(...args){
        super(...args);window.node=this;
        this.port.addEventListener('message',({data})=>{if(data.poses)counts.poses++})
      }
    };
    window.signal=()=>{
      const a=new Float32Array(tap.fftSize);tap.getFloatTimeDomainData(a);
      return Math.max(...a.map(Math.abs))
    };
    """)
    page.goto(target.resolve().as_uri())
    run=page.evaluate
    page.touchscreen.tap(110,240)
    page.wait_for_function("counts.poses>10 && signal()>.001",timeout=10000)
    # Setting the bowl up polls the shader compiler every frame, hidden or not.
    page.wait_for_function("document.body.classList.contains('lagoon')",timeout=30000)
    assert run("initialType==='playback' && navigator.mediaSession.metadata.title==='Moonlit Cove'")
    run("document.querySelector('#screen').value='1'; setHidden(true)")
    page.wait_for_timeout(250)
    before=run('counts')
    t=run('audioClock.currentTime')
    page.set_viewport_size(dict(width=844,height=390))
    page.wait_for_timeout(1250)
    assert run('counts')==before,(before,run('counts'))
    assert run("audioClock.currentTime")>t+.7
    page.wait_for_function("signal()>.0001",polling=50,timeout=2000)
    assert run("document.body.classList.contains('blackout') && !document.getAnimations().length")
    run('remote.pause()')
    page.wait_for_function("audioClock.state==='suspended' && navigator.mediaSession.playbackState==='paused'",polling=50)
    run('remote.play()')
    page.wait_for_function("audioClock.state==='running' && navigator.mediaSession.playbackState==='playing'",polling=50)
    page.wait_for_timeout(300)
    assert run('counts')==before
    run('setHidden(false)')
    page.wait_for_function(f"counts.poses>{before['poses']+3} && counts.frames>{before['frames']}")
    assert run("!document.body.classList.contains('dark')")
    page.wait_for_function("signal()>.0001",polling=50,timeout=2000)
    run("setHidden(true); node.port.postMessage({timer:1.2})")
    page.wait_for_function("audioClock.state==='closed'",polling=100,timeout=7000)
    assert run("navigator.audioSession.type==='auto' && !remote.play && document.body.classList.contains('blackout')")
    assert not errors,errors
    print('Background audio, zero visual work, media controls, restore and sleep timer passed.',before)
    browser.close()
