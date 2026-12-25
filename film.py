"""Film a slow way out, from the bowl to space, with the sound of the same instrument.

    uv run --no-env-file --no-project --with playwright python film.py OUT.mp4 [--sky night|day] [--seed N] [--size 1280x720] [--fps 30] [--stills DIR]

The real page runs on a clock of its own. For every frame its sound kernel plays
one frame's worth of sound, the page draws from what that kernel reports, and
both are kept. Nothing depends on how fast this computer is, and picture and
sound cannot drift apart.
"""
import argparse, base64, subprocess, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

# Zoom dial, seconds to rest there.
STOPS = [(0, 3.2), (20, 2.2), (36, 2.6), (50, 2.2), (70, 2.8), (87, 2.4), (105, 2.8), (122, 2.2), (140, 2.8), (156, 2.6), (170, 2.6), (182, 2.2), (190, 2.4), (205, 2.2), (210, 3.6)]
TRAVEL = 1.55

def journey():
    """Seconds, dial: rests with eased ways between."""
    keys, t = [], 0
    for i, (dial, rest) in enumerate(STOPS):
        if i: t += TRAVEL
        keys.append((t, dial)); t += rest; keys.append((t, dial))
    return keys, t

CLOCK = r"""
(() => {
 // A clock that moves only when told to.
 let now=1000,next=1;const asked=new Map();
 performance.now=()=>now;
 window.requestAnimationFrame=f=>{asked.set(next,f);return next++};
 window.cancelAnimationFrame=id=>asked.delete(id);
 let luck=SEED>>>0;Math.random=()=>{luck=luck+0x6D2B79F5|0;let t=Math.imul(luck^luck>>>15,1|luck);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 crypto.getRandomValues=a=>{a[0]=SEED;return a};
 // The sound worklet, on the same clock and in the same thread.
 const RATE=48000;let node=null;window.sampleRate=RATE;
 class Port{constructor(){this.onmessage=null;this.other=null}postMessage(data){const to=this.other;if(to.onmessage)to.onmessage({data:structuredClone(data)});else(to.held??=[]).push(data)}}
 window.AudioWorkletProcessor=class{constructor(){this.port=making}};
 let making,Kind;
 window.registerProcessor=(name,kind)=>{Kind=kind};
 window.AudioContext=class extends EventTarget{
  constructor(){super();this.state='running';this.currentTime=0;this.destination={};this.audioWorklet={addModule:async url=>{(0,eval)(decodeURIComponent(url.slice(url.indexOf(',')+1)))}}}
  resume(){return Promise.resolve()} suspend(){return Promise.resolve()} close(){return Promise.resolve()}
  createGain(){return {gain:{value:1,setTargetAtTime(){}},connect(to){return to},disconnect(){}}}
 };
 window.AudioWorkletNode=class{
  constructor(ctx,name,{processorOptions}){
   const here=new Port(),there=new Port();here.other=there;there.other=here;this.port=here;
   making=there;this.processor=new Kind({processorOptions});node=this;
   queueMicrotask(()=>{for(const data of here.held??[])here.onmessage?.({data})})
  }
  connect(to){return to} disconnect(){}
 };
 window.film={
  // One frame's worth of time: sound first, as in life, then the picture.
  step(ms){
   let sound=null;
   if(node){
    const n=Math.round(ms*RATE/1000),out=[new Float32Array(n),new Float32Array(n)];
    node.processor.process([],[out]);sound=out
   }
   now+=ms;
   const due=[...asked.values()];asked.clear();for(const f of due)f(now);
   return sound
  },
  // Sound as 16-bit stereo would lose the quiet parts: floats, base64.
  text(sound,level){
   const n=sound[0].length,both=new Float32Array(2*n);
   for(let i=0;i<n;i++){both[2*i]=level*sound[0][i];both[2*i+1]=level*sound[1][i]}
   const bytes=new Uint8Array(both.buffer);let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)
  }
 };
})();
"""

