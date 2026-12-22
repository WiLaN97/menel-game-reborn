const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs");
const {makeStreetEvents,rollEvent,CAPSULE_CHANCE}=require("./street-events86.cjs");
const {SETTINGS}=require("./neighborhood-news.cjs");
test("21 districts each have 10 different local encounters, 210 unique labels",()=>{
 const districts=Object.keys(SETTINGS).map(id=>({id,name:id}));
 const all=makeStreetEvents(districts);
 assert.equal(Object.keys(all).length,21);
 const labels=Object.values(all).flat();
 assert.equal(labels.length,210);assert.equal(new Set(labels.map(x=>x.label)).size,210);
 for(const d of districts){assert.equal(all[d.id].length,10);for(const x of all[d.id]){assert.equal(x.district,d.id);assert(x.label.startsWith(d.name+" — "));assert(SETTINGS[d.id].some(place=>x.label.includes(place)));}}
 assert(!all.sloneczne.some(e=>/Stołczyn/.test(e.label)));
});
test("exactly 5 percent independent capsule chance and every event selectable",()=>{
 const all=makeStreetEvents([{id:"centrum",name:"Centrum"}]);
 let hits=0;
 for(let i=0;i<100;i++){const e=rollEvent(all,"centrum",n=>n===10?i%10:i);assert.equal(e.id,"centrum-"+(i%10+1));hits+=e.capsules;}
 assert.equal(hits,CAPSULE_CHANCE);assert.equal(hits,5);
});
test("single shared strip outside city page and style applies to all routes",()=>{
 const html=fs.readFileSync("public/index.html","utf8"),js=fs.readFileSync("public/app.js","utf8"),css=fs.readFileSync("public/street86.css","utf8");
 assert.equal((html.match(/id="cityQuick86"/g)||[]).length,1);assert(html.indexOf('id="cityQuick86"')<html.indexOf('id="page-city"'));
 assert.match(js,/updateCityRibbon\(key,!!key\|\|page==="street56"\)/);assert.match(js,/if\(changedDistrict\)\$\("#streetEventResult"\).textContent=""/);
 assert.match(css,/#game #cityQuick86 \.retro56-links button/);assert.match(css,/\.power-overview>div/);
});
