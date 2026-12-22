"""Check direction, occlusion and absorption on the actual WebGL2 cascade buffers."""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 exe=next((Path.home()/'Library/Caches/ms-playwright').glob('chromium_headless_shell-*/*/chrome-headless-shell'),None)
 b=p.chromium.launch(executable_path=str(exe) if exe else None,args=['--enable-unsafe-swiftshader'])
 page=b.new_page()
 page.on('console',lambda msg:print(msg.text))
 for name in ('bowl-gl.js','radiance.js'):page.add_script_tag(path=name)
 result=page.evaluate('''()=>{
 const gl=document.createElement('canvas').getContext('webgl2'),g=bowlGL(gl);
 const n=64,h=createRadiance(g,n);
 const shader=g.pass(`uniform float glass;void main(){
 color=vec4(0,0,0,1);
 if(abs(uv.x-.28)<.02&&abs(uv.y-.5)<.14)color=vec4(.85,.12,.04,0);
 if(abs(uv.x-.55)<.02&&abs(uv.y-.5)<.08)color=vec4(0,0,0,glass);
 }`);
 const params={flow:g.texture(1,1),bounds:[1,1],extent:2,glass:0};
 h.update(shader,params,0);
 const data=new Uint8Array(4);
 function get(x,y){gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);return [...data]}
 const probes=[get(26,32),get(64+26,32),get(64+44,32),get(64+44,42),get(8,32)];
 params.glass=.6;h.update(shader,params,0);probes.push(get(64+44,32));
 params.glass=1;h.update(shader,params,0);probes.push(get(64+44,32));
 return [gl.getError(),...probes]
}''')

 error,away,lit,shadow,edge,left,glass,open_ray=result
 assert not error and lit[0]>180 and left[0]>180 and away[0]<3
 assert shadow[0]<5 and edge[0]>30 and lit[0]>lit[1]>lit[2]
 assert shadow[0]<glass[0]<open_ray[0]
 print("Directional light probes",result)
