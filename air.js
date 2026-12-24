// Air over the pool, as light meets it on its way up to the eye. It lies on the
// water and thins with height, and at every scale the pieces are giants in it:
// their feet are drowned and their heads stand out above. Near by it is steam,
// from the sky a haze of finer drops, from space the blue of the air itself.
//
// Droplets throw light mostly forward, by the fit of Jendersie and d'Eon (2023)
// to Mie's solution for water, for a droplet so many micrometres across.
const droplet=d=>[
 Math.exp(-.0990567/(d-1.67154)),
 Math.exp(-2.20679/(d+3.91029)-.428934),
 Math.exp(3.62489-8.29288/(d+5.52825)),
 Math.exp(-.599085/(d-.641583)-.665888)
];
// From far off the pieces are giants, and shade each other, the clouds and the
// land. Each is a ball in space, drawn over all it may darken. What it darkens
// lies at the height the map of heights gives. First the lamp it keeps out, then
// the open sky: near its foot most, and ever less as it fills less of the view.
const shadeShaders=(g,common)=>({gloom:()=>g.pass(common+`
 // The lamp is held low, so that the shadows stay long at any hour.
 const float LOW=.42;
 flat in vec4 ball;
 uniform sampler2D stand;
 uniform vec2 resolution;
 void main(){
  vec3 eye=vec3(0.,camera.yz)/camera.w,ground1=vec3(plane(2.*gl_FragCoord.xy/resolution-1.),0.);
  float high=max(0.,texelFetch(stand,ivec2(gl_FragCoord.xy)*2,0).r),r=ball.w;
  vec3 p=mix(ground1,eye,high/eye.z),to=ball.xyz-p,lamp1=normalize(vec3(normalize(SUN.xy),LOW));
  float along=dot(to,lamp1),off=sqrt(max(0.,dot(to,to)-along*along)),far1=length(to);
  // The rim of the shadow spreads with the way it has come, and the core thins.
  float blur1=.015+.22*max(0.,along)+.1*r;
  float lamp2=(1.-smoothstep(r-blur1,r+blur1,off))*min(1.,1.6*r*r/(blur1*blur1+r*r*.6))*smoothstep(-.2*r,.7*r,along);
  float sky=clamp(.45+.9*to.z/far1,0.,1.)*max(0.,r*r/(far1*far1)-.2)*.95;
  // A piece hides no sky from itself but at its own foot.
  if(high>.01)sky=mix(.62*smoothstep(.75,-.1,-to.z/r),sky,smoothstep(1.03,1.25,far1/r));
  color=vec4(vec3(1.-lamp2),1.-min(.9,sky));
 }`,common+`
 const float LOW=.42;
 flat out vec4 ball;
 void main(){
  ball=sphere(gl_InstanceID);
  // A slime stands taller than a ball.
  if(finish(gl_InstanceID).x==11.)ball.z+=.5*ball.w;
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1),way=-normalize(SUN.xy);
  float r=ball.w,wide=2.7*r,reach=max(wide,(max(0.,ball.z)+r)/LOW+2.*r);
  gl_Position=vec4(project(vec3(ball.xy+way*mix(-wide,reach,q.x)+vec2(-way.y,way.x)*wide*(2.*q.y-1.),0.)),0.,1.);
 }`)});
const aerial=`
 // Against light thrown evenly all round. u is the cosine of its turn.
 float droplets(float u,vec4 fit){
  vec2 g2=fit.xy*fit.xy,lobes=(1.-g2)/pow(1.+g2-2.*fit.xy*u,vec2(1.5));
  return mix(lobes.x,lobes.y*(1.+fit.z*u*u)/(1.+fit.z*(1.+2.*g2.y)/3.),fit.w);
 }
 const vec4 STEAM=vec4(${droplet(20).map(v=>v.toFixed(5))}),HAZE=vec4(${droplet(5).map(v=>v.toFixed(5))});
 // What it sheds towards the eye, and the share of the scene it hides. All of
 // it together is as deep as thick; near is the light of the lamps in it.
 vec4 air(vec3 eye,vec3 p,float thick,vec3 near){
  vec3 way=normalize(p-eye);
  float u=dot(SUN,way),far1=grown(3.,10.),blue=.75*grown(10.,18.);
  float seen=thick*exp(-max(0.,p.z)/.13)/max(.2,-way.z),hid=1.-exp(-seen);
  vec3 sun1=lamp()*mix(.32,.5,night),pale=mix(vec3(.42,.52,.62),vec3(.045,.06,.17),night)*skylight;
  // Light that has bounced from drop to drop comes from everywhere.
  vec3 wet=sun1*(mix(droplets(u,STEAM),droplets(u,HAZE),far1)+.35*max(0.,SUN.z))+pale+near;
  vec3 dry=vec3(.33,.77,1.9)*(sun1*.75*(1.+u*u)+pale)+near;
  return vec4(mix(wet,dry,blue)*hid,hid);
 }`;
