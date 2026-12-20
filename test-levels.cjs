const {test}=require("node:test");
const assert=require("node:assert/strict");
const L=require("./public/levels.js");
test("levels require progressively more XP, exact boundaries and no negative level",()=>{
 assert.equal(L.xpForLevel(1),0);
 assert.equal(L.xpForLevel(2),100);
 assert.equal(L.xpForLevel(3),210);
 assert.equal(L.xpForLevel(4),330);
 assert.equal(L.levelForXP(-5),1);
 for(let level=2;level<=20000;level++){
  const threshold=L.xpForLevel(level);
  assert.equal(L.levelForXP(threshold),level);
  assert.equal(L.levelForXP(threshold-1),level-1);
  assert.equal(L.xpForLevel(level+1)-threshold,100+10*(level-1));
 }
 assert.deepEqual(L.progressForXP(205),{level:2,start:100,next:210,earned:105,required:110,remaining:5});
});
