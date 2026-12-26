// How many pixels the scene may have: as many as fit in so many milliseconds
// of the GPU, going by what it took with as many as it has. Browsers that keep
// that to themselves stay with the first.
function createMeter(gl,first){
 const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),spans=[];
 let query,open=false,dots=first,top=Infinity,rest=0;
 return {
  begin(){if(timer&&!query){query=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,query);open=true}},
  end(){
   if(open){gl.endQuery(timer.TIME_ELAPSED_EXT);open=false;return}
   if(!query||!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return;
   if(!gl.getParameter(timer.GPU_DISJOINT_EXT)&&rest--<=0)spans.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6);
   gl.deleteQuery(query);query=null
  },
  // Full size of the screen, the time to spend, and whether to go by it.
  dots(full,goal,free){
   if(!free){spans.length=0;return first}
   if(spans.length>=20){
    const took=spans.sort((a,b)=>a-b)[spans.length>>1],fit=Math.max(first,Math.min(full,top,dots*goal/took));
    spans.length=0;
    if(took>1.5*goal&&dots>first){dots=top=Math.max(first,.8*fit);rest=20}
    else if(fit>1.2*dots||fit===full&&dots<full){dots=fit;rest=20}
   }
   return Math.min(dots,Math.max(first,full))
  },
 }
}
// Small WebGL2 forward renderer. Light and colour stay in half floats until
// the last pass encodes them for the display.
// gently: whether to build one program at a time and rest as long in between,
// so that the rest of the browser gets its turn.
function bowlGL(gl,gently=()=>false){
 if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))
  throw Error('Half-float render targets unavailable');
 const shaders=new Map(),proven=new Set();
 const vertex=`
 out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
 }`;
 // The same, behind everything that writes depth.
 const behind=vertex.replace('0.,1.)','.9999,1.)');
 // Rounding puts many a number a hair below zero, and Metal has no power or
 // root of that, not even a square: it comes out as no number at all. Nor does
 // what is as thin as a wing always have a direction.
 const header='#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n'+
  ['float','vec2','vec3','vec4'].map(of=>`${of} powered(${of} x,${of} y){return pow(max(x,0.),y);}\n${of} rooted(${of} x){return sqrt(max(x,0.));}\n${of} aimed(${of} x){return x*inversesqrt(max(dot(x,x),1e-24));}\n`).join('')+'#define pow powered\n#define sqrt rooted\n#define normalize aimed\n';
 // Only programs that are wanted get built, side by side in the background, a
 // few at a time so that the page goes on moving. The last wanted goes first.
 const waiting=[],lacking=new Set(),wanted=new Set();
 let building=false,sending=0,held=false,drawn=()=>true;
 function pass(body,vs=vertex){
  if(shaders.has(body))return shaders.get(body);
  const shader={body,vs,program:null,uniforms:null,due:0};
  shader.done=new Promise((built,failed)=>Object.assign(shader,{built,failed}));
  shader.done.catch(()=>{shader.lost=true});
  shaders.set(body,shader);waiting.push(shader);return shader
 }
 // The same with some of these defined: see PLAIN, BARE and FELT.
 const cut=(shader,...names)=>pass(names.map(name=>`#define ${name}\n`).join('')+shader.body,shader.vs);
 function submit(shader){
  const program=shader.program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,shader.vs],[gl.FRAGMENT_SHADER,'in vec2 uv; layout(location=0) out vec4 color;\n'+shader.body]]){
   const s=gl.createShader(type);
   gl.shaderSource(s,header+src);gl.compileShader(s);
   gl.attachShader(program,s);gl.deleteShader(s)
  }
  gl.linkProgram(program)
 }
 function reflect(shader){
  const {program}=shader;
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   const details=gl.getAttachedShaders(program)?.map(s=>gl.getShaderInfoLog(s)).join(' ');
   throw Error(details||gl.getProgramInfoLog(program)||'WebGL program unavailable')
  }
  const uniforms=[];
  for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
   const {name,type}=gl.getActiveUniform(program,i);
   uniforms.push({key:name.replace('[0]',''),loc:gl.getUniformLocation(program,name),type})
  }
  shader.uniforms=uniforms
 }
 async function build(){
  const ext=gl.getExtension('KHR_parallel_shader_compile');
  const some=()=>waiting.filter(shader=>wanted.has(shader)).slice(0,gently()?1:3);
  let sent=[],taken=()=>true,began=0;building=true;
  while(sent.length||some().length){
   if(taken()){
    held=false;
    // Asking about a program holds the page until all that was sent is done.
    sent=sent.filter(shader=>{
     try{
      if(gl.isContextLost())throw Error('WebGL context lost');
      if(ext&&!gl.getProgramParameter(shader.program,ext.COMPLETION_STATUS_KHR))return true;
      if(!drawn())return held=true;
      reflect(shader);shader.built()
     }catch(error){shader.failed(error)}
     wanted.delete(shader)
    });
    if(gently()&&began&&!sent.length){await new Promise(resolve=>setTimeout(resolve,Math.min(400,performance.now()-began)));began=0}
    const next=gently()&&sent.length?[]:some();
    if(next.length){waiting.splice(0,waiting.length,...waiting.filter(shader=>!next.includes(shader)));next.forEach(submit);sent.push(...next);taken=fenced();began=performance.now()}
    sending=sent.length
   }
   await new Promise(resolve=>setTimeout(resolve,4))
  }
  building=false
 }
 // These before all others that wait, as they are listed.
 function order(list){
  const first=[...new Set(list)].filter(s=>waiting.includes(s));
  waiting.splice(0,waiting.length,...first,...waiting.filter(s=>!first.includes(s)))
 }
 // Settles once all of these are built, which come before all others.
 function ready(list=[...shaders.values()]){
  for(const shader of list)if(!shader.uniforms)wanted.add(shader);
  order(list);
  if(!building&&waiting.length)build();
  return Promise.all(list.map(s=>s.done))
 }
 // No longer wanted. Tells whether that came in time.
 const drop=shader=>waiting.includes(shader)&&(wanted.delete(shader),true);
 // What was asked to draw since the last call and could not.
 function lacked(){const list=[...lacking];lacking.clear();return list}
 // due: in how many more ways it has yet to draw for the first time, see warm.
 const fit=shader=>!!shader.uniforms&&!shader.due;
 function texture(w,h,data=null,repeat=false,format='RGBA8'){
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl[format],w,h,0,format==='R16F'?gl.RED:format[1]==='1'?gl.RGB:gl.RGBA,format==='RGBA8'?gl.UNSIGNED_BYTE:gl.FLOAT,data);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
   gl.texParameteri(gl.TEXTURE_2D,key,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR_MIPMAP_LINEAR:format==='RGBA32F'?gl.NEAREST:gl.LINEAR);
  if(format==='RGBA32F')gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  if(repeat)gl.generateMipmap(gl.TEXTURE_2D);
  return {tex,w,h}
 }
 // One channel, repeating, with its smaller sizes: pixels, or a decoded picture.
 function sheet(image,w=image.width,h=image.height){
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,image);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  return {tex,w,h}
 }
 function target(w,h,format='RGBA16F',depth=false,repeat=false){
  const t=texture(w,h,null,repeat,format);
  t.fb=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.tex,0);
  if(depth){
   t.depth=gl.createRenderbuffer();
   gl.bindRenderbuffer(gl.RENDERBUFFER,t.depth);
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,t.depth)
  }
  // Asked once of each kind: the answer waits for all that was sent before.
  if(!proven.has(format+depth)&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete light buffer');
  proven.add(format+depth);
  return t
 }
 // Pictures of one size, drawn together.
 function layers(count,w,h,format='RGBA16F'){
  const all=[target(w,h)];
  while(all.length<count)all.push(texture(w,h,null,false,format));
  const spots=all.map((_,i)=>gl.COLOR_ATTACHMENT0+i);
  gl.bindFramebuffer(gl.FRAMEBUFFER,all[0].fb);
  for(let i=1;i<count;i++)gl.framebufferTexture2D(gl.FRAMEBUFFER,spots[i],gl.TEXTURE_2D,all[i].tex,0);
  gl.drawBuffers(spots);
  return all
 }
 function release(t){
  if(!t)return;
  if(t.fb)gl.deleteFramebuffer(t.fb);
  if(t.depth)gl.deleteRenderbuffer(t.depth);
  gl.deleteTexture(t.tex)
 }
 // Instances are strips of four corners, or triangles when told how many.
 function draw(shader,dest,params,instances,corners){
  if(!fit(shader)){lacking.add(shader);return}
  gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fb??null);
  gl.viewport(dest?.x??0,dest?.y??0,dest?.w??gl.drawingBufferWidth,dest?.h??gl.drawingBufferHeight);
  gl.useProgram(shader.program);
  let unit=0;
  for(const {key,loc,type} of shader.uniforms){
   const v=params[key];
   switch(type){
    case gl.SAMPLER_2D:
     gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,v.tex);
     gl.uniform1i(loc,unit++);break;
    case gl.INT:gl.uniform1i(loc,v);break;
    case gl.FLOAT:gl.uniform1f(loc,v);break;
    case gl.FLOAT_VEC2:gl.uniform2fv(loc,v);break;
    case gl.FLOAT_VEC3:gl.uniform3fv(loc,v);break;
    case gl.FLOAT_VEC4:gl.uniform4fv(loc,v);break;
    default:throw Error('Unknown uniform '+key)
   }
  }
  if(corners)gl.drawArraysInstanced(gl.TRIANGLES,0,corners,instances);
  else if(instances!==undefined)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,instances);
  else gl.drawArrays(gl.TRIANGLES,0,3)
 }
 // A driver finishes a program the first time it draws, for the kind of target
 // and the blending it draws with. So it draws nothing much, once, beforehand.
 function warm(shader,dest,blend,mask,equation=gl.FUNC_ADD){
  if(!shader?.uniforms)return;
  gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fb??null);gl.viewport(0,0,1,1);gl.useProgram(shader.program);
  if(blend){gl.enable(gl.BLEND);gl.blendFunc(...blend);gl.blendEquation(equation)}
  if(mask)gl.colorMask(...mask);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.disable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.colorMask(true,true,true,true)
 }
 // Whether all that was sent up to a mark is drawn. idle: whether all is, and
 // no program waits for that.
 function fenced(){
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
  return ()=>gl.isContextLost()||gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED
 }
 const mark=()=>drawn=fenced();
 const idle=()=>!held&&drawn();
 return {pass,cut,fit,behind,layers,target,texture,sheet,draw,warm,mark,idle,release,ready,drop,lacked,building:()=>sending>0}
}
