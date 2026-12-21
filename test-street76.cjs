const test=require('node:test');
const fs=require('node:fs');
const assert=require('node:assert/strict');
test('weathered board affects interior only, preserving city navigation, paper buttons and photo',()=>{
 const css=fs.readFileSync('public/street76.css','utf8');
 const html=fs.readFileSync('public/index.html','utf8');
 const old=fs.readFileSync('public/preview75-city.html','utf8');
 const preview=fs.readFileSync('public/preview76-city.html','utf8');
 const pick=(s,re)=>s.match(re)[0];
 const ribbon=/<nav id="cityRibbon"[\s\S]*?<\/nav>/;
 const actions=/<aside class="yard-actions"[\s\S]*?<\/aside>/;
 for(const re of [ribbon,actions]){assert.equal(pick(html,re),pick(old,re));assert.equal(pick(html,re),pick(preview,re));}
 assert.match(html,/<figure class="yard-photo76"><div class="city-scene scene-stolczyn" id="cityScene"/);
 assert.match(preview,/<figure class="yard-photo76"><div class="city-scene scene-sloneczne" id="cityScene"/);
 assert.match(css,/--board76/);assert.match(css,/clip-path:var\(--edge-shape76\)/);
 assert.doesNotMatch(css,/body:not|\.masthead\s*\{|#cityRibbon\s*\{|panorama71\.webp/);
 assert.match(html,/street76\.css\?v=76/);assert.match(preview,/street76\.css\?v=76/);
 assert.match(preview,/inert/);assert.doesNotMatch(preview,/<script\b/);
});
