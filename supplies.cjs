// Fictional game mechanics, independent of real-world consumption.
const {randomInt}=require("node:crypto");
const SUPPLIES=[
 {id:"roll",name:"Bułka",stat:"hunger",gain:12,priceCents:80,icon:"🥖"},
 {id:"bread",name:"Chleb",stat:"hunger",gain:35,priceCents:260,icon:"🍞"},
 {id:"sandwich",name:"Kanapka",stat:"hunger",gain:25,priceCents:180,icon:"🥪"},
 {id:"beer",name:"Piwo",stat:"intoxication",gain:15,priceCents:240,icon:"🍺"},
 {id:"wine",name:"Wino",stat:"intoxication",gain:30,priceCents:480,icon:"🍷"},
 {id:"cigarette",name:"Papieros",stat:"nicotine",gain:10,priceCents:75,icon:"🚬"},
 {id:"pack",name:"Paczka papierosów",stat:"nicotine",gain:45,priceCents:650,icon:"📦"}
];
const clamp=v=>Math.max(0,Math.min(100,Number.isFinite(Number(v))&&v!=null?Number(v):100));
const {xpForLevel,levelForXP,progressForXP}=require("./public/levels.js");
const levelOf=p=>levelForXP(p.xp);
const condition=p=>({hunger:clamp(p.hunger),intoxication:clamp(p.intoxication),nicotine:clamp(p.nicotine),cleanliness:clamp(p.cleanliness)});
const efficiency=p=>Object.values(condition(p)).reduce((a,b)=>a+b,0)/400;
const showerPrice=p=>300+75*(levelOf(p)-1);
function decay(p,minutes){
 const scale=1+Math.min(4,(levelOf(p)-1)/25), units=Math.max(1,Math.ceil(minutes/30));
 return {hunger:Math.min(100,Math.ceil(units*2*scale)),intoxication:Math.min(100,Math.ceil(units*3*scale)),nicotine:Math.min(100,Math.ceil(units*2*scale)),cleanliness:Math.min(100,Math.ceil(units*scale))};
}
function loot(p,minutes,roll=()=>randomInt(10000)/10000){
 const factor=efficiency(p), out={};
 // Each category rolls independently; all three can drop on the same route.
 for(const group of ["hunger","intoxication","nicotine"]){
  const count=Math.floor(minutes/30)+1, chance=Math.min(.95,.18+minutes/240)*factor;
  for(let i=0;i<Math.min(25,count);i++){
   if(roll()>=chance)continue;
   const items=SUPPLIES.filter(x=>x.stat===group),item=items[Math.min(items.length-1,Math.floor(roll()*items.length))];
   out[item.id]=(out[item.id]||0)+1;
  }
 }
 return out;
}
const mergeSupplies=(owned={},added={})=>Object.fromEntries(SUPPLIES.map(x=>[x.id,Math.min(1000000,Math.max(0,(Number(owned?.[x.id])||0)+(Number(added?.[x.id])||0)))]).filter(x=>x[1]>0));
const STARTER_PACK=Object.freeze({cash:10,supplies:Object.freeze({roll:2,beer:1,cigarette:2})});
module.exports={xpForLevel,levelForXP,progressForXP,STARTER_PACK,SUPPLIES,condition,efficiency,showerPrice,decay,loot,mergeSupplies};
