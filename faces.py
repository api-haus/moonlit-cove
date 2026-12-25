"""faces.py: take the small picture of every kind for the tray, from the real renderer, into textures/faces.avif.
Run again after changing how a kind looks: bash build.sh && .venv/bin/python faces.py [chrome flags]"""
import io, shutil, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

side = 112
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=Path(__file__).parent))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which('google-chrome'), args=['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', *sys.argv[1:]])
    p = b.new_page(viewport=dict(width=1000, height=800))
    p.goto(f'http://127.0.0.1:{server.server_port}/Moonlit%20Cove.html')
    p.click('#action')
    p.wait_for_function("document.body.classList.contains('lagoon')", timeout=60000)
    p.add_style_tag(content='main{display:none!important}')
    p.evaluate("()=>{for(const [k,v] of Object.entries({season:'none',sky:'day',screen:'0',snow:0,magnets:0,current:0,flyers:0}))controls.set(k,v)}")
    p.wait_for_timeout(3000)
    sheet = Image.new('RGB', (side * p.evaluate('facesDrawn'), side))
    # What foams comes last: its suds stay.
    for kind in sorted(range(sheet.width // side), key=lambda kind: kind in p.evaluate('[soapKind,bombKind]')):
        p.evaluate("kind=>{toys.drop(toys.all());toys.add([{...(kind<beadKinds.length?{kind}:{kind:sweetBody,mix:sweetMix(kind-beadKinds.length),look:7}),x:0,y:0,r:.42,still:1,stone:0,scheme:-2,layers:[],hat:-2,hair:-2}])}", kind)
        p.wait_for_timeout(1300)
        x, y, r = p.evaluate("()=>{const [x,y,r]=scene.locate(toys.all()[0]),s=Math.min(innerWidth,innerHeight);return [x*innerWidth,y*innerHeight,1.04*r*s]}")
        shot = Image.open(io.BytesIO(p.screenshot(clip=dict(x=x - r, y=y - r, width=2 * r, height=2 * r)))).convert('RGB')
        sheet.paste(shot.resize((side, side), Image.LANCZOS), (side * kind, 0))
    b.close()
out = Path(__file__).parent / 'textures/faces.avif'
sheet.save(out, quality=70, speed=2)
print(sheet.width // side, 'faces', out.stat().st_size, 'bytes')
