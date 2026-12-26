"""Run the packaged 3D bowl with the real audio clock and browser touch events."""
from pathlib import Path
from statistics import quantiles
from sys import argv, platform
from playwright.sync_api import sync_playwright

target = Path(argv[1] if len(argv)>1 else 'dist/index.html').resolve().as_uri()
profile = '--profile' in argv
flags = ['--mute-audio','--enable-gpu']
if platform=='darwin':
    flags += ['--use-angle=metal','--ignore-gpu-blocklist']
else:
    flags += ['--enable-unsafe-swiftshader']

instrument = """
window.stats={draw:[],poses:[],tiers:[],strokes:[],grabs:[]};
const draw=WebGL2RenderingContext.prototype.drawArraysInstanced;
WebGL2RenderingContext.prototype.drawArraysInstanced=function(...args){
 // The shore, 24 corners of it, is laid over the pool once in a frame, behind the pieces.
 if(this.canvas.id==='lagoon' && args[2]===24 && this.isEnabled(this.BLEND) && this.isEnabled(this.DEPTH_TEST) && this.getParameter(this.BLEND_SRC_RGB)===this.SRC_ALPHA){
  stats.draw.push(performance.now());stats.tiers.push(this.canvas.dataset.quality);
 }
 return draw.apply(this,args)
};
window.order=[];
const upload=WebGL2RenderingContext.prototype.texSubImage2D;
WebGL2RenderingContext.prototype.texSubImage2D=function(...args){
 // The other upload is the table of pieces, 26 rows high.
 if(this.canvas.id==='lagoon' && args[5]!==26)window.flowField=args.at(-1);
 return upload.apply(this,args)
};
const post=MessagePort.prototype.postMessage;
MessagePort.prototype.postMessage=function(m,...args){
 if(m?.stir)stats.strokes.push(m.stir);
 if(m?.grab)stats.grabs.push(m.grab);
 if(m?.projection)window.project=m.projection;
 return post.call(this,m,...args)
};
window.AudioWorkletNode=class extends AudioWorkletNode{
 constructor(...args){
  super(...args);
  window.project=args[2].processorOptions.projection;
  window.audio=this.context;
  this.port.addEventListener('message',({data})=>{
   if(data.poses){
    stats.poses.push(performance.now());window.poses=data.poses;window.order=data.ids;
    window.film=data.surface;
   }
  })
 }
};
window.crypto.getRandomValues=a=>{a[0]=82487;return a};
"""

def rate(stamps):
    assert len(stamps)>2
    intervals=[b-a for a,b in zip(stamps,stamps[1:])]
    return round(1000*len(intervals)/(stamps[-1]-stamps[0]),1),round(quantiles(intervals,n=100)[94],1)

