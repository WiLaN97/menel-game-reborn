const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const routes={};
const stub={set(){},use(){},get(){},post(path,...hs){routes[path]=hs.at(-1)},listen(){}};
const express=()=>stub;express.json=express.static=()=>()=>{};
let now=0,rows=new Map();
class Pool{async query(sql,args=[]){
 if(sql.startsWith('INSERT INTO online_presence')){assert(!['one','two','three'].includes(args[0]));rows.set(args[0],{player:args[1],seen:now});return {rows:[]}}
 if(sql.startsWith('WITH cleanup AS (DELETE FROM online_presence')){assert.equal(args[0],90);assert(sql.includes('COUNT(DISTINCT player_id)'));return {rows:[{online:new Set([...rows.values()].filter(p=>now-p.seen<=args[0]*1000).map(p=>p.player)).size}]}}
 if(sql.startsWith('DELETE FROM online_presence WHERE session_key')){rows.delete(args[0]);return {rows:[]}}
 return {rows:[],rowCount:0};
}}
const mocks={"./street-events86.cjs":require("./street-events86.cjs"),"./premium82.cjs":require("./premium82.cjs"),"./premium81.cjs":require("./premium81.cjs"),"./expansion-70.cjs":require("./expansion-70.cjs"),"./expansion-65.cjs":require("./expansion-65.cjs"),"./expansion-55.cjs":require("./expansion-55.cjs"),"./expansion-48.cjs":require("./expansion-48.cjs"),"./neighborhood-news.cjs":require("./neighborhood-news.cjs"),"./pvp.cjs":require("./pvp.cjs"),"./music-training.cjs":require("./music-training.cjs"),"./street-catalog.cjs":require("./street-catalog.cjs"),"./pets.cjs":require("./pets.cjs"),"./collectibles.cjs":require("./collectibles.cjs"),"./supplies.cjs":require("./supplies.cjs"),"./public/map-data":require("./public/map-data"),"node:crypto":crypto,express,"express-session":()=>()=>{},"connect-pg-simple":()=>class{},pg:{Pool},bcryptjs:{},helmet:()=>()=>{},"express-rate-limit":{rateLimit:()=>()=>{}}};
mocks["./email-auth-57.cjs"]=require("./email-auth-57.cjs");
mocks["./expansion-56.cjs"]=require("./expansion-56.cjs");mocks["./expansion-56-routes.cjs"]=require("./expansion-56-routes.cjs");
const context=vm.createContext({require:k=>mocks[k],process:{env:{DATABASE_URL:"test",SESSION_SECRET:"x".repeat(32)},exit(){}},console});
vm.runInContext(fs.readFileSync('server.js','utf8'),context);
const call=async(path,sessionID,playerId)=>{const res={code:200,status(c){this.code=c;return this},set(k,v){this[k]=v;return this},json(b){this.body=b;return this}};await routes[path]({sessionID,session:{playerId,destroy(cb){cb()}},body:{playerId:99}},res);return res};
test('presence counts distinct authenticated players, expires stale sessions, and logout removes only its own session',async()=>{
 now=0;rows=new Map();
 assert.equal((await call('/api/presence','one',1)).body.online,1);
 assert.equal((await call('/api/presence','two',1)).body.online,1);
 assert.equal((await call('/api/presence','three',2)).body.online,2);
 await call('/api/logout','one',1);
 assert.equal(rows.size,2);
 assert.equal((await call('/api/presence','three',2)).body.online,2);
 now=91000;
 const active=await call('/api/presence','three',2);
 assert.equal(active.body.online,1);assert.equal(active['Cache-Control'],'no-store');
 assert.equal(active.body.ttlSeconds,90);
 assert.equal(new Set([...rows.values()].map(x=>x.player)).has(99),false);
});
