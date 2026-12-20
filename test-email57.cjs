const {test}=require("node:test"),assert=require("node:assert/strict");
const M=require("./mailer-57.cjs"),E=require("./email-auth-57.cjs");
test("normalize email, expiry token entropy, origin and password limits",()=>{
 assert.equal(M.normalizeEmail(" User.Name+tag@EXAMPLE.COM "),"user.name+tag@example.com");for(const v of ["x@y","a..b@x.pl","x\r\n@y.com","a@b-.com","a@x..com",null])assert.equal(M.normalizeEmail(v),null);
 const t=M.token();assert(M.validToken(t));assert.notEqual(t,M.token());assert.equal(M.tokenHash(t).length,64);assert(!M.validToken("123"));
 assert.equal(M.publicOrigin({APP_PUBLIC_URL:"https://game.example.com"}),"https://game.example.com");assert.equal(M.publicOrigin({APP_PUBLIC_URL:"http://game.example.com"}),null);
 assert(!E.validPassword("a".repeat(73)));assert(E.validPassword("12345678"));
});
test("mail provider receives activation link only via verified origin, uses HTTPS API",async()=>{
 const calls=[];const m=M.createMailer({MAIL_PROVIDER:"brevo",MAIL_FROM:"game@example.com",BREVO_API_KEY:"fake-key",APP_PUBLIC_URL:"https://game.example.com"},async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>({messageId:"fake-id"})}});
 const t=M.token();await m.send("player@example.com",t);
 assert.equal(calls[0].url,"https://api.brevo.com/v3/smtp/email");const body=JSON.parse(calls[0].options.body);
 assert.equal(body.to[0].email,"player@example.com");assert(body.textContent.includes("https://game.example.com/#activate="+t));assert.equal(calls[0].options.headers["api-key"],"fake-key");
 assert(!M.createMailer({}).configured());
 const bad=M.createMailer({MAIL_PROVIDER:"brevo",MAIL_FROM:"a@b.pl",BREVO_API_KEY:"fake",APP_PUBLIC_URL:"https://game.example.com"},async()=>({ok:false,status:401}));
 await assert.rejects(bad.send("x@y.pl",t),/HTTP 401/);
});
test("Gmail SMTP uses TLS, no secret in message and explicit accepted status",async()=>{
 let options,message;const m=M.createMailer({MAIL_PROVIDER:"smtp",MAIL_FROM:"g@gmail.com",SMTP_HOST:"smtp.gmail.com",SMTP_PORT:"465",SMTP_USER:"g@gmail.com",SMTP_PASS:"fake secret",APP_PUBLIC_URL:"https://game.example.com"},null,()=>({createTransport(o){options=o;return {async sendMail(v){message=v;return {accepted:[v.to]}}}}}));
 await m.send("player@example.com",M.token());assert.equal(options.secure,true);assert.equal(message.to,"player@example.com");assert(!JSON.stringify(message).includes("fake secret"));
});
function harness(){
 const routes={},pending=new Map(),players=[],sent=[];let tx=null,configured=true,sendFails=false;
 const rows=arr=>({rowCount:arr.length,rows:arr});
 const db={async query(sql,v=[]){
  if(sql==="BEGIN"){tx={pending:structuredClone(pending),players:structuredClone(players)};return rows([])}
  if(sql==="COMMIT"){tx=null;return rows([])}
  if(sql==="ROLLBACK"){if(tx){pending.clear();for(const [k,val] of tx.pending)pending.set(k,val);players.splice(0,players.length,...tx.players);tx=null}return rows([])}
  if(sql.startsWith("DELETE FROM pending_registration57 WHERE expires_at")){for(const [k,p] of pending)if(p.expires_at<=Date.now())pending.delete(k);return rows([])}
  if(sql.startsWith("SELECT id FROM players WHERE username="))return rows(players.filter(p=>p.username===v[0]||p.login_name===v[0]));
  if(sql.startsWith("SELECT id FROM players WHERE email_auth57="))return rows(players.filter(p=>p.email_auth57===v[0]));
  if(sql.startsWith("SELECT email FROM pending_registration57"))return rows(pending.has(v[0])?[pending.get(v[0])]:[]);
  if(sql.startsWith("INSERT INTO pending_registration57")){if(pending.has(v[0]))return rows([]);const p={email:v[0],username:v[1],password_hash:v[2],referral:v[3],token_hash:v[4],expires_at:Date.now()+86400000,sent_at:new Date(),sends:1};pending.set(v[0],p);return rows([p])}
  if(sql.startsWith("SELECT * FROM pending_registration57 WHERE token_hash"))return rows([...pending.values()].filter(p=>p.token_hash===v[0]&&p.expires_at>Date.now()));
  if(sql.startsWith("SELECT * FROM pending_registration57 WHERE email"))return rows([...pending.values()].filter(p=>p.email===v[0]&&p.expires_at>Date.now()));
  if(sql.startsWith("UPDATE pending_registration57 SET token_hash")){const p=pending.get(v[1]);p.token_hash=v[0];p.sent_at=new Date();p.sends++;return rows([])}
  if(sql.startsWith("INSERT INTO players")){if(players.some(p=>p.username===v[0]||p.email_auth57===v[5])){const err=Error("duplicate");err.code="23505";throw err}players.push({id:players.length+1,username:v[0],login_name:v[0],password_hash:v[1],email_auth57:v[5],email_verified57:new Date()});return rows([])}
  if(sql.startsWith("DELETE FROM pending_registration57 WHERE email")){pending.delete(v[0]);return rows([])}
  if(sql.startsWith("SELECT * FROM pending_email57"))return rows([]);
  if(sql.startsWith("SELECT * FROM players WHERE email_auth57"))return rows(players.filter(p=>p.email_auth57===v[0]&&p.email_verified57));
  if(sql.startsWith("SELECT * FROM players WHERE login_name"))return rows(players.filter(p=>p.login_name===v[0]));
  throw Error("Unexpected query: "+sql);
 },release(){}};
 const app={post(path,...h){routes[path]=h.at(-1)},get(){}};
 E.install({app,pool:{query:db.query,connect:async()=>db},auth(){},bcrypt:{hash:async p=>"hash:"+p,compare:async(p,h)=>"hash:"+p===h},rateLimit:()=>()=>{},STARTER_PACK:{cash:10,supplies:{}},mailer:{configured:()=>configured,send:async(email,token)=>{if(sendFails)throw Error("fake delivery fail");sent.push({email,token})}}});
 const call=async(path,body)=>{const req={body,session:{regenerate(cb){cb()}}},res={code:200,status(c){this.code=c;return this},json(b){this.body=b;return this}};await routes[path](req,res);return {...res,session:req.session}};
 return {call,pending,players,sent,setConfigured:v=>configured=v,setSendFailure:v=>sendFails=v};
}
test("new registration does not create player before verified token AND correct password; token is one-time",async()=>{
 const h=harness(),email="a@example.com",password="testpassword";
 const r=await h.call("/api/register",{username:"Menel",email,password});assert.equal(r.code,202);assert.equal(h.players.length,0);assert.equal(h.pending.size,1);assert(!r.session.playerId);
 const t=h.sent[0].token;assert.notEqual(h.pending.get(email).token_hash,t);
 assert.equal((await h.call("/api/login",{username:email,password})).code,401);
 assert.equal((await h.call("/api/email/confirm",{token:t,password:"wrong"})).code,400);
 assert.equal((await h.call("/api/email/confirm",{token:t,password})).code,200);assert.equal(h.players.length,1);assert.equal(h.pending.size,0);
 assert.equal((await h.call("/api/email/confirm",{token:t,password})).code,400);
 for(const username of [email.toUpperCase(),"Menel"]){const login=await h.call("/api/login",{username,password});assert.equal(login.code,200);assert.equal(login.session.playerId,1)}
});
test("resend rotates token, prevents repeated send and respects expiry",async()=>{
 const h=harness(),email="a@example.com",password="testpassword";await h.call("/api/register",{username:"Menel",email,password});
 const first=h.sent[0].token;await h.call("/api/email/resend",{email});assert.equal(h.sent.length,1);
 h.pending.get(email).sent_at=new Date(0);await h.call("/api/email/resend",{email});assert.equal(h.sent.length,2);
 assert.equal((await h.call("/api/email/confirm",{token:first,password})).code,400);
 h.pending.get(email).expires_at=Date.now()-1;assert.equal((await h.call("/api/email/confirm",{token:h.sent[1].token,password})).code,400);
});
test("failed delivery rolls back registration; unavailable provider cannot bypass verification",async()=>{
 const h=harness(),data={username:"Menel",email:"a@example.com",password:"testpassword"};
 h.setConfigured(false);assert.equal((await h.call("/api/register",data)).code,503);assert.equal(h.pending.size,0);
 h.setConfigured(true);h.setSendFailure(true);assert.equal((await h.call("/api/register",data)).code,503);assert.equal(h.pending.size,0);assert.equal(h.players.length,0);
 h.setSendFailure(false);assert.equal((await h.call("/api/register",data)).code,202);assert.equal(h.pending.size,1);
});
test("Google script gateway rejects an invalid response and sends only predefined data",async()=>{
 const secret="x".repeat(64),env={MAIL_PROVIDER:"google-script",GOOGLE_MAIL_URL:"https://script.google.com/macros/s/FAKE_TOKEN/exec",GOOGLE_MAIL_SECRET:secret,APP_PUBLIC_URL:"https://game.example.com"};const t=M.token();let captured;
 const m=M.createMailer(env,async(url,o)=>{captured=JSON.parse(o.body);return {ok:true,json:async()=>({ok:true})}});
 assert(m.configured());await m.send("player@example.com",t);
 assert.deepEqual(captured,{secret,email:"player@example.com",token:t,kind:"register"});
 const rejected=M.createMailer(env,async()=>({ok:true,json:async()=>({ok:false})}));
 await assert.rejects(rejected.send("player@example.com",t),/rejected/);
 assert(!M.createMailer({...env,GOOGLE_MAIL_URL:"https://example.com/exec"}).configured());
});
test("Apps Script accepts only valid secret/token and fixed game activation email",()=>{
 const vm=require("node:vm"),fs=require("node:fs"),messages=[],values=new Map([["MG_MAIL_SECRET","x".repeat(64)]]);
 const props={getProperty:k=>values.get(k),setProperty:(k,v)=>values.set(k,v),setProperties:o=>Object.entries(o).forEach(([k,v])=>values.set(k,v))};
 const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>props},MailApp:{getRemainingDailyQuota:()=>100,sendEmail:m=>messages.push(m)},LockService:{getScriptLock:()=>({tryLock:()=>true,hasLock:()=>true,releaseLock(){}})},ContentService:{MimeType:{JSON:"json"},createTextOutput:t=>({setMimeType(){return JSON.parse(t)}})},Utilities:{formatDate:()=>"2026-12-21"}});
 vm.runInContext(fs.readFileSync("google-mail/Code.gs","utf8"),ctx);
 const call=(o)=>{ctx.input={postData:{contents:JSON.stringify(o)}};return vm.runInContext("doPost(input)",ctx)};
 const token=M.token(),secret="x".repeat(64);assert.equal(call({secret:"wrong",email:"a@b.pl",token,kind:"register"}).ok,false);assert.equal(messages.length,0);
 assert.equal(call({secret,email:"a@b.pl",token,kind:"register",text:"evil arbitrary message",url:"https://evil.example/"}).ok,true);assert.equal(messages.length,1);assert(messages[0].body.includes("https://menel-game-reborn.onrender.com/#activate="+token));assert(!messages[0].body.includes("evil"));
 values.set("MG_MAIL_COUNT","80");assert.equal(call({secret,email:"a@b.pl",token,kind:"register"}).ok,false);assert.equal(messages.length,1);
});
