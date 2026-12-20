const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs");
const {makeNewsFeed}=require("./neighborhood-news.cjs");
const districts=JSON.parse(fs.readFileSync("server.js","utf8").match(/const DISTRICTS = (\[[\s\S]*?\]);/)[1]);
const newsAt=makeNewsFeed(districts);
test("each of the 21 districts has exactly 100 unique local stories without repeats over the full rotation",()=>{
 assert.equal(districts.length,21);
 const all=new Set();
 for(const d of districts){
  const ids=new Set(),titles=new Set(),bodies=new Set();
  for(let i=0;i<100;i++){
   const news=newsAt(i*60_000,d.id),item=news.items[0];
   assert.equal(news.district,d.id);assert.equal(news.storyCount,100);assert.equal(item.place,d.name);
   assert(!item.body.includes("@"));assert(!ids.has(item.id));ids.add(item.id);titles.add(item.title);bodies.add(item.body);
   all.add(item.place+":"+item.body);
  }
  assert.equal(ids.size,100);assert.equal(titles.size,100);assert.equal(bodies.size,100);
  assert.equal(newsAt(6_000_000,d.id).items[0].id,newsAt(0,d.id).items[0].id);
 }
 assert.equal(all.size,2100);
});
test("editions rotate on exact minute boundaries, retain three most recent, and are synchronized",()=>{
 const a=newsAt(119999,"zalom"),b=newsAt(120000,"zalom");
 assert.equal(a.nextAt,120000);assert.equal(b.nextAt,180000);
 assert.notEqual(a.items[0].id,b.items[0].id);assert.deepEqual(a.items[0],b.items[1]);
 assert.equal(b.items[2].publishedAt,0);assert.deepEqual(b,makeNewsFeed(districts)(120000,"zalom"));
 assert.notEqual(b.items[0].id,newsAt(120000,"stolczyn").items[0].id);
 assert.equal(newsAt(120000).district,"stolczyn");
});
