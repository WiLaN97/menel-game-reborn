const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('public/index.html','utf8');
const css=fs.readFileSync('public/street69.css','utf8');
const old=fs.readFileSync('public/preview68.html','utf8');
const buttons=h=>[...h.matchAll(/<button[^>]*data-city-(?:view|destination)="([^"]+)"[^>]*>/g)].map(x=>x[1]);
const ribbon=h=>h.match(/<nav id="cityRibbon"[^>]*>([\s\S]*?)<\/nav>/)[1];
test('City is a sibling above the work area, with the two original rows and every destination in order',()=>{
 assert.match(html,/<div class="district-workspace"><nav id="cityRibbon"/);
 assert.match(html,/<\/nav>\s*<div class="street69-layout"><aside class="street69-sidebar"/);
 assert.equal((ribbon(html).match(/class="city-ribbon-row/g)||[]).length,2);
 assert.deepEqual(buttons(ribbon(html)),buttons(ribbon(old)));
 assert.match(css,/#game #cityRibbon .city-ribbon-row[^\n]*flex-direction:row/);
});
test('Version 69 stylesheet is last and retains a proper separate profile section',()=>{
 assert.match(html,/street68\.css\?v=68"><link rel="stylesheet" href="\/street69\.css\?v=69"/);
 assert.match(html,/<aside class="street69-sidebar"[^>]*><nav id="sectionRibbon"/);
 assert.match(html,/<h1 id="characterName"/);
 assert.match(css,/grid-template-areas:"brand nav" "hud hud"/);
});
test('Public profile and city previews use production styles, example data, and no scripts or account access',()=>{
 for(const file of ['public/preview69.html','public/preview69-city.html']){
  const p=fs.readFileSync(file,'utf8');
  assert.match(p,/street69\.css\?v=69/);
  assert.match(p,/dane przykładowe, tryb tylko do odczytu/);
  assert.match(p,/id="game" inert/);
  assert.ok(!p.includes('<script'));
 }
});
