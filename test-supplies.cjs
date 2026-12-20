const test=require("node:test");
const assert=require("node:assert/strict");
const m=require("./supplies.cjs");
const p={xp:0,hunger:100,intoxication:100,nicotine:100,cleanliness:100};
test("efficiency reflects all four conditions",()=>{assert.equal(m.efficiency(p),1);assert.equal(m.efficiency({...p,hunger:0}),.75);assert.equal(m.efficiency({hunger:0,intoxication:0,nicotine:0,cleanliness:0}),0)});
test("price and decay grow with level",()=>{assert.equal(m.showerPrice(p),300);assert.equal(m.showerPrice({...p,xp:900}),300+75*(m.levelForXP(900)-1));assert(m.decay({...p,xp:5000},30).hunger>m.decay(p,30).hunger)});
test("food alcohol and nicotine can all drop together",()=>{assert.deepEqual(m.loot(p,1,()=>0),{roll:1,beer:1,cigarette:1});assert.deepEqual(m.loot(p,1,()=>.9999),{})});
test("inventory counts are bounded and depleted items disappear",()=>{assert.deepEqual(m.mergeSupplies({roll:1},{roll:-1,bread:2}),{bread:2});assert.deepEqual(m.mergeSupplies({roll:0},{roll:-1}),{})});
test("starter pack is defined with valid items",()=>{assert.equal(m.STARTER_PACK.cash,10);for(const [id,count] of Object.entries(m.STARTER_PACK.supplies)){assert(m.SUPPLIES.some(x=>x.id===id));assert(count>0)}});
