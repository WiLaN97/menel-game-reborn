const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
const routes={}, queries=[];
let row={id:1,username:'test',cash:42,cans:3,xp:4,energy:100,hunger:100,home:'Stołczyn',district:'stolczyn',cash_grosze:0},job=null;
const result=(...rows)=>({rows,rowCount:rows.length});
const app={set(){},use(){},listen(){},get(p,...f){routes['GET '+p]=f},post(p,...f){routes['POST '+p]=f}};
const express=()=>app;express.json=express.static=()=>()=>{};
class Pool{
 async connect(){return {query:this.query.bind(this),release(){}}}
 async query(sql,args=[]){queries.push(sql);
 if(sql.startsWith('SELECT * FROM players WHERE id='))return result(row);
 if(sql.startsWith('SELECT * FROM collection_jobs'))return job?result(job):result();
 if(sql.startsWith('INSERT INTO collection_jobs')){job={player_id:args[0],district:args[1],started_at:args[2],ends_at:args[3],minutes:args[4],reward_cans:args[5],reward_xp:args[6]};return result(job)}
 if(sql.startsWith('UPDATE players SET district=')){row={...row,district:args[0]};return result(row)}
 if(sql.startsWith('UPDATE players SET cans=cans+')){row={...row,cans:row.cans+args[0],xp:row.xp+args[1]};return result(row)}
 if(sql.startsWith('UPDATE players SET cans=cans-')){row={...row,cans:row.cans-args[0],cash:row.cash+args[1],cash_grosze:args[2]};return result(row)}
 if(sql.startsWith('DELETE FROM collection_jobs')){job=null;return result()}
 return result();
 }}
const mocks={'./public/map-data':require('../public/map-data'),'node:crypto':require('node:crypto'),express,'express-session':()=>()=>{},'connect-pg-simple':()=>class{},pg:{Pool},bcryptjs:{},helmet:()=>()=>{},'express-rate-limit':{rateLimit:()=>()=>{}}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'..','server.js'),'utf8'),{require:k=>mocks[k],process:{env:{DATABASE_URL:'test',SESSION_SECRET:'x'.repeat(32)},exit:()=>{throw Error('exit')}},console});
async function call(method,path,body={},session={playerId:1}){let status=200,data;const res={status(s){status=s;return this},json(d){data=d}};const f=routes[method+' '+path];let idx=0,pending=[];const next=()=>{const p=f[idx++]({body,session},res,next);pending.push(p);return p};next();await Promise.all(pending);return {status,data}}
(async()=>{
 const news=await call('GET','/api/news');assert.equal(news.data.fiction,true);assert.equal(news.data.items.length,3);assert.equal(news.data.nextAt-news.data.tick*600000,600000);assert.equal(new Set(news.data.items.map(x=>x.title)).size,3);
 const list=await call('GET','/api/districts');assert.equal(list.data.city,'Szczecin');assert.equal(list.data.districts.length,14);assert.equal(list.data.start,'stolczyn');
 assert.equal((await call('GET','/api/me')).data.player.district.name,'Stołczyn');
 assert.equal((await call('POST','/api/collection/start',{district:'warszewo',minutes:1})).status,400);
 assert.equal((await call('POST','/api/collection/start',{district:'stolczyn',minutes:721})).status,400);
 assert.equal((await call('POST','/api/collection/start',{district:'stolczyn',minutes:1},{})).status,401);
 let t=await call('POST','/api/collection/start',{district:'stolczyn',minutes:15});assert.equal(t.data.job.cans,15);assert.equal(t.data.job.xp,4);assert.equal(t.data.player.cash,42);
 assert.equal((await call('GET','/api/me')).data.job.minutes,15);
 assert.equal((await call('POST','/api/collection/start',{district:'skolwin',minutes:5})).status,400);
 assert.equal((await call('POST','/api/districts/travel',{district:'skolwin'})).status,400);
 assert.equal((await call('POST','/api/collection/claim')).status,400);
 job.ends_at=new Date(Date.now()-1000);
 t=await call('POST','/api/collection/claim');assert.equal(t.data.player.cans,18);assert.equal(t.data.player.xp,8);
 assert.equal((await call('POST','/api/collection/claim')).status,400);
 assert.equal((await call('POST','/api/cans/sell',{quantity:19})).status,400);
 assert.equal((await call('POST','/api/cans/sell',{quantity:-1})).status,400);
 const quote=(await call('GET','/api/market')).data;
 assert(quote.priceCents>=3&&quote.priceCents<=20);assert.equal(quote.history.length,12);
 assert.equal((await call('GET','/api/market')).data.priceCents,quote.priceCents);
 assert.equal((await call('POST','/api/cans/sell',{quantity:18,tick:quote.tick-1})).status,409);
 t=await call('POST','/api/cans/sell',{quantity:18,tick:quote.tick});assert.equal(t.data.player.cashCents,4200+18*quote.priceCents);assert.equal(t.data.player.cans,0);
 row.xp=900;
 t=await call('POST','/api/collection/start',{district:'warszewo',minutes:720});assert.equal(t.data.job.cans,4320);assert.equal(t.data.player.district.id,'warszewo');
 t=await call('POST','/api/collection/cancel');assert.equal(t.data.job,null);assert.equal(t.data.player.cans,0);
 assert(queries[0].includes("CREATE TABLE IF NOT EXISTS collection_jobs"));
 console.log('PASS: all 14 districts; level/interval/auth validation; persisted job; early/duplicate claim rejected; travel blocked; cash correct; higher district yields 6x; cancellation safe');
})().catch(e=>{console.error(e);process.exit(1)});
