const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const routes={};
const stub={set(){},use(){},get(){},post(path,...hs){routes[path]=hs.at(-1)},listen(){}};
const express=()=>stub;express.json=express.static=()=>()=>{};
class Pool{async query(){return {rows:[],rowCount:0}}}
const mocks={"./street-events86.cjs":require("./street-events86.cjs"),"./premium82.cjs":require("./premium82.cjs"),"./premium81.cjs":require("./premium81.cjs"),"./expansion-70.cjs":require("./expansion-70.cjs"),"./expansion-65.cjs":require("./expansion-65.cjs"),"./expansion-55.cjs":require("./expansion-55.cjs"),"./expansion-48.cjs":require("./expansion-48.cjs"),"./neighborhood-news.cjs":require("./neighborhood-news.cjs"),"./pvp.cjs":require("./pvp.cjs"),"./music-training.cjs":require("./music-training.cjs"),"./street-catalog.cjs":require("./street-catalog.cjs"),"./pets.cjs":require("./pets.cjs"),"./collectibles.cjs":require("./collectibles.cjs"),"./supplies.cjs":require("./supplies.cjs"),"./public/map-data":require("./public/map-data"),"node:crypto":crypto,express,"express-session":()=>()=>{},"connect-pg-simple":()=>class{},pg:{Pool},bcryptjs:{},helmet:()=>()=>{},"express-rate-limit":{rateLimit:()=>()=>{}}};
let player,job,chatEvents=[],saleEvents=[],forcedDonationItem=null;
mocks["./collectibles.cjs"]={...mocks["./collectibles.cjs"],rollDonationCollectible:()=>forcedDonationItem};
const db={async query(sql,args){
 if(sql.startsWith("UPDATE players SET username=$1")){if(args[0]==="Taken"){const e=new Error("duplicate");e.code="23505";throw e}player.username=args[0];return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,melina_owned=array_append")){Object.assign(player,{cash:args[0],cash_grosze:args[1],melina_owned:[...(player.melina_owned||[]),args[2]],melina_equipped:args[3]});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,defense_key=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],defense_key:args[2],defense_ends_at:args[3]});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET defense_key=NULL,defense_ends_at=NULL")){Object.assign(player,{defense_key:null,defense_ends_at:null});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET beg_spot=$1")){player.beg_spot=args[0];return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,cleanliness=LEAST")){Object.assign(player,{cash:args[0],cash_grosze:args[1],cleanliness:Math.min(100,player.cleanliness+args[3])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,training_skill=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],training_skill:args[2],training_ends_at:args[3],training_paid_cents:args[5],training_points:1,training_focused:false,...(sql.includes("training_queue72=NULL")?{training_queue72:null}:{})});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,training_queue72=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],training_queue72:JSON.parse(args[2])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,training_queue72=NULL")){Object.assign(player,{cash:args[0],cash_grosze:args[1],training_queue72:null});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,music_key=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],music_key:args[2],owned_music:args[3],music_bank_cents:args[4],music_remainder:args[5],music_since:args[6]});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,music_bank_cents=0")){Object.assign(player,{cash:args[0],cash_grosze:args[1],music_bank_cents:0,music_remainder:args[2],music_since:args[3]});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,pet_training=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],pet_training:JSON.parse(args[2])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET pet_training_levels=$1,pet_training=NULL")){Object.assign(player,{pet_training_levels:JSON.parse(args[0]),pet_training:null});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,weapon_key=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],weapon_key:args[2],owned_weapons:[...(player.owned_weapons||[]),args[2]]});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET weapon_key=$1")){player.weapon_key=args[0];return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,home_key=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],home_key:args[2],owned_homes:args[3]});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET energy=$1,power_updated_at=$2")){Object.assign(player,{energy:args[0],power_updated_at:args[1],power_day:args[2],training_skill:args[5],training_ends_at:args[6],skill_eagle:args[3],skill_wise:args[4],skill_contacts:args[7],skill_focus:args[8],skill_resourceful:args[9],skill_attack:args[10],skill_defense:args[11],skill_dexterity:args[13],skill_education:args[14],skill_music:args[15],skill_pickpocket:args[16],training_points:args[17],training_paid_cents:args[18],training_focused:args[19],training_queue72:args[20]?JSON.parse(args[20]):null});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,supplies=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],supplies:JSON.parse(args[2])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET intoxication=$1,supplies=$2")){Object.assign(player,{intoxication:args[0],supplies:JSON.parse(args[1])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET work_key=$1,work_ends_at=$2,work_reward=$3,energy=energy-$4")){Object.assign(player,{work_key:args[0],work_ends_at:args[1],work_reward:args[2],energy:player.energy-args[3]});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,travel_destination=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],travel_destination:args[2],travel_mode:args[3],travel_started_at:args[4],travel_ends_at:args[5],travel_caught:args[6]});return {rows:[player]}}
 if(sql.startsWith("INSERT INTO collection_jobs")){job={player_id:args[0],district:args[1],started_at:args[2],ends_at:args[3],minutes:args[4],reward_cans:args[5],reward_xp:args[6],reward_supplies:JSON.parse(args[7]),reward_collectible:args[8]};return {rows:[job]}}
 if(sql.startsWith("UPDATE players SET district=$1,energy=energy-$2")){Object.assign(player,{district:args[0],energy:player.energy-args[1]});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cans=cans-$1,cash=cash+$2")){Object.assign(player,{cans:player.cans-args[0],cash:player.cash+args[1],cash_grosze:args[2]});return {rows:[player]}}
 if(sql.startsWith("SELECT * FROM collection_jobs"))return {rows:job?[job]:[]};
 if(sql.startsWith("DELETE FROM collection_jobs")){job=null;return {rows:[]}}
 if(sql.startsWith("UPDATE players SET cash=cash+$1,cash_grosze=$7")){Object.assign(player,{cash:player.cash+args[0],cash_grosze:args[6],cans:player.cans+args[1],xp:player.xp+args[2],energy:player.energy-args[3],district:args[5],hunger:Math.max(0,player.hunger-2),last_action_at:new Date(),collectibles:JSON.parse(args[7]),last_find:args[8]||player.last_find});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cans=cans+$1")){Object.assign(player,{cans:player.cans+args[0],xp:player.xp+args[1],supplies:JSON.parse(args[3]),last_find:args[4],collectibles:JSON.parse(args[5])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,collectibles=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],collectibles:JSON.parse(args[2])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,supplies=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],supplies:JSON.parse(args[2])});return {rows:[player]}}
 if(sql.startsWith("INSERT INTO street_chat")){chatEvents.push(args);return {rows:[]}}
 if(sql.startsWith("INSERT INTO game_events")){saleEvents.push(args);return {rows:[]}}
 if(sql.startsWith("SELECT * FROM pending_duels48")||sql.startsWith("SELECT g.*,gm.role"))return {rows:[],rowCount:0};
 throw Error("Unexpected SQL: "+sql);
}};
mocks["./email-auth-57.cjs"]=require("./email-auth-57.cjs");
mocks["./expansion-56.cjs"]=require("./expansion-56.cjs");mocks["./expansion-56-routes.cjs"]=require("./expansion-56-routes.cjs");
const context=vm.createContext({require:k=>mocks[k],process:{env:{DATABASE_URL:"test",SESSION_SECRET:"x".repeat(32)},exit(){}},console,invoke:async(req,res,fn)=>fn(db,player)});
let source=fs.readFileSync('server.js','utf8');const start=source.indexOf('async function withPlayer('),end=source.indexOf('function checkDistrict',start);
source=source.slice(0,start)+'const withPlayer=invoke;\n'+source.slice(end);vm.runInContext(source,context);
test("potential is shared, differs across districts, and changes for each district at every half-hour boundary",()=>{
 const sets=vm.runInContext(`(()=>{const t=1800000*100;return [districtPotentialAt(t),districtPotentialAt(t+1799999),districtPotentialAt(t+1800000),districtPotentialAt(t+3600000),districtPotentialAt(t)]})()`,context);
 assert.equal(JSON.stringify(sets[0]),JSON.stringify(sets[1]));assert.equal(JSON.stringify(sets[0]),JSON.stringify(sets[4]));
 assert.equal(Object.keys(sets[0].values).length,21);assert.equal(new Set(Object.values(sets[0].values)).size,21);
 for(const id of Object.keys(sets[0].values)){assert.notEqual(sets[0].values[id],sets[2].values[id]);assert.notEqual(sets[2].values[id],sets[3].values[id]);assert(sets[0].values[id]>=55&&sets[0].values[id]<=190);}
});
test("potential multiplier affects actual can payout",()=>{
 const results=vm.runInContext(`(()=>{const p={district:"stolczyn",cash:10,energy:100,cleanliness:100,hunger:100,intoxication:100,nicotine:100};const d=districtById("stolczyn");return [collectionCans(720,d,p,0,0,55),collectionCans(720,d,p,0,0,190)]})()`,context);
 assert(results[1]>results[0]*1.8);
});
test("purchase and consumption do not interrupt active timed activities",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:10,cash_grosze:0,xp:500,energy:50,cans:12,work_key:"risk:lost-fant",work_ends_at:new Date(Date.now()+60000),work_reward:1200,intoxication:30,supplies:{beer:1}};
 const buy=await routes["/api/shop/buy"]({body:{id:"beer"}},{});
 assert.equal(buy.player.cashCents,760);assert.equal(buy.player.supplies.beer,2);assert.equal(buy.player.work.kind,"risk");
 const use=await routes["/api/inventory/use"]({body:{id:"beer"}},{});
 assert.equal(use.player.intoxication,45);assert.equal(use.player.supplies.beer,1);assert.equal(use.player.work.kind,"risk");
 assert.equal(player.work_reward,1200);assert(player.work_ends_at>Date.now());
});
test("purchase still checks funds and consumption still checks stock",async()=>{
 player.cash=0;player.cash_grosze=0;player.supplies={};
 await assert.rejects(routes["/api/shop/buy"]({body:{id:"beer"}},{}),/Brakuje gotówki/);
 await assert.rejects(routes["/api/inventory/use"]({body:{id:"beer"}},{}),/Nie masz tego produktu/);
});

test("collection grants item with supplies, broadcasts super rare exactly once and sells at fixed price",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:10,cash_grosze:0,xp:500,energy:50,cans:12,supplies:{},collectibles:{}};
 job={ends_at:new Date(Date.now()-1000),reward_cans:10,reward_xp:2,reward_supplies:{roll:1},reward_collectible:"find-50",district:"stolczyn"};
 const claim=await routes["/api/collection/claim"]({body:{}},{});
 assert.equal(claim.player.collectibles["find-50"],1);assert.equal(claim.player.supplies.roll,1);assert.equal(claim.player.cans,22);assert.equal(chatEvents.length,1);assert.match(chatEvents[0][1],/Diamentowa butelka/);
 await assert.rejects(routes["/api/collection/claim"]({body:{}},{}),/Nie masz/);assert.equal(chatEvents.length,1);
 await assert.rejects(routes["/api/lombard/sell"]({body:{id:"find-50",quantity:2}},{}),/Nie masz/);
 const sold=await routes["/api/lombard/sell"]({body:{id:"find-50",quantity:1,priceCents:1}},{});assert.equal(sold.player.cashCents,1001000);assert.equal(sold.player.collectibles["find-50"],undefined);
 await assert.rejects(routes["/api/lombard/sell"]({body:{id:"find-50",quantity:1}},{}),/Nie masz/);
});

