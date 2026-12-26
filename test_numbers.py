"""Every number the renderer writes is a number. After each draw, looks through
what it drew on, and names the shader that left a NaN or an infinity there.

    python test_numbers.py [HTML]
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import sys

from playwright.sync_api import sync_playwright

here = Path(__file__).parent
source = Path(sys.argv[1] if len(sys.argv) > 1 else here / 'Moonlit Cove.html').read_text()
DRAW = ' function draw(shader,dest,params,instances,corners){'
SHOW = 'present(exposure,sparkle,fresh,veil,over,last=finish,deck,stand){'
for mark in (DRAW, SHOW):
    assert source.count(mark) == 1, mark
source = source.replace(DRAW, DRAW + """
  const its=window.watched?watched(params):params;plainDraw(shader,dest,its,instances,corners);
  if(window.watched&&shader.uniforms&&dest?.fb)looked(gl,shader,dest)}
 function plainDraw(shader,dest,params,instances,corners){""").replace(SHOW, SHOW + 'window.shown?.();')

WATCH = """()=>{
 window.bad={};window.seen=new Set();let frames=0,left=0,turn=0;const had=new WeakMap();
 window.shown=()=>{frames++;if(left&&!--left)window.watched=null};
 window.stand=()=>frames=0;window.moved=()=>frames;window.done=()=>!left;
 // Eight of what flies over, one of them a drop that bursts, further each time.
 const eight=f=>Float32Array.from({length:32},(_,i)=>f(i>>2)[i&3]);
 const flown=()=>({flight:eight(i=>[-1.2+.8*(i&3),i>3?.5:-.5,.3,.12]),bearing:eight(i=>[i===7?1:i,.7*i,i===1||i===7?.2+.75*(turn/6%1):0,.1]),quirk:eight(i=>[(i*.37+turn*.13)%1,.7*i+.4*turn,i===1||i===7?.05+.92*((turn+i)/6%1):0,.2])});
 window.look=n=>{left=n;const craft=flown();turn++;window.watched=params=>params.flight?{...params,...craft}:params};
 window.looked=(gl,shader,dest)=>{
  const {w,h}=dest,name=shader.body.replace(/\\s+/g,' ').slice(-90);seen.add(shader);
  gl.bindFramebuffer(gl.FRAMEBUFFER,dest.fb);
  const about=(at,what)=>gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER,at,what),counts=had.get(dest)??[];had.set(dest,counts);
  for(let a=0;a<4;a++){
   const at=gl.COLOR_ATTACHMENT0+a;
   if(about(at,gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE)!==gl.TEXTURE)break;
   if(about(at,gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE)!==gl.FLOAT)continue;
   const all=new Float32Array(4*w*h);gl.readBuffer(at);gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,all);
   let wrong=0;for(const v of all)if(v-v!==0)wrong++;
   if(wrong>(counts[a]??0))bad[name]=Math.max(bad[name]??0,wrong);
   counts[a]=wrong
  }
  gl.readBuffer(gl.COLOR_ATTACHMENT0)
 }
}"""
# Ten to a bowl, every kind and every gem.
BOWL = """n=>{toys.drop(toys.all());const all=beadKinds.flatMap((_,kind)=>Array.from({length:kind===9?skinsOf[kind].length:1},(_,stone)=>({kind,stone:kind===9?stone:-1}))),part=all.filter((_,i)=>i%4===n);
 toys.add(part.map((p,i)=>({...p,x:-1.1+.55*(i%5),y:i<5?-.4:.4,r:.24,ice:-1})));return Promise.all([...new Set(part.map(p=>p.kind))].map(k=>water.ready?.(k)))}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


with TemporaryDirectory() as folder, sync_playwright() as pw:
    root = Path(folder)
    (root / 'index.html').write_text(source)
    for name in ('textures', 'days'):
        (root / name).symlink_to((here / name).resolve())
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=folder))
    Thread(target=server.serve_forever, daemon=True).start()
    installed = Path.home() / 'Library/Caches/ms-playwright'
    bundled = next(installed.glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'), None)
    browser = pw.chromium.launch(executable_path=str(bundled) if bundled else None, args=['--mute-audio'] + (['--enable-gpu', '--use-angle=metal'] if bundled else []))
    page = browser.new_page(viewport={'width': 720, 'height': 480})
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('#action')
    page.wait_for_function("document.body.classList.contains('lagoon')")
    page.evaluate(WATCH)

    def look(frames):
        page.evaluate('stand()')
        page.wait_for_function('moved()>3')
        page.evaluate('n=>look(n)', frames)
        page.wait_for_function('done()')

    for turn, sky in enumerate(('night', 'day')):
        page.evaluate("sky=>{controls.set('sky',sky,true);controls.set('scale',0,true)}", sky)
        for part in range(4):
            page.evaluate(BOWL, part)
            look(1)
        for scale in (6, 12, 18, 45, 100, 210):
            page.evaluate("v=>controls.set('scale',v,true)", scale + turn)
            page.wait_for_timeout(300)
            look(1)
    seen, bad = page.evaluate('[seen.size,bad]')
    browser.close()
    server.shutdown()
    assert not errors, errors[0]
    assert seen > 50, seen
    assert not bad, '\n'.join(f'{count} broken numbers after …{name}' for name, count in bad.items())
    print(f'PASS: {seen} shaders, every number a number')