def main():
    a = argparse.ArgumentParser()
    a.add_argument('out'); a.add_argument('--sky', default='night'); a.add_argument('--seed', type=int, default=739451)
    a.add_argument('--size', default='1280x720'); a.add_argument('--fps', type=int, default=30); a.add_argument('--season', default='none')
    a.add_argument('--stills'); a.add_argument('--page', default=str(Path(__file__).parent/'Moonlit Cove.html')); a.add_argument('--seconds', type=float)
    a.add_argument('--gain', type=float, default=0, help='dB on the sound of the film')
    o = a.parse_args(); w, h = map(int, o.size.split('x'))
    keys, total = journey(); total = o.seconds or total
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        raw = Path(tmp)/'sound.f32'
        exe = next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell'), None)
        browser = pw.chromium.launch(executable_path=str(exe) if exe else None, args=['--mute-audio']+(['--enable-gpu', '--use-angle=metal'] if sys.platform == 'darwin' else []))
        page = browser.new_page(viewport={'width': w, 'height': h})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'warning' and 'Bowl' in m.text else None)
        page.add_init_script(CLOCK.replace('SEED', str(o.seed)))
        page.goto(Path(o.page).resolve().as_uri())
        page.evaluate("([sky,season])=>{controls.set('screen','1');controls.set('quality','high');controls.set('countdown','never');controls.set('season',season);controls.set('sky',sky);controls.way.know(210);controls.set('count',33)}", [o.sky, o.season])
        page.evaluate("()=>{const s=document.createElement('style');s.textContent='main,.ui,#say,.say,output{visibility:hidden!important;opacity:0!important}';document.head.append(s);play()}")
        # Shaders are built in real time. The page's own clock creeps meanwhile.
        began = time.monotonic()
        while not page.evaluate("()=>{film.step(1000/60);return document.body.classList.contains('lagoon')}"):
            assert time.monotonic()-began < 120, ('no picture', errors)
            time.sleep(.02)
        page.evaluate("()=>new Promise(done=>{const n=setInterval(()=>{film.step(1000/60)},8);setTimeout(()=>{clearInterval(n);done()},6000)})")
        page.evaluate(FILMING, [keys, o.fps, o.gain])
        pipe = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', str(o.fps), '-i', '-', '-vf', f'fade=t=in:d=1,fade=t=out:st={total-1.6}:d=1.6', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', str(Path(tmp)/'picture.mp4')], stdin=subprocess.PIPE)
        frames = round(total*o.fps)
        with raw.open('wb') as sound:
            for n in range(0, frames, 6):
                for i, (picture, heard) in enumerate(page.evaluate('([n,k])=>shoot(n,k)', [n, min(6, frames-n)])):
                    jpeg = base64.b64decode(picture); pipe.stdin.write(jpeg); sound.write(base64.b64decode(heard))
                    if o.stills and any(n+i == round((keys[2*j][0]+keys[2*j+1][0])/2*o.fps) for j in range(len(STOPS))):
                        Path(o.stills).mkdir(parents=True, exist_ok=True); (Path(o.stills)/f'{(n+i)/o.fps:05.1f}.jpg').write_bytes(jpeg)
                if n % 300 == 0: print(f'{n/o.fps:.0f} of {total:.0f} s, {time.monotonic()-began:.0f} s gone', flush=True)
        pipe.stdin.close(); assert pipe.wait() == 0
        assert not errors, errors
        browser.close()
        wav = Path(o.out).with_suffix('.wav')
        fades = f'afade=t=in:d=1.5,afade=t=out:st={total-2.5}:d=2.5'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', raw, '-af', fades, '-c:a', 'pcm_s24le', wav], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', Path(tmp)/'picture.mp4', '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', o.out], check=True)
    print(o.out, f'{total:.1f} s')

FILMING = r"""([keys,fps,gain1])=>{
 const at=t=>{for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const [a,x]=keys[i-1],[b,y]=keys[i],u=(t-a)/(b-a||1);return x+(y-x)*u*u*u*(u*(6*u-15)+10)}return keys.at(-1)[1]};
 let sent=-1;const level=gain()*10**(gain1/20),canvas=document.querySelector('#lagoon');
 window.shoot=async(n,count)=>{
  const all=[];
  for(let i=0;i<count;i++){
   const v=Math.round(at((n+i)/fps)*10)/10;
   if(v!==sent){sent=v;controls.set('scale',v)}
   const heard=film.text(film.step(1000/fps),level),frame=canvas.toDataURL('image/jpeg',.95);
   all.push([frame.slice(frame.indexOf(',')+1),heard])
  }
  return all
 }
}"""
if __name__ == '__main__': main()
