// Everything about the bowl as a whole that can be turned. One entry per
// control. Adding one here gives it a place in its panel, a reset, a saved
// value and a call to `changed`.
//   bar   a slider as tall as a finger, dragged anywhere along it
//   hue   the same, over a rainbow
//   chips one choice out of a few
//   way   down the side of the screen, see way.js
// `when` names a control that must be above zero for this one to be heard.
const signed=unit=>v=>(v>0?'+':'')+v+unit,share=v=>v+'%';
const topics=[
 {name:'Bowl',icon:'<path d="M3 11h18c0 5-4 9-9 9s-9-4-9-9Z"/><circle cx="9" cy="7" r="2.6"/><circle cx="15" cy="6" r="3.4"/>'},
 {name:'Yours',icon:'<path d="M12 20C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 19 15 12 20Z"/>'},
 {name:'Water',icon:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/><path d="M9 15a3 3 0 0 0 3 3"/>'},
 {name:'Light',icon:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>'},
 {name:'Sound',icon:'<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>'},
 {name:'Year',icon:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4m8-4v4"/><path d="M12 13v3h2"/>'},
 {name:'Rest',icon:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>'}
];
// How wide the picture is, in tenths of a doubling from three metres.
const vistas=[[0,'Fishing hole'],[20,'Lagoon'],[70,'River'],[105,'Lake'],[140,'Sea'],[170,'Ocean'],[190,'Continents'],[205,'Planet']];
function vista(v){
 const metres=3*2**(v/10),wide=metres<1000?[metres,' m']:[metres/1000,' km'];
 return {name:vistas.findLast(([from])=>v>=from)[1],wide:Number(wide[0].toPrecision(2)).toLocaleString('en')+wide[1]}
}
const dials=[
 {topic:'Bowl',id:'count',name:'Balls',min:0,max:96,value:bowlful(),show:String},
 {topic:'Bowl',id:'girth',name:'Ball size',min:40,max:220,value:100,show:share},
 {topic:'Bowl',id:'scale',kind:'way',name:'Zoom out',min:0,max:210,value:0,marks:vistas,show:v=>vista(v).name},
 {topic:'Bowl',id:'magnets',name:'Magnets',min:0,max:100,value:42,show:share},
 {topic:'Water',id:'hue',kind:'hue',name:'Colour',min:-180,max:180,value:0,show:v=>v?signed('°')(v):'Azure'},
 {topic:'Water',id:'viscosity',name:'Thickness',min:55,max:230,value:100,show:share},
 {topic:'Water',id:'current',name:'Current',min:0,max:500,value:100,show:v=>v?share(v):'Still'},
 {topic:'Water',id:'floorRelief',name:'Floor',min:-100,max:100,value:32,show:v=>v?signed('%')(v):'Flat'},
 {topic:'Light',id:'sky',kind:'chips',name:'Time of day',value:'night',options:[['night','Night'],['day','Day']]},
 {topic:'Year',id:'season',kind:'chips',name:'Time of year',value:'auto',options:[['auto','By the calendar'],['none','None'],...feasts.map(f=>[f.id,f.name])]},
 {topic:'Year',id:'countdown',kind:'chips',name:'Mention what is near',value:'week',options:[['week','In the last week'],['never','Never']]},
 {topic:'Light',id:'pace',name:'Moon and sun',min:0,max:1000,step:10,value:100,show:v=>v?share(v):'Still'},
 {topic:'Light',id:'brightness',name:'Brightness',min:30,max:220,value:100,show:share},
 {topic:'Light',id:'mist',name:'Mist',min:0,max:200,value:100,show:v=>v?share(v):'None'},
 {topic:'Light',id:'snow',name:'Snow and ice',min:0,max:200,value:100,show:v=>v?share(v):'None'},
 {topic:'Light',id:'flyers',name:'Things that fly by',min:0,max:300,value:100,show:v=>v?share(v):'None'},
 {topic:'Light',id:'fairy',name:'Fairy lights',min:0,max:200,value:100,show:v=>v?share(v):'Off'},
 {topic:'Light',id:'ultra',name:'UV glow',min:0,max:300,value:100,show:share},
 {topic:'Light',id:'sparkle',name:'Sparkle',min:0,max:400,value:100,show:share},
 {topic:'Sound',id:'level',name:'Volume',min:0,max:100,value:100,show:share},
 {topic:'Sound',id:'woodVolume',name:'Balls',min:0,max:150,value:100,show:share},
 {topic:'Sound',id:'woodPitch',name:'Ball pitch',min:-12,max:12,step:.5,value:0,show:signed(' st')},
 {topic:'Sound',id:'woodSpread',name:'Spread of notes',min:0,max:200,value:100,show:share},
 {topic:'Sound',id:'slimeVoices',name:'Slime voices',min:0,max:200,value:100,show:v=>v?share(v):'Quiet'},
 {topic:'Sound',id:'water',name:'Water',min:0,max:400,value:94,show:share},
 {topic:'Sound',id:'waterTone',name:'Water tone',min:-100,max:100,value:10,show:signed('%')},
 {topic:'Sound',id:'places',name:'Places around',min:0,max:200,value:100,show:v=>v?share(v):'Quiet'},
 {topic:'Sound',id:'room',name:'Echo',min:0,max:100,value:100,show:share},
 {topic:'Sound',id:'drone',name:'Drone',min:0,max:100,value:38,show:share},
 {topic:'Sound',id:'character',name:'Drone flutter',min:0,max:100,value:67,show:share,when:'drone'},
 {topic:'Sound',id:'shore',name:'Surf',min:0,max:100,value:19,show:share},
 {topic:'Sound',id:'purr',name:'Purr in the surf',min:0,max:100,step:.1,value:32,show:v=>Math.round(v)+'%',when:'shore'},
 {topic:'Rest',id:'length',kind:'chips',name:'Play for',value:'0',options:[['0','Endless'],['45','45 min'],['90','90 min'],['180','3 h'],['480','8 h'],['600','10 h']]},
 {topic:'Rest',id:'screen',kind:'chips',name:'When left alone, go dark',value:'20',options:[['20','20 s'],['60','1 min'],['1','Never']]},
 {topic:'Rest',id:'awake',kind:'chips',name:'Keep the display awake',value:'no',options:[['no','No'],['yes','Yes']]},
 {topic:'Rest',id:'quality',kind:'chips',name:'Detail',value:'auto',options:[['auto','Automatic'],['battery','Saver'],['high','High']]}
];
const world=Object.fromEntries(dials.map(c=>[c.id,c.value]));
function make(tag,attributes={},...inside){
 const el=document.createElement(tag);
 for(const [key,v] of Object.entries(attributes)){
  if(key.startsWith('on')||key==='innerHTML'||key==='hidden')el[key]=v;
  else if(v!=null)el.setAttribute(key,v)
 }
 el.append(...inside);
 return el
}
const drawn=inside=>`<svg viewBox="0 0 24 24" aria-hidden="true">${inside}</svg>`;
// A slider with its name and value inside it. Double-click or the arrow puts
// it back. `home` may be null when there is nothing to go back to.
function createBar({id,name,min,max,step=1,value,show,kind,change,home=value}){
 const input=make('input',{type:'range',id,min,max,step,'aria-label':name});
 const read=make('output'),back=make('button',{class:'back','aria-label':'Reset '+name,innerHTML:drawn('<path d="M4 5v5h5"/><path d="M5 10a8 8 0 1 1-1 5"/>')});
 const row=make('div',{class:'bar'+(kind==='hue'?' rainbow':'')},make('label',{},input,make('b',{},name),read),back);
 function set(v){
  input.value=v;
  input.style.setProperty('--fill',100*(input.value-min)/(max-min)+'%');
  read.textContent=show(+input.value);
  input.setAttribute('aria-valuetext',read.textContent);
  back.disabled=home===null||+input.value===home
 }
 const reset=()=>{if(home!==null){set(home);change(home)}};
 input.oninput=()=>{set(input.value);change(+input.value)};
 row.ondblclick=reset;back.onclick=reset;
 set(value);
 return {row,set}
}
function createChips({id,name,options,value,change}){
 const row=make('div',{class:'chips',role:'radiogroup','aria-label':name,id});
 const set=v=>{for(const b of row.children)b.setAttribute('aria-checked',String(b.value===String(v)))};
 for(const [v,face,title] of options){
  row.append(make('button',{type:'button',role:'radio',value:v,'aria-label':title,innerHTML:face,onclick(){set(v);change(v)}}))
 }
 set(value);
 return {row,set}
}
// Panels, one per topic, and the rail that opens them.
function createControls({rail,panel,side,changed,toggled,explored}){
 const parts={},sections={};
 let open=null;
 const title=make('h2'),body=make('div',{class:'body'});
 panel.append(make('header',{},title,make('button',{id:'close','aria-label':'Close',innerHTML:drawn('<path d="M6 6l12 12M18 6 6 18"/>'),onclick:()=>api.show(null)})),body);
 for(const {name,icon} of topics){
  sections[name]=make('section',{hidden:true});
  body.append(sections[name]);
  rail.append(make('button',{'data-topic':name,'aria-expanded':'false',innerHTML:drawn(icon)+`<span>${name}</span>`,onclick:()=>api.show(open===name?null:name)}))
 }
 const dependents=id=>{for(const c of dials)if(c.when===id)parts[c.id].row.hidden=!world[id]};
 const turn=(id,v)=>{world[id]=v;dependents(id);changed(id,v)};
 for(const c of dials){
  const part=parts[c.id]=({chips:createChips,way:createWay}[c.kind]||createBar)({...c,explored,change:v=>turn(c.id,v)});
  if(c.kind==='chips')sections[c.topic].append(make('h3',{},c.name));
  (c.kind==='way'?side:sections[c.topic]).append(part.row)
 }
 for(const c of dials)dependents(c.id);
 const api={
  section:name=>sections[name],
  way:parts.scale,
  get open(){return open},
  show(name){
   if(name===open)return;
   const from=open;
   open=name;
   panel.hidden=!name;
   if(name)title.textContent=name;
   for(const [key,section] of Object.entries(sections))section.hidden=key!==name;
   for(const b of rail.children)b.setAttribute('aria-expanded',String(b.dataset.topic===name));
   if(!name)rail.querySelector(`[data-topic=${from}]`).focus({preventScroll:true});
   toggled()
  },
  // Put a value in. `quiet` only shows it, for a state that lives elsewhere.
  set(id,v,quiet){
   if(!(id in parts))return;
   parts[id].set(v);
   if(quiet){world[id]=v;dependents(id)}else turn(id,v)
  },
  // What differs from the start, for saving.
  touched:()=>Object.fromEntries(dials.filter(c=>world[c.id]!==c.value).map(c=>[c.id,world[c.id]])),
  reset(){for(const c of dials)if(world[c.id]!==c.value)api.set(c.id,c.value)}
 };
 return api
}