test("street catalogue has 18 weapons, 22 homes, unique photos and valid city districts",()=>{
 const {WEAPONS,HOMES}=require("./street-catalog.cjs");
 assert.equal(WEAPONS.length,18);assert.equal(HOMES.length,22);
 assert.equal(WEAPONS.at(-1).attack,54);assert.equal(HOMES.at(-1).defense,200);
 assert.equal(HOMES.at(-1).priceCents,59000000);
 const all=[...WEAPONS,...HOMES];assert.equal(new Set(all.map(x=>x.key)).size,40);
 for(const x of all)assert(fs.existsSync("public/images/street-v32/"+x.key+".webp"));
 assert(vm.runInContext("HOMES.every(h=>!h.district||districtById(h.district))",context));
});
test("weapon purchase, ownership, active attack bonus and equip",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:2000,cash_grosze:0,xp:500,energy:50,cans:12,owned_weapons:[]};
 const a=await routes["/api/weapons/buy"]({body:{id:"pistol",priceCents:1}},{});assert.equal(a.player.cashCents,100000);assert.equal(a.player.weapon.key,"pistol");assert.equal(a.player.combat.attack,59);
 await assert.rejects(routes["/api/weapons/buy"]({body:{id:"pistol"}},{}),/Masz już/);
 await assert.rejects(routes["/api/weapons/equip"]({body:{id:"sword"}},{}),/Najpierw/);
 const b=await routes["/api/weapons/buy"]({body:{id:"toothpicks"}},{});assert.equal(b.player.combat.attack,6);
 const c=await routes["/api/weapons/equip"]({body:{id:"pistol"}},{});assert.equal(c.player.cashCents,99999);assert.equal(c.player.combat.attack,59);
});
test("house purchase enforces district, adds defense and allows owned home's free return",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:100,cash_grosze:0,xp:500,energy:50,cans:0,owned_homes:[]};
 await assert.rejects(routes["/api/melina/upgrade"]({body:{id:"bench"}},{}),/Najpierw dojedź/);
 player.district="pogodno";
 const a=await routes["/api/melina/upgrade"]({body:{id:"bench"}},{});assert.equal(a.player.cashCents,9850);assert.equal(a.player.melina.home.key,"bench");assert.equal(a.player.combat.defense,13);
 await routes["/api/melina/upgrade"]({body:{id:"sidewalk"}},{});
 const b=await routes["/api/melina/upgrade"]({body:{id:"bench"}},{});assert.equal(b.player.cashCents,9850);
 assert(b.player.ownedHomes.includes("bench"));
});

