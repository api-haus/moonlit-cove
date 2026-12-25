// The way out: a slider down the side of the screen that only goes where one
// has already been. Rolling on past there opens the rest. It moves as far as
// one rolls and stops when one stops.
//   roll(by)  go so far. Gives back how much of it there was way for
//   know(v)   it is known up to here
function createWay({name,max,value,show,change,marks,explored}){
 const read=make('output'),row=make('div',{id:'way',class:'ui',role:'slider',tabindex:0,'aria-label':name,'aria-orientation':'vertical','aria-valuemin':0},
  make('i',{class:'known'}),...marks.map(([v,title])=>make('i',{class:'mark',title,style:`--v:${v/max}`})),make('i',{class:'edge'}),make('b',{},read));
 const spots=[...row.querySelectorAll('.mark')];
 let at=value,far=value,sent=value,telling=0;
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
 function roll(by){
  const from=at;at=Math.max(0,Math.min(max,at+by));
  if(at>far){far=at;clearTimeout(telling);telling=setTimeout(()=>explored(far),400)}
  put();return at-from
 }
 // To where it is touched. Close to home or to the edge of what is known, right
 // to it.
 function reach(event){
  const box=row.getBoundingClientRect(),v=(event.clientY-box.top-16)/(box.height-32)*max,close=14/(box.height-32)*max;
  at=Math.abs(v-far)<close?far:v<close?0:Math.min(far,v);put()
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
 return {row,roll,set(v){v=+v;at=sent=v;far=Math.max(far,v);draw()},know(v){if(v>far){far=Math.min(max,v);draw()}},get far(){return far}}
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
