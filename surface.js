// Moonlit Cove. Fixed eye on the beach. The score widens the moon path.
// Sky, distant land and the near grove are painted only when the view changes.
function createCoveRenderer(canvas, meshCanvas, newCanvas){
 const ctx=canvas.getContext('2d');
 const {sin,cos,exp,abs,sqrt,min,max,PI,floor}=Math,T=PI*2;
 let w,h,dpr,phone,mx,my,r,hy,unit,seed=72,t=0,wide=0,last=0;
 const layer=()=>newCanvas().getContext('2d');
 const sky=layer(),grove=layer(),sea=layer(),atmosphere=layer(),paperGrain=layer();
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sat=x=>min(1,max(0,x)),mix=(a,b,q)=>a+(b-a)*q;
 const smooth=x=>(x=sat(x),x*x*(3-2*x));
 const grid=Float32Array.from({length:65536},rand);
 function noise(x,y){
  const i=floor(x),j=floor(y),a=i&255,b=(i+1)&255,k=(j&255)<<8,l=(j+1&255)<<8;
  return mix(mix(grid[k+a],grid[k+b],x-i),mix(grid[l+a],grid[l+b],x-i),y-j)
 }
 function clouds(x,y){
  let v=0;
  for(let a=.53;a>.009;a*=.51){
   v+=noise(x,y)*a;
   const u=x*1.83-y*.93;
   y=.93*x+1.83*y+31;x=u
  }
  return v
 }
 function haze(c,x,y,rx,ry,rgb,a){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  for(const p of [0,.14,.42,.72,1])g.addColorStop(p,'rgba('+rgb+','+a*(1-p)**3+')');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,T);c.fill()
 }
 // Chalk circles are drawn in short, uneven segments. They share the
 // moon's centre, but each hand-drawn pass slips slightly off register.
 function chalk(){
  const c=sky;
  c.save();c.translate(mx,my);
  for(const [R,from,to,alpha] of [[1.11,-.82,4.9,.7],[1.57,1.94,5.65,.46],[2.34,2.74,4.53,.42]]){
   for(let j=0;j<3;j++){
    const shift=rand()*.042;
    for(let v=from;v<to;v+=.026){
     if(rand()<.095)continue;
     const D=r*(R+shift+.021*sin(v*3+j)+.009*rand());
     c.beginPath();c.arc(0,0,D,v,v+.028);
     c.strokeStyle='rgba(255,222,171,'+(rand()*alpha)+')';
     c.lineWidth=.22+rand()*.95;c.stroke()
    }
   }
  }
  for(let j=0;j<890;j++){
   const a=rand()*T,d=r*sqrt(rand());
   const x=cos(a)*d,y=sin(a)*d;
   c.fillStyle=rand()<.68?'#fff5cf55':'#cf7a4244';
   c.save();c.translate(x,y);c.rotate(-.53);
   c.fillRect(0,0,rand()*r*.11,.2+rand()*.9);c.restore()
  }
  c.fillStyle='#ffe7bc';
  for(const [x,y,d] of [[-3.2,-.96,.13],[-1.99,-2.61,.076],[.74,-2.32,.124],[-.95,1.62,.055],[1.92,.64,.083]]){
   c.save();c.translate(x*r,y*r);c.scale(d*r,d*r);
   c.beginPath();c.moveTo(0,-1.5);c.quadraticCurveTo(.07,-.1,1,0);c.quadraticCurveTo(.07,.1,0,1.5);
   c.quadraticCurveTo(-.07,.1,-1,0);c.quadraticCurveTo(-.07,-.1,0,-1.5);c.fill();c.restore()
  }
  c.restore()
 }
 // Drag the side of the charcoal across a sloping bank of paper. A few
 // longer scratches extend past the main mass, leaving the paper exposed.
 function scumble(c,x,y,len,thick,tilt,colour,opacity,n){
  c.save();c.translate(x,y);c.rotate(tilt);c.strokeStyle=colour;
  for(let i=0;i<n;i++){
   const a=rand()-.5,b=rand()-.5;
   const X=a*len,Y=b*thick,L=(.05+.52*rand()**2)*len*(1-b*b*2);
   c.lineWidth=.28+rand()**3*max(1.1,thick*.17);
   c.globalAlpha=opacity*(.18+.82*rand());
   c.beginPath();c.moveTo(X-.47*L,Y);
   c.lineTo(X,Y+thick*(rand()-.5)*.06);c.lineTo(X+.53*L,Y+thick*.1*(rand()-.5));c.stroke()
  }
  c.restore()
 }
 function paper(){
  // All granulation stays fixed to the sheet. Rendering fresh flecks every
  // frame makes a calm sky and the dark side of a palm sparkle.
  const sheet=paperGrain,W=grove.canvas.width,H=grove.canvas.height;
  sheet.canvas.width=W;sheet.canvas.height=H;
  const ink=sheet.createImageData(W,H),p=ink.data;
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++){
   const fibre=noise((i+j*.6)*.23,(j-i*.44)*.83);
   const g=(rand()-.54)*.74+(fibre-.5)*.61;
   const light=g>0;
   p[k++]=light?228:4;p[k++]=light?217:9;p[k++]=light?190:25;
   const disc=(i-mx*dpr)**2+(j-my*dpr)**2<(r*dpr)**2;
   p[k++]=abs(g)*(light?36:disc?44:76)
  }
  sheet.putImageData(ink,0,0);
  grove.drawImage(sheet.canvas,0,0,w,h);
  for(let i=0;i<230;i++){
   const x=rand()*w,y=rand()*h,wet=y>hy;
   scumble(grove,x,y,unit*(.014+.088*rand()),unit*(.006+.027*rand()),
           wet?-.042+rand()*.065:-.54+.2*rand(),i%4?'#030820':'#ffe5b6',wet?.093:.067,21)
  }
 }
 function firmament(){
  const c=sky;
  // Shade the broad atmospheric wash at its own resolution. The moon,
  // charcoal strokes, stars and paper are drawn at full display resolution.
  const scale=min(dpr,sqrt(270000/(w*hy)));
  const W=Math.ceil(w*scale),H=Math.ceil(hy*scale);
  atmosphere.canvas.width=W;atmosphere.canvas.height=H;
  const im=atmosphere.createImageData(W,H),p=im.data;
  const atmosphereSeed=seed;
  for(let j=0,k=0;j<H;j++){
   const y=j*hy/H,v=y/hy;
   const roseHeight=exp(-((v-.96)**2)*60);
   const mistHeight=v*v,veilHeight=smooth((v-.4)*2.8);
   const b=(y-my)/unit;
   for(let i=0;i<W;i++){
    const x=i*w/W,u=(x-mx)/unit,d=sqrt(u*u+b*b);
    // Warm, low haze behind the islands. A band of stars crosses the high sky.
    const f=clouds(u*4+16,b*4),g=clouds(u*8+71,b*28+f*1.5);
    const band=exp(-32*(u+.64*b+.27+.21*(f-.5))**2);
    const dust=band*max(0,f*1.7+g*.55-.76)*(1-v*.82);
    const moon=exp(-d*4.6),air=exp(-u*u*2),rose=roseHeight*air;
    const mist=air*mistHeight,veil=smooth((g-.55)*6)*veilHeight;
    const speckle=(rand()-.5)*5;
    let R=5+v*9+mist*68+rose*90+moon*58+dust*62;
    let G=12+v*16+mist*68+rose*24+moon*103+dust*67;
    let B=31+v*38+mist*82+rose*11+moon*107+dust*115;
    const a=1-veil*.37;
    p[k++]=R*a+speckle;p[k++]=G*a+speckle;p[k++]=B*a+speckle;p[k++]=255;
   }
  }
  atmosphere.putImageData(im,0,0);
  c.drawImage(atmosphere.canvas,0,0,w,hy);
  // Preserve the seeded layout of all the detail drawn over the wash.
  seed=atmosphereSeed;
  for(let i=0,n=c.canvas.width*c.canvas.height;i<n;i++)rand();
  for(let i=0;i<w*hy*.0037;i++){
   const x=rand()*w,y=hy*rand(),l=rand()**5,q=.3+.8*l;
   const a=(.13+l*.76)*(1-(y/hy)**2);
   if(l>.88)haze(c,x,y,6,6,'158,209,255',a*.6);
   dot(c,x,y,q,'rgba(225,239,255,'+a+')')
  }
  haze(c,mx,my,6*r,6*r,'255,218,177',.24);
  haze(c,mx,my,2.25*r,2.25*r,'255,229,181',.69);
  for(let i=0;i<58;i++){
   const x=rand()*w,y=hy*(.58+.38*rand());
   scumble(c,x,y,unit*(.08+.21*rand()),unit*.036,-.13+rand()*.11,
           i%5?'#14213e':'#f6b89d',.093,65)
  }
  dot(c,mx,my,r,'#fff2cc');
  c.save();c.beginPath();c.arc(mx,my,r,0,T);c.clip();
  // Mineral patches on the illuminated face.
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
   let x=i/r,y=j/r,s=sqrt(x*x+y*y);
   let a=clouds(6+3*x,42+3*y);
   c.fillStyle='rgba(187,121,87,'+(.09*s**4+.17*smooth((a-.51)*6)+rand()*.084)+')';
   c.fillRect(mx+i,my+j,1.1,1.1)
  }
  c.restore();
  chalk();
  for(let i=0;i<1200;i++){
   const x=rand()*w,y=hy*(.78+.22*rand());
   c.fillStyle='rgba(255,200,175,'+rand()*.065+')';
   c.fillRect(x,y,w*.034*rand(),rand()*.9)
  }
 }
 // A curved trunk, arching midribs and individual hanging leaflets.
 function palm(c,x,y,H,tilt,col,near=false){
  c.save();c.translate(x,y);c.scale(H,H);c.fillStyle=c.strokeStyle=col;
  const side=tilt>0?1:-1,bend=.072*side;
  c.beginPath();c.moveTo(-.043,0);c.quadraticCurveTo(tilt*.5+bend-.022,-.43,tilt-.015,-1);
  c.lineTo(tilt+.015,-1);c.quadraticCurveTo(tilt*.5+bend+.025,-.43,.048,0);c.fill();
  c.translate(tilt,-1);
  for(let j=0;j<13;j++){
   const dir=j%2?1:-1,level=floor(j/2);
   const length=[.168,.32,.39,.42,.37,.26,.09][level];
   const dx=dir*length*(.87+.22*rand()),dy=.324-level*.112+.078*rand();
   const arc=.071+.059*rand(),lean=.27+.24*rand();
   c.beginPath();c.moveTo(0,0);
   c.quadraticCurveTo(dx*lean,dy*.5-arc*2,dx,dy);
   c.strokeStyle=col;c.lineWidth=near?.004:.018;c.stroke();
   const count=near?54:13;
   for(let k=0;k<count;k++){
    let u=(k+.1+rand()*.8)/count;
    const X=dx*(2*u*(1-u)*lean+u*u),Y=dy*u-4*arc*u*(1-u);
    const L=(.082+.065*rand())*(.25+.75*sin(u*PI)**.56)*(k%2?.63:1);
    const tx=X+dir*L*(.09+u*.41+rand()*.22),ty=Y+L*(.56+rand()*.59);
    const cx=X+dir*L*(.09+.22*u),cy=Y+L*(.09+rand()*.32);
    const span=near?.003+rand()*.006:.017;
    c.fillStyle=near&&rand()<.1?'#0a1923':col;
    c.beginPath();c.moveTo(X-dir*span,Y);
    c.quadraticCurveTo(cx-dir*span,cy,tx,ty);
    c.quadraticCurveTo(cx+dir*span,cy,X+dir*span,Y-.004);c.fill()
   }
  }
  dot(c,0,.026,.045,col);c.restore()
 }
 function islands(){
  const c=sky;
  // Layered volcanic ridges close the ends of the bay.
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const gap=(side===1?.093:.132)+j*(side===1?.049:.072);
   const col=['#3c4864','#182e48','#071c2c'][j];
   const len=side===1?w-mx:mx;
   c.fillStyle=col;c.beginPath();c.moveTo(mx,hy+1);
   for(let x=0;x<len+3;x++){
    const u=x/unit-gap;
    if(u<0)continue;
    const shoulder=side===1?.112:.063;
    const height=smooth(u*5.5)*(.016+shoulder*noise(8*u+12*j,side*5)+.052*sin(24*u+j+side)+.142*(clouds(u*11,41+j+side)-.34));
    const z=hy-max(0,height*unit*(1-j*.225))-(j==2?rand()*2:0);
    c.lineTo(mx+side*x,z)
   }
   c.lineTo(mx+side*len,hy+2);c.fill();
   c.save();c.clip();
   for(let i=0;i<105;i++){
    const x=mx+side*(unit*gap+rand()*(len-unit*gap)),y=hy-rand()*.155*unit;
    scumble(c,x,y,unit*(.056+.096*rand()),unit*.019,-side*(.64+.68*rand()),
            i%3?'#050d20':'#a59cac',.17,24)
   }
   c.restore();
  }
  for(const side of [-1,1]){
   const col='#041620',length=side===1?w-mx:mx;
   for(let x=unit*(side===1?.21:.27);x<length+8;x+=3){
    const v=smooth((x/unit-.19)*6),y=hy-1;
    dot(c,mx+side*x,y+4,6+unit*v*(.012+.018*rand()),col);
    if(rand()<.085)palm(c,mx+side*x,y,unit*(.027+.053*rand())*v+4,rand()-.52,col)
   }
  }
 }
 function lights(){
  for(const x of [-.52,-.483,-.468,-.445,-.38,-.377,-.361,-.327,.244,.259,.268,.327]){
   const X=mx+x*unit,Y=hy-unit*(.004+.009*rand());
   haze(sky,X,Y,11,9,'255,143,74',.42);
   dot(sky,X,Y,rand()*.65+.45,'#ffcf90')
  }
 }
 function foreground(){
  const c=grove;
  // The near palm leans out over the water. Its crown stays clear of the moon.
  const H=min(unit*.624,w*.435);
  const X=w*.913,Y=phone?hy*.397:hy*.342;
  palm(c,X+.40*H,Y+H,H,-.40,'#020b13',true);
  if(!phone)palm(c,w*1.026,hy+unit*.17,unit*.31,-.39,'#02101a',true);
  // Dark broad leaves and slivers of light at the edge of the sand.
  for(const side of [-1,1]){
   c.save();c.translate(side<0?0:w,h);c.scale(-side,1);
   for(let j=0;j<3;j++)for(let i=0;i<42;i++){
    const a=rand()*.18*unit,b=(.03+.14*rand())*unit;
    const x=a+(.23*rand()-.114)*unit,y=-b*(1-j*.19)*(1-a/unit*3);
    c.fillStyle=['#0c2530','#05131e','#020912'][j];
    c.beginPath();c.moveTo(a,10);c.quadraticCurveTo(mix(x,a,.4)-b*.25,y*.82,x,y);
    c.quadraticCurveTo(mix(x,a,.4)+b*.18,y*.95,a+6,10);c.fill()
   }
   c.restore()
  }
  // The corners stay dark even when the title fades.
  const g=c.createRadialGradient(mx,hy,unit*.29,mx,hy,max(w,h)*.72);
  g.addColorStop(0,'#02061200');g.addColorStop(1,'#020510ab');
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 // A soft body of colour below the surface and a separate set of dry
 // strokes on the surface. The gaps between groups of strokes stay open.
 let water;
 function createWaterMesh(target){
  const gl=target.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
  if(!gl)return null;
  const vertex=/* glsl */ `#version 300 es
   layout(location=0) in vec3 contour;
   out vec2 uv;
   out vec3 coast;
   void main(){
    int row=gl_VertexID%4;
    float u=float(gl_VertexID/4)/96.0;
    float z=row==0?0.0:row==1?clamp(contour.z,0.0,1.0):row==2?clamp(contour.y,0.0,1.0):1.0;
    uv=vec2(u,z);
    coast=contour;
    gl_Position=vec4(2.0*u-1.0,1.0-2.0*z,0.0,1.0);
   }`;
  const fragment=/* glsl */ `#version 300 es
   precision highp float;
   uniform sampler2D grainMap;
   uniform vec4 view;
   uniform float shoreScale;
   in vec2 uv;
   in vec3 coast;
   out vec4 ink;

   float wash(vec2 p){return texture(grainMap,(p+.5)/256.0).r;}
   float ease(float a){return smoothstep(0.0,1.0,a);}
   void main(){
    float u=uv.x,z=uv.y;
    float x=(u-view.x)*view.y,t=view.z;
    float depth=ease(z*4.6),slope=1.0/(z+.29);
    float shore=coast.y-z;
    // Azure sandbars retain the original noise field.
    float bar=wash(vec2(4.0*x+.23*z,4.5*z-1.74*x-t*.047));
    float bay=wash(vec2(6.0*x+bar,8.0*z+2.4*x+bar*1.4-t*.155));
    float pool=.48*bar+.52*bay-.5;
    float brush=wash(vec2(x*21.0*slope+2.0*bar,52.0*z*slope+3.0*bay-t*.33));
    float stria=wash(vec2(x*7.0*slope+bay,14.0*z*slope+2.7*bar-t*.19+.48*brush));
    float fold=coast.z-z+.033*(stria-.5);
    float wave=ease((stria+.72*pool-.46)*5.0);
    float moonX=x+.053*pool;
    float path=exp(-moonX*moonX/(.0027+.036*z*z+.004*view.w));
    float light=path*(.28+.52*wave+.2*brush)*(1.0-.76*z);
    float blue=ease(1.09-shore*shoreScale+.84*pool)*depth;
    float under=blue*(.59+.41*ease((pool+.2)*2.8));
    float jade=exp(-abs(shore)*11.0)+.68*exp(-abs(fold)*25.0)*ease(.33+bay+pool);
    float tint=depth*((wave-.5)*(.28+ease(2.6*pool+.12))+.78*(brush-.5));
    vec3 colour=vec3(6,26,52)+vec3(6,102,134)*under+vec3(15,46,23)*jade
      +vec3(88,103,99)*light+vec3(19,10,12)*exp(-z*27.0)+vec3(0,21,26)*tint;
    // A receding film warms on the wet sand.
    float grain=wash(vec2(120.0*u+bay,80.0*shore+.3*t));
    float edge=shore+.012*(grain-.5);
    float sand=ease(.5-139.0*edge);
    if(sand>0.0){
     float dry=ease((z-coast.x+.018)*6.8);
     float shine=path*(1.0-dry)*(.79+.2*stria);
     float speck=15.0*pool+4.0*wash(vec2(17.0*u,19.0*z));
     colour=mix(colour,vec3(51,76,113)+vec3(speck)+vec3(44,-17,-54)*dry
        +vec3(157,126,89)*shine,sand);
    }
    float froth=exp(-abs(edge)*112.0)+.53*exp(-abs(fold+.012*(grain-.5))*80.0)*wave;
    float foam=(froth*(.55+.61*grain)+jade*.26*ease(grain*6.0-4.0)*(1.0-sand))*(.76+.32*path);
    float fall=1.0-.71*ease((z-.66)*2.74);
    ink=vec4((colour+vec3(145,135,99)*foam)*fall/255.0,1.0);
   }`;
  const shaders=[[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]].map(([type,source])=>{
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);
   gl.compileShader(shader);
   return shader
  });
  const program=gl.createProgram();
  for(const shader of shaders)gl.attachShader(program,shader);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   console.warn('Moonlit Cove shader:',...shaders.map(shader=>gl.getShaderInfoLog(shader)));
   gl.deleteProgram(program);
   for(const shader of shaders)gl.deleteShader(shader);
   return null
  }
  for(const shader of shaders)gl.deleteShader(shader);
  gl.useProgram(program);

  // Four vertices per column. The inner rows follow the fold and shoreline.
  const columns=96, contours=new Float32Array((columns+1)*4*3);
  const indices=new Uint16Array(columns*3*6);
  for(let col=0,i=0;col<columns;col++)for(let row=0;row<3;row++){
   const left=col*4+row,right=left+4;
   indices.set([left,right,left+1,right,right+1,left+1],i);
   i+=6
  }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,contours.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);

  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,
    Uint8Array.from(grid,value=>Math.round(value*255)));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  gl.uniform1i(gl.getUniformLocation(program,'grainMap'),0);
  const view=gl.getUniformLocation(program,'view');
  const shore=gl.getUniformLocation(program,'shoreScale');
  return {
   resize(width,height){
    target.width=width;
    target.height=height;
    gl.viewport(0,0,width,Math.ceil(height*(h-hy)/h));
    gl.uniform1f(shore,phone?2.22:1.84)
   },
   paint(){
    for(let col=0,i=0;col<=columns;col++){
     const {bend,edge,lip}=front(col/columns);
     for(let row=0;row<4;row++){
      contours[i++]=bend;contours[i++]=edge;contours[i++]=lip
     }
    }
    gl.bufferSubData(gl.ARRAY_BUFFER,0,contours);
    gl.uniform4f(view,mx/w,w/unit,t,wide);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
   },
   isLost:()=>gl.isContextLost()
  }
 }
 const tide=[];
 let mesh=createWaterMesh(meshCanvas);
 meshCanvas.addEventListener('webglcontextlost',event=>event.preventDefault());
 meshCanvas.addEventListener('webglcontextrestored',()=>{
  mesh=createWaterMesh(meshCanvas);
  if(mesh&&w)raster(rasterScale,true)
 });
 let worldX;
 // Draw fragments along each advancing crease. Use the same contour
 // as the blue below so the chalk never slides away from its wave.
 function tracing(c,H){
  seed=7923;
  for(let i=0;i<185;i++){
   const u=rand(),outer=i%3===0;
   const key=outer?'edge':'lip';
   const span=(.004+.055*rand()**3)*min(1,unit/w);
   const offset=(rand()-.5)*(outer?.013:.032);
   const wave=noise(9*u,t*.12);
   c.lineWidth=.25+rand()**3*1.45;
   c.strokeStyle=outer?'#fff6da':'#cdffff';
   c.globalAlpha=(outer?.44:.31)*(.2+.8*wave)*rand();
   c.beginPath();
   for(let k=0;k<=13;k++){
    const x=u+span*k/13;
    const point=tide[min(tide.length-1,floor(x*tide.length))];
    c.lineTo(x*w,(point[key]+offset)*H+rand()*1.8)
   }
   c.stroke()
  }
 }
 function front(u){
  const a=u-.5,bend=phone?.426-.29*a+.32*a*a:.706-.54*a+.49*a*a;
  const lift=.48*t+u*4.83+.54*sin(11*u-.19*t);
  const ripple=.016*(noise(u*22,.091*t)-.5)+.007*(noise(73*u,t*.31)-.5);
  const edge=bend+.045*sin(lift)+.024*sin(.66*lift+u*12)+ripple;
  return {bend,edge,lip:edge-.096-.052*noise(7*u,t*.09)-.022*sin(14*u+.38*t)}
 }
 function rasterWater(){
  const W=water.width,H=water.height,p=water.data;
  const shoreScale=phone?2.22:1.84;
  const sandWidth=.0027+.004*wide;
  const barDrift=t*.047,bayDrift=t*.155,brushDrift=t*.33,striaDrift=t*.19,foamDrift=t*.3;
  for(let j=0,k=0;j<H;j++){
   const z=j/H,haze=exp(-z*27);
   const depth=smooth(z*4.6),slope=1/(z+.29);
   const pathWidth=sandWidth+.036*z*z;
   const fall=1-.71*smooth((z-.66)*2.74);
   for(let i=0;i<W;i++){
    const u=i/W,x=worldX[i];
    const {bend,edge,lip}=tide[i],shore=edge-z;
    // Long diagonal sandbars refract the light. Their boundaries move at
    // a different pace to both the surface flecks and the arriving foam.
    const bar=noise(4*x+.23*z,4.5*z-1.74*x-barDrift);
    const bay=noise(6*x+bar,8*z+2.4*x+bar*1.4-bayDrift);
    const pool=bar*.48+bay*.52-.5;
    const brush=noise(x*21*slope+bar*2,52*z*slope+bay*3-brushDrift);
    const stria=noise(x*7*slope+bay,14*z*slope+2.7*bar-striaDrift+brush*.48);
    const fold=lip-z+.033*(stria-.5);
    const wave=smooth((stria+.72*pool-.46)*5);
    const path=exp(-((x+.053*pool)**2)/pathWidth);
    const light=path*(.28+wave*.52+.2*brush)*(1-.76*z);
    const blue=smooth(1.09-shore*shoreScale+pool*.84)*depth;
    const under=blue*(.59+.41*smooth((pool+.2)*2.8));
    const curl=exp(-abs(fold)*25)*smooth(.33+bay+pool);
    const jade=exp(-abs(shore)*11)+.68*curl;
    const wash=depth*((wave-.5)*(.28+smooth(2.6*pool+.12))+.78*(brush-.5));
    let R=6+6*under+15*jade+light*88+19*haze;
    let G=26+102*under+46*jade+light*103+10*haze+wash*21;
    let B=52+134*under+23*jade+light*99+12*haze+wash*26;
    // Sparse chalk catches the crest. The receding water leaves a clearer,
    // warmer reflection on the wet sand than on the moving surface.
    const grain=noise(120*u+bay,80*shore+foamDrift);
    const lipEdge=shore+.012*(grain-.5);
    const sand=smooth(.5-lipEdge*139);
    if(sand>0){
     const dry=smooth((z-bend+.018)*6.8);
     const shine=path*(1-dry)*(.79+.2*stria);
     const speck=pool*15+noise(17*u,19*z)*4;
     R=mix(R,51+speck+44*dry+shine*157,sand);
     G=mix(G,76+speck-17*dry+shine*126,sand);
     B=mix(B,113+speck-54*dry+shine*89,sand)
    }
    const froth=exp(-abs(lipEdge)*112)+.53*exp(-abs(fold+.012*(grain-.5))*80)*wave;
    const foam=(froth*(.55+.61*grain)+jade*.26*smooth(grain*6-4)*(1-sand))*(.76+.32*path);
    p[k++]=(R+foam*145)*fall;p[k++]=(G+foam*135)*fall;p[k++]=(B+foam*99)*fall;p[k++]=255
   }
  }
  sea.putImageData(water,0,0)
 }
 function draw(useMesh){
  if(!useMesh&&(!water||tide.length!==water.width))raster(rasterScale,false);
  for(let i=0;i<tide.length;i++)tide[i]=front(i/tide.length);
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(sky.canvas,0,0,w,hy+1);
  if(useMesh)mesh.paint();
  else{
   rasterWater();
   ctx.drawImage(sea.canvas,0,hy,w,h-hy)
  }
  brokenLight();
  ctx.drawImage(grove.canvas,0,0,w,h)
 }
 function brokenLight(){
  const c=ctx,H=h-hy;
  c.save();c.translate(0,hy);c.beginPath();c.rect(0,0,w,H);c.clip();
  tracing(c,H);
  seed=7021;
  // Broken, uneven groups of graphite and chalk, each with its own drift.
  // A continuous rather than thresholded pressure keeps tips from popping.
  for(let i=0;i<162;i++){
   const lit=i<52;
   const d=rand(),z=.006+.65*d*d,spread=.019+z*.132+.012*wide;
   const ph=rand()*T+t*(.11+.27*rand());
   const y=z+.016*d*sin(ph);
   const u=lit?(mx+unit*spread*(rand()+rand()-1+.25*cos(ph)))/w:rand();
   const x=u*w,edge=front(u).edge;
   const length=unit*(.024+.121*rand()**2)*(.32+1.56*d);
   const ink=smooth((edge-y)*16)*(.36+.64*(.5+.5*cos(ph*1.1)));
   const slope=(rand()-.5)*(.016+.15*d);
   c.fillStyle=lit?(i%4?'#fff2cd':'#fffefa'):(i%3?'#042041':'#7bdef6');
   const count=5+floor(8*rand());
   for(let j=0;j<count;j++){
    const q=rand()-.5,L=length*(.09+.43*rand())*(.77+.21*sin(ph+q));
    const X=x+length*q,Y=y*H+(rand()-.5)*(.007+.028*d)*H+slope*length*q;
    const a=(.26+2.05*rand()**2)*(.38+d)*min(1.6,max(.68,H/385));
    c.globalAlpha=ink*(lit?.29+.68*rand():.09+.25*rand());
    c.beginPath();c.moveTo(X-L*.61,Y);
    for(let b=0;b<7;b++)c.lineTo(X+L*(b/6-.5),Y+slope*L*b/6-a*(.22+rand()));
    for(let b=6;b>=0;b--)c.lineTo(X+L*(b/6-.5),Y+slope*L*b/6+a*rand());
    c.fill()
   }
  }
  c.restore()
 }
 function resize(width,height,pixelRatio){
  seed=21053;w=width;h=height;phone=h>=w;
  dpr=min(pixelRatio,2,2000/max(w,h));
  unit=min(w,h*1.16);
  hy=Math.round(h*(phone?.39:.55));mx=w*(phone?.49:.665);
  my=hy*(phone?.589:.594);r=unit*(phone?.084:.052);
  for(const c of [ctx,sky,grove]){
   c.canvas.width=Math.ceil(w*dpr);c.canvas.height=Math.ceil((c===sky?hy:h)*dpr);
   c.setTransform(dpr,0,0,dpr,0,0)
  }
  raster(1,!!mesh&&!mesh.isLost());
  firmament();islands();lights();foreground();paper()
 }
 function raster(scale,useMesh){
  if(useMesh){
   const zoom=min(dpr,1350/w,800/h,sqrt(360000/(w*(h-hy))))*scale;
   mesh.resize(Math.ceil(w*zoom),Math.ceil(h*zoom));
   tide.length=300;
   water=null;
   return
  }
  const zoom=min(dpr,1152/w,500/(h-hy),sqrt(275000/(w*(h-hy))))*scale;
  sea.canvas.width=Math.ceil(w*zoom);sea.canvas.height=Math.ceil((h-hy)*zoom);
  tide.length=sea.canvas.width;
  water=sea.createImageData(sea.canvas.width,sea.canvas.height);
  worldX=Float64Array.from({length:water.width},(_,i)=>(i/water.width-mx/w)*w/unit)
 }
 let rasterScale=1, slowFrames=0;
 return function render({size,seconds,wave}){
  if(size){
   rasterScale=1;
   slowFrames=0;
   resize(...size)
  }
  const start=performance.now();
  wide+=(wave-wide)*(1-exp(-max(0,seconds-last)/4));
  t=last=seconds;
  const useMesh=!!mesh&&!mesh.isLost();
  draw(useMesh);
  const drawMs=performance.now()-start;
  if(drawMs>54)slowFrames++;
  else slowFrames=0;
  if(slowFrames>=3&&rasterScale>.57){
   rasterScale*=.78;
   raster(rasterScale,useMesh);
   slowFrames=0
  }
  return {drawMs,api:useMesh?'webgl2':'canvas2d'}
 }
}