test("music passive balance accrues exactly 532.80 after 24 hours, and all instruments scale",()=>{
 const {DAY,INSTRUMENTS,musicBalance}=require("./music-training.cjs");
 assert.equal(INSTRUMENTS.length,9);assert.equal(INSTRUMENTS[0].id,"leaf");
 for(let i=1;i<INSTRUMENTS.length;i++){assert(INSTRUMENTS[i].priceCents>INSTRUMENTS[i-1].priceCents);assert(INSTRUMENTS[i].dailyCents>INSTRUMENTS[i-1].dailyCents);}
 const p={music_key:"choir",owned_music:["choir"],music_since:new Date(1000)};
 assert.equal(musicBalance(p,DAY+1000).bankCents,53280);
 assert.equal(musicBalance(p,3*DAY+1000).bankCents,159840);
 const m=musicBalance(p,1001);assert.equal(m.bankCents,0);assert.equal(m.remainder,53280);
});
test("music equip charges only once, preserves income and payout cannot be repeated",async()=>{
 const DAY=86400000;
 player={id:1,username:"Tester",district:"stolczyn",cash:30000,cash_grosze:0,xp:500,energy:50,cans:12,music_key:"leaf",music_since:new Date(Date.now()-DAY),owned_music:[]};
 const a=await routes["/api/music/equip"]({body:{id:"choir",priceCents:0}},{});assert.equal(a.player.cashCents,500000);assert.equal(a.player.music.instrument.id,"choir");assert.equal(a.player.music.bankCents,120);
 player.music_since=new Date(Date.now()-DAY);
 const b=await routes["/api/music/claim"]({body:{}},{});assert.equal(b.player.cashCents,553400);assert.equal(b.player.music.bankCents,0);
 await assert.rejects(routes["/api/music/claim"]({body:{}},{}),/Nie ma jeszcze/);
 await routes["/api/music/equip"]({body:{id:"leaf"}},{});
 const c=await routes["/api/music/equip"]({body:{id:"choir"}},{});assert.equal(c.player.cashCents,553400);
});
test("mammoth training matches the three reference prices and durations exactly",()=>{
 const {PET_STATS,trainingQuote,trainedPet,finishedTraining}=require("./music-training.cjs");
 const pet=require("./pets.cjs").PETS.find(p=>p.id==="mammoth");
 const q=PET_STATS.map(s=>trainingQuote({},pet,s));
 assert.deepEqual(q.map(x=>x.priceCents),[383640,153120,91120]);assert.deepEqual(q.map(x=>x.seconds),[695556,278784,166464]);
 const p={pet_training:{pet:"mammoth",stat:"attack",endsAt:100},pet_training_levels:{}};
 assert.equal(finishedTraining(p,99),null);p.pet_training_levels=finishedTraining(p,100);p.pet_training=null;
 assert.equal(trainedPet(p,pet).attack,139);assert.equal(trainingQuote(p,pet,PET_STATS[0]).points,139);
 assert.equal(trainedPet(p,pet).defense,87);assert.equal(finishedTraining(p,1000),null);
});
test("pet training purchase is per animal, one active training, permanent after settlement",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:10000,cash_grosze:0,xp:500,energy:50,cans:12,pet_key:"mammoth",owned_pets:["mammoth","roach"],pet_training_levels:{}};
 const a=await routes["/api/pets/train"]({body:{id:"attack",priceCents:1}},{});assert.equal(a.player.cashCents,616360);assert.equal(a.player.pet.attack,138);assert.equal(a.player.petTraining.active.pet,"mammoth");
 await assert.rejects(routes["/api/pets/train"]({body:{id:"defense"}},{}),/Trwa już/);
 player.pet_key="roach";player.pet_training.endsAt=Date.now()-1;
 context.playerForTest=player;context.dbForTest=db;
 await vm.runInContext("settlePlayer(dbForTest,playerForTest)",context);
 assert.equal(player.pet_training,null);assert.equal(player.pet_training_levels.mammoth.attack,1);
 player.pet_key="mammoth";const p=vm.runInContext("publicPlayer(playerForTest)",context);assert.equal(p.pet.attack,139);
});

