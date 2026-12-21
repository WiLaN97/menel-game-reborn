// Original features for Szczecin Edition. All monetary values in grosze.
const PERIOD=6*3600000, WEEK=7*86400000, MARKET_LIMIT=8, MARKET_TTL=48*3600000;
const EQUIPMENT=[
 {id:"canvas-sack",name:"Worek płócienny",slot:"bag",price:1500,photo:"sack",bonus:{collection:5}},
 {id:"rubber-boots",name:"Kalosze",slot:"shoes",price:3000,photo:"find-02",bonus:{defense:3}},
 {id:"house-slippers",name:"Kapcie z odzysku",slot:"shoes",price:600,photo:"find-13",bonus:{defense:1}},
 {id:"tracksuit",name:"Dres sportowy",slot:"clothes",price:15000,photo:"find-37",bonus:{defense:8,dexterity:3}},
 {id:"fur-coat",name:"Futro z lumpeksu",slot:"clothes",price:85000,photo:"find-34",bonus:{defense:20,donation:8}},
 {id:"premium-tracksuit",name:"Dres ortalionowy",slot:"clothes",price:240000,photo:"find-40",bonus:{defense:32,dexterity:10}},
 {id:"shopping-crate",name:"Skrzynka transportowa",slot:"bag",price:26000,photo:"crate",bonus:{collection:12}},
 {id:"collection-trolley",name:"Wózek transportowy",slot:"bag",price:190000,photo:"metal-trolley",bonus:{collection:20}}
];
EQUIPMENT.push(...require("./premium82.cjs").personal);
const equipmentById=id=>EQUIPMENT.find(e=>e.id===id);
function equipmentBonus(p){
 const out={attack:0,defense:0,dexterity:0,collection:0,donation:0,study:0};
 for(const [slot,id] of Object.entries(p.personal_equipped55||{})){const item=equipmentById(id);if(item?.slot===slot&&(p.personal_owned55||[]).includes(id))for(const [k,v] of Object.entries(item.bonus))out[k]=(out[k]||0)+v;}
 return out;
}
const DISCIPLINES=[
 {id:"agility",name:"Tor sprawności",stat:"defense"},
 {id:"tricks",name:"Pokaz sztuczek",stat:"donationBonus"},
 {id:"strength",name:"Próba siły",stat:"attack"}
];
const disciplineById=id=>DISCIPLINES.find(d=>d.id===id);
function contestScore(pet,rank,discipline,roll){return Math.round(30*Math.sqrt(Math.max(0,Number(pet[discipline.stat])||0))+10*rank)+roll(0,81)}
const eventWindow=now=>Math.floor(now/PERIOD);
function districtEvents(now,districts){
 const cycle=eventWindow(now),n=districts.length;if(!n)return [];
 return Array.from({length:Math.min(3,n)},(_,i)=>{
 const d=districts[((cycle*3+i)%n+n)%n],kind=(cycle+i)%2===0?"cans":"search",quantity=kind==="cans"?100:2;
 return {id:d.id,district:d.name,cycle,kind,name:kind==="cans"?"Dzielnicowa zbiórka aluminium":"Akcja sąsiedzka",quantity,reward:kind==="cans"?2500:1000,xp:kind==="cans"?12:8,startsAt:cycle*PERIOD,endsAt:(cycle+1)*PERIOD};
 });
}
function listingPrice(item,price){return Number.isSafeInteger(price)&&price>=1&&price<=Math.min(5000000,item.priceCents*5)}
const fee=price=>Math.floor(price*5/100);
module.exports={PERIOD,WEEK,MARKET_LIMIT,MARKET_TTL,EQUIPMENT,equipmentById,equipmentBonus,DISCIPLINES,disciplineById,contestScore,eventWindow,districtEvents,listingPrice,fee};
