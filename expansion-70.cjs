'use strict';
const {dayKey}=require('./expansion-48.cjs');
const {createHash}=require('node:crypto');
const shift=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const periods=now=>{const day=dayKey(now),dow=new Date(day+'T12:00:00Z').getUTCDay();return {day,week:shift(day,-((dow+6)%7)),month:day.slice(0,7)+'-01',start:shift(day,-30)}};
const types={collection:'Zbieranie puszek',street_event:'Wydarzenie uliczne',can_sale_cents:'Sprzedaż puszek',beg_cents:'Datki',music_cents:'Muzyka',lombard_sale_cents:'Lombard',work:'Fucha',risk_gain_cents:'Ryzykowna akcja — zysk',risk_loss_cents:'Ryzykowna akcja — strata',pet_trip:'Spacer ze zwierzakiem',travel70:'Podróż',skill_training70:'Szkolenie',pet_training70:'Trening zwierzaka',bank_deposit65:'Wpłata do banku',bank_withdraw65:'Wypłata z banku',equipment55_cents:'Wyposażenie',market55_sale_cents:'Sprzedaż na targu',market55_buy_cents:'Zakup na targu',city55_cents:'Usługi miejskie',black_market65:'Zakup na czarnym rynku',reward65:'Nagroda'};
const income=['can_sale_cents','beg_cents','music_cents','lombard_sale_cents','risk_gain_cents','market55_sale_cents','reward65'];
const expenses=['risk_loss_cents','equipment55_cents','market55_buy_cents','city55_cents','black_market65'];
const active=['collection','street_event','work','pet_trip','travel70','skill_training70','pet_training70','beg_cents'];
const currency=[...income,...expenses,'bank_deposit65','bank_withdraw65'];
const num=x=>Math.max(0,Number(x)||0);
const total=(rows,type,field='amount')=>rows.filter(r=>r.event_type===type).reduce((a,r)=>a+num(r[field]),0);
const titles=[{id:'north',name:'Włóczęga północy',target:3},{id:'walker',name:'Znawca ulic',target:7},{id:'explorer',name:'Szczeciński globtroter',target:14},{id:'city',name:'Legenda Szczecina',target:21}];
const daily=[
 ['cans','Zbierz puszki', 'collection','amount',60],
 ['events','Rozejrzyj się po mieście','street_event','n',1],
 ['trips','Odwiedź inną dzielnicę','travel70','n',1],
 ['earn','Zbierz datki','beg_cents','n',1],
 ['work','Ukończ fuchę','work','n',1],
 ['sell','Sprzedaj puszki','can_sale_cents','n',1]
];
const weekly=[
 ['cans','Zbierz puszki','collection','amount',450],
 ['events','Uliczne spotkania','street_event','n',5],
 ['trips','Podróżuj po mieście','travel70','n',5],
 ['earn','Zbieraj datki','beg_cents','n',5],
 ['work','Ukończ fuchy','work','n',3],
 ['sell','Sprzedaj puszki','can_sale_cents','n',3]
];
function rotate(list,cycle){const n=createHash('sha256').update(cycle).digest()[0]%list.length;return [0,1,2].map(i=>list[(i+n)%list.length])}
function progress(rows,p,claims,visited,now){
 const cycle=periods(now),dayRows=rows.filter(r=>r.day===cycle.day),weekRows=rows.filter(r=>r.day>=cycle.week);
 const make=(defs,key,subset)=>rotate(defs,cycle[key]).map(([id,name,type,field,target])=>({id:key+':'+id,name,cycle:cycle[key],target,value:total(subset,type,field),claimed:claims.has(key+':'+id+'|'+cycle[key])}));
 const routeCount=new Set(dayRows.filter(r=>r.event_type==='collection'&&r.district&&num(r.amount)>=15).map(r=>r.district)).size;
 const days=[...new Set(rows.filter(r=>active.includes(r.event_type)).map(r=>r.day))].sort();
 const activeDays=days.filter(d=>d>=cycle.month).length;
 let streak=0,streakDay=days.includes(cycle.day)?cycle.day:shift(cycle.day,-1);
 while(days.includes(streakDay)){streak++;streakDay=shift(streakDay,-1)}
 const quests=[...make(daily,'day',dayRows),...make(weekly,'week',weekRows),{id:'day:route',name:'Zbierz po 15 puszek w 3 dzielnicach',cycle:cycle.day,target:3,value:routeCount,claimed:claims.has('day:route|'+cycle.day)},...[3,7,14,21].map(target=>({id:'month:'+target,name:'Aktywne dni w miesiącu',cycle:cycle.month,target,value:activeDays,claimed:claims.has('month:'+target+'|'+cycle.month)}))];
 const ledger=Object.fromEntries(['7','30'].map(n=>{const window=rows.filter(r=>r.day>=shift(cycle.day,1-Number(n)));return [n,{income:income.map(type=>({type,label:types[type],amount:total(window,type)})),expenses:expenses.map(type=>({type,label:types[type],amount:total(window,type)})),cans:total(window,'collection'),activities:window.filter(r=>active.includes(r.event_type)).reduce((a,r)=>a+num(r.n),0),days:days.filter(d=>d>=shift(cycle.day,1-Number(n))).length}]}));
 return {cycle,quests,points:num(p.journal_points70),activeDays,streak,visited,titles:titles.map(t=>({...t,unlocked:visited.length>=t.target})),title:p.journal_title70||'',favorites:p.journal_favorites70||[],goals:{cans:num(p.journal_cans70)||100,savings:num(p.journal_savings70)||50000,today:total(dayRows,'collection'),wallet:num(p.cash)*100+num(p.cash_grosze)+num(p.bank65)},ledger};
}
async function migrate(pool){await pool.query(`
 ALTER TABLE players ADD COLUMN IF NOT EXISTS journal_points70 INTEGER NOT NULL DEFAULT 0;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS journal_title70 TEXT NOT NULL DEFAULT '';
 ALTER TABLE players ADD COLUMN IF NOT EXISTS journal_favorites70 JSONB NOT NULL DEFAULT '[]';
 ALTER TABLE players ADD COLUMN IF NOT EXISTS journal_cans70 INTEGER NOT NULL DEFAULT 100;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS journal_savings70 INTEGER NOT NULL DEFAULT 50000;
 CREATE TABLE IF NOT EXISTS journal_claims70(player_id BIGINT REFERENCES players(id) ON DELETE CASCADE,key TEXT NOT NULL,cycle DATE NOT NULL,PRIMARY KEY(player_id,key,cycle));
 `)}