test("player training matches the reference prices/durations, has unlimited combat skills and correct caps",()=>{
 const data=vm.runInContext(`(()=>{const p={skill_attack:70,skill_defense:65,skill_dexterity:30};return {q:publicSkills(p).quotes, caps:Object.fromEntries(SKILLS.map(s=>[s.id,s.unlimited?null:s.levels.length])),high:publicSkills({skill_attack:250,skill_focus:8,skill_education:13}),old:publicSkills({skill_focus:8}),begin:publicSkills({}).quotes.attack}})()`,context);
 assert.equal(data.q.attack.priceCents,98000);assert.equal(data.q.attack.durationSeconds,148960);
 assert.equal(data.q.defense.priceCents,84500);assert.equal(data.q.defense.durationSeconds,128440);
 assert.equal(data.q.dexterity.priceCents,18000);assert.equal(data.q.dexterity.durationSeconds,27360);
 for(const id of ["attack","defense","dexterity"])assert.equal(data.caps[id],null);
 for(const [id,max] of Object.entries({resourceful:13,education:13,music:17,focus:4,pickpocket:4,contacts:22}))assert.equal(data.caps[id],max);
 assert.equal(data.high.quotes.attack.level,251);assert.equal(data.high.quotes.education,null);assert.equal(data.old.levels.focus,8);assert.equal(data.old.quotes.focus,null);
 assert.equal(data.begin.priceCents,20);assert.equal(data.begin.durationSeconds,31);
});
test("player training charges the server quote, reserves one waiting slot, settles exactly once and preserves legacy paid points",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:1000,cash_grosze:0,xp:500,energy:50,cans:12,skill_attack:35,legacy_skill_attack:35};
 const started=await routes["/api/skills/start"]({body:{id:"attack",priceCents:1}},{});
 assert.equal(started.player.cashCents,2000);assert.equal(started.player.skills.levels.attack,70);assert.equal(started.player.skills.training.refundCents,78400);
 const queued=await routes["/api/skills/start"]({body:{id:"defense",priceCents:1}},{});assert.equal(queued.player.skills.queue.id,"defense");assert.equal(queued.player.cashCents,1980);
 await assert.rejects(routes["/api/skills/start"]({body:{id:"dexterity"}},{}),/Kolejka jest pełna/);
 const removed=await routes["/api/skills/cancel-queue"]({body:{id:"defense",level:1}},{});assert.equal(removed.player.cashCents,2000);assert.equal(removed.player.skills.queue,null);
 player.training_ends_at=new Date(Date.now()-1000);context.playerForTest=player;context.dbForTest=db;
 await vm.runInContext("settlePlayer(dbForTest,playerForTest)",context);assert.equal(player.skill_attack,36);
 await vm.runInContext("settlePlayer(dbForTest,playerForTest)",context);assert.equal(player.skill_attack,36);
 Object.assign(player,{training_skill:"defense",training_ends_at:new Date(Date.now()-1000),training_points:2,skill_defense:10});
 await vm.runInContext("settlePlayer(dbForTest,playerForTest)",context);assert.equal(player.skill_defense,12);
 player.skill_education=13;await assert.rejects(routes["/api/skills/start"]({body:{id:"education"}},{}),/maksymalny/);
});