with sync_playwright() as pw:
    exe=next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/*/chrome-headless-shell'),None)
    browser=pw.chromium.launch(executable_path=str(exe) if exe else None,args=flags)
    p=browser.new_page(viewport=dict(width=390,height=844),device_scale_factor=3,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:print(msg.text) if msg.type=='error' else None)
    p.set_default_timeout(10000)
    p.add_init_script(instrument)
    p.goto(target)
    p.click('#rail [data-topic=Bowl]')
    p.get_by_role('slider',name='Balls',exact=True).fill('22')
    p.click('#rail [data-topic=Rest]')
    p.click('#screen [value="1"]')
    p.click('#close')
    p.click('#action')
    p.wait_for_function('stats.draw.length>=8&&window.film')
    assert p.locator('canvas:not(.face,#ascent canvas)').count()==3 and '2D' not in p.locator('body').inner_text()
    assert p.evaluate('film.length===88&&poses.length===110&&project[0]>0')
    print(p.evaluate("""()=>{const gl=lagoon.getContext('webgl2');
      return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
              lagoon.width,lagoon.height]}"""),flush=True)
    if profile:
        for mode in ['auto','battery','high']:
            p.eval_on_selector(f'#quality [value={mode}]','e=>e.click()')
            p.mouse.move(165,410)
            p.mouse.down()
            p.evaluate("""()=>{stats.draw=[];stats.poses=[];stats.tiers=[];stats.strokes=[];
             window.stirTimer=setInterval(()=>{
              const a=performance.now()*.004;
              document.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,isPrimary:true,
                clientX:195+122*Math.sin(a),clientY:420+248*Math.cos(a)}))
             },33)}""")
            p.wait_for_timeout(30000 if mode=='auto' else 10000)
            p.evaluate('clearInterval(stirTimer)')
            p.mouse.up()
            stats=p.evaluate('stats')
            assert len(stats['strokes'])>200
            print(mode,'draw Hz, p95 ms',rate(stats['draw']),'pose Hz, p95 ms',rate(stats['poses']),
                  'tiers',set(stats['tiers']),'strokes',len(stats['strokes']),flush=True)
        p.wait_for_timeout(6000)
        p.evaluate('stats.draw=[]')
        p.wait_for_timeout(7000)
        print('Idle draw Hz, p95 ms',rate(p.evaluate('stats.draw')),flush=True)
    p.wait_for_function("document.body.classList.contains('dim')")
    client=p.context.new_cdp_session(p)
    def touch(kind,x=0,y=0):
        client.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[] if kind=='End' else [dict(x=x,y=y)]))
    for w,h in [(390,844),(930,480)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_function('Math.abs(lagoon.width/lagoon.height-innerWidth/innerHeight)<.01')
        p.wait_for_timeout(350)
        # The largest under no button that is not gliding away.
        x,y,i=p.evaluate("""async()=>{
         const spots=()=>{
          const [scale,slope]=project,k=Math.min(innerWidth,innerHeight)/2;
          return new Map(order.map((id,i)=>{const [x,y,r]=poses.slice(5*i),far=1-y*slope;return [id,[innerWidth/2+x*k*scale/far,innerHeight/2+y*k*scale*Math.cos(.29)/far-.9*slope*innerHeight**2/(4*k),r*k*scale]]}))
         };
         for(let was=spots(),n=0;n<40;n++){
          await new Promise(done=>setTimeout(done,150));
          const now=spots(),calm=[...now].filter(([id,[x,y,r]])=>{const [u,v]=was.get(id)??[-99,0],on=document.elementFromPoint(x,y);return Math.hypot(x-u,y-v)<.2*r&&on&&!on.closest('.ui,#action')});
          if(calm.length){const [id,[x,y]]=calm.sort((a,b)=>b[1][2]-a[1][2])[0];return [x,y,order.indexOf(id)]}
          was=now
         }
        }""")
        grabs=p.evaluate('stats.grabs.length')
        touch('Start',x,y)
        p.wait_for_function("([i,n])=>stats.grabs.length===n+1&&stats.grabs.at(-1)[0]===order[i]",arg=[i,grabs])
        tx=x+(.26*w if x<w/2 else -.26*w)
        for j in range(1,15):
            touch('Move',x+(tx-x)*j/14,y)
        assert p.evaluate('stats.strokes.at(-1)[2]===1'), 'Touch cancelled during drag'
        # It hangs from where the finger took it, which is anywhere within it.
        p.wait_for_function('()=>{const i=5*order.indexOf(stats.grabs.at(-1)[0]),[x,y]=stats.strokes.at(-1);return Math.max(Math.abs(poses[i]-x),Math.abs(poses[i+1]-y))<1.05*poses[i+2]}')
        assert p.evaluate('flowField.some((v,i)=>i%4===2&&v>.06)')
        touch('End')
        assert not p.evaluate("document.body.classList.contains('handling')")
        assert p.evaluate("lagoon.getContext('webgl2').getError()===0")
        print(w,h,'projected drag, wake and release passed')
    p.mouse.move(37,72)
    # Night and day, then the lighter picture.
    p.click('#rail [data-topic=Light]')
    p.click('#sky [value=day]')
    p.wait_for_timeout(500)
    p.click('#sky [value=night]')
    p.click('#rail [data-topic=Rest]')
    p.click('#quality [value=battery]')
    p.wait_for_function('Number(lagoon.dataset.quality)<=1')
    p.emulate_media(reduced_motion='reduce')
    p.click('#close')
    p.evaluate('stats.draw=[]')
    p.wait_for_timeout(1100)
    n=len(p.evaluate('stats.draw'));assert 1<n<=18,n
    p.click('#action')
    p.wait_for_function("audio.state==='suspended'")
    frozen=p.evaluate("stats.draw.length")
    p.wait_for_timeout(350)
    assert p.evaluate("stats.draw.length")==frozen
    p.click('#action')
    p.wait_for_function('n=>stats.draw.length>n',arg=frozen)
    p.evaluate("""()=>{window.hiddenFlag=true;Object.defineProperty(document,'hidden',{get:()=>hiddenFlag});
                       document.dispatchEvent(new Event('visibilitychange'))}""")
    frozen,t=p.evaluate('[stats.draw.length,audio.currentTime]')
    p.wait_for_timeout(400)
    assert p.evaluate('stats.draw.length')==frozen and p.evaluate('audio.currentTime')>t
    p.evaluate("hiddenFlag=false;document.dispatchEvent(new Event('visibilitychange'))")
    p.wait_for_function('n=>stats.draw.length>n',arg=frozen)
    p.evaluate("window.lose=lagoon.getContext('webgl2').getExtension('WEBGL_lose_context');lose.loseContext()")
    p.wait_for_function("getComputedStyle(lagoon).display==='none'&&document.querySelector('#error').textContent")
    frozen=p.evaluate('stats.draw.length')
    p.evaluate('lose.restoreContext()')
    p.wait_for_function('n=>stats.draw.length>n&&getComputedStyle(lagoon).display==="block"&&!document.querySelector("#error").textContent',arg=frozen)
    assert p.evaluate("audio.state==='running'")
    assert not errors,errors
    print('Day, saver, reduced motion, pause, hidden playback, context loss and recovery passed')
    browser.close()
