const {test}=require("node:test");
const assert=require("node:assert/strict");
const X=require("./expansion-48.cjs");
test("all recipes consume real loot, reserve the equipped relic and grant one bonus per slot",()=>{
 assert.equal(X.RELICS.length,50);assert.equal(X.RECIPES.length,9);
 for(const r of X.RECIPES){
  const inv={...r.ingredients};
  for(const id of Object.keys(inv))assert(X.relicById(id));
  assert.deepEqual(X.consumeMaterials({collectibles:inv},r),Object.fromEntries(Object.keys(inv).map(id=>[id,0])));
  assert.equal(X.consumeMaterials({collectibles:inv,equipped_relic:Object.keys(inv)[0]},r),null);
  assert.deepEqual(X.bonusFor({crafted_equipped:[r.id],crafted_owned:{[r.id]:1}}),{attack:0,defense:0,dexterity:0,collection:0,donation:0,study:0,...r.bonus});
 }
 assert.equal(X.bonusFor({equipped_relic:"find-01",collectibles:{"find-01":1}}).attack,1);
 assert.equal(X.bonusFor({equipped_relic:"find-01",collectibles:{}}).attack,0);
 assert.equal(X.bonusFor({crafted_equipped:["repair-kit","master-toolkit","repair-kit"],crafted_owned:{"repair-kit":1,"master-toolkit":1}}).collection,5);
});
test("cup capacities and Warsaw day boundary are deterministic; money values must be integers",()=>{
 assert.deepEqual([1,2,3,4].map(beg_container=>X.cupCapacity({beg_container})),[2000,10000,50000,250000]);
 assert.equal(X.dayKey(new Date("2026-12-20T23:00:00Z")),"2026-12-21");
 assert.equal(X.dayKey(new Date("2026-12-20T22:59:59Z")),"2026-12-20");
 for(const n of [0,-1,1.01,Infinity,"100",1001])assert(!X.positiveInt(n,1000));assert(X.positiveInt(1000,1000));
});
test("gang training is capped, uses a rising price and increases appropriate stats",()=>{
 assert.equal(X.nextTraining({specialties:{}}, "attack").price,12000);
 assert.equal(X.nextTraining({specialties:{attack:4}}, "attack").price,300000);
 assert.equal(X.nextTraining({specialties:{attack:5}}, "attack"),null);
 assert.equal(X.trainingBonus({specialties:{study:5}},"study"),15);
});
test("vacation expiry and pet scores scale with training, without injuries or resource losses",()=>{
 assert.equal(X.DUEL_DELAY,900000);assert(X.activeVacation({vacation_until:new Date(1000)},0));
 assert(!X.activeVacation({vacation_until:new Date(1000)},1000));
 const weak={attack:4,defense:3,donationBonus:2},strong={attack:40,defense:30,donationBonus:20};
 assert(X.petContestScore(strong,5,()=>0)>X.petContestScore(weak,5,()=>80));
});