test("defense protects only the defending player; activates independently, expires or is consumed",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:10000,cash_grosze:0,xp:500,energy:50,cans:12,weapon_key:"pistol",owned_weapons:["pistol"]};
 context.playerForTest=player;context.dbForTest=db;
 const before=vm.runInContext("combatStats(playerForTest)",context);
 const bought=await routes["/api/weapons/defense/buy"]({body:{id:"sign",priceCents:1}},{});assert.equal(bought.player.cashCents,999000);assert.equal(bought.player.combat.attack,before.attack);assert.equal(bought.player.combat.defense,before.defense);assert.equal(bought.player.combat.dexterity,before.dexterity+12);assert.equal(vm.runInContext("combatStats(playerForTest,0,false).dexterity",context),before.dexterity);
 assert.equal(bought.player.weapon.key,"pistol");assert.equal(bought.player.activeDefense.endsAt,null);
 await assert.rejects(routes["/api/weapons/defense/buy"]({body:{id:"sand"}},{}),/aktywną ochronę/);
 assert.equal(await vm.runInContext("consumeDefense(dbForTest,playerForTest)",context),true);assert.equal(player.defense_key,null);
 await routes["/api/weapons/defense/buy"]({body:{id:"disguise"}},{});assert.equal(vm.runInContext("combatStats(playerForTest).dexterity",context),before.dexterity+15);
 player.defense_ends_at=new Date(Date.now()-1000);assert.equal(vm.runInContext("defenseOf(playerForTest)",context),null);assert.equal(vm.runInContext("combatStats(playerForTest).dexterity",context),before.dexterity);
});
test("begging spots are free to visit from level one, with exact additive bonuses",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:100,cash_grosze:0,xp:300,energy:100,cans:0,beg_spot:1,beg_spot_legacy:5};
 const best=await routes["/api/beg-spot/go"]({body:{id:8}},{});assert.equal(best.player.begSpot.bonusCents,700);assert.equal(best.player.cashCents,10000);
 const legacy=await routes["/api/beg-spot/go"]({body:{id:5}},{});assert.equal(legacy.player.begSpot.bonusCents,300);assert.equal(legacy.player.cashCents,10000);
 const downgrade=await routes["/api/beg-spot/go"]({body:{id:1}},{});assert.equal(downgrade.player.begSpot.bonusCents,10);assert.equal(downgrade.player.cashCents,10000);
 assert.equal(JSON.stringify(vm.runInContext("BEG_SPOTS.map(s=>s.bonusCents)",context)),JSON.stringify([10,50,100,200,300,400,500,700]));
 // Replace the random roll with its unchanged base to isolate the location bonus.
 assert.equal(vm.runInContext("totalDonationBonus({...{xp:0,district:'stolczyn'},beg_spot:1})",context),vm.runInContext("totalDonationBonus({...{xp:0,district:'stolczyn'},beg_spot:8})",context));
});
test("laundry: starting prices 6 and 25 PLN, scale with level, sponge adds 40, car wash restores full hygiene",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:100,cash_grosze:0,xp:0,energy:0,cleanliness:15,cans:0};
 const s=await routes["/api/melina/wash"]({body:{mode:"sponge",priceCents:1}},{});assert.equal(s.player.cleanliness,55);assert.equal(s.player.cashCents,9400);assert.equal(s.player.energy,0);
 const m=await routes["/api/melina/wash"]({body:{mode:"paid"}},{});assert.equal(m.player.cleanliness,100);assert.equal(m.player.cashCents,6900);
 assert.equal(vm.runInContext("laundryPrices({xp:xpForLevel(11)}).sponge",context),900);
 assert.equal(vm.runInContext("laundryPrices({xp:xpForLevel(11)}).paid",context),3250);
});
test("MenelPower regenerates exactly 200 per four hours in five-minute server ticks",()=>{
 const data=vm.runInContext(`(()=>{
  const t=Date.parse("2026-12-20T08:00:00Z");
  const p={energy:0,home_key:"palace",power_updated_at:new Date(t),power_day:dailyPeriod(t)};
  const values=[0,299999,300000,600000,1500000,1800000,3600000,14400000].map(dt=>powerState(p,t+dt).energy);
  const shifted={...p,power_updated_at:new Date(t+120000)};
  return {values,shifted:powerState(shifted,t+14400000+120000).energy,first:powerSchedule(p,t),sixth:powerSchedule({...p,power_updated_at:new Date(t+1500000)},t+1500000)};
 })()`,context);
 assert.equal(JSON.stringify(data.values),JSON.stringify([0,0,4,8,20,25,50,200]));
 assert.equal(data.shifted,200);assert.equal(data.first.powerNextGain,4);assert.equal(data.sixth.powerNextGain,5);
});
test("MenelPower respects housing cap, never banks unused ticks, and still adds daily comfort",()=>{
 const data=vm.runInContext(`(()=>{
  const t=Date.parse("2026-12-20T08:00:00Z"),p={energy:100,power_updated_at:new Date(t+299999),power_day:dailyPeriod(t)};
  const full=powerState(p,t+300000);
  const spent={...p,energy:95,power_updated_at:new Date(full.anchor),power_day:full.day};
  const afterSpend=powerState(spent,t+300001),afterTick=powerState(spent,t+600000);
  const empty={energy:0,power_updated_at:new Date(t),power_day:dailyPeriod(t)};
  const capped=powerState(empty,t+14400000);
  const before=Date.parse("2026-12-20T05:59:59Z"),after=Date.parse("2026-12-20T06:00:00Z");
  const daily=powerState({energy:0,power_updated_at:new Date(before),power_day:dailyPeriod(before)},after);
  return {full,afterSpend,afterTick,capped,daily};
 })()`,context);
 assert.equal(data.full.energy,100);assert.equal(data.afterSpend.energy,95);assert.equal(data.afterTick.energy,99);
 assert.equal(data.capped.energy,100);assert.equal(data.daily.energy,9); // 5 MP half-hour tick + 4 MP comfort
});

