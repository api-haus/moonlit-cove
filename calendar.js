// The year ahead: a strip of every season and feast, the official holidays of
// the country the clock belongs to, and a countdown to whatever comes next.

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
 // A bowl as it will be dealt on that day.
 const visit=o=>{controls.set('season',o.id);deal();tell(o.cheer+'. "By the calendar" brings today back.')};
 let ahead=[],known={},drawnFor='';
 const text=(node,v)=>{if(node.textContent!==v)node.textContent=v};
 function draw(){
  const now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),1),span=365*day,at=t=>(100*(t-start)/span);
  ahead=upcoming(now,known);drawnFor=now.toDateString();
  const lanes=[],parts=[];
  for(let i=0;i<12;i++){
   const from=new Date(now.getFullYear(),now.getMonth()+i,1);
   parts.push(make('i',{class:'month',style:`left:${at(from)}%`},from.toLocaleDateString('en-GB',{month:'narrow'})))
  }
  const bars=[now.getFullYear()-1,now.getFullYear(),now.getFullYear()+1].flatMap(year=>feasts.map(f=>({f,span:spanOf(f,year)})))
   .filter(({span:[from,,,gone]})=>at(gone)>0&&at(from)<100).sort((a,b)=>!!b.f.pieces-!!a.f.pieces||a.span[0]-b.span[0]);
  for(const {f,span:[from,full,fade,gone]} of bars){
   const left=Math.max(0,at(from)),right=Math.min(100,at(gone)),share=t=>100*(at(t)-left)/(right-left);
   if(right-left<1.5)continue;
   // Each takes the first lane with room for it and its name.
   const end=Math.max(right,left+3+2*f.name.length);
   let lane=0;
   while(lanes[lane]?.some(([a,b])=>left<b&&end>a))lane++;
   (lanes[lane]??=[]).push([left,end]);
   parts.push(make('button',{class:'span',title:`${f.name}: ${dated(new Date(from))} to ${dated(new Date(gone-day))}. Press to see it now.`,style:`left:${left}%;width:${right-left}%;top:${21+lane*18}px;--hue:${f.hue};background:linear-gradient(90deg,transparent ${share(from)}%,var(--hue) ${share(full)}%,var(--hue) ${share(fade)}%,transparent ${share(gone)}%)`,
    onclick:()=>{controls.set('season',f.id);tell(f.name+'. "By the calendar" brings today back.')}},f.name))
  }
  for(const h of ahead)if(h.off)parts.push(make('i',{class:h.some?'off some':'off',title:`${h.off}, ${dated(h.at)}`,style:`left:${at(h.at)}%`}));
  // Every day worth marking is a tick in its own colours.
  const marks=marksAhead(now);
  for(const {o,day:d} of marks)parts.push(make('i',{class:'mark',title:`${o.name}, ${dated(midnight(d))}`,style:`left:${at(midnight(d))}%;width:max(3px,${o.days/3.65}%);background:${ribbonOf(o)}`}));
  const on=occasionsOn(numberOf(now)).slice(0,6);
  mixed.hidden=!on.length;mixed.replaceChildren('In the mix today',...on.map(([o])=>make('button',{title:o.cheer,onclick:()=>visit(o)},make('i',{style:'background:'+ribbonOf(o)}),o.name)));
  parts.push(make('i',{class:'now',title:'Today',style:`left:${at(now)}%`}));
  strip.style.height=46+18*lanes.length+'px';strip.replaceChildren(...parts);
  const soon=[...ahead.slice(1),...marks.filter(({o,day:d})=>o.strength>=.4&&d>numberOf(now)).map(({o,day:d})=>({o,name:o.name,at:midnight(d)}))].sort((a,b)=>a.at-b.at);
  list.replaceChildren(...soon.slice(0,14).map(h=>{
   const said=[make('b',{},...h.o?[make('i',{style:'background:'+ribbonOf(h.o)})]:[],h.name),make('time',{},until(h.at-now)),
    make('span',{},(h.own?h.own+' · ':'')+h.at.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+(h.off?h.some?' · holiday in some regions':' · holiday':''))];
   return make('li',{},...h.o?[make('button',{title:'Press to see it now',onclick:()=>visit(h.o)},...said)]:said)
  }));
  tick()
 }
 // On the day itself, the one after it takes over in the afternoon.
 const nearest=now=>ahead[0].at>now||now.getHours()<12?ahead[0]:ahead[1]??ahead[0];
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
  const shown=nearest(now),far=shown.at-now,final=shown.id&&far>0&&far<=1e4&&world.countdown!=='never'?String(Math.ceil(far/1000)):'';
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
