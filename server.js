const express = require("express");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSLMODE === "require" ? { rejectUnauthorized: false } : false
});
const app = express();
app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(session({
  store: new PgSession({ pool, tableName: "user_sessions", createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: "auto", maxAge: 1000 * 60 * 60 * 24 * 14 }
}));
app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 90, standardHeaders: true, legacyHeaders: false }));

const DISTRICTS = [
  {
    "id": "stolczyn",
    "name": "Stołczyn",
    "description": "Twoja baza wypadowa na północy Szczecina."
  },
  {
    "id": "skolwin",
    "name": "Skolwin",
    "description": "Północne zakątki miasta nad Odrą."
  },
  {
    "id": "golecino-goclaw",
    "name": "Golęcino-Gocław",
    "description": "Sprawdź okolice nad Odrą i pod Gocławiem."
  },
  {
    "id": "zelechowa",
    "name": "Żelechowa",
    "description": "Kolejny przystanek na trasie przez północ miasta."
  },
  {
    "id": "niebuszewo",
    "name": "Niebuszewo",
    "description": "Ulice, kamienice i codzienny rytm miasta."
  },
  {
    "id": "warszewo",
    "name": "Warszewo",
    "description": "Wyprawa w wyżej położone rejony Szczecina."
  },
  {
    "id": "centrum",
    "name": "Centrum",
    "description": "Ruchliwe ulice i miejski zgiełk."
  },
  {
    "id": "stare-miasto",
    "name": "Stare Miasto",
    "description": "Spacer w stronę zabytków i nadodrzańskich bulwarów."
  },
  {
    "id": "pogodno",
    "name": "Pogodno",
    "description": "Zielone ulice i spokojniejsze zaułki."
  },
  {
    "id": "pomorzany",
    "name": "Pomorzany",
    "description": "Południowa część miejskiej wyprawy."
  },
  {
    "id": "dabie",
    "name": "Dąbie",
    "description": "Wypad na prawobrzeże, w okolice jeziora."
  },
  {
    "id": "sloneczne",
    "name": "Słoneczne",
    "description": "Osiedlowe ścieżki po drugiej stronie Odry."
  }
];
const districtById = id => DISTRICTS.find(d => d.id === id);

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS players (
      id BIGSERIAL PRIMARY KEY, username VARCHAR(20) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL, cash INTEGER NOT NULL DEFAULT 25,
      cans INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0,
      energy INTEGER NOT NULL DEFAULT 100, hunger INTEGER NOT NULL DEFAULT 100,
      home TEXT NOT NULL DEFAULT 'Stołczyn', district TEXT NOT NULL DEFAULT 'stolczyn', last_action_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE players ADD COLUMN IF NOT EXISTS district TEXT NOT NULL DEFAULT 'stolczyn';
    ALTER TABLE players ALTER COLUMN home SET DEFAULT 'Stołczyn';
    UPDATE players SET home='Stołczyn' WHERE home='Dworzec';
    CREATE TABLE IF NOT EXISTS inventory (
      id BIGSERIAL PRIMARY KEY, player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      item_key TEXT NOT NULL, item_name TEXT NOT NULL, quantity INTEGER NOT NULL DEFAULT 1,
      UNIQUE(player_id, item_key)
    );
    CREATE TABLE IF NOT EXISTS gangs (
      id BIGSERIAL PRIMARY KEY, name VARCHAR(24) UNIQUE NOT NULL,
      leader_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS gang_members (
      gang_id BIGINT NOT NULL REFERENCES gangs(id) ON DELETE CASCADE,
      player_id BIGINT NOT NULL UNIQUE REFERENCES players(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member', joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY(gang_id, player_id)
    );
    CREATE TABLE IF NOT EXISTS game_events (
      id BIGSERIAL PRIMARY KEY, player_id BIGINT REFERENCES players(id) ON DELETE SET NULL,
      event_type TEXT NOT NULL, amount INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}
const publicPlayer = p => ({ id: p.id, username: p.username, cash: p.cash, cans: p.cans, xp: p.xp, level: Math.floor(p.xp / 100) + 1, energy: p.energy, hunger: p.hunger, home: p.home, district: districtById(p.district) || DISTRICTS[0] });
async function me(req) {
  if (!req.session.playerId) return null;
  const r = await pool.query("SELECT * FROM players WHERE id=$1", [req.session.playerId]);
  return r.rows[0] || null;
}
function auth(req,res,next) { if (!req.session.playerId) return res.status(401).json({error:"Zaloguj się."}); next(); }

app.get("/healthz", async (_req,res) => {
  try { await pool.query("SELECT 1"); res.json({ok:true}); }
  catch { res.status(503).json({ok:false}); }
});
app.get("/api/me", async (req,res) => { const p=await me(req); res.json({player:p?publicPlayer(p):null}); });
app.get("/api/districts", (_req,res) => res.json({city:"Szczecin",start:"stolczyn",districts:DISTRICTS}));
app.post("/api/districts/travel",auth,async(req,res)=>{
  const district = districtById(req.body?.district);
  if (!district) return res.status(400).json({error:"Nieznana dzielnica."});
  const result = await pool.query("UPDATE players SET district=$1 WHERE id=$2 RETURNING *",[district.id,req.session.playerId]);
  if (!result.rows[0]) return res.status(401).json({error:"Zaloguj się ponownie."});
  res.json({player:publicPlayer(result.rows[0]),message:"Jesteś teraz na osiedlu: "+district.name+"."});
});
app.post("/api/register", async (req,res) => {
  const username=String(req.body.username||"").trim();
  const password=String(req.body.password||"");
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return res.status(400).json({error:"Login: 3–20 znaków, litery, cyfry i _."});
  if (password.length<8 || password.length>100) return res.status(400).json({error:"Hasło musi mieć 8–100 znaków."});
  try {
    const hash=await bcrypt.hash(password,12);
    const r=await pool.query("INSERT INTO players(username,password_hash) VALUES($1,$2) RETURNING id",[username,hash]);
    req.session.playerId=r.rows[0].id;
    res.json({ok:true});
  } catch(e) { if(e.code==="23505") return res.status(409).json({error:"Ten login jest już zajęty."}); throw e; }
});
app.post("/api/login", async (req,res) => {
  const r=await pool.query("SELECT * FROM players WHERE username=$1",[String(req.body.username||"").trim()]);
  if(!r.rows[0] || !(await bcrypt.compare(String(req.body.password||""),r.rows[0].password_hash))) return res.status(401).json({error:"Nieprawidłowy login lub hasło."});
  req.session.playerId=r.rows[0].id; res.json({ok:true});
});
app.post("/api/logout", (req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get("/api/leaderboard", async (_req,res) => {
  const r=await pool.query("SELECT username,cash,xp FROM players ORDER BY xp DESC,cash DESC LIMIT 20");
  res.json({players:r.rows.map(p=>({username:p.username,cash:p.cash,xp:p.xp,level:Math.floor(p.xp/100)+1}))});
});
app.get("/api/shop", (_req,res)=>res.json({items:[
  {key:"coat",name:"Ciepły płaszcz",price:60,description:"Trochę godności na zimę."},
  {key:"carton",name:"Karton deluxe",price:90,description:"Lepszy kąt do spania."},
  {key:"guitar",name:"Gitara z lombardu",price:140,description:"Może wpadnie więcej grosza."}
]}));
app.get("/api/inventory",auth,async(req,res)=>{
  const r=await pool.query("SELECT item_key AS key,item_name AS name,quantity FROM inventory WHERE player_id=$1 ORDER BY id",[req.session.playerId]);
  res.json({items:r.rows});
});
app.post("/api/action/:type",auth,async(req,res)=>{
  const actions={
    cans:{cash:0,cans:3,xp:8,energy:8,hunger:0,msg:"Zebrałeś 3 puszki. Życie jest piękne."},
    beg:{cash:8,cans:0,xp:5,energy:5,hunger:0,msg:"Ktoś wrzucił Ci parę złotych."},
    music:{cash:18,cans:0,xp:12,energy:14,hunger:0,msg:"Zagrałeś na ulicy. Kilka osób przystanęło."}
  };
  const a=actions[req.params.type]; if(!a) return res.status(404).json({error:"Nieznana akcja."});
  const client=await pool.connect();
  try {
    await client.query("BEGIN");
    const q=await client.query("SELECT * FROM players WHERE id=$1 FOR UPDATE",[req.session.playerId]);
    const p=q.rows[0];
    if(p.last_action_at && Date.now()-new Date(p.last_action_at).getTime()<8000) { await client.query("ROLLBACK"); return res.status(429).json({error:"Złap oddech. Spróbuj za kilka sekund."}); }
    if(p.energy<a.energy) { await client.query("ROLLBACK"); return res.status(400).json({error:"Brakuje energii. Odpocznij chwilę."}); }
    await client.query("UPDATE players SET cash=cash+$1,cans=cans+$2,xp=xp+$3,energy=GREATEST(0,energy-$4),hunger=GREATEST(0,hunger-2),last_action_at=NOW() WHERE id=$5",[a.cash,a.cans,a.xp,a.energy,p.id]);
    await client.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,$2,$3)",[p.id,req.params.type,a.cash||a.cans]);
    await client.query("COMMIT");
    const updated=await pool.query("SELECT * FROM players WHERE id=$1",[p.id]);
    res.json({message:a.msg,player:publicPlayer(updated.rows[0])});
  } catch(e) { await client.query("ROLLBACK"); throw e; } finally { client.release(); }
});
app.post("/api/shop/buy",auth,async(req,res)=>{
  const items={coat:{name:"Ciepły płaszcz",price:60},carton:{name:"Karton deluxe",price:90},guitar:{name:"Gitara z lombardu",price:140}};
  const item=items[req.body.key]; if(!item) return res.status(400).json({error:"Nie ma takiego przedmiotu."});
  const c=await pool.connect();
  try {
    await c.query("BEGIN");
    const q=await c.query("SELECT cash FROM players WHERE id=$1 FOR UPDATE",[req.session.playerId]);
    if(q.rows[0].cash<item.price){await c.query("ROLLBACK");return res.status(400).json({error:"Nie masz tyle gotówki."});}
    await c.query("UPDATE players SET cash=cash-$1 WHERE id=$2",[item.price,req.session.playerId]);
    await c.query("INSERT INTO inventory(player_id,item_key,item_name) VALUES($1,$2,$3) ON CONFLICT(player_id,item_key) DO UPDATE SET quantity=inventory.quantity+1",[req.session.playerId,req.body.key,item.name]);
    await c.query("COMMIT"); res.json({ok:true});
  } catch(e){await c.query("ROLLBACK");throw e;} finally{c.release();}
});
app.get("/api/gangs",async(_req,res)=>{
  const r=await pool.query("SELECT g.id,g.name,p.username AS leader,COUNT(gm.player_id)::int AS members FROM gangs g JOIN players p ON p.id=g.leader_id LEFT JOIN gang_members gm ON gm.gang_id=g.id GROUP BY g.id,p.username ORDER BY members DESC,g.name");
  res.json({gangs:r.rows});
});
app.post("/api/gangs",auth,async(req,res)=>{
  const name=String(req.body.name||"").trim();
  if(!/^[a-zA-Z0-9 _-]{3,24}$/.test(name)) return res.status(400).json({error:"Nazwa bandy: 3–24 znaki."});
  const c=await pool.connect();
  try{await c.query("BEGIN");const existing=await c.query("SELECT 1 FROM gang_members WHERE player_id=$1",[req.session.playerId]);if(existing.rowCount){await c.query("ROLLBACK");return res.status(400).json({error:"Już należysz do bandy."});}
    const g=await c.query("INSERT INTO gangs(name,leader_id) VALUES($1,$2) RETURNING id",[name,req.session.playerId]);
    await c.query("INSERT INTO gang_members(gang_id,player_id,role) VALUES($1,$2,'leader')",[g.rows[0].id,req.session.playerId]);await c.query("COMMIT");res.json({ok:true});
  }catch(e){await c.query("ROLLBACK");if(e.code==="23505")return res.status(409).json({error:"Ta nazwa jest zajęta albo już jesteś w bandzie."});throw e;}finally{c.release();}
});
app.post("/api/gangs/join/:id",auth,async(req,res)=>{
  const c=await pool.connect();try{await c.query("BEGIN");const m=await c.query("SELECT 1 FROM gang_members WHERE player_id=$1",[req.session.playerId]);if(m.rowCount){await c.query("ROLLBACK");return res.status(400).json({error:"Już należysz do bandy."});}
    const g=await c.query("SELECT id FROM gangs WHERE id=$1 FOR UPDATE",[req.params.id]);if(!g.rowCount){await c.query("ROLLBACK");return res.status(404).json({error:"Nie znaleziono bandy."});}
    const count=await c.query("SELECT COUNT(*)::int AS n FROM gang_members WHERE gang_id=$1",[req.params.id]);if(count.rows[0].n>=10){await c.query("ROLLBACK");return res.status(400).json({error:"Banda jest pełna."});}
    await c.query("INSERT INTO gang_members(gang_id,player_id) VALUES($1,$2)",[req.params.id,req.session.playerId]);await c.query("COMMIT");res.json({ok:true});
  }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
});
app.post("/api/gangs/leave",auth,async(req,res)=>{
  const c=await pool.connect();try{await c.query("BEGIN");const m=await c.query("SELECT gang_id,role FROM gang_members WHERE player_id=$1 FOR UPDATE",[req.session.playerId]);if(!m.rowCount){await c.query("ROLLBACK");return res.status(400).json({error:"Nie należysz do bandy."});}
    await c.query("DELETE FROM gang_members WHERE player_id=$1",[req.session.playerId]);if(m.rows[0].role==="leader"){await c.query("DELETE FROM gangs WHERE id=$1",[m.rows[0].gang_id]);}await c.query("COMMIT");res.json({ok:true});
  }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
});
app.use(express.static("public"));
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({error:"Błąd serwera. Spróbuj ponownie."});});
const port=process.env.PORT||3000;
init().then(()=>app.listen(port,"0.0.0.0",()=>console.log("Menel Game listening on "+port))).catch(e=>{console.error(e);process.exit(1);});