test("all work offers are available at zero XP, but still require MP and one shared work/risk slot",async()=>{
 const work=vm.runInContext("WORK",context);assert.equal(work.length,7);assert(work.every(w=>!("minXP" in w)&&w.description));
 job={district:"stolczyn",started_at:new Date(),ends_at:new Date(Date.now()+3600000),minutes:60};
 for(const w of work){
  player={id:1,username:"Tester",district:"stolczyn",cash:10,cash_grosze:0,xp:0,energy:100,cans:0};
  const started=await routes["/api/work/start"]({body:{id:w.id}},{});assert.equal(started.player.work.id,w.id);assert.equal(player.energy,100-w.mp);assert.equal(player.xp,0);const quoted=started.player.workOptions.find(x=>x.id===w.id).cents;assert(player.work_reward>=Math.floor(quoted*.8)&&player.work_reward<=Math.ceil(quoted*1.2));
  await assert.rejects(routes["/api/work/start"]({body:{id:w.id}},{}),/Zakończ bieżącą fuchę/);
 }
 player={id:1,username:"Tester",district:"stolczyn",cash:10,cash_grosze:0,xp:0,energy:47,cans:0};
 await assert.rejects(routes["/api/work/start"]({body:{id:"warehouse"}},{}),/48 MP/);
 assert.equal(player.energy,47);assert(!player.work_key);job=null;
});

test("21 playable districts with complete symmetric travel routes and market quotes",()=>{
 const d=vm.runInContext("DISTRICTS",context);
 assert.equal(d.length,21);assert.equal(new Set(d.map(x=>x.id)).size,21);
 for(const a of d){assert.equal(a.minLevel,1);assert.equal(Object.keys(a.routes).length,20);for(const b of d){if(a===b)continue;assert(a.routes[b.id].minutes>=2);assert(a.routes[b.id].fareCents>0);assert.deepEqual(a.routes[b.id],b.routes[a.id]);}}
 const q=vm.runInContext('marketQuote(Date.now(),"zalom",true)',context);assert.equal(q.districtPrices.length,21);assert(q.districtPrices.every(x=>x.priceCents>=3&&x.priceCents<=20));
 const html=fs.readFileSync("public/index.html","utf8"),css=fs.readFileSync("public/style.css","utf8"),credits=fs.readFileSync("public/district-photo-credits.html","utf8");
 const map=require("./public/map-data").areas;assert.equal(map.length,21);
 for(const a of d){assert.equal(map.filter(x=>x.id===a.id).length,1);assert(html.includes('class="district-shape playable')&&html.includes('data-id="'+a.id+'"'));assert.equal([...html.matchAll(new RegExp('data-id="'+a.id+'"','g'))].length,2)}
 for(const id of ["gumience","arkonskie","plonia","zdroje","podjuchy","osow","zalom"]){const path="/images/districts-v45/"+id+".webp",b=fs.readFileSync("public"+path);assert.equal(b.toString("ascii",8,12),"WEBP");assert(css.includes(path));assert(credits.includes(path));}
});
test("all seven new districts accept travel, collection and local sale at 0 XP",async()=>{
 for(const id of ["gumience","arkonskie","plonia","zdroje","podjuchy","osow","zalom"]){
  player={id:1,username:"Tester",district:"stolczyn",cash:100,cash_grosze:0,xp:0,energy:100,cans:12,cleanliness:100,hunger:100,intoxication:100,nicotine:100};job=null;
  const travel=await routes["/api/districts/travel"]({body:{district:id,mode:"ticket"}},{});assert.equal(travel.player.journey.destination.id,id);
  await assert.rejects(routes["/api/collection/start"]({body:{district:id,minutes:10}},{}),/Poczekaj/);
  Object.assign(player,{district:id,travel_destination:null,travel_mode:null,travel_ends_at:null});
  const collect=await routes["/api/collection/start"]({body:{district:id,minutes:10}},{});assert.equal(collect.job.district.id,id);assert(job.reward_cans>0);job=null;
  const quote=vm.runInContext('marketQuote(Date.now(),'+JSON.stringify(id)+')',context);
  const sale=await routes["/api/cans/sell"]({body:{district:id,tick:quote.tick,quantity:1}},{});assert.equal(sale.market.district,id);assert.equal(sale.player.cans,11);
 }
});

