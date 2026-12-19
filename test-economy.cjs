const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const routes={};
const stub={set(){},use(){},get(){},post(path,...hs){routes[path]=hs.at(-1)},listen(){}};
const express=()=>stub;express.json=express.static=()=>()=>{};
class Pool{async query(){return {rows:[],rowCount:0}}}
const mocks={"./pets.cjs":require("./pets.cjs"),"./collectibles.cjs":require("./collectibles.cjs"),"./supplies.cjs":require("./supplies.cjs"),"./public/map-data":require("./public/map-data"),"node:crypto":crypto,express,"express-session":()=>()=>{},"connect-pg-simple":()=>class{},pg:{Pool},bcryptjs:{},helmet:()=>()=>{},"express-rate-limit":{rateLimit:()=>()=>{}}};
let player,job,chatEvents=[],saleEvents=[];
const db={async query(sql,args){
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,supplies=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],supplies:JSON.parse(args[2])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET intoxication=$1,supplies=$2")){Object.assign(player,{intoxication:args[0],supplies:JSON.parse(args[1])});return {rows:[player]}}
 if(sql.startsWith("SELECT * FROM collection_jobs"))return {rows:job?[job]:[]};
 if(sql.startsWith("DELETE FROM collection_jobs")){job=null;return {rows:[]}}
 if(sql.startsWith("UPDATE players SET cans=cans+$1")){Object.assign(player,{cans:player.cans+args[0],xp:player.xp+args[1],supplies:JSON.parse(args[3]),last_find:args[4],collectibles:JSON.parse(args[5])});return {rows:[player]}}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,collectibles=$3")){Object.assign(player,{cash:args[0],cash_grosze:args[1],collectibles:JSON.parse(args[2])});return {rows:[player]}}
 if(sql.startsWith("INSERT INTO street_chat")){chatEvents.push(args);return {rows:[]}}
 if(sql.startsWith("INSERT INTO game_events")){saleEvents.push(args);return {rows:[]}}
 throw Error("Unexpected SQL: "+sql);
}};
const context=vm.createContext({require:k=>mocks[k],process:{env:{DATABASE_URL:"test",SESSION_SECRET:"x".repeat(32)},exit(){}},console,invoke:async(req,res,fn)=>fn(db,player)});
let source=fs.readFileSync('server.js','utf8');const start=source.indexOf('async function withPlayer('),end=source.indexOf('function checkDistrict',start);
source=source.slice(0,start)+'const withPlayer=invoke;\n'+source.slice(end);vm.runInContext(source,context);
test("potential is shared, differs across districts, and changes for each district at every half-hour boundary",()=>{
 const sets=vm.runInContext(`(()=>{const t=1800000*100;return [districtPotentialAt(t),districtPotentialAt(t+1799999),districtPotentialAt(t+1800000),districtPotentialAt(t+3600000),districtPotentialAt(t)]})()`,context);
 assert.equal(JSON.stringify(sets[0]),JSON.stringify(sets[1]));assert.equal(JSON.stringify(sets[0]),JSON.stringify(sets[4]));
 assert.equal(Object.keys(sets[0].values).length,14);assert.equal(new Set(Object.values(sets[0].values)).size,14);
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
