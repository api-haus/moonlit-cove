// What is about just now. Every motif, colour and habit rises and falls over
// days on a tide of its own, so any stretch of days has a few things there are
// more of. None ever leaves, and none is ever all there is.
//
// A piece keeps the day it was dealt on, and with it all that it is.
const today=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
// How high one stands on a day, 0 to 1. Each turns in its own 5 to 16 days.
function tide(name,day){
 let h=7;
 for(const c of name)h=(h*31+c.charCodeAt(0))%100003;
 const t=day/(5+11*(h%97)/97)+h%1009/7,n=Math.floor(t),f=t-n,s=f*f*(3-2*f),at=k=>Math.abs(Math.sin(k*127.1+h*.37)*43758.5453)%1;
 return at(n)*(1-s)+at(n+1)*s
}
const rising=(name,day,least,most)=>least+(most-least)*Math.min(1,Math.max(0,tide(name,day)-.45)/.45);
// One name out of a list. Those at the flood come up to ten times as often, and
// the days in occasions.js lean it, though at least half is left to the tides.
const scales=new Map();
function scaleOf(names,day,realm){
 const key=realm+'/'+day;
 let scale=scales.get(key);
 if(!scale){
  const calls=callsOf(realm.trim(),day),own=names.map(name=>unheard(name,day)?0:rising(realm+name,day,.35,3.5));
  const called=names.map(name=>calls.get(name)??0),pull=called.reduce((a,b)=>a+b,0),share=Math.min(.5,.55*pull),all=own.reduce((a,b)=>a+b,0);
  let sum=0;
  scale={pull,table:own.map((v,i)=>sum+=v+(pull&&all*share/(1-share)*called[i]/pull))};
  if(scales.size>400)scales.clear();
  scales.set(key,scale)
 }
 return scale
}
function drawnOf(names,roll,day,realm=''){
 const {table}=scaleOf(names,day,realm);
 return Math.max(0,table.findIndex(v=>v>roll*table.at(-1)))
}
// A run of numbers that is always the same for the same piece.
function rolls(look,salt){
 let seed=(look*7919+salt)%2147483646+1;
 const next=()=>{seed=seed*48271%2147483647;return seed/2147483647};
 for(let i=0;i<4;i++)next();
 return next
}