function runCoveWorker(createRenderer){
 let render;
 self.onmessage=({data})=>{
  if(data.canvas){
   render=createRenderer(data.canvas,data.mesh,()=>new OffscreenCanvas(1,1));
   return
  }
  postMessage({resized:!!data.size,...render(data)})
 }
}

(()=>{
 const canvas=id('shore-art'),meshCanvas=id('shore-mesh'),still=matchMedia('(prefers-reduced-motion: reduce)');
 const frameInterval=1000/12,resizeDelay=140;
 let renderer,worker,frame=0,resizeTimer,readySize,lastSize,inFlight=false;
 let seconds=0,previousTick,nextFrameAt=0;
 function measure(){
  if(!visualsOn)return;
  const size=[canvas.clientWidth,canvas.clientHeight,devicePixelRatio||1];
  if(!size[0]||!size[1])return;
  if(!lastSize||size.some((value,index)=>value!==lastSize[index]))readySize=size;
  wake()
 }
 function resize(){
  if(!visualsOn)return;
  // CSS scales the current canvas during a drag. The worker receives one
  // final size, and a newer drag can replace it before it gets dispatched.
  readySize=null;
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(measure,resizeDelay)
 }
 function wake(){
  if(visualsOn&&!frame)frame=requestAnimationFrame(tick)
 }
 function tick(now){
  frame=0;
  if(!visualsOn)return;
  const moving=!still.matches&&!(mode==='live'&&pool.checked);
  if(moving&&previousTick!==undefined)seconds+=(now-previousTick)/1000;
  previousTick=moving?now:undefined;
  if(!inFlight&&(readySize||lastSize&&moving&&now>=nextFrameAt)){
   const size=readySize;
   readySize=null;
   if(size)lastSize=size;
   // Skip missed frames. The surface keeps moving in elapsed time.
   nextFrameAt=size?now+frameInterval:now+frameInterval-(now-nextFrameAt)%frameInterval;
   const draw={size,seconds,wave:remember||0};
   if(worker){
    inFlight=true;
    worker.postMessage(draw)
   }else{
    renderer??=createCoveRenderer(canvas,meshCanvas,()=>document.createElement('canvas'));
    renderer(draw)
   }
  }
  if(moving)wake()
 }
 if(typeof Worker==='function'&&typeof canvas.transferControlToOffscreen==='function'&&typeof meshCanvas.transferControlToOffscreen==='function'){
  const source=`(${runCoveWorker.toString()})(${createCoveRenderer.toString()});`;
  const address=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  try{
   worker=new Worker(address);
   const screen=canvas.transferControlToOffscreen();
   const mesh=meshCanvas.transferControlToOffscreen();
   worker.postMessage({canvas:screen,mesh},[screen,mesh]);
   worker.onmessage=()=>{
    inFlight=false;
    if(readySize)wake()
   }
  }catch{
   worker?.terminate();
   worker=null
  }finally{
   URL.revokeObjectURL(address)
  }
 }
 window.addEventListener('cove-picture',()=>{
  clearTimeout(resizeTimer);cancelAnimationFrame(frame);
  frame=0;previousTick=undefined;readySize=null;
  if(visualsOn)measure()
 });
 window.addEventListener('cove-layer',()=>{previousTick=undefined;wake()});
 still.addEventListener('change',wake);
 window.addEventListener('resize',resize);
 measure()
})();

