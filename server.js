const express = require("express");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const { createHmac, randomInt } = require("node:crypto");
const { rateLimit } = require("express-rate-limit");
const {xpForLevel,levelForXP,progressForXP,STARTER_PACK,SUPPLIES,condition,efficiency,showerPrice,decay,loot,mergeSupplies}=require("./supplies.cjs");

const {COLLECTIBLES,getCollectible,rollCollectible,rollDonationCollectible}=require("./collectibles.cjs");
const {PVP,resolveDuel,duelRewards}=require("./pvp.cjs");
const X48=require("./expansion-48.cjs");
const X55=require("./expansion-55.cjs");
const X56=require("./expansion-56.cjs"), R56=require("./expansion-56-routes.cjs");
const Email57=require("./email-auth-57.cjs");
const X65=require("./expansion-65.cjs");
const X70=require("./expansion-70.cjs");
const Premium81=require("./premium81.cjs");
const ZK=require("./premium82.cjs");

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSLMODE === "require" ? { rejectUnauthorized: false } : false
});
const app = express();
app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
Premium81.attachWebhook(app,express,pool);
app.use(express.json({ limit: "20kb" }));
app.use(session({
  store: new PgSession({ pool, tableName: "user_sessions", createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: "auto", maxAge: 1000 * 60 * 60 * 24 * 14 }
}));
app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 90, standardHeaders: true, legacyHeaders: false }));
app.use("/api",X65.guard(pool));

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
    "minLevel": 5,
    "rate": 3,
    "tier": 3,
    "x": 40,
    "y": 43
  },
  {
    "id": "niebuszewo",
    "name": "Niebuszewo",
    "description": "Ulice, kamienice i codzienny rytm miasta.",
    "minLevel": 7,
    "rate": 3,
    "tier": 3,
    "x": 24,
    "y": 52
  },
  {
    "id": "warszewo",
    "name": "Warszewo",
    "description": "Wyprawa w wyżej położone rejony Szczecina.",
    "minLevel": 45,
    "rate": 6,
    "tier": 6,
    "x": 17,
    "y": 26
  },
  {
    "id": "centrum",
    "name": "Centrum",
    "description": "Ruchliwe ulice i miejski zgiełk.",
    "minLevel": 12,
    "rate": 4,
    "tier": 4,
    "x": 37,
    "y": 62
  },
  {
    "id": "stare-miasto",
    "name": "Stare Miasto",
    "description": "Spacer w stronę zabytków i nadodrzańskich bulwarów.",
    "minLevel": 16,
    "rate": 4,
    "tier": 4,
    "x": 49,
    "y": 74
  },
  {
    "id": "pogodno",
    "name": "Pogodno",
    "description": "Zielone ulice i spokojniejsze zaułki.",
    "minLevel": 32,
    "rate": 5,
    "tier": 5,
    "x": 15,
    "y": 73
  },
  {
    "id": "pomorzany",
    "name": "Pomorzany",
    "description": "Południowa część miejskiej wyprawy.",
    "minLevel": 9,
    "rate": 3,
    "tier": 3,
    "x": 31,
    "y": 89
  },
  {
    "id": "dabie",
    "name": "Dąbie",
    "description": "Wypad na prawobrzeże, w okolice jeziora.",
    "minLevel": 3,
    "rate": 2,
    "tier": 2,
    "x": 78,
    "y": 59
  },
  {
    "id": "sloneczne",
    "name": "Słoneczne",
    "description": "Osiedlowe ścieżki po drugiej stronie Odry.",
    "minLevel": 18,
    "rate": 4,
    "tier": 4,
    "x": 72,
    "y": 77
  },
  {
    "id": "krzekowo",
    "name": "Krzekowo-Bezrzecze",
    "description": "Zachodnia dzielnica miasta.",
    "minLevel": 23,
    "rate": 5,
    "tier": 5,
    "x": 13,
    "y": 64
  },
  {
    "id": "bukowe",
    "name": "Bukowe-Klęskowo",
    "description": "Zielone zakątki na prawobrzeżu.",
    "minLevel": 26,
    "rate": 5,
    "tier": 5,
    "x": 84,
    "y": 91
  },
  {"id": "gumience", "name": "Gumieńce", "description": "Zabudowa osiedlowa, przystanki i ruchliwe ulice zachodniego Szczecina.", "minLevel": 1, "rate": 4, "tier": 4, "x": 16, "y": 58},
  {"id": "arkonskie", "name": "Arkońskie", "description": "Osiedlowe ulice i zielone zakątki na skraju Lasu Arkońskiego.", "minLevel": 1, "rate": 4, "tier": 4, "x": 24, "y": 40},
  {"id": "plonia", "name": "Płonia", "description": "Spokojniejsze okolice na południowo-wschodnim krańcu miasta.", "minLevel": 1, "rate": 2, "tier": 2, "x": 79, "y": 84},
  {"id": "zdroje", "name": "Zdroje", "description": "Prawobrzeżna dzielnica na skraju Puszczy Bukowej.", "minLevel": 1, "rate": 4, "tier": 4, "x": 49, "y": 74},
  {"id": "podjuchy", "name": "Podjuchy", "description": "Południowa dzielnica między Odrą a leśnymi wzgórzami.", "minLevel": 1, "rate": 3, "tier": 3, "x": 43, "y": 80},
  {"id": "osow", "name": "Osów", "description": "Ciche ulice w północno-zachodniej części miasta.", "minLevel": 1, "rate": 3, "tier": 3, "x": 22, "y": 30},
  {"id": "zalom", "name": "Załom", "description": "Wschodni zakątek Szczecina w pobliżu lasów i kolei.", "minLevel": 1, "rate": 2, "tier": 2, "x": 78, "y": 51}
];
// Travel distances use the same approximate map centres as the game map.
const mapAreas=require("./public/map-data").areas;
const routeBetween=(from,to)=>{
 const a=mapAreas.find(x=>x.id===from)?.center,b=mapAreas.find(x=>x.id===to)?.center;
 if(!a||!b||from===to)return null;
 const minutes=Math.max(2,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/20));
 return {minutes,fareCents:100+Math.ceil(minutes/4)*50};
};
for(const district of DISTRICTS){district.minLevel=1;district.routes=Object.fromEntries(DISTRICTS.filter(d=>d.id!==district.id).map(d=>[d.id,routeBetween(district.id,d.id)]));}
const TRAVEL_FINE_CENTS=1500;
const caughtOnTravel=mode=>mode==="free"&&randomInt(0,100)<5;
const journeyOf=p=>p.travel_destination?{destination:districtById(p.travel_destination),origin:districtById(p.district),mode:p.travel_mode,startedAt:p.travel_started_at,endsAt:p.travel_ends_at}:null;
const MINUTES_MAX=720;
const MARKET_INTERVAL=5*60*1000;
const WEATHER_INTERVAL=60*60*1000;
const POTENTIAL_INTERVAL=30*60*1000;
let cachedPotential=null;
function districtPotentialAt(now=Date.now()){
 const tick=Math.floor(now/POTENTIAL_INTERVAL);
 if(cachedPotential?.tick===tick)return cachedPotential;
 // Shared, deterministic random ordering per slot. The alternating 5-point
 // offset ensures each district changes at every half-hour boundary.
 const order=DISTRICTS.map(d=>({id:d.id,key:createHmac("sha256",process.env.SESSION_SECRET).update("collection-potential-v1:"+tick+":"+d.id).digest("hex")})).sort((a,b)=>a.key.localeCompare(b.key)||a.id.localeCompare(b.id));
 const values=Object.fromEntries(order.map((d,i)=>[d.id,55+Math.floor(i*130/Math.max(1,order.length-1))+(tick%2?5:0)]));
 return cachedPotential={tick,nextAt:(tick+1)*POTENTIAL_INTERVAL,values};
}
function publicDistrict(d,now=Date.now()){const snapshot=districtPotentialAt(now);return {...d,potential:snapshot.values[d.id]??100,potentialNextAt:snapshot.nextAt};}

const WEATHER=[
 {id:"clear",name:"Przejaśnienia",bonus:12},
 {id:"cloud",name:"Pochmurno",bonus:0},
 {id:"drizzle",name:"Mżawka",bonus:-8},
 {id:"rain",name:"Ulewa",bonus:-15},
 {id:"wind",name:"Silny wiatr",bonus:-5},
 {id:"sun",name:"Słonecznie",bonus:15}
];
let liveWeather56=null;const marketAdjustments56=new Map();
function weatherAt(now=Date.now()){
 if(liveWeather56&&now-liveWeather56.updatedAt<2*3600000)return {...liveWeather56,nextAt:liveWeather56.updatedAt+15*60000};
 const tick=Math.floor(now/WEATHER_INTERVAL);
 const index=createHmac("sha256",process.env.SESSION_SECRET).update("szczecin-weather-v1:"+tick).digest().readUInt32BE(0)%WEATHER.length;
 return {...WEATHER[index],source:"symulacja",nextAt:(tick+1)*WEATHER_INTERVAL,tick};
}
const cartRentalCost=minutes=>Math.max(5,Math.ceil(minutes*50/60));
const marketPrice = (tick,id="stolczyn") => X56.clamp(3 + createHmac("sha256",process.env.SESSION_SECRET).update("can-market-v1:"+tick+(id==="stolczyn"?"":":"+id)).digest().readUInt32BE(0)%18+(marketAdjustments56.get(tick)||0),3,20);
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
const collectionXP=(minutes,d)=>boundedRoll(minutes/10*(1+d.tier),.15,1);
const districtById = id => DISTRICTS.find(d => d.id === id);
// Independent economy tuned for Szczecin Reborn; bonus is a percentage of the base donation.
const {PETS}=require("./pets.cjs");
const petById = id => PETS.find(p=>p.id===id);
const {INSTRUMENTS,musicBalance,PET_STATS,trainedPet,trainingQuote,petTrainingState,finishedTraining}=require("./music-training.cjs");
const petOf = p => trainedPet(p,petById(p.pet_key));
const petBonus = p => petOf(p)?.donationBonus||0;
const avatarOf = () => "avatar-1";
const MELINA_SLOTS = [{id:"bed",name:"Spanie"},{id:"rug",name:"Dywan"},{id:"furniture",name:"Meble"},{id:"gear",name:"Sprzęt do puszek"}];
const MELINA_ITEMS = [
  {
    "id": "cardboard",
    "name": "Karton z gazetami",
    "slot": "bed",
    "priceCents": 250,
    "collectionBonus": 1,
    "donationBonus": 0,
    "description": "Odrobina izolacji od zimnej podłogi."
  },
  {
    "id": "mattress",
    "name": "Stary materac",
    "slot": "bed",
    "priceCents": 1400,
    "collectionBonus": 3,
    "donationBonus": 1,
    "description": "Sprężyny pamiętają lepsze czasy."
  },
  {
    "id": "cot",
    "name": "Łóżko z odzysku",
    "slot": "bed",
    "priceCents": 7000,
    "collectionBonus": 6,
    "donationBonus": 2,
    "description": "Krzywe, ale można się porządnie wyspać."
  },
  {
    "id": "mat",
    "name": "Wytarta wycieraczka",
    "slot": "rug",
    "priceCents": 200,
    "collectionBonus": 0,
    "donationBonus": 1,
    "description": "Pierwszy krok ku domowym luksusom."
  },
  {
    "id": "torn-rug",
    "name": "Dziurawy dywan",
    "slot": "rug",
    "priceCents": 1800,
    "collectionBonus": 0,
    "donationBonus": 4,
    "description": "Wzór elegancki, tylko miejscami go brakuje."
  },
  {
    "id": "carpet",
    "name": "Dywan po sąsiadach",
    "slot": "rug",
    "priceCents": 6500,
    "collectionBonus": 1,
    "donationBonus": 7,
    "description": "Jeszcze trochę pachnie poprzednią epoką."
  },
  {
    "id": "crate",
    "name": "Skrzynka po owocach",
    "slot": "furniture",
    "priceCents": 350,
    "collectionBonus": 0,
    "donationBonus": 1,
    "description": "Stolik, szafka i krzesło w jednym."
  },
  {
    "id": "stool",
    "name": "Kulawy taboret",
    "slot": "furniture",
    "priceCents": 2000,
    "collectionBonus": 1,
    "donationBonus": 3,
    "description": "Siedzenie wymaga odrobiny równowagi."
  },
  {
    "id": "table",
    "name": "Stół z odzysku",
    "slot": "furniture",
    "priceCents": 8500,
    "collectionBonus": 2,
    "donationBonus": 6,
    "description": "Szuflada działa po odpowiednim kopnięciu."
  },
  {
    "id": "sack",
    "name": "Worek po ziemniakach",
    "slot": "gear",
    "priceCents": 450,
    "collectionBonus": 3,
    "donationBonus": 0,
    "description": "Pomieści więcej puszek niż kieszenie."
  },
  {
    "id": "trolley",
    "name": "Stary wózek na kółkach",
    "slot": "gear",
    "priceCents": 3000,
    "collectionBonus": 8,
    "donationBonus": 0,
    "description": "Wreszcie nie trzeba wszystkiego nosić."
  },
  {
    "id": "cart",
    "name": "Wózek sklepowy z odzysku",
    "slot": "gear",
    "priceCents": 14000,
    "collectionBonus": 14,
    "donationBonus": 0,
    "description": "Podwórkowy król zbierania puszek."
  }
];
MELINA_ITEMS.push(...[{"id": "blanket-bed", "name": "Prycza z wełnianym kocem", "slot": "bed", "priceCents": 120000,
 "collectionBonus": 9, "donationBonus": 3, "description": "Rzadkie wyposażenie z odzysku. Zwiększa potencjał Twojej meliny."}, {"id": "quilt-bed", "name": "Łóżko z grubą pierzyną", "slot": "bed", "priceCents": 1100000,
 "collectionBonus": 14, "donationBonus": 5, "description": "Rzadkie wyposażenie z odzysku. Zwiększa potencjał Twojej meliny."}, {"id": "rag-rug", "name": "Dywan ze ścinków", "slot": "rug", "priceCents": 95000,
 "collectionBonus": 4, "donationBonus": 3, "description": "Rzadkie wyposażenie z odzysku. Zwiększa potencjał Twojej meliny."}, {"id": "old-persian", "name": "Perski dywan z wystawki", "slot": "rug", "priceCents": 850000,
 "collectionBonus": 8, "donationBonus": 7, "description": "Rzadkie wyposażenie z odzysku. Zwiększa potencjał Twojej meliny."}, {"id": "old-dresser", "name": "Komoda po sąsiadach", "slot": "furniture", "priceCents": 190000,
 "collectionBonus": 5, "donationBonus": 7, "description": "Rzadkie wyposażenie z odzysku. Zwiększa potencjał Twojej meliny."}, {"id": "repaired-cabinet", "name": "Szafa po renowacji", "slot": "furniture", "priceCents": 1450000,
 "collectionBonus": 8, "donationBonus": 12, "description": "Rzadkie wyposażenie z odzysku. Zwiększa potencjał Twojej meliny."}, {"id": "metal-trolley", "name": "Wózek na dwóch kołach", "slot": "gear", "priceCents": 280000,
 "collectionBonus": 23, "donationBonus": 0, "description": "Rzadkie wyposażenie z odzysku. Zwiększa potencjał Twojej meliny."}, {"id": "big-cart", "name": "Wóz złomiarza", "slot": "gear", "priceCents": 1800000,
 "collectionBonus": 35, "donationBonus": 0, "description": "Rzadkie wyposażenie z odzysku. Zwiększa potencjał Twojej meliny."}]);
