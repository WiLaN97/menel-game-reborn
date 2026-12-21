"use strict";
const {randomUUID,createHmac,timingSafeEqual}=require("node:crypto");
const PACKAGES=Object.freeze([
  {id:"small",amount:100,price:599},
  {id:"medium",amount:300,price:1499},
  {id:"large",amount:650,price:2999},
  {id:"xl",amount:1400,price:5999}
].map(Object.freeze));
const BASE="https://menel-game-reborn.onrender.com";
const packageById=id=>PACKAGES.find(x=>x.id===id);
function enabled(env=process.env){
  return env.PREMIUM81_LIVE==="1" && /^sk_live_[A-Za-z0-9_]+$/.test(env.STRIPE_SECRET_KEY||"") && /^whsec_[A-Za-z0-9_]+$/.test(env.STRIPE_WEBHOOK_SECRET||"");
}
async function migrate(pool){
  await pool.query(`
    ALTER TABLE players ADD COLUMN IF NOT EXISTS premium81_balance BIGINT NOT NULL DEFAULT 0 CHECK(premium81_balance>=0);
    CREATE TABLE IF NOT EXISTS premium81_orders (
      id UUID PRIMARY KEY, player_id BIGINT REFERENCES players(id) ON DELETE SET NULL,
      package_id TEXT NOT NULL, capsules INTEGER NOT NULL CHECK(capsules>0),
      price_cents INTEGER NOT NULL CHECK(price_cents>0), currency TEXT NOT NULL DEFAULT 'pln',
      stripe_session TEXT UNIQUE, stripe_intent TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid','refunded','failed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), credited_at TIMESTAMPTZ, refunded_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS premium81_player_time ON premium81_orders(player_id,created_at DESC);
  `);
}
function signatureValid(raw,header,secret,now=Date.now()){
  if(!Buffer.isBuffer(raw)||typeof header!=="string"||!secret)return false;
  const pairs=header.split(",").map(x=>x.trim().split("="));
  const times=pairs.filter(([k])=>k==="t");
  if(times.length!==1||!/^\d+$/.test(times[0][1]||""))return false;
  const t=Number(times[0][1]); if(!Number.isSafeInteger(t)||Math.abs(now/1000-t)>300)return false;
  const expected=createHmac("sha256",secret).update(String(t)+".").update(raw).digest();
  return pairs.some(([k,v])=>k==="v1"&&/^[a-f0-9]{64}$/i.test(v||"")&&timingSafeEqual(expected,Buffer.from(v,"hex")));
}
function checkoutParams(order,base=BASE){
  const p=new URLSearchParams({
    mode:"payment",success_url:base+"/?premium=return",cancel_url:base+"/?premium=cancel",
    "payment_method_types[0]":"blik","payment_method_types[1]":"card",
    "line_items[0][price_data][currency]":"pln","line_items[0][price_data][product_data][name]":order.capsules+" Złotych Kapsli (Menel Game)",
    "line_items[0][price_data][unit_amount]":String(order.price_cents),"line_items[0][quantity]":"1",
    client_reference_id:String(order.id),"metadata[mg_order]":String(order.id),
    "metadata[mg_package]":order.package_id,"metadata[mg_player]":String(order.player_id),
    "payment_intent_data[metadata][mg_order]":String(order.id),locale:"pl"
  });
  return p;
}
async function stripe(path,{method="GET",body,key}={}){
  const headers={Authorization:"Bearer "+process.env.STRIPE_SECRET_KEY};
  if(body)headers["Content-Type"]="application/x-www-form-urlencoded";
  if(key)headers["Idempotency-Key"]=key;
  const res=await fetch("https://api.stripe.com/v1/"+path,{method,headers,body,signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error("Stripe API "+res.status);
  return res.json();
}
function matches(order,s){
  return !!order&&!!s&&s.livemode===true&&s.mode==="payment"&&s.status==="complete"&&s.payment_status==="paid"&&
    s.currency===order.currency&&s.amount_total===order.price_cents&&s.client_reference_id===order.id&&s.metadata?.mg_order===order.id&&
    s.metadata?.mg_package===order.package_id&&s.metadata?.mg_player===String(order.player_id)&&s.id===order.stripe_session&&
    typeof s.payment_intent==="string"&&/^pi_/.test(s.payment_intent);
}
async function credit(pool,s){
  const id=s.metadata?.mg_order;
  if(typeof id!=="string"||!/^[a-f0-9-]{36}$/i.test(id))return "ignored";
  const c=await pool.connect();
  try{
    await c.query("BEGIN");
    const q=await c.query("SELECT * FROM premium81_orders WHERE id=$1 FOR UPDATE",[id]);
    const o=q.rows[0]; if(!o){await c.query("COMMIT");return "ignored";}
    if(!matches(o,s)){await c.query("ROLLBACK");return "mismatch";}
    if(o.status==="paid"||o.status==="refunded"){await c.query("COMMIT");return "duplicate";}
    if(o.status!=="pending"||!o.player_id){await c.query("ROLLBACK");return "mismatch";}
    const update=await c.query("UPDATE players SET premium81_balance=premium81_balance+$1 WHERE id=$2",[o.capsules,o.player_id]);
    if(update.rowCount!==1)throw Error("Payment recipient not found");
    await c.query("UPDATE premium81_orders SET status='paid', stripe_intent=$2, credited_at=NOW() WHERE id=$1",[o.id,s.payment_intent]);
    await c.query("COMMIT");return "credited";
  }catch(e){await c.query("ROLLBACK");throw e}finally{c.release()}
}
// Refund support for complete refunds; partial refunds and disputes require
// review in the Stripe dashboard before any live launch. No spending yet.
async function refund(pool,charge){
  if(charge.livemode!==true||charge.refunded!==true||charge.amount_refunded!==charge.amount||typeof charge.payment_intent!=="string")return "ignored";
  const c=await pool.connect();
  try{
    await c.query("BEGIN");
    const meta=charge.metadata?.mg_order;
    const validMeta=typeof meta==="string"&&/^[a-f0-9-]{36}$/i.test(meta)?meta:null;
    const o=(await c.query("SELECT * FROM premium81_orders WHERE stripe_intent=$1 OR (stripe_intent IS NULL AND id=$2::uuid) FOR UPDATE",[charge.payment_intent,validMeta])).rows[0];
    if(!o||!["pending","paid"].includes(o.status)||charge.currency!==o.currency||charge.amount!==o.price_cents){await c.query("COMMIT");return "ignored";}
    if(o.status==="paid")await c.query("UPDATE players SET premium81_balance=GREATEST(0,premium81_balance-$1) WHERE id=$2",[o.capsules,o.player_id]);
    await c.query("UPDATE premium81_orders SET status='refunded',stripe_intent=$2,refunded_at=NOW() WHERE id=$1",[o.id,charge.payment_intent]);
    await c.query("COMMIT");return "refunded";
  }catch(e){await c.query("ROLLBACK");throw e}finally{c.release()}
}
function attachWebhook(app,express,pool){
  app.post("/api/premium81/webhook",express.json({type:"application/json",limit:"128kb",verify:(req,_res,buf)=>{req.premiumRaw=Buffer.from(buf)}}),async(req,res)=>{
    // Continue accepting signed live webhooks when the storefront is switched off.
    if(!/^sk_live_/.test(process.env.STRIPE_SECRET_KEY||"")||!process.env.STRIPE_WEBHOOK_SECRET)return res.status(503).json({error:"Płatności niedostępne"});
    if(!signatureValid(req.premiumRaw,req.headers["stripe-signature"],process.env.STRIPE_WEBHOOK_SECRET))return res.status(400).json({error:"Niepoprawny podpis"});
    const e=req.body,object=e?.data?.object;
    if(e?.livemode!==true||!object)return res.json({ok:true});
    try{
      if(["checkout.session.completed","checkout.session.async_payment_succeeded"].includes(e.type)&&/^cs_live_[A-Za-z0-9]+$/.test(object.id||"")&&object.metadata?.mg_order){
        const s=await stripe("checkout/sessions/"+encodeURIComponent(object.id));
        if(s.payment_status==="paid"){const result=await credit(pool,s);if(result==="mismatch")throw Error("Premium order mismatch");}
      }else if(e.type==="charge.refunded"&&/^ch_[A-Za-z0-9]+$/.test(object.id||"")){
        await refund(pool,await stripe("charges/"+encodeURIComponent(object.id)));
      }
      res.json({ok:true});
    }catch(err){console.error("Premium webhook:",err.message);res.status(500).json({error:"Błąd przetwarzania"});}
  });
}
function attachRoutes(app,pool,auth){
  app.get("/api/premium81",auth,async(req,res)=>{
    try{
      const id=req.session.playerId;
      const p=(await pool.query("SELECT premium81_balance FROM players WHERE id=$1",[id])).rows[0];
      if(!p)return res.status(401).json({error:"Zaloguj się ponownie."});
      const orders=(await pool.query("SELECT package_id,capsules,price_cents,status,created_at FROM premium81_orders WHERE player_id=$1 ORDER BY created_at DESC LIMIT 20",[id])).rows;
      res.set("Cache-Control","no-store").json({balance:Number(p.premium81_balance),enabled:enabled(),packages:PACKAGES,orders});
    }catch(e){console.error("Premium wallet:",e.message);res.status(500).json({error:"Nie udało się odczytać portfela."});}
  });
  app.post("/api/premium81/checkout",auth,async(req,res)=>{
    if(!enabled())return res.status(503).json({error:"Zakup Złotych Kapsli nie jest jeszcze dostępny."});
    if(req.headers.origin!==BASE)return res.status(403).json({error:"Niedozwolone źródło żądania."});
    const p=packageById(req.body?.packageId);if(!p)return res.status(400).json({error:"Nieznany pakiet."});
    const id=req.session.playerId,order={id:randomUUID(),player_id:id,package_id:p.id,capsules:p.amount,price_cents:p.price};
    try{
      // Prices and credit amounts always come from the server, never the browser.
      await pool.query("INSERT INTO premium81_orders(id,player_id,package_id,capsules,price_cents) VALUES($1,$2,$3,$4,$5)",[order.id,id,p.id,p.amount,p.price]);
      const s=await stripe("checkout/sessions",{method:"POST",body:checkoutParams(order),key:"mg81-"+order.id});
      const url=new URL(s.url);
      if(url.origin!=="https://checkout.stripe.com"||!/^cs_live_[A-Za-z0-9]+$/.test(s.id||""))throw Error("Invalid checkout response");
      await pool.query("UPDATE premium81_orders SET stripe_session=$2 WHERE id=$1",[order.id,s.id]);
      res.json({url:url.href});
    }catch(e){console.error("Premium checkout:",e.message);res.status(502).json({error:"Nie udało się otworzyć płatności. Nie ponawiaj opłaconej transakcji."});}
  });
}
module.exports={PACKAGES,packageById,enabled,migrate,signatureValid,checkoutParams,matches,credit,refund,attachWebhook,attachRoutes};
