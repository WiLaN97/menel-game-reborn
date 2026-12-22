const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PVP,resolveDuel,duelRewards}=require('./pvp.cjs');
const stats=(attack,defense,dexterity)=>({attack,defense,dexterity});
test('all misses produce a 10-round draw and no transfers',()=>{
 const r=resolveDuel(stats(10,10,10),stats(10,10,10),(min,max)=>max-1);
 assert.equal(r.winner,null);assert.equal(r.rounds.length,PVP.maxRounds);assert.deepEqual(r.hp,{attacker:100,defender:100});
 assert.deepEqual(duelRewards(r,50,100,100000),{attacker:{ratingDelta:0,xp:0},defender:{ratingDelta:0,xp:0},lootCents:0});
});
test('rounds reconcile HP, criticals and rewards; stronger rivals yield greater rewards',()=>{
 const r=resolveDuel(stats(100,100,50),stats(5,5,0),min=>min);
 assert.equal(r.winner,'attacker');assert.equal(r.hp.defender,0);
 const hp={attacker:100,defender:100};
 for(const round of r.rounds){for(const a of round.actions){assert.equal(a.hit,true);assert.equal(a.critical,true);hp[a.to]-=a.damage;assert.equal(hp[a.to],a.hpAfter);assert(hp[a.to]>=0)}assert.deepEqual(round.hp,hp)}
 const rew=duelRewards(r,50,0,100019);assert.equal(rew.lootCents,5000);assert.equal(rew.defender.ratingDelta,0);assert(rew.attacker.xp>0);
 const harder=duelRewards({...r,stats:{attacker:stats(10,10,10),defender:stats(100,100,50)}},50,0,100019);
 assert(harder.attacker.xp>rew.attacker.xp);assert(harder.attacker.ratingDelta>rew.attacker.ratingDelta);
});
test('strongly trained fighters reliably beat beginners but rounds retain randomness',()=>{
 let seed=1234567;const roll=(min,max)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return min+seed%(max-min)};
 let wins=0;for(let i=0;i<200;i++){const r=resolveDuel(stats(100,100,100),stats(10,10,10),roll);if(r.winner==='attacker')wins++;assert(r.rounds.length<=10)}
 assert(wins>160);
});
const vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const routes={};const stub={set(){},use(){},get(path,...hs){routes['GET '+path]=hs.at(-1)},post(path,...hs){routes['POST '+path]=hs.at(-1)},listen(){}};
const express=()=>stub;express.json=express.static=()=>()=>{};
let ps=[],hist=[],pair=0,pending=[],marketRows=[],cityClaims=[];
const result=rows=>({rows,rowCount:rows.length});
const find=id=>ps.find(p=>String(p.id)===String(id));
const db={release(){},async query(sql,a=[]){
 if(sql==='BEGIN'||sql==='COMMIT'||sql==='ROLLBACK')return result([]);
 if(sql.startsWith("SELECT COUNT(*)::int AS n FROM market55"))return result([{n:marketRows.filter(r=>r.seller===a[0]&&r.status==="open").length}]);
 if(sql.startsWith("INSERT INTO market55")){marketRows.push({id:marketRows.length+1,seller:a[0],item:a[1],price:a[2],expires_at:a[3],status:"open"});return result([])}
 if(sql.startsWith("SELECT seller FROM market55"))return result(marketRows.filter(r=>String(r.id)===String(a[0])&&r.status==="open"&&r.expires_at>Date.now()));
 if(sql.startsWith("SELECT * FROM market55"))return result(marketRows.filter(r=>String(r.id)===String(a[0])&&String(r.seller)===String(a[1])&&r.status==="open"&&(!sql.includes("expires_at>NOW")||r.expires_at>Date.now())));
 if(sql.startsWith("UPDATE market55 SET status='sold'")){marketRows.find(r=>String(r.id)===String(a[1])).status="sold";return result([])}
 if(sql.startsWith("UPDATE market55 SET status='cancelled'")){marketRows.find(r=>String(r.id)===String(a[0])).status="cancelled";return result([])}
 if(sql.startsWith("UPDATE players SET collectibles=$1 WHERE")){const p=find(a[1]);p.collectibles=JSON.parse(a[0]);return result([p])}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,collectibles=$3")){const p=find(a[3]);p.cash=a[0];p.cash_grosze=a[1];p.collectibles=JSON.parse(a[2]);return result([p])}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2 WHERE")){const p=find(a[2]);p.cash=a[0];p.cash_grosze=a[1];return result([p])}
 if(sql.startsWith("SELECT 1 FROM city_claims55"))return result(cityClaims.filter(r=>r[0]===a[0]&&r[1]===a[1]));
 if(sql.startsWith("INSERT INTO city_claims55")){cityClaims.push(a);return result([])}
 if(sql.startsWith("UPDATE players SET cash=$1,cash_grosze=$2,cans=cans-$3")){const p=find(a[4]);p.cash=a[0];p.cash_grosze=a[1];p.cans-=a[2];p.xp+=a[3];return result([p])}
 if(sql.startsWith("SELECT * FROM pending_duels48 WHERE status='pending'"))return result(pending.filter(x=>x.status==="pending"&&(String(x.attacker_id)===String(a[0])||String(x.defender_id)===String(a[0]))).slice(0,1));
 if(sql.startsWith("SELECT * FROM pending_duels48 WHERE id="))return result(pending.filter(x=>x.id===a[0]&&x.status==="pending"&&x.ends_at<=new Date()));
 if(sql.startsWith("SELECT COUNT(*)::int AS count FROM pending_duels48"))return result([{count:0}]);
 if(sql.startsWith("INSERT INTO pending_duels48")){const p={id:pending.length+1,attacker_id:a[0],defender_id:a[1],district:a[2],ends_at:a[3],status:"pending"};pending.push(p);return result([p])}
 if(sql.startsWith("UPDATE players SET energy=energy-$1,last_fight_at")){const p=find(a[1]);p.energy-=a[0];p.last_fight_at=new Date();return result([p])}
 if(sql.startsWith("UPDATE pending_duels48 SET status='resolved'")){pending.find(x=>x.id===a[0]).status="resolved";return result([])}
 if(sql.startsWith("UPDATE pending_duels48 SET status='avoided'")){pending.find(x=>x.id===a[0]).status="avoided";return result([])}
 if(sql.startsWith("UPDATE players SET energy=energy-5,last_targeted_at")){const p=find(a[0]);p.energy-=5;p.last_targeted_at=new Date();return result([p])}
 if(sql.startsWith("SELECT username FROM players WHERE id="))return result([find(a[0])].filter(Boolean));
 if(sql.startsWith('SELECT * FROM players WHERE id=ANY'))return result(a[0].map(find).filter(Boolean));
 if(sql.startsWith('SELECT * FROM players WHERE id=$1'))return result([find(a[0])].filter(Boolean));
 if(sql.includes('FROM collection_jobs')||sql.startsWith('SELECT g.*,gm.role'))return result([]);
 if(sql.startsWith('SELECT COUNT(*)::int AS count FROM duel_history'))return result([{count:pair}]);
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,pvp_wins')){
  const p=find(a[13]);p.cash=a[0];p.cash_grosze=a[1];p.pvp_wins+=a[2];p.pvp_losses+=a[3];p.pvp_draws+=a[4];p.xp+=a[5];p.energy-=a[6];p.pvp_rating+=a[7];p.pvp_loot_won+=a[8];p.pvp_loot_lost+=a[9];p.pvp_streak=a[10];p.pvp_best_streak=Math.max(p.pvp_best_streak,a[10]);if(a[11])p.last_fight_at=new Date();if(a[12])p.last_targeted_at=new Date();return result([]);
 }
 if(sql.startsWith("UPDATE players SET morale56=GREATEST")){const p=find(a[0]);p.morale56=Math.max(0,(p.morale56??75)-10);p.hospital56=new Date(Date.now()+1800000);return result([])}
 if(sql.startsWith("UPDATE players SET morale56=LEAST")){const p=find(a[0]);p.morale56=Math.min(100,(p.morale56??75)+5);return result([])}
 if(sql.startsWith('UPDATE players SET defense_key=NULL')){find(a[0]).defense_key=null;return result([])}
 if(sql.startsWith('INSERT INTO duel_history')){const h={id:hist.length+1,created_at:new Date(),attacker_id:a[0],defender_id:a[1],winner_id:a[2],loot_cents:a[3],report:JSON.parse(a[4]),attacker:find(a[0]).username,defender:find(a[1]).username};hist.push(h);pair++;return result([h])}
 if(sql.startsWith('SELECT d.id,d.created_at'))return result(hist.filter(h=>[h.attacker_id,h.defender_id].includes(a[0])));
 if(sql.startsWith('SELECT id,username,xp,pvp_wins'))return result([...ps].sort((a,b)=>b.pvp_rating-a.pvp_rating));
 if(sql.startsWith('SELECT COUNT(*)::int+1'))return result([{place:1}]);
 return result([]);
}};
class Pool{async query(sql,a){return db.query(sql,a)}async connect(){return db}}
const mocks={"./street-events86.cjs":require("./street-events86.cjs"),"./premium82.cjs":require("./premium82.cjs"),"./premium81.cjs":require("./premium81.cjs"),"./expansion-70.cjs":require("./expansion-70.cjs"),"./expansion-65.cjs":require("./expansion-65.cjs"),"./expansion-55.cjs":require("./expansion-55.cjs"),"./expansion-48.cjs":require("./expansion-48.cjs"),"./neighborhood-news.cjs":require("./neighborhood-news.cjs"),"./pvp.cjs":require("./pvp.cjs"),"./music-training.cjs":require("./music-training.cjs"),"./street-catalog.cjs":require("./street-catalog.cjs"),"./pets.cjs":require("./pets.cjs"),"./collectibles.cjs":require("./collectibles.cjs"),"./supplies.cjs":require("./supplies.cjs"),"./public/map-data":require("./public/map-data"),"node:crypto":crypto,express,"express-session":()=>()=>{},"connect-pg-simple":()=>class{},pg:{Pool},bcryptjs:{},helmet:()=>()=>{},"express-rate-limit":{rateLimit:()=>()=>{}}};
mocks["./email-auth-57.cjs"]=require("./email-auth-57.cjs");
mocks["./expansion-56.cjs"]=require("./expansion-56.cjs");mocks["./expansion-56-routes.cjs"]=require("./expansion-56-routes.cjs");
const context=vm.createContext({require:k=>mocks[k],process:{env:{DATABASE_URL:"test",SESSION_SECRET:"x".repeat(32)},exit(){}},console});
vm.runInContext(fs.readFileSync('server.js','utf8'),context);
// Isolate PvP from periodic regeneration, which is covered by economy tests.
vm.runInContext('settlePlayer=async(c,p)=>p',context);
const player=id=>({id,username:'Rywal '+id,district:'stolczyn',cash:1000,cash_grosze:0,xp:200,energy:50,cans:0,stash_cents:80000,pvp_enabled:true,pvp_wins:0,pvp_losses:0,pvp_draws:0,pvp_rating:0,pvp_loot_won:0,pvp_loot_lost:0,pvp_streak:0,pvp_best_streak:0});
const call=async(method,path,id,body={})=>{const res={code:200,status(c){this.code=c;return this},json(b){this.body=b;return this}};await routes[method+' '+path]({session:{playerId:id},body},res);return res};
test('real PvP route persists a shared report, conserves cash and rejects cooldown and pair abuse',async()=>{
 ps=[player(1),player(2)];hist=[];pending=[];pair=0;
 const r=await call('POST','/api/pvp/fight',1,{id:2});assert.equal(r.code,200);assert.equal(ps[0].energy,40);assert.equal(ps[1].energy,50);
 assert.equal(hist.length,0);assert(r.body.pending.endsAt);assert.equal(pending.length,1);assert.equal((await call("GET","/api/pvp",2)).body.pending.incoming,true);assert.equal(await vm.runInContext("settleDuel48(1)",context),null);pending[0].ends_at=new Date(0);const report=await vm.runInContext("settleDuel48(1)",context);assert.equal(hist.length,1);assert(report.rounds.length>0);assert.equal(await vm.runInContext("settleDuel48(1)",context),null);assert.equal(ps.reduce((n,p)=>n+p.cash*100+p.cash_grosze,0),200000);assert.equal(ps[0].stash_cents,80000);assert.equal(ps[1].stash_cents,80000);
 for(const p of ps)assert.equal(p.pvp_wins+p.pvp_losses+p.pvp_draws,1);
 assert.equal((await call('POST','/api/pvp/fight',1,{id:2})).code,400);
 ps[0].last_fight_at=null;assert.equal((await call('POST','/api/pvp/fight',1,{id:2})).code,400);
 ps[1].last_targeted_at=null;pair=3;
 ps.forEach(p=>p.hospital56=null);const limited=await call('POST','/api/pvp/fight',1,{id:2});assert.equal(limited.code,400);assert.match(limited.body.error,/limit 3/);assert.equal(hist.length,1);assert.equal(ps[0].energy,40);
 for(const id of [1,2]){const response=await call('GET','/api/pvp',id);assert.equal(response.code,200);assert.equal(response.body.history.length,1);assert.deepEqual(response.body.history[0].report,hist[0].report)}
});
test('defender can avoid a pending fight once using 5 MP and trained agility',async()=>{
 ps=[player(1),player(2)];hist=[];pending=[];pair=0;
 const r=await call('POST','/api/pvp/fight',1,{id:2});assert.equal(r.code,200);
 assert.equal((await call('POST','/api/pvp/avoid',2)).code,400);
 ps[1].skill_dexterity=20;
 assert.equal((await call('POST','/api/pvp/avoid',1)).code,400);
 assert.equal((await call('POST','/api/pvp/avoid',2)).code,200);
 assert.equal(ps[1].energy,45);assert.equal(pending[0].status,'avoided');
 assert.equal((await call('POST','/api/pvp/avoid',2)).code,400);
 assert.equal(ps[1].energy,45);assert.equal(hist.length,0);
});

