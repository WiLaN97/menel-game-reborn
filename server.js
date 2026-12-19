const express = require("express");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const { createHmac, randomInt } = require("node:crypto");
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
    "description": "Twoja baza wypadowa na północy Szczecina.",
    "minLevel": 1,
    "rate": 1,
    "tier": 1,
    "x": 43,
    "y": 20
  },
  {
    "id": "skolwin",
    "name": "Skolwin",
    "description": "Północne zakątki miasta nad Odrą.",
    "minLevel": 1,
    "rate": 1,
    "tier": 1,
    "x": 36,
    "y": 9
  },
  {
    "id": "golecino-goclaw",
    "name": "Golęcino-Gocław",
    "description": "Sprawdź okolice nad Odrą i pod Gocławiem.",
    "minLevel": 2,
    "rate": 2,
    "tier": 2,
    "x": 48,
    "y": 31
  },
  {
    "id": "zelechowa",
    "name": "Żelechowa",
    "description": "Kolejny przystanek na trasie przez północ miasta.",
    "minLevel": 3,
    "rate": 3,
    "tier": 3,
    "x": 40,
    "y": 43
  },
  {
    "id": "niebuszewo",
    "name": "Niebuszewo",
    "description": "Ulice, kamienice i codzienny rytm miasta.",
    "minLevel": 3,
    "rate": 3,
    "tier": 3,
    "x": 24,
    "y": 52
  },
  {
    "id": "warszewo",
    "name": "Warszewo",
    "description": "Wyprawa w wyżej położone rejony Szczecina.",
    "minLevel": 10,
    "rate": 6,
    "tier": 6,
    "x": 17,
    "y": 26
  },
  {
    "id": "centrum",
    "name": "Centrum",
    "description": "Ruchliwe ulice i miejski zgiełk.",
    "minLevel": 4,
    "rate": 4,
    "tier": 4,
    "x": 37,
    "y": 62
  },
  {
    "id": "stare-miasto",
    "name": "Stare Miasto",
    "description": "Spacer w stronę zabytków i nadodrzańskich bulwarów.",
    "minLevel": 5,
    "rate": 4,
    "tier": 4,
    "x": 49,
    "y": 74
  },
  {
    "id": "pogodno",
    "name": "Pogodno",
    "description": "Zielone ulice i spokojniejsze zaułki.",
    "minLevel": 8,
    "rate": 5,
    "tier": 5,
    "x": 15,
    "y": 73
  },
  {
    "id": "pomorzany",
    "name": "Pomorzany",
    "description": "Południowa część miejskiej wyprawy.",
    "minLevel": 3,
    "rate": 3,
    "tier": 3,
    "x": 31,
    "y": 89
  },
  {
    "id": "dabie",
    "name": "Dąbie",
    "description": "Wypad na prawobrzeże, w okolice jeziora.",
    "minLevel": 2,
    "rate": 2,
    "tier": 2,
    "x": 78,
    "y": 59
  },
  {
    "id": "sloneczne",
    "name": "Słoneczne",
    "description": "Osiedlowe ścieżki po drugiej stronie Odry.",
    "minLevel": 5,
    "rate": 4,
    "tier": 4,
    "x": 72,
    "y": 77
  },
  {
    "id": "krzekowo",
    "name": "Krzekowo-Bezrzecze",
    "description": "Zachodnie osiedle miasta.",
    "minLevel": 7,
    "rate": 5,
    "tier": 5,
    "x": 13,
    "y": 64
  },
  {
    "id": "bukowe",
    "name": "Bukowe-Klęskowo",
    "description": "Zielone zakątki na prawobrzeżu.",
    "minLevel": 7,
    "rate": 5,
    "tier": 5,
    "x": 84,
    "y": 91
  }
];
const MINUTES_MAX=720;
const MARKET_INTERVAL=5*60*1000;
const marketPrice = (tick,id="stolczyn") => 3 + createHmac("sha256",process.env.SESSION_SECRET).update("can-market-v1:"+tick+(id==="stolczyn"?"":":"+id)).digest().readUInt32BE(0)%18;
function marketQuote(now=Date.now(),id="stolczyn",all=false){
  const tick=Math.floor(now/MARKET_INTERVAL);
  return {district:id,tick,priceCents:marketPrice(tick,id),previousPriceCents:marketPrice(tick-1,id),nextAt:(tick+1)*MARKET_INTERVAL,serverNow:now,
    history:Array.from({length:12},(_,i)=>({tick:tick-11+i,priceCents:marketPrice(tick-11+i,id)})),
    ...(all?{districtPrices:DISTRICTS.map(d=>({id:d.id,name:d.name,priceCents:marketPrice(tick,d.id),minLevel:d.minLevel}))}:{})};
}
// Triangular distribution: extremes are rare; stochastic rounding preserves short-route variability.
function boundedRoll(base,spread,minimum=0){
  const deviation=(randomInt(0,10001)+randomInt(0,10001))/10000-1;
  const raw=Math.max(0,base*(1+deviation*spread)),whole=Math.floor(raw);
  return Math.max(minimum,whole+(randomInt(0,10000)<Math.round((raw-whole)*10000)?1:0));
}
const collectionXP=(minutes,d)=>boundedRoll(Math.ceil(minutes/10)*(1+d.tier),.15,1);
const districtById = id => DISTRICTS.find(d => d.id === id);
// Independent economy tuned for Szczecin Reborn; bonus is a percentage of the base donation.
const PETS = [
  {
    "id": "roach",
    "name": "Karaluch",
    "icon": "🪳",
    "priceCents": 5,
    "minXP": 0,
    "attack": 0,
    "defense": 1,
    "donationBonus": 0,
    "description": "Najtańszy towarzysz. Nie wymaga wiele."
  },
  {
    "id": "goldfish",
    "name": "Złota rybka",
    "icon": "🐠",
    "priceCents": 180,
    "minXP": 0,
    "attack": 1,
    "defense": 2,
    "donationBonus": 2,
    "description": "Pływa w słoiku i przyciąga wzrok."
  },
  {
    "id": "mouse",
    "name": "Mysz",
    "icon": "🐁",
    "priceCents": 350,
    "minXP": 0,
    "attack": 2,
    "defense": 3,
    "donationBonus": 5,
    "description": "Ciekawska i szybka."
  },
  {
    "id": "hamster",
    "name": "Chomik",
    "icon": "🐹",
    "priceCents": 750,
    "minXP": 50,
    "attack": 3,
    "defense": 5,
    "donationBonus": 8,
    "description": "Mały specjalista od robienia zapasów."
  },
  {
    "id": "budgie",
    "name": "Papużka",
    "icon": "🦜",
    "priceCents": 1200,
    "minXP": 100,
    "attack": 4,
    "defense": 6,
    "donationBonus": 12,
    "description": "Kolorowy kompan głośnych poranków."
  },
  {
    "id": "pigeon",
    "name": "Gołąb",
    "icon": "🕊️",
    "priceCents": 1800,
    "minXP": 150,
    "attack": 8,
    "defense": 4,
    "donationBonus": 3,
    "description": "Zna wszystkie dachy w okolicy."
  },
  {
    "id": "rat",
    "name": "Szczur",
    "icon": "🐀",
    "priceCents": 2800,
    "minXP": 200,
    "attack": 11,
    "defense": 7,
    "donationBonus": 5,
    "description": "Sprytny znawca osiedlowych piwnic."
  },
  {
    "id": "rabbit",
    "name": "Królik",
    "icon": "🐇",
    "priceCents": 4500,
    "minXP": 300,
    "attack": 9,
    "defense": 13,
    "donationBonus": 16,
    "description": "Uszy robią wrażenie na przechodniach."
  },
  {
    "id": "ferret",
    "name": "Fretka",
    "icon": "🐾",
    "priceCents": 7000,
    "minXP": 400,
    "attack": 16,
    "defense": 14,
    "donationBonus": 18,
    "description": "Wszędzie się wciśnie."
  },
  {
    "id": "cat",
    "name": "Kot",
    "icon": "🐈",
    "priceCents": 11000,
    "minXP": 500,
    "attack": 22,
    "defense": 18,
    "donationBonus": 25,
    "description": "Sam wybiera miejsce do siedzenia."
  },
  {
    "id": "falcon",
    "name": "Sokół",
    "icon": "🦅",
    "priceCents": 15500,
    "minXP": 650,
    "attack": 31,
    "defense": 20,
    "donationBonus": 12,
    "description": "Wypatruje okazji z wysoka."
  },
  {
    "id": "snake",
    "name": "Wąż",
    "icon": "🐍",
    "priceCents": 22000,
    "minXP": 800,
    "attack": 38,
    "defense": 28,
    "donationBonus": 8,
    "description": "Rzadko szczeka, za to budzi respekt."
  },
  {
    "id": "goat",
    "name": "Koza",
    "icon": "🐐",
    "priceCents": 30000,
    "minXP": 1000,
    "attack": 30,
    "defense": 40,
    "donationBonus": 22,
    "description": "Zna smak każdej ulotki reklamowej."
  },
  {
    "id": "dog",
    "name": "Pies",
    "icon": "🐕",
    "priceCents": 45000,
    "minXP": 1200,
    "attack": 35,
    "defense": 34,
    "donationBonus": 40,
    "description": "Najwierniejszy kompan na Stołczynie."
  },
  {
    "id": "eagle",
    "name": "Orzeł",
    "icon": "🦅",
    "priceCents": 65000,
    "minXP": 1600,
    "attack": 49,
    "defense": 44,
    "donationBonus": 28,
    "description": "Król okolicznych przestworzy."
  },
  {
    "id": "crocodile",
    "name": "Krokodyl",
    "icon": "🐊",
    "priceCents": 100000,
    "minXP": 2200,
    "attack": 65,
    "defense": 58,
    "donationBonus": 15,
    "description": "Legenda podwórka. Lepiej nie zgubić smyczy."
  }
];
const petById = id => PETS.find(p=>p.id===id);
const petOf = p => petById(p.pet_key)||null;
const petBonus = p => petOf(p)?.donationBonus||0;
const AVATAR_KEYS = ["avatar-1","avatar-2","avatar-3","avatar-4","avatar-5","avatar-6"];
const avatarOf = p => AVATAR_KEYS.includes(p.avatar_key)?p.avatar_key:AVATAR_KEYS[0];
const MELINA_SLOTS = [{id:"bed",name:"Spanie"},{id:"rug",name:"Dywan"},{id:"furniture",name:"Meble"},{id:"gear",name:"Sprzęt do puszek"}];
const MELINA_ITEMS = [
  {
    "id": "cardboard",
    "name": "Karton z gazetami",
    "slot": "bed",
    "priceCents": 250,
    "minXP": 0,
    "collectionBonus": 1,
    "donationBonus": 0,
    "description": "Odrobina izolacji od zimnej podłogi."
  },
  {
    "id": "mattress",
    "name": "Stary materac",
    "slot": "bed",
    "priceCents": 1400,
    "minXP": 50,
    "collectionBonus": 3,
    "donationBonus": 1,
    "description": "Sprężyny pamiętają lepsze czasy."
  },
  {
    "id": "cot",
    "name": "Łóżko z odzysku",
    "slot": "bed",
    "priceCents": 7000,
    "minXP": 250,
    "collectionBonus": 6,
    "donationBonus": 2,
    "description": "Krzywe, ale można się porządnie wyspać."
  },
  {
    "id": "mat",
    "name": "Wytarta wycieraczka",
    "slot": "rug",
    "priceCents": 200,
    "minXP": 0,
    "collectionBonus": 0,
    "donationBonus": 1,
    "description": "Pierwszy krok ku domowym luksusom."
  },
  {
    "id": "torn-rug",
    "name": "Dziurawy dywan",
    "slot": "rug",
    "priceCents": 1800,
    "minXP": 75,
    "collectionBonus": 0,
    "donationBonus": 4,
    "description": "Wzór elegancki, tylko miejscami go brakuje."
  },
  {
    "id": "carpet",
    "name": "Dywan po sąsiadach",
    "slot": "rug",
    "priceCents": 6500,
    "minXP": 300,
    "collectionBonus": 1,
    "donationBonus": 7,
    "description": "Jeszcze trochę pachnie poprzednią epoką."
  },
  {
    "id": "crate",
    "name": "Skrzynka po owocach",
    "slot": "furniture",
    "priceCents": 350,
    "minXP": 0,
    "collectionBonus": 0,
    "donationBonus": 1,
    "description": "Stolik, szafka i krzesło w jednym."
  },
  {
    "id": "stool",
    "name": "Kulawy taboret",
    "slot": "furniture",
    "priceCents": 2000,
    "minXP": 100,
    "collectionBonus": 1,
    "donationBonus": 3,
    "description": "Siedzenie wymaga odrobiny równowagi."
  },
  {
    "id": "table",
    "name": "Stół z odzysku",
    "slot": "furniture",
    "priceCents": 8500,
    "minXP": 400,
    "collectionBonus": 2,
    "donationBonus": 6,
    "description": "Szuflada działa po odpowiednim kopnięciu."
  },
  {
    "id": "sack",
    "name": "Worek po ziemniakach",
    "slot": "gear",
    "priceCents": 450,
    "minXP": 0,
    "collectionBonus": 3,
    "donationBonus": 0,
    "description": "Pomieści więcej puszek niż kieszenie."
  },
  {
    "id": "trolley",
    "name": "Stary wózek na kółkach",
    "slot": "gear",
    "priceCents": 3000,
    "minXP": 150,
    "collectionBonus": 8,
    "donationBonus": 0,
    "description": "Wreszcie nie trzeba wszystkiego nosić."
  },
  {
    "id": "cart",
    "name": "Wózek sklepowy z odzysku",
    "slot": "gear",
    "priceCents": 14000,
    "minXP": 600,
    "collectionBonus": 14,
    "donationBonus": 0,
    "description": "Podwórkowy król zbierania puszek."
  }
];
// Each slot increases maximum MenelPower; best equipment totals 500.
const COMFORT_VALUES={cardboard:[40,1],mattress:[80,3],cot:[120,6],mat:[20,1],"torn-rug":[40,2],carpet:[80,4],crate:[20,1],stool:[60,2],table:[100,4],sack:[20,0],trolley:[50,1],cart:[100,2]};
for(const item of MELINA_ITEMS){[item.powerCapacity,item.comfort]=COMFORT_VALUES[item.id];}
const HOMES=[
 {level:1,name:"Opuszczona fabryka",description:"Beton, przeciągi i stary kąt przy hali na północy miasta.",priceCents:0,minXP:0,contacts:0,basePower:100,cap:200,comfort:4},
 {level:2,name:"Budka kolejarska",description:"Stary budynek przy bocznicy. Wreszcie drzwi, które można domknąć.",priceCents:8000,minXP:50,contacts:1,basePower:160,cap:300,comfort:7},
 {level:3,name:"Domek na działkach",description:"Zaciszny zakątek z odzyskanymi meblami i piecykiem.",priceCents:30000,minXP:250,contacts:3,basePower:240,cap:400,comfort:11},
 {level:4,name:"Kwatera w kamienicy",description:"Własny ciepły kąt w starej szczecińskiej kamienicy.",priceCents:100000,minXP:600,contacts:5,basePower:320,cap:500,comfort:16}
];
const homeOf=p=>HOMES[Math.max(0,Math.min(3,(Number(p.melina_level)||1)-1))]||HOMES[0];
const cleanliness=p=>Math.max(0,Math.min(100,p.cleanliness==null?100:Number(p.cleanliness)));
const makeLevels=(prices,times,step)=>prices.map((price,i)=>({level:i+1,priceCents:price*100,minutes:times[i],bonus:(i+1)*step}));
const SKILLS=[
 {id:"eagle",name:"Sokole Oko",description:"Wyłapujesz puszki szybciej i lepiej znasz okolice.",levels:[15,50,100,200,400,500,750,1000,1250,1500,1750,2000,2250,2500,2750,3000,3250,3500,3750,4000].map((price,i)=>({level:i+1,priceCents:price*100,minutes:[1,2,30,60,120][i]||300,bonus:(i+1)*5}))},
 {id:"wise",name:"Wszechwiedzący",description:"Sprawdzaj ceny skupu na wszystkich osiedlach bez podróży.",levels:[{level:1,priceCents:30000,minutes:360,bonus:0}]},
 {id:"contacts",name:"Uliczne znajomości",description:"Poznawaj ludzi, którzy wiedzą, gdzie znaleźć lepszy dach nad głową.",levels:makeLevels([20,50,100,180,300],[5,30,60,120,240],1)},
 {id:"focus",name:"Skupienie",description:"Wypracuj rytm nauki. Każdy stopień skraca kolejne szkolenia o 5%.",levels:makeLevels([25,60,120,250,450],[10,30,60,120,240],5)},
 {id:"resourceful",name:"Zaradność",description:"Naucz się lepiej rozmawiać z przechodniami i zdobywać datki.",levels:makeLevels([20,45,75,120,180,250,350,450,600,800],[5,15,30,60,90,120,180,240,300,300],3)}
];
const skillLevels=p=>Object.fromEntries(SKILLS.map(s=>[s.id,Math.max(0,Math.min(s.levels.length,Number(p["skill_"+s.id])||0))]));
const trainingSeconds=(next,p)=>Math.max(10,Math.ceil(next.minutes*60*(100-skillLevels(p).focus*5)/100));
function publicSkills(p){return {levels:skillLevels(p),training:p.training_skill?{id:p.training_skill,endsAt:new Date(p.training_ends_at).toISOString()}:null};}
const warsawDate=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"});
function dailyPeriod(now){
 const parts=Object.fromEntries(warsawDate.formatToParts(new Date(now)).map(x=>[x.type,x.value]));
 const day=Math.floor(Date.UTC(+parts.year,+parts.month-1,+parts.day)/86400000);
 return day-(+parts.hour<7?1:0);
}
function powerState(p,now=Date.now()){
 const {powerMax,comfort}=melinaOf(p),current=Math.max(0,Math.min(powerMax,Number(p.energy)||0));
 let anchor=p.power_updated_at?new Date(p.power_updated_at).getTime():now;
 if(!Number.isFinite(anchor)||anchor>now)anchor=now;
 const hours=Math.floor((now-anchor)/3600000),day=dailyPeriod(now);
 const afterSeven=+warsawDate.formatToParts(new Date(now)).find(x=>x.type==="hour").value>=7;
 const previous=p.power_day==null?day-(afterSeven?1:0):Math.min(day,Number(p.power_day));
 const gained=3*hours+Math.max(0,day-previous)*comfort;
 const energy=Math.min(powerMax,current+gained);
 return {energy,powerMax,comfort,anchor:energy===powerMax?now:anchor+hours*3600000,day};
}
async function settlePlayer(c,p,now=Date.now()){
 const power=powerState(p,now),levels=skillLevels(p);
 let training=p.training_skill||null,ends=p.training_ends_at||null;
 if(training&&ends&&new Date(ends).getTime()<=now){
  const skill=SKILLS.find(x=>x.id===training);
  if(skill)levels[training]=Math.min(skill.levels.length,levels[training]+1);
  training=null;ends=null;
 }
 if(p.energy!==power.energy||Number(p.power_day)!==power.day||!p.power_updated_at||Math.abs(new Date(p.power_updated_at).getTime()-power.anchor)>=60000||p.training_skill!==training||SKILLS.some(s=>p["skill_"+s.id]!==levels[s.id])){
  const q=await c.query("UPDATE players SET energy=$1,power_updated_at=$2,power_day=$3,skill_eagle=$4,skill_wise=$5,training_skill=$6,training_ends_at=$7,skill_contacts=$8,skill_focus=$9,skill_resourceful=$10 WHERE id=$11 RETURNING *",[power.energy,new Date(power.anchor),power.day,levels.eagle,levels.wise,training,ends,levels.contacts,levels.focus,levels.resourceful,p.id]);
  return q.rows[0];
 }
 return p;
}
const melinaItem=id=>MELINA_ITEMS.find(x=>x.id===id);
function melinaOf(p){
  const owned=(p.melina_owned||[]).filter(id=>!!melinaItem(id));
  const equipped=new Map();
  for(const id of (p.melina_equipped||[])){const item=melinaItem(id);if(item&&owned.includes(id))equipped.set(item.slot,item)}
  const items=[...equipped.values()];
  const home=homeOf(p);
  return {owned,items,home,powerMax:Math.min(home.cap,home.basePower+items.reduce((sum,x)=>sum+x.powerCapacity,0)),comfort:home.comfort+items.reduce((sum,x)=>sum+x.comfort,0),collectionBonus:items.reduce((sum,x)=>sum+x.collectionBonus,0),donationBonus:items.reduce((sum,x)=>sum+x.donationBonus,0)};
}
const totalDonationBonus=p=>petBonus(p)+melinaOf(p).donationBonus+skillLevels(p).resourceful*3;
const collectionCans=(minutes,d,p)=>boundedRoll(minutes*d.rate*(100+melinaOf(p).collectionBonus+skillLevels(p).eagle*5)/100,.30);
const donationCents=(d,p)=>boundedRoll((250+(d.tier-1)*25)*(100+totalDonationBonus(p))/100*(80+cleanliness(p)*.2)/100,.30,1);
const nextMelinaEquipment=(p,item)=>[...melinaOf(p).items.filter(x=>x.slot!==item.slot).map(x=>x.id),item.id];


