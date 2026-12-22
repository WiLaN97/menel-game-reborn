const {randomBytes,createHmac,randomInt}=require("node:crypto");
const X=require("./expansion-56.cjs");
const {COLLECTIBLES}=require("./collectibles.cjs");
const {mergeSupplies}=require("./supplies.cjs");
const DAY=86400000;
async function migrate(pool){
 await pool.query(`
 ALTER TABLE players ADD COLUMN IF NOT EXISTS morale56 INTEGER NOT NULL DEFAULT 75;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS hospital56 TIMESTAMPTZ;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS insured56 TIMESTAMPTZ;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS rank56 INTEGER NOT NULL DEFAULT 0;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS email56 TEXT;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS recovery56 TEXT;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS referred56 BIGINT;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS referral_paid56 BOOLEAN NOT NULL DEFAULT FALSE;
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS assets56 JSONB NOT NULL DEFAULT '{}';
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS join_password56 TEXT;
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS description56 VARCHAR(500) NOT NULL DEFAULT '';
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS crest56 VARCHAR(8) NOT NULL DEFAULT '';
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS crest_color56 VARCHAR(12) NOT NULL DEFAULT 'gold';
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS mobilized56 TIMESTAMPTZ;
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS cohesion56 TIMESTAMPTZ;
 CREATE TABLE IF NOT EXISTS market_ticks56 (tick BIGINT PRIMARY KEY, adjustment INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS rank_days56 (day DATE PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS raffle56 (player_id BIGINT REFERENCES players(id) ON DELETE CASCADE, day DATE, prize INTEGER NOT NULL, PRIMARY KEY(player_id,day));
 ALTER TABLE raffle56 ADD COLUMN IF NOT EXISTS reward79 JSONB;
 CREATE TABLE IF NOT EXISTS visitor_gifts56 (recipient BIGINT REFERENCES players(id) ON DELETE CASCADE, day DATE, fingerprint TEXT, PRIMARY KEY(day,fingerprint));
 `);
}
function install({app,pool,auth,withPlayer,GameError,publicPlayer,wallet,bcrypt,gangOf,pendingDuel48,idEq,X48,WEAPONS,DISTRICTS,levelForXP,weatherAt,newsFor,requireStationary}){
 const day=()=>X48.dayKey(Date.now());
 const post=(path,fn)=>app.post(path,auth,async(req,res)=>withPlayer(req,res,(c,p)=>fn(c,p,req.body||{},req)));
 const get=(path,fn)=>app.get(path,auth,async(req,res)=>withPlayer(req,res,(c,p)=>fn(c,p,req)));
 const fail=m=>{throw new GameError(m)};
 const cash=async(c,p,delta)=>{const total=wallet(p)+delta;if(total<0||total>X48.CAP)fail("Nieprawidłowe saldo.");return (await c.query("UPDATE players SET cash=$1,cash_grosze=$2 WHERE id=$3 RETURNING *",[Math.floor(total/100),total%100,p.id])).rows[0]};
 const result=(p,message)=>({player:publicPlayer(p),message});
 const hash=v=>createHmac("sha256",process.env.SESSION_SECRET).update(v).digest("hex");
 const validId=v=>/^\d{1,15}$/.test(String(v));
 const isAdmin=g=>g&&["leader","deputy"].includes(g.role);
 get("/api/56/status",async(c,p)=>{
  const now=Date.now();
  const raffle=(await c.query("SELECT prize,reward79 FROM raffle56 WHERE player_id=$1 AND day=$2",[p.id,X48.dayKey(now)])).rows[0];
  const refs=(await c.query("SELECT COUNT(*)::int AS total,COUNT(*) FILTER (WHERE xp>=100 AND NOT referral_paid56)::int AS ready FROM players WHERE referred56=$1",[p.id])).rows[0];
  const leaders=(await c.query("SELECT id,username,rank56,pvp_wins FROM players WHERE rank56>0 ORDER BY rank56 DESC,id LIMIT 30")).rows;
  return {raffle:raffle??null,raffleSlots:X.RAFFLE79,raffleNextAt:X.raffleNext79(now,X48.dayKey),refs,leaders,health:{morale:X.mood(p),hospital:p.hospital56,insured:p.insured56,cost:Math.ceil(X.treatmentCost(p))},medals:{rank:X.rankMedal(p.rank56),fight:X.fightMedal(p.pvp_wins)},rank:p.rank56,email:p.email56||"",recovery:!!p.recovery56};
 });
 get("/api/56/newspaper",async(c,p,req)=>{
  const now=Date.now(),requested=String(req.query?.district||"all");
  const selected=DISTRICTS.some(d=>d.id===requested)?requested:"all";
  const local=DISTRICTS.find(d=>d.id===p.district)||DISTRICTS[0];
  const edition=newsFor(now,selected==="all"?local.id:selected,8);
  const counts=(await c.query("SELECT district,COUNT(*)::int AS population FROM players GROUP BY district")).rows;
  const online=(await c.query("SELECT p.district,COUNT(DISTINCT p.id)::int AS online FROM players p JOIN online_presence o ON o.player_id=p.id WHERE o.last_seen_at>NOW()-INTERVAL '90 seconds' GROUP BY p.district")).rows;
  return {weather:weatherAt(now),selected,local:local.id,publishedAt:edition.tick*60000,nextAt:edition.nextAt,stories:edition.items,districts:DISTRICTS.map(d=>({name:d.name,id:d.id,population:counts.find(x=>x.district===d.id)?.population||0,online:online.find(x=>x.district===d.id)?.online||0,headline:newsFor(now,d.id).items[0]})),leaders:(await c.query("SELECT username,rank56 FROM players WHERE rank56>0 ORDER BY rank56 DESC,id LIMIT 7")).rows};
 });
 post("/api/56/weapon/sell",async(c,p,b)=>{
  const w=WEAPONS.find(x=>x.key===b.id);if(!w||!p.owned_weapons?.includes(w.key))fail("Nie posiadasz tej broni.");
  if(await pendingDuel48(c,p.id))fail("Najpierw zakończ pojedynek.");
  await cash(c,p,X.saleValue(w.priceCents));
  const q=await c.query("UPDATE players SET owned_weapons=array_remove(owned_weapons,$1),weapon_key=CASE WHEN weapon_key=$1 THEN NULL ELSE weapon_key END WHERE id=$2 RETURNING *",[w.key,p.id]);return result(q.rows[0],"Sprzedano "+w.name+".");
 });
 post("/api/56/fight/cancel",async(c,p)=>{
  const q=await c.query("UPDATE pending_duels48 SET status='cancelled' WHERE attacker_id=$1 AND status='pending' AND ends_at>NOW() RETURNING id",[p.id]);if(!q.rowCount)fail("Nie masz rozpoczętego ataku.");return result(p,"Odwołano pojedynek. MP nie podlega zwrotowi.");
 });
 post("/api/56/rest",async(c,p)=>{
  requireStationary(p);if(p.energy<10||X.mood(p)>=100)fail("Odpoczynek wymaga 10 MP i niepełnego morale.");
  const q=await c.query("UPDATE players SET morale56=LEAST(100,morale56+15),energy=energy-10 WHERE id=$1 RETURNING *",[p.id]);return result(q.rows[0],"Morale +15.");
 });
 post("/api/56/insurance",async(c,p)=>{
  if(Date.parse(p.insured56)>Date.now())fail("Ochrona już aktywna.");
  await cash(c,p,-1500);const q=await c.query("UPDATE players SET insured56=NOW()+INTERVAL '7 days' WHERE id=$1 RETURNING *",[p.id]);return result(q.rows[0],"Ochrona na 7 dni aktywna.");
 });
 post("/api/56/treatment",async(c,p)=>{
  if(!(Date.parse(p.hospital56)>Date.now()))fail("Nie potrzebujesz leczenia.");
  await cash(c,p,-Math.ceil(X.treatmentCost(p)));const q=await c.query("UPDATE players SET hospital56=NULL,morale56=LEAST(100,morale56+10) WHERE id=$1 RETURNING *",[p.id]);return result(q.rows[0],"Leczenie zakończone.");
 });
 post("/api/56/raffle",async(c,p)=>{
  if(X48.activeVacation(p))fail("Najpierw zakończ urlop.");
  const now=Date.now(),reward=X.raffleDraw79(),prize=reward.kind==="cash"?reward.amount:0;
  let next=p,detail=reward.label;
  if(reward.kind==="energy"){reward.actual=Math.min(reward.amount,Math.max(0,publicPlayer(p).powerMax-p.energy));detail="MenelPower +"+reward.actual+" MP (do limitu)";}
  if(reward.kind==="collectible"){const rarity=randomInt(100)<80?"common":"uncommon",items=COLLECTIBLES.filter(x=>x.rarity===rarity),item=items[randomInt(items.length)];reward.item=item.id;detail=item.name+" ("+item.label+")";}
  if(reward.kind==="supplies"){reward.supplies={roll:2,bread:1};detail="2 bułki i chleb";}
  reward.detail=detail;
  const q=await c.query("INSERT INTO raffle56(player_id,day,prize,reward79) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING prize",[p.id,X48.dayKey(now),prize,JSON.stringify(reward)]);
  if(!q.rowCount)fail("Dzisiejsze darmowe losowanie już wykorzystane.");
  if(prize)next=await cash(c,p,prize);
  else if(reward.kind==="energy")next=(await c.query("UPDATE players SET energy=energy+$1 WHERE id=$2 RETURNING *",[reward.actual,p.id])).rows[0];
  else if(reward.kind==="premium"){next=(await c.query("UPDATE players SET premium81_balance=premium81_balance+$1 WHERE id=$2 RETURNING *",[reward.amount,p.id])).rows[0];await c.query("INSERT INTO premium82_ledger(player_id,action,amount) VALUES($1,$2,$3)",[p.id,"Koło fortuny",reward.amount]);}
  else if(reward.kind==="cans")next=(await c.query("UPDATE players SET cans=cans+$1 WHERE id=$2 RETURNING *",[reward.amount,p.id])).rows[0];
  else if(reward.kind==="supplies")next=(await c.query("UPDATE players SET supplies=$1 WHERE id=$2 RETURNING *",[JSON.stringify(mergeSupplies(p.supplies,reward.supplies)),p.id])).rows[0];
  else if(reward.kind==="collectible"){const owned={...(p.collectibles||{})};owned[reward.item]=(owned[reward.item]||0)+1;next=(await c.query("UPDATE players SET collectibles=$1,last_find=$2 WHERE id=$3 RETURNING *",[JSON.stringify(owned),detail,p.id])).rows[0];await c.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,'raffle_collectible79',1,$2)",[p.id,JSON.stringify({collectible:reward.item})]);}
  return {...result(next,reward.kind==="none"?"Dzisiaj bez wygranej.":"Wygrana: "+detail+"!"),raffle:{prize,reward79:reward},raffleNextAt:X.raffleNext79(now,X48.dayKey)};
 });
 post("/api/56/referrals",async(c,p)=>{
  const q=await c.query("UPDATE players SET referral_paid56=TRUE WHERE referred56=$1 AND xp>=100 AND NOT referral_paid56 RETURNING id",[p.id]);if(!q.rowCount)fail("Nie masz nagród do odbioru.");
  return result(await cash(c,p,q.rowCount*1000),"Odebrano nagrody za polecenia.");
 });
 app.post("/api/56/guest",async(req,res)=>{
  if(req.session.playerId)return res.status(400).json({error:"Zalogowani korzystają z datków graczy."});
  const id=req.body?.id;if(!validId(id))return res.status(400).json({error:"Nieznany gracz."});
  const c=await pool.connect();try{await c.query("BEGIN");const p=(await c.query("SELECT * FROM players WHERE id=$1 FOR UPDATE",[id])).rows[0];
   if(!p||p.donation_bank+10>X48.cupCapacity(p))throw new GameError("Datek niedostępny.");
   const count=(await c.query("SELECT COUNT(*)::int AS n FROM visitor_gifts56 WHERE recipient=$1 AND day=$2",[id,day()])).rows[0].n;if(count>=10)throw new GameError("Limit dzienny datków od gości.");
   const q=await c.query("INSERT INTO visitor_gifts56 VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING recipient",[id,day(),hash("guest56:"+day()+":"+req.ip)]);if(!q.rowCount)throw new GameError("Możesz przekazać jeden darmowy datek dziennie.");
   await c.query("UPDATE players SET donation_bank=donation_bank+10 WHERE id=$1",[id]);await c.query("DELETE FROM visitor_gifts56 WHERE day<CURRENT_DATE-7");await c.query("COMMIT");res.json({message:"Przekazano 0,10 zł w grze."});
  }catch(e){await c.query("ROLLBACK");res.status(e instanceof GameError?400:500).json({error:e instanceof GameError?e.message:"Datek niedostępny."})}finally{c.release()}
 });
 get("/api/56/gang",async(c,p)=>{
  const g=await gangOf(c,p.id);if(!g)return {own:null};
  const members=(await c.query("SELECT p.id,p.username,gm.role FROM gang_members gm JOIN players p ON p.id=gm.player_id WHERE gm.gang_id=$1 ORDER BY gm.role,p.username",[g.id])).rows;
  return {own:{id:g.id,role:g.role,name:g.name,treasury:g.treasury_cents,assets:X.gangAssets.map(a=>X.assetQuote(g,a)),protected:!!g.join_password56,description:g.description56,crest:g.crest56,crestColor:g.crest_color56,members,cohesion:g.cohesion56,mobilized:g.mobilized56,medal:X.rankMedal(g.rivalry_points)}};
 });
 post("/api/56/gang/manage",async(c,p,b)=>{
  const g=await gangOf(c,p.id,true);if(!isAdmin(g))fail("Brak uprawnień.");
  if(b.action==="asset"){const a=X.gangAssets.find(x=>x.id===b.id);if(!a)fail("Nieznane ulepszenie.");const q=X.assetQuote(g,a);if(q.price===null||g.treasury_cents<q.price)fail("Brak środków lub maksymalny poziom.");await c.query("UPDATE gangs SET assets56=$1,treasury_cents=treasury_cents-$2 WHERE id=$3",[JSON.stringify({...g.assets56,[a.id]:q.level+1}),q.price,g.id]);}
  else if(b.action==="style"){if(g.role!=="leader")fail("Tylko lider.");const desc=String(b.description||"").trim(),password=String(b.password||"");if(desc.length>500||password.length>72)fail("Za długi opis lub hasło.");const crest=String(b.crest||"").trim();const color=b.color||"gold";if(!/^[A-Za-z0-9 -]{0,8}$/.test(crest)||!["gold","red","blue","green","silver"].includes(color))fail("Herb: do 8 znaków, wybierz kolor.");const pw=b.removePassword===true?null:password?await bcrypt.hash(password,12):g.join_password56;await c.query("UPDATE gangs SET description56=$1,join_password56=$2,crest56=$3,crest_color56=$4 WHERE id=$5",[desc,pw,crest,color,g.id]);}
  else if(["kick","deputy","member","pay"].includes(b.action)){
   if(!validId(b.id)||idEq(b.id,p.id))fail("Wybierz innego członka.");
   const m=(await c.query("SELECT role FROM gang_members WHERE gang_id=$1 AND player_id=$2",[g.id,b.id])).rows[0];if(!m||m.role==="leader"||g.role!=="leader"&&m.role!=="member")fail("Nie można zmienić tego członka.");
   if(b.action==="kick")await c.query("DELETE FROM gang_members WHERE gang_id=$1 AND player_id=$2",[g.id,b.id]);
   else if(b.action==="pay"){if(g.role!=="leader"||!Number.isSafeInteger(b.amount)||b.amount<1||b.amount>Math.min(g.treasury_cents,10000*g.level))fail("Nieprawidłowa wypłata.");const target=(await c.query("SELECT * FROM players WHERE id=$1 FOR UPDATE",[b.id])).rows[0];await cash(c,target,b.amount);await c.query("UPDATE gangs SET treasury_cents=treasury_cents-$1 WHERE id=$2",[b.amount,g.id]);}
   else {if(g.role!=="leader")fail("Tylko lider nadaje role.");await c.query("UPDATE gang_members SET role=$1 WHERE gang_id=$2 AND player_id=$3",[b.action,g.id,b.id]);}
  }else if(b.action==="mobilize"){if(!X.assetLevel(g,"boost")||X.activeMobilization(g)||p.energy<20||Date.parse(g.mobilized56)>Date.now()-22*3600000)fail("Mobilizacja wymaga ulepszenia, 20 MP i przerwy 24 h.");await c.query("UPDATE gangs SET mobilized56=NOW()+INTERVAL '2 hours' WHERE id=$1",[g.id]);await c.query("UPDATE players SET energy=energy-20 WHERE id=$1",[p.id]);}
  else fail("Nieznana akcja.");
  return {message:"Zapisano zmiany bandy.",player:publicPlayer((await c.query("SELECT * FROM players WHERE id=$1",[p.id])).rows[0])};
 });
 post("/api/56/gang/cohesion",async(c,p)=>{
  const g=await gangOf(c,p.id,true);if(!g||!X.assetLevel(g,"cohesion")||Date.parse(g.cohesion56)>Date.now()-6*3600000||p.energy<10)fail("Integracja dostępna co 6 h po zakupie ulepszenia; koszt 10 MP.");
  await c.query("UPDATE gangs SET cohesion56=NOW() WHERE id=$1",[g.id]);await c.query("UPDATE players SET morale56=LEAST(100,morale56+10) WHERE id IN (SELECT player_id FROM gang_members WHERE gang_id=$1)",[g.id]);const q=await c.query("UPDATE players SET energy=energy-10 WHERE id=$1 RETURNING *",[p.id]);return result(q.rows[0],"Morale członków bandy +10.");
 });
 post("/api/56/account",async(c,p,b,req)=>{
  if(typeof b.current!=="string"||!await bcrypt.compare(b.current,p.password_hash))fail("Nieprawidłowe hasło.");
  if(b.action==="password"){if(typeof b.password!=="string"||b.password.length<8||Buffer.byteLength(b.password)>72)fail("Hasło: 8–72 bajty.");await c.query("UPDATE players SET password_hash=$1,recovery56=NULL WHERE id=$2",[await bcrypt.hash(b.password,12),p.id]);await c.query("DELETE FROM user_sessions WHERE sess->>'playerId'=$1 AND sid<>$2",[String(p.id),req.sessionID||""]);return {message:"Zmieniono hasło. Wygeneruj nowy kod odzyskiwania."};}
  if(b.action==="email"){const email=String(b.email||"").trim();if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254))fail("Nieprawidłowy e-mail.");await c.query("UPDATE players SET email56=$1 WHERE id=$2",[email||null,p.id]);return {message:"Zapisano adres kontaktowy (niezweryfikowany)."};}
  if(b.action==="recovery"){const code=randomBytes(24).toString("base64url");await c.query("UPDATE players SET recovery56=$1 WHERE id=$2",[hash("recovery56:"+code),p.id]);return {message:"Zapisz kod w bezpiecznym miejscu. Pokazujemy go tylko raz.",code};}
  if(b.action==="delete"){if(b.confirm!=="USUŃ")fail("Wpisz USUŃ.");if((await c.query("SELECT 1 FROM admin_owner65 WHERE player_id=$1",[p.id])).rowCount)fail("Konto administratora nie może zostać usunięte z poziomu gry.");if((await c.query("SELECT 1 FROM auctions65 WHERE status='open' AND (seller=$1 OR bidder=$1) LIMIT 1",[p.id])).rowCount)fail("Najpierw rozlicz licytacje.");if(await gangOf(c,p.id))fail("Najpierw opuść bandę.");if(await pendingDuel48(c,p.id))fail("Najpierw zakończ pojedynek.");await c.query("DELETE FROM players WHERE id=$1",[p.id]);return {message:"Konto usunięte.",deleted:true};}
  fail("Nieznana akcja.");
 });
 app.post("/api/56/recover",async(req,res)=>{try{
  const {login,code,password}=req.body||{};if(typeof login!=="string"||typeof code!=="string"||typeof password!=="string"||password.length<8||Buffer.byteLength(password)>72)return res.status(400).json({error:"Uzupełnij login, kod i nowe hasło."});
  const q=await pool.query("UPDATE players SET password_hash=$1,recovery56=NULL WHERE login_name=$2 AND recovery56=$3 RETURNING id",[await bcrypt.hash(password,12),login,hash("recovery56:"+code)]);
  if(!q.rowCount)return res.status(400).json({error:"Nieprawidłowy login lub kod."});await pool.query("DELETE FROM user_sessions WHERE sess->>'playerId'=$1",[String(q.rows[0].id)]);res.json({message:"Hasło zmienione. Zaloguj się."});
 }catch(e){console.error("recovery56",e.message);res.status(500).json({error:"Nie udało się odzyskać konta."})}});
}
async function awardRanks(pool,day){
 const c=await pool.connect();try{await c.query("BEGIN");const q=await c.query("INSERT INTO rank_days56 VALUES($1) ON CONFLICT DO NOTHING RETURNING day",[day]);if(q.rowCount){const top=(await c.query("SELECT id FROM players WHERE xp>0 ORDER BY xp DESC,id LIMIT 7")).rows;for(let i=0;i<top.length;i++)await c.query("UPDATE players SET rank56=rank56+$1 WHERE id=$2",[X.rankAwards[i],top[i].id]);}await c.query("COMMIT");}catch(e){await c.query("ROLLBACK");throw e}finally{c.release()}
}
module.exports={migrate,install,awardRanks};