test("equip any priced home item at zero XP and preserve cash checks",async()=>{
 const items=vm.runInContext("MELINA_ITEMS",context);assert(items.every(i=>!("minXP" in i)));
 for(const item of items.filter(x=>!x.zkPrice)){
  player={id:1,username:"Tester",district:"stolczyn",cash:10000000,cash_grosze:0,xp:0,energy:100,cans:0,melina_owned:[],melina_equipped:[]};
  const r=await routes["/api/melina/buy"]({body:{id:item.id}},{});assert.equal(r.player.xp,0);assert(player.melina_owned.includes(item.id));assert.equal(r.player.cashCents,1000000000-item.priceCents);
  await assert.rejects(routes["/api/melina/buy"]({body:{id:item.id}},{}),/Masz już/);
 }
 player={id:1,username:"Tester",district:"stolczyn",cash:0,cash_grosze:0,xp:0,energy:100,cans:0};await assert.rejects(routes["/api/melina/buy"]({body:{id:items[0].id}},{}),/gotówki/);
});
test("rename preserves fixed login and account ID, validates duplicate and invalid names",async()=>{
 player={id:1,username:"Tester",login_name:"Tester",district:"stolczyn",cash:100,cash_grosze:0,xp:1234,energy:100,cans:12};
 const r=await routes["/api/settings/rename"]({body:{username:"Nowy_Menel"}},{});assert.equal(r.player.username,"Nowy_Menel");assert.equal(r.player.loginName,"Tester");assert.equal(r.player.id,1);assert.equal(r.player.xp,1234);assert.equal(r.player.cashCents,10000);
 await assert.rejects(routes["/api/settings/rename"]({body:{username:"<bad>"}},{}),/3–20/);
 await assert.rejects(routes["/api/settings/rename"]({body:{username:"Taken"}},{}),/zajęta/);
 assert.equal(player.username,"Nowy_Menel");
 const emailSource=fs.readFileSync("email-auth-57.cjs","utf8");assert(emailSource.includes("SELECT * FROM players WHERE login_name=$1"));assert(emailSource.includes("INSERT INTO players(username,login_name,password_hash,cash,supplies,referred56,email_auth57,email_verified57,email56)"));
});

test("one skill, one queued skill, pet training and can collection are independent; both paid lessons settle offline once",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:10000,cash_grosze:0,xp:500,energy:50,cans:12,pet_key:"mammoth",owned_pets:["mammoth"],pet_training_levels:{}};job=null;
 const a=await routes["/api/skills/start"]({body:{id:"attack"}},{});assert.equal(a.player.skills.training.id,"attack");
 const b=await routes["/api/skills/start"]({body:{id:"attack"}},{});assert.equal(b.player.skills.queue.level,2);
 const pet=await routes["/api/pets/train"]({body:{id:"defense"}},{});assert.equal(pet.player.petTraining.active.stat,"defense");
 const collected=await routes["/api/collection/start"]({body:{district:"stolczyn",minutes:10}},{});assert.ok(collected.job);assert.equal(collected.player.skills.training.id,"attack");
 player.training_ends_at=new Date(Date.now()-1000000);context.playerForTest=player;context.dbForTest=db;
 await vm.runInContext("settlePlayer(dbForTest,playerForTest)",context);assert.equal(player.skill_attack,2);assert.equal(player.training_skill,null);assert.equal(player.training_queue72,null);
 await vm.runInContext("settlePlayer(dbForTest,playerForTest)",context);assert.equal(player.skill_attack,2);assert.ok(player.pet_training);job=null;
});
test("cancelling paid training promotes a different lesson or refunds a dependent level instead",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:1000,cash_grosze:0,xp:500,energy:50,cans:12};job=null;
 let a=await routes["/api/skills/start"]({body:{id:"attack"}},{});let b=await routes["/api/skills/start"]({body:{id:"defense"}},{});
 let c=await routes["/api/skills/cancel"]({body:{endsAt:a.player.skills.training.endsAt}},{});assert.equal(c.player.skills.training.id,"defense");assert.equal(c.player.skills.queue,null);assert.equal(c.player.cashCents,b.player.cashCents+16);
 a=await routes["/api/skills/start"]({body:{id:"defense"}},{}); assert.equal(a.player.skills.queue.level,2);
 c=await routes["/api/skills/cancel"]({body:{endsAt:c.player.skills.training.endsAt}},{});assert.equal(c.player.skills.training,null);assert.equal(c.player.skills.queue,null);assert.equal(c.player.cashCents,a.player.cashCents+16+20);
});

