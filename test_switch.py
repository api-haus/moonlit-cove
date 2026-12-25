"""The cove hands over to the bowl. Its texture worker is held back on purpose."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

probe = """
window.check={deep:0,nodes:0,bakes:0,hold:true,violations:[],shown:0};
window.Worker=class extends Worker {
 constructor(...args){
  super(...args);
  this.addEventListener('message',e=>{
   if(!e.data?.grain||!check.hold)return;
   e.stopImmediatePropagation();
   check.bakes++;
   window.finishBake=()=>{
    check.hold=false;
    this.dispatchEvent(new MessageEvent('message',{data:e.data}))
   };
  })
 }
};
window.AudioWorkletNode=class extends AudioWorkletNode {
 constructor(...args){
  super(...args);
  check.nodes++;window.audio=this.context;
  this.port.addEventListener('message',({data})=>{if(data.poses)check.time=data.t})
 }
};
const glDraw=WebGL2RenderingContext.prototype.drawArraysInstanced;
WebGL2RenderingContext.prototype.drawArraysInstanced=function(...args){
 const result=glDraw.apply(this,args);
 if(this.canvas.id==='lagoon' && this.isEnabled(this.DEPTH_TEST))check.deep++;
 return result
};
document.addEventListener('DOMContentLoaded',()=>{
 new MutationObserver(()=>{
  if(!document.body.classList.contains('lagoon')||check.shown)return;
  check.shown=performance.now();
  if(!check.deep)check.violations.push('shown before first draw');
  if(getComputedStyle(document.querySelector('#lagoon')).display==='none')check.violations.push('hidden bowl')
 }).observe(document.body,{attributes:true,attributeFilter:['class']})
})
"""

with sync_playwright() as pw:
    exe=next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/*/chrome-headless-shell'),None)
    flags=['--mute-audio','--enable-gpu','--use-angle=metal'] if sys.platform=='darwin' else ['--mute-audio','--enable-unsafe-swiftshader']
    browser=pw.chromium.launch(executable_path=str(exe) if exe else None,args=flags)
    for target in sys.argv[1:] or ['Moonlit Cove.html','dist/index.html']:
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,device_scale_factor=2)
        page.set_default_timeout(12000)
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.on('console',lambda msg:print(msg.text) if msg.type=='error' else None)
        page.add_init_script(probe)
        page.goto(Path(target).resolve().as_uri())
        page.tap('#action')
        # Sound starts at once. The cove stays until the bowl has something to show.
        page.wait_for_function('window.finishBake!==undefined&&check.time>.3')
        clock=page.evaluate('audio.currentTime')
        page.wait_for_timeout(350)
        assert page.evaluate('check.shown===0&&check.deep===0&&audio.currentTime')>clock
        page.evaluate('window.released=performance.now();finishBake()')
        page.wait_for_function('check.shown>0')
        # Pictures of the balls come from the same renderer.
        assert page.evaluate("[...document.querySelectorAll('#tray canvas')].every(c=>c.getContext('2d').getImageData(56,56,1,1).data[3]===255)")
        # Pausing and playing again keeps the renderer.
        # The controls may have faded while the bowl was made.
        page.mouse.move(195,400);page.wait_for_function("!document.body.classList.contains('quiet')")
        page.tap('#action')
        page.wait_for_function("audio.state==='suspended'")
        page.tap('#action')
        frames=page.evaluate('check.deep')
        page.wait_for_function('n=>check.deep>n',arg=frames)
        result=page.evaluate('check')
        assert result['nodes']==result['bakes']==1
        assert not result['violations'] and not errors,(result,errors)
        assert page.evaluate("audio.state==='running'")
        print(target,'bowl shown',round(page.evaluate('check.shown-released')),'ms after its textures')
        page.close()
    browser.close()
