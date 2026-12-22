const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),{adLayout84}=require("./public/ads84.js");
test("three positions match desktop screenshot without touching the shell",()=>{
 const a=adLayout84(1659,913,{left:293,right:1392},{left:370,right:1310},null);
 assert.deepEqual(a.topLeft,{x:20,y:8,width:250,height:100});
 assert.equal(a.bottomLeft.width,300);assert.equal(a.bottomRight.width,300);
 assert(a.topLeft.x+a.topLeft.width<293);assert(a.bottomLeft.x+a.bottomLeft.width<370);assert(a.bottomRight.x>1310);
});
test("no ads over narrower layout or open chat",()=>{
 assert.deepEqual(adLayout84(800,720,{left:0},{left:0,right:800},null),{});
 const a=adLayout84(1659,900,{left:293},{left:370,right:1310},{left:1414,height:900});
 assert.equal(a.bottomRight,null);
 assert.equal(adLayout84(1280,720,{left:90},{left:160,right:1120},null).bottomLeft,null);
});
test("real page has dormant slots and no ad tracking scripts; preview is separate",()=>{
 const html=fs.readFileSync("public/index.html","utf8");
 assert.match(html,/id="adSlots84" aria-label="Miejsca reklamowe" hidden/);
 assert(!html.includes("googlesyndication"));
 const css=fs.readFileSync("public/ads84.css","utf8");
 assert.match(css,/district-workspace:has\(#cityRibbon:not\(\.hidden\)\)\{width:85\.5%\}/);
});
