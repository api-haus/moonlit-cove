"""Draw the 3D bowl on a fixed path, then save frames or time each GPU pass.

  python bench_bowl.py capture OUT [--src DIR] [--size 1280x800] [--quality auto] [--frames 60,64,68]
  python bench_bowl.py pace    [--src DIR] [--cdp URL]
  python bench_bowl.py profile [--src DIR] [--cdp http://127.0.0.1:9333] [--frames 600]

The same poses, clock and strokes reach every run, so two source trees can be compared
directly. --cdp times the scene inside a browser that is already running, such as Chrome
on a Steam Deck reached through an SSH tunnel.
"""
import argparse, base64, json, os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

FILL = int(os.environ.get('FILL', 4))
MARK = os.environ.get('MARK', '-1')  # MARK=6+i%6 gives each ball a carved mark
KIND = os.environ.get('KIND', 'i%16==7?11:i%16==3?13:i%32==21?14:i%16==12?15:i%8==1?16:i%11')  # KIND=9 fills the bowl with every gem in turn
PAGE = r"""
const waterSize=()=>{const r=Math.min(innerWidth,innerHeight);return [innerWidth/r,innerHeight/r]};
const light={night:NIGHT,hue:0,relief:.32,thickness:1,brightness:1,ultra:1,mist:1,snow:1,fairy:1,season:almanac(new Date(),'SEASON'),sparkle:1,hour:HOUR,zoom:ZOOM};
const names=new Map(),spans=new Map(),live=[],spare=[];
let gl,made,timer,timing='',each=[];
function label(fn){return (...a)=>{const o=fn(...a);for(const k in o)if(typeof o[k]==='function'){const make=o[k];o[k]=()=>{const made=make();names.set(made,k);return made}}else names.set(o[k],k);return o}}
bowlShaders=label(bowlShaders);radiancePrograms=label(radiancePrograms);
if(typeof framePrograms!=='undefined')framePrograms=label(framePrograms);
const plainGL=bowlGL;
bowlGL=(make=>context=>{
 const g=made=make(gl=context),draw=g.draw;
 timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 g.draw=(shader,dest,...rest)=>{
  if(timing!=='passes'||!timer)return draw(shader,dest,...rest);
  const query=spare.pop()||gl.createQuery();
  gl.beginQuery(timer.TIME_ELAPSED_EXT,query);draw(shader,dest,...rest);gl.endQuery(timer.TIME_ELAPSED_EXT);
  live.push([names.get(shader)||'other',query])
 };
 return g
})(bowlGL);
// The scene has as many pixels as asked for. The passes are timed from here.
createMeter=()=>({begin(){},end(){},dots:()=>DOTS});
const N=COUNT,poses=new Float32Array(N*5),wet=new Float32Array(N*4);
const session={seed:82487,palette:makeBowlPalette(82487)};
const bowl={ids:Array.from({length:N},(_,i)=>i),poses,surface:wet,
 pieces:Array.from({length:N},(_,i)=>({look:i,kind:KIND,stone:KIND===9?i%8:-1,tint:null,day:20813,scheme:-1,flown:0,mix:MIXED,way:-1,hat:-1,hair:HAIR,layers:null,ice:ICED,mark:MARK,dye:-1,glow:1}))};
function place(t){
 const [bx,by]=waterSize(),cols=Math.round(Math.sqrt(N*bx/by)),rows=Math.ceil(N/cols);
 for(let i=0;i<N;i++){
  const c=i%cols,r=i/cols|0,s=1.7*i;
  const x=((c+.5+.13*Math.sin(s*3))/cols*2-1)*bx*.88,y=((r+.5+.13*Math.cos(s*5))/rows*2-1)*by*.86;
  const speed=i%5?1:3.4;
  poses.set([x+.055*speed*.5*Math.sin(t*.8*speed+s),y+.05*speed*.5*Math.cos(t*.63*speed+s*2),
             (bowl.pieces[i].kind===11?1.9:.9)*(N>22?.47*Math.min(2*bx/cols,2*by/rows)*(1+.08*Math.sin(s)):.095+.055*((i*37%19)/19)),.35*Math.sin(t*.5+s)+s,.25+.2*Math.sin(t*2+s)],i*5);
  wet.set([.3*Math.sin(t*1.7+s),.3,i%2?1:-1,N>22&&i%5===0?.05+.04*Math.sin(t+s):0],i*4)
 }
}
let view,index=0;
async function start(){view=await createBowlView(document.querySelector('canvas'));await view.dressed;await made.ready();
 // Each frame asks for what it lacks.
 for(let k=0;k<4;k++){frame('auto');await view.settle?.()}
 const g=plainGL(gl);
 filler={g,pass:g.pass(`void main(){float x=uv.x;for(int i=0;i<400;i++)x=sin(x*1.7+uv.y);color=vec4(x);}`),dest:g.target(1024,1024,'RGBA8')};
 await g.ready()
}
function frame(quality){
 const t=index/60,[bx,by]=waterSize();place(t);
 if(index%6===0)view.touch(.7*bx*Math.sin(t*2.1),.62*by*Math.cos(t*1.7));
 if(TOOL>=0)view.beam?.([0,0,TOOL]);
 view.render(5000+index*1000/60,bowl,session,{...light,quality},{held:true,fire:{of:p=>p.look%100<FIRED?[524800,.8,.3,1]:null}});index++
}
function capture(until,quality){
 while(index<until)frame(quality);
 return document.querySelector('canvas').toDataURL()
}
function collect(){
 if(gl.getParameter(timer.GPU_DISJOINT_EXT)){for(const [,q] of live.splice(0))spare.push(q);return}
 while(live.length&&gl.getQueryParameter(live[0][1],gl.QUERY_RESULT_AVAILABLE)){
  const [name,q]=live.shift();spare.push(q);
  const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;
  spans.set(name,(spans.get(name)||0)+ms);if(name==='frame')each.push(ms)
 }
}
const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});
// Untimed work after each frame. A light frame would otherwise let the GPU
// slow its clock, and the same work would take longer the less there was.
let filler;
function fill(rounds){
 for(let k=0;k<rounds;k++)filler.g.draw(filler.pass,filler.dest,{})
}
// Two frames in flight. With the GPU saturated its clocks stay up and the
// interval between completions is the cost of one displayed frame.
async function burst(count,quality,passes){
 timing=passes||'';spans.clear();each=[];
 const fences=[],js=[],from=index,begin=performance.now();
 while(index<from+count){
  const a=performance.now();
  // One timer round the whole frame, as passes cannot be timed inside it.
  const whole=timing==='frame'&&(spare.pop()||gl.createQuery());
  if(whole)gl.beginQuery(timer.TIME_ELAPSED_EXT,whole);
  frame(quality);
  if(whole){gl.endQuery(timer.TIME_ELAPSED_EXT);live.push(['frame',whole])}
  js.push(performance.now()-a);
  if(passes)fill(FILL);
  fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0));gl.flush();
  while(fences.length>1){
   const s=gl.getSyncParameter(fences[0],gl.SYNC_STATUS);
   if(s===gl.SIGNALED)gl.deleteSync(fences.shift());
   // Spinning would spend the power the GPU needs for its clock.
   else await(passes?new Promise(r=>setTimeout(r,2)):tick())
  }
  if(passes)collect()
 }
 const total=(performance.now()-begin)/count;
 if(passes)for(let k=0;k<200&&live.length;k++){await new Promise(r=>setTimeout(r,5));collect()}
 js.sort((a,b)=>a-b);
 return {frame:total,js:js[count>>1],each:each.sort((a,b)=>a-b),passes:Object.fromEntries([...spans].map(([k,v])=>[k,v/count]))}
}
// Paced by the display, as the page is.
function paced(ms,quality){
 return new Promise(done=>{
  const gaps=[];let last,begin;
  requestAnimationFrame(function step(now){
   begin??=now;if(last)gaps.push(now-last);last=now;frame(quality);
   if(now-begin<ms)requestAnimationFrame(step);
   else{gaps.sort((a,b)=>a-b);done({hz:1000*gaps.length/(now-begin),p95:gaps[gaps.length*.95|0],worst:gaps.at(-1),late:gaps.filter(v=>v>25).length})}
  })
 })
}
"""