async function record(c,id,type,amount=1,details={},at=Date.now()){await c.query('INSERT INTO game_events(player_id,event_type,amount,details,created_at) VALUES($1,$2,$3,$4,$5)',[id,type,Math.min(2147483647,Math.floor(num(amount))),JSON.stringify(details),new Date(at)])}
function install({app,auth,withPlayer,GameError,pool,districtIds}){
 const valid=new Set(districtIds),err=(msg)=>{throw new GameError(msg)};
 async function state(c,p,now=Date.now()){
 const {start}=periods(now);
 const rows=(await c.query("SELECT to_char(created_at AT TIME ZONE 'Europe/Warsaw','YYYY-MM-DD') AS day,event_type,COUNT(*)::int AS n,SUM(amount)::bigint AS amount,COALESCE(details->>'district','') AS district FROM game_events WHERE player_id=$1 AND created_at>=($2::date::timestamp AT TIME ZONE 'Europe/Warsaw') AND created_at<=NOW() GROUP BY 1,2,5",[p.id,start])).rows;
 const visits=(await c.query("SELECT details->>'district' AS id, SUM(CASE WHEN event_type='collection' THEN amount ELSE 0 END)::bigint AS cans,COUNT(*) FILTER (WHERE event_type='travel70')::int AS trips,COUNT(*) FILTER (WHERE event_type='street_event')::int AS searches FROM game_events WHERE player_id=$1 AND event_type IN ('collection','street_event','travel70') GROUP BY 1",[p.id])).rows.filter(r=>valid.has(r.id));
 const seen=new Map(visits.map(v=>[v.id,{...v,cans:num(v.cans)}]));for(const id of ['stolczyn',p.district])if(valid.has(id)&&!seen.has(id))seen.set(id,{id,cans:0,trips:0,searches:0});
 const claims=new Set((await c.query("SELECT key,cycle::text AS cycle FROM journal_claims70 WHERE player_id=$1 AND cycle >= $2::date",[p.id,start])).rows.map(r=>r.key+'|'+r.cycle));
 return progress(rows,p,claims,[...seen.values()],now);
 }
 app.get('/api/70/journal',auth,(req,res)=>withPlayer(req,res,async(c,p)=>({journal:await state(c,p)})));
 app.post('/api/70/claim',auth,(req,res)=>withPlayer(req,res,async(c,p)=>{
 const s=await state(c,p),q=s.quests.find(x=>x.id===req.body?.id&&x.cycle===req.body?.cycle);
 if(!q||q.claimed||q.value<q.target)err('Wyzwanie nie jest gotowe do odebrania.');
 const ins=await c.query('INSERT INTO journal_claims70(player_id,key,cycle) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING key',[p.id,q.id,q.cycle]);if(!ins.rowCount)err('Nagroda już odebrana.');
 const points=q.id.startsWith('month:')?10:q.id.startsWith('week:')?5:1;
 await c.query('UPDATE players SET journal_points70=LEAST(2147483647,journal_points70::bigint+$1) WHERE id=$2',[points,p.id]);return {message:'Odebrano '+points+' pkt dziennika.'};
 }));
 app.post('/api/70/preferences',auth,(req,res)=>withPlayer(req,res,async(c,p)=>{
 const b=req.body||{};
 if(b.kind==='favorite'){if(!valid.has(b.id))err('Nieznana dzielnica.');const set=new Set(p.journal_favorites70||[]);if(set.has(b.id))set.delete(b.id);else set.add(b.id);await c.query('UPDATE players SET journal_favorites70=$1 WHERE id=$2',[JSON.stringify([...set]),p.id]);}
 else if(b.kind==='goals'){if(!Number.isSafeInteger(b.cans)||b.cans<10||b.cans>100000||!Number.isSafeInteger(b.savings)||b.savings<100||b.savings>2147483647)err('Nieprawidłowy cel.');await c.query('UPDATE players SET journal_cans70=$1,journal_savings70=$2 WHERE id=$3',[b.cans,b.savings,p.id]);}
 else if(b.kind==='title'){const s=await state(c,p);if(b.id!==''&&!s.titles.some(t=>t.id===b.id&&t.unlocked))err('Tytuł jeszcze niedostępny.');await c.query('UPDATE players SET journal_title70=$1 WHERE id=$2',[b.id,p.id]);}
 else err('Nieznane ustawienie.');
 return {message:'Zapisano.'};
 }));
 app.get('/api/70/history',auth,(req,res)=>withPlayer(req,res,async(c,p)=>{
 const filter=req.query.filter||'all',cursor=req.query.before||'9223372036854775807';if(!['all','income','expense','activity'].includes(filter)||!/^\d{1,19}$/.test(cursor)||BigInt(cursor)>9223372036854775807n)err('Nieprawidłowy filtr.');
 const allowed=filter==='income'?income:filter==='expense'?expenses:filter==='activity'?active:Object.keys(types);
 const r=(await c.query('SELECT id::text,event_type,amount,created_at,details->>\'district\' AS district FROM game_events WHERE player_id=$1 AND id<$2::bigint AND event_type=ANY($3::text[]) ORDER BY id DESC LIMIT 31',[p.id,cursor,allowed])).rows;
 const next=r.length>30?r[29].id:null;return {history:r.slice(0,30).map(x=>({...x,label:types[x.event_type],currency:currency.includes(x.event_type)})),next};
 }));
 app.get('/api/70/admin/metrics',auth,async(req,res,next)=>{try{
 if(!(await pool.query('SELECT 1 FROM admin_owner65 WHERE singleton AND player_id=$1',[req.session.playerId])).rowCount)return res.status(403).json({error:'Brak uprawnień.'});
 const r=await pool.query("SELECT COUNT(DISTINCT player_id) FILTER (WHERE created_at>NOW()-INTERVAL '24 hours')::int AS active24, COUNT(DISTINCT player_id)::int AS active7, COUNT(*) FILTER (WHERE event_type='collection')::int AS collections, COUNT(*) FILTER (WHERE event_type='travel70')::int AS trips, COUNT(*) FILTER (WHERE event_type='work')::int AS jobs, COUNT(*) FILTER (WHERE event_type='pet_trip')::int AS pets FROM game_events WHERE created_at>NOW()-INTERVAL '7 days'");
 const claims=await pool.query('SELECT COUNT(*)::int AS total FROM journal_claims70');res.json({...r.rows[0],claims:claims.rows[0].total});
 }catch(e){next(e)}});
}
module.exports={periods,progress,rotate,titles,types,record,migrate,install};
