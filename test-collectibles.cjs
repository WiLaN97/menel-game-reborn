const {test}=require("node:test");
const assert=require("node:assert/strict");
const {COLLECTIBLES,getCollectible,rollCollectible}=require("./collectibles.cjs");
test("50 distinct objects with approved rarity counts and fixed prices",()=>{
 assert.equal(COLLECTIBLES.length,50);assert.equal(new Set(COLLECTIBLES.map(x=>x.id)).size,50);
 assert.deepEqual(["common","uncommon","rare","super"].map(r=>COLLECTIBLES.filter(x=>x.rarity===r).length),[20,15,10,5]);
 assert.equal(getCollectible("find-50").priceCents,1000000);
 assert.equal(getCollectible("find-36").name,"Złota proteza szczękowa");
 assert.equal(new Set(COLLECTIBLES.map(x=>x.art)).size,50);
});
test("8% drop rate scales with conditions; rarity boundaries are exact",()=>{
 const roll=(...values)=>n=>{const x=values.shift();assert(x>=0&&x<n);return x};
 assert.equal(rollCollectible(1,roll(8000)),null);
 assert.equal(rollCollectible(.5,roll(4000)),null);
 assert.equal(rollCollectible(0,roll(0)),null);
 for(const [n,r] of [[0,"common"],[799,"common"],[800,"uncommon"],[969,"uncommon"],[970,"rare"],[998,"rare"],[999,"super"]])assert.equal(rollCollectible(1,roll(7999,n,0)).rarity,r);
});
test("datki have up to 4% drop probability, preserve the existing rarity distribution",()=>{
 const {rollDonationCollectible}=require("./collectibles.cjs");
 const seq=(...values)=>n=>{const x=values.shift();assert(x>=0&&x<n);return x};
 assert.equal(rollDonationCollectible(1,seq(4000)),null);
 assert.equal(rollDonationCollectible(.5,seq(2000)),null);
 assert.equal(rollDonationCollectible(1,seq(3999,999,0)).rarity,"super");
 assert.equal(rollDonationCollectible(0,seq(0)),null);
});