test("datki grant a collectible alongside cash and XP, apply cost, preserve cooldown and sell via lombard",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:10,cash_grosze:0,xp:500,energy:50,cans:12,hunger:100,collectibles:{},supplies:{}};job=null;
 forcedDonationItem=require("./collectibles.cjs").getCollectible("find-50");
 const oldChat=chatEvents.length,oldEvent=saleEvents.length;
 const got=await routes["/api/action/:type"]({params:{type:"beg"},body:{district:"stolczyn"}},{});
 assert.equal(got.reward.collectible.id,"find-50");assert.equal(got.player.collectibles["find-50"],1);assert.equal(got.player.energy,45);assert.ok(got.player.cashCents>1000);
 assert.equal(chatEvents.length,oldChat+1);assert.equal(JSON.parse(saleEvents[oldEvent][3]).collectible,"find-50");
 await assert.rejects(routes["/api/action/:type"]({params:{type:"beg"},body:{district:"stolczyn"}},{}),/Złap oddech/);
 assert.equal(player.collectibles["find-50"],1);
 player.last_action_at=null;const music=await routes["/api/action/:type"]({params:{type:"music"},body:{district:"stolczyn"}},{});
 assert.equal(music.reward.collectible,null);assert.equal(player.collectibles["find-50"],1);
 player.last_action_at=null;forcedDonationItem=null;const none=await routes["/api/action/:type"]({params:{type:"beg"},body:{district:"stolczyn"}},{});assert.equal(none.reward.collectible,null);assert.equal(player.collectibles["find-50"],1);
 const sold=await routes["/api/lombard/sell"]({body:{id:"find-50",quantity:1}},{});assert.equal(sold.player.collectibles["find-50"],undefined);
});

test("0.85 collection and work independently start, risk shares work slot and quotes scale",async()=>{
 job=null;player={id:1,username:"Tester",district:"stolczyn",cash:10,cash_grosze:0,xp:500,energy:100,cans:0,cleanliness:100,hunger:100,nicotine:100,intoxication:100};
 await routes["/api/work/start"]({body:{id:"papers"}},{});
 const collected=await routes["/api/collection/start"]({body:{district:"stolczyn",minutes:60}},{});
 assert(collected.job);assert.equal(player.work_key,"papers");
 await assert.rejects(routes["/api/actions/risk"]({body:{id:"lamb"}},{}),/fuchę/);
 player.work_key=null;const r=await routes["/api/actions/risk"]({body:{id:"lamb"}},{});assert.equal(r.player.work.kind,"risk");assert(job);
 job=null;
 const result=vm.runInContext(`(()=>{const p={district:"stolczyn",cleanliness:100,hunger:100,intoxication:100,nicotine:100};const w=WORK[0],d=districtById(p.district);return {base:workQuote85(w,p).cents,boost:workQuote85(w,{...p,skill_dexterity:100}).cents,low:donationBase85(d,p),high:donationBase85(d,{...p,skill_resourceful:13,beg_spot:8}),risk:riskQuote85(RISK_ACTIONS[0],p),benchmark:incomeBenchmark85(RISK_ACTIONS[0].minutes,p)}})()`,context);
 assert(result.boost>result.base*2);assert(result.high>result.low*2);assert(Math.abs(result.risk.expectedCents-result.benchmark*1.15)<2);
});
test("0.85 sells supplies at half purchase price, rejects invalid quantities",async()=>{
 player={id:1,username:"Tester",district:"stolczyn",cash:10,cash_grosze:0,xp:0,energy:100,supplies:{cigarette:2,roll:3}};
 await assert.rejects(routes["/api/inventory/sell"]({body:{id:"roll",quantity:4}},{}),/posiadanych/);
 await assert.rejects(routes["/api/inventory/sell"]({body:{id:"roll",quantity:-1}},{}),/posiadanych/);
 await routes["/api/inventory/sell"]({body:{id:"cigarette",quantity:2}},{});
 assert.equal(player.cash*100+player.cash_grosze,1075);assert(!player.supplies.cigarette);assert.equal(player.supplies.roll,3);
 await routes["/api/inventory/sell"]({body:{id:"roll",quantity:3}},{});
 assert.equal(player.cash*100+player.cash_grosze,1195);assert(!player.supplies.roll);
});
test("0.85 finite training prices increase progressively and limits stay intact",()=>{
 const data=vm.runInContext(`(()=>{const m=SKILLS.find(s=>s.id==="resourceful"),e=SKILLS.find(s=>s.id==="education");return {first:m.levels[0].priceCents,last:m.levels[12].priceCents,education:e.levels[12].priceCents,cap:skillNext(m,13),infinite:skillNext(SKILLS.find(s=>s.id==="attack"),70).priceCents}})()`,context);
 assert.equal(data.first,2500);assert.equal(data.last,956480);assert(data.education>0);assert.equal(data.cap,null);assert.equal(data.infinite,98000);
});
