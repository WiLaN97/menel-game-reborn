const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {makeNewsFeed}=require('./neighborhood-news.cjs');
const {install}=require('./expansion-56-routes.cjs');
const {newspaper78Markup}=require('./public/newspaper78.js');
const server=fs.readFileSync('server.js','utf8');
const districts=JSON.parse(server.match(/const DISTRICTS = (\[[\s\S]*?\]);/)[1]);
const newsFor=makeNewsFeed(districts);
test('newspaper provides all district headlines and 8 selected stories but no prices, even with wise skill',async()=>{
 let handler;const app={get:(path,_auth,fn)=>{if(path==='/api/56/newspaper')handler=fn},post:()=>{}};
 const p={district:'sloneczne',skill_wise:0};
 const c={query:async sql=>({rows:sql.includes('rank56')?[{username:'Test',rank56:5}]:[{district:'sloneczne',population:2,online:1}]})};
 install({app,auth:()=>{},withPlayer:async(req,res,fn)=>fn(c,p),DISTRICTS:districts,newsFor,weatherAt:()=>({name:'Pochmurno'})});
 for (const wise of [0,1]){
  p.skill_wise=wise;
  const data=await handler({query:{district:'gumience'}},{});
  assert.equal(data.selected,'gumience');assert.equal(data.stories.length,8);assert.equal(data.districts.length,21);
  assert.ok(data.districts.every(x=>x.headline&&x.headline.place===x.name&&!Object.hasOwn(x,'rate')));
  assert.doesNotMatch(JSON.stringify(data),/"(?:rate|priceCents|districtPrices)":/);
  const html=newspaper78Markup(data);
  assert.match(html,/Gazeta Miejska/);assert.match(html,/Dookoła Szczecina/);assert.match(html,/Gumieńce/);
  assert.doesNotMatch(html,/Kursy w całym|aktualne kursy|priceCents/);
  assert.equal((html.match(/data-news78-district=/g)||[]).length,20);
 }
 const fallback=await handler({query:{district:'<invalid>'}},{});assert.equal(fallback.selected,'all');assert.equal(fallback.local,'sloneczne');
 assert.equal(newsFor(120000,'stolczyn').items.length,3);
 assert.equal(newsFor(120000,'stolczyn',8).items.length,8);
});
test('all-district prices are still guarded on the server and in the scrap UI',()=>{
 assert.match(server,/app.get\("\/api\/market",auth,[^\n]*marketQuote\(Date.now\(\),p.district,skillLevels\(p\).wise===1\)/);
 const app=fs.readFileSync('public/app.js','utf8');
 assert.match(app,/if\(!player.skills\?\.levels\?\.wise\)/);
});
test('all district photos exist and newspaper escapes player-provided names',()=>{
 const edition=newsFor(180000,'sloneczne',8);
 const html=newspaper78Markup({selected:'all',local:'sloneczne',publishedAt:180000,stories:edition.items,districts:districts.map(d=>({...d,headline:newsFor(180000,d.id).items[0]})),leaders:[{username:'<script>alert(1)</script>',rank56:5}],weather:{name:'Pochmurno'}});
 assert.doesNotMatch(html,/<script>/);assert.match(html,/&lt;script&gt;/);
 for(const [,path] of html.matchAll(/src="(\/images\/[^"]+)"/g))assert.ok(fs.existsSync('public'+path),path);
});
