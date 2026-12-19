const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
const routes={}, queries=[];
let chatRows=[],mailRows=[],inviteRows=[],recipientMember=false;
let taskMetrics={day:"2026-12-19",week:"2026-12-14",daily:{collection:500,work:1},weekly:{collection:6000,work:1}},taskClaims=new Set();
let row={id:1,username:'test',cash:42,cans:3,xp:4,energy:100,hunger:100,home:'Stołczyn',district:'stolczyn',cash_grosze:0,pet_key:null,owned_pets:[]},job=null,opponent=null,inventory=new Map(),gang=null,achMetrics={collected:0,donations:0,events:0};
const result=(...rows)=>({rows,rowCount:rows.length});
const app={set(){},use(){},listen(){},get(p,...f){routes['GET '+p]=f},post(p,...f){routes['POST '+p]=f}};
const express=()=>app;express.json=express.static=()=>()=>{};
class Pool{
 async connect(){return {query:this.query.bind(this),release(){}}}
 async query(sql,args=[]){queries.push(sql);
 if(sql.startsWith('SELECT id,username FROM players WHERE username='))return result(...[row,opponent].filter(p=>p&&p.username===args[0]));
 if(sql.startsWith('SELECT id,username FROM players WHERE id='))return result(...[row,opponent].filter(p=>p&&String(p.id)===String(args[0])));
 if(sql.startsWith('INSERT INTO private_messages')){mailRows.push({id:String(mailRows.length+1),sender_id:String(args[0]),recipient_id:String(args[1]),body:args[2],created_at:new Date(),read_at:null});return result()}
 if(sql.startsWith('UPDATE players SET last_mail_at')){(String(args[0])===String(row.id)?row:opponent).last_mail_at=new Date();return result()}
 if(sql.startsWith('SELECT id::text,body,created_at'))return result(...mailRows.filter(m=>(m.sender_id===String(args[0])&&m.recipient_id===String(args[1]))||(m.sender_id===String(args[1])&&m.recipient_id===String(args[0]))).map(m=>({...m,outgoing:m.sender_id===String(args[0])})).reverse());
 if(sql.startsWith('UPDATE private_messages SET read_at')){for(const m of mailRows)if(m.recipient_id===String(args[0])&&m.sender_id===String(args[1])&&args[2].includes(m.id))m.read_at=new Date();return result()}
 if(sql.startsWith('SELECT COUNT(*)::int AS n FROM gang_members'))return result({n:recipientMember?2:1});
 if(sql.startsWith('INSERT INTO gang_invites')){if(inviteRows.some(i=>i.status==='pending'&&i.recipient_id===String(args[2])))return result();const i={id:String(inviteRows.length+1),gang_id:args[0],sender_id:String(args[1]),recipient_id:String(args[2]),status:'pending'};inviteRows.push(i);return result(i)}
 if(sql.startsWith('UPDATE players SET last_invite_at')){row.last_invite_at=new Date();return result()}
 if(sql.startsWith('SELECT id,gang_id FROM gang_invites')||sql.startsWith('SELECT id FROM gang_invites'))return result(...inviteRows.filter(i=>i.id===String(args[0])&&i.recipient_id===String(args[1])&&i.status==='pending'));
 if(sql.startsWith('SELECT id,level FROM gangs'))return result(gang);
 if(sql.startsWith('INSERT INTO gang_members')){recipientMember=true;return result()}
 if(sql.startsWith('UPDATE gang_invites SET status=$1')){inviteRows.find(i=>i.id===String(args[1])).status=args[0];return result()}
 if(sql.startsWith('UPDATE players SET training_focused=true')){row={...row,training_focused:true,training_ends_at:args[0],energy:row.energy-5};return result(row)}
 if(sql.startsWith('UPDATE players SET cleanliness=LEAST(100,cleanliness+25)')){row={...row,cleanliness:Math.min(100,row.cleanliness+25),last_free_wash_at:new Date()};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,cleanliness=100')){row={...row,cash:args[0],cash_grosze:args[1],cleanliness:100};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,training_skill=NULL')){row={...row,cash:args[0],cash_grosze:args[1],training_skill:null,training_ends_at:null,training_focused:false,training_paid_cents:null};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,beg_container=')){row={...row,cash:args[0],cash_grosze:args[1],beg_container:args[2]};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,travel_destination=')){row={...row,cash:args[0],cash_grosze:args[1],travel_destination:args[2],travel_mode:args[3],travel_started_at:args[4],travel_ends_at:args[5],travel_caught:args[6],travel_note:null};return result(row)}
 if(sql.startsWith('UPDATE players SET district=$1,cash=$2,cash_grosze=$3')){row={...row,district:args[0],cash:args[1],cash_grosze:args[2],energy:Math.max(0,row.energy-args[3]),travel_destination:null,travel_mode:null,travel_started_at:null,travel_ends_at:null,travel_caught:false,travel_note:args[4]};return result(row)}
 if(sql.startsWith('INSERT INTO street_chat')){chatRows.unshift({id:String(chatRows.length+1),username:row.username,body:args[1],created_at:new Date()});return result()}
 if(sql.startsWith('UPDATE players SET last_chat_at')){row.last_chat_at=new Date();return result()}
 if(sql.startsWith('SELECT ch.id::text'))return result(...chatRows);
 if(sql.startsWith('WITH periods AS'))return result(taskMetrics);
 if(sql.startsWith('SELECT cycle,task_id'))return result(...[...taskClaims].map(x=>{const [cycle,task_id]=x.split("/");return {cycle,task_id}}));
 if(sql.startsWith('INSERT INTO task_claims')){const key=args[1]+"/"+args[2];if(taskClaims.has(key))return result();taskClaims.add(key);return result({task_id:args[2]})}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,beg_spot=')){row={...row,cash:args[0],cash_grosze:args[1],beg_spot:args[2]};return result(row)}
 if(sql.startsWith('UPDATE players SET work_key=$1')){row={...row,work_key:args[0],work_ends_at:args[1],work_reward:args[2],energy:row.energy-args[3]};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,xp=xp+$3,work_key=NULL')){row={...row,cash:args[0],cash_grosze:args[1],xp:row.xp+args[2],work_key:null,work_ends_at:null,work_reward:null};return result(row)}
 if(sql.startsWith('UPDATE players SET work_key=NULL')){row={...row,work_key:null,work_ends_at:null,work_reward:null};return result(row)}
 if(sql.startsWith('UPDATE players SET pet_trip_key=$1')){row={...row,pet_trip_key:args[0],pet_trip_ends_at:args[1],energy:row.energy-3};return result(row)}
 if(sql.startsWith('UPDATE players SET pet_walks=')){row={...row,pet_walks:JSON.parse(args[0]),pet_trip_key:null,pet_trip_ends_at:null,cans:row.cans+args[1],xp:row.xp+args[2]};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,xp=xp+$3 WHERE')){row={...row,cash:args[0],cash_grosze:args[1],xp:row.xp+args[2]};return result(row)}
 if(sql.startsWith('SELECT * FROM players WHERE id=ANY'))return result(row,opponent);
 if(sql.startsWith('SELECT * FROM players WHERE id='))return result(String(args[0])===String(opponent?.id)?opponent:row);
 if(sql.startsWith('SELECT * FROM collection_jobs'))return job&&String(job.player_id)===String(args[0])?result(job):result();
 if(sql.startsWith('INSERT INTO collection_jobs')){job={player_id:args[0],district:args[1],started_at:args[2],ends_at:args[3],minutes:args[4],reward_cans:args[5],reward_xp:args[6]};return result(job)}
 if(sql.startsWith('UPDATE players SET energy=$1,power_updated_at=')){let dest=String(args[12])===String(opponent?.id)?opponent:row;dest={...dest,energy:args[0],power_updated_at:args[1],power_day:args[2],skill_eagle:args[3],skill_wise:args[4],training_skill:args[5],training_ends_at:args[6],skill_contacts:args[7],skill_focus:args[8],skill_resourceful:args[9],skill_attack:args[10],skill_defense:args[11]};if(String(args[12])===String(opponent?.id))opponent=dest;else row=dest;return result(dest)}
 if(sql.startsWith('SELECT 1 FROM inventory'))return inventory.has(args[1])?result({}):result();
 if(sql.startsWith('INSERT INTO inventory')){inventory.set(args[1],args[2]);return result()}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,equipped_')){const col=sql.match(/equipped_\w+/)[0];row={...row,cash:args[0],cash_grosze:args[1],[col]:args[2]};return result(row)}
 if(sql.startsWith('UPDATE players SET equipped_')){const col=sql.match(/equipped_\w+/)[0];row={...row,[col]:args[0]};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,stash_cents=')){row={...row,cash:args[0],cash_grosze:args[1],stash_cents:args[2]};return result(row)}
 if(sql.startsWith('UPDATE players SET pvp_enabled=')){row={...row,pvp_enabled:args[0]};return result(row)}
 if(sql.startsWith('SELECT g.*,gm.role'))return gang&&String(args[0])===String(row.id)?result(gang):result();
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,pvp_wins=')){let dest=String(args[7])===String(opponent?.id)?opponent:row;dest={...dest,cash:args[0],cash_grosze:args[1],pvp_wins:(dest.pvp_wins||0)+args[2],pvp_losses:(dest.pvp_losses||0)+args[3],xp:dest.xp+args[4],energy:dest.energy-args[5],last_fight_at:args[6]?new Date():dest.last_fight_at,last_targeted_at:args[6]?dest.last_targeted_at:new Date()};if(String(args[7])===String(opponent?.id))opponent=dest;else row=dest;return result(dest)}
 if(sql.startsWith('SELECT COALESCE(SUM(amount)'))return result(achMetrics);
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,xp=xp+$3,claimed_achievements')){row={...row,cash:args[0],cash_grosze:args[1],xp:row.xp+args[2],claimed_achievements:[...(row.claimed_achievements||[]),args[3]]};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,cans=cans+$3,xp=xp+$4,energy=energy-4')){row={...row,cash:args[0],cash_grosze:args[1],cans:row.cans+args[2],xp:row.xp+args[3],energy:row.energy-4,last_street_event:new Date()};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2 WHERE id=$3 RETURNING')){row={...row,cash:args[0],cash_grosze:args[1]};return result(row)}
 if(sql.startsWith('UPDATE gangs SET treasury_cents=treasury_cents+$1')){gang.treasury_cents+=args[0];return result()}
 if(sql.startsWith('UPDATE gangs SET treasury_cents=treasury_cents-$1')){gang.treasury_cents-=args[0];gang.level++;return result()}

 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,training_skill=')){row={...row,cash:args[0],cash_grosze:args[1],training_skill:args[2],training_ends_at:args[3],training_focused:false,training_paid_cents:args[5]};return result(row)}
 if(sql.startsWith('UPDATE players SET district=$1,energy=')){row={...row,district:args[0],energy:row.energy-args[1],cleanliness:Math.max(0,(row.cleanliness??100)-args[3])};return result(row)}
 if(sql.startsWith('UPDATE players SET cash=$1,cash_grosze=$2,melina_level=')){row={...row,cash:args[0],cash_grosze:args[1],melina_level:args[2]};return result(row)}
 if(sql.startsWith('UPDATE players SET energy=energy-3,cleanliness=')){row={...row,energy:row.energy-3,cleanliness:Math.min(100,(row.cleanliness??100)+args[0])};return result(row)}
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
let sampleRandom=false;const realCrypto=require('node:crypto');
const mocks={'./public/map-data':require('./public/map-data'),'node:crypto':{...realCrypto,randomInt:(min,max)=>sampleRandom?realCrypto.randomInt(min,max):Math.floor((min+max)/2)},express,'express-session':()=>()=>{},'connect-pg-simple':()=>class{},pg:{Pool},bcryptjs:{},helmet:()=>()=>{},'express-rate-limit':{rateLimit:()=>()=>{}}};
const context=vm.createContext({require:k=>mocks[k],process:{env:{DATABASE_URL:'test',SESSION_SECRET:'x'.repeat(32)},exit:()=>{throw Error('exit')}},console});vm.runInContext(fs.readFileSync(__dirname+'/server.js','utf8'),context);
vm.runInContext('const realWeatherAt=weatherAt;weatherAt=()=>({...WEATHER[1],tick:0,nextAt:0})',context);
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
 const news=await call('GET','/api/news');assert.equal(news.data.fiction,true);assert.equal(news.data.items.length,3);assert(news.data.nextAt-news.data.serverNow>0&&news.data.nextAt-news.data.serverNow<=300000);assert.equal(new Set(news.data.items.map(x=>x.title)).size,3);
 const schedule=vm.runInContext(`(()=>{const first=Math.floor(Date.now()/360000)*2;return Array.from({length:1000},(_,i)=>{const tick=first+i,start=newsStart(tick),end=newsStart(tick+1);return {duration:end-start,atStart:newsAt(start).tick,atEnd:newsAt(end-1).tick,atNext:newsAt(end).tick,tick,time:newsAt(start).items[0].publishedAt,expected:start}})})()`,context);
 assert(schedule.every(x=>x.duration>=60000&&x.duration<=300000&&x.atStart===x.tick&&x.atEnd===x.tick&&x.atNext===x.tick+1&&x.time===x.expected));
 assert(new Set(schedule.map(x=>x.duration)).size>500);
 console.log('PASS: 1000 deterministic random news intervals, 60–300 sec, synchronized at exact boundaries');
 const list=await call('GET','/api/districts');assert.equal(list.data.city,'Szczecin');assert.equal(list.data.districts.length,14);assert.equal(list.data.start,'stolczyn');
 assert.equal((await call('GET','/api/me')).data.player.district.name,'Stołczyn');
 assert.equal((await call('POST','/api/collection/start',{district:'warszewo',minutes:1})).status,400);
 assert.equal((await call('POST','/api/collection/start',{district:'stolczyn',minutes:721})).status,400);
 assert.equal((await call('POST','/api/collection/start',{district:'stolczyn',minutes:1},{})).status,401);
 let t=await call('POST','/api/collection/start',{district:'stolczyn',minutes:15});assert(!('cans' in t.data.job));assert(!('xp' in t.data.job));assert.equal(job.reward_cans,15);assert.equal(job.reward_xp,3);assert.equal(t.data.player.cash,42);
 assert.equal((await call('GET','/api/me')).data.job.minutes,15);
 assert.equal((await call('POST','/api/collection/start',{district:'skolwin',minutes:5})).status,400);
 assert.equal((await call('POST','/api/districts/travel',{district:'skolwin'})).status,400);
 assert.equal((await call('POST','/api/collection/claim')).status,400);
 job.ends_at=new Date(Date.now()-1000);
 t=await call('POST','/api/collection/claim');assert.equal(t.data.player.cans,18);assert.equal(t.data.player.xp,7);
 assert.equal((await call('POST','/api/collection/claim')).status,400);
 assert.equal((await call('POST','/api/cans/sell',{quantity:19})).status,400);
 assert.equal((await call('POST','/api/cans/sell',{quantity:-1})).status,400);
 const quote=(await call('GET','/api/market')).data;
 assert(quote.priceCents>=3&&quote.priceCents<=20);assert.equal(quote.history.length,12);
 assert.equal((await call('GET','/api/market')).data.priceCents,quote.priceCents);
 assert.equal((await call('POST','/api/cans/sell',{quantity:18,district:"stolczyn",tick:quote.tick-1})).status,409);
 t=await call('POST','/api/cans/sell',{quantity:18,district:"stolczyn",tick:quote.tick});assert.equal(t.data.player.cashCents,4200+18*quote.priceCents);assert.equal(t.data.player.cans,0);
 row.xp=0;row.energy=100;
 assert(list.data.districts.every(d=>d.minLevel===1&&Object.keys(d.routes).length===13));
 assert.equal((await call('POST','/api/districts/travel',{district:'warszewo'})).status,400);
 assert.equal((await call('POST','/api/districts/travel',{district:'warszewo',mode:'fake'})).status,400);
 let travel=await call('POST','/api/districts/travel',{district:'warszewo',mode:'free'});assert.equal(travel.status,200);assert.equal(travel.data.player.journey.destination.id,'warszewo');assert.equal(travel.data.player.district.id,'stolczyn');assert(!('caught' in travel.data.player.journey));
 assert.equal((await call('POST','/api/districts/travel',{district:'dabie',mode:'ticket'})).status,400);
 assert.equal((await call('POST','/api/collection/start',{district:'stolczyn',minutes:1})).status,400);
 assert.equal((await call('POST','/api/action/:type',{district:'warszewo'})).status,400);
 row.travel_ends_at=new Date(Date.now()-1000);
 t=await call('GET','/api/me');assert.equal(t.data.player.district.id,'warszewo');assert.equal(t.data.player.journey,null);
 row.xp=4500;
 t=await call('POST','/api/collection/start',{district:'warszewo',minutes:720});assert(!('cans' in t.data.job));assert.equal(job.reward_cans,4320);assert.equal(t.data.player.district.id,'warszewo');
 t=await call('POST','/api/collection/cancel');assert.equal(t.data.job,null);assert.equal(t.data.player.cans,0);
 assert(queries[0].includes("CREATE TABLE IF NOT EXISTS collection_jobs"));
 const catalog=(await call('GET','/api/pets')).data.pets;assert.equal(catalog.length,16);
 assert.equal((await call('GET','/api/pets',{},{})).status,401);
 row.xp=0; row.cash=25;row.cleanliness=100;row.cash_grosze=0;row.district='stolczyn';
 assert.equal((await call('POST','/api/pets/buy',{id:'cat'})).status,400);
 assert.equal((await call('POST','/api/pets/buy',{id:'not-a-pet'})).status,400);
 assert.equal((await call('POST','/api/pets/activate',{id:'dog'})).status,400);
 let pet=await call('POST','/api/pets/buy',{id:'roach'});assert.equal(pet.status,200);assert.equal(pet.data.player.cashCents,2495);assert.equal(pet.data.player.pet.id,'roach');
 assert.equal((await call('POST','/api/pets/buy',{id:'roach'})).status,400);
 pet=await call('POST','/api/pets/buy',{id:'goldfish'});assert.equal(pet.data.player.cashCents,2315);assert.equal(pet.data.player.ownedPets.length,2);
 assert.equal((await call('GET','/api/me')).data.player.pet.id,'goldfish');
 const beg=await call('POST','/api/action/:type',{district:'stolczyn'});assert.equal(beg.data.player.cashCents,2570);assert.equal(beg.data.player.xp,5);assert.match(beg.data.message,/2,55/);
 pet=await call('POST','/api/pets/activate',{id:'roach'});assert.equal(pet.data.player.pet.id,'roach');assert.equal(pet.data.player.cashCents,2570);
 row.xp=3000;assert.equal((await call('POST','/api/pets/buy',{id:'crocodile'})).status,400);
 assert(queries[0].includes("owned_pets TEXT[]"));
 const melinaCatalog=(await call('GET','/api/melina')).data;assert.equal(melinaCatalog.items.length,20);assert.equal(melinaCatalog.slots.length,4);
 assert.equal((await call('GET','/api/melina',{},{})).status,401);
 row={...row,cash:25,cash_grosze:0,xp:0,cleanliness:100,pet_key:'roach',melina_owned:[],melina_equipped:[],district:'stolczyn',cans:0,energy:100};
 assert.equal((await call('POST','/api/melina/buy',{id:'mattress'})).status,400);
 assert.equal((await call('POST','/api/melina/buy',{id:'unknown'})).status,400);
 assert.equal((await call('POST','/api/melina/buy',{id:'sack'},{})).status,401);
 assert.equal((await call('POST','/api/melina/equip',{id:'cart'})).status,400);
 for(const id of ['cardboard','mat','crate','sack']){const r=await call('POST','/api/melina/buy',{id});assert.equal(r.status,200)}
 let m=(await call('GET','/api/me')).data.player;
 assert.equal(m.cashCents,1250);assert.equal(m.melina.items.length,4);assert.equal(m.melina.owned.length,4);assert.equal(m.melina.collectionBonus,4);assert.equal(m.melina.donationBonus,2);
 assert.equal((await call('POST','/api/melina/buy',{id:'sack'})).status,400);
 const d=await call('POST','/api/action/:type',{district:'stolczyn'});assert.equal(d.data.player.cashCents,1505);assert.match(d.data.message,/2,55/);
 row.xp=100;row.cash=40;row.cash_grosze=0;
 m=(await call('POST','/api/melina/buy',{id:'mattress'})).data.player;assert.equal(m.cashCents,2600);assert.equal(m.melina.items.length,4);assert.equal(m.melina.owned.length,5);assert.equal(m.melina.collectionBonus,6);assert.equal(m.melina.donationBonus,3);assert(!m.melina.items.some(x=>x.id==='cardboard'));
 let collection=await call('POST','/api/collection/start',{district:'stolczyn',minutes:100});assert(!('cans' in collection.data.job));assert(!('xp' in collection.data.job));assert.equal(job.reward_cans,106);
 m=(await call('POST','/api/melina/equip',{id:'cardboard'})).data.player;assert.equal(m.melina.collectionBonus,4);assert.equal(m.cashCents,2600);
 m=(await call('POST','/api/melina/remove',{id:'sack'})).data.player;assert.equal(m.melina.collectionBonus,1);assert.equal(m.melina.owned.length,5);
 assert(!('cans' in (await call('GET','/api/collection')).data.job));assert(!('xp' in (await call('GET','/api/me')).data.job));assert.equal(job.reward_cans,106);
 job.ends_at=new Date(Date.now()-1000);
 assert(!('cans' in (await call('GET','/api/me')).data.job));const claimed=await call('POST','/api/collection/claim');assert.equal(claimed.data.player.cans,106);assert.equal(claimed.data.reward.cans,106);assert.equal((await call('POST','/api/collection/claim')).status,400);
 m=(await call('POST','/api/melina/equip',{id:'sack'})).data.player;assert.equal(m.melina.collectionBonus,4);
 row.xp=999;assert.equal((await call('POST','/api/melina/buy',{id:'cart'})).status,400);
 assert(queries[0].includes("melina_owned TEXT[]"));
 sampleRandom=true;
 const distribution=vm.runInContext(`(()=>{const base={},d=DISTRICTS[0],high=DISTRICTS.find(x=>x.tier===6);return {cans:Array.from({length:3000},()=>collectionCans(100,d,base)),donation:Array.from({length:3000},()=>donationCents(d,base)),short:Array.from({length:1000},()=>collectionCans(1,d,base)),higher:Array.from({length:1000},()=>collectionCans(100,high,base)),bonus:Array.from({length:1000},()=>collectionCans(100,d,{melina_owned:["sack"],melina_equipped:["sack"]})),xp:Array.from({length:1000},()=>collectionXP(100,d))}})()`,context);
 const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
 assert(distribution.cans.every(n=>n>=70&&n<=130));assert(new Set(distribution.cans).size>30);assert(Math.abs(mean(distribution.cans)-100)<2);
 assert(distribution.donation.every(n=>n>=175&&n<=325));assert(new Set(distribution.donation).size>70);assert(Math.abs(mean(distribution.donation)-250)<4);
 assert(new Set(distribution.short).size>1);assert(distribution.short.every(n=>n>=0&&n<=2));
 assert(mean(distribution.higher)>mean(distribution.cans)*5);assert(mean(distribution.bonus)>mean(distribution.cans));
 assert(distribution.xp.every(n=>n>=17&&n<=23));assert(new Set(distribution.xp).size>1);
 sampleRandom=false;
 const powerChecks=vm.runInContext(`(()=>{
 const t=Date.parse("2026-12-19T06:00:00Z");
 const p={energy:10,power_updated_at:new Date(t-3600000),power_day:dailyPeriod(t)-1};
 const before=powerState(p,t-1),after=powerState(p,t),again=powerState({...p,energy:after.energy,power_updated_at:new Date(after.anchor),power_day:after.day},t+1000);
 const max={melina_level:4,melina_owned:["cot","carpet","table","cart"],melina_equipped:["cot","carpet","table","cart"],energy:490,power_updated_at:new Date(t-86400000),power_day:dailyPeriod(t)-1};
 return {before:before.energy,after:after.energy,again:again.energy,max:powerState(max,t),empty:melinaOf({}),dst:dailyPeriod(Date.parse("2026-03-29T05:00:00Z"))-dailyPeriod(Date.parse("2026-03-29T04:59:59Z")),pre:powerState({energy:10,power_updated_at:new Date(t-1)},t-1).energy};
 })()`,context);
 assert.equal(powerChecks.before,10);assert.equal(powerChecks.after,17);assert.equal(powerChecks.again,17);assert.equal(powerChecks.max.energy,500);assert.equal(powerChecks.max.powerMax,500);assert.equal(powerChecks.max.comfort,32);assert.equal(powerChecks.empty.comfort,4);assert.equal(powerChecks.dst,1);assert.equal(powerChecks.pre,10);
 row={...row,cash:1000,cash_grosze:0,energy:100,skill_eagle:0,skill_wise:0,training_skill:null,training_ends_at:null,district:"stolczyn"};
 let sk=await call('GET','/api/skills');assert.equal(sk.data.catalog[0].levels.length,20);assert.equal(sk.data.catalog[0].levels[19].priceCents,400000);assert.equal(sk.data.catalog[0].levels[19].bonus,100);
 assert.equal((await call('POST','/api/skills/start',{id:'fake'})).status,400);
 assert.equal((await call('POST','/api/skills/start',{id:'eagle'},{})).status,401);
 let train=await call('POST','/api/skills/start',{id:'eagle'});assert.equal(train.status,200);assert.equal(train.data.player.cashCents,98500);assert.equal(train.data.player.skills.levels.eagle,0);assert.equal(train.data.player.skills.training.id,'eagle');
 assert.equal((await call('POST','/api/skills/start',{id:'wise'})).status,400);
 row.training_ends_at=new Date(Date.now()-1000);
 sk=await call('GET','/api/me');assert.equal(sk.data.player.skills.levels.eagle,1);assert.equal(sk.data.player.skills.training,null);
 assert.equal((await call('GET','/api/me')).data.player.skills.levels.eagle,1);
 assert.equal(vm.runInContext('collectionCans(100,DISTRICTS[0],{skill_eagle:1})',context),105);
 assert.equal((await call('GET','/api/market')).data.districtPrices,undefined);
 train=await call('POST','/api/skills/start',{id:'wise'});assert.equal(train.data.player.cashCents,68500);
 row.training_ends_at=new Date(Date.now()-1000);let q2=await call('GET','/api/market');assert.equal(q2.data.districtPrices.length,14);
 assert.equal(q2.data.districtPrices.find(d=>d.id==="stolczyn").priceCents,q2.data.priceCents);
 assert.equal((await call('POST','/api/skills/start',{id:'wise'})).status,400);
 row.energy=0;assert.equal((await call('POST','/api/collection/start',{district:'stolczyn',minutes:1})).status,400);
 row.energy=100;let route=await call('POST','/api/collection/start',{district:'stolczyn',minutes:30});assert.equal(route.status,200);assert.equal(route.data.player.energy,98);await call('POST','/api/collection/cancel');
 assert.equal((await call('GET','/api/me')).data.player.energy,98);
 // New hideout progression and expanded skills.
 row={...row,melina_level:1,xp:45000,cash:200000,cash_grosze:0,energy:100,cleanliness:100,skill_contacts:0,skill_focus:0,skill_resourceful:0};
 let houses=await call('GET','/api/melina');assert.equal(houses.data.homes.length,4);assert.equal(houses.data.homes[0].name,"Opuszczona fabryka");
 assert.equal((await call('POST','/api/melina/upgrade',{id:3})).status,400);
 assert.equal((await call('POST','/api/melina/upgrade',{id:2})).status,400);
 let contact=await call('POST','/api/skills/start',{id:'contacts'});assert.equal(contact.status,200);row.training_ends_at=new Date(Date.now()-1000);
 assert.equal((await call('GET','/api/me')).data.player.skills.levels.contacts,1);row.skill_contacts=3;
 let upgrade=await call('POST','/api/melina/upgrade',{id:2});assert.equal(upgrade.status,200);assert.equal(upgrade.data.player.melina.home.level,2);assert.equal(upgrade.data.player.cashCents,19848000);
 assert.equal(upgrade.data.player.melina.owned.length,row.melina_owned.length);
 assert.equal((await call('POST','/api/melina/upgrade',{id:2})).status,400);
 row.skill_contacts=8;row.xp=200;assert.equal((await call('POST','/api/melina/upgrade',{id:3})).status,400);
 row.xp=45000;upgrade=await call('POST','/api/melina/upgrade',{id:3});assert.equal(upgrade.status,200);assert.equal(upgrade.data.player.melina.home.level,3);
 row.skill_contacts=15;upgrade=await call('POST','/api/melina/upgrade',{id:4});assert.equal(upgrade.status,200);assert.equal(upgrade.data.player.melina.home.level,4);assert.equal(upgrade.data.player.cashCents,5648000);
 assert.equal((await call('POST','/api/melina/upgrade',{id:4})).status,400);
 row.skill_focus=2;const start=Date.now();let learn=await call('POST','/api/skills/start',{id:'resourceful'});assert.equal(learn.status,200);assert(Date.parse(learn.data.player.skills.training.endsAt)-start>=270000&&Date.parse(learn.data.player.skills.training.endsAt)-start<272000);
 row.training_ends_at=new Date(Date.now()-1000);assert.equal((await call('GET','/api/me')).data.player.skills.levels.resourceful,1);
 assert.equal(vm.runInContext('donationCents(DISTRICTS[0],{cleanliness:0})',context),200);
 assert.equal(vm.runInContext('donationCents(DISTRICTS[0],{skill_resourceful:10})',context),325);
 row.cleanliness=50;row.energy=100;
 const wash=await call('POST','/api/melina/wash',{});assert.equal(wash.status,200);assert.equal(wash.data.player.cleanliness,100);assert.equal(wash.data.player.energy,97);
 assert.equal((await call('POST','/api/melina/wash',{})).status,400);
 const dirty=await call('POST','/api/collection/start',{district:'stolczyn',minutes:60});assert.equal(dirty.status,200);assert.equal(dirty.data.player.cleanliness,98);assert.equal((await call('POST','/api/melina/wash',{})).status,400);await call('POST','/api/collection/cancel');
 console.log('PASS: four sequential homes, XP/cash/contact gates, retained equipment, new skill training, focus time, donation bonus and hygiene');
 // New combat, gear, stash, gang treasury, achievements and street events.
 row={...row,xp:500,cash:500,cash_grosze:0,energy:100,stash_cents:0,skill_attack:0,skill_defense:0,pvp_enabled:false,pvp_wins:0,pvp_losses:0,last_fight_at:null,last_targeted_at:null,last_street_event:null,district:"stolczyn",training_skill:null,training_ends_at:null,claimed_achievements:[]};
 assert.equal((await call('POST','/api/shop/buy',{key:"plank"})).status,410);
 assert.equal((await call('POST','/api/inventory/equip',{key:"bat"})).status,410);
 assert.equal((await call('GET','/api/shop')).data.items.length,0);
 row.equipped_attack="plank";assert.equal((await call('GET','/api/me')).data.player.gear.length,0);
 let st=await call('POST','/api/stash',{action:"deposit",amountCents:10000});assert.equal(st.data.player.stashCents,10000);assert.equal(st.data.player.cashCents,40000);
 assert.equal((await call('POST','/api/stash',{action:"withdraw",amountCents:10001})).status,400);
 st=await call('POST','/api/stash',{action:"withdraw",amountCents:5000});assert.equal(st.data.player.cashCents,45000);assert.equal(st.data.player.stashCents,5000);
 assert.equal((await call('POST','/api/pvp/toggle',{enabled:true})).status,200);
 opponent={...row,id:2,username:"rywal",cash:100,cash_grosze:0,stash_cents:12345,energy:100,pvp_enabled:true,pvp_wins:0,pvp_losses:0,last_fight_at:null,last_targeted_at:null,equipped_attack:null,equipped_defense:null,pet_key:null};
 assert.equal((await call('POST','/api/pvp/fight',{id:1})).status,400);
 let fight=await call('POST','/api/pvp/fight',{id:2});assert.equal(fight.status,200);assert.equal(fight.data.player.energy,90);assert.equal(fight.data.player.pvp.wins+fight.data.player.pvp.losses,1);assert.equal(opponent.stash_cents,12345);assert.equal(row.stash_cents,5000);assert(fight.data.lootCents<=500);
 assert.equal((await call('POST','/api/pvp/fight',{id:2})).status,400);
 const pre=vm.runInContext('combatStats({skill_attack:3,skill_defense:2,equipped_attack:"plank"})',context);assert.equal(pre.attack,11);assert.equal(pre.defense,9);
 let ev=await call('POST','/api/events/search');assert.equal(ev.status,200);assert.equal(ev.data.player.energy,86);assert.equal((await call('POST','/api/events/search')).status,400);
 achMetrics.collected=100;let badge=await call('POST','/api/achievements/claim',{id:"first-cans"});assert.equal(badge.status,200);assert.equal((await call('POST','/api/achievements/claim',{id:"first-cans"})).status,400);
 assert.equal((await call('POST','/api/achievements/claim',{id:"can-king"})).status,400);
 gang={id:1,name:"Banda test",role:"leader",level:1,treasury_cents:0,rivalry_points:0};
 assert.equal((await call('POST','/api/gangs/upgrade')).status,400);
 let donation=await call('POST','/api/gangs/contribute',{amountCents:10000});assert.equal(donation.status,200);assert.equal(gang.treasury_cents,10000);
 assert.equal((await call('POST','/api/gangs/upgrade')).status,200);assert.equal(gang.level,2);assert.equal(gang.treasury_cents,0);
 console.log('PASS: closed gear shop, preserved legacy inventory fields, disabled gear effects, stash transfers, two-player battle + cooldown + protected stash, random street event cooldown, reward claim once, gang treasury and level');
 console.log('PASS: offline MP, Warsaw 07:00 incl DST, daily once, max 500, comfort, training cost/timing/one at a time, skill effects, hidden remote rates and timed route MP cost');
 console.log('PASS: 10,000 random samples, bounded triangular distribution, short routes variable, district and furnishing bonuses, hidden rewards until collection');
 console.log('PASS: 20 furnishings, four slots, free switch/remove, ownership persistence, actual can and donation bonuses, reward snapshot, fund and XP validation');
 console.log('PASS: 16 pets, auth, ownership, cash in grosze, XP gates, activation, real donation bonus, insufficient funds, duplicate check');
 row={...row,cash:1000,cash_grosze:0,xp:500,energy:100,work_key:null,pet_trip_key:null,pet_key:"roach",pet_walks:{},beg_spot:1};
 let career=await call('GET','/api/career');assert.equal(career.status,200);assert.equal(career.data.spots.length,6);assert.equal(career.data.work.length,7);assert.equal(career.data.tasks.length,10);
 assert.equal((await call('POST','/api/beg-spot/buy',{id:3})).status,400);
 let spot=await call('POST','/api/beg-spot/buy',{id:2});assert.equal(spot.status,200);assert.equal(spot.data.player.begSpot.bonus,6);assert.equal(spot.data.player.cashCents,82000);
 assert.equal((await call('POST','/api/beg-spot/buy',{id:2})).status,400);
 let work=await call('POST','/api/work/start',{id:'papers'});assert.equal(work.status,200);assert.equal(work.data.player.energy,97);assert.equal(work.data.player.work.id,'papers');assert(!('reward' in work.data.player.work));
 assert.equal((await call('POST','/api/work/start',{id:'stairs'})).status,400);
 assert.equal((await call('POST','/api/collection/start',{district:'stolczyn',minutes:60})).status,400);
 assert.equal((await call('POST','/api/work/claim')).status,400);
 row.work_ends_at=new Date(Date.now()-1000);
 work=await call('POST','/api/work/claim');assert.equal(work.status,200);assert.equal(work.data.player.cashCents,82420);assert.equal(work.data.player.xp,510);assert.equal(work.data.player.work,null);
 assert.equal((await call('POST','/api/work/claim')).status,400);
 let trip=await call('POST','/api/pets/trip/start');assert.equal(trip.status,200);assert.equal(trip.data.player.petTrip.id,'roach');
 assert.equal((await call('POST','/api/pets/trip/claim')).status,400);row.pet_trip_ends_at=new Date(Date.now()-1000);trip=await call('POST','/api/pets/trip/claim');assert.equal(trip.status,200);assert.equal(trip.data.player.petRank,2);assert.equal(trip.data.player.petWalks.roach,1);
 assert.equal((await call('POST','/api/pets/trip/claim')).status,400);
 let task=await call('POST','/api/tasks/claim',{id:'daily-cans',cycle:'day:2026-12-19'});assert.equal(task.status,200);assert.equal((await call('POST','/api/tasks/claim',{id:'daily-cans',cycle:'day:2026-12-19'})).status,400);
 assert.equal((await call('POST','/api/tasks/claim',{id:'daily-cans-big',cycle:'day:2026-12-19'})).status,400);
 taskMetrics.day='2026-12-20';assert.equal((await call('POST','/api/tasks/claim',{id:'daily-cans',cycle:'day:2026-12-19'})).status,400);
 assert.equal((await call('POST','/api/tasks/claim',{id:'daily-cans',cycle:'day:2026-12-20'})).status,200);
 console.log('PASS: 6 spots, 7 timed jobs, persisted hidden reward, disallow simultaneous collecting, pet walk rank, daily/weekly tasks, date rollover and repeated claim prevention');
 row={...row,cash:40,cash_grosze:0,xp:0,energy:100,district:"stolczyn",work_key:null,travel_destination:null};
 const travelRoutes=list.data.districts.find(d=>d.id==="stolczyn").routes;assert(travelRoutes.skolwin.minutes<travelRoutes.bukowe.minutes);
 travel=await call('POST','/api/districts/travel',{district:"bukowe",mode:"ticket"});assert.equal(travel.status,200);assert.equal(travel.data.player.cashCents,4000-travelRoutes.bukowe.fareCents);assert.equal(row.travel_caught,false);
 row.travel_ends_at=new Date(Date.now()-1000);await call('GET','/api/me');
 travel=await call('POST','/api/districts/travel',{district:"stolczyn",mode:"free"});assert.equal(travel.status,200);row.travel_caught=true;row.travel_ends_at=new Date(Date.now()-1000);
 const oldCash=row.cash*100+row.cash_grosze;
 let arrival=await call('GET','/api/me');assert.equal(arrival.data.player.cashCents,oldCash-1500);assert.equal(arrival.data.player.energy,95);assert.match(arrival.data.player.travelNote,/Kanar/);
 assert.equal((await call('GET','/api/me')).data.player.cashCents,oldCash-1500);
 sampleRandom=true;const observed=vm.runInContext('Array.from({length:20000},()=>caughtOnTravel("free")).filter(Boolean).length',context);sampleRandom=false;assert(observed>850&&observed<1150);assert.equal(vm.runInContext('caughtOnTravel("ticket")',context),false);
 assert.equal((await call('GET','/api/chat',{},{})).status,401);
 assert.equal((await call('POST','/api/chat',{message:""})).status,400);
 assert.equal((await call('POST','/api/chat',{message:"a".repeat(301)})).status,400);
 assert.equal((await call('POST','/api/chat',{message:"  Siema <b>  "})).status,200);
 assert.equal((await call('GET','/api/chat')).data.messages[0].body,"Siema <b>");
 assert.equal((await call('POST','/api/chat',{message:"drugi"})).status,429);
 console.log('PASS: all 14 from XP 0, distance-based tickets, persisted travel, remote action block, 5% control sample, fine applied once, chat authentication/length/rate');
 row.last_mail_at=null;row.last_invite_at=null;
 assert.equal((await call('GET','/api/mail',{},{})).status,401);
 assert.equal((await call('POST','/api/mail/send',{username:'test',message:'hi'})).status,400);
 assert.equal((await call('POST','/api/mail/send',{username:'rywal',message:'a'.repeat(1001)})).status,400);
 assert.equal((await call('POST','/api/mail/send',{username:'rywal',message:'Prywatnie <b>'})).status,200);
 assert.equal((await call('POST','/api/mail/send',{username:'rywal',message:'spam'})).status,429);
 let thread=await call('POST','/api/mail/thread',{peerId:'2'});assert.equal(thread.data.messages[0].body,'Prywatnie <b>');assert.equal(thread.data.messages[0].outgoing,true);assert.equal(mailRows[0].read_at,null);
 thread=await call('POST','/api/mail/thread',{peerId:'1'},{playerId:2});assert.equal(thread.data.messages[0].outgoing,false);assert(mailRows[0].read_at);
 assert.equal((await call('POST','/api/gangs/invite',{username:'test'})).status,400);
 assert.equal((await call('POST','/api/gangs/invite',{username:'rywal'})).status,200);
 row.last_invite_at=null;assert.equal((await call('POST','/api/gangs/invite',{username:'rywal'})).status,400);
 assert.equal((await call('POST','/api/gangs/invite/respond',{id:'1',accept:true})).status,404);
 assert.equal((await call('POST','/api/gangs/invite/respond',{id:'1',accept:true},{playerId:2})).status,200);
 assert.equal((await call('POST','/api/gangs/invite/respond',{id:'1',accept:true},{playerId:2})).status,404);
 console.log('PASS: direct mail auth, plaintext, sender and recipient access, unread state, rate limit, invite duplicate prevention and recipient-only acceptance');
 const weather=vm.runInContext('Array.from({length:120},(_,i)=>realWeatherAt(i*3600000))',context);assert(weather.every(w=>w.bonus>=-15&&w.bonus<=15));assert.equal(new Set(weather.map(w=>w.id)).size,6);
 row.cash=10;row.cash_grosze=0;row.energy=100;
 const paid=await call('POST','/api/collection/start',{district:'stolczyn',minutes:60,rentCart:true});assert.equal(paid.status,200);assert.equal(paid.data.player.cashCents,950);assert(!('reward_cans' in paid.data.job));await call('POST','/api/collection/cancel');
 row.cash=0;row.cash_grosze=0;assert.equal((await call('POST','/api/collection/start',{district:'stolczyn',minutes:60,rentCart:true})).status,400);
 console.log('PASS: weather bounds and variety, rental prorated and insufficient funds rejected');
 {
 row={...row,cash:1000,cash_grosze:0,xp:500,energy:100,training_skill:null,training_ends_at:null,skill_wise:0,beg_container:1};
 assert.equal((await call('POST','/api/skills/focus')).status,400);
 let train=await call('POST','/api/skills/start',{id:'wise'});assert.equal(train.status,200);assert.equal(train.data.player.cashCents,70000);
 let beforeEnds=Date.parse(train.data.player.skills.training.endsAt);
 let focus=await call('POST','/api/skills/focus');assert.equal(focus.status,200);assert.equal(focus.data.player.energy,95);assert(Date.parse(focus.data.player.skills.training.endsAt)<beforeEnds);assert.equal(focus.data.player.skills.training.focused,true);
 assert.equal((await call('POST','/api/skills/focus')).status,400);
 let cancel=await call('POST','/api/skills/cancel');assert.equal(cancel.status,200);assert.equal(cancel.data.player.cashCents,94000);assert.equal(cancel.data.player.skills.training,null);
 assert.equal((await call('POST','/api/skills/cancel')).status,400);
 assert.equal((await call('POST','/api/beg-container/buy',{id:3})).status,400);
 let cup=await call('POST','/api/beg-container/buy',{id:2});assert.equal(cup.status,200);assert.equal(cup.data.player.begContainer.bonus,5);assert.equal(cup.data.player.cashCents,91000);
 assert.equal((await call('POST','/api/beg-container/buy',{id:2})).status,400);
 assert.equal((await call('POST','/api/beg-container/buy',{id:3})).status,400);
 assert(vm.runInContext('totalDonationBonus({beg_container:4})>totalDonationBonus({beg_container:1})',context));
 console.log('PASS: training focus once, refund 80%, repeat rejection, sequential donation accessories and real bonus');
 }
 {
 row={...row,cleanliness:30,last_free_wash_at:null,energy:0,cash:10,cash_grosze:0,work_key:null,travel_destination:null};
 let free=await call('POST','/api/melina/wash',{mode:'free'});assert.equal(free.status,200);assert.equal(free.data.player.cleanliness,55);assert.equal(free.data.player.energy,0);assert.equal(free.data.player.cashCents,1000);assert(free.data.player.freeWashNextAt>Date.now());
 assert.equal((await call('POST','/api/melina/wash',{mode:'free'})).status,429);
 row.last_free_wash_at=new Date(Date.now()-1800001);free=await call('POST','/api/melina/wash',{mode:'free'});assert.equal(free.data.player.cleanliness,80);
 let paid=await call('POST','/api/melina/wash',{mode:'paid'});assert.equal(paid.status,200);assert.equal(paid.data.player.cleanliness,100);assert.equal(paid.data.player.cashCents,700);assert.equal(paid.data.player.energy,0);
 assert.equal((await call('POST','/api/melina/wash',{mode:'paid'})).status,400);
 row.cleanliness=20;row.cash=0;assert.equal((await call('POST','/api/melina/wash',{mode:'paid'})).status,400);
 assert.equal((await call('POST','/api/melina/wash',{mode:'fake'})).status,400);
 row.work_key='papers';assert.equal((await call('POST','/api/melina/wash',{mode:'free'})).status,400);row.work_key=null;
 console.log('PASS: hygiene free with zero MP, cooldown, paid exact cost, cap 100%, blocked during work, invalid mode rejection');
 }
 console.log('PASS: all 14 districts; level/interval/auth validation; persisted job; early/duplicate claim rejected; travel blocked; cash correct; higher district yields 6x; cancellation safe');
})().catch(e=>{console.error(e);process.exit(1)});
