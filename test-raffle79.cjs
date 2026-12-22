const {test}=require('node:test'),assert=require('node:assert/strict');
const X=require('./expansion-56.cjs'),X48=require('./expansion-48.cjs');
const R=require('./public/raffle79.js');
test('wheel has ten distinct fields, nine reward types/amounts, disclosed weights, and correct pointer angle',()=>{
 assert.equal(X.RAFFLE79.length,10);assert.equal(new Set(X.RAFFLE79.map(s=>s.label)).size,10);
 assert.equal(X.RAFFLE79.reduce((a,s)=>a+s.weight,0),100);
 const all=Array.from({length:100},(_,i)=>X.raffleDraw79(()=>i));
 for(const s of X.RAFFLE79){assert.equal(all.filter(r=>r.slot===s.slot).length,s.weight);assert.equal((R.raffle79Angle(s.slot,5)+s.slot*36)%360,0);}
 const html=R.raffle79Markup({raffle:null,raffleSlots:X.RAFFLE79});
 assert.equal((html.match(/class="raffle79-field"/g)||[]).length,10);assert.match(html,/Zakręć kołem/);
});
test('daily reset is midnight Warsaw even across daylight-saving transitions',()=>{
 for(const [now,next] of [['2026-12-21T14:00:00Z','2026-12-21T23:00:00Z'],['2026-07-01T14:00:00Z','2026-07-01T22:00:00Z'],['2026-03-29T00:00:00Z','2026-03-29T22:00:00Z'],['2026-10-25T00:00:00Z','2026-10-25T23:00:00Z']])assert.equal(X.raffleNext79(Date.parse(now),X48.dayKey),Date.parse(next));
 assert.equal(R.raffle79Time(3661000),'01:01:01');assert.equal(R.raffle79Time(-1),'00:00:00');
});
test('wheel supports legacy draws and actual awarded details',()=>{
 assert.equal(R.raffle79Slot(X.RAFFLE79,{prize:5000}),5);
 assert.equal(R.raffle79Slot(X.RAFFLE79,{prize:0}),3);
 const reward={slot:6,kind:'collectible',detail:'Pilot bez baterii'};
 assert.equal(R.raffle79Slot(X.RAFFLE79,{prize:0,reward79:reward}),6);
 assert.match(R.raffle79Message({prize:0,reward79:reward}),/Pilot bez baterii/);
});
test('server grants each reward once, records exact slot and prevents duplicate draws',async()=>{
 const {install}=require('./expansion-56-routes.cjs'),routes={};
 const app={get(){},post(path,...hs){routes[path]=hs.at(-1)}};
 let p,record,events;
 const db={async query(sql,a){
  if(sql.startsWith('INSERT INTO raffle56')){if(record)return {rowCount:0,rows:[]};record={prize:a[2],reward79:JSON.parse(a[3])};return {rowCount:1,rows:[record]}}
  if(sql.startsWith('UPDATE players SET cash=')){p.cash=a[0];p.cash_grosze=a[1]}
  else if(sql.startsWith('UPDATE players SET energy='))p.energy+=a[0];
  else if(sql.startsWith('UPDATE players SET premium81_balance='))p.premium81_balance+=a[0];
  else if(sql.startsWith('INSERT INTO premium82_ledger')){events.push(a);return {rowCount:1,rows:[]}}
  else if(sql.startsWith('UPDATE players SET cans='))p.cans+=a[0];
  else if(sql.startsWith('UPDATE players SET supplies='))p.supplies=JSON.parse(a[0]);
  else if(sql.startsWith('UPDATE players SET collectibles=')){p.collectibles=JSON.parse(a[0]);p.last_find=a[1]}
  else if(sql.startsWith('INSERT INTO game_events')){events.push(a);return {rowCount:1,rows:[]}}
  else throw Error(sql);
  return {rowCount:1,rows:[p]};
 }};
 install({app,auth(){},withPlayer:async(req,res,fn)=>fn(db,p),GameError:Error,publicPlayer:p=>({...p,powerMax:500}),wallet:p=>p.cash*100+p.cash_grosze,X48});
 const real=X.raffleDraw79;
 try{
  for(const slot of X.RAFFLE79){
   p={id:1,cash:10,cash_grosze:0,energy:480,premium81_balance:0,cans:12,supplies:{},collectibles:{}};record=null;events=[];X.raffleDraw79=()=>({...slot});
   const result=await routes['/api/56/raffle']({body:{}},{});
   assert.equal(result.raffle.reward79.slot,slot.slot);
   assert.equal(record.reward79.slot,slot.slot);
   if(slot.kind==='cash')assert.equal(p.cash*100+p.cash_grosze,1000+slot.amount);
   if(slot.kind==='energy')assert.equal(p.energy,500);
   if(slot.kind==='premium'){assert.equal(slot.weight,5);assert.equal(p.premium81_balance,100);assert.equal(events.length,1);}
   if(slot.kind==='cans')assert.equal(p.cans,37);
   if(slot.kind==='collectible'){assert.equal(Object.values(p.collectibles)[0],1);assert.equal(events.length,1);}
   if(slot.kind==='supplies')assert.deepEqual(p.supplies,{roll:2,bread:1});
   const before=JSON.stringify(p);
   await assert.rejects(routes['/api/56/raffle']({body:{}},{}),/wykorzystane/);
   assert.equal(JSON.stringify(p),before);
  }
 }finally{X.raffleDraw79=real}
});