def page_html(src, look, count=22):
    parts = [(src/f'{n}.js').read_text() for n in ('seasons','tides','bead-art','merging','stencils','characters','sweets','mixing','occasions','flip','suds','bowl-gl','radiance','shore-shading','fluff-shading','ascend','bird','festive-shading','air','bath','burning','bursts','rays','sprinkles','vapor','flyby','hair-shading','bowl-shading','bowl-frame','bowl-view')
             if (src/f'{n}.js').exists()]
    for image in (src/'textures').glob('*.avif'):
        data = 'data:image/avif;base64,'+base64.b64encode(image.read_bytes()).decode()
        parts = [part.replace(f'./textures/{image.name}', data) for part in parts]
    script = '\n'.join([*parts, PAGE.replace('MIXED', os.environ.get('MIXED','null')).replace('FIRED', os.environ.get('FIRE','0')).replace('HAIR', os.environ.get('HAIR','-1')).replace('DOTS', os.environ.get('DOTS','1100000')).replace('ZOOM', os.environ.get('ZOOM','0')).replace('TOOL', os.environ.get('TOOL','-1')).replace('SEASON', os.environ.get('SEASON','christmas')).replace('HOUR', os.environ.get('HOUR','undefined')).replace('NIGHT', json.dumps(look == 'night')).replace('COUNT', str(count)).replace('FILL', str(FILL)).replace('KIND===9?i%8:-1', 'i%8' if KIND == '9' else '-1').replace('KIND', KIND).replace('ICED', os.environ.get('ICED','-2')).replace('mark:MARK', 'mark:'+MARK)]).replace('</', '<\\/')
    return f'<!doctype html><style>html,body{{margin:0;background:#000;overflow:hidden}}canvas{{width:100vw;height:100vh;display:block}}</style><canvas></canvas><script>{script}</script>'

