const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHmac}=require('node:crypto');
const P=require('./premium81.cjs');
const order={id:"ab123456-1234-1234-1234-123456789012",player_id:42,package_id:"small",capsules:100,price_cents:599,currency:"pln",status:"pending",stripe_session:"cs_live_test",stripe_intent:null};
const session={id:order.stripe_session,livemode:true,mode:"payment",status:"complete",payment_status:"paid",currency:"pln",amount_total:599,client_reference_id:order.id,metadata:{mg_order:order.id,mg_package:"small",mg_player:"42"},payment_intent:"pi_test"};
function mockDb(){
 const row={...order};let balance=0;
 const c={release(){},async query(sql,params){
  if(sql.startsWith("SELECT * FROM premium81_orders"))return{rows:[row]};
  if(sql.startsWith("UPDATE players SET premium81_balance=premium81_balance+")){balance+=params[0];return{rowCount:1}}
  if(sql.startsWith("UPDATE players SET premium81_balance=GREATEST")){balance=Math.max(0,balance-params[0]);return{rowCount:1}}
  if(sql.startsWith("UPDATE premium81_orders SET status='paid'")){row.status='paid';row.stripe_intent=params[1]}
  if(sql.startsWith("UPDATE premium81_orders SET status='refunded'")){row.status='refunded';row.stripe_intent=params[1]}
  return{rows:[],rowCount:1};
 }};
 return{connect:async()=>c,get balance(){return balance},row};
}
test('premium checkout off without explicit live configuration; test key cannot credit live wallet',()=>{
 assert(!P.enabled({}));assert(!P.enabled({PREMIUM81_LIVE:"1",STRIPE_SECRET_KEY:"sk_test_a",STRIPE_WEBHOOK_SECRET:"whsec_a"}));
 assert(P.enabled({PREMIUM81_LIVE:"1",STRIPE_SECRET_KEY:"sk_live_a",STRIPE_WEBHOOK_SECRET:"whsec_a"}));
});
test('checkout uses fixed price/PLN and BLIK/card, no subscriptions',()=>{
 const p=P.checkoutParams(order);
 assert.equal(p.get('mode'),'payment');assert.equal(p.get('line_items[0][price_data][unit_amount]'),'599');
 assert.equal(p.get('payment_method_types[0]'),'blik');assert.equal(p.get('payment_method_types[1]'),'card');
 assert.equal(p.get('line_items[0][price_data][currency]'),'pln');assert.equal(p.get('metadata[mg_order]'),order.id);
 assert.equal(P.packageById('unknown'),undefined);
});
test('webhook verifies raw signed body, rejects tampering and stale timestamps',()=>{
 const t=1700000000,raw=Buffer.from('{"id":"evt_1"}'),key='whsec_test';
 const sig=createHmac('sha256',key).update(t+'.').update(raw).digest('hex');
 const header='t='+t+',v1='+sig;
 assert(P.signatureValid(raw,header,key,t*1000));
 assert(!P.signatureValid(Buffer.from('{}'),header,key,t*1000));
 assert(!P.signatureValid(raw,header,key,(t+301)*1000));
 assert(!P.signatureValid(raw,'t='+t+',v1=deadbeef',key,t*1000));
});
test('rejects unpaid, fake/test, wrong player, package, price, currency, or session',()=>{
 assert(P.matches(order,session));
 for(const patch of [{payment_status:'unpaid'},{livemode:false},{amount_total:1},{currency:'eur'},{id:'cs_live_other'},{metadata:{...session.metadata,mg_player:'77'}},{metadata:{...session.metadata,mg_package:'xl'}}])assert(!P.matches(order,{...session,...patch}));
});
test('credit and duplicate webhook are idempotent, wrong price cannot credit',async()=>{
 const db=mockDb();assert.equal(await P.credit(db,{...session,amount_total:1}),'mismatch');assert.equal(db.balance,0);
 assert.equal(await P.credit(db,session),'credited');assert.equal(await P.credit(db,session),'duplicate');assert.equal(db.balance,100);
});
const charge={livemode:true,refunded:true,amount:599,amount_refunded:599,currency:'pln',payment_intent:'pi_test',metadata:{mg_order:order.id}};
test('full refund removes granted currency only once',async()=>{
 const db=mockDb();await P.credit(db,session);assert.equal(await P.refund(db,charge),'refunded');assert.equal(await P.refund(db,charge),'ignored');assert.equal(db.balance,0);assert.equal(await P.credit(db,session),'duplicate');
});
test('refund arriving before completion blocks later credit',async()=>{
 const db=mockDb();assert.equal(await P.refund(db,charge),'refunded');assert.equal(await P.credit(db,session),'duplicate');assert.equal(db.balance,0);
});
