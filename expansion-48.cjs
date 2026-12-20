const {COLLECTIBLES}=require("./collectibles.cjs");
const DAY=86400000, DUEL_DELAY=15*60000, VACATION=24*3600000, CAP=214748364799;
const SLOTS=["combat","utility","study"];
const BONUS_LABEL={attack:"ATT",defense:"DEF",dexterity:"DEX",collection:"puszki %",donation:"datki %",study:"krótsza nauka %"};
const RECIPES=[
 {id:"repair-kit",name:"Zestaw naprawczy",slot:"utility",ingredients:{"find-01":2,"find-16":1},cost:500,bonus:{collection:5},photo:"find-16"},
 {id:"reinforced-clothes",name:"Wzmocniony strój",slot:"combat",ingredients:{"find-02":2,"find-13":1},cost:950,bonus:{defense:6},photo:"find-13"},
 {id:"street-notebook",name:"Notes praktyka",slot:"study",ingredients:{"find-04":1,"find-12":2},cost:800,bonus:{study:5},photo:"find-12"},
 {id:"collector-set",name:"Zestaw kolekcjonera",slot:"utility",ingredients:{"find-06":1,"find-14":2,"find-28":1},cost:3500,bonus:{collection:12,donation:4},photo:"find-28"},
 {id:"street-protection",name:"Ochraniacze z odzysku",slot:"combat",ingredients:{"find-07":2,"find-24":1},cost:5000,bonus:{defense:14,dexterity:3},photo:"find-24"},
 {id:"study-radio",name:"Radio do nauki",slot:"study",ingredients:{"find-22":1,"find-09":2},cost:4500,bonus:{study:10},photo:"find-22"},
 {id:"master-toolkit",name:"Zestaw mistrza złomu",slot:"utility",ingredients:{"find-27":1,"find-29":1,"find-40":1},cost:25000,bonus:{collection:22,donation:8},photo:"find-27"},
 {id:"veteran-badge",name:"Odznaka weterana",slot:"combat",ingredients:{"find-36":1,"find-39":1,"find-17":2},cost:35000,bonus:{attack:12,defense:18,dexterity:6},photo:"find-39"},
 {id:"master-study",name:"Archiwum samouka",slot:"study",ingredients:{"find-38":1,"find-20":2,"find-44":1},cost:45000,bonus:{study:18},photo:"find-38"}
];
const RELICS=COLLECTIBLES.map((item,i)=>{
 const n=({common:1,uncommon:3,rare:7,super:12})[item.rarity],key=["attack","defense","dexterity","collection","donation","study"][i%6];
 return {...item,bonus:{[key]:n}};
});
const recipeById=id=>RECIPES.find(r=>r.id===id);
const relicById=id=>RELICS.find(r=>r.id===id);
function bonusFor(p){
 const out={attack:0,defense:0,dexterity:0,collection:0,donation:0,study:0};
 const relic=relicById(p.equipped_relic);
 const active=relic&&p.collectibles?.[relic.id]>0?[relic]:[];
 const slots=new Set();
 for(const id of p.crafted_equipped||[]){
  const r=recipeById(id);if(r&&p.crafted_owned?.[id]>0&&!slots.has(r.slot)){active.push(r);slots.add(r.slot)}
 }
 for(const r of active)for(const [k,v] of Object.entries(r.bonus))out[k]+=v;
 return out;
}
function consumeMaterials(p,recipe){
 const items={...(p.collectibles||{})};
 for(const [id,n] of Object.entries(recipe.ingredients)){
  const reserve=p.equipped_relic===id?1:0;
  if((items[id]||0)-reserve<n)return null;
  items[id]-=n;
 }
 return items;
}
const CUP_CAPS=[2000,10000,50000,250000];
const cupCapacity=p=>CUP_CAPS[Math.max(0,Math.min(3,(p.beg_container||1)-1))];
const positiveInt=(v,max)=>Number.isSafeInteger(v)&&v>0&&v<=max;
const activeVacation=(p,now=Date.now())=>p.vacation_until&&new Date(p.vacation_until).getTime()>now;
const TRAININGS=[
 {id:"attack",name:"Wspólny trening ataku",unit:2,max:5,cost:12000},
 {id:"defense",name:"Wspólny trening obrony",unit:2,max:5,cost:12000},
 {id:"study",name:"Pomoc w nauce",unit:3,max:5,cost:18000}
];
function trainingBonus(g,type){return Math.max(0,Math.min(5,Number(g?.specialties?.[type])||0))*(TRAININGS.find(t=>t.id===type)?.unit||0)}
function nextTraining(g,id){const t=TRAININGS.find(x=>x.id===id),level=Number(g?.specialties?.[id])||0;return t&&level<t.max?{...t,level:level+1,price:t.cost*(level+1)**2}:null}
function petContestScore(pet,rank,roll){return Math.round((Math.sqrt(Math.max(0,pet.attack))*2+Math.sqrt(Math.max(0,pet.defense))*2+Math.sqrt(Math.max(0,pet.donationBonus))*3+rank)*10)+roll(0,81)}
const dayKey=now=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
module.exports={DAY,DUEL_DELAY,VACATION,CAP,RECIPES,RELICS,BONUS_LABEL,recipeById,relicById,bonusFor,consumeMaterials,cupCapacity,positiveInt,activeVacation,TRAININGS,trainingBonus,nextTraining,petContestScore,dayKey};
