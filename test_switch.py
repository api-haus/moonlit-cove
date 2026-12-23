"""Exercise the one-tap handoff with a deliberately delayed texture worker."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

probe = """
window.check={flat:0,deep:0,nodes:0,bakes:0,hold:true,violations:[],switches:[]};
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
const flatDraw=CanvasRenderingContext2D.prototype.clearRect;
CanvasRenderingContext2D.prototype.clearRect=function(...args){
 if(this.canvas.id==='basin')check.flat++;
 return flatDraw.apply(this,args)
};
const glDraw=WebGL2RenderingContext.prototype.drawArraysInstanced;
WebGL2RenderingContext.prototype.drawArraysInstanced=function(...args){
 const result=glDraw.apply(this,args);
 if(this.canvas.id==='lagoon' && this.isEnabled(this.DEPTH_TEST))check.deep++;
 return result
};
document.addEventListener('DOMContentLoaded',()=>{
 let wasDeep=false,flatCount=0,deepCount=0,requested=0;
 document.querySelector('#switchView').addEventListener('click',()=>requested=performance.now(),true);
 new MutationObserver(()=>{
  const deep=document.body.classList.contains('lagoon');
  if(wasDeep===deep)return;
  const frame=deep?check.deep:check.flat;
  if(frame<=(deep?deepCount:flatCount))check.violations.push('shown before first draw');
  if(getComputedStyle(document.querySelector(deep?'#lagoon':'#basin')).display==='none')
    check.violations.push('hidden destination');
  check.switches.push([deep?'3D':'2D',Math.round(performance.now()-requested)]);
  wasDeep=deep;flatCount=check.flat;deepCount=check.deep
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
        page.goto(Path(target).resolve().as_uri()+'#2d')
        page.tap('#action')
        page.wait_for_function('check.flat>=3')
        button=page.locator('#switchView')
        assert button.get_attribute('aria-label')=='Switch to 3D'
        button.tap()
        page.wait_for_function('window.finishBake!==undefined')
        count,clock=page.evaluate('[check.flat,audio.currentTime]')
        page.wait_for_function('n=>check.flat>=n+5',arg=count)
        assert page.evaluate("!document.body.classList.contains('lagoon')&&check.deep===0")
        assert page.evaluate('audio.currentTime')>clock
        # Cancel while the worker is pending. Completion may cache resources
        # but must never override the last requested mode.
        button.tap()
        page.evaluate('finishBake()')
        page.wait_for_timeout(350)
        assert page.evaluate('check.switches.length===0 && check.deep===0')
        button.tap()
        page.wait_for_function('check.switches.length===1')
        page.tap('#settings')
        page.select_option('#bowlView','azure')
        page.tap('#close')
        for i in range(4):
            button.tap()
            page.wait_for_function('n=>check.switches.length===n',arg=i+2)
        assert page.input_value('#bowlView')=='azure'
        result=page.evaluate('check')
        assert [s[0] for s in result['switches']]==['3D','2D','3D','2D','3D']
        assert result['nodes']==result['bakes']==1
        assert not result['violations'] and not errors,(result,errors)
        assert page.evaluate("audio.state==='running'")
        print(target,'cached switch times (ms)',result['switches'])
        page.close()
    browser.close()
