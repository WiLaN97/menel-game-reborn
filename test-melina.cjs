const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
const routes={}, queries=[];
let row={id:1,username:'test',cash:42,cans:3,xp:4,energy:100,hunger:100,home:'Stołczyn',district:'stolczyn',cash_grosze:0,pet_key:null,owned_pets:[]},job=null;
const result=(...rows)=>({rows,rowCount:rows.length});
const app={set(){},use(){},listen(){},get(p,...f){routes['GET '+p]=f},post(p,...f){routes['POST '+p]=f}};
const express=()=>app;express.json=express.static=()=>()=>{};
class Pool{
 async connect(){return {query:this.query.bind(this),release(){}}}
 async query(sql,args=[]){queries.push(sql);
 if(sql.startsWith('SELECT * FROM players WHERE id='))return result(row);
 if(sql.startsWith('SELECT * FROM collection_jobs'))return job?result(job):result();
 if(sql.startsWith('INSERT INTO collection_jobs')){job={player_id:args[0],district:args[1],started_at:args[2],ends_at:args[3],minutes:args[4],reward_cans:args[5],reward_xp:args[6]};return result(job)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,melina_owned=')){row={...row,cash:args[0],cash_grosze:args[1],melina_owned:[...(row.melina_owned||[]),args[2]],melina_equipped:args[3]};return result(row)}
 if(sql.startsWith('UPDATE players SET melina_equipped=')){row={...row,melina_equipped:args[0]};return result(row)}
 if(sql.startsWith('UPDATE players SET avatar_key=')){row={...row,avatar_key:args[0]};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,pet_key=$3')){row={...row,cash:args[0],cash_grosze:args[1],pet_key:args[2],owned_pets:[...row.owned_pets,args[2]]};return result(row)}
 if(sql.startsWith('UPDATE players SET pet_key=')){row={...row,pet_key:args[0]};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=cash+$1,cash_grosze=$7')){row={...row,cash:row.cash+args[0],cash_grosze:args[6],cans:row.cans+args[1],xp:row.xp+args[2],energy:row.energy-args[3],district:args[5]};return result(row)}
 if(sql.startsWith('UPDATE players SET district=')){row={...row,district:args[0]};return result(row)}
 if(sql.startsWith('UPDATE players SET cans=cans+')){row={...row,cans:row.cans+args[0],xp:row.xp+args[1]};return result(row)}
 if(sql.startsWith('UPDATE players SET cans=cans-')){row={...row,cans:row.cans-args[0],cash:row.cash+args[1],cash_grosze:args[2]};return result(row)}
 if(sql.startsWith('DELETE FROM collection_jobs')){job=null;return result()}
 return result();
 }}
const mocks={'./public/map-data':require('./public/map-data'),'node:crypto':require('node:crypto'),express,'express-session':()=>()=>{},'connect-pg-simple':()=>class{},pg:{Pool},bcryptjs:{},helmet:()=>()=>{},'express-rate-limit':{rateLimit:()=>()=>{}}};
vm.runInNewContext(fs.readFileSync(__dirname+'/server.js','utf8'),{require:k=>mocks[k],process:{env:{DATABASE_URL:'test',SESSION_SECRET:'x'.repeat(32)},exit:()=>{throw Error('exit')}},console});
async function call(method,path,body={},session={playerId:1}){let status=200,data;const res={status(s){status=s;return this},json(d){data=d}};const f=routes[method+' '+path];let idx=0,pending=[];const next=()=>{const p=f[idx++]({body,session,params:{type:'beg'}},res,next);pending.push(p);return p};next();await Promise.all(pending);return {status,data}}
(async()=>{
 const initial=(await call('GET','/api/me')).data.player;assert.equal(initial.avatarKey,'avatar-1');
 for(let i=1;i<=6;i++){const a=await call('POST','/api/profile/avatar',{avatarKey:'avatar-'+i});assert.equal(a.status,200);assert.equal(a.data.avatarKey,'avatar-'+i)}
 assert.equal((await call('GET','/api/me')).data.player.avatarKey,'avatar-6');
 assert.equal((await call('POST','/api/profile/avatar',{avatarKey:'fake'})).status,400);
 assert.equal((await call('POST','/api/profile/avatar',{avatarKey:'avatar-2'},{})).status,401);
 const after=(await call('GET','/api/me')).data.player;assert.equal(after.cashCents,initial.cashCents);assert.equal(after.xp,initial.xp);assert.equal(after.avatarKey,'avatar-6');
 assert(queries[0].includes("avatar_key TEXT NOT NULL DEFAULT"));
 console.log('PASS: all six avatars, default, authentication, invalid avatar rejected, persistence, no costs or XP changes');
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
 const catalog=(await call('GET','/api/pets')).data.pets;assert.equal(catalog.length,16);
 assert.equal((await call('GET','/api/pets',{},{})).status,401);
 row.xp=0; row.cash=25;row.cash_grosze=0;row.district='stolczyn';
 assert.equal((await call('POST','/api/pets/buy',{id:'cat'})).status,400);
 assert.equal((await call('POST','/api/pets/buy',{id:'not-a-pet'})).status,400);
 assert.equal((await call('POST','/api/pets/activate',{id:'dog'})).status,400);
 let pet=await call('POST','/api/pets/buy',{id:'roach'});assert.equal(pet.status,200);assert.equal(pet.data.player.cashCents,2495);assert.equal(pet.data.player.pet.id,'roach');
 assert.equal((await call('POST','/api/pets/buy',{id:'roach'})).status,400);
 pet=await call('POST','/api/pets/buy',{id:'goldfish'});assert.equal(pet.data.player.cashCents,2315);assert.equal(pet.data.player.ownedPets.length,2);
 assert.equal((await call('GET','/api/me')).data.player.pet.id,'goldfish');
 const beg=await call('POST','/api/action/:type',{district:'stolczyn'});assert.equal(beg.data.player.cashCents,3131);assert.equal(beg.data.player.xp,5);assert.match(beg.data.message,/8,16/);
 pet=await call('POST','/api/pets/activate',{id:'roach'});assert.equal(pet.data.player.pet.id,'roach');assert.equal(pet.data.player.cashCents,3131);
 row.xp=3000;assert.equal((await call('POST','/api/pets/buy',{id:'crocodile'})).status,400);
 assert(queries[0].includes("owned_pets TEXT[]"));
 const melinaCatalog=(await call('GET','/api/melina')).data;assert.equal(melinaCatalog.items.length,12);assert.equal(melinaCatalog.slots.length,4);
 assert.equal((await call('GET','/api/melina',{},{})).status,401);
 row={...row,cash:25,cash_grosze:0,xp:0,pet_key:'roach',melina_owned:[],melina_equipped:[],district:'stolczyn',cans:0,energy:100};
 assert.equal((await call('POST','/api/melina/buy',{id:'mattress'})).status,400);
 assert.equal((await call('POST','/api/melina/buy',{id:'unknown'})).status,400);
 assert.equal((await call('POST','/api/melina/buy',{id:'sack'},{})).status,401);
 assert.equal((await call('POST','/api/melina/equip',{id:'cart'})).status,400);
 for(const id of ['cardboard','mat','crate','sack']){const r=await call('POST','/api/melina/buy',{id});assert.equal(r.status,200)}
 let m=(await call('GET','/api/me')).data.player;
 assert.equal(m.cashCents,1250);assert.equal(m.melina.items.length,4);assert.equal(m.melina.owned.length,4);assert.equal(m.melina.collectionBonus,4);assert.equal(m.melina.donationBonus,2);
 assert.equal((await call('POST','/api/melina/buy',{id:'sack'})).status,400);
 const d=await call('POST','/api/action/:type',{district:'stolczyn'});assert.equal(d.data.player.cashCents,2066);assert.match(d.data.message,/8,16/);
 row.xp=100;row.cash=40;row.cash_grosze=0;
 m=(await call('POST','/api/melina/buy',{id:'mattress'})).data.player;assert.equal(m.cashCents,2600);assert.equal(m.melina.items.length,4);assert.equal(m.melina.owned.length,5);assert.equal(m.melina.collectionBonus,6);assert.equal(m.melina.donationBonus,3);assert(!m.melina.items.some(x=>x.id==='cardboard'));
 let collection=await call('POST','/api/collection/start',{district:'stolczyn',minutes:100});assert.equal(collection.data.job.cans,106);
 m=(await call('POST','/api/melina/equip',{id:'cardboard'})).data.player;assert.equal(m.melina.collectionBonus,4);assert.equal(m.cashCents,2600);
 m=(await call('POST','/api/melina/remove',{id:'sack'})).data.player;assert.equal(m.melina.collectionBonus,1);assert.equal(m.melina.owned.length,5);
 assert.equal((await call('GET','/api/collection')).data.job.cans,106);
 job.ends_at=new Date(Date.now()-1000);
 assert.equal((await call('POST','/api/collection/claim')).data.player.cans,106);
 m=(await call('POST','/api/melina/equip',{id:'sack'})).data.player;assert.equal(m.melina.collectionBonus,4);
 row.xp=999;assert.equal((await call('POST','/api/melina/buy',{id:'cart'})).status,400);
 assert(queries[0].includes("melina_owned TEXT[]"));
 console.log('PASS: 12 furnishings, four slots, free switch/remove, ownership persistence, actual can and donation bonuses, reward snapshot, fund and XP validation');
 console.log('PASS: 16 pets, auth, ownership, cash in grosze, XP gates, activation, real donation bonus, insufficient funds, duplicate check');
 console.log('PASS: all 14 districts; level/interval/auth validation; persisted job; early/duplicate claim rejected; travel blocked; cash correct; higher district yields 6x; cancellation safe');
})().catch(e=>{console.error(e);process.exit(1)});
