const test=require('node:test');
const fs=require('node:fs');
const assert=require('node:assert/strict');
test('noticeboard uses production style while preserving city ribbon and all five actions',()=>{
 const html=fs.readFileSync('public/index.html','utf8');
 const preview=fs.readFileSync('public/preview75-city.html','utf8');
 const old=fs.readFileSync('public/preview74-city.html','utf8');
 const ribbon=s=>s.match(/<nav id="cityRibbon"[\s\S]*?<\/nav>/)[0];
 assert.equal(ribbon(html),ribbon(old));assert.equal(ribbon(html),ribbon(preview));
 const actions=s=>s.match(/<aside class="yard-actions"[\s\S]*?<\/aside>/)[0];
 assert.equal(actions(html),actions(old));assert.equal(actions(html),actions(preview));
 assert.match(html,/street75\.css\?v=75/);assert.match(preview,/street75\.css\?v=75/);assert.match(preview,/inert/);assert.doesNotMatch(preview,/<script\b/);
});
test('district layout is specifically scoped, responsive and uses original photographs',()=>{
 const css=fs.readFileSync('public/street75.css','utf8');
 assert.match(css,/#game #city-yard \.yard-grid/);assert.match(css,/clip-path:var\(--torn73\)/);
 assert.match(css,/@container\(max-width:630px\)/);assert.match(css,/\.news-stories \.news-story/);
 assert.doesNotMatch(css,/body:not|\.masthead\s*\{|#cityRibbon\s*\{|panorama71\.webp/);
});
