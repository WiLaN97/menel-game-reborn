const vm=require("vm"),fs=require("fs"),crypto=require("crypto");
const stub={set(){},use(){},get(){},post(){},listen(){}};
const express=()=>stub;express.json=express.static=()=>()=>{};
class Pool{async query(){return {rows:[],rowCount:0}}}
const mocks={"./public/map-data":require("./public/map-data"),"node:crypto":crypto,express,"express-session":()=>()=>{},"connect-pg-simple":()=>class{},pg:{Pool},bcryptjs:{},helmet:()=>()=>{},"express-rate-limit":{rateLimit:()=>()=>{}}};
const context=vm.createContext({require:k=>mocks[k],process:{env:{DATABASE_URL:"test",SESSION_SECRET:"x".repeat(32)},exit(){}},console});
vm.runInContext(fs.readFileSync("server.js","utf8"),context);
const data=vm.runInContext("({HOMES,SKILLS,GEAR,PETS,MELINA_ITEMS,BEG_SPOTS,DISTRICTS,ACHIEVEMENTS,GANG_UPGRADES})",context);
console.log("Houses",data.HOMES.map(x=>x.priceCents/100));
let totals={homes:data.HOMES.reduce((a,x)=>a+x.priceCents,0),skills:data.SKILLS.flatMap(x=>x.levels).reduce((a,x)=>a+x.priceCents,0),equipment:data.GEAR.reduce((a,x)=>a+x.priceCents,0),pets:data.PETS.reduce((a,x)=>a+x.priceCents,0),furniture:data.MELINA_ITEMS.reduce((a,x)=>a+x.priceCents,0),spots:data.BEG_SPOTS.reduce((a,x)=>a+x.priceCents,0)};
console.log("Totals PLN",Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,v/100])),"total",Object.values(totals).reduce((a,b)=>a+b)/100);
console.log("Skill levels",data.SKILLS.reduce((a,x)=>a+x.levels.length,0),"achievements",data.ACHIEVEMENTS.length);
// optimistic earning model: buy every eagle level as soon as affordable, buy contacts & homes in sequence, use highest available district, average market, 8/12/16h/day. Training duration ignored (optimistic).
for(const hours of [8,12,16]){
 let cash=25,xp=0,eagle=0,contacts=0,home=1,days=[],income=0;
 const e=data.SKILLS.find(x=>x.id==="eagle").levels,c=data.SKILLS.find(x=>x.id==="contacts").levels;
 for(let day=1;day<=365;day++){
  const d=data.DISTRICTS.filter(x=>x.minLevel<=Math.floor(xp/100)+1).sort((a,b)=>b.rate-a.rate)[0];
  const minutes=hours*60,earn=minutes*d.rate*(1+eagle*.05)*.115;
  cash+=earn;income+=earn;xp+=minutes/10*(1+d.tier);
  // One purchase per day, first basic eagle until L10, then prioritize next home; L11+ before last house.
  if(eagle<10&&cash>=e[eagle].priceCents/100){cash-=e[eagle].priceCents/100;eagle++}
  else if(home<4&&contacts<data.HOMES[home].contacts&&cash>=c[contacts].priceCents/100){cash-=c[contacts].priceCents/100;contacts++}
  else if(home<4&&cash>=data.HOMES[home].priceCents/100&&xp>=data.HOMES[home].minXP&&contacts>=data.HOMES[home].contacts){cash-=data.HOMES[home].priceCents/100;home++;days.push([home,day])}
  else if(home>=3&&eagle<20&&cash>=e[eagle].priceCents/100){cash-=e[eagle].priceCents/100;eagle++}
  if(day===180)console.log(hours+"h/day day 180",{home,eagle,contacts,cash:Math.round(cash),xp:Math.round(xp),income:Math.round(income),houseDays:days.slice()});
 }
 console.log(hours+"h/day final house days",days);
}
