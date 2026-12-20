const {randomInt}=require("node:crypto");
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const mood=p=>clamp(Number(p.morale56??75),0,100);
const rankMedal=n=>n>=400?"Złoty":n>=150?"Srebrny":n>=40?"Brązowy":null;
const fightMedal=n=>n>=250?"Złoty":n>=75?"Srebrny":n>=15?"Brązowy":null;
const rankAwards=[12,9,7,5,3,2,1];
const vacationDays=n=>Number.isInteger(n)&&n>=1&&n<=7?n:null;
const saleValue=price=>Math.floor(price/2);
const gangAssets=[
 {id:"armory",name:"Magazyn wyposażenia",max:5,base:35000,unit:3},
 {id:"base",name:"Siedziba bandy",max:5,base:35000,unit:3},
 {id:"income",name:"Fundusz wspólny",max:8,base:22000,unit:2},
 {id:"cohesion",name:"Integracja bandy",max:1,base:60000,unit:1},
 {id:"boost",name:"Mobilizacja bandy",max:1,base:85000,unit:1}
];
const assetLevel=(g,id)=>clamp(Number(g?.assets56?.[id])||0,0,gangAssets.find(a=>a.id===id)?.max||0);
const assetQuote=(g,a)=>{const level=assetLevel(g,a.id);return {...a,level,price:level<a.max?a.base*(level+1)**2:null}};
const activeMobilization=(g,now=Date.now())=>!!g?.mobilized56&&Date.parse(g.mobilized56)>now;
const rafflePrize=(roll=randomInt)=>{const n=roll(100);return n<1?5000:n<10?1000:n<40?250:0};
const treatmentCost=p=>Math.max(100,Math.min(5000,100+Math.floor((Number(p.xp)||0)/20)))*(p.insured56?.valueOf?.()&&Date.parse(p.insured56)>Date.now()?0.25:1);
const quoteAdjustment=(collected,sold)=>clamp(Math.round((sold-collected)/Math.max(1000,collected+sold)*5),-5,5);
const weather=(d)=>{if(!d||!Number.isFinite(d.temperature_2m)||!Number.isFinite(d.weather_code)||!Number.isFinite(d.wind_speed_10m))return null;const c=d.weather_code;return {id:"live",name:(c>=51?"Opady":c<=1?"Przejaśnienia":"Pochmurno")+" · "+Math.round(d.temperature_2m)+"°C",bonus:c>=51?-12:d.wind_speed_10m>=35?-8:c<=1?10:0,source:"Open-Meteo"}};
module.exports={clamp,mood,rankMedal,fightMedal,rankAwards,vacationDays,saleValue,gangAssets,assetLevel,assetQuote,activeMobilization,rafflePrize,treatmentCost,quoteAdjustment,weather};