// Distant veils of refracted sky. Draw once per size, then move the two
// transparent layers independently of the shoreline and the audio clock.
let depthSize='',depthTimer;
function paintDepth(){
 if(!visualsOn)return;
 const w=innerWidth,h=innerHeight;
 if(!w||!h||depthSize===w+'x'+h)return;
 depthSize=w+'x'+h;
 let seed=60932;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function layer(name,limit){
  const canvas=document.querySelector('#depth .'+name);
  const k=Math.min(devicePixelRatio||1,limit/Math.max(w,h));
  canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);
  const c=canvas.getContext('2d');
  c.scale(k,k);c.globalCompositeOperation='lighter';return c
 }
 const water=layer('veil',1280),stars=layer('dust',2000);
 const palette=['#80ccff','#9d92ff','#f1a4cf','#ffc994','#81ffda','#40ccff'];
 function mist(c,x,y,rx,ry,color,alpha,angle){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 mist(water,.43*w,.62*h,.59*w,.30*h,'#005eaf',.42,-.18);
 mist(water,.72*w,.4*h,.39*w,.21*h,'#157bbe',.22,-.49);
 const prism=['#42cfff','#41efd9','#ffd093','#ff87b9','#aa7dff','#48cbff'];
 for(let band=0;band<3;band++){
  const direction=band===1?-1:1;
  for(let j=0;j<190;j++){
   const t=j/189;
   const x=t*w,y=h*(.62-.25*t+.102*Math.sin(6.5*t+band*.73)+.07*band);
   const tilt=Math.atan(h/w*(-.25+.663*Math.cos(6.5*t+band*.73)));
   const color=prism[Math.floor((t*.92+band*.13)%1*6)];
   const strength=Math.sin(Math.PI*t)**2*(.48+.52*Math.sin(t*15+band)**2);
   mist(water,x,y,w*.053,h*(.012+.035*random()),color,.028*strength,tilt);
   mist(water,x,y-direction*h*.05,w*.006,h*(.05+.12*random()),color,.052*strength,.42);
  }
 }
 // A few long, reflected strands give the colours a common current.
 for(let j=0;j<32;j++){
  const t=j/31;
  const x=w*(.12+.76*t),y=h*(.69-.23*t+.055*Math.sin(t*5));
  const angle=Math.atan(h/w*(-.23+.275*Math.cos(t*5))/.76);
  mist(water,x,y,.083*w,.032*h,prism[Math.floor(t*5)],.055*Math.sin(t*Math.PI),angle)
 }
 for(let i=0;i<Math.min(1800,Math.max(420,w*h/900));i++){
  const x=random()*w,y=random()*h,size=.27+random()**9*1.25;
  const col=palette[i%6];
  if(size>1)mist(stars,x,y,size*8,size*8,col,.14,0);
  stars.fillStyle=i%3?col:'#fff3d9';stars.globalAlpha=.16+random()*.55;
  stars.beginPath();stars.ellipse(x,y,size,size*1.16,0,0,Math.PI*2);stars.fill();
  if(i%57===0){
   stars.globalAlpha=.44;
   stars.beginPath();stars.moveTo(x,y-5);stars.quadraticCurveTo(x,y,x+3,y);
   stars.quadraticCurveTo(x,y,x,y+5);stars.quadraticCurveTo(x,y,x-3,y);
   stars.quadraticCurveTo(x,y,x,y-5);stars.fill()
  }
 }
}
window.addEventListener('cove-picture',()=>clearTimeout(depthTimer));
window.addEventListener('resize',()=>{
 if(!visualsOn)return;
 clearTimeout(depthTimer);
 depthTimer=setTimeout(()=>{if(mode==='live')paintDepth()},180)
});
