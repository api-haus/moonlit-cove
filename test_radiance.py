"""Check direction, occlusion and absorption on the actual WebGL2 cascade buffers."""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 exe=next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/*/chrome-headless-shell'),None)
 b=p.chromium.launch(executable_path=str(exe) if exe else None,args=['--enable-unsafe-swiftshader'])
 page=b.new_page()
 page.on('console',lambda msg:print(msg.text) if msg.type=='error' else None)
 for name in ('bowl-gl.js','radiance.js'):page.add_script_tag(path=name)
 result=page.evaluate('''async()=>{
 const gl=document.createElement('canvas').getContext('webgl2'),g=bowlGL(gl);
 const n=64,h=createRadiance(g,n);
 const shader=g.pass(`uniform float glass;void main(){
 color=vec4(0,0,0,1);
 if(abs(uv.x-.28)<.02&&abs(uv.y-.5)<.14)color=vec4(.85,.12,.04,0);
 if(abs(uv.x-.55)<.02&&abs(uv.y-.5)<.08)color=vec4(0,0,0,glass);
 }`);
 const params={swirl:g.texture(1,1),bounds:[1,1],extent:2,scope:[1,1],glass:0};
 await g.ready();
 h.update(shader,params);
 const data=new Float32Array(4);
 // Readings stay on the 0 to 255 scale the bounds below were set in.
 function get(x,y){gl.readPixels(x,y,1,1,gl.RGBA,gl.FLOAT,data);return [...data].map(v=>255*v)}
 const probes=[get(26,32),get(64+26,32),get(64+44,32),get(64+44,42),get(8,32)];
 probes.push(get(18,64+18),get(64+18,64+18),get(64+18,64+46));
 params.glass=.6;h.update(shader,params);probes.push(get(64+44,32));
 params.glass=1;h.update(shader,params);probes.push(get(64+44,32));
 return [gl.getError(),...probes]
}''')

 error,away,lit,shadow,edge,left,down,above,up,glass,open_ray=result
 assert not error and lit[0]>180 and left[0]>180 and away[0]<3
 assert min(down[0],up[0])>25 and above[0]<3,result
 assert shadow[0]<5 and edge[0]>30 and lit[0]>lit[1]>lit[2]
 assert shadow[0]<glass[0]<open_ray[0]
 print("Directional light probes",result)

 # Probe the actual bowl shaders with a stationary blue reflector. Disable
 # temporal blending in the solver to isolate re-injected diffuse light.
 page.add_script_tag(path="seasons.js")
 page.add_script_tag(path="tides.js")
 page.add_script_tag(path="bead-art.js")
 page.add_script_tag(path="merging.js")
 page.add_script_tag(path="stencils.js")
 page.add_script_tag(path="sweets.js")
 page.add_script_tag(path="mixing.js")
 page.add_script_tag(path="shore-shading.js")
 page.add_script_tag(path="festive-shading.js")
 page.add_script_tag(path="air.js")
 page.add_script_tag(path="bath.js")
 page.add_script_tag(path="burning.js")
 page.add_script_tag(path="bursts.js")
 page.add_script_tag(path="rays.js")
 page.add_script_tag(path="sprinkles.js")
 page.add_script_tag(path="vapor.js")
 page.add_script_tag(path="flyby.js")
 page.add_script_tag(path="fluff-shading.js")
 page.add_script_tag(path="bird.js")
 page.add_script_tag(path="hair-shading.js")
 page.add_script_tag(path="bowl-shading.js")
 error,profiles=page.evaluate('''async()=>{
 const gl=document.createElement('canvas').getContext('webgl2'),g=bowlGL(gl);
 const shaders=bowlShaders(g),programs=radiancePrograms(g);
 await g.ready();
 const neutral=g.texture(1,1,new Uint8Array([128,128,128,128])),still=g.texture(1,1);
 function sample(n){
  const h=createRadiance(g,n,programs);
  const params={bounds:[1,1],extent:2.12,scope:[1.05,1.05],wisps:new Float32Array(24),wispHues:new Float32Array(18),clock:0,zoom:0,fairy:0,lampHues:new Float32Array(15),relief:0,accent:[0,0,0],ultra:1,dial:[1,0],SUN:[0,0,1],SLANT:[0,0],lampHue:[1,1,1],skylight:1,beam:1,
   swirl:still,grain:neutral,night:1,lightSize:n,count:1,irradiance:g.target(n,n),
   flags:still,layers:still,stain:still,bath:0,blaze:still,hearth:still,spread:[1,1],nested:0,blazing:0,pieces:g.texture(1,30,new Float32Array([0,0,0,.26, 0,0,0,0, 0,0,1,0, ...Array(104).fill(0), -1,0,0,0]),false,'RGBA32F')};
  function solve(age){
   params.feedbackAge=age;
   params.radiance=h.update(shaders.medium,params);
   g.draw(shaders.integrate,params.irradiance,params);
   const pixels=new Float32Array(n*n*4);
   gl.readPixels(0,0,n,n,gl.RGBA,gl.FLOAT,pixels);
   // A patch of water just outside the unlit side of the bead.
   let local=0,count=0,total=0;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const blue=255*pixels[4*(y*n+x)+2];
    if(x>=.65*n&&x<.71*n&&Math.abs(y-n/2)<.06*n){local+=blue;count++}
    total+=blue;
   }
   return [local/count,total/(n*n)]
  }
  const cold=solve(0),bounce=solve(.08),reset=solve(0);
  h.dispose();g.release(params.irradiance);
  return [cold[0],bounce[0],reset[0],bounce[1]]
 }
 const results=[64,128,256].map(sample);
 return [gl.getError(),results]
}''')
 print("Blue on shadow side before bounce, after bounce, after reset and field mean",profiles)
 assert not error
 for cold,bounce,reset,mean in profiles:
  assert bounce>cold+3 and cold==reset
 means=[row[-1] for row in profiles]
 assert max(means)-min(means)<10
