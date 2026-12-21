const DAY=86400000;
const INSTRUMENTS=[
 ["leaf","Liść",0,120,"Najprostszy uliczny instrument. Zaczynasz od dźwięków natury."],
 ["bottle","Butelka",500,360,"Skromny instrument z odzysku."],
 ["bell","Dzwonek",2500,840,"Metalowy dzwonek przyciąga uwagę przechodniów."],
 ["drum","Bębenek",10000,1800,"Rytm rozkręca uliczny występ."],
 ["accordion","Akordeon",50000,4200,"Melodie z dawnych portowych ulic."],
 ["radio","Radio",150000,8400,"Przenośne radio nadaje rytm występom."],
 ["guitar","Gitara",350000,15600,"Uliczne koncerty nabierają rozmachu."],
 ["sax","Saksofon",1000000,30000,"Brzmienie rozpoznawalne z daleka."],
 ["choir","Chór",2500000,53280,"Zespół głosów gra na Twoją sławę."]
].map(([id,name,priceCents,dailyCents,description])=>({id,name,priceCents,dailyCents,description}));
const instrumentOf=p=>INSTRUMENTS.find(i=>i.id===p.music_key&&(p.owned_music||[]).includes(i.id))||INSTRUMENTS[0];
function musicBalance(p,now=Date.now()){
 const instrument=instrumentOf(p),since=p.music_since?new Date(p.music_since).getTime():now,elapsed=Math.max(0,now-since);
 const numerator=elapsed*instrument.dailyCents+Number(p.music_remainder||0);
 return {instrument,owned:[...new Set(["leaf",...(p.owned_music||[])])],bankCents:Number(p.music_bank_cents||0)+Math.floor(numerator/DAY),remainder:numerator%DAY,asOf:now,catalog:INSTRUMENTS};
}
const PET_STATS=[{id:"attack",name:"Atak",stat:"ATT",base:"attack"},{id:"defense",name:"Obrona",stat:"DEF",base:"defense"},{id:"tricks",name:"Sztuczki",stat:"DEX",base:"donationBonus"}];
function petPoints(p,id){return p.pet_training_levels?.[id]||{}}
function trainedPet(p,pet){if(!pet)return null;const levels=petPoints(p,pet.id);return {...pet,attack:pet.attack+(Number(levels.attack)||0),defense:pet.defense+(Number(levels.defense)||0),donationBonus:pet.donationBonus+(Number(levels.tricks)||0)}}
function trainingQuote(p,pet,stat){const n=(Number(pet[stat.base])||0)+(Number(petPoints(p,pet.id)[stat.id])||0);return {...stat,points:n,trained:Number(petPoints(p,pet.id)[stat.id])||0,priceCents:Math.max(20,20*n*(n+1)),seconds:36*(n+1)**2}}
function petTrainingState(p,pet){return {levels:p.pet_training_levels||{},active:p.pet_training||null,secondary:p.pet_training83||null,slotLimit:Date.parse(p.premium83_pet_until)>Date.now()?2:1,quotes:pet?PET_STATS.map(s=>trainingQuote(p,pet,s)):[]}}
function finishedTraining(p,now=Date.now()){const active=p.pet_training;if(!active||active.endsAt>now)return null;const levels={...(p.pet_training_levels||{})},old={...(levels[active.pet]||{})};old[active.stat]=(Number(old[active.stat])||0)+1;levels[active.pet]=old;return levels}
module.exports={DAY,INSTRUMENTS,musicBalance,PET_STATS,trainedPet,trainingQuote,petTrainingState,finishedTraining};
