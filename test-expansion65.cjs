const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const x=require('./expansion-65.cjs');
test('daily rotation is deterministic and prices are positive',()=>{const a=x.shop('2026-12-21');assert.equal(a.length,3);assert.deepEqual(a,x.shop('2026-12-21'));assert.equal(new Set(a.map(i=>i.id)).size,3);assert.ok(a.every(i=>i.cost===3*i.priceCents&&i.cost>0));});
test('album catalog includes 50 distinct items',()=>{assert.equal(x.albums.length,4);assert.equal(new Set(x.albums.flatMap(a=>a.ids)).size,50);assert.ok(x.albums.every(a=>a.reward>0));});
test('admin migration is immutable and matches login rather than nickname',async()=>{const calls=[];await x.migrate({query:async(sql,args)=>{calls.push({sql,args});return {rowCount:0,rows:[]}}},'wilan');assert.equal(calls.length,2);assert.deepEqual(calls[1].args,['wilan']);assert.match(calls[1].sql,/login_name=\$1/);assert.match(calls[1].sql,/ON CONFLICT\(singleton\) DO NOTHING/);});
test('banned sessions rejected, logout allowed',async()=>{const g=x.guard({query:async()=>({rows:[{banned65_until:new Date(Date.now()+3600000)}]})});let status,next=0;const res={status(n){status=n;return this},json(){}};await g({session:{playerId:1},path:'/me'},res,()=>next++);assert.equal(status,403);assert.equal(next,0);await g({session:{playerId:1},path:'/logout'},res,()=>next++);assert.equal(next,1);});
test('admin API checks immutable owner id and rejects normal player',async()=>{const routes={};const auth=()=>{};const app={get:(p,...h)=>routes[p]=h,post:(p,...h)=>routes[p]=h};x.install({app,pool:{query:async(sql,args)=>{assert.match(sql,/admin_owner65/);assert.deepEqual(args,['123']);return {rowCount:0}}},auth,rateLimit:()=>()=>{}});for(const path of ['/api/65/admin','/api/65/admin/action']){let next=false,status;await routes[path][1]({session:{playerId:'123'}},{status(n){status=n;return this},json(){}},()=>next=true);assert.equal(status,403);assert.equal(next,false);}});
test('admin frontend controls exist and are separate from regular game',()=>{assert.match(fs.readFileSync('public/index.html','utf8'),/id="admin65Link"[^>]+hidden/);assert.match(fs.readFileSync('public/admin65.js','utf8'),/\/api\/65\/admin/);});

test('Centrum miasta returns complete data and evaluates the Warsaw day without throwing', async()=>{
 const routes={};
 const app={get:(p,...h)=>routes[p]=h,post:(p,...h)=>routes[p]=h};
 const p={id:'123',district:'sloneczne',bank65:2234,xp:50,collectibles:{}};
 const query=async(sql)=>{
   if(sql.includes('SUM(amount)'))return {rows:[{n:'7'}]};
   if(sql.includes('to_char'))return {rows:[{cycle:'2026-52'}]};
   if(sql.includes('SUM(e.amount)'))return {rows:[{n:'23'}]};
   return {rows:[],rowCount:0};
 };
 for(const gang of [null,{id:'1234'}]){
   let result;
   x.install({app,pool:{},auth:()=>{},rateLimit:()=>()=>{},gangOf:async()=>gang,withPlayer:async(req,res,fn)=>{result=await fn({query},p)}});
   await routes['/api/65/center'].at(-1)({},{});
   assert.equal(result.bank,2234);
   assert.equal(result.npc.progress,7);
   assert.equal(result.market.length,3);
   assert.equal(result.albums.length,4);
   assert.match(result.day,/^\d{4}-\d{2}-\d{2}$/);
   const weekday=new Date(result.day+'T12:00:00Z').getUTCDay();
   assert.equal(result.weekend,[0,6].includes(weekday));
   assert.equal(result.season,result.day.slice(0,7));
   assert.equal(result.gangTask?.progress,gang?23:undefined);
 }
});
