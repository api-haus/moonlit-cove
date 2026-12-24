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
// From far off the pieces are giants, and throw long shadows on each other, the
// clouds and the land. How much of the lamp is kept from p: steps towards it
// through the height map, wider and softer the further off what hides it.
const thrown=`
 uniform sampler2D stand;
 float shadowed(vec3 p){
  // The lamp is held low, so that the shadows stay long at any hour.
  vec3 way=vec3(normalize(SUN.xy),.36);
  float hid=0.,jog=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<10;i++){
   float s=.04+.08*(float(i)+jog);
   vec3 q=p+way*s;
   hid=max(hid,smoothstep(0.,.02+.12*s,texture(stand,.5+.5*project(q)).r-q.z)*(1.-.75*s));
  }
  return hid*grown(5.,11.);
 }`;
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