async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS players (
      id BIGSERIAL PRIMARY KEY, username VARCHAR(20) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL, cash INTEGER NOT NULL DEFAULT 25, cash_grosze INTEGER NOT NULL DEFAULT 0,
      cans INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0,
      energy INTEGER NOT NULL DEFAULT 100, hunger INTEGER NOT NULL DEFAULT 100,
      home TEXT NOT NULL DEFAULT 'Stołczyn', district TEXT NOT NULL DEFAULT 'stolczyn', last_action_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE players ADD COLUMN IF NOT EXISTS power_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE players ADD COLUMN IF NOT EXISTS power_day INTEGER;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_eagle INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_wise INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_contacts INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_focus INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_resourceful INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS cleanliness INTEGER NOT NULL DEFAULT 100;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_skill TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_ends_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS district TEXT NOT NULL DEFAULT 'stolczyn';
    ALTER TABLE players ADD COLUMN IF NOT EXISTS cash_grosze INTEGER NOT NULL DEFAULT 0 CHECK(cash_grosze BETWEEN 0 AND 99);
    ALTER TABLE players ALTER COLUMN home SET DEFAULT 'Stołczyn';
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_key TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS avatar_key TEXT NOT NULL DEFAULT 'avatar-1';
    ALTER TABLE players ADD COLUMN IF NOT EXISTS melina_owned TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
    ALTER TABLE players ADD COLUMN IF NOT EXISTS melina_equipped TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
    ALTER TABLE players ADD COLUMN IF NOT EXISTS melina_level INTEGER;
    WITH previous_homes AS (
      SELECT id, GREATEST(energy,100 + COALESCE((
        SELECT SUM(CASE item
          WHEN 'cardboard' THEN 40 WHEN 'mattress' THEN 80 WHEN 'cot' THEN 120
          WHEN 'mat' THEN 20 WHEN 'torn-rug' THEN 40 WHEN 'carpet' THEN 80
          WHEN 'crate' THEN 20 WHEN 'stool' THEN 60 WHEN 'table' THEN 100
          WHEN 'sack' THEN 20 WHEN 'trolley' THEN 50 WHEN 'cart' THEN 100
          ELSE 0 END) FROM unnest(melina_equipped) AS t(item)),0)) AS previous_capacity
      FROM players WHERE melina_level IS NULL
    )
    UPDATE players p SET melina_level=CASE WHEN h.previous_capacity>400 THEN 4 WHEN h.previous_capacity>300 THEN 3 WHEN h.previous_capacity>200 THEN 2 ELSE 1 END
    FROM previous_homes h WHERE p.id=h.id;
    ALTER TABLE players ALTER COLUMN melina_level SET DEFAULT 1;
    ALTER TABLE players ALTER COLUMN melina_level SET NOT NULL;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS owned_pets TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
    UPDATE players SET home='Stołczyn' WHERE home='Dworzec';
    CREATE TABLE IF NOT EXISTS city_map_cache (
      id INTEGER PRIMARY KEY CHECK(id=1), data JSONB NOT NULL, fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS collection_jobs (
      player_id BIGINT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
      district TEXT NOT NULL, started_at TIMESTAMPTZ NOT NULL, ends_at TIMESTAMPTZ NOT NULL,
      minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 720), reward_cans INTEGER NOT NULL,
      reward_xp INTEGER NOT NULL
    );
    ALTER TABLE collection_jobs DROP CONSTRAINT IF EXISTS collection_jobs_minutes_check;
    ALTER TABLE collection_jobs ADD CONSTRAINT collection_jobs_minutes_check CHECK(minutes BETWEEN 1 AND 720);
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
const publicPlayer = p => ({ id: p.id, username: p.username, avatarKey:avatarOf(p), cleanliness:cleanliness(p), melina:melinaOf(p), cash: p.cash + (p.cash_grosze||0)/100, cashCents:p.cash*100+(p.cash_grosze||0), cans: p.cans, xp: p.xp, level: Math.floor(p.xp / 100) + 1, energy: Math.min(p.energy,melinaOf(p).powerMax), powerMax:melinaOf(p).powerMax, comfort:melinaOf(p).comfort, powerNextAt:new Date(p.power_updated_at||Date.now()).getTime()+3600000, skills:publicSkills(p), hunger: p.hunger, home: p.home, pet:petOf(p), ownedPets:p.owned_pets||[], district: districtById(p.district) || DISTRICTS[0] });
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
const publicJob = j => j ? {district:districtById(j.district),startedAt:new Date(j.started_at).toISOString(),endsAt:new Date(j.ends_at).toISOString(),minutes:j.minutes} : null;
async function getJob(db,id){return (await db.query("SELECT * FROM collection_jobs WHERE player_id=$1",[id])).rows[0]||null;}
class GameError extends Error {constructor(message,status=400){super(message);this.status=status;}}
async function withPlayer(req,res,fn){
  const c=await pool.connect();
  try{
    await c.query("BEGIN");
    const q=await c.query("SELECT * FROM players WHERE id=$1 FOR UPDATE",[req.session.playerId]);
    if(!q.rows[0])throw new GameError("Zaloguj się ponownie.",401);
    const result=await fn(c,await settlePlayer(c,q.rows[0]));
    await c.query("COMMIT");
    res.json({...result,serverNow:Date.now()});
  }catch(e){await c.query("ROLLBACK");if(e instanceof GameError)return res.status(e.status).json({error:e.message});console.error(e);return res.status(500).json({error:"Błąd serwera. Spróbuj ponownie."});}
  finally{c.release();}
}
function checkDistrict(d,p){if(!d)throw new GameError("Nieznana dzielnica.");if(publicPlayer(p).level<d.minLevel)throw new GameError("Wymagany poziom "+d.minLevel+".");}
app.get("/api/me", async (req,res) => {
  if(!req.session.playerId)return res.json({player:null,job:null,serverNow:Date.now()});
  return withPlayer(req,res,async(c,p)=>({player:publicPlayer(p),job:publicJob(await getJob(c,p.id))}));
});
app.post("/api/profile/avatar",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const key=req.body?.avatarKey;
  if(!AVATAR_KEYS.includes(key))throw new GameError("Wybierz awatar z dostępnych w grze.");
  const result=await c.query("UPDATE players SET avatar_key=$1 WHERE id=$2 RETURNING *",[key,p.id]);
  return {avatarKey:avatarOf(result.rows[0]),message:"Awatar zapisany."};
}));
app.get("/api/skills",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>({catalog:SKILLS,player:publicPlayer(p)})));
app.post("/api/skills/start",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const skill=SKILLS.find(x=>x.id===req.body?.id);
 if(!skill)throw new GameError("Nieznana umiejętność.");
 if(p.training_skill)throw new GameError("Najpierw ukończ rozpoczętą naukę.");
 const next=skill.levels[skillLevels(p)[skill.id]];
 if(!next)throw new GameError("Masz już maksymalny poziom.");
 const balance=p.cash*100+(p.cash_grosze||0);
 if(balance<next.priceCents)throw new GameError("Nie masz wystarczającej gotówki.");
 const left=balance-next.priceCents,ends=new Date(Date.now()+trainingSeconds(next,p)*1000);
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,training_skill=$3,training_ends_at=$4 WHERE id=$5 RETURNING *",[Math.floor(left/100),left%100,skill.id,ends,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Rozpoczęto naukę: "+skill.name+" — poziom "+next.level+"."};
}));
app.get("/api/melina",auth,(_req,res)=>res.json({items:MELINA_ITEMS,slots:MELINA_SLOTS,homes:HOMES}));
app.post("/api/melina/upgrade",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const home=homeOf(p),next=HOMES[home.level];
 if(!next)throw new GameError("Masz już najwyższy poziom meliny.");
 if(req.body?.id!==next.level)throw new GameError("Wybierz kolejny poziom meliny.");
 if(p.xp<next.minXP)throw new GameError("Wymagane "+next.minXP+" XP.");
 if(skillLevels(p).contacts<next.contacts)throw new GameError("Wymagane Uliczne znajomości, poziom "+next.contacts+".");
 const balance=p.cash*100+(p.cash_grosze||0);
 if(balance<next.priceCents)throw new GameError("Nie masz wystarczającej gotówki.");
 const left=balance-next.priceCents;
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,melina_level=$3 WHERE id=$4 RETURNING *",[Math.floor(left/100),left%100,next.level,p.id]);
 return {player:publicPlayer(await settlePlayer(c,q.rows[0])),message:"Przeprowadzka: "+next.name+". Wyposażenie zabrano ze sobą."};
}));
app.post("/api/melina/wash",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(cleanliness(p)>=100)throw new GameError("Jesteś już czysty.");
 if(p.energy<3)throw new GameError("Potrzebujesz 3 MP.");
 if(await getJob(c,p.id))throw new GameError("Najpierw zakończ zbieranie.");
 const q=await c.query("UPDATE players SET energy=energy-3,cleanliness=LEAST(100,cleanliness+$1) WHERE id=$2 RETURNING *",[25+homeOf(p).level*10,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Udało się odświeżyć."};
}));
app.post("/api/melina/buy",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const item=melinaItem(req.body?.id);
  if(!item)throw new GameError("Nieznany przedmiot.");
  if((p.melina_owned||[]).includes(item.id))throw new GameError("Masz już ten przedmiot.");
  if(p.xp<item.minXP)throw new GameError("Wymagane "+item.minXP+" XP.");
  const balance=p.cash*100+(p.cash_grosze||0);
  if(balance<item.priceCents)throw new GameError("Nie masz wystarczającej gotówki.");
  const left=balance-item.priceCents;
  const result=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,melina_owned=array_append(melina_owned,$3),melina_equipped=$4::text[] WHERE id=$5 RETURNING *",[Math.floor(left/100),left%100,item.id,nextMelinaEquipment(p,item),p.id]);
  return {player:publicPlayer(await settlePlayer(c,result.rows[0])),message:"Kupiono i ustawiono: "+item.name+"."};
}));
app.post("/api/melina/equip",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const item=melinaItem(req.body?.id);
  if(!item||!(p.melina_owned||[]).includes(item.id))throw new GameError("Najpierw kup ten przedmiot.");
  const result=await c.query("UPDATE players SET melina_equipped=$1::text[] WHERE id=$2 RETURNING *",[nextMelinaEquipment(p,item),p.id]);
  return {player:publicPlayer(await settlePlayer(c,result.rows[0])),message:"Ustawiono: "+item.name+"."};
}));
app.post("/api/melina/remove",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const item=melinaItem(req.body?.id),equipped=melinaOf(p).items;
  if(!item||!equipped.some(x=>x.id===item.id))throw new GameError("Ten przedmiot nie jest ustawiony.");
  const result=await c.query("UPDATE players SET melina_equipped=$1::text[] WHERE id=$2 RETURNING *",[equipped.filter(x=>x.id!==item.id).map(x=>x.id),p.id]);
  return {player:publicPlayer(await settlePlayer(c,result.rows[0])),message:"Schowano: "+item.name+"."};
}));
app.get("/api/pets",auth,(_req,res)=>res.json({pets:PETS}));
app.post("/api/pets/buy",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const pet=petById(req.body?.id);
  if(!pet)throw new GameError("Nieznany zwierzak.");
  if((p.owned_pets||[]).includes(pet.id))throw new GameError("Masz już tego zwierzaka.");
  if(p.xp<pet.minXP)throw new GameError("Wymagane "+pet.minXP+" XP.");
  const balance=p.cash*100+(p.cash_grosze||0);
  if(balance<pet.priceCents)throw new GameError("Nie masz wystarczającej gotówki.");
  const left=balance-pet.priceCents;
  const result=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,pet_key=$3,owned_pets=array_append(owned_pets,$3) WHERE id=$4 RETURNING *",[Math.floor(left/100),left%100,pet.id,p.id]);
  return {player:publicPlayer(result.rows[0]),message:"Twój nowy kompan: "+pet.name+"!"};
}));
app.post("/api/pets/activate",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const pet=petById(req.body?.id);
  if(!pet||!(p.owned_pets||[]).includes(pet.id))throw new GameError("Najpierw przygarnij tego zwierzaka.");
  const result=await c.query("UPDATE players SET pet_key=$1 WHERE id=$2 RETURNING *",[pet.id,p.id]);
  return {player:publicPlayer(result.rows[0]),message:pet.name+" jest teraz Twoim kompanem."};
}));
app.get("/api/districts", (_req,res) => res.json({city:"Szczecin",start:"stolczyn",districts:DISTRICTS,maxMinutes:MINUTES_MAX}));
const NEWS=[
 ["Stołczyn","Wielkie liczenie puszek","Podwórkowa komisja doliczyła się 47 puszek. Czterdziesta ósma okazała się skarbonką, więc wynik oprotestowano."],
 ["Wały Chrobrego","Gołębie przejmują taras","Mewy twierdzą, że mają pierwszeństwo. Gołębie złożyły protest i zażądały okruszków w ramach odszkodowania."],
 ["Pogodno","Rekord w zamiataniu chodnika","Pan Zamiatacz ukończył trzy ulice, po czym wiatr zwrócił mu całą pracę. Będzie rewanż."],
 ["Niebuszewo","Pies dyrektorem podwórka","Po jednogłośnym szczeknięciu przyznano mu stanowisko. Pierwszą decyzją było wydłużenie przerwy na drapanie."],
 ["Dąbie","Żeglarze wypatrują skarbu","Znaleziono kapsel, trzy patyki i mapę do sklepu. Wyprawę uznano za udaną."],
 ["Centrum","Tramwaj na urlopie","W naszej fikcyjnej redakcji tramwaj poprosił o dzień wolny. Powód: przemęczenie ciągłym jeżdżeniem po szynach."],
 ["Warszewo","Odkryto tajemnicze wzgórze","Okazało się, że to sterta liści. Trwa spór, czy zdobywcy należy się odznaka."],
 ["Skolwin","Konkurs na najgłośniejsze dzień dobry","Zwycięzca obudził trzy koty i zegar. Zegar nie kryje oburzenia."],
 ["Żelechowa","Ławka miesiąca","Głosowanie zakończyło się remisem. Obie ławki przyjęły wynik na siedząco."],
 ["Stare Miasto","Kapsel z epoki","Miejscowy archeolog oznajmił, że pochodzi z wczoraj. Odkrycie wzbudziło ogromne emocje w kiosku."],
 ["Słoneczne","Słońce na wezwanie","Osiedlowy komitet zamówił pogodę. Chmury odpowiedziały, że rozpatrzą wniosek po weekendzie."],
 ["Pomorzany","Kartonowy wieżowiec","Architekt-amator postawił trzy piętra z kartonów. Czwartym piętrem zainteresował się wiatr."],
 ["Golęcino-Gocław","Mewa odmawia oddania kluczy","Mewy odprawiły naradę na dachu. Ustalono, że błyszczące rzeczy są ważniejsze od protokołu."],
 ["Jasne Błonia","Kasztan poszukiwany","W sprawie zaginionego kasztana przesłuchano dwa drzewa i jedną wiewiórkę. Wiewiórka milczy."],
 ["Krzekowo","Wielka debata o płocie","Sąsiedzi przez godzinę ustalali kolor. Płot w tym czasie zdążył zostać kwietnikiem."],
 ["Bukowe-Klęskowo","Wiewiórki otwierają bank","Oprocentowanie wypłacają w orzechach. Jedynym wymogiem jest posiadanie ogona."],
 ["Stołczyn","Kiosk wprowadza innowacje","Właściciel przesunął ladę o pół metra. Według klientów kolejka wygląda teraz bardzo nowocześnie."],
 ["Łasztownia","Dźwigozaury na naradzie","Trzy dźwigi stanęły obok siebie. Plotkarze widzą spisek, redakcja widzi trzy dźwigi."],
 ["Jezioro Dąbie","Zawody w patrzeniu na wodę","Sędziowie ogłosili remis. Żaden zawodnik nie odważył się pierwszy mrugnąć."],
 ["Śródmieście","Puszkowy horoskop","Kto dziś spotka pustą puszkę, ten powinien ją zebrać. Nad resztą horoskopu redakcja nadal pracuje."],
 ["Stołczyn","Skarb z podwórka","Pod ławką znaleziono trzy kapsle i śrubkę. Śrubka została honorowym członkiem ekipy."],
 ["Skolwin","Wiatr przenosi gazetę","Gazeta odwiedziła pół osiedla, zanim wpadła pod płot. Uznano ją za najbardziej mobilnego reportera."],
 ["Dąbie","Mewa nad skupem","Mewa upuściła kapsel przed skupem i czekała na wypłatę. Kasjer odmówił, powołując się na brak dowodu osobistego."],
 ["Niebuszewo","Kolejka do ławki","Z powodu dobrej pogody utworzono nieformalną listę rezerwacji. Pierwsze miejsce zajęła reklamówka."],
 ["Centrum","Zaginiony grosz","Moneta potoczyła się pod krawężnik. Miejscowi poszukiwacze złota już szykują wyprawę."],
 ["Pogodno","Wielka narada pod płotem","Dwa gołębie i sąsiad zgodnie stwierdzili, że pogoda mogłaby być odrobinę lepsza."],
 ["Pomorzany","Wózek na przeglądzie","Wózek do puszek skrzypi w dwóch tonacjach. Mechanik orzekł, że to wyposażenie muzyczne."],
 ["Słoneczne","Kiosk bez drobnych","Właściciel zaproponował rozliczenie kapslami. Komisja osiedlowa analizuje kurs wymiany."],
 ["Warszewo","Górka pełna puszek","Podczas wyprawy znaleziono puszkę na samym szczycie. Została odznaczona za wytrwałość."],
 ["Krzekowo","Taboret na wietrze","Stary taboret sam przesunął się po chodniku o pół metra. Właściciel twierdzi, że to nowy model z napędem."]
];
// Two editions per six-minute block. A deterministic random split always gives
// both intervals 60–300 seconds, synchronized across users and server restarts.
const NEWS_BLOCK_MS=360000;
function newsSplit(block){
  const n=createHmac("sha256",process.env.SESSION_SECRET).update("local-news-v2:"+block).digest().readUInt32BE(0);
  return 60000+n%240001;
}
function newsStart(tick){
  const block=Math.floor(tick/2);
  return block*NEWS_BLOCK_MS+(tick%2?newsSplit(block):0);
}
function newsAt(now=Date.now()){
  const block=Math.floor(now/NEWS_BLOCK_MS),start=block*NEWS_BLOCK_MS,split=start+newsSplit(block),tick=block*2+(now>=split?1:0);
  return {tick,fiction:true,nextAt:newsStart(tick+1),serverNow:now,items:[0,1,2].map(i=>{
    const edition=tick-i,index=((edition*7)%NEWS.length+NEWS.length)%NEWS.length;
    const [place,title,body]=NEWS[index];
    return {place,title,body,publishedAt:newsStart(edition)};
  })};
}
app.get("/api/news",(_req,res)=>res.json(newsAt()));
app.get("/api/market",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>marketQuote(Date.now(),p.district,skillLevels(p).wise===1)));
app.post("/api/districts/travel",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const d=districtById(req.body?.district);checkDistrict(d,p);
  if(await getJob(c,p.id))throw new GameError("Najpierw zakończ i odbierz zbieranie puszek.");
  const q=await c.query("UPDATE players SET district=$1 WHERE id=$2 RETURNING *",[d.id,p.id]);
  return {player:publicPlayer(q.rows[0]),message:"Jesteś teraz na osiedlu: "+d.name+"."};
}));
app.get("/api/collection",auth,async(req,res)=>res.json({job:publicJob(await getJob(pool,req.session.playerId)),serverNow:Date.now()}));
app.post("/api/collection/start",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const d=districtById(req.body?.district),minutes=req.body?.minutes;
  checkDistrict(d,p);
  if(!Number.isInteger(minutes)||minutes<1||minutes>MINUTES_MAX)throw new GameError("Wybierz od 1 do 720 minut.");
  if(await getJob(c,p.id))throw new GameError("Masz już rozpoczęte zbieranie.");
  const cost=Math.ceil(minutes/15);
  if(p.energy<cost)throw new GameError("Brakuje MenelPower. Potrzebujesz "+cost+" MP.");
  const started=new Date(),ends=new Date(started.getTime()+minutes*60000);
  const result=await c.query("INSERT INTO collection_jobs(player_id,district,started_at,ends_at,minutes,reward_cans,reward_xp) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",[p.id,d.id,started,ends,minutes,collectionCans(minutes,d,p),collectionXP(minutes,d)]);
  const q=await c.query("UPDATE players SET district=$1,energy=energy-$2,cleanliness=GREATEST(0,cleanliness-$4) WHERE id=$3 RETURNING *",[d.id,cost,p.id,Math.min(24,Math.ceil(minutes/30))]);
  return {job:publicJob(result.rows[0]),player:publicPlayer(q.rows[0]),message:"Rozpoczęto zbieranie na osiedlu "+d.name+"."};
}));
app.post("/api/collection/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const job=await getJob(c,p.id);
  if(!job)throw new GameError("Nie masz rozpoczętego zbierania.");
  if(Date.now()<new Date(job.ends_at).getTime())throw new GameError("Zbieranie jeszcze trwa.");
  const q=await c.query("UPDATE players SET cans=cans+$1,xp=xp+$2 WHERE id=$3 RETURNING *",[job.reward_cans,job.reward_xp,p.id]);
  await c.query("DELETE FROM collection_jobs WHERE player_id=$1",[p.id]);
  await c.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,'collection',$2)",[p.id,job.reward_cans]);
  return {job:null,reward:{cans:job.reward_cans,xp:job.reward_xp},player:publicPlayer(q.rows[0]),message:"Zebrano "+job.reward_cans+" puszek i "+job.reward_xp+" XP!"};
}));
app.post("/api/collection/cancel",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const job=await getJob(c,p.id);
  if(!job)throw new GameError("Nie ma zbierania do przerwania.");
  if(Date.now()>=new Date(job.ends_at).getTime())throw new GameError("Zbieranie ukończone. Odbierz puszki.");
  await c.query("DELETE FROM collection_jobs WHERE player_id=$1",[p.id]);
  return {job:null,player:publicPlayer(p),message:"Przerwano zbieranie bez nagrody."};
}));
app.post("/api/cans/sell",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const quantity=req.body?.quantity;
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>p.cans)throw new GameError("Podaj liczbę posiadanych puszek.");
  const quote=marketQuote(Date.now(),p.district,skillLevels(p).wise===1);
  if(req.body?.tick!==quote.tick || req.body?.district!==p.district)throw new GameError("Kurs właśnie się zmienił. Sprawdź aktualną cenę i ponów sprzedaż.",409);
  const amount=quantity*quote.priceCents;
  const total=(p.cash_grosze||0)+amount;
  const q=await c.query("UPDATE players SET cans=cans-$1,cash=cash+$2,cash_grosze=$3 WHERE id=$4 RETURNING *",[quantity,Math.floor(total/100),total%100,p.id]);
  await c.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,'can_sale_cents',$2)",[p.id,amount]);
  return {player:publicPlayer(q.rows[0]),market:quote,message:"Sprzedano "+quantity+" puszek za "+(amount/100).toFixed(2).replace(".",",")+" zł."};
}));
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
  const r=await pool.query("SELECT username,cash,cash_grosze,xp FROM players ORDER BY xp DESC,cash DESC,cash_grosze DESC LIMIT 20");
  res.json({players:r.rows.map(p=>({username:p.username,cash:p.cash+(p.cash_grosze||0)/100,xp:p.xp,level:Math.floor(p.xp/100)+1}))});
});
app.get("/api/shop", (_req,res)=>res.json({items:[
  {key:"coat",name:"Ciepły płaszcz",price:60,description:"Trochę godności na zimę."},
  {key:"carton",name:"Karton deluxe",price:90,description:"Lepszy kąt do spania."}
]}));
app.get("/api/inventory",auth,async(req,res)=>{
  const r=await pool.query("SELECT item_key AS key,item_name AS name,quantity FROM inventory WHERE player_id=$1 ORDER BY id",[req.session.playerId]);
  res.json({items:r.rows});
});
app.post("/api/action/:type",auth,async(req,res)=>{
  if(req.params.type==="cans")return res.status(400).json({error:"Wybierz dzielnicę i czas zbierania na mapie."});
  if(req.params.type==="music")return res.status(410).json({error:"Granie na ulicy zostało wyłączone."});
  const actions={
    beg:{cans:0,energy:5}
  };
  const a=Object.hasOwn(actions,req.params.type)?actions[req.params.type]:null; if(!a) return res.status(404).json({error:"Nieznana akcja."});
  const client=await pool.connect();
  try {
    await client.query("BEGIN");
    const q=await client.query("SELECT * FROM players WHERE id=$1 FOR UPDATE",[req.session.playerId]);
    const p=await settlePlayer(client,q.rows[0]);
    const actionDistrict=districtById(req.body?.district || p.district);
    if(!actionDistrict||publicPlayer(p).level<actionDistrict.minLevel){await client.query("ROLLBACK");return res.status(400).json({error:"Ta dzielnica jest dla Ciebie niedostępna."});}
    if(await getJob(client,p.id)){await client.query("ROLLBACK");return res.status(400).json({error:"Najpierw zakończ zbieranie puszek."});}
    if(p.last_action_at && Date.now()-new Date(p.last_action_at).getTime()<8000) { await client.query("ROLLBACK"); return res.status(429).json({error:"Złap oddech. Spróbuj za kilka sekund."}); }
    if(p.energy<a.energy) { await client.query("ROLLBACK"); return res.status(400).json({error:"Brakuje MenelPower. Odzyskujesz 3 MP na godzinę."}); }
    const rewardCents=donationCents(actionDistrict,p),rewardXP=randomInt(4,7),total=(p.cash_grosze||0)+rewardCents;
    await client.query("UPDATE players SET cash=cash+$1,cash_grosze=$7,cans=cans+$2,xp=xp+$3,energy=GREATEST(0,energy-$4),hunger=GREATEST(0,hunger-2),last_action_at=NOW(),district=$6 WHERE id=$5",[Math.floor(total/100),a.cans,rewardXP,a.energy,p.id,actionDistrict.id,total%100]);
    await client.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,$2,$3)",[p.id,"beg_cents",rewardCents]);
    await client.query("COMMIT");
    const updated=await pool.query("SELECT * FROM players WHERE id=$1",[p.id]);
    res.json({message:"Otrzymano "+(rewardCents/100).toFixed(2).replace(".",",")+" zł i "+rewardXP+" XP"+(totalDonationBonus(p)?" (z bonusem +"+totalDonationBonus(p)+"%)":"")+".",player:publicPlayer(updated.rows[0])});
  } catch(e) { await client.query("ROLLBACK"); throw e; } finally { client.release(); }
});
app.post("/api/shop/buy",auth,async(req,res)=>{
  const items={coat:{name:"Ciepły płaszcz",price:60},carton:{name:"Karton deluxe",price:90}};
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