// Each slot increases maximum MenelPower; best equipment totals 500.
const COMFORT_VALUES={cardboard:[40,1],mattress:[80,3],cot:[120,6],mat:[20,1],"torn-rug":[40,2],carpet:[80,4],crate:[20,1],stool:[60,2],table:[100,4],sack:[20,0],trolley:[50,1],cart:[100,2]};
Object.assign(COMFORT_VALUES,{"blanket-bed": [150, 9], "quilt-bed": [170, 15], "rag-rug": [90, 6], "old-persian": [110, 11], "old-dresser": [115, 7], "repaired-cabinet": [140, 12], "metal-trolley": [110, 4], "big-cart": [140, 7]});
for(const item of MELINA_ITEMS){[item.powerCapacity,item.comfort]=COMFORT_VALUES[item.id];}
MELINA_ITEMS.push(...ZK.furniture);
const {WEAPONS,HOMES}=require("./street-catalog.cjs");
const LEGACY_HOMES=[
 {level:1,name:"Opuszczona fabryka",description:"Beton, przeciągi i stary kąt przy hali na północy miasta.",priceCents:0,minXP:0,contacts:0,basePower:100,cap:200,comfort:4},
 {level:2,name:"Budka kolejarska",description:"Stary budynek przy bocznicy. Wreszcie drzwi, które można domknąć.",priceCents:150000,minXP:1000,contacts:3,basePower:160,cap:300,comfort:7},
 {level:3,name:"Domek na działkach",description:"Zaciszny zakątek z odzyskanymi meblami i piecykiem.",priceCents:2200000,minXP:12000,contacts:8,basePower:240,cap:400,comfort:11},
 {level:4,name:"Kwatera w kamienicy",description:"Własny ciepły kąt w starej szczecińskiej kamienicy.",priceCents:12000000,minXP:45000,contacts:15,basePower:320,cap:500,comfort:16}
];
const LEGACY_ASSETS=["sidewalk","garage","gazebo","palace"];
const legacyHome=p=>{const i=Math.max(0,Math.min(3,(Number(p.melina_level)||1)-1));return i?{...LEGACY_HOMES[i],key:"legacy-"+(i+1),district:null,defense:i,stashMax:[50000,500000,5000000,30000000][i],photo:LEGACY_ASSETS[i],legacy:true}:null};
const homesFor=p=>[...HOMES,...(legacyHome(p)?[legacyHome(p)]:[])];
const ownedHomes=p=>[...new Set(["sidewalk",...(p.owned_homes||[]),...(legacyHome(p)?[legacyHome(p).key]:[])])];
const homeOf=p=>homesFor(p).find(x=>x.key===p.home_key)||legacyHome(p)||HOMES[0];
const cleanliness=p=>Math.max(0,Math.min(100,p.cleanliness==null?100:Number(p.cleanliness)));
const makeLevels=(prices,times,step)=>prices.map((price,i)=>({level:i+1,priceCents:price*100,minutes:times[i],bonus:(i+1)*step}));
const GEAR=[
 {key:"plank",name:"Krótka deska",slot:"attack",priceCents:1200,minXP:0,attack:3,defense:0,bonus:0,art:0,description:"Podstawowy sprzęt w grze ulicznej."},
 {key:"broom",name:"Stary kij od miotły",slot:"attack",priceCents:6500,minXP:100,attack:7,defense:0,bonus:0,art:1,description:"Podniszczony, ale solidny."},
 {key:"bat",name:"Obity kij sportowy",slot:"attack",priceCents:22000,minXP:400,attack:15,defense:0,bonus:0,art:2,description:"Sprzęt dla doświadczonych graczy."},
 {key:"gloves",name:"Rękawice robocze",slot:"defense",priceCents:1500,minXP:0,attack:0,defense:3,bonus:0,art:3,description:"Trochę dodatkowej ochrony."},
 {key:"jacket",name:"Kurtka robocza",slot:"defense",priceCents:5000,minXP:50,attack:0,defense:6,bonus:0,art:4,description:"Gruby materiał z odzysku."},
 {key:"lid",name:"Pokrywa śmietnika",slot:"defense",priceCents:13000,minXP:200,attack:0,defense:11,bonus:0,art:5,description:"Imponująca osłona do wirtualnych pojedynków."},
 {key:"coat",name:"Ciepły płaszcz",slot:"defense",priceCents:6000,minXP:100,attack:0,defense:8,bonus:0,art:6,description:"Ciężki płaszcz z lumpeksu."},
 {key:"backpack",name:"Plecak z odzysku",slot:"bag",priceCents:4500,minXP:50,attack:0,defense:0,bonus:10,art:7,description:"Dodatkowe 10% zbieranych puszek."}
];
GEAR.push(...[{"key": "duffel", "name": "Torba z demobilu", "slot": "bag", "priceCents": 220000, "minXP": 4000, "attack": 0, "defense": 0, "bonus": 18, "art": 8, "description": "Wyposażenie dla ulicznego weterana."}, {"key": "trekpack", "name": "Plecak ekspedycyjny", "slot": "bag", "priceCents": 1250000, "minXP": 24000, "attack": 0, "defense": 0, "bonus": 30, "art": 9, "description": "Wyposażenie dla ulicznego weterana."}, {"key": "padded", "name": "Kurtka z grubą podszewką", "slot": "defense", "priceCents": 350000, "minXP": 7000, "attack": 0, "defense": 25, "bonus": 0, "art": 10, "description": "Wyposażenie dla ulicznego weterana."}, {"key": "leather", "name": "Łatana kamizelka skórzana", "slot": "defense", "priceCents": 1950000, "minXP": 31000, "attack": 0, "defense": 48, "bonus": 0, "art": 11, "description": "Wyposażenie dla ulicznego weterana."}]);
const gearByKey=k=>GEAR.find(x=>x.key===k);
const DEFENSE_ITEMS=[
 ["sand","Garść piasku",171600,1,0,0,"Drobny rekwizyt zapewniający krótką premię w obronie."],
 ["banana","Skórki z bananów",193050,1,0,360,"Komediowa przeszkoda z ulicznych pojedynków."],
 ["salt","Garść soli",174200,2,0,0,"Wirtualny przedmiot obronny z kuchennej szafki."],
 ["sign","Kierunkowskaz",1000,0,12,0,"Wprowadza zamieszanie w pojedynku i premiuje zręczność obronną."],
 ["powder","Tajemniczy proszek",174200,2,0,0,"Niepozorny rekwizyt z menelskiej kolekcji."],
 ["dead","Udawanie martwego",3000,0,20,360,"Zabawna sztuczka, która zwiększa szanse obronne w grze."],
 ["disguise","Maskowanie się",5000,0,15,180,"Nietypowe przebranie, które ułatwia wirtualną samoobronę."],
 ["cat","Koci alarm",213525,2,0,10,"Czujny koci towarzysz zapewnia chwilową premię obronną."],
 ["mirror","Lusterko",176800,3,0,0,"Drobiazg z odzysku, który dodaje punkty obrony."],
 ["trap","Pułapka na myszy",179400,4,0,0,"Przedmiot z komediowego ekwipunku obronnego."],
 ["glue","Tubka kleju",201825,4,0,90,"Wirtualny rekwizyt przyznający czasowy bonus."],
 ["drink","Podejrzane piwo",239850,4,0,5,"Żartobliwy przedmiot obronny działający tylko w grze."]
].map(([key,name,priceCents,defense,dexterity,minutes,description])=>({key,name,priceCents,defense,dexterity,minutes,description,photo:"def-"+key}));
const defenseOf=(p,now=Date.now())=>{
 const item=DEFENSE_ITEMS.find(x=>x.key===p.defense_key);
 if(!item||item.minutes&&(!p.defense_ends_at||new Date(p.defense_ends_at).getTime()<=now))return null;
 return {...item,endsAt:item.minutes?new Date(p.defense_ends_at).toISOString():null};
};
const defensivePower=p=>{const d=defenseOf(p);return (d?.defense||0)+(d?.dexterity||0);};
async function consumeDefense(c,p){if(!defenseOf(p))return false;await c.query("UPDATE players SET defense_key=NULL,defense_ends_at=NULL WHERE id=$1",[p.id]);return true;}
const weaponOf=p=>WEAPONS.find(x=>x.key===p.weapon_key&&(p.owned_weapons||[]).includes(x.key))||null;
const equippedGear=p=>weaponOf(p)?[weaponOf(p)]:[];
const bagBonus=p=>X55.equipmentBonus(p).collection;
const wallet=p=>p.cash*100+(p.cash_grosze||0);
const stashMax=p=>homeOf(p).stashMax;
function combatStats(p,gangLevel=0,protection=true){
 const extra=X48.bonusFor(p),personal=X55.equipmentBonus(p),skills=skillLevels(p),pet=petOf(p),shield=protection?defenseOf(p):null,gear=equippedGear(p),rank=petRankBonus(p);
 return {attack:5+extra.attack+personal.attack+skills.attack+(pet?.attack||0)+rank+gear.reduce((a,e)=>a+e.attack,0)+gangLevel*2,
 defense:5+extra.defense+personal.defense+skills.defense+(pet?.defense||0)+rank+gear.reduce((a,e)=>a+e.defense,0)+(homeOf(p).defense||0)+gangLevel*2+(shield?.defense||0),
 dexterity:extra.dexterity+personal.dexterity+skills.dexterity+(pet?.donationBonus||0)+rank+(shield?.dexterity||0)};
}
const pvpSummary=p=>{
 const wins=Number(p.pvp_wins)||0,losses=Number(p.pvp_losses)||0,draws=Number(p.pvp_draws)||0,total=wins+losses+draws;
 return {enabled:!!p.pvp_enabled,wins,losses,draws,rating:Number(p.pvp_rating)||0,lootWon:Number(p.pvp_loot_won)||0,lootLost:Number(p.pvp_loot_lost)||0,streak:Number(p.pvp_streak)||0,bestStreak:Number(p.pvp_best_streak)||0,winRate:total?Math.round(wins*1000/total)/10:0,nextAt:p.last_fight_at?new Date(p.last_fight_at).getTime()+PVP.attackCooldownMs:0};
};
const GANG_UPGRADES=[0,10000,30000,75000,150000,400000,900000,1800000,3500000,6500000];
const ACHIEVEMENTS=[
 {id:"first-cans",name:"Pierwszy worek",description:"Zbierz 100 puszek łącznie.",metric:"collected",target:100,rewardCents:500,xp:5},
 {id:"can-king",name:"Król skupu",description:"Zbierz 1000 puszek łącznie.",metric:"collected",target:1000,rewardCents:2500,xp:20},
 {id:"beggar",name:"Znajoma twarz",description:"Otrzymaj 20 datków.",metric:"donations",target:20,rewardCents:1000,xp:10},
 {id:"learning",name:"Pojętny uczeń",description:"Zdobądź łącznie 5 poziomów umiejętności.",metric:"skills",target:5,rewardCents:1500,xp:10},
 {id:"hideout",name:"Własny kąt",description:"Ulepsz melinę do poziomu 2.",metric:"home",target:2,rewardCents:1000,xp:10},
 {id:"first-fight",name:"Pierwsze zwycięstwo",description:"Wygraj pojedynek.",metric:"wins",target:1,rewardCents:500,xp:5},
 {id:"street-veteran",name:"Weteran dzielnicy",description:"Wygraj 10 pojedynków.",metric:"wins",target:10,rewardCents:2000,xp:20},
 {id:"explorer",name:"Szczęście na ulicy",description:"Sprawdź 5 wydarzeń ulicznych.",metric:"events",target:5,rewardCents:1000,xp:10}
];
for(const [metric,targets,unit] of [
 ["collected",[5000,25000,100000,300000,750000,1500000],"puszek"],
 ["donations",[100,300,1000,2500],"datków"],
 ["events",[25,100,250,500],"wydarzeń"],
 ["skills",[20,40,65,90],"poziomów nauki"],
 ["wins",[30,100,300,1000],"zwycięstw"],
 ["home",[3,4],"poziom meliny"],
 ["jobs",[10,50,150,400],"ukończonych fuch"],
 ["petTrips",[10,50,150,365],"spacerów ze zwierzakiem"]
])for(const [i,target] of targets.entries())ACHIEVEMENTS.push({id:metric+"-"+target,name:({collected:"Złomiarz",donations:"Znajoma twarz",events:"Osiedlowy tropiciel",skills:"Samouk",wins:"Uliczna legenda",home:"Własny dach",jobs:"Złota rączka",petTrips:"Wierny kompan"}[metric])+" "+(i+1),description:"Cel: "+target.toLocaleString("pl-PL")+" "+unit+".",metric,target,rewardCents:Math.round(1000*(i+1)**2*(metric==="collected"?3:1)),xp:10*(i+1)});
const SKILLS=[
 {id:"eagle",name:"Sokole Oko",description:"Wyłapujesz puszki szybciej i lepiej znasz okolice.",levels:[15,50,100,200,400,500,750,1000,1250,1500,1750,2000,2250,2500,2750,3000,3250,3500,3750,4000].map((price,i)=>({level:i+1,priceCents:price*100,minutes:[1,2,30,60,120][i]||300,bonus:(i+1)*5}))},
 {id:"wise",name:"Wszechwiedzący",description:"Po ukończeniu szkolenia sprawdzaj w skupie ceny wszystkich dzielnic bez podróży.",levels:[{level:1,priceCents:30000,minutes:360,bonus:0}]},
 {id:"contacts",name:"Kontakty towarzyskie",description:"Poznawaj ludzi, którzy wiedzą, gdzie znaleźć lepszy dach nad głową.",levels:makeLevels([20,50,100,180,300],[5,30,60,120,240],1)},
 {id:"focus",name:"Koncentracja",description:"Wypracuj rytm nauki. Każdy stopień skraca kolejne szkolenia o 5%.",levels:makeLevels([25,60,120,250,450],[10,30,60,120,240],5)},
 {id:"resourceful",name:"Mowa",description:"Naucz się lepiej rozmawiać z przechodniami i zdobywać datki.",levels:makeLevels([20,45,75,120,180,250,350,450,600,800],[5,15,30,60,90,120,180,240,300,300],3)},
 {id:"attack",name:"Atak",description:"Podwyższa ATT o 1.",unlimited:true,levels:[]},
 {id:"defense",name:"Obrona",description:"Podwyższa DEF o 1.",unlimited:true,levels:[]}
];
// Retain the original early training tables; add long-term mastery levels.
for(const [id,max,base,step] of [["contacts",22,650,1],["resourceful",13,1600,3]]){
 const skill=SKILLS.find(x=>x.id===id),first=skill.levels.length;
 for(let level=first+1;level<=max;level++){const offset=level-first-1;skill.levels.push({level,priceCents:Math.round(base*(1+offset*.48))*100,minutes:Math.min(1440,360+offset*90),bonus:level*step});}
}
for(const [id,name,description,max,base,step] of [
 
 ["education","Poziom edukacji","Każdy poziom skraca następne szkolenia o 1%.",13,25,1],
 ["music","Muzyka","Każdy poziom zwiększa nagrody za uliczne występy.",17,20,5],
 ["pickpocket","Kieszonkowiec","Zwiększa szansę sukcesu w fikcyjnych losowych akcjach ryzyka.",4,30,2]
]){
 SKILLS.push({id,name,description,levels:Array.from({length:max},(_,i)=>({level:i+1,priceCents:Math.round(base*(1+i*.7+i*i*.18))*100,minutes:Math.min(1440,Math.round(3+i*8+i*i*3)),bonus:(i+1)*step}))});
}
SKILLS.find(s=>s.id==="focus").levels.length=4;
SKILLS.push({id:"dexterity",name:"Zręczność",description:"Podwyższa DEX o 1. Każdy punkt zwiększa wydajność zbierania puszek o 2%.",unlimited:true,levels:[]});
for(const skill of SKILLS.filter(s=>!s.unlimited&&s.levels.length>1))for(const level of skill.levels)level.priceCents=Math.round(level.priceCents*(1.25+.15*(level.level-1)));
const legacySkillBonus=(p,id)=>id==="attack"||id==="defense"?Math.max(0,Number(p["legacy_skill_"+id])||0):0;
const skillLevels=p=>Object.fromEntries(SKILLS.map(s=>[s.id,Math.max(0,Math.floor(Number(p["skill_"+s.id])||0))+legacySkillBonus(p,s.id)]));
function skillNext(skill,level){
 if(!skill)return null;
 if(!skill.unlimited)return skill.levels[level]||null;
 const n=Math.max(1,level);
 return {level:level+1,priceCents:20*n*n,seconds:Math.ceil(152*n*n/5),bonus:level+1};
}
const trainingSeconds=(next,p)=>Math.max(10,Math.ceil((next.seconds??next.minutes*60)*Math.max(20,100-skillLevels(p).focus*5-skillLevels(p).education-X48.bonusFor(p).study-(X55.equipmentBonus(p).study||0)+Math.round((75-X56.mood(p))/5))/100));
const pendingSkills83=p=>(Array.isArray(p.training_queue72)?p.training_queue72:[p.training_queue72]).filter(q=>q&&SKILLS.some(s=>s.id===q.id)&&Number.isSafeInteger(q.priceCents)&&q.priceCents>=0&&Number.isSafeInteger(q.durationSeconds)&&q.durationSeconds>0&&Number.isSafeInteger(q.level));
const pendingSkill72=p=>pendingSkills83(p)[0]||null;
const serializeQueue83=q=>q.length?JSON.stringify(q.length===1?q[0]:q):null;
const projectedSkillLevel72=(p,id)=>skillLevels(p)[id]+(p.training_skill===id?(Number(p.training_points)||1):0)+pendingSkills83(p).filter(q=>q.id===id).length;
function publicSkills(p){
 const levels=skillLevels(p),queued=pendingSkill72(p),quotes=Object.fromEntries(SKILLS.map(s=>{const next=skillNext(s,projectedSkillLevel72(p,s.id));return [s.id,next?{...next,durationSeconds:trainingSeconds(next,p)}:null]}));
 const training=p.training_skill?{id:p.training_skill,endsAt:new Date(p.training_ends_at).toISOString(),focused:!!p.training_focused,refundCents:Math.floor(Number(p.training_paid_cents??skillNext(SKILLS.find(s=>s.id===p.training_skill),levels[p.training_skill])?.priceCents??0)*.8)}:null;
 return {levels,quotes,training,queues:pendingSkills83(p),queueLimit:ZK.queueLimit(p),queue:queued?{...queued,startsAt:training?.endsAt||null,endsAt:training?new Date(Date.parse(training.endsAt)+queued.durationSeconds*1000).toISOString():null}:null};
}
const warsawDate=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"});
function dailyPeriod(now){
 const parts=Object.fromEntries(warsawDate.formatToParts(new Date(now)).map(x=>[x.type,x.value]));
 const day=Math.floor(Date.UTC(+parts.year,+parts.month-1,+parts.day)/86400000);
 return day-(+parts.hour<7?1:0);
}
// Server-authoritative five-minute ticks: 4 MP normally, 5 MP every sixth tick.
const POWER_STEP=5*60*1000;
const powerTickGain=tick=>4+(tick%6===0?1:0);
const premiumTickTotal=tick=>Math.floor(tick*5/12);
const premiumRegen=p=>X55.equipmentBonus(p).regen||0;
function powerSchedule(p,now=Date.now()){
 const raw=p.power_updated_at?new Date(p.power_updated_at).getTime():now,anchor=Number.isFinite(raw)&&raw<=now?raw:now;
 const nextTick=Math.floor(anchor/POWER_STEP)+1;
 return {powerNextAt:nextTick*POWER_STEP,powerNextGain:powerTickGain(nextTick)+(premiumRegen(p)?premiumTickTotal(nextTick)-premiumTickTotal(nextTick-1):0)};
}
function powerState(p,now=Date.now()){
 const {powerMax,comfort}=melinaOf(p),current=Math.max(0,Math.min(powerMax,Number(p.energy)||0));
 let anchor=p.power_updated_at?new Date(p.power_updated_at).getTime():now;
 if(!Number.isFinite(anchor)||anchor>now)anchor=now;
 const oldTick=Math.floor(anchor/POWER_STEP),tick=Math.floor(now/POWER_STEP),ticks=tick-oldTick,day=dailyPeriod(now);
 const afterSeven=+warsawDate.formatToParts(new Date(now)).find(x=>x.type==="hour").value>=7;
 const previous=p.power_day==null?day-(afterSeven?1:0):Math.min(day,Number(p.power_day));
 const gained=4*ticks+Math.floor(tick/6)-Math.floor(oldTick/6)+(premiumRegen(p)?premiumTickTotal(tick)-premiumTickTotal(oldTick):0)+Math.max(0,day-previous)*comfort;
 const energy=Math.min(powerMax,current+gained);
 // Advance the clock even at the cap: unused ticks cannot be banked and reclaimed after spending.
 return {energy,powerMax,comfort,anchor:ticks?tick*POWER_STEP:anchor,day};
}
async function settlePlayer(c,p,now=Date.now()){
 const finished=finishedTraining(p,now);
 if(finished){await X70.record(c,p.id,"pet_training70",1,{district:p.district},now);const q=await c.query("UPDATE players SET pet_training_levels=$1,pet_training=NULL WHERE id=$2 RETURNING *",[JSON.stringify(finished),p.id]);p=q.rows[0];}
 const secondary=finishedTraining({...p,pet_training:p.pet_training83},now);
 if(secondary){await X70.record(c,p.id,"pet_training70",1,{district:p.district},now);const q=await c.query("UPDATE players SET pet_training_levels=$1,pet_training83=NULL WHERE id=$2 RETURNING *",[JSON.stringify(secondary),p.id]);p=q.rows[0];}
 if(p.travel_destination&&p.travel_ends_at&&new Date(p.travel_ends_at).getTime()<=now){
  const destination=districtById(p.travel_destination),caught=p.travel_mode==="free"&&p.travel_caught;
  const fine=caught?Math.min(wallet(p),TRAVEL_FINE_CENTS):0,left=wallet(p)-fine;
  const note=caught?"Kanar Cię złapał. Kara: "+(fine/100).toFixed(2).replace(".",",")+" zł i do 5 MP. Dotarłeś do "+destination.name+".":"Dotarłeś do "+destination.name+(p.travel_mode==="free"?" bez kontroli.":".");
  await X70.record(c,p.id,"travel70",1,{district:destination.id,origin:p.district,mode:p.travel_mode,caught},new Date(p.travel_ends_at).getTime());
  const q=await c.query("UPDATE players SET district=$1,cash=$2,cash_grosze=$3,energy=GREATEST(0,energy-$4),travel_destination=NULL,travel_mode=NULL,travel_started_at=NULL,travel_ends_at=NULL,travel_caught=false,travel_note=$5 WHERE id=$6 RETURNING *",[destination.id,Math.floor(left/100),left%100,caught?5:0,note,p.id]);
  p=q.rows[0];
 }
 const power=powerState(p,now),levels=skillLevels(p);
 let training=p.training_skill||null,ends=p.training_ends_at||null,points=Number(p.training_points)||1,paid=p.training_paid_cents??null,focused=!!p.training_focused,waiting=pendingSkills83(p),queued=waiting.shift(),changed=false;
 // A paid waiting lesson begins at the exact end of the previous lesson, even offline.
 if(!training&&queued){training=queued.id;ends=new Date(now+queued.durationSeconds*1000);paid=queued.priceCents;points=1;focused=false;queued=waiting.shift();changed=true;}
 while(training&&ends&&new Date(ends).getTime()<=now){
  const at=new Date(ends).getTime(),skill=SKILLS.find(x=>x.id===training);
  if(skill){levels[training]+=points;await X70.record(c,p.id,"skill_training70",1,{district:p.district,skill:training},at);}
  training=null;ends=null;paid=null;points=1;focused=false;changed=true;
  if(queued){training=queued.id;ends=new Date(at+queued.durationSeconds*1000);paid=queued.priceCents;queued=waiting.shift();}
 }
 if(changed||p.energy!==power.energy||Number(p.power_day)!==power.day||!p.power_updated_at||new Date(p.power_updated_at).getTime()!==power.anchor||p.training_skill!==training||SKILLS.some(s=>p["skill_"+s.id]!==levels[s.id]-legacySkillBonus(p,s.id))){
  const q=await c.query("UPDATE players SET energy=$1,power_updated_at=$2,power_day=$3,skill_eagle=$4,skill_wise=$5,training_skill=$6,training_ends_at=$7,skill_contacts=$8,skill_focus=$9,skill_resourceful=$10,skill_attack=$11,skill_defense=$12,skill_dexterity=$14,skill_education=$15,skill_music=$16,skill_pickpocket=$17,training_points=$18,training_paid_cents=$19,training_focused=$20,training_queue72=$21 WHERE id=$13 RETURNING *",[power.energy,new Date(power.anchor),power.day,levels.eagle,levels.wise,training,ends,levels.contacts,levels.focus,levels.resourceful,levels.attack-legacySkillBonus(p,"attack"),levels.defense-legacySkillBonus(p,"defense"),p.id,levels.dexterity,levels.education,levels.music,levels.pickpocket,points,paid,focused,serializeQueue83(queued?[queued,...waiting]:waiting)]);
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
  return {owned,items,home,ownedHomes:ownedHomes(p),powerMax:Math.min(home.cap,home.basePower+items.reduce((sum,x)=>sum+x.powerCapacity,0)),comfort:home.comfort+items.reduce((sum,x)=>sum+x.comfort,0),collectionBonus:items.reduce((sum,x)=>sum+x.collectionBonus,0),donationBonus:items.reduce((sum,x)=>sum+x.donationBonus,0)};
}
const BEG_SPOTS=[
 {id:1,name:"Okolice przedszkola",minXP:0,bonusCents:10,description:"Spokojny początek na mało ruchliwej ulicy."},
 {id:2,name:"Targowisko Turzyn",minXP:300,bonusCents:50,description:"Gwar lokalnego targowiska i wielu przechodniów."},
 {id:3,name:"Urząd pracy",minXP:1200,bonusCents:100,description:"Ruchliwy punkt na mapie miasta."},
 {id:4,name:"Knajpa",minXP:3000,bonusCents:200,description:"Wieczorami przed lokalem robi się tłoczno."},
 {id:5,name:"Dworzec Główny",minXP:6500,bonusCents:300,description:"Podróżni przechodzą tędy przez cały dzień."},
 {id:6,name:"Węzeł tramwajowy",minXP:12000,bonusCents:400,description:"Miejski odpowiednik metra — tłumy na przystankach."},
 {id:7,name:"Centrum Handlowe Galaxy",minXP:24000,bonusCents:500,description:"Duży ruch i większa szansa na hojny datek."},
 {id:8,name:"Centrum biznesowe PAZIM",minXP:42000,bonusCents:700,description:"Najbardziej prestiżowa miejscówka w Szczecinie."}
].map(s=>({...s,photo:"spot-"+s.id}));
const begSpotUnlocked=(_p,_s)=>true;
const publicBegSpots=p=>BEG_SPOTS.map(s=>({...s,unlocked:begSpotUnlocked(p,s)}));
const BEG_CONTAINERS=[
 {id:1,name:"Pusta puszka",priceCents:0,minXP:0,bonus:0},
 {id:2,name:"Emaliowany kubek",priceCents:3000,minXP:100,bonus:5},
 {id:3,name:"Wytarty kaszkiet",priceCents:26000,minXP:800,bonus:12},
 {id:4,name:"Metalowa skarbonka",priceCents:180000,minXP:3500,bonus:22}
];
const begContainer=p=>BEG_CONTAINERS[Math.max(0,Math.min(BEG_CONTAINERS.length-1,(p.beg_container||1)-1))];
const begSpot=p=>BEG_SPOTS[Math.max(0,Math.min(BEG_SPOTS.length-1,(p.beg_spot||1)-1))];
const WORK=[
 {id:"papers",name:"Sortowanie makulatury",description:"W punkcie skupu posegreguj gazety, karton i zużyte opakowania.",minutes:30,mp:3,cents:420,xp:10},
 {id:"stairs",name:"Zamiatanie klatek",description:"Dozorca potrzebuje pomocy w sprzątaniu klatek schodowych i wejść do bloków.",minutes:60,mp:5,cents:950,xp:24},
 {id:"crates",name:"Rozładunek skrzynek",description:"Na targowisku czeka dostawa towaru. Pomóż przenieść skrzynki na stoiska.",minutes:120,mp:8,cents:2800,xp:55},
 {id:"garden",name:"Porządki na działkach",description:"W ogródkach działkowych trzeba uprzątnąć liście, gałęzie i przygotować grządki.",minutes:180,mp:12,cents:6500,xp:100},
 {id:"garage",name:"Porządki w garażu",description:"Właściciel warsztatu zleca uporządkowanie narzędzi, części i zbędnych przedmiotów.",minutes:360,mp:24,cents:19500,xp:230},
 {id:"yard",name:"Sortownia złomu",description:"Na skupie oddziel metal od pozostałych materiałów i przygotuj paczki do odbioru.",minutes:480,mp:32,cents:34000,xp:350},
 {id:"warehouse",name:"Nocna zmiana w magazynie",description:"Pomóż przy układaniu dostaw i przygotowaniu przesyłek na kolejną zmianę.",minutes:720,mp:48,cents:65000,xp:550}
];
// Original fictional action scenarios; outcomes are abstract game rolls.
const RISK_ACTIONS=[
 ["lamb","Ukradnij baranka","Komediowy epizod z wirtualnej miejskiej kroniki.",10,3,1,5,12000,100,100],
 ["flowers","Znajdź prezent dla mamy","W grze czeka nietypowa przygoda z bukietem.",10,3,1,5,1000,90,25],
 ["gum","Automat z gumami do żucia","Losowe zdarzenie fabularne związane z automatem.",20,4,1,8,500,90,50],
 ["toilet","Kradzież pieniędzy z toalety","Ryzykowny epizod osiedlowej kroniki.",40,5,1,12,1000,80,100],
 ["laundry","Obrabowanie pralni","Wirtualna historia o niepewnym zakończeniu.",60,6,2,20,2000,50,200],
 ["snack","Napad na budkę z zapiekankami","Zakręcony rozdział ulicznej opowieści.",90,7,3,30,2500,50,250],
 ["bakery","Napad na piekarnię","Fikcyjna próba szczęścia przy osiedlowej piekarni.",120,8,4,45,6000,50,500],
 ["kiosk","Obrabowanie kiosku","Losowe zdarzenie w mieście, z nagrodą lub stratą.",180,10,5,70,4000,60,650],
 ["fuel-risk","Napad na stację benzynową – wysoka stawka","Najbardziej ryzykowny epizod tej części gry.",180,12,6,85,36000,10,1500],
 ["fuel","Napad na stację benzynową","Kolejna wirtualna historia o losowym wyniku.",300,14,7,120,10000,40,1200],
 ["burger","Napad na McBurger","Fikcyjny finał dzielnicowej przygody.",360,16,8,150,12000,60,1500],
 ["lost-fant","Zaginiony fant","Drobna sprawa w osiedlowej kronice.",10,3,1,5,4000,75,25],
 ["mysterious-parcel","Tajemnicza paczka","Nie wiadomo, co przyniesie ten interes.",15,4,1,8,6000,80,40],
 ["market-deal","Podejrzany interes na targu","W miejskiej opowieści okazja może okazać się pułapką.",20,5,2,12,9000,85,60],
 ["street-scam","Uliczny przekręt","Fikcyjna próba szczęścia z ryzykiem utraty gotówki.",30,6,3,17,14000,80,100],
 ["missing-wallet","Sprawa zaginionego portfela","Kolejna zagadka z kart kroniki miasta.",45,7,4,24,20000,85,160],
 ["counterfeit-story","Historia fałszywego banknotu","Abstrakcyjne zdarzenie fabularne z losowym wynikiem.",60,8,5,35,30000,80,250],
 ["night-deal","Nocny układ","Tajemnicza sprawa wymagająca doświadczenia.",75,9,7,50,43000,85,400],
 ["harbour-secret","Portowa tajemnica","Rozdział szczecińskiej kroniki pod znakiem ryzyka.",90,10,9,70,60000,85,600],
 ["black-market","Czarny rynek","Fikcyjny incydent z większą stawką.",120,12,12,105,90000,80,1000],
 ["warehouse-story","Sprawa starego magazynu","Niepewne zakończenie osiedlowej legendy.",180,14,16,155,140000,85,1600],
 ["city-conspiracy","Miejska intryga","Długa, ryzykowna historia dla doświadczonych postaci.",240,16,20,225,200000,85,2500],
 ["urban-legend","Legenda nad Odrą","Najtrudniejsza sprawa w miejskiej kronice.",360,20,25,350,300000,90,4500]
].map(([id,name,description,minutes,mp,minLevel,xp,maxCents,maxChance,maxLoss])=>({id,name,description,minutes,mp,minLevel,xp,maxCents,maxChance,maxLoss}));
const riskForKey=key=>RISK_ACTIONS.find(a=>"risk:"+a.id===key);
function riskChance(a,p){const skills=skillLevels(p);return Math.min(a.maxChance,Math.max(15,55-a.minLevel+skills.dexterity+skills.pickpocket*2+Math.floor(cleanliness(p)/20)));}
const publicRiskActions=p=>RISK_ACTIONS.map(a=>riskQuote85(a,p));
const workOf=p=>p.work_key?{id:p.work_key,name:riskForKey(p.work_key)?.name||WORK.find(x=>x.id===p.work_key)?.name||"Fucha",kind:riskForKey(p.work_key)?"risk":"work",endsAt:p.work_ends_at}:null;
const tripOf=p=>p.pet_trip_key?{id:p.pet_trip_key,name:petById(p.pet_trip_key)?.name||"Zwierzak",endsAt:p.pet_trip_ends_at}:null;
const petRank=(p,id=p.pet_key)=>Math.min(20,Math.floor(Math.sqrt(Math.max(0,Number(p.pet_walks?.[id])||0)))+1);
const petRankBonus=p=>p.pet_key?Math.max(0,petRank(p)-1):0;
const totalDonationBonus=p=>X48.bonusFor(p).donation+X55.equipmentBonus(p).donation+petBonus(p)+melinaOf(p).donationBonus+skillLevels(p).resourceful*3+petRankBonus(p)+begContainer(p).bonus;
const collectionBase85=(minutes,d,p,weatherBonus=0,rentalBonus=0,potential=districtPotentialAt().values[d.id]??100)=>minutes*d.rate*potential/100*(100+X48.bonusFor(p).collection+melinaOf(p).collectionBonus+skillLevels(p).eagle*5+skillLevels(p).dexterity*2+bagBonus(p)+rentalBonus)/100*(100+weatherBonus)/100*efficiency(p);
const collectionCans=(...args)=>boundedRoll(collectionBase85(...args),.30);
const incomeBenchmark85=(minutes,p,now=Date.now())=>{
 const d=districtById(p.district)||DISTRICTS[0];
 // Same district, condition, collection upgrades, weather, potential and current local market; no paid cart.
 return Math.max(1,Math.min(100000000,Math.round(collectionBase85(minutes,d,p,weatherAt(now).bonus,0,districtPotentialAt(now).values[d.id])*marketQuote(now,d.id).priceCents)));
};
const workQuote85=(w,p)=>({...w,cents:incomeBenchmark85(w.minutes,p)});
function riskQuote85(a,p){
 const chance=riskChance(a,p),prob=chance/100,base=incomeBenchmark85(a.minutes,p);
 // Win is uniform between 50% and 100% of the maximum; include expected loss in the risk premium.
 const maxLoss=Math.max(1,Math.min(100000000,Math.round(base*.25)));
 const maxCents=Math.max(2,Math.min(2000000000,Math.ceil((base*1.15+(1-prob)*maxLoss*.75)/(.75*prob))));
 return {...a,chance,maxLoss,maxCents,expectedCents:Math.round(prob*.75*maxCents-(1-prob)*.75*maxLoss)};
}
const donationBase85=(d,p)=>2*(250+(d.tier-1)*25+begSpot(p).bonusCents)*(100+totalDonationBonus(p))/100*(80+cleanliness(p)*.2)/100;
const donationCents=(d,p)=>boundedRoll(donationBase85(d,p),.30,1);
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
    ALTER TABLE players ADD COLUMN IF NOT EXISTS login_name VARCHAR(20);
    UPDATE players SET login_name=username WHERE login_name IS NULL;
    ALTER TABLE players ALTER COLUMN login_name SET NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS players_login_name_unique ON players(login_name);
    CREATE TABLE IF NOT EXISTS online_presence (
      session_key TEXT PRIMARY KEY, player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS online_presence_seen_idx ON online_presence(last_seen_at);
    ALTER TABLE players ADD COLUMN IF NOT EXISTS power_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE players ADD COLUMN IF NOT EXISTS power_day INTEGER;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_eagle INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_wise INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_contacts INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_focus INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_resourceful INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS cleanliness INTEGER NOT NULL DEFAULT 100;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS intoxication INTEGER NOT NULL DEFAULT 100;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS nicotine INTEGER NOT NULL DEFAULT 100;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS supplies JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_free_wash_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_attack INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_defense INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_dexterity INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_education INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_music INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS skill_pickpocket INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_risk_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_find TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_nicknames JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_pet_contest_at TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS player_relations (
      player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      target_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK(kind IN ('friend','blocked')),
      PRIMARY KEY(player_id,target_id), CHECK(player_id<>target_id)
    );
    ALTER TABLE players ADD COLUMN IF NOT EXISTS equipped_attack TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS equipped_defense TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS equipped_bag TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS stash_cents INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_enabled BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_wins INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_losses INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_fight_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_targeted_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_street_event TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS claimed_achievements TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_skill TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_ends_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_focused BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_paid_cents BIGINT;
    ALTER TABLE players ALTER COLUMN training_paid_cents TYPE BIGINT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_points INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_queue72 JSONB;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS training_v35_migrated BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS legacy_skill_attack INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS legacy_skill_defense INTEGER NOT NULL DEFAULT 0;
    UPDATE players SET legacy_skill_attack=skill_attack,legacy_skill_defense=skill_defense,training_points=CASE WHEN training_skill IN ('attack','defense') THEN 2 ELSE 1 END,training_v35_migrated=true WHERE NOT training_v35_migrated;
    ALTER TABLE players ALTER COLUMN training_v35_migrated SET DEFAULT true;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS beg_container INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS district TEXT NOT NULL DEFAULT 'stolczyn';
    ALTER TABLE players ADD COLUMN IF NOT EXISTS cash_grosze INTEGER NOT NULL DEFAULT 0 CHECK(cash_grosze BETWEEN 0 AND 99);
    ALTER TABLE players ALTER COLUMN home SET DEFAULT 'Stołczyn';
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_key TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS weapon_key TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS defense_key TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS defense_ends_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS owned_weapons TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
    ALTER TABLE players ADD COLUMN IF NOT EXISTS home_key TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS owned_homes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
    ALTER TABLE players ADD COLUMN IF NOT EXISTS music_key TEXT NOT NULL DEFAULT 'leaf';
    ALTER TABLE players ADD COLUMN IF NOT EXISTS owned_music TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
    ALTER TABLE players ADD COLUMN IF NOT EXISTS music_since TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE players ADD COLUMN IF NOT EXISTS music_bank_cents BIGINT NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS music_remainder BIGINT NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_training_levels JSONB NOT NULL DEFAULT '{}'::JSONB;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_training JSONB;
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
    ALTER TABLE players ADD COLUMN IF NOT EXISTS collectibles JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE collection_jobs ADD COLUMN IF NOT EXISTS reward_collectible TEXT;
    ALTER TABLE collection_jobs ADD COLUMN IF NOT EXISTS reward_supplies JSONB NOT NULL DEFAULT '{}'::jsonb;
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
    ALTER TABLE gangs ADD COLUMN IF NOT EXISTS level INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE gangs ADD COLUMN IF NOT EXISTS treasury_cents INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE gangs ADD COLUMN IF NOT EXISTS rivalry_points INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE IF NOT EXISTS gang_members (
      gang_id BIGINT NOT NULL REFERENCES gangs(id) ON DELETE CASCADE,
      player_id BIGINT NOT NULL UNIQUE REFERENCES players(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member', joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY(gang_id, player_id)
    );
    CREATE TABLE IF NOT EXISTS duel_history (
      id BIGSERIAL PRIMARY KEY, attacker_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      defender_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      winner_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      loot_cents INTEGER NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE duel_history ALTER COLUMN winner_id DROP NOT NULL;
    ALTER TABLE duel_history ALTER COLUMN loot_cents TYPE BIGINT;
    ALTER TABLE duel_history ADD COLUMN IF NOT EXISTS report JSONB;
    CREATE INDEX IF NOT EXISTS duel_pair_idx ON duel_history(attacker_id,defender_id,created_at DESC);
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_draws INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_rating INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_loot_won BIGINT NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_loot_lost BIGINT NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_streak INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_best_streak INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pvp_v40_migrated BOOLEAN NOT NULL DEFAULT false;
    UPDATE players p SET pvp_loot_won=COALESCE((SELECT SUM(loot_cents) FROM duel_history WHERE winner_id=p.id),0),
      pvp_loot_lost=COALESCE((SELECT SUM(loot_cents) FROM duel_history WHERE (attacker_id=p.id OR defender_id=p.id) AND winner_id IS NOT NULL AND winner_id<>p.id),0),
      pvp_rating=p.pvp_wins*8,pvp_v40_migrated=true WHERE NOT p.pvp_v40_migrated;
    ALTER TABLE players ALTER COLUMN pvp_v40_migrated SET DEFAULT true;
    CREATE INDEX IF NOT EXISTS duel_attacker_idx ON duel_history(attacker_id,created_at DESC);
    CREATE INDEX IF NOT EXISTS duel_defender_idx ON duel_history(defender_id,created_at DESC);
    CREATE TABLE IF NOT EXISTS game_events (
      id BIGSERIAL PRIMARY KEY, player_id BIGINT REFERENCES players(id) ON DELETE SET NULL,
      event_type TEXT NOT NULL, amount INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE game_events ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb;
    CREATE INDEX IF NOT EXISTS game_events_player_type_idx ON game_events(player_id,event_type);
    CREATE INDEX IF NOT EXISTS game_events_player_date_idx ON game_events(player_id,created_at);
    ALTER TABLE players ADD COLUMN IF NOT EXISTS travel_destination TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS travel_mode TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS travel_started_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS travel_ends_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS travel_caught BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS travel_note TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_chat_at TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS street_chat (
      id BIGSERIAL PRIMARY KEY, player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      body VARCHAR(300) NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE street_chat ADD COLUMN IF NOT EXISTS system_event BOOLEAN NOT NULL DEFAULT false;
    CREATE INDEX IF NOT EXISTS street_chat_recent_idx ON street_chat(created_at DESC);
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_mail_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS last_invite_at TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS private_messages (
      id BIGSERIAL PRIMARY KEY,
      sender_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      recipient_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      body VARCHAR(1000) NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      read_at TIMESTAMPTZ, CHECK(sender_id<>recipient_id)
    );
    CREATE INDEX IF NOT EXISTS mail_sender_idx ON private_messages(sender_id,recipient_id,id DESC);
    CREATE INDEX IF NOT EXISTS mail_recipient_idx ON private_messages(recipient_id,sender_id,id DESC);
    CREATE INDEX IF NOT EXISTS mail_unread_idx ON private_messages(recipient_id) WHERE read_at IS NULL;
    CREATE TABLE IF NOT EXISTS gang_invites (
      id BIGSERIAL PRIMARY KEY, gang_id BIGINT NOT NULL REFERENCES gangs(id) ON DELETE CASCADE,
      sender_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      recipient_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','expired')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), resolved_at TIMESTAMPTZ,
      CHECK(sender_id<>recipient_id)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS gang_invite_pending_unique ON gang_invites(gang_id,recipient_id) WHERE status='pending';
    CREATE INDEX IF NOT EXISTS gang_invite_recipient_idx ON gang_invites(recipient_id,status,created_at DESC);
    CREATE INDEX IF NOT EXISTS gang_invite_sender_idx ON gang_invites(sender_id,created_at DESC);
    ALTER TABLE players ADD COLUMN IF NOT EXISTS beg_spot INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS beg_spot_legacy INTEGER;
    UPDATE players SET beg_spot_legacy=beg_spot WHERE beg_spot_legacy IS NULL;
    ALTER TABLE players ALTER COLUMN beg_spot_legacy SET DEFAULT 1;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS work_key TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS work_ends_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS work_reward INTEGER;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_trip_key TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_trip_ends_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_walks JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS equipped_relic TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS crafted_owned JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS crafted_equipped TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
    ALTER TABLE players ADD COLUMN IF NOT EXISTS profile_bio VARCHAR(500) NOT NULL DEFAULT '';
    ALTER TABLE players ADD COLUMN IF NOT EXISTS profile_hide_pet BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS donation_bank INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS vacation_until TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS vacation_last TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_competition BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_competition_at TIMESTAMPTZ;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_competition_wins INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS pet_competition_losses INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE gangs ADD COLUMN IF NOT EXISTS motto VARCHAR(120) NOT NULL DEFAULT '';
    ALTER TABLE gangs ADD COLUMN IF NOT EXISTS emblem VARCHAR(20) NOT NULL DEFAULT 'shield';
    ALTER TABLE gangs ADD COLUMN IF NOT EXISTS specialties JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE gang_members ADD COLUMN IF NOT EXISTS last_withdrawal TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS donations48 (
      id BIGSERIAL PRIMARY KEY, sender_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      recipient_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE, day DATE NOT NULL,
      amount INTEGER NOT NULL CHECK(amount>0), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(sender_id,recipient_id,day), CHECK(sender_id<>recipient_id)
    );
    CREATE INDEX IF NOT EXISTS donations48_recipient_day ON donations48(recipient_id,day);
    CREATE TABLE IF NOT EXISTS gang_chat48 (
      id BIGSERIAL PRIMARY KEY, gang_id BIGINT NOT NULL REFERENCES gangs(id) ON DELETE CASCADE,
      player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE, body VARCHAR(300) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS gang_chat48_recent ON gang_chat48(gang_id,id DESC);
    CREATE TABLE IF NOT EXISTS gang_pacts48 (
      id BIGSERIAL PRIMARY KEY, proposer BIGINT NOT NULL REFERENCES gangs(id) ON DELETE CASCADE,
      recipient BIGINT NOT NULL REFERENCES gangs(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK(kind IN ('war','alliance')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active','declined','ended')),
      proposer_score INTEGER NOT NULL DEFAULT 0, recipient_score INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), ends_at TIMESTAMPTZ, CHECK(proposer<>recipient)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS gang_pacts48_open ON gang_pacts48((LEAST(proposer,recipient)),(GREATEST(proposer,recipient))) WHERE status IN ('pending','active');
    CREATE TABLE IF NOT EXISTS territories48 (
      district TEXT PRIMARY KEY, owner BIGINT REFERENCES gangs(id) ON DELETE SET NULL, protected_until TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS territory_points48 (
      district TEXT NOT NULL REFERENCES territories48(district) ON DELETE CASCADE,
      gang_id BIGINT NOT NULL REFERENCES gangs(id) ON DELETE CASCADE, points INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(district,gang_id)
    );
    CREATE TABLE IF NOT EXISTS territory_patrol48 (
      player_id BIGINT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE, last_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS pending_duels48 (
      id BIGSERIAL PRIMARY KEY, attacker_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      defender_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE, district TEXT NOT NULL,
      ends_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','resolved','avoided','cancelled')),
      CHECK(attacker_id<>defender_id)
    );
    CREATE INDEX IF NOT EXISTS pending_duels48_open ON pending_duels48(ends_at) WHERE status='pending';
    CREATE INDEX IF NOT EXISTS pending_duels48_attacker ON pending_duels48(attacker_id,status);
    CREATE INDEX IF NOT EXISTS pending_duels48_defender ON pending_duels48(defender_id,status);
    CREATE TABLE IF NOT EXISTS pet_contests48 (
      id BIGSERIAL PRIMARY KEY, challenger BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      opponent BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE, winner BIGINT REFERENCES players(id) ON DELETE SET NULL,
      report JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), CHECK(challenger<>opponent)
    );
    CREATE INDEX IF NOT EXISTS pet_contests48_recent ON pet_contests48(challenger,opponent,created_at DESC);
    ALTER TABLE players ADD COLUMN IF NOT EXISTS personal_owned55 JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS personal_equipped55 JSONB NOT NULL DEFAULT '{}'::jsonb;
    CREATE TABLE IF NOT EXISTS market55 (
      id BIGSERIAL PRIMARY KEY, seller BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      item TEXT NOT NULL, price INTEGER NOT NULL CHECK(price>0), status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','sold','cancelled')),
      buyer BIGINT REFERENCES players(id) ON DELETE SET NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), expires_at TIMESTAMPTZ NOT NULL,
      closed_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS market55_open ON market55(expires_at,id) WHERE status='open';
    CREATE INDEX IF NOT EXISTS market55_seller ON market55(seller,status);
    CREATE TABLE IF NOT EXISTS city_claims55 (
      player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE, cycle BIGINT NOT NULL,
      district TEXT NOT NULL, kind TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY(player_id,cycle)
    );
    CREATE INDEX IF NOT EXISTS pet_contests55_date ON pet_contests48(created_at);
    CREATE INDEX IF NOT EXISTS pet_contests55_opponent ON pet_contests48(opponent,created_at);
    CREATE TABLE IF NOT EXISTS task_claims (
      player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      cycle TEXT NOT NULL, task_id TEXT NOT NULL, PRIMARY KEY(player_id,cycle,task_id)
    );
  `);
  await R56.migrate(pool);
  await Email57.migrate(pool);
  await X65.migrate(pool);
  await X70.migrate(pool);
  await Premium81.migrate(pool);
  await ZK.migrate(pool);
}
const laundryPrices=p=>({sponge:600+30*(levelForXP(p.xp)-1),paid:2500+75*(levelForXP(p.xp)-1)});
const publicPlayer = p => ({ premiumBalance:Number(p.premium81_balance||0),premiumServices:{studyUntil:p.premium83_study_until||null,petUntil:p.premium83_pet_until||null,inventoryLevel:p.premium83_inventory_level||0},inventoryCapacity:ZK.inventoryCapacity(p),inventoryUsed:ZK.inventoryUsed(p),premiumCosmetics:p.premium82_cosmetics||{}, expansion56:{morale:X56.mood(p),hospital:p.hospital56||null,insured:p.insured56||null,rank:p.rank56||0,medal:X56.rankMedal(p.rank56||0)}, expansion55:{owned:p.personal_owned55||[],equipped:p.personal_equipped55||{},bonus:X55.equipmentBonus(p)}, expansion48:{bio:p.profile_bio||"",hidePet:!!p.profile_hide_pet,donationBank:p.donation_bank||0,cupCapacity:X48.cupCapacity(p),equippedRelic:p.equipped_relic||null,craftedOwned:p.crafted_owned||{},craftedEquipped:p.crafted_equipped||[],bonus:X48.bonusFor(p),vacationUntil:p.vacation_until||null,vacationLast:p.vacation_last||null,petCompetition:!!p.pet_competition,petWins:p.pet_competition_wins||0,petLosses:p.pet_competition_losses||0}, id: p.id, journalTitle:X70.titles.find(t=>t.id===p.journal_title70)?.name||"", username: p.username, loginName:p.login_name||p.username, weather:weatherAt(), journey:journeyOf(p), travelNote:p.travel_note||null, work:workOf(p),workOptions:WORK.map(w=>workQuote85(w,p)),begEstimateCents:Math.round(donationBase85(districtById(p.district)||DISTRICTS[0],p)),riskActions:publicRiskActions(p), begSpot:begSpot(p), begContainer:begContainer(p), begContainers:BEG_CONTAINERS, music:musicBalance(p),petTraining:petTrainingState(p,petById(p.pet_key)),petTrip:tripOf(p), petRank:p.pet_key?petRank(p):0, petWalks:p.pet_walks||{}, avatarKey:avatarOf(p), cleanliness:cleanliness(p),freeWashNextAt:p.last_free_wash_at?new Date(p.last_free_wash_at).getTime()+1800000:0, combat:combatStats(p), gear:equippedGear(p),weapon:weaponOf(p),weaponCatalog:WEAPONS,defenseCatalog:DEFENSE_ITEMS,activeDefense:defenseOf(p),ownedWeapons:p.owned_weapons||[],ownedHomes:ownedHomes(p), bagBonus:bagBonus(p), stashCents:p.stash_cents||0, stashMax:stashMax(p), pvp:pvpSummary(p), streetEventAt:p.last_street_event?new Date(p.last_street_event).getTime()+3600000:0, melina:melinaOf(p), cash: p.cash + (p.cash_grosze||0)/100, cashCents:p.cash*100+(p.cash_grosze||0), cans: p.cans, xp: p.xp, level: levelForXP(p.xp), energy: Math.min(p.energy,melinaOf(p).powerMax), powerMax:melinaOf(p).powerMax, comfort:melinaOf(p).comfort, ...powerSchedule(p), skills:publicSkills(p), hunger: condition(p).hunger, intoxication:condition(p).intoxication,nicotine:condition(p).nicotine,collectionEfficiency:Math.round(efficiency(p)*100),showerPriceCents:laundryPrices(p).paid,spongePriceCents:laundryPrices(p).sponge,supplies:p.supplies||{},supplyCatalog:SUPPLIES,collectibles:p.collectibles||{},collectibleCatalog:COLLECTIBLES, home: p.home, pet:petOf(p), petNickname:p.pet_key?(p.pet_nicknames||{})[p.pet_key]||null:null,petContestAt:p.last_pet_contest_at?new Date(p.last_pet_contest_at).getTime()+3600000:0,lastFind:p.last_find||null,riskAt:p.last_risk_at?new Date(p.last_risk_at).getTime()+1800000:0, ownedPets:p.owned_pets||[], district: publicDistrict(districtById(p.district) || DISTRICTS[0]) });
async function me(req) {
  if (!req.session.playerId) return null;
  const r = await pool.query("SELECT * FROM players WHERE id=$1", [req.session.playerId]);
  return r.rows[0] || null;
}
function auth(req,res,next) { if (!req.session.playerId) return res.status(401).json({error:"Zaloguj się."}); next(); }

Premium81.attachRoutes(app,pool,auth);

// One account is counted once even across multiple browser sessions.
const PRESENCE_TTL_SECONDS=90;
const presenceKey=req=>createHmac("sha256",process.env.SESSION_SECRET).update("presence:"+req.sessionID).digest("hex");
app.post("/api/presence",auth,async(req,res)=>{
  await pool.query("INSERT INTO online_presence(session_key,player_id,last_seen_at) VALUES($1,$2,NOW()) ON CONFLICT(session_key) DO UPDATE SET player_id=EXCLUDED.player_id,last_seen_at=NOW()",[presenceKey(req),req.session.playerId]);
  const q=await pool.query("WITH cleanup AS (DELETE FROM online_presence WHERE last_seen_at<NOW()-INTERVAL '1 day') SELECT COUNT(DISTINCT player_id)::int AS online FROM online_presence WHERE last_seen_at>=NOW()-($1::int*INTERVAL '1 second')",[PRESENCE_TTL_SECONDS]);
  res.set("Cache-Control","no-store").json({online:q.rows[0].online,ttlSeconds:PRESENCE_TTL_SECONDS});
});
app.get("/healthz", async (_req,res) => {
  try { await pool.query("SELECT 1"); res.json({ok:true,version:"0.85",registrationMail:email57.configured()}); }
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
function checkDistrict(d,p){if(!d)throw new GameError("Nieznana dzielnica.");}
async function premiumActivities82(c,p){
 const j=await getJob(c,p.id),now=Date.now();
 return [
  p.training_skill&&{id:"study",name:"Szkolenie: "+(SKILLS.find(x=>x.id===p.training_skill)?.name||"Nauka"),endsAt:new Date(p.training_ends_at).getTime(),image:"/images/photos-v34/skill-education.webp"},
  p.pet_training&&{id:"pet",name:"Trening zwierzaka",endsAt:Number(p.pet_training.endsAt),image:"/images/music-v33/traintricks.webp"},
  p.pet_training83&&{id:"pet2",name:"Drugi trening zwierzaka",endsAt:Number(p.pet_training83.endsAt),image:"/images/music-v33/traintricks.webp"},
  p.travel_destination&&{id:"travel",name:"Podróż",endsAt:new Date(p.travel_ends_at).getTime(),image:"/images/street-v32/car-home.webp"},
  p.pet_trip_key&&{id:"walk",name:"Spacer zwierzaka",endsAt:new Date(p.pet_trip_ends_at).getTime(),image:"/images/music-v33/traintricks.webp"},
  p.work_key&&{id:"work",name:workOf(p).name,endsAt:new Date(p.work_ends_at).getTime(),image:"/images/work-v44/warehouse.jpg"},
  j&&{id:"collection",name:"Zbieranie puszek",endsAt:new Date(j.ends_at).getTime(),image:"/images/music-v33/cans.webp"}
 ].filter(t=>t&&Number.isFinite(t.endsAt)&&t.endsAt>now).map(t=>({...t,finishPrice:ZK.finishPrice(t.endsAt-now)}));
}
async function premiumState82(c,p){
 const g=await gangOf(c,p.id),history=(await c.query("SELECT action,amount,created_at FROM premium82_ledger WHERE player_id=$1 ORDER BY id DESC LIMIT 50",[p.id])).rows;
 return {balance:Number(p.premium81_balance),capPhoto:ZK.capPhoto,furniture:ZK.furniture,personal:ZK.personal,services:ZK.service,speeds:ZK.speeds,activities:await premiumActivities82(c,p),history,
  gang:g?{id:g.id,name:g.name,role:g.role,balance:Number(g.premium82_treasury),capacity:ZK.gangCapacity(g),items:ZK.gang.map(item=>({...item,level:ZK.level(g,item.id),nextPrice:ZK.gangPrice(g,item)}))}:null};
}
async function premiumDebit82(c,p,price,action){
 if(!Number.isSafeInteger(price)||price<=0)throw new GameError("Nieprawidłowa cena.");
 const q=await c.query("UPDATE players SET premium81_balance=premium81_balance-$1 WHERE id=$2 AND premium81_balance >= $1 RETURNING *",[price,p.id]);
 if(!q.rowCount)throw new GameError("Brakuje Złotych Kapsli.");
 await c.query("INSERT INTO premium82_ledger(player_id,action,amount) VALUES($1,$2,$3)",[p.id,action,-price]);
 return q.rows[0];
}
app.get("/api/premium82",auth,(req,res)=>withPlayer(req,res,async(c,p)=>premiumState82(c,p)));
app.post("/api/premium82/use",auth,(req,res)=>withPlayer(req,res,async(c,p)=>{
 const b=req.body||{},action=b.action;
 const finish=async(message)=>{const latest=(await c.query("SELECT * FROM players WHERE id=$1",[p.id])).rows[0];return {message,player:publicPlayer(await settlePlayer(c,latest)),job:publicJob(await getJob(c,p.id))};};
 if(action==="furniture"||action==="personal"){
  const item=(action==="furniture"?ZK.furniture:ZK.personal).find(x=>x.id===b.id);
  if(!item)throw new GameError("Nieznany przedmiot.");
  const owned=action==="furniture"?p.melina_owned:p.personal_owned55;
  if((owned||[]).includes(item.id))throw new GameError("Już posiadasz ten przedmiot.");
  if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
  if(action==="furniture"){
   await premiumDebit82(c,p,item.zkPrice,item.name);
   await c.query("UPDATE players SET melina_owned=array_append(melina_owned,$1),melina_equipped=$2::text[] WHERE id=$3",[item.id,nextMelinaEquipment(p,item),p.id]);
  }else{
   await premiumDebit82(c,p,item.zkPrice,item.name);
   await c.query("UPDATE players SET personal_owned55=$1,personal_equipped55=$2 WHERE id=$3",[JSON.stringify([...(owned||[]),item.id]),JSON.stringify({...p.personal_equipped55,[item.slot]:item.id}),p.id]);
  }
  return finish("Kupiono i wyposażono: "+item.name+".");
 }
 if(action==="speed"){
  const t=(await premiumActivities82(c,p)).find(x=>x.id===b.id);
  if(!t||t.endsAt!==b.endsAt)throw new GameError("Czynność się zmieniła. Spróbuj ponownie po odświeżeniu.");
  const now=Date.now(),quote=ZK.speedQuote(t.endsAt-now,b.minutes);
  if(!quote||!Number.isSafeInteger(b.maxPrice)||quote.price>b.maxPrice)throw new GameError("Cena lub czas się zmieniły. Spróbuj ponownie po odświeżeniu.");
  await premiumDebit82(c,p,quote.price,"Skrócenie: "+t.name);
  const end=new Date(Math.max(now,t.endsAt-quote.ms));
  if(t.id==="pet")await c.query("UPDATE players SET pet_training=$1 WHERE id=$2",[JSON.stringify({...p.pet_training,endsAt:end.getTime()}),p.id]);
  else if(t.id==="pet2")await c.query("UPDATE players SET pet_training83=$1 WHERE id=$2",[JSON.stringify({...p.pet_training83,endsAt:end.getTime()}),p.id]);
  else if(t.id==="collection")await c.query("UPDATE collection_jobs SET ends_at=$1 WHERE player_id=$2",[end,p.id]);
  else {const col={study:"training_ends_at",travel:"travel_ends_at",work:"work_ends_at",walk:"pet_trip_ends_at"}[t.id];await c.query("UPDATE players SET "+col+"=$1 WHERE id=$2",[end,p.id]);}
  return finish("Skrócono czas. Koszt: "+quote.price+" ZK.");
 }
 if(action==="contribute"||action==="gang"||action==="rename"){
  const g=await requireGang48(c,p,action!=="contribute");
  if(String(g.id)!==String(b.gangId))throw new GameError("Banda się zmieniła.");
  if(action==="contribute"){
   const amount=b.amount;
   if(!Number.isSafeInteger(amount)||amount<1||amount>100000||Number(g.premium82_treasury)+amount>1000000)throw new GameError("Nieprawidłowa wpłata.");
   await premiumDebit82(c,p,amount,"Wpłata do bandy "+g.name);
   await c.query("UPDATE gangs SET premium82_treasury=premium82_treasury+$1 WHERE id=$2",[amount,g.id]);
   return finish("Przekazano "+amount+" ZK do wspólnego skarbca.");
  }
  const item=ZK.gang.find(x=>x.id===b.id),price=action==="rename"?50:item&&ZK.gangPrice(g,item);
  if(!price||price!==b.price||Number(g.premium82_treasury)<price)throw new GameError("Brak kapsli w skarbcu lub zmienił się poziom.");
  if(action==="rename"){
   const name=String(b.name||"").trim();
   if(!/^[a-zA-Z0-9 _-]{3,24}$/.test(name)||name===g.name)throw new GameError("Podaj nową nazwę (3–24 znaki).");
   if((await c.query("SELECT 1 FROM gangs WHERE name=$1",[name])).rowCount)throw new GameError("Nazwa jest zajęta.");
   await c.query("UPDATE gangs SET name=$1,premium82_treasury=premium82_treasury-$2 WHERE id=$3",[name,price,g.id]);
  }else await c.query("UPDATE gangs SET premium82_levels=$1,premium82_treasury=premium82_treasury-$2 WHERE id=$3",[JSON.stringify({...g.premium82_levels,[item.id]:ZK.level(g,item.id)+1}),price,g.id]);
  await c.query("INSERT INTO premium82_ledger(player_id,action,amount) VALUES($1,$2,0)",[p.id,"Skarbiec bandy: "+(item?.name||"zmiana nazwy")+" ("+price+" ZK)"]);
  return finish("Ulepszono bandę.");
 }
 if(action==="service"){
  if(b.balance!==Number(p.premium81_balance))throw new GameError("Saldo się zmieniło. Spróbuj ponownie po odświeżeniu.");
  const item=ZK.service.find(x=>x.id===b.id);
  if(!item)throw new GameError("Nieznana usługa.");
  if(item.id.startsWith("mp")){
   const gain=Math.min(melinaOf(p).powerMax-p.energy,item.id==="mp100"?100:500);
   if(gain<=0)throw new GameError("Masz pełne MenelPower.");
   await premiumDebit82(c,p,item.price,item.name);
   await c.query("UPDATE players SET energy=energy+$1 WHERE id=$2",[gain,p.id]);
  }else if(item.id==="studyqueue"||item.id==="petqueue"){
   const column=item.id==="studyqueue"?"premium83_study_until":"premium83_pet_until",now=Date.now(),end=Math.max(now,Date.parse(p[column])||0)+7*86400000;
   await premiumDebit82(c,p,item.price,item.name);
   await c.query("UPDATE players SET "+column+"=$1 WHERE id=$2",[new Date(end),p.id]);
  }else if(item.id==="inventory"){
   if(ZK.inventoryCapacity(p)>=2500)throw new GameError("Osiągnięto maksymalną pojemność.");
   await premiumDebit82(c,p,item.price,item.name);
   await c.query("UPDATE players SET premium83_inventory_level=premium83_inventory_level+1 WHERE id=$1",[p.id]);
  }else{
   if(p.premium82_cosmetics?.[item.id])throw new GameError("Już posiadasz tę usługę.");
   await premiumDebit82(c,p,item.price,item.name);
   await c.query("UPDATE players SET premium82_cosmetics=$1 WHERE id=$2",[JSON.stringify({...p.premium82_cosmetics,[item.id]:true}),p.id]);
  }
  return finish("Aktywowano: "+item.name+".");
 }
 throw new GameError("Nieznana operacja.");
}));
function requireStationary(p){if(p.travel_destination)throw new GameError("Poczekaj na koniec podróży.");}
app.get("/api/me", async (req,res) => {
  if(!req.session.playerId)return res.json({player:null,job:null,serverNow:Date.now()});
  return withPlayer(req,res,async(c,p)=>({player:publicPlayer(p),job:publicJob(await getJob(c,p.id))}));
});
app.post("/api/profile/avatar",auth,(_req,res)=>res.status(403).json({error:"Wszyscy gracze mają jeden wspólny awatar."}));
app.get("/api/skills",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>({catalog:SKILLS,player:publicPlayer(p)})));
app.post("/api/skills/start",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const skill=SKILLS.find(x=>x.id===req.body?.id);
 if(!skill)throw new GameError("Nieznana umiejętność.");
 const waiting=pendingSkills83(p);if(waiting.length>=ZK.queueLimit(p))throw new GameError("Kolejka jest pełna.");
 const next=skillNext(skill,projectedSkillLevel72(p,skill.id));
 if(!next)throw new GameError("Masz już maksymalny poziom.");
 const balance=p.cash*100+(p.cash_grosze||0);
 if(balance<next.priceCents)throw new GameError("Nie masz wystarczającej gotówki.");
 const gang=await gangOf(c,p.id);
 const durationSeconds=Math.ceil(trainingSeconds(next,p)*(100-X48.trainingBonus(gang,"study")-2*ZK.level(gang,"study"))/100),left=balance-next.priceCents,ends=new Date(Date.now()+durationSeconds*1000);
 if(p.training_skill){
  const queued={id:skill.id,level:next.level,priceCents:next.priceCents,durationSeconds};
  const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,training_queue72=$3 WHERE id=$4 RETURNING *",[Math.floor(left/100),left%100,serializeQueue83([...waiting,queued]),p.id]);
  return {player:publicPlayer(q.rows[0]),message:"Dodano do kolejki: "+skill.name+" — poziom "+next.level+"."};
 }
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,training_skill=$3,training_ends_at=$4,training_focused=false,training_paid_cents=$6,training_points=1 WHERE id=$5 RETURNING *",[Math.floor(left/100),left%100,skill.id,ends,p.id,next.priceCents]);
 return {player:publicPlayer(q.rows[0]),message:"Rozpoczęto naukę: "+skill.name+" — poziom "+next.level+"."};
}));
app.post("/api/skills/focus",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(!p.training_skill)throw new GameError("Nie trwa żadna nauka.");
 if(p.training_focused)throw new GameError("Koncentrację możesz wykorzystać raz na szkolenie.");
 if(p.energy<5)throw new GameError("Potrzebujesz 5 MP.");
 const now=Date.now(),remaining=new Date(p.training_ends_at).getTime()-now;
 if(remaining<60000)throw new GameError("Do końca pozostała mniej niż minuta.");
 const focusBonus=req.body?.activity==="reading"&&skillLevels(p).focus>=2?.75:req.body?.activity==="practice"&&skillLevels(p).focus>=4?.7:.8;
 const ends=new Date(now+Math.ceil(remaining*focusBonus));
 const q=await c.query("UPDATE players SET training_focused=true,training_ends_at=$1,energy=energy-5 WHERE id=$2 RETURNING *",[ends,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Koncentracja skróciła pozostały czas nauki o "+Math.round((1-focusBonus)*100)+"%."};
}));
app.post("/api/skills/cancel-queue",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const queued=pendingSkill72(p);if(!queued)throw new GameError("Kolejka jest pusta.");
 if(req.body?.id!==queued.id||req.body?.level!==queued.level)throw new GameError("Kolejka się zmieniła. Odśwież szkolenia.");
 const waiting=pendingSkills83(p),removed=waiting.filter(q=>q.id===queued.id),remaining=waiting.filter(q=>q.id!==queued.id);const balance=wallet(p)+removed.reduce((n,q)=>n+q.priceCents,0);if(balance>X48.CAP)throw new GameError("Portfel jest pełny.");
 const q=remaining.length?await c.query("UPDATE players SET cash=$1,cash_grosze=$2,training_queue72=$3 WHERE id=$4 RETURNING *",[Math.floor(balance/100),balance%100,serializeQueue83(remaining),p.id]):await c.query("UPDATE players SET cash=$1,cash_grosze=$2,training_queue72=NULL WHERE id=$3 RETURNING *",[Math.floor(balance/100),balance%100,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Usunięto szkolenie z kolejki. Zwrócono pełny koszt."};
}));
app.post("/api/skills/cancel",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(!p.training_skill)throw new GameError("Nie trwa żadna nauka.");
 if(req.body?.endsAt&&req.body.endsAt!==new Date(p.training_ends_at).toISOString())throw new GameError("Szkolenie się zmieniło. Odśwież zakładkę.");
 const waiting=pendingSkills83(p),removed=waiting.filter(q=>q.id===p.training_skill),remaining=waiting.filter(q=>q.id!==p.training_skill),same=removed.length>0;
 const refund=publicSkills(p).training.refundCents+removed.reduce((n,q)=>n+q.priceCents,0),balance=wallet(p)+refund;
 if(balance>X48.CAP)throw new GameError("Portfel jest pełny.");
 const next=remaining.shift()||null;
 const args=[Math.floor(balance/100),balance%100,next?.id||null,next?new Date(Date.now()+next.durationSeconds*1000):null,p.id,next?.priceCents??null];const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,training_skill=$3,training_ends_at=$4,training_focused=false,training_paid_cents=$6,training_points=1,training_queue72="+(remaining.length?"$7":"NULL")+" WHERE id=$5 RETURNING *",remaining.length?[...args,serializeQueue83(remaining)]:args);
 return {player:publicPlayer(q.rows[0]),message:"Nauka przerwana. Odzyskano "+(refund/100).toFixed(2)+" zł."+(same?" Anulowano również zależne szkolenie z kolejki.":next?" Uruchomiono kolejne szkolenie.":"")};
}));
app.post("/api/beg-container/buy",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const next=BEG_CONTAINERS[begContainer(p).id];
 if(!next||req.body?.id!==next.id)throw new GameError("Wybierz kolejny pojemnik.");
 if(p.xp<next.minXP)throw new GameError("Brakuje doświadczenia.");
 if(wallet(p)<next.priceCents)throw new GameError("Brakuje gotówki.");
 const balance=wallet(p)-next.priceCents;
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,beg_container=$3 WHERE id=$4 RETURNING *",[Math.floor(balance/100),balance%100,next.id,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Kupiono: "+next.name+"."};
}));
app.get("/api/weapons",auth,(_req,res)=>res.json({weapons:WEAPONS,defenses:DEFENSE_ITEMS}));
app.post("/api/weapons/buy",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const item=WEAPONS.find(x=>x.key===req.body?.id);
 if(!item)throw new GameError("Nieznany przedmiot.");
 if((p.owned_weapons||[]).includes(item.key))throw new GameError("Masz już ten przedmiot.");
 if(wallet(p)<item.priceCents)throw new GameError("Nie masz wystarczającej gotówki.");
 const left=wallet(p)-item.priceCents;
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,weapon_key=$3,owned_weapons=array_append(owned_weapons,$3) WHERE id=$4 RETURNING *",[Math.floor(left/100),left%100,item.key,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Kupiono i wyposażono: "+item.name+"."};
}));
app.post("/api/weapons/equip",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const item=WEAPONS.find(x=>x.key===req.body?.id);
 if(!item||!(p.owned_weapons||[]).includes(item.key))throw new GameError("Najpierw kup ten przedmiot.");
 const q=await c.query("UPDATE players SET weapon_key=$1 WHERE id=$2 RETURNING *",[item.key,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Wyposażono: "+item.name+"."};
}));
app.post("/api/weapons/defense/buy",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const item=DEFENSE_ITEMS.find(x=>x.key===req.body?.id);
 if(!item)throw new GameError("Nieznany przedmiot obronny.");
 if(defenseOf(p))throw new GameError("Masz już aktywną ochronę. Wygasa po obronie albo po upływie czasu.");
 if(wallet(p)<item.priceCents)throw new GameError("Nie masz wystarczającej gotówki.");
 const left=wallet(p)-item.priceCents,ends=item.minutes?new Date(Date.now()+item.minutes*60000):null;
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,defense_key=$3,defense_ends_at=$4 WHERE id=$5 RETURNING *",[Math.floor(left/100),left%100,item.key,ends,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Aktywowano ochronę: "+item.name+"."};
}));
app.get("/api/melina",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>({items:MELINA_ITEMS,slots:MELINA_SLOTS,homes:homesFor(p)})));
app.post("/api/melina/upgrade",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const next=homesFor(p).find(h=>h.key===req.body?.id||h.level===req.body?.id&&!h.legacy);
 if(!next)throw new GameError("Nieznane mieszkanie.");
 if(homeOf(p).key===next.key)throw new GameError("Już tutaj mieszkasz.");
 if(next.district&&p.district!==next.district)throw new GameError("Najpierw dojedź do dzielnicy: "+districtById(next.district).name+".");
 requireStationary(p);
 const owned=ownedHomes(p),price=owned.includes(next.key)?0:next.priceCents;
 if(wallet(p)<price)throw new GameError("Nie masz wystarczającej gotówki.");
 if(next.stashMax<(p.stash_cents||0))throw new GameError("Przed przeprowadzką wypłać nadmiar pieniędzy ze schowka.");
 const left=wallet(p)-price,newOwned=[...new Set([...owned,next.key])];
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,home_key=$3,owned_homes=$4 WHERE id=$5 RETURNING *",[Math.floor(left/100),left%100,next.key,newOwned,p.id]);
 return {player:publicPlayer(await settlePlayer(c,q.rows[0])),message:"Przeprowadzka: "+next.name+". Wyposażenie zabrano ze sobą."};
}));
app.post("/api/melina/wash",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 requireStationary(p);
 if(cleanliness(p)>=100)throw new GameError("Jesteś już czysty.");
 const mode=req.body?.mode??"mp";
 if(!["free","mp","paid","sponge"].includes(mode))throw new GameError("Nieznany sposób mycia.");
 let q;
 if(mode==="free"){
  if(p.last_free_wash_at&&Date.now()-new Date(p.last_free_wash_at).getTime()<1800000)throw new GameError("Darmowe mycie dostępne raz na 30 minut.",429);
  q=await c.query("UPDATE players SET cleanliness=LEAST(100,cleanliness+25),last_free_wash_at=NOW() WHERE id=$1 RETURNING *",[p.id]);
 }else if(mode==="paid"||mode==="sponge"){
  const price=laundryPrices(p)[mode];
  if(wallet(p)<price)throw new GameError("Nie masz wystarczającej gotówki. Koszt: "+(price/100).toFixed(2).replace(".",",")+" zł.");
  const left=wallet(p)-price;
  q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,cleanliness=LEAST(100,cleanliness+$4) WHERE id=$3 RETURNING *",[Math.floor(left/100),left%100,p.id,mode==="sponge"?40:100]);
 }else{
  if(p.energy<3)throw new GameError("Potrzebujesz 3 MP.");
  q=await c.query("UPDATE players SET energy=energy-3,cleanliness=LEAST(100,cleanliness+$1) WHERE id=$2 RETURNING *",[Math.min(100,25+homeOf(p).level*10),p.id]);
 }
 return {player:publicPlayer(q.rows[0]),message:"Higiena: "+cleanliness(p)+"% → "+cleanliness(q.rows[0])+"%."};
}));
app.post("/api/melina/buy",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const item=melinaItem(req.body?.id);
  if(!item)throw new GameError("Nieznany przedmiot.");
  if(item.zkPrice)throw new GameError("Kup wyposażenie premium w sklepie Złotych Kapsli.");
  if((p.melina_owned||[]).includes(item.id))throw new GameError("Masz już ten przedmiot.");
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
app.post("/api/music/equip",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const next=INSTRUMENTS.find(x=>x.id===req.body?.id);
 if(!next)throw new GameError("Nieznany instrument.");
 const now=Date.now(),state=musicBalance(p,now);
 if(next.id===state.instrument.id)throw new GameError("Ten instrument jest już aktywny.");
 const has=state.owned.includes(next.id),price=has?0:next.priceCents;
 if(wallet(p)<price)throw new GameError("Nie masz wystarczającej gotówki.");
 const left=wallet(p)-price,owned=[...new Set([...state.owned,next.id])];
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,music_key=$3,owned_music=$4,music_bank_cents=$5,music_remainder=$6,music_since=$7 WHERE id=$8 RETURNING *",[Math.floor(left/100),left%100,next.id,owned,state.bankCents,state.remainder,new Date(now),p.id]);
 return {player:publicPlayer(q.rows[0]),message:(has?"Wybrano: ":"Kupiono: ")+next.name+"."};
}));
app.post("/api/music/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const now=Date.now(),state=musicBalance(p,now);
 if(!state.bankCents)throw new GameError("Nie ma jeszcze gotówki do odebrania.");
 const balance=wallet(p)+state.bankCents;
 if(balance>214748364799)throw new GameError("Portfel jest pełny.");
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,music_bank_cents=0,music_remainder=$3,music_since=$4 WHERE id=$5 RETURNING *",[Math.floor(balance/100),balance%100,state.remainder,new Date(now),p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,$2,$3)",[p.id,"music_cents",state.bankCents]);
 return {player:publicPlayer(q.rows[0]),message:"Odebrano dochód z muzyki: "+(state.bankCents/100).toFixed(2)+" zł."};
}));
app.post("/api/pets/train",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const pet=petById(p.pet_key),stat=PET_STATS.find(s=>s.id===req.body?.id);
 if(!pet||!stat)throw new GameError("Wybierz zwierzaka i rodzaj treningu.");
 const active=[p.pet_training,p.pet_training83].filter(Boolean);
 if(active.length>=ZK.petLimit(p)||active.some(a=>a.pet===pet.id&&a.stat===stat.id))throw new GameError("Trwa już trening zwierzaka lub brak wolnego miejsca.");
 const column=p.pet_training?"pet_training83":"pet_training";
 const quote=trainingQuote(p,pet,stat);
 if(wallet(p)<quote.priceCents)throw new GameError("Nie masz wystarczającej gotówki.");
 const left=wallet(p)-quote.priceCents,now=Date.now(),training={pet:pet.id,stat:stat.id,startedAt:now,endsAt:now+quote.seconds*1000};
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,"+column+"=$3 WHERE id=$4 RETURNING *",[Math.floor(left/100),left%100,JSON.stringify(training),p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Rozpoczęto trening: "+stat.name+"."};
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
app.get("/api/districts", (_req,res) => {const now=Date.now();res.json({city:"Szczecin",start:"stolczyn",districts:DISTRICTS.map(d=>publicDistrict(d,now)),maxMinutes:MINUTES_MAX,serverNow:now,potentialNextAt:districtPotentialAt(now).nextAt});});
const newsAt=require("./neighborhood-news.cjs").makeNewsFeed(DISTRICTS);
app.get("/api/news",(req,res)=>{
 const district=req.query?.district;
 if(district!==undefined&&!districtById(district))return res.status(400).json({error:"Nieznana dzielnica."});
 res.set("Cache-Control","no-store");
 res.json(newsAt(Date.now(),district));
});
app.get("/api/market",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>marketQuote(Date.now(),p.district,skillLevels(p).wise===1)));
app.post("/api/districts/travel",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 const d=districtById(req.body?.district),mode=req.body?.mode;checkDistrict(d,p);
 requireStationary(p);
 if(p.work_key||await getJob(c,p.id))throw new GameError("Najpierw zakończ aktualne zajęcie.");
 if(!["ticket","free"].includes(mode))throw new GameError("Wybierz bilet albo jazdę na gapę.");
 const route=routeBetween(p.district,d.id);if(!route)throw new GameError("Jesteś już w tej dzielnicy.");
 const fare=mode==="ticket"?route.fareCents:0;
 if(wallet(p)<fare)throw new GameError("Brakuje gotówki na bilet.");
 const travelMinutes=Math.max(1,Math.ceil(route.minutes*(100-(X55.equipmentBonus(p).travel||0))/100));
 const left=wallet(p)-fare,started=new Date(),ends=new Date(started.getTime()+travelMinutes*60000);
 const caught=caughtOnTravel(mode);
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,travel_destination=$3,travel_mode=$4,travel_started_at=$5,travel_ends_at=$6,travel_caught=$7,travel_note=NULL WHERE id=$8 RETURNING *",[Math.floor(left/100),left%100,d.id,mode,started,ends,caught,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Jedziesz do "+d.name+" · "+travelMinutes+" min."};
}));
app.get("/api/collection",auth,async(req,res)=>res.json({job:publicJob(await getJob(pool,req.session.playerId)),serverNow:Date.now()}));
app.post("/api/collection/start",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
  const d=districtById(req.body?.district),minutes=req.body?.minutes;
  checkDistrict(d,p);requireStationary(p);
  if(d.id!==p.district)throw new GameError("Najpierw dojedź do wybranej dzielnicy.");
  if(!Number.isInteger(minutes)||minutes<1||minutes>MINUTES_MAX)throw new GameError("Wybierz od 1 do 720 minut.");
  
  if(await getJob(c,p.id))throw new GameError("Masz już rozpoczęte zbieranie.");
  const cost=Math.ceil(minutes/15);
  if(p.energy<cost)throw new GameError("Brakuje MenelPower. Potrzebujesz "+cost+" MP.");
  const started=new Date(),ends=new Date(started.getTime()+minutes*60000);
  const rented=req.body?.rentCart===true,rental=rented?cartRentalCost(minutes):0;
  if(wallet(p)<rental)throw new GameError("Brakuje gotówki na wynajem wózka.");
  if(rental){const left=wallet(p)-rental;await c.query("UPDATE players SET cash=$1,cash_grosze=$2 WHERE id=$3 RETURNING *",[Math.floor(left/100),left%100,p.id]);}
  const membership=await gangOf(c,p.id),territoryBonus=membership&&(await c.query("SELECT 1 FROM territories48 WHERE district=$1 AND owner=$2",[d.id,membership.id])).rowCount?10:0;
  const found=loot(p,minutes),wear=decay(p,minutes);
  const result=await c.query("INSERT INTO collection_jobs(player_id,district,started_at,ends_at,minutes,reward_cans,reward_xp,reward_supplies,reward_collectible) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *",[p.id,d.id,started,ends,minutes,collectionCans(minutes,d,p,weatherAt(started.getTime()).bonus,(rented?12:0)+territoryBonus+2*ZK.level(membership,"collection"),districtPotentialAt(started.getTime()).values[d.id]),collectionXP(minutes,d),JSON.stringify(found),ZK.inventoryUsed(p)<ZK.inventoryCapacity(p)?(rollCollectible(efficiency(p))?.id||null):null]);
  const q=await c.query("UPDATE players SET district=$1,energy=energy-$2,cleanliness=GREATEST(0,cleanliness-$4),hunger=GREATEST(0,hunger-$5),intoxication=GREATEST(0,intoxication-$6),nicotine=GREATEST(0,nicotine-$7) WHERE id=$3 RETURNING *",[d.id,cost,p.id,wear.cleanliness,wear.hunger,wear.intoxication,wear.nicotine]);
  return {job:publicJob(result.rows[0]),player:publicPlayer(q.rows[0]),message:"Rozpoczęto zbieranie w dzielnicy "+d.name+"."+(territoryBonus?" Bonus rewiru +10%.":"")};
}));
app.post("/api/collection/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const job=await getJob(c,p.id);
  if(!job)throw new GameError("Nie masz rozpoczętego zbierania.");
  if(Date.now()<new Date(job.ends_at).getTime())throw new GameError("Zbieranie jeszcze trwa.");
  const found=job.reward_supplies||{},supplies=mergeSupplies(p.supplies,found);
  const item=getCollectible(job.reward_collectible),collectibles={...(p.collectibles||{})};
  if(item)collectibles[item.id]=(collectibles[item.id]||0)+1;
  const list=[...SUPPLIES.filter(x=>found[x.id]).map(x=>x.name+" ×"+found[x.id]),...(item?[item.name+" ("+item.label+")"]:[])].join(", ");
  const q=await c.query("UPDATE players SET cans=cans+$1,xp=xp+$2,supplies=$4,last_find=COALESCE(NULLIF($5,''),last_find),collectibles=$6 WHERE id=$3 RETURNING *",[job.reward_cans,job.reward_xp,p.id,JSON.stringify(supplies),list,JSON.stringify(collectibles)]);
  await c.query("DELETE FROM collection_jobs WHERE player_id=$1",[p.id]);
  await c.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,'collection',$2,$3)",[p.id,job.reward_cans,JSON.stringify({supplies:found,district:job.district,collectible:item?.id||null})]);
  if(item?.rarity==="super")await c.query("INSERT INTO street_chat(player_id,body,system_event) VALUES($1,$2,true)",[p.id,"Gracz "+p.username+" znalazł super rzadki przedmiot: "+item.name+"!"]);
  return {job:null,reward:{cans:job.reward_cans,xp:job.reward_xp,supplies:found,collectible:item},player:publicPlayer(q.rows[0]),message:"Zebrano "+job.reward_cans+" puszek i "+job.reward_xp+" XP!"+(list?" Znaleziono również: "+list+".":"")};
}));
app.post("/api/collection/cancel",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  const job=await getJob(c,p.id);
  if(!job)throw new GameError("Nie ma zbierania do przerwania.");
  if(Date.now()>=new Date(job.ends_at).getTime())throw new GameError("Zbieranie ukończone. Odbierz puszki.");
  await c.query("DELETE FROM collection_jobs WHERE player_id=$1",[p.id]);
  return {job:null,player:publicPlayer(p),message:"Przerwano zbieranie bez nagrody."};
}));
app.post("/api/cans/sell",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
  requireStationary(p);
  const quantity=req.body?.quantity;
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>p.cans)throw new GameError("Podaj liczbę posiadanych puszek.");
  const quote=marketQuote(Date.now(),p.district,skillLevels(p).wise===1);
  if(req.body?.tick!==quote.tick || req.body?.district!==p.district || (req.body.priceCents!==undefined&&req.body.priceCents!==quote.priceCents))throw new GameError("Kurs właśnie się zmienił. Sprawdź aktualną cenę i ponów sprzedaż.",409);
  const amount=quantity*quote.priceCents;
  const total=(p.cash_grosze||0)+amount;
  const q=await c.query("UPDATE players SET cans=cans-$1,cash=cash+$2,cash_grosze=$3 WHERE id=$4 RETURNING *",[quantity,Math.floor(total/100),total%100,p.id]);
  await c.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,'can_sale_cents',$2),($1,'can_sale_qty56',$3)",[p.id,amount,quantity]);
  return {player:publicPlayer(q.rows[0]),market:quote,message:"Sprzedano "+quantity+" puszek za "+(amount/100).toFixed(2).replace(".",",")+" zł."};
}));
const email57=Email57.install({app,pool,auth,bcrypt,rateLimit,STARTER_PACK});
app.post("/api/settings/rename",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const username=typeof req.body?.username==="string"?req.body.username.trim():"";
 if(!/^[a-zA-Z0-9_]{3,20}$/.test(username))throw new GameError("Nazwa: 3–20 znaków, litery, cyfry i _.");
 if(username===p.username)return {player:publicPlayer(p),message:"Nazwa nie uległa zmianie."};
 try{
  const q=await c.query("UPDATE players SET username=$1 WHERE id=$2 RETURNING *",[username,p.id]);
  return {player:publicPlayer(q.rows[0]),message:"Nazwa menela została zmieniona."};
 }catch(e){if(e.code==="23505")throw new GameError("Ta nazwa jest już zajęta.",409);throw e;}
}));
app.post("/api/logout", async(req,res)=>{
  if(req.session.playerId)await pool.query("DELETE FROM online_presence WHERE session_key=$1",[presenceKey(req)]);
  req.session.destroy(err=>err?res.status(500).json({error:"Nie udało się wylogować."}):res.json({ok:true}));
});
app.get("/api/leaderboard", async (_req,res) => {
  const r=await pool.query("SELECT id,username,cash,cash_grosze,xp FROM players ORDER BY xp DESC,cash DESC,cash_grosze DESC LIMIT 20");
  res.json({players:r.rows.map(p=>({id:p.id,username:p.username,cash:p.cash+(p.cash_grosze||0)/100,xp:p.xp,level:levelForXP(p.xp)}))});
});
app.get("/api/lombard",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>({items:COLLECTIBLES,owned:p.collectibles||{}})));
app.post("/api/lombard/sell",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const item=getCollectible(req.body?.id),quantity=req.body?.quantity,owned={...(p.collectibles||{})};
 if(!item||!Number.isSafeInteger(quantity)||quantity<1||quantity>(owned[item.id]||0))throw new GameError("Nie masz tylu sztuk tego przedmiotu.");
 if(p.equipped_relic===item.id&&quantity>=p.collectibles[item.id])throw new GameError("Najpierw zdejmij używany rupieć.");
 const amount=item.priceCents*quantity,total=wallet(p)+amount;
 if(!Number.isSafeInteger(total)||total>214748364799||amount>2147483647)throw new GameError("Osiągnięto limit gotówki.");
 owned[item.id]-=quantity;if(!owned[item.id])delete owned[item.id];
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,collectibles=$3 WHERE id=$4 RETURNING *",[Math.floor(total/100),total%100,JSON.stringify(owned),p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,'lombard_sale_cents',$2,$3)",[p.id,amount,JSON.stringify({item:item.id,quantity})]);
 return {player:publicPlayer(q.rows[0]),message:"Sprzedano "+item.name+" ×"+quantity+" za "+(amount/100).toFixed(2).replace(".",",")+" zł."};
}));
app.get("/api/shop", (_req,res)=>res.json({items:SUPPLIES}));
app.get("/api/inventory",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const q=await c.query("SELECT amount,details,created_at FROM game_events WHERE player_id=$1 AND event_type='collection' ORDER BY created_at DESC,id DESC LIMIT 50",[p.id]);
 return {items:[...SUPPLIES.map(x=>({...x,quantity:p.supplies?.[x.id]||0})),...COLLECTIBLES.map(x=>({...x,quantity:p.collectibles?.[x.id]||0}))].filter(x=>x.quantity>0),cans:p.cans,lastFind:p.last_find||null,history:q.rows.map(r=>({cans:r.amount,date:r.created_at,district:districtById(r.details?.district)?.name||null,items:r.details?.supplies==null?null:[...SUPPLIES.filter(x=>r.details.supplies[x.id]>0).map(x=>({name:x.name,quantity:r.details.supplies[x.id]})),...(getCollectible(r.details.collectible)?[{name:getCollectible(r.details.collectible).name,quantity:1}]:[])]}))};
}));
app.post("/api/shop/buy",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 // Supplies can be bought and used while a timed activity or journey is running.
 const item=SUPPLIES.find(x=>x.id===req.body?.id);
 if(!item)throw new GameError("Nieznany produkt.");
 if(wallet(p)<item.priceCents)throw new GameError("Brakuje gotówki.");
 if((p.supplies?.[item.id]||0)>=1000000)throw new GameError("Za dużo tego produktu.");
 const cash=wallet(p)-item.priceCents,supplies=mergeSupplies(p.supplies,{[item.id]:1});
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,supplies=$3 WHERE id=$4 RETURNING *",[Math.floor(cash/100),cash%100,JSON.stringify(supplies),p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Kupiono: "+item.name+"."};
}));
app.post("/api/inventory/use",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 // Supplies can be bought and used while a timed activity or journey is running.
 const item=SUPPLIES.find(x=>x.id===req.body?.id);
 if(!item||!(p.supplies?.[item.id]>0))throw new GameError("Nie masz tego produktu.");
 const before=condition(p)[item.stat];
 if(before>=100)throw new GameError("Ten wskaźnik jest już pełny.");
 const after=Math.min(100,before+item.gain),supplies=mergeSupplies(p.supplies,{[item.id]:-1});
 // stat is a server-owned catalog constant, never a request parameter.
 const q=await c.query("UPDATE players SET "+item.stat+"=$1,supplies=$2 WHERE id=$3 RETURNING *",[after,JSON.stringify(supplies),p.id]);
 return {player:publicPlayer(q.rows[0]),message:item.name+": "+before+"% → "+after+"%."};
}));
app.post("/api/inventory/sell",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const item=SUPPLIES.find(x=>x.id===req.body?.id),quantity=req.body?.quantity;
 if(!item||!Number.isSafeInteger(quantity)||quantity<1||quantity>(p.supplies?.[item.id]||0))throw new GameError("Podaj liczbę posiadanych produktów.");
 const amount=Math.floor(item.priceCents*quantity/2),total=wallet(p)+amount;
 if(!Number.isSafeInteger(total)||total>214748364799)throw new GameError("Osiągnięto limit gotówki.");
 const supplies=mergeSupplies(p.supplies,{[item.id]:-quantity});
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,supplies=$3 WHERE id=$4 RETURNING *",[Math.floor(total/100),total%100,JSON.stringify(supplies),p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,'supply_sale_cents',$2,$3)",[p.id,amount,JSON.stringify({item:item.id,quantity})]);
 return {player:publicPlayer(q.rows[0]),message:"Sprzedano "+item.name+" ×"+quantity+" za "+(amount/100).toFixed(2).replace(".",",")+" zł."};
}));
app.post("/api/inventory/equip",auth,(_req,res)=>res.status(410).json({error:"Ekwipunek uliczny został tymczasowo wyłączony."}));
app.post("/api/stash",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const amount=req.body?.amountCents,deposit=req.body?.action==="deposit";
 if(!Number.isSafeInteger(amount)||amount<=0||!["deposit","withdraw"].includes(req.body?.action))throw new GameError("Podaj poprawną kwotę.");
 const saved=p.stash_cents||0,available=wallet(p);
 if(deposit&&(amount>available||amount+saved>stashMax(p)))throw new GameError("Za mało gotówki lub miejsca w schowku.");
 if(!deposit&&amount>saved)throw new GameError("Nie masz tylu pieniędzy w schowku.");
 const cash=available+(deposit?-amount:amount);
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,stash_cents=$3 WHERE id=$4 RETURNING *",[Math.floor(cash/100),cash%100,saved+(deposit?amount:-amount),p.id]);
 return {player:publicPlayer(q.rows[0]),message:deposit?"Gotówka schowana.":"Gotówka wypłacona."};
}));
app.post("/api/action/:type",auth,async(req,res)=>{
  if(req.params.type==="cans")return res.status(400).json({error:"Wybierz czas w zakładce Puszki."});
  const music=req.params.type==="music";
  const actions={
    beg:{cans:0,energy:5},music:{cans:0,energy:5}
  };
  const a=Object.hasOwn(actions,req.params.type)?actions[req.params.type]:null; if(!a) return res.status(404).json({error:"Nieznana akcja."});
  return withPlayer(req,res,async(client,p)=>{
    const actionDistrict=districtById(req.body?.district || p.district);
    if(p.travel_destination||!actionDistrict||actionDistrict.id!==p.district)throw new GameError("Najpierw dojedź do wybranej dzielnicy.");
    if(p.work_key||await getJob(client,p.id))throw new GameError("Najpierw zakończ zbieranie puszek.");
    if(p.last_action_at && Date.now()-new Date(p.last_action_at).getTime()<8000)throw new GameError("Złap oddech. Spróbuj za kilka sekund.",429);
    if(p.energy<a.energy)throw new GameError("Brakuje MenelPower. Odzyskujesz 4–5 MP co 5 minut.");
    const gang56=await gangOf(client,p.id);
    const rewardCents=music?Math.round(randomInt(25,75)*(100+skillLevels(p).music*5)/100):Math.round(donationCents(actionDistrict,p)*(1+X56.assetLevel(gang56,"income")*.02)),rewardXP=randomInt(4,7),total=(p.cash_grosze||0)+rewardCents;
    const item=music||ZK.inventoryUsed(p)>=ZK.inventoryCapacity(p)?null:rollDonationCollectible(efficiency(p)),collectibles={...(p.collectibles||{})};
    if(item)collectibles[item.id]=(collectibles[item.id]||0)+1;
    const label=item?item.name+" ("+item.label+")":"";
    const updated=await client.query("UPDATE players SET cash=cash+$1,cash_grosze=$7,cans=cans+$2,xp=xp+$3,energy=GREATEST(0,energy-$4),hunger=GREATEST(0,hunger-2),last_action_at=NOW(),district=$6,collectibles=$8,last_find=COALESCE(NULLIF($9,''),last_find) WHERE id=$5 RETURNING *",[Math.floor(total/100),a.cans,rewardXP,a.energy,p.id,actionDistrict.id,total%100,JSON.stringify(collectibles),label]);
    await client.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,$2,$3,$4)",[p.id,music?"music_cents":"beg_cents",rewardCents,JSON.stringify({district:actionDistrict.id,collectible:item?.id||null})]);
    if(item?.rarity==="super")await client.query("INSERT INTO street_chat(player_id,body,system_event) VALUES($1,$2,true)",[p.id,"Gracz "+p.username+" dostał super rzadki przedmiot w datkach: "+item.name+"!"]);
    return {message:"Otrzymano "+(rewardCents/100).toFixed(2).replace(".",",")+" zł i "+rewardXP+" XP"+(!music&&totalDonationBonus(p)?" (z bonusem +"+totalDonationBonus(p)+"%)":"")+"."+(item?" W datkach otrzymano także: "+label+". Trafił do inwentarza.":""),reward:{cashCents:rewardCents,xp:rewardXP,collectible:item},player:publicPlayer(updated.rows[0])};
  });

});
app.get("/api/profile/overview",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const events=await c.query("SELECT event_type,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::bigint AS total FROM game_events WHERE player_id=$1 GROUP BY event_type",[p.id]);
 const rank=await c.query("SELECT (COUNT(*)+1)::int AS position FROM players WHERE (xp,cash,cash_grosze) > ($1,$2,$3)",[p.xp,p.cash,p.cash_grosze||0]);
 return {position:rank.rows[0].position,events:Object.fromEntries(events.rows.map(e=>[e.event_type,{count:Number(e.count),total:Number(e.total)}]))};
}));
app.get("/api/profile/relations",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const q=await c.query("SELECT r.kind,p.username FROM player_relations r JOIN players p ON p.id=r.target_id WHERE r.player_id=$1 ORDER BY p.username",[p.id]);return {relations:q.rows};
}));
app.post("/api/profile/relations",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const username=String(req.body?.username||"").trim(),kind=req.body?.kind;
 if(!username||username.length>20||!["friend","blocked","remove"].includes(kind))throw new GameError("Podaj login i poprawną akcję.");
 const target=await c.query("SELECT id FROM players WHERE LOWER(username)=LOWER($1)",[username]);
 const id=target.rows[0]?.id;if(!id||String(id)===String(p.id))throw new GameError("Nie znaleziono innego gracza.");
 if(kind==="remove")await c.query("DELETE FROM player_relations WHERE player_id=$1 AND target_id=$2",[p.id,id]);
 else await c.query("INSERT INTO player_relations(player_id,target_id,kind) VALUES($1,$2,$3) ON CONFLICT(player_id,target_id) DO UPDATE SET kind=EXCLUDED.kind",[p.id,id,kind]);
 return {message:"Lista kontaktów została zapisana."};
}));
async function isBlocked(c,a,b){const r=await c.query("SELECT 1 FROM player_relations WHERE kind='blocked' AND ((player_id=$1 AND target_id=$2) OR (player_id=$2 AND target_id=$1))",[a,b]);return r.rowCount>0;}
app.get("/api/actions/history",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const q=await c.query("SELECT event_type,amount,details,created_at FROM game_events WHERE player_id=$1 AND event_type IN ('risk_gain_cents','risk_loss_cents') ORDER BY created_at DESC,id DESC LIMIT 30",[p.id]);
 return {history:q.rows.map(r=>({name:RISK_ACTIONS.find(a=>a.id===r.details?.action)?.name||"Ryzykowna akcja",success:r.event_type==="risk_gain_cents",amount:r.amount,date:r.created_at}))};
}));
app.post("/api/actions/risk",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 requireStationary(p);if(p.work_key)throw new GameError("Zakończ bieżącą fuchę lub przestępstwo.");
 const a=RISK_ACTIONS.find(x=>x.id===req.body?.id);
 if(!a)throw new GameError("Wybierz akcję z listy.");
 if(levelForXP(p.xp)<a.minLevel)throw new GameError("Wymagany poziom "+a.minLevel+".");
 if(p.energy<a.mp)throw new GameError("Potrzebujesz "+a.mp+" MP.");
 const quote=riskQuote85(a,p),success=randomInt(100)<quote.chance,reward=success?randomInt(Math.ceil(quote.maxCents*.5),quote.maxCents+1):-randomInt(Math.ceil(quote.maxLoss*.5),quote.maxLoss+1);
 const end=new Date(Date.now()+a.minutes*60000);
 const q=await c.query("UPDATE players SET work_key=$1,work_ends_at=$2,work_reward=$3,energy=energy-$4,last_risk_at=NOW() WHERE id=$5 RETURNING *",["risk:"+a.id,end,reward,a.mp,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Rozpoczęto: "+a.name+". Wynik poznasz po upływie czasu."};
}));
app.post("/api/pets/name",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(!petOf(p))throw new GameError("Najpierw wybierz zwierzaka.");
 const name=String(req.body?.name||"").trim();if(name.length<1||name.length>24||/[\x00-\x1f]/.test(name))throw new GameError("Imię musi mieć 1–24 znaki.");
 const names={...(p.pet_nicknames||{}),[p.pet_key]:name};
 const q=await c.query("UPDATE players SET pet_nicknames=$1 WHERE id=$2 RETURNING *",[JSON.stringify(names),p.id]);return {player:publicPlayer(q.rows[0]),message:"Zmieniono imię kompana."};
}));
app.post("/api/pets/contest",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 requireStationary(p);if(!petOf(p)||p.pet_trip_key||p.work_key||await getJob(c,p.id))throw new GameError("Wybierz dostępnego kompana i zakończ zajęcie.");
 if(p.energy<3)throw new GameError("Potrzebujesz 3 MP.");
 if(p.last_pet_contest_at&&Date.now()-new Date(p.last_pet_contest_at).getTime()<3600000)throw new GameError("Kolejne zawody po godzinie.");
 const win=randomInt(0,100)<Math.min(80,40+petRank(p)*3),reward=win?100:0,cash=wallet(p)+reward;
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,energy=energy-3,xp=xp+$3,last_pet_contest_at=NOW() WHERE id=$4 RETURNING *",[Math.floor(cash/100),cash%100,win?5:1,p.id]);return {player:publicPlayer(q.rows[0]),message:win?"Kompan wygrał zawody sprawnościowe! +1 zł i 5 XP.":"Kompan ukończył zawody. +1 XP."};
}));
async function gangOf(db,playerId,lock=false){
 const r=await db.query("SELECT g.*,gm.role FROM gang_members gm JOIN gangs g ON g.id=gm.gang_id WHERE gm.player_id=$1"+(lock?" FOR UPDATE OF g":""),[playerId]);return r.rows[0]||null;
}
app.get("/api/gangs",auth,async(req,res)=>{
 const r=await pool.query("SELECT g.id,g.name,g.level,g.rivalry_points,g.premium82_levels,(g.join_password56 IS NOT NULL) AS protected,p.username AS leader,COUNT(gm.player_id)::int AS members FROM gangs g JOIN players p ON p.id=g.leader_id LEFT JOIN gang_members gm ON gm.gang_id=g.id GROUP BY g.id,p.username ORDER BY g.rivalry_points DESC,g.level DESC,g.name");
 const own=await gangOf(pool,req.session.playerId);
 const roster=own?(await pool.query("SELECT p.username,gm.role,p.xp,p.pvp_wins FROM gang_members gm JOIN players p ON p.id=gm.player_id WHERE gm.gang_id=$1 ORDER BY gm.role DESC,p.xp DESC",[own.id])).rows:[];
 res.json({gangs:r.rows.map(g=>({...g,capacity:ZK.gangCapacity(g)})),own:own?{id:own.id,name:own.name,role:own.role,level:own.level,treasuryCents:own.treasury_cents,rivalryPoints:own.rivalry_points,capacity:ZK.gangCapacity(own),nextCost:GANG_UPGRADES[own.level]||0,roster}:null});
});
app.post("/api/gangs",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 const name=String(req.body?.name||"").trim();if(!/^[a-zA-Z0-9 _-]{3,24}$/.test(name))throw new GameError("Nazwa bandy: 3–24 znaki.");
 if(await gangOf(c,p.id))throw new GameError("Już należysz do bandy.");
 const g=await c.query("INSERT INTO gangs(name,leader_id) VALUES($1,$2) ON CONFLICT(name) DO NOTHING RETURNING id",[name,p.id]);if(!g.rowCount)throw new GameError("Ta nazwa jest już zajęta.",409);
 await c.query("INSERT INTO gang_members(gang_id,player_id,role) VALUES($1,$2,'leader')",[g.rows[0].id,p.id]);
 return {ok:true,message:"Banda założona."};
}));
app.post("/api/gangs/join/:id",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 if(await gangOf(c,p.id))throw new GameError("Już należysz do bandy.");
 const id=String(req.params.id);if(!/^\d{1,15}$/.test(id))throw new GameError("Nieznana banda.");
 const g=await c.query("SELECT id,level,join_password56,premium82_levels FROM gangs WHERE id=$1 FOR UPDATE",[id]);if(!g.rowCount)throw new GameError("Nie znaleziono bandy.",404);
 if(g.rows[0].join_password56&&(typeof req.body?.password!=="string"||!await bcrypt.compare(req.body.password,g.rows[0].join_password56)))throw new GameError("Podaj poprawne hasło bandy.");
 const count=await c.query("SELECT COUNT(*)::int AS n FROM gang_members WHERE gang_id=$1",[id]);if(count.rows[0].n>=ZK.gangCapacity(g.rows[0]))throw new GameError("Banda jest pełna.");
 await c.query("INSERT INTO gang_members(gang_id,player_id) VALUES($1,$2)",[id,p.id]);return {ok:true,message:"Dołączono do bandy."};
}));
app.post("/api/gangs/leave",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 const own=await gangOf(c,p.id,true);if(!own)throw new GameError("Nie należysz do bandy.");
 await c.query("DELETE FROM gang_members WHERE player_id=$1",[p.id]);
 if(own.role==="leader"){
  const next=await c.query("SELECT player_id FROM gang_members WHERE gang_id=$1 ORDER BY joined_at,player_id LIMIT 1",[own.id]);
  if(next.rowCount){await c.query("UPDATE gangs SET leader_id=$1 WHERE id=$2",[next.rows[0].player_id,own.id]);await c.query("UPDATE gang_members SET role='leader' WHERE player_id=$1",[next.rows[0].player_id]);}
  else {const cash=wallet(p)+own.treasury_cents;await c.query("UPDATE players SET cash=$1,cash_grosze=$2 WHERE id=$3",[Math.floor(cash/100),cash%100,p.id]);await c.query("DELETE FROM gangs WHERE id=$1",[own.id]);}
 }
 return {ok:true,message:"Opuszczono bandę."};
}));
app.post("/api/gangs/contribute",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const amount=req.body?.amountCents;if(!Number.isSafeInteger(amount)||amount<=0||amount>1000000||amount>wallet(p))throw new GameError("Podaj poprawną kwotę.");
 const own=await gangOf(c,p.id,true);if(!own)throw new GameError("Nie należysz do bandy.");
 if(own.treasury_cents+amount>ZK.treasuryCap(own))throw new GameError("Skarbiec bandy jest pełny.");
 const left=wallet(p)-amount;
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2 WHERE id=$3 RETURNING *",[Math.floor(left/100),left%100,p.id]);
 await c.query("UPDATE gangs SET treasury_cents=treasury_cents+$1 WHERE id=$2",[amount,own.id]);return {player:publicPlayer(q.rows[0]),message:"Wpłacono do wspólnego skarbca."};
}));
app.post("/api/gangs/upgrade",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const own=await gangOf(c,p.id,true);if(!own||own.role!=="leader")throw new GameError("Tylko lider może rozbudować bandę.");
 const price=GANG_UPGRADES[own.level];if(!price)throw new GameError("Maksymalny poziom bandy.");
 if(own.treasury_cents<price)throw new GameError("Za mało pieniędzy w skarbcu.");
 await c.query("UPDATE gangs SET treasury_cents=treasury_cents-$1,level=level+1 WHERE id=$2",[price,own.id]);return {message:"Banda awansowała na poziom "+(own.level+1)+"."};
}));
app.post("/api/pvp/toggle",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(typeof req.body?.enabled!=="boolean")throw new GameError("Nieprawidłowy wybór.");
 if(await pendingDuel48(c,p.id))throw new GameError("Poczekaj na zakończenie pojedynku.");
 if(req.body.enabled&&p.xp<100)throw new GameError("Pojedynki od poziomu 2.");
 const q=await c.query("UPDATE players SET pvp_enabled=$1 WHERE id=$2 RETURNING *",[req.body.enabled,p.id]);return {player:publicPlayer(q.rows[0]),message:req.body.enabled?"Pojedynki włączone.":"Pojedynki wyłączone."};
}));
app.get("/api/pvp",auth,async(req,res)=>{
 const p=await me(req);if(!p)return res.status(401).json({error:"Zaloguj się."});
 const own=await gangOf(pool,p.id),r=await pool.query("SELECT p.*,g.level AS gang_level,g.specialties AS gang_specialties,g.premium82_levels AS gang_premium82_levels,gm.gang_id,(SELECT COUNT(*)::int FROM duel_history dh WHERE dh.attacker_id=$1 AND dh.defender_id=p.id AND dh.created_at>NOW()-INTERVAL '24 hours') AS attacks_today FROM players p LEFT JOIN gang_members gm ON gm.player_id=p.id LEFT JOIN gangs g ON g.id=gm.gang_id WHERE p.id<>$1 AND p.pvp_enabled AND p.xp>=100 AND (p.vacation_until IS NULL OR p.vacation_until<=NOW()) AND NOT EXISTS(SELECT 1 FROM pending_duels48 pd WHERE pd.status='pending' AND (pd.attacker_id=p.id OR pd.defender_id=p.id)) AND p.district=$2 AND p.xp>=$3 AND p.xp<$4 AND p.work_key IS NULL AND p.travel_destination IS NULL AND NOT EXISTS(SELECT 1 FROM collection_jobs j WHERE j.player_id=p.id) AND (p.last_targeted_at IS NULL OR p.last_targeted_at<NOW()-INTERVAL '10 minutes') ORDER BY p.xp LIMIT 40",[p.id,p.district,xpForLevel(Math.max(2,levelForXP(p.xp)-2)),xpForLevel(levelForXP(p.xp)+3)]);
 const hist=await pool.query("SELECT d.id,d.created_at,d.loot_cents,d.winner_id,d.report,a.username AS attacker,b.username AS defender,d.attacker_id,d.defender_id FROM duel_history d JOIN players a ON a.id=d.attacker_id JOIN players b ON b.id=d.defender_id WHERE d.attacker_id=$1 OR d.defender_id=$1 ORDER BY d.id DESC LIMIT 50",[p.id]);
 const ranking=await pool.query("SELECT id,username,xp,pvp_wins,pvp_losses,pvp_draws,pvp_rating,pvp_best_streak FROM players WHERE pvp_enabled OR pvp_wins+pvp_losses+pvp_draws>0 ORDER BY pvp_rating DESC,pvp_wins DESC,id ASC LIMIT 50");
 const position=await pool.query("SELECT COUNT(*)::int+1 AS place FROM players WHERE (pvp_enabled OR pvp_wins+pvp_losses+pvp_draws>0) AND (pvp_rating>$1 OR (pvp_rating=$1 AND (pvp_wins>$2 OR (pvp_wins=$2 AND id<$3))))",[p.pvp_rating||0,p.pvp_wins||0,p.id]);
 const interruptions=(await pool.query("SELECT x.status,x.created_at,a.username AS attacker,d.username AS defender FROM pending_duels48 x JOIN players a ON a.id=x.attacker_id JOIN players d ON d.id=x.defender_id WHERE x.status IN ('avoided','cancelled') AND (x.attacker_id=$1 OR x.defender_id=$1) ORDER BY x.id DESC LIMIT 10",[p.id])).rows;
 const pending=await pendingDuel48(pool,p.id),rival=pending?(await pool.query("SELECT username FROM players WHERE id=$1",[idEq(pending.attacker_id,p.id)?pending.defender_id:pending.attacker_id])).rows[0]:null;
 res.json({interruptions,pending:pending?{id:pending.id,incoming:idEq(pending.defender_id,p.id),endsAt:pending.ends_at,opponent:rival?.username||"Rywal"}:null,stats:statsWithGang48(p,own),gangBonus:(own?.level||0)*2,summary:pvpSummary(p),position:position.rows[0].place,
 targets:r.rows.filter(t=>!own||String(t.gang_id)!==String(own.id)).map(t=>({id:t.id,username:t.username,level:levelForXP(t.xp),wins:t.pvp_wins,...statsWithGang48(t,{level:t.gang_level||0,specialties:t.gang_specialties||{},premium82_levels:t.gang_premium82_levels||{}}),rating:t.pvp_rating,attacksToday:t.attacks_today})),
 history:hist.rows.map(h=>({...h,loot_cents:Number(h.loot_cents),outcome:h.winner_id==null?"draw":String(h.winner_id)===String(p.id)?"win":"loss"})),
 ranking:ranking.rows.map((r,i)=>({id:r.id,username:r.username,level:levelForXP(r.xp),wins:r.pvp_wins,losses:r.pvp_losses,draws:r.pvp_draws,rating:r.pvp_rating,bestStreak:r.pvp_best_streak,position:i+1}))});
});
async function pendingDuel48(c,id){
 return (await c.query("SELECT * FROM pending_duels48 WHERE status='pending' AND (attacker_id=$1 OR defender_id=$1) ORDER BY id LIMIT 1",[id])).rows[0]||null;
}
function statsWithGang48(p,g,protection=true){
 const stats=combatStats(p,g?.level||0,protection);
 const boost=X56.activeMobilization(g)?1.05:1,morale=0.85+X56.mood(p)/500;
 return {...stats,attack:Math.round((stats.attack+X48.trainingBonus(g,"attack"))*(1+X56.assetLevel(g,"armory")*.03)*boost*morale*(1+.02*ZK.level(g,"attack"))),defense:Math.round((stats.defense+X48.trainingBonus(g,"defense"))*(1+X56.assetLevel(g,"base")*.03)*boost*morale*(1+.02*ZK.level(g,"defense")))};
}
app.post("/api/pvp/fight",auth,async(req,res)=>pairAction48(req,res,req.body?.id,async(c,a,d)=>{
 canUse48(a);canUse48(d);
 if(Date.parse(a.hospital56)>Date.now()||Date.parse(d.hospital56)>Date.now())throw new GameError("Jeden z graczy jest w szpitalu.");
 if(!a.pvp_enabled||!d.pvp_enabled||a.xp<100||d.xp<100||a.district!==d.district||Math.abs(levelForXP(a.xp)-levelForXP(d.xp))>2)throw new GameError("Pojedynek niedostępny.");
 if(a.energy<PVP.cost)throw new GameError("Potrzebujesz 10 MP.");
 if(a.last_fight_at&&Date.now()-new Date(a.last_fight_at).getTime()<PVP.attackCooldownMs)throw new GameError("Odczekaj 3 minuty między pojedynkami.");
 if(d.last_targeted_at&&Date.now()-new Date(d.last_targeted_at).getTime()<PVP.protectionMs)throw new GameError("Przeciwnik jest chwilowo chroniony.");
 if(a.travel_destination||d.travel_destination||a.work_key||d.work_key||await getJob(c,a.id)||await getJob(c,d.id))throw new GameError("Nie można walczyć podczas zajęć.");
 if(await pendingDuel48(c,a.id)||await pendingDuel48(c,d.id))throw new GameError("Jeden z graczy ma już zaplanowany pojedynek.");
 const pair=await c.query("SELECT COUNT(*)::int AS count FROM duel_history WHERE attacker_id=$1 AND defender_id=$2 AND created_at>NOW()-INTERVAL '24 hours'",[a.id,d.id]);
 const avoided=await c.query("SELECT COUNT(*)::int AS count FROM pending_duels48 WHERE attacker_id=$1 AND defender_id=$2 AND status IN ('avoided','cancelled') AND created_at>NOW()-INTERVAL '24 hours'",[a.id,d.id]);
 if(pair.rows[0].count+(avoided.rows[0]?.count||0)>=PVP.maxPairAttacks)throw new GameError("Osiągnięto limit 3 ataków na tego rywala w ciągu 24 godzin.");
 const ga=await gangOf(c,a.id),gd=await gangOf(c,d.id);
 if(ga&&gd&&(idEq(ga.id,gd.id)||await allied48(c,ga.id,gd.id)))throw new GameError("Nie walczysz z własną bandą lub sojusznikiem.");
 const endsAt=new Date(Date.now()+X48.DUEL_DELAY),q=await c.query("UPDATE players SET energy=energy-$1,last_fight_at=NOW() WHERE id=$2 RETURNING *",[PVP.cost,a.id]);
 const pending=await c.query("INSERT INTO pending_duels48(attacker_id,defender_id,district,ends_at) VALUES($1,$2,$3,$4) RETURNING id",[a.id,d.id,a.district,endsAt]);
 return {player:publicPlayer(q.rows[0]),pending:{id:pending.rows[0].id,endsAt,opponent:d.username,incoming:false},message:"Pojedynek rozpocznie się za 15 minut."};
}));
async function settleDuel48(id){
 const c=await pool.connect();try{
 await c.query("BEGIN");
 const first=(await c.query("SELECT * FROM pending_duels48 WHERE id=$1 AND status='pending' AND ends_at<=NOW()",[id])).rows[0];
 if(!first){await c.query("COMMIT");return null;}
 const locked=await c.query("SELECT * FROM players WHERE id=ANY($1::bigint[]) ORDER BY id FOR UPDATE",[[first.attacker_id,first.defender_id]]);
 const pending=(await c.query("SELECT * FROM pending_duels48 WHERE id=$1 AND status='pending' AND ends_at<=NOW() FOR UPDATE",[id])).rows[0];
 if(!pending||locked.rows.length!==2){await c.query("COMMIT");return null;}
 const a=await settlePlayer(c,locked.rows.find(x=>idEq(x.id,pending.attacker_id))),d=await settlePlayer(c,locked.rows.find(x=>idEq(x.id,pending.defender_id)));
 const ga=await gangOf(c,a.id),gd=await gangOf(c,d.id);
 if(a.district!==pending.district||d.district!==pending.district||X48.activeVacation(a)||X48.activeVacation(d)||ga&&gd&&(idEq(ga.id,gd.id)||await allied48(c,ga.id,gd.id))){
  await c.query("UPDATE pending_duels48 SET status='cancelled' WHERE id=$1",[id]);await c.query("COMMIT");return null;
 }
 // The initiator's one-use defensive item does not affect a fight they start.
 const shield=defenseOf(d),outcome=resolveDuel(statsWithGang48(a,ga,false),statsWithGang48(d,gd,true));
 const winner=outcome.winner==="attacker"?a:outcome.winner==="defender"?d:null,loser=outcome.winner==="attacker"?d:outcome.winner==="defender"?a:null;
 const rewards=duelRewards(outcome,a.pvp_rating,d.pvp_rating,loser?wallet(loser):0),loot=winner?Math.max(0,Math.min(rewards.lootCents,X48.CAP-wallet(winner))):0;rewards.lootCents=loot;
 const report={...outcome,attacker:{id:String(a.id),name:a.username,level:levelForXP(a.xp)},defender:{id:String(d.id),name:d.username,level:levelForXP(d.xp)},rewards,defenseUsed:shield?.name||null,mpCost:PVP.cost};
 for(const [side,p] of [["attacker",a],["defender",d]]){
  const won=outcome.winner===side,lost=!!outcome.winner&&!won,draw=!outcome.winner,initiated=side==="attacker",reward=rewards[side],
   cash=wallet(p)+(won?loot:lost?-loot:0),streak=won?(p.pvp_streak||0)+1:0;
  await c.query("UPDATE players SET cash=$1,cash_grosze=$2,pvp_wins=pvp_wins+$3,pvp_losses=pvp_losses+$4,pvp_draws=pvp_draws+$5,xp=xp+$6,energy=energy-$7,pvp_rating=GREATEST(0,pvp_rating+$8),pvp_loot_won=pvp_loot_won+$9,pvp_loot_lost=pvp_loot_lost+$10,pvp_streak=$11,pvp_best_streak=GREATEST(pvp_best_streak,$11),last_fight_at=CASE WHEN $12 THEN NOW() ELSE last_fight_at END,last_targeted_at=CASE WHEN $13 THEN NOW() ELSE last_targeted_at END WHERE id=$14",[Math.floor(cash/100),cash%100,won?1:0,lost?1:0,draw?1:0,reward.xp,0,reward.ratingDelta,won?loot:0,lost?loot:0,streak,initiated,lost||!initiated,p.id]);
 }
 if(loser)await c.query("UPDATE players SET morale56=GREATEST(0,morale56-10),hospital56=NOW()+INTERVAL '30 minutes' WHERE id=$1",[loser.id]);
 if(winner)await c.query("UPDATE players SET morale56=LEAST(100,morale56+5) WHERE id=$1",[winner.id]);
 await consumeDefense(c,d);
 const history=await c.query("INSERT INTO duel_history(attacker_id,defender_id,winner_id,loot_cents,report) VALUES($1,$2,$3,$4,$5) RETURNING id,created_at",[a.id,d.id,winner?.id??null,loot,JSON.stringify(report)]);
 if(ga&&gd&&winner){
 const wg=outcome.winner==="attacker"?ga.id:gd.id;
 await c.query("UPDATE gangs SET rivalry_points=rivalry_points+3 WHERE id=$1",[wg]);
 await c.query("UPDATE gang_pacts48 SET proposer_score=proposer_score+CASE WHEN proposer=$1 THEN 1 ELSE 0 END,recipient_score=recipient_score+CASE WHEN recipient=$1 THEN 1 ELSE 0 END WHERE kind='war' AND status='active' AND ends_at>NOW() AND ((proposer=$2 AND recipient=$3) OR (proposer=$3 AND recipient=$2))",[wg,ga.id,gd.id]);
 await territoryAward48(c,pending.district,wg,15);
 }

 await c.query("UPDATE pending_duels48 SET status='resolved' WHERE id=$1",[id]);await c.query("COMMIT");return report;
 }catch(e){await c.query("ROLLBACK");throw e}finally{c.release()}
}
app.post("/api/pvp/avoid",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const pending=await pendingDuel48(c,p.id);
 if(!pending||!idEq(pending.defender_id,p.id)||new Date(pending.ends_at)<=new Date())throw new GameError("Nie ma nadchodzącego ataku do uniknięcia.");
 if(p.energy<5||skillLevels(p).dexterity<20)throw new GameError("Unik wymaga 20 DEX i 5 MP.");
 await c.query("UPDATE pending_duels48 SET status='avoided' WHERE id=$1 AND status='pending'",[pending.id]);
 const q=await c.query("UPDATE players SET energy=energy-5,last_targeted_at=NOW() WHERE id=$1 RETURNING *",[p.id]);return {player:publicPlayer(q.rows[0]),message:"Uniknięto pojedynku."};
}));
let duelSweepRunning=false;
async function sweepDuels48(){
 if(duelSweepRunning)return;duelSweepRunning=true;
 try{const rows=(await pool.query("SELECT id FROM pending_duels48 WHERE status='pending' AND ends_at<=NOW() ORDER BY ends_at LIMIT 50")).rows;for(const row of rows){try{await settleDuel48(row.id)}catch(e){console.error("duel48",e.message)}}}catch(e){console.error("duel48 sweep",e.message)}finally{duelSweepRunning=false}
}
async function achievementState(db,p){
 const q=await db.query("SELECT COALESCE(SUM(amount) FILTER(WHERE event_type='collection'),0)::bigint AS collected,COUNT(*) FILTER(WHERE event_type='beg_cents')::int AS donations,COUNT(*) FILTER(WHERE event_type='street_event')::int AS events,COUNT(*) FILTER(WHERE event_type='work')::int AS jobs,COUNT(*) FILTER(WHERE event_type='pet_trip')::int AS pet_trips FROM game_events WHERE player_id=$1",[p.id]);
 const r=q.rows[0]||{},metrics={collected:Number(r.collected)||0,donations:Number(r.donations)||0,events:Number(r.events)||0,jobs:Number(r.jobs)||0,petTrips:Number(r.pet_trips)||0,wins:p.pvp_wins||0,home:homeOf(p).level,skills:Object.values(skillLevels(p)).reduce((a,b)=>a+b,0)};
 return ACHIEVEMENTS.map(a=>({...a,progress:metrics[a.metric],claimed:(p.claimed_achievements||[]).includes(a.id)}));
}
app.get("/api/achievements",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>({achievements:await achievementState(c,p)})));
app.post("/api/achievements/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const a=(await achievementState(c,p)).find(x=>x.id===req.body?.id);
 if(!a||a.claimed||a.progress<a.target)throw new GameError("Nagroda niedostępna.");
 const cash=wallet(p)+a.rewardCents,q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,xp=xp+$3,premium81_balance=premium81_balance+2,claimed_achievements=array_append(claimed_achievements,$4) WHERE id=$5 RETURNING *",[Math.floor(cash/100),cash%100,a.xp,a.id,p.id]);return {player:publicPlayer(q.rows[0]),message:"Odebrano nagrodę: "+a.name+" oraz 2 ZK."};
}));
const streetOutcomes=[
 {label:"Pod starą bramą w Stołczynie ktoś wystawił torbę z puszkami.",cans:24,cents:0,xp:3},
 {label:"Pan z działek odwdzięczył się za przestawienie skrzynki.",cans:0,cents:420,xp:4},
 {label:"Pod wiaduktem znaleziono worek aluminiowych skarbów.",cans:40,cents:0,xp:5},
 {label:"Gołąb wystraszył się tramwaju. Zostały tylko trzy puszki.",cans:3,cents:0,xp:1},
 {label:"Pod ławką leżało kilka zapomnianych puszek.",cans:8,cents:0,xp:1},
 {label:"Ktoś zostawił drobne w automacie.",cans:0,cents:150,xp:2},
 {label:"Sąsiad podarował worek aluminiowych puszek.",cans:15,cents:0,xp:2},
 {label:"Na podwórku nic dziś nie wpadło w ręce.",cans:0,cents:0,xp:1},
 {label:"Za pomoc w sprzątaniu dostałeś drobne.",cans:0,cents:250,xp:3}
];
app.post("/api/events/search",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 requireStationary(p);
 if(p.last_street_event&&Date.now()-new Date(p.last_street_event).getTime()<3600000)throw new GameError("Nowe wydarzenie za godzinę od poprzedniego.");
 if(p.energy<4)throw new GameError("Potrzebujesz 4 MP.");
 const e=streetOutcomes[randomInt(0,streetOutcomes.length)],cash=wallet(p)+e.cents;
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,cans=cans+$3,xp=xp+$4,energy=energy-4,last_street_event=NOW() WHERE id=$5 RETURNING *",[Math.floor(cash/100),cash%100,e.cans,e.xp,p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,'street_event',1,$2)",[p.id,JSON.stringify({district:p.district})]);
 return {player:publicPlayer(q.rows[0]),message:e.label+" +"+e.cans+" puszek, +"+(e.cents/100).toFixed(2)+" zł, +"+e.xp+" XP."};
}));
app.get("/api/career",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>({player:publicPlayer(p),spots:publicBegSpots(p),work:WORK.map(w=>workQuote85(w,p)),tasks:await taskState(c,p)})));
const goBegSpot=async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const next=BEG_SPOTS.find(s=>s.id===req.body?.id);
 if(!next)throw new GameError("Nieznana miejscówka.");
 const q=await c.query("UPDATE players SET beg_spot=$1 WHERE id=$2 RETURNING *",[next.id,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Jesteś teraz na miejscówce: "+next.name+". Nie pobrano żadnej opłaty."};
});
app.post("/api/beg-spot/go",auth,goBegSpot);
app.post("/api/beg-spot/buy",auth,goBegSpot);
app.post("/api/work/start",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 requireStationary(p);
 const w=WORK.find(x=>x.id===req.body?.id);
 if(!w)throw new GameError("Nieznana fucha.");
 if(p.work_key)throw new GameError("Zakończ bieżącą fuchę lub przestępstwo.");
 if(p.energy<w.mp)throw new GameError("Potrzebujesz "+w.mp+" MP.");
 const reward=boundedRoll(workQuote85(w,p).cents,.20,1),end=new Date(Date.now()+w.minutes*60000);
 const q=await c.query("UPDATE players SET work_key=$1,work_ends_at=$2,work_reward=$3,energy=energy-$4 WHERE id=$5 RETURNING *",[w.id,end,reward,w.mp,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Rozpoczęto: "+w.name+"."};
}));
app.post("/api/work/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const a=riskForKey(p.work_key);
 if(a){
  if(!p.work_ends_at||Date.now()<new Date(p.work_ends_at).getTime())throw new GameError("Akcja jeszcze trwa.");
  const win=p.work_reward>0,delta=win?p.work_reward:-Math.min(wallet(p),Math.abs(p.work_reward||0)),cash=wallet(p)+delta,xp=win?a.xp:Math.max(1,Math.floor(a.xp/5));
  if(cash>214748364799)throw new GameError("Osiągnięto limit gotówki.");
  const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,xp=xp+$3,work_key=NULL,work_ends_at=NULL,work_reward=NULL WHERE id=$4 RETURNING *",[Math.floor(cash/100),cash%100,xp,p.id]);
  await c.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,$2,$3,$4)",[p.id,win?"risk_gain_cents":"risk_loss_cents",Math.abs(delta),JSON.stringify({action:a.id})]);
  return {player:publicPlayer(q.rows[0]),message:(win?"Udana akcja: +":"Nieudana akcja: −")+(Math.abs(delta)/100).toFixed(2)+" zł, +"+xp+" XP."};
 }
 const w=WORK.find(x=>x.id===p.work_key);
 if(!w||!p.work_ends_at||Date.now()<new Date(p.work_ends_at).getTime())throw new GameError("Nie ma ukończonej fuchy.");
 const prize=p.work_reward||w.cents,cash=wallet(p)+prize;
 if(cash>214748364799)throw new GameError("Osiągnięto limit gotówki.");
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,xp=xp+$3,work_key=NULL,work_ends_at=NULL,work_reward=NULL WHERE id=$4 RETURNING *",[Math.floor(cash/100),cash%100,w.xp,p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,'work',$2)",[p.id,1]);
 return {player:publicPlayer(q.rows[0]),message:"Fucha zakończona: +"+(prize/100).toFixed(2)+" zł, +"+w.xp+" XP."};
}));
app.post("/api/work/cancel",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(!p.work_key||Date.now()>=new Date(p.work_ends_at).getTime())throw new GameError("Nie można przerwać ukończonej fuchy.");
 const q=await c.query("UPDATE players SET work_key=NULL,work_ends_at=NULL,work_reward=NULL WHERE id=$1 RETURNING *",[p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Przerwano fuchę bez wynagrodzenia."};
}));
app.post("/api/pets/trip/start",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(!petOf(p)||!(p.owned_pets||[]).includes(p.pet_key))throw new GameError("Najpierw wybierz zwierzaka.");
 if(p.pet_trip_key)throw new GameError("Twój zwierzak ma już rozpoczęty spacer.");
 if(p.energy<3)throw new GameError("Potrzebujesz 3 MP.");
 const q=await c.query("UPDATE players SET pet_trip_key=$1,pet_trip_ends_at=$2,energy=energy-3 WHERE id=$3 RETURNING *",[p.pet_key,new Date(Date.now()+4*3600000),p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Zwierzak wyruszył na 4-godzinny spacer."};
}));
app.post("/api/pets/trip/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const id=p.pet_trip_key,pet=petById(id);
 if(!pet||!p.pet_trip_ends_at||Date.now()<new Date(p.pet_trip_ends_at).getTime())throw new GameError("Spacer jeszcze się nie zakończył.");
 const walks={...(p.pet_walks||{}),[id]:Math.min(100000,(Number(p.pet_walks?.[id])||0)+1)},cans=boundedRoll(10+petRank(p,id)*2,.35),xp=4;
 const q=await c.query("UPDATE players SET pet_walks=$1::jsonb,pet_trip_key=NULL,pet_trip_ends_at=NULL,cans=cans+$2,xp=xp+$3 WHERE id=$4 RETURNING *",[JSON.stringify(walks),cans,xp,p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,'pet_trip',1)",[p.id]);
 return {player:publicPlayer(q.rows[0]),message:pet.name+" wraca ze spaceru! +"+cans+" puszek, +"+xp+" XP. Liczba spacerów: "+walks[id]+"."};
}));
const TASKS=[
 {id:"daily-cans",period:"day",name:"Pełny worek",metric:"collection",target:300,rewardCents:300,xp:4},
 {id:"daily-cans-big",period:"day",name:"Pracowite popołudnie",metric:"collection",target:1500,rewardCents:1800,xp:12},
 {id:"daily-work",period:"day",name:"Dobra robota",metric:"work",target:1,rewardCents:500,xp:5},
 {id:"daily-beg",period:"day",name:"Rozmowy na mieście",metric:"beg_cents",target:3,rewardCents:300,xp:5},
 {id:"daily-pet",period:"day",name:"Spacerowicz",metric:"pet_trip",target:1,rewardCents:200,xp:3},
 {id:"weekly-cans",period:"week",name:"Tydzień na skupie",metric:"collection",target:5000,rewardCents:5000,xp:30},
 {id:"weekly-cans-big",period:"week",name:"Maraton złomiarza",metric:"collection",target:25000,rewardCents:22000,xp:75},
 {id:"weekly-work",period:"week",name:"Pracownik tygodnia",metric:"work",target:7,rewardCents:8000,xp:50},
 {id:"weekly-beg",period:"week",name:"Znajoma twarz",metric:"beg_cents",target:25,rewardCents:4500,xp:25},
 {id:"weekly-pet",period:"week",name:"Najlepszy przyjaciel",metric:"pet_trip",target:7,rewardCents:3000,xp:20}
];
async function taskState(c,p){
 // The same instant defines the Warsaw period key and the event window, even at midnight/DST.
 const result=await c.query(`WITH periods AS (
 SELECT date_trunc('day',now() AT TIME ZONE 'Europe/Warsaw') AS day,
 date_trunc('week',now() AT TIME ZONE 'Europe/Warsaw') AS week
 ) SELECT to_char(day,'YYYY-MM-DD') AS day, to_char(week,'YYYY-MM-DD') AS week,
 COALESCE((SELECT jsonb_object_agg(event_type,n) FROM (
 SELECT event_type,SUM(CASE WHEN event_type='collection' THEN amount ELSE 1 END) AS n FROM game_events
 WHERE player_id=$1 AND created_at>=day AT TIME ZONE 'Europe/Warsaw' GROUP BY event_type
 ) e),'{}'::jsonb) AS daily,
 COALESCE((SELECT jsonb_object_agg(event_type,n) FROM (
 SELECT event_type,SUM(CASE WHEN event_type='collection' THEN amount ELSE 1 END) AS n FROM game_events
 WHERE player_id=$1 AND created_at>=week AT TIME ZONE 'Europe/Warsaw' GROUP BY event_type
 ) e),'{}'::jsonb) AS weekly FROM periods`,[p.id]);
 const r=result.rows[0],claims=await c.query("SELECT cycle,task_id FROM task_claims WHERE player_id=$1 AND cycle=ANY($2::text[])",[p.id,["day:"+r.day,"week:"+r.week]]);
 const claimed=new Set(claims.rows.map(x=>x.cycle+"/"+x.task_id));
 return TASKS.map(t=>{const cycle=t.period+":"+r[t.period];return {...t,cycle,progress:Number((t.period==="day"?r.daily:r.weekly)?.[t.metric])||0,claimed:claimed.has(cycle+"/"+t.id)}});
}
app.post("/api/tasks/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const t=(await taskState(c,p)).find(x=>x.id===req.body?.id);
 if(!t||t.claimed||t.progress<t.target||t.cycle!==req.body?.cycle)throw new GameError("Nagroda niedostępna lub okres już się zmienił.");
 const inserted=await c.query("INSERT INTO task_claims(player_id,cycle,task_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING task_id",[p.id,t.cycle,t.id]);
 if(!inserted.rowCount)throw new GameError("Nagroda została już odebrana.");
 const cash=wallet(p)+t.rewardCents,q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,xp=xp+$3,premium81_balance=premium81_balance+$5 WHERE id=$4 RETURNING *",[Math.floor(cash/100),cash%100,t.xp,p.id,t.period==="week"?3:0]);
 return {player:publicPlayer(q.rows[0]),message:"Odebrano nagrodę: "+t.name+(t.period==="week"?" oraz 3 ZK.":".")};
}));

app.get("/api/chat",auth,async(req,res)=>{
 try{
  const q=await pool.query("SELECT ch.id::text, p.id::text AS player_id, p.username, p.premium82_cosmetics, ch.body, ch.created_at, ch.system_event FROM street_chat ch JOIN players p ON p.id=ch.player_id WHERE NOT ch.hidden65 AND ch.created_at>NOW()-INTERVAL '24 hours' ORDER BY ch.id DESC LIMIT 60");
  res.json({messages:q.rows.reverse()});
 }catch(e){console.error(e);res.status(500).json({error:"Czat chwilowo niedostępny."});}
});
app.post("/api/chat",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(Date.parse(p.muted65_until)>Date.now())throw new GameError("Czat został wyciszony przez administrację.",403);
 const body=typeof req.body?.message==="string"?req.body.message.trim().replace(/\s+/g," "):"";
 if(!body||body.length>300)throw new GameError("Wpisz wiadomość (maks. 300 znaków).");
 if(p.last_chat_at&&Date.now()-new Date(p.last_chat_at).getTime()<3000)throw new GameError("Poczekaj 3 sekundy między wiadomościami.",429);
 await c.query("INSERT INTO street_chat(player_id,body) VALUES($1,$2)",[p.id,body]);
 await c.query("UPDATE players SET last_chat_at=NOW() WHERE id=$1",[p.id]);
 return {ok:true};
}));
// Private communication: identity is taken exclusively from the authenticated session.
const accountId=v=>/^\d{1,15}$/.test(String(v||""))?String(v):null;
async function mailTarget(c,username){
 const name=typeof username==="string"?username.trim():"";
 if(!/^[a-zA-Z0-9_]{3,20}$/.test(name))throw new GameError("Wpisz poprawny login gracza.");
 const r=await c.query("SELECT id,username FROM players WHERE username=$1",[name]);
 if(!r.rowCount)throw new GameError("Nie znaleziono gracza.",404);
 return r.rows[0];
}
app.get("/api/mail",auth,async(req,res)=>{
 const id=req.session.playerId;
 try{
  const messages=await pool.query(`WITH mine AS (
    SELECT id,body,created_at,read_at,recipient_id,sender_id,CASE WHEN sender_id=$1 THEN recipient_id ELSE sender_id END AS peer_id
    FROM private_messages WHERE sender_id=$1 OR recipient_id=$1
  ), latest AS (SELECT DISTINCT ON(peer_id) * FROM mine ORDER BY peer_id,id DESC),
  unread AS (SELECT sender_id,COUNT(*)::int AS n FROM private_messages WHERE recipient_id=$1 AND read_at IS NULL GROUP BY sender_id)
  SELECT latest.id::text,latest.peer_id::text,p.username,latest.body,latest.created_at,(latest.sender_id=$1) AS outgoing,COALESCE(unread.n,0) AS unread
  FROM latest JOIN players p ON p.id=latest.peer_id LEFT JOIN unread ON unread.sender_id=latest.peer_id
  ORDER BY latest.id DESC LIMIT 100`,[id]);
  const invites=await pool.query(`SELECT gi.id::text,gi.status,gi.created_at,g.name AS gang,s.username AS sender,r.username AS recipient,(gi.recipient_id=$1) AS incoming
    FROM gang_invites gi JOIN gangs g ON g.id=gi.gang_id JOIN players s ON s.id=gi.sender_id JOIN players r ON r.id=gi.recipient_id
    WHERE (gi.recipient_id=$1 OR gi.sender_id=$1) AND gi.created_at>NOW()-INTERVAL '7 days' ORDER BY gi.id DESC LIMIT 40`,[id]);
  const counts=await pool.query(`SELECT (SELECT COUNT(*)::int FROM private_messages WHERE recipient_id=$1 AND read_at IS NULL) AS unread,
    (SELECT COUNT(*)::int FROM gang_invites WHERE recipient_id=$1 AND status='pending' AND created_at>NOW()-INTERVAL '7 days') AS invites`,[id]);
  const own=await gangOf(pool,id);
  res.json({threads:messages.rows,invites:invites.rows,unread:counts.rows[0]?.unread||0,pending:counts.rows[0]?.invites||0,canInvite:own?.role==="leader"});
 }catch(e){console.error(e);res.status(500).json({error:"Poczta chwilowo niedostępna."});}
});
app.post("/api/mail/thread",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const peer=accountId(req.body?.peerId);if(!peer||peer===String(p.id))throw new GameError("Nieprawidłowa rozmowa.");
 const target=await c.query("SELECT id,username FROM players WHERE id=$1",[peer]);
 if(!target.rowCount)throw new GameError("Nie znaleziono gracza.",404);
 const q=await c.query(`SELECT id::text,body,created_at,(sender_id=$1) AS outgoing FROM private_messages
 WHERE (sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1) ORDER BY id DESC LIMIT 100`,[p.id,peer]);
 // Mark only messages actually returned, so a new concurrent message is not silently marked read.
 const incoming=q.rows.filter(x=>!x.outgoing).map(x=>x.id);
 if(incoming.length)await c.query("UPDATE private_messages SET read_at=NOW() WHERE recipient_id=$1 AND sender_id=$2 AND id=ANY($3::bigint[]) AND read_at IS NULL",[p.id,peer,incoming]);
 return {peer:{id:peer,username:target.rows[0].username},messages:q.rows.reverse()};
}));
app.post("/api/mail/send",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(Date.parse(p.muted65_until)>Date.now())throw new GameError("Wiadomości zostały wyciszone przez administrację.",403);
 const body=typeof req.body?.message==="string"?req.body.message.trim():"";
 if(!body||body.length>1000)throw new GameError("Wpisz wiadomość (maks. 1000 znaków).");
 if(p.last_mail_at&&Date.now()-new Date(p.last_mail_at).getTime()<3000)throw new GameError("Poczekaj 3 sekundy między wiadomościami.",429);
 const target=await mailTarget(c,req.body?.username);
 if(String(target.id)===String(p.id))throw new GameError("Nie możesz pisać do siebie.");
 if(await isBlocked(c,p.id,target.id))throw new GameError("Wiadomość niedostępna z powodu blokady.",403);
 await c.query("INSERT INTO private_messages(sender_id,recipient_id,body) VALUES($1,$2,$3)",[p.id,target.id,body]);
 await c.query("UPDATE players SET last_mail_at=NOW() WHERE id=$1",[p.id]);
 return {ok:true,peer:{id:String(target.id),username:target.username}};
}));
app.post("/api/gangs/invite",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(p.last_invite_at&&Date.now()-new Date(p.last_invite_at).getTime()<10000)throw new GameError("Poczekaj 10 sekund między zaproszeniami.",429);
 const own=await gangOf(c,p.id,true);if(!own||own.role!=="leader")throw new GameError("Tylko lider może zapraszać do bandy.",403);
 const target=await mailTarget(c,req.body?.username);
 if(await isBlocked(c,p.id,target.id))throw new GameError("Zaproszenie niedostępne z powodu blokady.",403);
 if(String(target.id)===String(p.id)||await gangOf(c,target.id))throw new GameError("Gracz należy już do bandy.");
 const count=await c.query("SELECT COUNT(*)::int AS n FROM gang_members WHERE gang_id=$1",[own.id]);
 if(count.rows[0].n>=ZK.gangCapacity(own))throw new GameError("Banda jest pełna.");
 await c.query("UPDATE gang_invites SET status='expired',resolved_at=NOW() WHERE gang_id=$1 AND recipient_id=$2 AND status='pending' AND created_at<=NOW()-INTERVAL '7 days'",[own.id,target.id]);
 const q=await c.query("INSERT INTO gang_invites(gang_id,sender_id,recipient_id) VALUES($1,$2,$3) ON CONFLICT(gang_id,recipient_id) WHERE status='pending' DO NOTHING RETURNING id",[own.id,p.id,target.id]);
 if(!q.rowCount)throw new GameError("Ten gracz ma już oczekujące zaproszenie.");
 await c.query("UPDATE players SET last_invite_at=NOW() WHERE id=$1",[p.id]);
 return {ok:true,message:"Zaproszenie wysłane do "+target.username+"."};
}));
app.post("/api/gangs/invite/respond",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 const id=accountId(req.body?.id),accept=req.body?.accept;
 if(!id||typeof accept!=="boolean")throw new GameError("Nieprawidłowa odpowiedź.");
 const q=await c.query("SELECT id,gang_id FROM gang_invites WHERE id=$1 AND recipient_id=$2 AND status='pending' AND created_at>NOW()-INTERVAL '7 days'",[id,p.id]);
 if(!q.rowCount)throw new GameError("Zaproszenie wygasło lub nie jest dostępne.",404);
 if(accept){
  if(await gangOf(c,p.id))throw new GameError("Należysz już do bandy.");
  const g=await c.query("SELECT id,level,premium82_levels FROM gangs WHERE id=$1 FOR UPDATE",[q.rows[0].gang_id]);
  if(!g.rowCount)throw new GameError("Banda już nie istnieje.");
  const locked=await c.query("SELECT id FROM gang_invites WHERE id=$1 AND recipient_id=$2 AND status='pending' FOR UPDATE",[id,p.id]);
  if(!locked.rowCount)throw new GameError("Zaproszenie nie jest już dostępne.");
  const count=await c.query("SELECT COUNT(*)::int AS n FROM gang_members WHERE gang_id=$1",[g.rows[0].id]);
  if(count.rows[0].n>=ZK.gangCapacity(g.rows[0]))throw new GameError("Banda jest pełna.");
  await c.query("INSERT INTO gang_members(gang_id,player_id) VALUES($1,$2)",[g.rows[0].id,p.id]);
 }
 await c.query("UPDATE gang_invites SET status=$1,resolved_at=NOW() WHERE id=$2",[accept?"accepted":"declined",id]);
 return {ok:true,message:accept?"Dołączono do bandy.":"Zaproszenie odrzucone."};
}));
// 0.48: original expansion systems. All changes to balances are transactional.
const numericId=x=>/^\d{1,15}$/.test(String(x||""));
const idEq=(a,b)=>String(a)===String(b);
const canUse48=(p)=>{if(X48.activeVacation(p))throw new GameError("Najpierw zakończ urlop.");};
async function pairAction48(req,res,other,fn){
 const mine=req.session.playerId;
 if(!numericId(other)||idEq(other,mine))return res.status(400).json({error:"Wybierz innego gracza."});
 const c=await pool.connect();try{
  await c.query("BEGIN");
  const rows=(await c.query("SELECT * FROM players WHERE id=ANY($1::bigint[]) ORDER BY id FOR UPDATE",[[mine,other]])).rows;
  if(rows.length!==2)throw new GameError("Nie znaleziono gracza.",404);
  const a=await settlePlayer(c,rows.find(r=>idEq(r.id,mine))),b=await settlePlayer(c,rows.find(r=>idEq(r.id,other)));
  const result=await fn(c,a,b);await c.query("COMMIT");res.json({...result,serverNow:Date.now()});
 }catch(e){await c.query("ROLLBACK");if(e instanceof GameError)res.status(e.status).json({error:e.message});else{console.error(e);res.status(500).json({error:"Nie udało się wykonać akcji."});}}finally{c.release()}
}
app.get("/api/crafting",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>({recipes:X48.RECIPES,relics:X48.RELICS,player:publicPlayer(p)})));
app.post("/api/crafting/relic",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const id=req.body?.id;if(id!==null&&(!X48.relicById(id)||!p.collectibles?.[id]))throw new GameError("Nie posiadasz tego rupiecia.");
 const q=await c.query("UPDATE players SET equipped_relic=$1 WHERE id=$2 RETURNING *",[id,p.id]);
 return {player:publicPlayer(q.rows[0]),message:id?"Założono rupieć.":"Zdjęto rupieć."};
}));
app.post("/api/crafting/create",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 canUse48(p);const recipe=X48.recipeById(req.body?.id);if(!recipe)throw new GameError("Nieznany projekt.");
 if(p.crafted_owned?.[recipe.id])throw new GameError("Już posiadasz ten przedmiot.");
 const materials=X48.consumeMaterials(p,recipe);if(!materials)throw new GameError("Brakuje składników. Założony rupieć nie może zostać zużyty.");
 if(wallet(p)<recipe.cost)throw new GameError("Brakuje gotówki na wykonanie.");
 const owned={...(p.crafted_owned||{}),[recipe.id]:1},left=wallet(p)-recipe.cost;
 const q=await c.query("UPDATE players SET collectibles=$1,crafted_owned=$2,cash=$3,cash_grosze=$4 WHERE id=$5 RETURNING *",[JSON.stringify(materials),JSON.stringify(owned),Math.floor(left/100),left%100,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Wykonano: "+recipe.name};
}));
app.post("/api/crafting/equip",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const r=X48.recipeById(req.body?.id);if(!r||!p.crafted_owned?.[r.id])throw new GameError("Najpierw wykonaj przedmiot.");
 const prior=p.crafted_equipped||[],equipped=prior.includes(r.id)?prior.filter(id=>id!==r.id):[...prior.filter(id=>X48.recipeById(id)?.slot!==r.slot),r.id];
 const q=await c.query("UPDATE players SET crafted_equipped=$1 WHERE id=$2 RETURNING *",[equipped,p.id]);
 return {player:publicPlayer(q.rows[0]),message:equipped.includes(r.id)?"Założono wyposażenie.":"Zdjęto wyposażenie."};
}));
app.get("/api/players/search",auth,async(req,res)=>{
 const wanted=String(req.query?.q||"").trim().slice(0,20);
 if(!wanted)return res.json({players:[]});
 const r=await pool.query("SELECT id,username,xp FROM players WHERE strpos(lower(username),lower($1))>0 ORDER BY username LIMIT 30",[wanted]);
 res.json({players:r.rows.map(p=>({id:p.id,name:p.username,level:levelForXP(p.xp)}))});
});
app.get("/api/players/:id",async(req,res)=>{
 if(!numericId(req.params.id))return res.status(404).json({error:"Nie znaleziono gracza."});
 const p=(await pool.query("SELECT id,username,xp,district,profile_bio,profile_hide_pet,pet_key,pet_nicknames,created_at,pvp_wins,rank56,journal_title70 FROM players WHERE id=$1",[req.params.id])).rows[0];
 if(!p)return res.status(404).json({error:"Nie znaleziono gracza."});
 const g=await gangOf(pool,p.id),pet=!p.profile_hide_pet&&petById(p.pet_key);
 res.set("Cache-Control","no-store").json({profile:{id:String(p.id),name:p.username,journalTitle:X70.titles.find(t=>t.id===p.journal_title70)?.name||"",level:levelForXP(p.xp),xp:p.xp,district:districtById(p.district)?.name, bio:p.profile_bio||"",pet:pet?{id:pet.id,name:p.pet_nicknames?.[pet.id]||pet.name}:null,gang:g?.name||null,wins:p.pvp_wins||0,rank:p.rank56||0,medal:X56.rankMedal(p.rank56),fightMedal:X56.fightMedal(p.pvp_wins),createdAt:p.created_at}});
});
app.post("/api/profile/edit",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const bio=String(req.body?.bio||"").trim();if(bio.length>500||typeof req.body?.hidePet!=="boolean")throw new GameError("Opis do 500 znaków.");
 const q=await c.query("UPDATE players SET profile_bio=$1,profile_hide_pet=$2 WHERE id=$3 RETURNING *",[bio,req.body.hidePet,p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Zapisano profil publiczny."};
}));
app.post("/api/donations/send",auth,async(req,res)=>pairAction48(req,res,req.body?.id,async(c,a,b)=>{
 canUse48(a);const amount=req.body?.amountCents;if(!X48.positiveInt(amount,1000)||amount>wallet(a))throw new GameError("Datek od 0,01 do 10 zł z Twojej gotówki.");
 if(await isBlocked(c,a.id,b.id))throw new GameError("Datki między tymi graczami są niedostępne.");
 const day=X48.dayKey(new Date()),count=(await c.query("SELECT COUNT(*)::int AS n FROM donations48 WHERE recipient_id=$1 AND day=$2",[b.id,day])).rows[0].n;
 if(count>=50)throw new GameError("Odbiorca osiągnął dzienny limit 50 datków.");
 if((b.donation_bank||0)+amount>X48.cupCapacity(b))throw new GameError("Pojemnik odbiorcy jest pełny.");
 const inserted=await c.query("INSERT INTO donations48(sender_id,recipient_id,day,amount) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id",[a.id,b.id,day,amount]);
 if(!inserted.rowCount)throw new GameError("Dziś już przekazano datek temu graczowi.");
 const cash=wallet(a)-amount,q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2 WHERE id=$3 RETURNING *",[Math.floor(cash/100),cash%100,a.id]);
 await c.query("UPDATE players SET donation_bank=donation_bank+$1 WHERE id=$2",[amount,b.id]);
 return {player:publicPlayer(q.rows[0]),message:"Przekazano datek graczowi "+b.username+"."};
}));
app.get("/api/donations",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const count=(await c.query("SELECT COUNT(*)::int AS n FROM donations48 WHERE recipient_id=$1 AND day=$2",[p.id,X48.dayKey(new Date())])).rows[0].n;
 const recent=(await c.query("SELECT s.username,d.amount,d.created_at FROM donations48 d JOIN players s ON s.id=d.sender_id WHERE d.recipient_id=$1 ORDER BY d.id DESC LIMIT 20",[p.id])).rows;
 return {bank:p.donation_bank||0,capacity:X48.cupCapacity(p),count,recent};
}));
app.post("/api/donations/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const bank=p.donation_bank||0,cash=wallet(p)+bank;if(!bank||cash>X48.CAP)throw new GameError("Nie ma środków do odebrania lub portfel jest pełny.");
 const q=await c.query("UPDATE players SET donation_bank=0,cash=$1,cash_grosze=$2 WHERE id=$3 RETURNING *",[Math.floor(cash/100),cash%100,p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,'player_donation_cents',$2)",[p.id,bank]);
 return {player:publicPlayer(q.rows[0]),message:"Odebrano datki."};
}));
app.get("/api/gang/expanded",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const own=await gangOf(c,p.id),gangs=(await c.query("SELECT id,name,emblem,level FROM gangs ORDER BY name LIMIT 200")).rows;
 const territories=(await c.query("SELECT t.district,t.owner,g.name AS owner_name,t.protected_until,COALESCE(tp.points,0) AS points FROM territories48 t LEFT JOIN gangs g ON g.id=t.owner LEFT JOIN territory_points48 tp ON tp.district=t.district AND tp.gang_id=$1",[own?.id||null])).rows;
 const state=DISTRICTS.map(d=>({...territories.find(t=>t.district===d.id),district:d.id,name:d.name}));
 if(!own)return {own:null,gangs,territories:state};
 const pacts=(await c.query("SELECT x.*,a.name AS proposer_name,b.name AS recipient_name FROM gang_pacts48 x JOIN gangs a ON a.id=x.proposer JOIN gangs b ON b.id=x.recipient WHERE x.proposer=$1 OR x.recipient=$1 ORDER BY x.id DESC LIMIT 50",[own.id])).rows;
 const chat=(await c.query("SELECT p.username,x.body,x.created_at FROM gang_chat48 x JOIN players p ON p.id=x.player_id WHERE x.gang_id=$1 ORDER BY x.id DESC LIMIT 40",[own.id])).rows.reverse();
 const patrol=(await c.query("SELECT last_at FROM territory_patrol48 WHERE player_id=$1",[p.id])).rows[0];
 const member=(await c.query("SELECT last_withdrawal FROM gang_members WHERE player_id=$1",[p.id])).rows[0];
 for(const pact of pacts){if(pact.status==="active"&&pact.ends_at&&new Date(pact.ends_at)<=new Date())pact.status="ended";if(pact.status==="pending"&&Date.now()-new Date(pact.created_at)>7*X48.DAY)pact.status="ended"}
 return {own:{id:own.id,name:own.name,role:own.role,motto:own.motto,emblem:own.emblem,treasury:own.treasury_cents,level:own.level,score:own.rivalry_points,specialties:own.specialties||{},trainings:X48.TRAININGS.map(t=>({...t,next:X48.nextTraining(own,t.id)})),withdrawalAt:member?.last_withdrawal||null},gangs,territories:state,pacts,chat,patrolAt:patrol?.last_at||null};
}));
async function requireGang48(c,p,leader=false){
 const g=await gangOf(c,p.id,true);if(!g||leader&&g.role!=="leader")throw new GameError(leader?"Tylko lider bandy.":"Nie należysz do bandy.");return g;
}
app.post("/api/gang/style",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const g=await requireGang48(c,p,true),motto=String(req.body?.motto||"").trim(),emblem=req.body?.emblem;
 if(motto.length>120||!["shield","star","crown","anchor","bolt","wheel"].includes(emblem))throw new GameError("Nieprawidłowy emblemat lub motto.");
 await c.query("UPDATE gangs SET motto=$1,emblem=$2 WHERE id=$3",[motto,emblem,g.id]);return {message:"Zapisano profil bandy."};
}));
app.get("/api/gang/chat",auth,async(req,res)=>{
 const g=await gangOf(pool,req.session.playerId);if(!g)return res.status(403).json({error:"Nie należysz do bandy."});
 const chat=(await pool.query("SELECT p.username,x.body,x.created_at FROM gang_chat48 x JOIN players p ON p.id=x.player_id WHERE x.gang_id=$1 ORDER BY x.id DESC LIMIT 40",[g.id])).rows.reverse();res.json({chat});
});
app.post("/api/gang/chat",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(Date.parse(p.muted65_until)>Date.now())throw new GameError("Czat został wyciszony przez administrację.",403);
 const g=await requireGang48(c,p),body=String(req.body?.body||"").trim();if(!body||body.length>300)throw new GameError("Wpisz wiadomość do 300 znaków.");
 const last=(await c.query("SELECT 1 FROM gang_chat48 WHERE player_id=$1 AND created_at>NOW()-INTERVAL '3 seconds' LIMIT 1",[p.id])).rowCount;if(last)throw new GameError("Odczekaj 3 sekundy.");
 await c.query("INSERT INTO gang_chat48(gang_id,player_id,body) VALUES($1,$2,$3)",[g.id,p.id,body]);return {message:"Wysłano wiadomość do bandy."};
}));
app.post("/api/gang/withdraw",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const g=await requireGang48(c,p,true),amount=req.body?.amountCents;
 const member=(await c.query("SELECT last_withdrawal FROM gang_members WHERE player_id=$1",[p.id])).rows[0];
 if(member?.last_withdrawal&&Date.now()-new Date(member.last_withdrawal)<X48.DAY)throw new GameError("Wypłata raz na 24 godziny.");
 if(!X48.positiveInt(amount,10000*g.level)||amount>g.treasury_cents||wallet(p)+amount>X48.CAP)throw new GameError("Nieprawidłowa kwota wypłaty.");
 const cash=wallet(p)+amount,q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2 WHERE id=$3 RETURNING *",[Math.floor(cash/100),cash%100,p.id]);
 await c.query("UPDATE gangs SET treasury_cents=treasury_cents-$1 WHERE id=$2",[amount,g.id]);
 await c.query("UPDATE gang_members SET last_withdrawal=NOW() WHERE player_id=$1",[p.id]);
 return {player:publicPlayer(q.rows[0]),message:"Wypłacono ze skarbca."};
}));
app.post("/api/gang/specialty",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const g=await requireGang48(c,p,true),t=X48.nextTraining(g,req.body?.id);if(!t||g.treasury_cents<t.price)throw new GameError("Brak dostępnego ulepszenia lub gotówki w skarbcu.");
 await c.query("UPDATE gangs SET specialties=$1,treasury_cents=treasury_cents-$2 WHERE id=$3",[JSON.stringify({...g.specialties,[t.id]:t.level}),t.price,g.id]);return {message:"Ulepszono trening bandy."};
}));
async function expirePacts48(c){await c.query("UPDATE gang_pacts48 SET status='ended' WHERE status='active' AND ends_at<=NOW()");await c.query("UPDATE gang_pacts48 SET status='ended' WHERE status='pending' AND created_at<NOW()-INTERVAL '7 days'")}
async function allied48(c,a,b){
 if(!a||!b)return false;
 return !!(await c.query("SELECT 1 FROM gang_pacts48 WHERE kind='alliance' AND status='active' AND (ends_at IS NULL OR ends_at>NOW()) AND ((proposer=$1 AND recipient=$2) OR (proposer=$2 AND recipient=$1))",[a,b])).rowCount;
}
app.post("/api/gang/pact",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const g=await requireGang48(c,p,true),id=req.body?.id,kind=req.body?.kind;
 if(!numericId(id)||idEq(id,g.id)||!["war","alliance"].includes(kind))throw new GameError("Wybierz inną bandę i rodzaj propozycji.");
 if(!(await c.query("SELECT id FROM gangs WHERE id=$1",[id])).rowCount)throw new GameError("Nie znaleziono bandy.");
 await expirePacts48(c);
 const q=await c.query("INSERT INTO gang_pacts48(proposer,recipient,kind) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",[g.id,id,kind]);if(!q.rowCount)throw new GameError("Macie już aktywną relację lub propozycję.");
 return {message:"Wysłano propozycję do bandy."};
}));
app.post("/api/gang/pact/respond",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const g=await requireGang48(c,p,true);await expirePacts48(c);
 const id=req.body?.id,action=req.body?.action;if(!numericId(id)||!["accept","decline","end"].includes(action))throw new GameError("Nieznana akcja.");
 const pact=(await c.query("SELECT * FROM gang_pacts48 WHERE id=$1 FOR UPDATE",[id])).rows[0];
 if(!pact||(!idEq(pact.recipient,g.id)&&!idEq(pact.proposer,g.id)))throw new GameError("Nie masz dostępu do tej relacji.");
 if(action==="end"){if(pact.status!=="active"||pact.kind!=="alliance")throw new GameError("Aktywna wojna trwa do zakończenia.");await c.query("UPDATE gang_pacts48 SET status='ended' WHERE id=$1",[id]);}
 else {if(!idEq(pact.recipient,g.id)||pact.status!=="pending")throw new GameError("Tylko odbiorca może odpowiedzieć na oczekującą propozycję.");
 await c.query("UPDATE gang_pacts48 SET status=$1,ends_at=$2 WHERE id=$3",[action==="accept"?"active":"declined",action==="accept"&&pact.kind==="war"?new Date(Date.now()+72*3600000):null,id]);}
 return {message:"Zmieniono relację band."};
}));
async function territoryAward48(c,district,gang,points){
 await c.query("INSERT INTO territories48(district) VALUES($1) ON CONFLICT DO NOTHING",[district]);
 const t=(await c.query("SELECT * FROM territories48 WHERE district=$1 FOR UPDATE",[district])).rows[0];
 if(t.owner&&idEq(t.owner,gang))return false;
 if(t.protected_until&&new Date(t.protected_until)>new Date())return false;
 if(t.owner&&await allied48(c,t.owner,gang))return false;
 const q=await c.query("INSERT INTO territory_points48(district,gang_id,points) VALUES($1,$2,$3) ON CONFLICT(district,gang_id) DO UPDATE SET points=territory_points48.points+EXCLUDED.points RETURNING points",[district,gang,points]);
 if(q.rows[0].points<100)return false;
 await c.query("UPDATE territories48 SET owner=$1,protected_until=NOW()+INTERVAL '24 hours' WHERE district=$2",[gang,district]);
 await c.query("DELETE FROM territory_points48 WHERE district=$1",[district]);
 await c.query("UPDATE gangs SET rivalry_points=rivalry_points+20 WHERE id=$1",[gang]);
 return true;
}
app.post("/api/gang/patrol",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 canUse48(p);requireStationary(p);if(p.work_key||await getJob(c,p.id))throw new GameError("Zakończ zajęcie.");
 const g=await requireGang48(c,p),last=(await c.query("SELECT last_at FROM territory_patrol48 WHERE player_id=$1",[p.id])).rows[0];
 if(last&&Date.now()-new Date(last.last_at)<6*3600000)throw new GameError("Patrol dostępny co 6 godzin.");
 if(p.energy<15)throw new GameError("Potrzebujesz 15 MP.");
 const t=(await c.query("SELECT * FROM territories48 WHERE district=$1",[p.district])).rows[0];if(t?.owner&&idEq(t.owner,g.id)||t?.protected_until&&new Date(t.protected_until)>new Date()||t?.owner&&await allied48(c,t.owner,g.id))throw new GameError("Tego rewiru teraz nie można przejmować.");
 const captured=await territoryAward48(c,p.district,g.id,10);
 await c.query("INSERT INTO territory_patrol48(player_id,last_at) VALUES($1,NOW()) ON CONFLICT(player_id) DO UPDATE SET last_at=NOW()",[p.id]);
 const q=await c.query("UPDATE players SET energy=energy-15 WHERE id=$1 RETURNING *",[p.id]);
 return {player:publicPlayer(q.rows[0]),message:captured?"Banda przejęła dzielnicę!":"+10 punktów wpływu w dzielnicy."};
}));
app.post("/api/settings/vacation",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(typeof req.body?.enabled!=="boolean")throw new GameError("Nieprawidłowy wybór.");
 if(req.body.enabled){
  if(X48.activeVacation(p))throw new GameError("Urlop jest już aktywny.");
  if(p.vacation_last&&Date.now()-new Date(p.vacation_last)<7*X48.DAY)throw new GameError("Urlop można rozpocząć raz na 7 dni.");
  if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 }
 const days=req.body.days===undefined?1:X56.vacationDays(req.body.days);if(req.body.enabled&&!days)throw new GameError("Wybierz 1–7 dni.");
 const q=await c.query("UPDATE players SET vacation_until=$1,vacation_last=CASE WHEN $2 THEN NOW() ELSE vacation_last END WHERE id=$3 RETURNING *",[req.body.enabled?new Date(Date.now()+days*X48.DAY):null,req.body.enabled,p.id]);return {player:publicPlayer(q.rows[0]),message:req.body.enabled?"Urlop aktywny przez "+days+" dni.":"Urlop zakończony."};
}));
app.get("/api/pets/competition",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const rivals=(await c.query("SELECT id,username,pet_key,pet_nicknames,pet_training_levels,pet_walks FROM players WHERE id<>$1 AND pet_competition AND pet_key IS NOT NULL AND district=$2 AND (vacation_until IS NULL OR vacation_until<=NOW()) ORDER BY username LIMIT 40",[p.id,p.district])).rows;
 const history=(await c.query("SELECT report,created_at FROM pet_contests48 WHERE challenger=$1 OR opponent=$1 ORDER BY id DESC LIMIT 20",[p.id])).rows;
 return {disciplines:X55.DISCIPLINES,weekly:await petWeekly55(c),dailyCount:await petDaily55(c,p.id),enabled:!!p.pet_competition,wins:p.pet_competition_wins||0,losses:p.pet_competition_losses||0,nextAt:p.pet_competition_at?new Date(p.pet_competition_at).getTime()+3600000:0,rivals:rivals.filter(r=>petOf(r)).map(r=>({id:r.id,name:r.username,pet:petOf(r).name,rank:petRank(r)})),history};
}));
app.post("/api/pets/competition/toggle",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(typeof req.body?.enabled!=="boolean"||req.body.enabled&&!petOf(p))throw new GameError("Wybierz zwierzaka.");
 const q=await c.query("UPDATE players SET pet_competition=$1 WHERE id=$2 RETURNING *",[req.body.enabled,p.id]);return {player:publicPlayer(q.rows[0]),message:"Zapisano udział w zawodach."};
}));
app.post("/api/pets/competition/start",auth,async(req,res)=>pairAction48(req,res,req.body?.id,async(c,a,b)=>{
 canUse48(a);canUse48(b);
 if(!a.pet_competition||!b.pet_competition||a.district!==b.district||!petOf(a)||!petOf(b)||a.travel_destination||b.travel_destination||a.pet_trip_key||b.pet_trip_key)throw new GameError("Zawody niedostępne.");
 if(a.energy<5||a.pet_competition_at&&Date.now()-new Date(a.pet_competition_at)<3600000)throw new GameError("Potrzebujesz 5 MP. Zawody dostępne raz na godzinę.");
 if((await c.query("SELECT 1 FROM pet_contests48 WHERE ((challenger=$1 AND opponent=$2) OR (challenger=$2 AND opponent=$1)) AND created_at>NOW()-INTERVAL '24 hours'",[a.id,b.id])).rowCount)throw new GameError("Z tym rywalem możesz startować raz dziennie.");
 if(await petDaily55(c,a.id)>=10||await petDaily55(c,b.id)>=10)throw new GameError("Limit 10 zawodów na gracza dziennie.");
 const discipline=X55.disciplineById(req.body?.discipline||"agility");if(!discipline)throw new GameError("Nieznana konkurencja.");
 const sa=X55.contestScore(petOf(a),petRank(a),discipline,randomInt),sb=X55.contestScore(petOf(b),petRank(b),discipline,randomInt),winner=sa===sb?null:sa>sb?a:b;
 const report={discipline:discipline.name,challenger:a.username,opponent:b.username,petA:petOf(a).name,petB:petOf(b).name,scoreA:sa,scoreB:sb,winner:winner?.username||null};
 for(const p of [a,b])await c.query("UPDATE players SET pet_competition_wins=pet_competition_wins+$1,pet_competition_losses=pet_competition_losses+$2,energy=energy-$3,pet_competition_at=CASE WHEN $4 THEN NOW() ELSE pet_competition_at END WHERE id=$5",[winner&&idEq(winner.id,p.id)?1:0,winner&&!idEq(winner.id,p.id)?1:0,idEq(a.id,p.id)?5:0,idEq(a.id,p.id),p.id]);
 await c.query("INSERT INTO pet_contests48(challenger,opponent,winner,report) VALUES($1,$2,$3,$4)",[a.id,b.id,winner?.id||null,JSON.stringify(report)]);
 const q=await c.query("SELECT * FROM players WHERE id=$1",[a.id]);return {player:publicPlayer(q.rows[0]),report,message:winner?"Zwycięzca zawodów: "+winner.username:"Remis w zawodach."};
}));

// 0.55 — player market, rotating city contracts, personal equipment and rankings.
async function petDaily55(c,id){const q=await c.query("SELECT COUNT(*)::int AS n FROM pet_contests48 WHERE (challenger=$1 OR opponent=$1) AND created_at>= (date_trunc('day',NOW() AT TIME ZONE 'Europe/Warsaw') AT TIME ZONE 'Europe/Warsaw')",[id]);return q.rows[0].n;}
async function petWeekly55(c){
 const q=await c.query(`WITH matches AS (
 SELECT challenger AS id,winner FROM pet_contests48 WHERE created_at >= (date_trunc('week',NOW() AT TIME ZONE 'Europe/Warsaw') AT TIME ZONE 'Europe/Warsaw')
 UNION ALL SELECT opponent AS id,winner FROM pet_contests48 WHERE created_at >= (date_trunc('week',NOW() AT TIME ZONE 'Europe/Warsaw') AT TIME ZONE 'Europe/Warsaw')
 ) SELECT p.id,p.username,COUNT(*)::int AS played,COUNT(*) FILTER(WHERE m.winner=p.id)::int AS wins,
 SUM(CASE WHEN m.winner=p.id THEN 3 WHEN m.winner IS NULL THEN 1 ELSE 0 END)::int AS points
 FROM matches m JOIN players p ON p.id=m.id GROUP BY p.id,p.username ORDER BY points DESC,wins DESC,p.id LIMIT 30`);
 return q.rows;
}
app.get("/api/equipment55",auth,async(req,res)=>withPlayer(req,res,async()=>({catalog:X55.EQUIPMENT})));
app.post("/api/equipment55/buy",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 canUse48(p);const item=X55.equipmentById(req.body?.id),owned=p.personal_owned55||[];
 if(!item||item.zkPrice||owned.includes(item.id))throw new GameError("Nieznany lub już posiadany przedmiot.");
 if(wallet(p)<item.price)throw new GameError("Brakuje gotówki.");
 const left=wallet(p)-item.price,q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,personal_owned55=$3 WHERE id=$4 RETURNING *",[Math.floor(left/100),left%100,JSON.stringify([...owned,item.id]),p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount) VALUES($1,'equipment55_cents',$2)",[p.id,item.price]);
 return {player:publicPlayer(q.rows[0]),message:"Kupiono: "+item.name};
}));
app.post("/api/equipment55/equip",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(await pendingDuel48(c,p.id))throw new GameError("Najpierw zakończ pojedynek.");
 const item=X55.equipmentById(req.body?.id);if(!item||!(p.personal_owned55||[]).includes(item.id))throw new GameError("Nie posiadasz tego przedmiotu.");
 const slots={...(p.personal_equipped55||{})};if(slots[item.slot]===item.id)delete slots[item.slot];else slots[item.slot]=item.id;
 const q=await c.query("UPDATE players SET personal_equipped55=$1 WHERE id=$2 RETURNING *",[JSON.stringify(slots),p.id]);return {player:publicPlayer(q.rows[0]),message:slots[item.slot]?"Założono wyposażenie.":"Zdjęto wyposażenie."};
}));
app.get("/api/market55",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 const rows=(await c.query("SELECT m.id,m.seller,p.username,m.item,m.price,m.expires_at FROM market55 m JOIN players p ON p.id=m.seller WHERE m.status='open' AND (m.expires_at>NOW() OR m.seller=$1) ORDER BY (m.seller=$1) DESC,m.id DESC LIMIT 100",[p.id])).rows;
 return {listings:rows,limit:X55.MARKET_LIMIT};
}));
app.post("/api/market55/list",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 canUse48(p);const item=getCollectible(req.body?.id),price=req.body?.price,items={...(p.collectibles||{})};
 if(!item||!X55.listingPrice(item,price))throw new GameError("Ustaw poprawną cenę — maksymalnie pięciokrotność ceny lombardu.");
 if((items[item.id]||0)<1+(p.equipped_relic===item.id?1:0))throw new GameError("Nie masz wolnego egzemplarza.");
 if((await c.query("SELECT COUNT(*)::int AS n FROM market55 WHERE seller=$1 AND status='open'",[p.id])).rows[0].n>=X55.MARKET_LIMIT)throw new GameError("Limit 8 ofert. Odbierz też wygasłe oferty.");
 if(--items[item.id]===0)delete items[item.id];
 await c.query("INSERT INTO market55(seller,item,price,expires_at) VALUES($1,$2,$3,$4)",[p.id,item.id,price,new Date(Date.now()+X55.MARKET_TTL)]);
 const q=await c.query("UPDATE players SET collectibles=$1 WHERE id=$2 RETURNING *",[JSON.stringify(items),p.id]);return {player:publicPlayer(q.rows[0]),message:"Wystawiono przedmiot na 48 godzin."};
}));
app.post("/api/market55/cancel",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 if(!numericId(req.body?.id))throw new GameError("Nieznana oferta.");
 const r=(await c.query("SELECT * FROM market55 WHERE id=$1 AND seller=$2 AND status='open' FOR UPDATE",[req.body.id,p.id])).rows[0];if(!r)throw new GameError("Oferta niedostępna.");
 const items={...(p.collectibles||{}),[r.item]:(p.collectibles?.[r.item]||0)+1};
 await c.query("UPDATE market55 SET status='cancelled',closed_at=NOW() WHERE id=$1",[r.id]);
 const q=await c.query("UPDATE players SET collectibles=$1 WHERE id=$2 RETURNING *",[JSON.stringify(items),p.id]);return {player:publicPlayer(q.rows[0]),message:"Przedmiot wrócił do inwentarza."};
}));
app.post("/api/market55/buy",auth,async(req,res)=>{
 if(!numericId(req.body?.id))return res.status(400).json({error:"Nieznana oferta."});
 const initial=(await pool.query("SELECT seller FROM market55 WHERE id=$1 AND status='open' AND expires_at>NOW()",[req.body.id])).rows[0];
 if(!initial)return res.status(400).json({error:"Oferta niedostępna."});
 return pairAction48(req,res,initial.seller,async(c,a,b)=>{
 canUse48(a);const r=(await c.query("SELECT * FROM market55 WHERE id=$1 AND seller=$2 AND status='open' AND expires_at>NOW() FOR UPDATE",[req.body.id,b.id])).rows[0];
 if(!r||!getCollectible(r.item))throw new GameError("Oferta niedostępna.");
 if(wallet(a)<r.price)throw new GameError("Brakuje gotówki.");
 if(ZK.inventoryUsed(a)>=ZK.inventoryCapacity(a))throw new GameError("Plecak na znaleziska jest pełny.");
 const received=r.price-X55.fee(r.price),left=wallet(a)-r.price,total=wallet(b)+received;
 if(total>X48.CAP)throw new GameError("Sprzedawca osiągnął limit gotówki.");
 const items={...(a.collectibles||{}),[r.item]:(a.collectibles?.[r.item]||0)+1};
 await c.query("UPDATE players SET cash=$1,cash_grosze=$2 WHERE id=$3",[Math.floor(total/100),total%100,b.id]);
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,collectibles=$3 WHERE id=$4 RETURNING *",[Math.floor(left/100),left%100,JSON.stringify(items),a.id]);
 await c.query("UPDATE market55 SET status='sold',buyer=$1,closed_at=NOW() WHERE id=$2",[a.id,r.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,'market55_sale_cents',$2,$3),($4,'market55_buy_cents',$5,$3)",[b.id,received,JSON.stringify({item:r.item}),a.id,r.price]);
 return {player:publicPlayer(q.rows[0]),message:"Kupiono: "+getCollectible(r.item).name};
 });
});
async function cityEventState55(c,p,now=Date.now()){
 const events=X55.districtEvents(now,DISTRICTS),cycle=X55.eventWindow(now),claimed=(await c.query("SELECT 1 FROM city_claims55 WHERE player_id=$1 AND cycle=$2",[p.id,cycle])).rowCount>0;
 const counts=(await c.query("SELECT details->>'district' AS district,COUNT(*)::int AS n FROM game_events WHERE player_id=$1 AND event_type='street_event' AND created_at>=$2 GROUP BY 1",[p.id,new Date(cycle*X55.PERIOD)])).rows;
 return {cycle,claimed,events:events.map(e=>({...e,progress:e.kind==="cans"?p.cans:counts.find(x=>x.district===e.id)?.n||0})),nextAt:(cycle+1)*X55.PERIOD};
}
app.get("/api/city55",auth,async(req,res)=>withPlayer(req,res,cityEventState55));
app.post("/api/city55/claim",auth,async(req,res)=>withPlayer(req,res,async(c,p)=>{
 canUse48(p);requireStationary(p);const state=await cityEventState55(c,p),e=state.events.find(x=>x.id===req.body?.id);
 if(!e||state.cycle!==req.body?.cycle||e.id!==p.district||state.claimed||e.progress<e.quantity)throw new GameError("Wydarzenie nie jest gotowe lub już odebrane.");
 const total=wallet(p)+e.reward;if(total>X48.CAP)throw new GameError("Limit gotówki.");
 await c.query("INSERT INTO city_claims55(player_id,cycle,district,kind) VALUES($1,$2,$3,$4)",[p.id,state.cycle,e.id,e.kind]);
 const q=await c.query("UPDATE players SET cash=$1,cash_grosze=$2,cans=cans-$3,xp=xp+$4 WHERE id=$5 RETURNING *",[Math.floor(total/100),total%100,e.kind==="cans"?e.quantity:0,e.xp,p.id]);
 await c.query("INSERT INTO game_events(player_id,event_type,amount,details) VALUES($1,'city55_cents',$2,$3)",[p.id,e.reward,JSON.stringify({district:e.id,kind:e.kind})]);
 return {player:publicPlayer(q.rows[0]),message:"Odebrano nagrodę: "+e.name};
}));
app.get("/api/rankings55",auth,async(req,res)=>{
 const sql={
 cans:"SELECT p.id,p.username,COALESCE(SUM(e.amount),0)::bigint AS value FROM players p JOIN game_events e ON e.player_id=p.id AND e.event_type='collection' GROUP BY p.id,p.username ORDER BY value DESC,p.id LIMIT 30",
 events:"SELECT p.id,p.username,COUNT(*)::int AS value FROM players p JOIN city_claims55 e ON e.player_id=p.id GROUP BY p.id,p.username ORDER BY value DESC,p.id LIMIT 30",
 finds:"SELECT p.id,p.username,(SELECT COUNT(*)::int FROM jsonb_each(COALESCE(p.collectibles,'{}'::jsonb)) j WHERE (j.value::text)::int>0) AS value FROM players p ORDER BY value DESC,p.id LIMIT 30",
 pets:"SELECT p.id,p.username,p.pet_competition_wins AS value FROM players p WHERE p.pet_competition_wins>0 ORDER BY value DESC,p.id LIMIT 30",
 gangs:"SELECT g.id,g.name AS username,g.rivalry_points AS value FROM gangs g ORDER BY value DESC,g.id LIMIT 30"
 };
 const kind=req.query?.kind;if(kind==="weekly")return res.json({kind,rows:await petWeekly55(pool)});
 if(!Object.hasOwn(sql,kind))return res.status(400).json({error:"Nieznany ranking."});
 const r=await pool.query(sql[kind]);res.json({kind,rows:r.rows});
});

// 0.55.1 — whole-server rankings with allowlisted sorting and stable pagination.
const RANK_PAGE_SIZE=30;
const RANK_SORTS={players:{username:"LOWER(username)",level:"xp",xp:"xp",cans:"cans",finds:"finds",events:"events",pets:"pets",weekly:"weekly",rank:"rank"},gangs:{name:"LOWER(name)",leader:"LOWER(leader)",level:"level",members:"members",points:"points"}};
function rankingQuery55(kind,query={}){
 if(typeof kind!=="string"||!Object.hasOwn(RANK_SORTS,kind))return null;
 const fields=RANK_SORTS[kind],key=query.sort??(kind==="players"?"xp":"points"),dir=query.dir??"desc",page=Number(query.page??0);
 if(typeof key!=="string"||!Object.hasOwn(fields,key)||!["asc","desc"].includes(dir)||!Number.isSafeInteger(page)||page<0||page>100000)return null;
 const sort=fields[key]+" "+dir.toUpperCase()+", id ASC",offset=page*RANK_PAGE_SIZE;
 const source=kind==="players"?`WITH cans AS (
 SELECT player_id,SUM(amount)::bigint AS n FROM game_events WHERE event_type='collection' GROUP BY player_id
 ), events AS (SELECT player_id,COUNT(*)::int AS n FROM city_claims55 GROUP BY player_id),
 matches AS (
 SELECT challenger AS id,winner FROM pet_contests48 WHERE created_at >= (date_trunc('week',NOW() AT TIME ZONE 'Europe/Warsaw') AT TIME ZONE 'Europe/Warsaw')
 UNION ALL SELECT opponent AS id,winner FROM pet_contests48 WHERE created_at >= (date_trunc('week',NOW() AT TIME ZONE 'Europe/Warsaw') AT TIME ZONE 'Europe/Warsaw')
 ), weekly AS (SELECT id,SUM(CASE WHEN winner=id THEN 3 WHEN winner IS NULL THEN 1 ELSE 0 END)::int AS n FROM matches GROUP BY id),
 ranked AS (SELECT p.id,p.username,p.xp,p.rank56 AS rank,COALESCE(c.n,0) AS cans,
 (SELECT COUNT(*)::int FROM jsonb_each(COALESCE(p.collectibles,'{}'::jsonb)) j WHERE (j.value::text)::int>0) AS finds,
 COALESCE(e.n,0) AS events,p.pet_competition_wins AS pets,COALESCE(w.n,0) AS weekly
 FROM players p LEFT JOIN cans c ON c.player_id=p.id LEFT JOIN events e ON e.player_id=p.id LEFT JOIN weekly w ON w.id=p.id)
 SELECT * FROM ranked`:`WITH ranked AS (
 SELECT g.id,g.name,g.level,g.rivalry_points AS points,p.id AS leader_id,p.username AS leader,
 (SELECT COUNT(*)::int FROM gang_members gm WHERE gm.gang_id=g.id) AS members
 FROM gangs g JOIN players p ON p.id=g.leader_id) SELECT * FROM ranked`;
 return {sql:source+" ORDER BY "+sort+" LIMIT $1 OFFSET $2",params:[RANK_PAGE_SIZE+1,offset],page,key,dir};
}
app.get("/api/ranking-table",auth,async(req,res)=>{
 const kind=req.query?.kind??"players",q=rankingQuery55(kind,req.query);
 if(!q)return res.status(400).json({error:"Niepoprawne sortowanie lub strona rankingu."});
 const result=await pool.query(q.sql,q.params),rows=result.rows.slice(0,RANK_PAGE_SIZE);
 res.json({kind,page:q.page,sort:q.key,dir:q.dir,pageSize:RANK_PAGE_SIZE,hasNext:result.rows.length>RANK_PAGE_SIZE,rows:kind==="players"?rows.map(p=>({...p,level:levelForXP(p.xp)})):rows});
});

app.use("/api/56/recover",rateLimit({windowMs:15*60000,limit:8,standardHeaders:true,legacyHeaders:false}));
R56.install({app,pool,auth,withPlayer,GameError,publicPlayer,wallet,bcrypt,gangOf,pendingDuel48,idEq,X48,WEAPONS,DISTRICTS,levelForXP,weatherAt,newsFor:newsAt,requireStationary});
let refresh56Running=false,lastMarket56=null;
async function refresh56(){
 if(refresh56Running)return;refresh56Running=true;
 try{
  await R56.awardRanks(pool,X48.dayKey(Date.now()));
  const tick=Math.floor(Date.now()/MARKET_INTERVAL);
  if(lastMarket56!==tick){
   const q=await pool.query("SELECT COALESCE(SUM(amount) FILTER(WHERE event_type='collection'),0) AS collected,COALESCE(SUM(amount) FILTER(WHERE event_type='can_sale_qty56'),0) AS sold FROM game_events WHERE created_at>=to_timestamp($1) AND created_at<to_timestamp($2)",[(tick-1)*MARKET_INTERVAL/1000,tick*MARKET_INTERVAL/1000]);
   const value=X56.quoteAdjustment(Number(q.rows[0].collected),Number(q.rows[0].sold));
   await pool.query("INSERT INTO market_ticks56(tick,adjustment) VALUES($1,$2) ON CONFLICT DO NOTHING",[tick+1,value]);
   const history=(await pool.query("SELECT tick,adjustment FROM market_ticks56 WHERE tick BETWEEN $1 AND $2",[tick-15,tick+1])).rows;
   marketAdjustments56.clear();for(const row of history)marketAdjustments56.set(Number(row.tick),row.adjustment);
   lastMarket56=tick;
  }
 }catch(e){console.error("56 economy",e.message)}
 try{if(!liveWeather56||Date.now()-liveWeather56.updatedAt>15*60000){
  const res=await fetch("https://api.open-meteo.com/v1/forecast?latitude=53.43&longitude=14.55&current=temperature_2m,weather_code,wind_speed_10m",{signal:AbortSignal.timeout(6000)});
  if(res.ok){const w=X56.weather((await res.json()).current);if(w)liveWeather56={...w,updatedAt:Date.now()};}
 }}catch(e){console.error("56 weather",e.message)}finally{refresh56Running=false}
}
X65.install({app,pool,auth,withPlayer,GameError,publicPlayer,wallet,pairAction48,gangOf,levelForXP,rateLimit});
X70.install({app,pool,auth,withPlayer,GameError,districtIds:DISTRICTS.map(d=>d.id)});
app.use(express.static("public"));
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({error:"Błąd serwera. Spróbuj ponownie."});});
const port=process.env.PORT||3000;
init().then(()=>{app.listen(port,"0.0.0.0",()=>console.log("Menel Game listening on "+port));if(typeof setInterval==="function"){sweepDuels48();setInterval(sweepDuels48,10000).unref?.();refresh56();setInterval(refresh56,60000).unref?.()}}).catch(e=>{console.error(e);process.exit(1);});

