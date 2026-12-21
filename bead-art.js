// Material indices match materials.h. Pigment stays characteristic of
// each material, while transmitted light and reflections share the palette.
const beadFinishes=[
 ['wood','#ab6b42','#edbc7e','#391a16'],
 ['wood','#30252c','#87604e','#130d16'],
 ['wood','#99413d','#ff9464','#391321'],
 ['burl','#ad713c','#ffdd88','#482414'],
 ['wood','#8f3938','#d37455','#381b28'],
 ['jade','#21705d','#b4f2b7','#123d45'],
 ['ivory','#c5a27f','#fff0c6','#72545b'],
 ['ceramic','#557795','#e0ebeb','#223047'],
 ['obsidian','#231d37','#817097','#090b19'],
 ['faceted','#345579','#e0faff','#142342'],
 ['magnet','#414655','#dae4ef','#111522'],
];
const waterMoods=[
 {name:'Moonlit',hue:221,shift:9,flow:1,saturation:82},
 {name:'Lagoon',hue:173,shift:12,flow:.82,saturation:75},
 {name:'Ember',hue:19,shift:10,flow:1.23,saturation:77},
 {name:'Orchid',hue:276,shift:12,flow:1.13,saturation:72},
];
const harmonies=[
 [0,0,0,0,0,0], [0,19,-21,37,-35,0], [0,180,0,180,0,180],
 [0,120,240,0,120,240], [0,53,115,174,233,293],
];
function paletteRGB(h,s,l){
 const a=s*Math.min(l,1-l);
 return [0,8,4].map(n=>{
  const k=(n+h/30+120)%12;
  return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))
 })
}
function makeBowlPalette(seed,schemeChoice,moodChoice){
 const mood=waterMoods[moodChoice==='auto'?(seed>>>12)%waterMoods.length:+moodChoice];
 const scheme=harmonies[schemeChoice==='auto'?(seed>>>20)%harmonies.length:+schemeChoice];
 const hue=mood.hue+((seed>>>3)%19-9)*mood.shift/9;
 const colors=scheme.map((offset,i)=>paletteRGB(hue+offset,mood.saturation/100,[.51,.58,.47,.65,.54,.61][i]));
 const lampColors=[colors[0],colors[scheme===harmonies[2]?0:1],colors[scheme===harmonies[4]?4:2]];
 return {colors,lampColors,flow:mood.flow,name:mood.name}
}
function paintGrain(c,i,type,edge,grain,radius){
 if(type==='burl'||radius>.19){
  c.save();c.translate(36*Math.sin(i+1),24*Math.cos(i+1));
  for(let j=1;j<59;j++){
   c.beginPath();
   for(let k=0;k<=62;k++){
    const a=k*Math.PI/31;
    const r=3.35*j*(1+.09*Math.sin(a*3+i)+.055*Math.sin(a*5+j*.12));
    c.lineTo(r*Math.cos(a),r*Math.sin(a)*.87);
   }
   c.strokeStyle=j%3?grain+'66':edge+'90';c.lineWidth=j%5===0?2.4:1;c.stroke()
  }
  c.restore()
 }else{
  for(let j=0;j<96;j++){
   const y=j*3.05-145,h=24*Math.sin(j*.12+i);
   c.beginPath();c.moveTo(-131,y);
   c.bezierCurveTo(-20,y+h,36,y-.62*h,131,y+14);
   c.strokeStyle=j%4?grain+'55':edge+'70';c.lineWidth=1.25+.9*Math.sin(j*3.4);c.stroke()
  }
 }
 for(let j=0;j<240;j++){
  c.fillStyle=j%2?grain+'50':edge+'49';
  c.fillRect(119*Math.sin(j*312+i),120*Math.sin(j*43.17),2.4,1.1)
 }
}
function beadSprite(i,radius,type,tint){
 const [finish,base,edge,grain]=beadFinishes[type]||beadFinishes[0];
 const ink='rgb('+tint.join(',')+')';
 const rgba=a=>'rgba('+tint.join(',')+','+a+')';
 return tile(256,c=>{
  arc(c,0,0,122,glaze(c,-37,-42,180,edge,base,base,grain));c.clip();
  if(finish==='wood'||finish==='burl'){
   paintGrain(c,i,finish,edge,grain,radius);
   if(i%4===0){
    arc(c,0,0,26,edge+'86',3);
    arc(c,0,0,25,glaze(c,5,9,25,grain,base,grain))
   }
  }else if(finish==='jade'||finish==='ivory'){
   // Cached broad transmitted glow with mottled depth, confined to the rim.
   for(let j=0;j<21;j++){
    const x=92*Math.sin(i*43+j*49),y=92*Math.cos(j*39+i*21),r=14+j%5*9;
    arc(c,x,y,r,glaze(c,x,y,r,(j%3?edge:grain)+'4c','transparent'))
   }
   c.globalCompositeOperation='screen';
   arc(c,77,65,116,glaze(c,91,74,116,edge+'b0',rgba(.43),'transparent'));
   c.globalCompositeOperation='source-over'
  }else if(finish==='faceted'){
   c.save();c.rotate(.47+i*.19);
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5,b=a+Math.PI/5;
    c.beginPath();c.moveTo(19*Math.sin(a*3),21*Math.cos(a));
    c.lineTo(118*Math.cos(a),118*Math.sin(a));c.lineTo(118*Math.cos(b),118*Math.sin(b));c.closePath();
    c.fillStyle=j%3===0?rgba(.65):j%3===1?'#c5effc75':'#100d3770';c.fill();
    c.strokeStyle=j%2?'#e1fcff66':rgba(.75);c.lineWidth=1.5;c.stroke()
   }
   arc(c,-35,-34,63,glaze(c,-35,-34,63,'#f3ffff8f',rgba(.38),'transparent'));
   c.restore()
  }else if(finish==='ceramic'){
   for(let j=0;j<7;j++)arc(c,-10,4,39+j*13,j%2?rgba(.4):edge+'45',j%2?1.4:3.4,.22,5.95);
   for(let j=0;j<20;j++)arc(c,87*Math.cos(j*.314),87*Math.sin(j*.314),3,edge+'b0')
  }else if(finish==='magnet'){
   const metal=c.createLinearGradient(0,-112,0,115);
   metal.addColorStop(0,edge);metal.addColorStop(.28,base);
   metal.addColorStop(.47,grain);metal.addColorStop(.64,base);metal.addColorStop(1,grain);
   arc(c,0,0,118,metal);
   arc(c,0,0,111,edge+'7d',3,3.18,5.94);
   arc(c,0,0,111,ink,4,.12,2.38)
  }else{
   // Obsidian has a thin conchoidal sheen and a dark, nearly opaque core.
   for(let j=0;j<7;j++)arc(c,-37,33,38+j*17,edge+'37',1.7,.7,4.2);
   arc(c,50,48,86,glaze(c,50,48,86,rgba(.4),'transparent'))
  }
 })
}
function reliefTile(w,h,sign){
 const canvas=document.createElement('canvas');
 canvas.width=112;canvas.height=Math.max(30,Math.min(148,Math.round(112*h/w)));
 const c=canvas.getContext('2d'),image=c.createImageData(canvas.width,canvas.height);
 const half=Math.min(w,h),tau=2*Math.PI;
 for(let j=0;j<canvas.height;j++)for(let i=0;i<canvas.width;i++){
  const x=(2*i/(canvas.width-1)-1)*w/half,y=(2*j/(canvas.height-1)-1)*h/half;
  const lift=sign*(.55*Math.sin(tau*(.34*x+.19*y))+.45*Math.sin(tau*(.16*x-.52*y+.12)));
  const k=4*(j*canvas.width+i),lit=lift>0;
  image.data[k]=lit?86:3;image.data[k+1]=lit?167:4;image.data[k+2]=lit?191:33;
  image.data[k+3]=Math.abs(lift)**1.8*(lit?82:114);
 }
 c.putImageData(image,0,0);
 return canvas
}