test("market routes reserve items, transfer exactly once, charge fee and return cancelled offer",async()=>{
 ps=[player(1),player(2)];marketRows=[];pending=[];ps[0].collectibles={"find-01":2};ps[0].equipped_relic="find-01";
 assert.equal((await call("POST","/api/market55/list",1,{id:"find-01",price:200})).code,200);
 assert.equal(ps[0].collectibles["find-01"],1);
 assert.equal((await call("POST","/api/market55/list",1,{id:"find-01",price:200})).code,400);
 assert.equal((await call("POST","/api/market55/buy",2,{id:1})).code,200);
 assert.equal(ps[0].cash*100+ps[0].cash_grosze,100190);
 assert.equal(ps[1].cash*100+ps[1].cash_grosze,99800);
 assert.equal(ps[1].collectibles["find-01"],1);
 assert.equal((await call("POST","/api/market55/buy",2,{id:1})).code,400);
 assert.equal((await call("POST","/api/market55/list",2,{id:"find-01",price:200})).code,200);
 assert.equal((await call("POST","/api/market55/cancel",2,{id:2})).code,200);
 assert.equal(ps[1].collectibles["find-01"],1);
});
test("city collection contract can be claimed only once in the current district and cycle",async()=>{
 ps=[player(1),player(2)];cityClaims=[];const X=require("./expansion-55.cjs");
 const e=vm.runInContext("X55.districtEvents(Date.now(),DISTRICTS).find(e=>e.kind==='cans')",context);
 ps[0].district=e.id;ps[0].cans=e.quantity;
 assert.equal((await call("POST","/api/city55/claim",1,{id:e.id,cycle:e.cycle-1})).code,400);
 assert.equal((await call("POST","/api/city55/claim",1,{id:e.id,cycle:e.cycle})).code,200);
 assert.equal(ps[0].cans,0);assert.equal(ps[0].cash*100+ps[0].cash_grosze,100000+e.reward);
 ps[0].cans=e.quantity;assert.equal((await call("POST","/api/city55/claim",1,{id:e.id,cycle:e.cycle})).code,400);
 assert.equal(ps[0].cans,e.quantity);
});
test("ranking tables sort with allowlisted expressions and stable pagination",()=>{
 const q=vm.runInContext('rankingQuery55("players",{sort:"cans",dir:"asc",page:2})',context);
 assert.match(q.sql,/ORDER BY cans ASC, id ASC LIMIT \$1 OFFSET \$2$/);
 assert.equal(q.params[0],31);assert.equal(q.params[1],60);
 const l=vm.runInContext('rankingQuery55("players",{sort:"level",dir:"desc"})',context);
 assert.match(l.sql,/ORDER BY xp DESC, id ASC/);
 const g=vm.runInContext('rankingQuery55("gangs",{sort:"leader",dir:"asc"})',context);
 assert.match(g.sql,/ORDER BY LOWER\(leader\) ASC, id ASC/);
 for(const input of ['rankingQuery55("players",{sort:"xp; DROP TABLE players"})','rankingQuery55("players",{dir:"desc;--"})','rankingQuery55("players",{page:-1})','rankingQuery55("unknown",{})','rankingQuery55("players",{sort:"__proto__"})'])assert.equal(vm.runInContext(input,context),null)
});