def show(passes):
    for name, ms in sorted(passes.items(), key=lambda kv: -kv[1]):
        print(f'  {name:10} {ms:6.3f} ms GPU per frame')
    print(f'  {"sum":10} {sum(passes.values()):6.3f} ms GPU per frame')

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('mode', choices=['capture', 'profile', 'passes', 'pace', 'close'])
    ap.add_argument('out', nargs='?', type=Path)
    ap.add_argument('--src', type=Path, default=Path(__file__).parent)
    ap.add_argument('--size', default='1280x800')
    ap.add_argument('--ratio', type=float, default=1)
    ap.add_argument('--count', type=int, default=58)
    ap.add_argument('--look', default='night', choices=['night', 'day'])
    ap.add_argument('--quality', default='auto')
    ap.add_argument('--frames', default='')
    ap.add_argument('--cdp')
    a = ap.parse_args()
    w, h = map(int, a.size.split('x'))
    with sync_playwright() as pw:
        if a.cdp:
            browser = pw.chromium.connect_over_cdp(a.cdp)
            if a.mode == 'close':
                return browser.new_browser_cdp_session().send('Browser.close')
        else:
            exe = shutil.which('google-chrome') or next((str(p) for p in
                (Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/*/chrome-headless-shell')), None)
            angle = os.environ.get('ANGLE') or ('metal' if shutil.which('sw_vers') else 'vulkan')
            browser = pw.chromium.launch(executable_path=exe, args=['--headless=new', '--enable-gpu',
                '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', f'--use-angle={angle}'])
        context = browser.new_context(viewport=dict(width=w, height=h), device_scale_factor=a.ratio)
        p = context.new_page()
        p.set_default_timeout(120000)
        p.on('console', lambda m: print(m.type, m.text) if m.type in ('error', 'warning') else None)
        p.on('pageerror', lambda e: print('page error', e))
        p.set_content(page_html(a.src, a.look, a.count))
        p.evaluate('start()')
        if a.mode == 'capture':
            a.out.mkdir(parents=True, exist_ok=True)
            for n in map(int, (a.frames or '90').split(',')):
                data = p.evaluate('([n,q])=>capture(n,q)', [n, a.quality])
                (a.out/f'{n:04}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        elif a.mode == 'pace':
            p.evaluate('([n,q])=>burst(n,q,false)', [120, a.quality])
            for run in range(3):
                r = p.evaluate('([ms,q])=>paced(ms,q)', [4000, a.quality])
                print(f"paced {run+1}: {r['hz']:.1f} Hz, p95 {r['p95']:.1f} ms, worst {r['worst']:.1f} ms, late {r['late']}")
        elif a.mode == 'passes':
            count = int(a.frames or 200)
            p.evaluate("([n,q])=>burst(n,q,'')", [60, a.quality])
            show(p.evaluate("([n,q])=>burst(n,q,'passes')", [count, a.quality])['passes'])
        else:
            count = int(a.frames or 400)
            p.evaluate('([n,q])=>burst(n,q,false)', [120, a.quality])
            size = p.evaluate("(()=>{const c=document.querySelector('canvas');return [c.width,c.height,c.dataset.quality]})()")
            print(p.evaluate("gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)"), size)
            for run in range(3):
                r = p.evaluate('([n,q])=>burst(n,q,false)', [count, a.quality])
                print(f"run {run+1}: {r['frame']:.2f} ms per frame at full load, {r['js']:.2f} ms JavaScript")
            client = context.new_cdp_session(p)
            client.send('Profiler.enable'); client.send('Profiler.setSamplingInterval', dict(interval=100))
            client.send('Profiler.start')
            p.evaluate('([n,q])=>burst(n,q,false)', [count, a.quality])
            trace = client.send('Profiler.stop')['profile']
            own, names = {}, {n['id']: n['callFrame']['functionName'] or '(anonymous)' for n in trace['nodes']}
            for node, dt in zip(trace['samples'], trace['timeDeltas']):
                own[names[node]] = own.get(names[node], 0) + dt/1000/count
            for name, ms in sorted(own.items(), key=lambda kv: -kv[1])[:12]:
                print(f'  {name:26} {ms:6.3f} ms JavaScript per frame')
            for run in range(3):
                each = p.evaluate("([n,q])=>burst(n,q,'frame')", [count, a.quality])['each']
                print(f'  whole frame {run+1}: median {each[len(each)//2]:.2f} ms GPU, mean {sum(each)/len(each):.2f}, 95th percentile {each[int(len(each)*.95)]:.2f}')
            r = p.evaluate("([n,q])=>burst(n,q,'passes')", [count, a.quality])
            show(r['passes'])
        print('GL error', p.evaluate('gl.getError()'))
        context.close()

if __name__ == '__main__':
    main()
