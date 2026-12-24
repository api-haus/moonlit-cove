// Small WebGL2 forward renderer. Light and colour stay in half floats until
// the last pass encodes them for the display.
function bowlGL(gl){
 if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))
  throw Error('Half-float render targets unavailable');
 const shaders=new Map();
 const vertex=`
 out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
 }`;
 // The same, behind everything that writes depth.
 const behind=vertex.replace('0.,1.)','.9999,1.)');
 const header='#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
 function pass(body,vs=vertex){
  if(shaders.has(body))return shaders.get(body);
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,'in vec2 uv; layout(location=0) out vec4 color;\n'+body]]){
   const s=gl.createShader(type);
   gl.shaderSource(s,header+src);gl.compileShader(s);
   gl.attachShader(program,s);gl.deleteShader(s)
  }
  gl.linkProgram(program);
  const result={program,uniforms:null};
  shaders.set(body,result);return result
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
 // Submit all programs before asking for any results. On implementations
 // without parallel compilation, spread blocking queries across frames.
 async function ready(){
  const ext=gl.getExtension('KHR_parallel_shader_compile');
  const pending=[...shaders.values()].filter(s=>!s.uniforms);
  while(pending.length){
   await new Promise(resolve=>requestAnimationFrame(resolve));
   if(gl.isContextLost())throw Error('WebGL context lost');
   while(pending.length){
    const shader=pending.at(-1);
    if(ext&&!gl.getProgramParameter(shader.program,ext.COMPLETION_STATUS_KHR))break;
    reflect(pending.pop());
    if(!ext)break
   }
  }
 }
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
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete light buffer');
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
  gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fb??null);
  gl.viewport(dest?.x??0,dest?.y??0,dest?.w??gl.drawingBufferWidth,dest?.h??gl.drawingBufferHeight);
  if(!shader.uniforms)reflect(shader);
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
 return {pass,behind,layers,target,texture,sheet,draw,release,ready}
}
