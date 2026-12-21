const test=require('node:test');
const fs=require('node:fs');
const assert=require('node:assert/strict');
test('compact workbench without viewport-height floor or tiled image border',()=>{
 const css=fs.readFileSync('public/street74.css','utf8');
 assert.match(css,/#game \.street69-layout\s*\{[^}]*min-height:0;[^}]*background:#343433;/s);
 assert.doesNotMatch(css,/body:not|\.masthead\s*\{|#cityRibbon\s*\{|panorama71\.webp/);
});
test('all previews use production CSS and city navigation keeps previous structure',()=>{
 const html=fs.readFileSync('public/index.html','utf8');
 for(const name of ['preview74.html','preview74-city.html','preview74-center.html']){
 const preview=fs.readFileSync('public/'+name,'utf8');
 assert.match(preview,/street74\.css\?v=74/);assert.match(preview,/inert/);assert.doesNotMatch(preview,/<script\b/);
 }
 assert.match(html,/street74\.css\?v=74/);
 const ribbon=s=>s.match(/<nav id="cityRibbon"[\s\S]*?<\/nav>/)[0];
 assert.equal(ribbon(html),ribbon(fs.readFileSync('public/preview74-city.html','utf8')));
});
