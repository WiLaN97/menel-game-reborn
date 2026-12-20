const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const {COLLECTIBLES}=require("./collectibles.cjs"),{SUPPLIES}=require("./supplies.cjs");
test("each previously illustrated item has a dedicated real photo and credit, without duplicate image bytes",()=>{
 const app=fs.readFileSync("public/app.js","utf8");
 const ids=JSON.parse(app.match(/PHOTO_IDS=new Set\(\/\*PHOTO_IDS_34\*\/([^\n]+)\);/)[1]);
 const expected=[...COLLECTIBLES.map(x=>x.id),...SUPPLIES.map(x=>x.id),"cardboard","mattress","cot","mat","torn-rug","carpet","crate","stool","table","sack","trolley","cart","blanket-bed","quilt-bed","rag-rug","old-persian","old-dresser","repaired-cabinet","metal-trolley","big-cart",...Array.from({length:4},(_,i)=>"beg-"+(i+1)),...["eagle","wise","contacts","focus","resourceful","attack","defense","dexterity","education","music","pickpocket"].map(x=>"skill-"+x),...["lost-fant","mysterious-parcel","market-deal","street-scam","missing-wallet","counterfeit-story","night-deal","harbour-secret","black-market","warehouse-story","city-conspiracy","urban-legend"].map(x=>"risk-"+x),"hygiene"];
 assert.equal(expected.length,105);assert.deepEqual([...ids].sort(),expected.sort());
 const credits=fs.readFileSync("public/item-photo-credits.html","utf8");
 const hashes=new Set();for(const id of ids){const path="public/images/photos-v34/"+id+".webp",b=fs.readFileSync(path);assert(b.length>100);assert.equal(b.toString("ascii",8,12),"WEBP");const hash=crypto.createHash("sha256").update(b).digest("hex");assert(!hashes.has(hash),id);hashes.add(hash);assert(credits.includes('src="/images/photos-v34/'+id+'.webp"'));}
});
test("work jobs have individual local JPEG photos and attribution",()=>{
 const credits=fs.readFileSync("public/work-photo-credits.html","utf8");
 const hashes=new Set();
 for(const id of ["papers","stairs","crates","garden","garage","yard","warehouse"]){
  const path="public/images/work-v44/"+id+".jpg",b=fs.readFileSync(path);
  assert(b.length>1000);assert.equal(b.subarray(0,3).toString("hex"),"ffd8ff");
  const hash=crypto.createHash("sha256").update(b).digest("hex");
  assert(!hashes.has(hash),id);hashes.add(hash);
  assert(credits.includes('src="/images/work-v44/'+id+'.jpg"'));
 }
});
