"use strict";
const images=require("./premium82-images.json");
const photo=(id,dir="photos-v34")=>"/images/"+dir+"/"+id+".webp";
const capPhoto="https://upload.wikimedia.org/wikipedia/commons/b/b6/Cap_of_Klosterbier-Vertriebs_GmbH_-_Kloster_Scheyern_-_Kloster-Gold_hell.jpg";
const furniture=[
 ["zk-sofa","Skórzana kanapa premium","bed",350,150,10,0,0,"cot"],
 ["zk-rug","Perski dywan","rug",250,0,5,0,8,"old-persian"],
 ["zk-cabinet","Zabytkowy kredens","furniture",300,100,0,0,8,"old-dresser"],
 ["zk-cart","Profesjonalny wózek na puszki","gear",400,100,0,15,0,"metal-trolley"],
 ["zk-bed","Królewskie łóżko","bed",600,250,15,0,0,"quilt-bed"]
].map(([id,name,slot,zkPrice,powerCapacity,comfort,collectionBonus,donationBonus,art])=>({id,name,slot,zkPrice,powerCapacity,comfort,collectionBonus,donationBonus,photo:photo(art),description:"Wyposażenie premium meliny."}));
const personal=[
 ["zk-ring","Złoty sygnet","jewelry",200,{donation:10},"find-18"],
 ["zk-jacket","Skórzana kurtka","clothes",300,{defense:15},"find-37"],
 ["zk-shoes","Markowe buty","shoes",250,{travel:15},"find-02"],
 ["zk-pack","Plecak turystyczny","bag",300,{collection:10},"sack"],
 ["zk-chain","Złoty łańcuch","jewelry",500,{donation:20},"find-29"],
 ["zk-gloves","Porządne rękawice","hands",250,{attack:10},"skill-attack"],
 ["zk-watch","Szwajcarski zegarek","watch",450,{study:5},"find-17"],
 ["zk-hat","Luksusowa czapka","head",150,{defense:5,donation:5},"beg-3"],
 ["zk-thermos","Termos premium","accessory",350,{regen:10},"find-16"],
 ["zk-grabber","Profesjonalny chwytak do puszek","bag",450,{collection:15},"metal-trolley"]
].map(([id,name,slot,zkPrice,bonus,art])=>({id,name,slot,zkPrice,bonus,photo:art,image:photo(art)}));
for(const item of furniture){if(images[item.id]){item.photo=images[item.id].image;item.fallback=images[item.id].fallback;}}
for(const item of personal){if(images[item.id]){Object.assign(item,images[item.id]);}}
const gang=[
 ["base","Rozbudowa kryjówki",250,"+5 miejsc dla członków na poziom",photo("hideout","street-v32")],
 ["warehouse","Wspólny magazyn",150,"+10% limitu skarbca na poziom",photo("old-dresser")],
 ["attack","Warsztat bandy",300,"+2% ATT na poziom", "/images/work-v44/garage.jpg"],
 ["defense","Umocnienie kryjówki",300,"+2% DEF na poziom",photo("garage","street-v32")],
 ["collection","Punkt zbiórki",200,"+2% zbieranych puszek na poziom",photo("cans","music-v33")],
 ["study","Sala treningowa",350,"-2% czasu szkolenia na poziom",photo("skill-education")],
 ["vault","Skarbiec bandy",200,"+10% limitu skarbca na poziom",photo("bank","features-v77")]
].map(([id,name,price,description,image])=>({id,name,price,description,image,max:10}));
const levels=g=>g?.premium82_levels||{};
const level=(g,id)=>Math.min(10,Math.max(0,Number(levels(g)[id])||0));
const gangPrice=(g,item)=>level(g,item.id)>=item.max?null:Math.ceil(item.price*1.25**level(g,item.id));
const gangCapacity=g=>10+2*((g?.level||1)-1)+5*level(g,"base");
const treasuryCap=g=>50000000*(1+.1*(level(g,"warehouse")+level(g,"vault")));
const speeds=[ [15,2],[60,6],[360,30],[720,55],[1440,100],[2880,180] ].map(([minutes,price])=>({minutes,price}));
function finishPrice(ms){if(!Number.isFinite(ms)||ms<=0)return null;return Math.max(1,Math.ceil(ms/60000*100/1440));}
function speedQuote(ms,minutes){if(!Number.isFinite(ms)||ms<=0)return null;if(minutes==="finish")return {price:finishPrice(ms),ms};const s=speeds.find(x=>x.minutes===minutes);if(!s||s.minutes*60000>=ms)return null;return {price:s.price,ms:s.minutes*60000};}
const service=[
 {id:"mp100",name:"Odnowienie 100 MP",price:10,image:photo("sandwich"),description:"Do 100 MP, bez przekraczania limitu."},
 {id:"mp500",name:"Odnowienie 500 MP",price:40,image:photo("bread"),description:"Do 500 MP, bez przekraczania limitu."},
 {id:"chat",name:"Złoty nick na czacie",price:50,image:photo("find-29"),description:"Stały złoty kolor nicku."},
 {id:"frame",name:"Złota ramka profilu",price:100,image:photo("def-mirror","photos-v36"),description:"Stała złota ramka własnego awatara."},
 {id:"badge",name:"Odznaczenie Złoty Kapsel",price:150,image:photo("find-41"),description:"Stałe odznaczenie na własnym profilu."}
];
async function migrate(pool){await pool.query(`
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS premium82_levels JSONB NOT NULL DEFAULT '{}';
 ALTER TABLE gangs ADD COLUMN IF NOT EXISTS premium82_treasury BIGINT NOT NULL DEFAULT 0 CHECK(premium82_treasury>=0);
 ALTER TABLE players ADD COLUMN IF NOT EXISTS premium82_cosmetics JSONB NOT NULL DEFAULT '{}';
 CREATE TABLE IF NOT EXISTS premium82_ledger(id BIGSERIAL PRIMARY KEY,player_id BIGINT REFERENCES players(id) ON DELETE SET NULL,action TEXT NOT NULL,amount BIGINT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
 CREATE INDEX IF NOT EXISTS premium82_ledger_player ON premium82_ledger(player_id,id DESC);
 `);}
module.exports={capPhoto,furniture,personal,gang,level,gangPrice,gangCapacity,treasuryCap,speeds,speedQuote,finishPrice,service,migrate};
