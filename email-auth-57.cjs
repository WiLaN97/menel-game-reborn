"use strict";
const M=require("./mailer-57.cjs");
const USER=/^[a-zA-Z0-9_]{3,20}$/;
const validPassword=s=>typeof s==="string"&&s.length>=8&&Buffer.byteLength(s)<=72;
const CONFIRMATION="Jeśli adres oczekuje na aktywację, wiadomość została wysłana. Sprawdź również folder spam.";
const fail=(res,status,error)=>res.status(status).json({error});
async function migrate(pool){
 await pool.query(`
 ALTER TABLE players ADD COLUMN IF NOT EXISTS email_auth57 TEXT;
 ALTER TABLE players ADD COLUMN IF NOT EXISTS email_verified57 TIMESTAMPTZ;
 CREATE UNIQUE INDEX IF NOT EXISTS player_email57_unique ON players(email_auth57) WHERE email_auth57 IS NOT NULL;
 CREATE TABLE IF NOT EXISTS pending_registration57 (
  email TEXT PRIMARY KEY, username VARCHAR(20) NOT NULL, password_hash TEXT NOT NULL, referral BIGINT,
  token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), sends INTEGER NOT NULL DEFAULT 1
 );
 CREATE INDEX IF NOT EXISTS pending_registration57_expiry ON pending_registration57(expires_at);
 CREATE TABLE IF NOT EXISTS pending_email57 (
  player_id BIGINT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  email TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 `);
}
function install({app,pool,auth,bcrypt,rateLimit,STARTER_PACK,mailer=M.createMailer()}){
 const limited=rateLimit({windowMs:15*60000,limit:8,standardHeaders:true,legacyHeaders:false});
 const loginLimited=rateLimit({windowMs:15*60000,limit:30,standardHeaders:true,legacyHeaders:false});
 const unavailable=res=>fail(res,503,"Wysyłka poczty jest chwilowo niedostępna. Spróbuj ponownie później.");
 const dbError=(res,e)=>{console.error("email57 database error",e.code||e.name||"error");return fail(res,500,"Wystąpił błąd. Spróbuj ponownie.")};
 const send=async(email,token,kind)=>{try{await mailer.send(email,token,kind);return true}catch(e){console.error("email57 send failed",e.code||e.name||"error");return false}};
 app.post("/api/register",limited,async(req,res)=>{
  const {username,password,email,ref}=req.body||{},name=typeof username==="string"?username.trim():"",address=M.normalizeEmail(email);
  if(!USER.test(name))return fail(res,400,"Nazwa menela: 3–20 znaków, litery, cyfry i _.");
  if(!validPassword(password))return fail(res,400,"Hasło musi mieć co najmniej 8 znaków i maksymalnie 72 bajty.");
  if(!address)return fail(res,400,"Podaj poprawny adres e-mail.");
  if(!mailer.configured())return unavailable(res);
  let c;try{
   c=await pool.connect();await c.query("BEGIN");
   await c.query("DELETE FROM pending_registration57 WHERE expires_at<=NOW()");
   if((await c.query("SELECT id FROM players WHERE username=$1 OR login_name=$1",[name])).rowCount){await c.query("ROLLBACK");return fail(res,409,"Ta nazwa menela jest już zajęta.")}
   if((await c.query("SELECT id FROM players WHERE email_auth57=$1",[address])).rowCount){await c.query("ROLLBACK");return res.status(202).json({pending:true,message:CONFIRMATION})}
   const existing=(await c.query("SELECT email FROM pending_registration57 WHERE email=$1",[address])).rowCount;
   if(existing){await c.query("ROLLBACK");return res.status(202).json({pending:true,message:"Jeśli adres oczekuje na aktywację, użyj opcji „Wyślij link ponownie”."})}
   const hash=await bcrypt.hash(password,12),raw=M.token();
   const referred=/^\d{1,15}$/.test(String(ref||""))?(await c.query("SELECT id FROM players WHERE id=$1",[ref])).rows[0]?.id||null:null;
   const inserted=await c.query("INSERT INTO pending_registration57(email,username,password_hash,referral,token_hash,expires_at) VALUES($1,$2,$3,$4,$5,NOW()+INTERVAL '24 hours') ON CONFLICT(email) DO NOTHING RETURNING email",[address,name,hash,referred,M.tokenHash(raw)]);
   if(!inserted.rowCount){await c.query("ROLLBACK");return res.status(202).json({pending:true,message:CONFIRMATION})}
   if(!await send(address,raw,"register")){await c.query("ROLLBACK");return unavailable(res)}
   await c.query("COMMIT");res.status(202).json({pending:true,message:"Wysłaliśmy link aktywacyjny. Potwierdź e-mail w ciągu 24 godzin i zaloguj się."});
  }catch(e){if(c)await c.query("ROLLBACK").catch(()=>{});return dbError(res,e)}finally{c?.release()}
 });
 app.post("/api/email/resend",limited,async(req,res)=>{
  const address=M.normalizeEmail(req.body?.email);if(!address)return fail(res,400,"Podaj poprawny adres e-mail.");if(!mailer.configured())return unavailable(res);
  let c;try{
   c=await pool.connect();await c.query("BEGIN");const row=(await c.query("SELECT * FROM pending_registration57 WHERE email=$1 AND expires_at>NOW() FOR UPDATE",[address])).rows[0];
   if(!row||Date.now()-Date.parse(row.sent_at)<60000||row.sends>=5){await c.query("ROLLBACK");return res.status(202).json({message:CONFIRMATION})}
   const raw=M.token();
   await c.query("UPDATE pending_registration57 SET token_hash=$1,sent_at=NOW(),sends=sends+1,expires_at=NOW()+INTERVAL '24 hours' WHERE email=$2",[M.tokenHash(raw),address]);
   if(!await send(address,raw,"register")){await c.query("ROLLBACK");return unavailable(res)}
   await c.query("COMMIT");res.status(202).json({message:CONFIRMATION});
  }catch(e){if(c)await c.query("ROLLBACK").catch(()=>{});return dbError(res,e)}finally{c?.release()}
 });
 app.post("/api/email/confirm",limited,async(req,res)=>{
  const {token,password}=req.body||{};
  if(!M.validToken(token)||typeof password!=="string"||!password||password.length>100)return fail(res,400,"Nieprawidłowy link lub hasło.");
  let c;try{
   c=await pool.connect();await c.query("BEGIN");const hash=M.tokenHash(token);
   const p=(await c.query("SELECT * FROM pending_registration57 WHERE token_hash=$1 AND expires_at>NOW() FOR UPDATE",[hash])).rows[0];
   if(p){
    if(!await bcrypt.compare(password,p.password_hash)){await c.query("ROLLBACK");return fail(res,400,"Nieprawidłowe hasło rejestracji.")}
    await c.query("INSERT INTO players(username,login_name,password_hash,cash,supplies,referred56,email_auth57,email_verified57,email56) VALUES($1,$1,$2,$3,$4,$5,$6,NOW(),$6)",[p.username,p.password_hash,STARTER_PACK.cash,JSON.stringify(STARTER_PACK.supplies),p.referral,p.email]);
    await c.query("DELETE FROM pending_registration57 WHERE email=$1",[p.email]);await c.query("COMMIT");return res.json({ok:true,message:"Konto aktywne! Możesz zalogować się e-mailem lub nazwą menela."});
   }
   const link=(await c.query("SELECT * FROM pending_email57 WHERE token_hash=$1 AND expires_at>NOW() FOR UPDATE",[hash])).rows[0];
   if(!link){await c.query("ROLLBACK");return fail(res,400,"Link wygasł lub został już wykorzystany.")}
   const owner=(await c.query("SELECT password_hash FROM players WHERE id=$1 FOR UPDATE",[link.player_id])).rows[0];
   if(!owner||!await bcrypt.compare(password,owner.password_hash)){await c.query("ROLLBACK");return fail(res,400,"Nieprawidłowe hasło konta.")}
   await c.query("UPDATE players SET email_auth57=$1,email_verified57=NOW(),email56=$1 WHERE id=$2",[link.email,link.player_id]);
   await c.query("DELETE FROM pending_email57 WHERE player_id=$1",[link.player_id]);await c.query("COMMIT");return res.json({ok:true,message:"Adres e-mail potwierdzony. Możesz nim logować się do gry."});
  }catch(e){if(c)await c.query("ROLLBACK").catch(()=>{});if(e.code==="23505")return fail(res,409,"Nazwa lub e-mail są już zajęte. Zarejestruj się ponownie z innymi danymi.");return dbError(res,e)}finally{c?.release()}
 });
 app.get("/api/email/status",auth,async(req,res)=>{
  try{const p=(await pool.query("SELECT email_auth57,email_verified57 FROM players WHERE id=$1",[req.session.playerId])).rows[0];if(!p)return fail(res,401,"Zaloguj się.");res.json({email:p.email_auth57||"",verified:!!p.email_verified57,configured:mailer.configured()})}catch(e){return dbError(res,e)}
 });
 app.post("/api/email/link",auth,limited,async(req,res)=>{
  const address=M.normalizeEmail(req.body?.email),password=req.body?.password;if(!address||typeof password!=="string"||password.length>100)return fail(res,400,"Podaj e-mail i aktualne hasło.");if(!mailer.configured())return unavailable(res);
  let c;try{
   c=await pool.connect();await c.query("BEGIN");
   const p=(await c.query("SELECT password_hash,email_auth57 FROM players WHERE id=$1 FOR UPDATE",[req.session.playerId])).rows[0];
   if(!p||!await bcrypt.compare(password,p.password_hash)){await c.query("ROLLBACK");return fail(res,400,"Nieprawidłowe hasło.")}
   if(p.email_auth57===address){await c.query("ROLLBACK");return fail(res,400,"Ten adres jest już potwierdzony.")}
   if((await c.query("SELECT id FROM players WHERE email_auth57=$1",[address])).rowCount){await c.query("ROLLBACK");return fail(res,409,"Nie można powiązać tego adresu.")}
   const row=(await c.query("SELECT sent_at FROM pending_email57 WHERE player_id=$1",[req.session.playerId])).rows[0];
   if(row&&Date.now()-Date.parse(row.sent_at)<60000){await c.query("ROLLBACK");return fail(res,429,"Poczekaj minutę przed ponowną wysyłką.")}
   const raw=M.token();await c.query("INSERT INTO pending_email57(player_id,email,token_hash,expires_at) VALUES($1,$2,$3,NOW()+INTERVAL '24 hours') ON CONFLICT(player_id) DO UPDATE SET email=EXCLUDED.email,token_hash=EXCLUDED.token_hash,expires_at=EXCLUDED.expires_at,sent_at=NOW()",[req.session.playerId,address,M.tokenHash(raw)]);
   if(!await send(address,raw,"link")){await c.query("ROLLBACK");return unavailable(res)}
   await c.query("COMMIT");res.json({message:"Wysłano link. Aktualny adres pozostaje bez zmian do potwierdzenia nowego."});
  }catch(e){if(c)await c.query("ROLLBACK").catch(()=>{});return dbError(res,e)}finally{c?.release()}
 });
 app.post("/api/login",loginLimited,async(req,res)=>{
  const login=typeof req.body?.username==="string"?req.body.username.trim():"",password=req.body?.password;
  if(!login||login.length>254||typeof password!=="string"||password.length>100)return fail(res,401,"Nieprawidłowy login lub hasło.");
  try{
   const email=M.normalizeEmail(login);
   const p=(await pool.query(email?"SELECT * FROM players WHERE email_auth57=$1 AND email_verified57 IS NOT NULL":"SELECT * FROM players WHERE login_name=$1",[email||login])).rows[0];
   if(!p||!await bcrypt.compare(password,p.password_hash))return fail(res,401,"Nieprawidłowy login lub hasło. Nowe konto wymaga potwierdzenia e-maila.");
   if(Date.parse(p.banned65_until)>Date.now())return fail(res,403,"Konto zablokowane przez administrację.");
   await new Promise((resolve,reject)=>req.session.regenerate(err=>err?reject(err):resolve()));
   req.session.playerId=p.id;res.json({ok:true});
  }catch(e){return dbError(res,e)}
 });
 return {configured:mailer.configured};
}
module.exports={migrate,install,validPassword};
