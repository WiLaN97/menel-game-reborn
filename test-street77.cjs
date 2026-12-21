const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('login composition only changes auth screen, with centered mobile fallback',()=>{
 const css=fs.readFileSync('public/street77.css','utf8');
 assert.match(css,/body\.auth-screen \.auth\{[\s\S]*?margin:0 auto 0 clamp/);
 assert.match(css,/background-position:left 68%/);
 assert.match(css,/max-width:760px[^\n]*margin:auto/);
 assert.doesNotMatch(css,/body:not\(/);
});
test('service photos exist as local WebP and remain credited',()=>{
 const app=fs.readFileSync('public/app.js','utf8');
 const center=fs.readFileSync('public/center65.js','utf8');
 const credits=fs.readFileSync('public/feature-photo-credits77.html','utf8');
 for(const name of ['hospital','insurance','newspaper','raffle','bank']){
  const buf=fs.readFileSync('public/images/features-v77/'+name+'.webp');
  assert.equal(buf.toString('ascii',8,12),'WEBP');
  assert.ok(buf.length>1000);
  assert.ok((app+center).includes(name));
 }
 assert.match(credits,/creativecommons.org\/licenses\/by-sa\/3.0/);
});
test('condition icons shown for all actual keys',()=>{
 const s=fs.readFileSync('public/app.js','utf8');
 for(const [key,icon] of Object.entries({hunger:'🍞',intoxication:'🍺',nicotine:'🚬',cleanliness:'🧽'}))assert.ok(s.includes(key+":'"+icon+"'"));
 assert.match(s,/condition-icon77" aria-hidden="true"/);
 assert.match(s,/data-condition-link/);
});
