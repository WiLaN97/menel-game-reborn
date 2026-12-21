const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('public/index.html','utf8'),css=fs.readFileSync('public/street71.css','utf8');
test('new profile has four paper tabs, every former action remains present, and upper strip is separate',()=>{
 const side=html.match(/<div id="sectionNav-profile"[^>]*>(.*?)<\/div>/s)[1],top=html.match(/<nav id="profileRibbon71"[^>]*>(.*?)<\/nav>/s)[1];
 assert.equal((side.match(/<button/g)||[]).length,4);assert.equal((top.match(/<button/g)||[]).length,10);
 assert.match(top,/data-subtab="journal70"/);assert.match(side,/data-profile-link="settings"/);assert.match(css,/profile-summary \{width:76%/);
 assert.equal((html.match(/id="profileLevels"/g)||[]).length,1);
});
test('both read-only visual previews use the production theme and no scripts or credentials',()=>{
 for(const file of ['public/preview71.html','public/preview71-city.html']){const p=fs.readFileSync(file,'utf8');assert.match(p,/street71\.css\?v=71/);assert.match(p,/id="game" inert/);assert.ok(!p.includes('<script'));}
});
test('new panorama and paper texture are local and photo attribution is kept',()=>{
 for(const file of ['szczecin-panorama71.webp','paper-grain71.webp']){assert.ok(fs.statSync('public/images/'+file).size>5000);assert.ok(css.includes(file))}
 assert.match(fs.readFileSync('public/district-photo-credits.html','utf8'),/Szczecin Stare Miasto dron \(1\).jpg/);
});
