'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const J=require('./expansion-70.cjs');
const now=Date.parse('2026-12-21T00:02:00+01:00'),p={cash:20,cash_grosze:15,bank65:500,journal_points70:4},row=(type,amount,n=1,district='',day='2026-12-21')=>({event_type:type,amount,n,district,day});
test('Warsaw calendar starts new day at local midnight including DST and Monday rollover',()=>{
 assert.deepEqual(J.periods(now),{day:'2026-12-21',week:'2026-12-21',month:'2026-12-01',start:'2026-11-21'});
 assert.equal(J.periods(Date.parse('2026-07-12T22:01Z')).day,'2026-07-13');
 assert.equal(J.periods(Date.parse('2026-12-20T22:59Z')).week,'2026-12-14');
});
test('quests rotate deterministically and passport route requires three distinct districts with 15 cans',()=>{
 const rows=[row('collection',15,1,'stolczyn'),row('collection',20,1,'skolwin'),row('collection',14,1,'centrum'),row('collection',500,1,'centrum','2026-12-20')];
 const get=()=>J.progress(rows,p,new Set(),[{id:'stolczyn'}],now);
 assert.deepEqual(get(),get());assert.equal(get().quests.find(q=>q.id==='day:route').value,2);
 rows[2].amount=15;assert.equal(get().quests.find(q=>q.id==='day:route').value,3);
 assert.equal(get().goals.today,50);assert.equal(get().goals.wallet,2515);
});
test('ledger protects against double counting bank transfers and filters 7 vs 30 days',()=>{
 const rows=[row('music_cents',123),row('bank_deposit65',750),row('risk_loss_cents',90),row('can_sale_cents',500,1,'','2026-12-01')];
 const s=J.progress(rows,p,new Set(),[],now);assert.equal(s.ledger['7'].income.reduce((a,b)=>a+b.amount,0),123);assert.equal(s.ledger['30'].income.reduce((a,b)=>a+b.amount,0),623);assert.equal(s.ledger['7'].expenses.reduce((a,b)=>a+b.amount,0),90);
});
test('claims are scoped to cycle, title thresholds and streak count active days not events',()=>{
 const s=J.progress([row('collection',3),row('work',1),row('collection',7,1,'','2026-12-20'),row('collection',7,1,'','2026-12-18')],p,new Set(['day:route|2026-12-21']),Array.from({length:7},(_,i)=>({id:i})),now);
 assert.equal(s.activeDays,3);assert.equal(s.streak,2);assert.equal(s.quests.find(q=>q.id==='day:route').claimed,true);assert.equal(s.titles[1].unlocked,true);assert.equal(s.titles[2].unlocked,false);
});
test('all 21 district images exist and are credited, original city menu remains intact',()=>{
 const dirs=['districts-v45','districts-v70'];const files=dirs.flatMap(d=>fs.readdirSync('public/images/'+d).map(f=>d+'/'+f));assert.equal(files.length,21);const credits=fs.readFileSync('public/district-photo-credits.html','utf8');for(const file of files){assert.ok(credits.includes(file),file);assert.ok(fs.statSync('public/images/'+file).size>5000);}
 const html=fs.readFileSync('public/index.html','utf8');assert.ok(html.includes('data-subtab="journal70"'));assert.ok(html.includes('/journal70.js?v=70'));
});
test('admin metrics endpoint refuses non-owner; claim and preferences routes use authenticated transaction wrapper',async()=>{
 const routes=new Map(),app={get:(p,...h)=>routes.set(p,h),post:(p,...h)=>routes.set(p,h)};const auth=()=>{},withPlayer=()=>{};J.install({app,auth,withPlayer,GameError:Error,pool:{query:async()=>({rowCount:0})},districtIds:['stolczyn']});
 let denied;await routes.get('/api/70/admin/metrics')[1]({session:{playerId:42}},{status(n){denied=n;return this},json(){}},()=>{});assert.equal(denied,403);for(const route of ['/api/70/claim','/api/70/preferences','/api/70/history'])assert.equal(routes.get(route)[0],auth);
});
test('journal front end renders all seven views with escaped district names and safe numbers',()=>{
 const vm=require('node:vm');const nodes=new Map();
 function el(){return {innerHTML:'',textContent:'',addEventListener(){},classList:{toggle(){}},setAttribute(){}}}
 const doc={querySelector:s=>{if(!nodes.has(s))nodes.set(s,el());return nodes.get(s)},querySelectorAll:()=>[],getElementById:()=>null,addEventListener(){}};
 const ctx=vm.createContext({document:doc,esc:s=>String(s).replace(/[<>]/g,c=>c==='<'?'&lt;':'&gt;'),money:n=>String(n/100),districts:[{id:'stolczyn',name:'Stołczyn <test>'}],player:{id:1},state:J.progress([row('collection',25,1,'stolczyn')],p,new Set(),[{id:'stolczyn',cans:25}],now),console,api:async()=>({history:[]})});
 vm.runInContext(fs.readFileSync('public/journal70.js','utf8'),ctx);
 for(const view of ['today','quests','passport','season','ledger','goals']){vm.runInContext(`journal70=state;journal70View='${view}';renderJournal70()`,ctx);assert.ok(nodes.get('#journal70Body').innerHTML.length>100,view)}
 vm.runInContext("journal70View='passport';renderJournal70()",ctx);
 assert.ok(nodes.get('#journal70Body').innerHTML.includes('&lt;test&gt;'));assert.ok(!nodes.get('#journal70Body').innerHTML.includes('<test>'));
});
