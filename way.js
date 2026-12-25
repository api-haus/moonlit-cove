// The way out: a slider down the side of the screen that only goes where one
// has already been. Rolling on past there opens the rest, slowly.
//   roll(by)  go so far. In known parts at once. Beyond, an eighth of it is
//             stored and let out at an even pace, so that the whole way takes
//             five minutes however hard one rolls.
//   know(v)   it is known up to here
const wayPace=.7,wayShare=.125,wayStore=2.1;
function createWay({name,max,value,show,change,marks,explored}){
 const read=make('output'),row=make('div',{id:'way',class:'ui',role:'slider',tabindex:0,'aria-label':name,'aria-orientation':'vertical','aria-valuemin':0},
  make('i',{class:'known'}),...marks.map(([v,title])=>make('i',{class:'mark',title,style:`--v:${v/max}`})),make('i',{class:'edge'}),make('b',{},read));
 const spots=[...row.querySelectorAll('.mark')];
 let at=value,far=value,sent=value,store=0,pace=0,frame=0,last=0,told=0;
 function draw(){
  row.style.setProperty('--at',at/max);row.style.setProperty('--far',far/max);
  row.setAttribute('aria-valuemax',Math.round(far));row.setAttribute('aria-valuenow',Math.round(at));
  read.textContent=show(at);row.setAttribute('aria-valuetext',read.textContent);
  spots.forEach((s,i)=>{s.hidden=marks[i][0]>far})
 }
 function put(){
  draw();
  const v=Math.round(at*10)/10;
  if(v!==sent){sent=v;change(v)}
 }
 function glide(now){
  const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
  pace+=(wayPace*Math.min(1,store/.35)-pace)*(1-Math.exp(-dt/.12));
  const step=Math.min(store,pace*dt);
  store-=step;at=far=Math.min(max,far+step);
  if(store<.004||far===max)store=pace=0;
  frame=store?requestAnimationFrame(glide):0;
  if(!frame||now-told>2000){told=now;explored(far)}
  put()
 }
 function roll(by){
  if(by<=0){store=pace=0;at=Math.max(0,at+by)}
  else{
   const walk=Math.min(by,far-at);at+=walk;
   if(by>walk&&far<max)store=Math.min(wayStore,store+(by-walk)*wayShare);
   if(store&&!frame){last=performance.now();frame=requestAnimationFrame(glide)}
  }
  put()
 }
 // To where it is touched. Close to home or to the edge of what is known, right
 // to it.
 function reach(event){
  const box=row.getBoundingClientRect(),v=(event.clientY-box.top-16)/(box.height-32)*max,close=14/(box.height-32)*max;
  store=pace=0;at=Math.abs(v-far)<close?far:v<close?0:Math.min(far,v);put()
 }
 row.onpointerdown=event=>{if(event.button)return;row.setPointerCapture(event.pointerId);row.classList.add('held');reach(event)};
 row.onpointermove=event=>{if(row.classList.contains('held'))reach(event)};
 row.onlostpointercapture=()=>row.classList.remove('held');
 row.onkeydown=event=>{
  const by={ArrowDown:5,ArrowRight:5,PageDown:20,End:far-at,ArrowUp:-5,ArrowLeft:-5,PageUp:-20,Home:-max}[event.key];
  if(by===undefined)return;
  event.preventDefault();event.stopPropagation();roll(by)
 };
 draw();
 return {row,roll,set(v){v=+v;store=pace=0;at=sent=v;far=Math.max(far,v);draw()},know(v){if(v>far){far=Math.min(max,v);draw()}},get far(){return far},get rolling(){return pace/wayPace}}
}
// A second place to keep what should not get lost, beside the plain one.
const keepsake=(()=>{
 const base=()=>new Promise((done,fail)=>{
  const ask=indexedDB.open('cove',1);
  ask.onupgradeneeded=()=>ask.result.createObjectStore('kept');
  ask.onsuccess=()=>done(ask.result);ask.onerror=()=>fail(ask.error)
 });
 async function use(mode,act){
  try{
   const db=await base();
   try{
    return await new Promise((done,fail)=>{
     const deal=db.transaction('kept',mode),ask=act(deal.objectStore('kept'));
     deal.oncomplete=()=>done(ask.result);deal.onabort=()=>fail(deal.error)
    })
   }finally{db.close()}
  }catch{}
 }
 return {get:key=>use('readonly',all=>all.get(key)),set:(key,v)=>use('readwrite',all=>all.put(v,key))}
})();
