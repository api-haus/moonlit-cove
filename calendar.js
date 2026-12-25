// The year ahead: a strip of every day with a name, each as large as the next,
// the official holidays of the country the clock belongs to, and a countdown to
// whatever comes next.

// The country a time zone is in, else the one the language names.
// Null where nobody has listed its holidays.
function countryOf(zone,language,{countries,zones}){
 const here=Object.keys(zones).find(code=>zones[code].includes(zone));
 let told;
 try{told=new Intl.Locale(language).maximize().region}catch{}
 return countries.includes(here??told)?here??told:null
}
// What is still to come within a year, soonest first. A feast on a holiday is
// one entry. holidays maps a year to rows of day, own name, English name, and 1
// where only some regions keep it.
function upcoming(now,holidays={}){
 const list=new Map(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate()),end=new Date(now.getFullYear()+1,now.getMonth(),now.getDate());
 const add=(at,entry)=>{
  if(at<today||at>=end)return;
  const key=+at,known=list.get(key);
  if(known?.id&&!entry.id){known.off??=entry.name;known.own??=entry.own;known.some??=entry.some}
  else if(known)known.also=[...known.also??[],entry.name];
  else list.set(key,{at,...entry})
 };
 for(const year of [now.getFullYear(),now.getFullYear()+1]){
  for(const f of feasts)if(f.day!==undefined)add(dayOf(f,year),{id:f.id,name:f.name,cheer:f.cheer});
  for(const [day,own,english,some] of holidays[year]??[])add(new Date(year,day.slice(0,2)-1,+day.slice(3)),{name:english||own,own:english?own:undefined,off:english||own,some})
 }
 return [...list.values()].sort((a,b)=>a.at-b.at)
}
// The days of occasions.js in the coming year that lie ahead, soonest first.
const marksAhead=now=>occasions.map(o=>({o,day:nextDay(o,numberOf(now))})).filter(m=>m.day!==null&&m.day<numberOf(now)+365).sort((a,b)=>a.day-b.day);
const midnight=day=>{const d=new Date(day*864e5);return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())};
function until(ms){
 const s=Math.max(0,Math.ceil(ms/1000)),d=s/86400|0,h=s/3600%24|0,m=s/60%60|0;
 return d>6?d+' days':d?d+' d '+h+' h':h?h+' h '+m+' min':m?m+' min '+String(s%60).padStart(2,'0')+' s':s+' s'
}
function createCalendar({host,controls,shelf,tell,deal}){
 const day=864e5,dated=at=>at.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
 const next=make('div',{class:'next'}),strip=make('div',{class:'year'}),list=make('ul',{class:'coming'}),mixed=make('div',{class:'mixed'}),where=make('select',{id:'country','aria-label':'Holidays of'});
 const last=make('div',{id:'last','aria-hidden':'true'});
 controls.section('Year').prepend(next,mixed,strip,list,make('label',{class:'where'},'Holidays of',where));
 host.append(last);
 // A bowl as it will be on that day.
 const visit=o=>{controls.set('season',o.id);if(o.lean)deal();tell(o.cheer+'. "By the calendar" brings today back.')};
 const hueOf=h=>h.o?ribbonOf(h.o):h.id?feasts.find(f=>f.id===h.id).hue:'var(--gold)',wide=32,tall=23;
 let ahead=[],known={},drawnFor='';
 const text=(node,v)=>{if(node.textContent!==v)node.textContent=v};
 function draw(){
  const now=new Date(),today1=numberOf(now),start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1),at=t=>wide*Math.round((t-start)/day);
  drawnFor=now.toDateString();
  // One list for every day with a name. None stands above another.
  const marks=marksAhead(now).map(({o,day:d})=>({o,name:o.name,at:midnight(d),days:o.days}));
  ahead=[...upcoming(now,known),...marks].sort((a,b)=>a.at-b.at);
  const lanes=[],parts=[];
  for(let i=0;i<13;i++){
   const from=new Date(now.getFullYear(),now.getMonth()+i,1);
   parts.push(make('i',{class:'month',style:`left:${Math.max(0,at(from))}px;width:${at(new Date(from.getFullYear(),from.getMonth()+1,1))-Math.max(0,at(from))}px`},make('b',{},from.toLocaleDateString('en-GB',{month:'long'}))))
  }
  // Behind them the seasons fade into each other.
  for(const year of [now.getFullYear()-1,now.getFullYear(),now.getFullYear()+1])for(const f of feasts)if(f.day===undefined){
   const [from,full,fade,gone]=spanOf(f,year).map(at),share=x=>100*(x-Math.max(0,from))/(Math.min(367*wide,gone)-Math.max(0,from));
   if(gone>0&&from<367*wide)parts.push(make('i',{class:'tint',style:`left:${Math.max(0,from)}px;width:${Math.min(367*wide,gone)-Math.max(0,from)}px;--hue:${f.hue};background:linear-gradient(90deg,transparent ${share(from)}%,var(--hue) ${share(full)}%,var(--hue) ${share(fade)}%,transparent ${share(gone)}%)`}))
  }
  for(const h of ahead){
   const left=at(h.at),end=left+Math.max(wide*(h.days??1),Math.min(180,16+6.4*h.name.length));
   let lane=0;
   while(lanes[lane]>left)lane++;
   lanes[lane]=end;
   parts.push(make(h.o||h.id?'button':'span',{class:'span',title:`${h.name}, ${dated(h.at)}${h.off?', holiday':''}`,style:`left:${left}px;width:${end-left-3}px;top:${22+lane*tall}px`,
    ...h.o||h.id?{onclick:()=>visit(h.o??h)}:{}},h.name,make('i',{style:`width:${wide*(h.days??1)-3}px;background:${hueOf(h)}`})))
  }
  const on=occasionsOn(today1).slice(0,6);
  mixed.hidden=!on.length;mixed.replaceChildren('In the mix today',...on.map(([o])=>make('button',{title:o.cheer,onclick:()=>visit(o)},make('i',{style:'background:'+ribbonOf(o)}),o.name)));
  parts.push(make('i',{class:'now',title:'Today',style:`left:${at(now)}px`}));
  strip.style.height=34+tall*lanes.length+'px';strip.replaceChildren(...parts);
  list.replaceChildren(...ahead.slice(1,15).map(h=>{
   const said=[make('b',{},make('i',{style:'background:'+hueOf(h)}),h.name),make('time',{},until(h.at-now)),
    make('span',{},(h.own?h.own+' · ':'')+h.at.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+(h.off?h.some?' · holiday in some regions':' · holiday':''))];
   return make('li',{},...h.o||h.id?[make('button',{title:'Press to see it now',onclick:()=>visit(h.o??h)},...said)]:said)
  }));
  tick()
 }
 strip.addEventListener('wheel',e=>{if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();strip.scrollLeft+=e.deltaY},{passive:false});
 // On the day itself, the one after it takes over in the afternoon.
 const nearest=now=>ahead[0].at>now||now.getHours()<12?ahead[0]:ahead.find(h=>h.at>now)??ahead[0];
 // Says once what the week has in store.
 function announce(){
  if(!ahead[0]||world.countdown==='never')return;
  const now=new Date(),{name,at}=nearest(now),left=at-now;
  // What is on this very day has the first word.
  const own=occasionsOn(numberOf(now)).find(([o,s])=>s>=.99*o.strength||o.mood==='q'&&s>.2);
  if(left>day&&own)return tell(own[0].cheer);
  if(left<=7*day)tell(name+(left>0?' in '+until(left):' is today'))
 }
 // Once a second, and nothing is written unless it changed.
 function tick(){
  const now=new Date();
  if(now.toDateString()!==drawnFor)return draw();
  const first=ahead[0];
  if(!first)return;
  const left=first.at-now,said=left>0?'in '+until(left):'today';
  if(!next.firstChild)next.append(make('b'),make('time'),make('span'));
  text(next.children[0],first.name);text(next.children[1],said);
  text(next.children[2],(first.own?first.own+' · ':'')+dated(first.at)+(first.off?first.some?' · holiday in some regions':' · official holiday':''));
  const shown=ahead.find(h=>h.id&&h.at>now)??first,far=shown.at-now,final=far>0&&far<=1e4&&world.countdown!=='never'?String(Math.ceil(far/1000)):'';
  if(last.textContent!==final){
   if(last.textContent==='1'&&!final)tell(shown.cheer??first.cheer??'It is time.');
   last.textContent=final;last.classList.remove('on');void last.offsetWidth;last.classList.toggle('on',!!final)
  }
 }
 async function load(chosen){
  try{
   const ask=async name=>{const r=await fetch('days/'+name+'.json');if(!r.ok)throw Error(name);return r.json()};
   const map=await ask('zones'),own=countryOf(Intl.DateTimeFormat().resolvedOptions().timeZone,navigator.language,map),names=new Intl.DisplayNames(['en'],{type:'region'}),code=chosen||own;
   const nations=map.countries.map(c=>[c,names.of(c)]).sort((a,b)=>a[1].localeCompare(b[1]));
   where.replaceChildren(make('option',{value:''},own?`${names.of(own)} (from your clock)`:'Choose a country'),...nations.map(([c,name])=>make('option',{value:c},name)));
   where.value=chosen||'';
   if(code)shelf.set('days',{chosen,rows:await ask(code)})
  }catch{
   // Offline: what was fetched last time will do.
   if(!shelf.get('days'))where.parentElement.hidden=true
  }
  known=shelf.get('days')?.rows??{};
  easterFrom(known);draw()
 }
 where.onchange=()=>load(where.value);
 draw();load(shelf.get('days')?.chosen||'');
 setInterval(()=>{if(!document.hidden)tick()},1000);
 return {draw,tick,announce}
}
