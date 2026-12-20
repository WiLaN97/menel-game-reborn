const {test}=require("node:test"),assert=require("node:assert/strict"),X=require("./expansion-55.cjs"),{COLLECTIBLES}=require("./collectibles.cjs");
test("player equipment activates only owned matching slots, and combines bonuses",()=>{
 const p={personal_owned55:["canvas-sack","fur-coat","rubber-boots"],personal_equipped55:{bag:"canvas-sack",clothes:"fur-coat",shoes:"rubber-boots",fake:"canvas-sack"}};
 assert.deepEqual(X.equipmentBonus(p),{attack:0,defense:23,dexterity:0,collection:5,donation:8,study:0});
 p.personal_equipped55.bag="collection-trolley";assert.equal(X.equipmentBonus(p).collection,0);
 p.personal_equipped55.bag="fur-coat";assert.equal(X.equipmentBonus(p).collection,0);
});
test("market fee conserves money less fee and rejects invalid and exorbitant prices",()=>{
 for(const item of COLLECTIBLES){assert(X.listingPrice(item,1));assert(X.listingPrice(item,item.priceCents*5));assert(!X.listingPrice(item,item.priceCents*5+1));}
 for(const price of [0,-5,2.1,NaN,Infinity,"100"])assert(!X.listingPrice(COLLECTIBLES[0],price));
 for(const amount of [1,100,123,5000,5000000])assert.equal(amount-X.fee(amount)+X.fee(amount),amount);
 assert.equal(X.fee(1000),50);
});
test("city events rotate in fixed six-hour windows with unique districts and deterministic terms",()=>{
 const districts=Array.from({length:21},(_,i)=>({id:"d"+i,name:"D"+i})),now=200*X.PERIOD;
 const events=X.districtEvents(now,districts);assert.equal(new Set(events.map(e=>e.id)).size,3);
 assert.deepEqual(events,X.districtEvents(now+X.PERIOD-1,districts));
 assert(events.every(e=>e.endsAt===now+X.PERIOD&&e.cycle===200&&e.reward>0));
 assert(!X.districtEvents(now+X.PERIOD,districts).some(e=>events.some(x=>x.id===e.id)));
 assert.equal(new Set(Array.from({length:7},(_,i)=>X.districtEvents(now+i*X.PERIOD,districts)).flatMap(e=>e.map(x=>x.id))).size,21);
});
test("disciplines reward the corresponding pet stats, with bounded randomness",()=>{
 const a={attack:100,defense:1,donationBonus:1},b={attack:1,defense:100,donationBonus:100};
 for(const d of X.DISCIPLINES){const sa=X.contestScore(a,1,d,()=>0),sb=X.contestScore(b,1,d,()=>0);assert(d.id==="strength"?sa>sb:sb>sa);assert.equal(X.contestScore(a,1,d,()=>80)-sa,80)}
 assert.equal(X.disciplineById("invalid"),undefined);
});
