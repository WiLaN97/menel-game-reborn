"use strict";
const {randomBytes,createHash}=require("node:crypto");
const EMAIL=/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;
function normalizeEmail(value){
 if(typeof value!=="string")return null;
 const s=value.trim().toLowerCase();
 if(s.length>254||!EMAIL.test(s))return null;
 const [local,domain]=s.split("@");
 if(local.length>64||local.startsWith(".")||local.endsWith(".")||local.includes("..")||domain.split(".").some(x=>x.length>63))return null;
 return s;
}
const token=()=>randomBytes(32).toString("base64url");
const validToken=t=>typeof t==="string"&&/^[A-Za-z0-9_-]{43}$/.test(t);
const tokenHash=t=>createHash("sha256").update(t).digest("hex");
function publicOrigin(env){
 try{const u=new URL(env.APP_PUBLIC_URL||env.RENDER_EXTERNAL_URL||"");if(u.protocol!=="https:"||u.username||u.password||u.search||u.hash||u.pathname!=="/")return null;return u.origin}catch{return null}
}
function config(env=process.env){
 const provider=env.MAIL_PROVIDER||"",origin=publicOrigin(env),from=normalizeEmail(env.MAIL_FROM||env.SMTP_USER||env.GMAIL_USER);
 if(!origin)return null;
 if(provider==="google-script"&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(env.GOOGLE_MAIL_URL||"")&&typeof env.GOOGLE_MAIL_SECRET==="string"&&env.GOOGLE_MAIL_SECRET.length>=48)return {provider,origin,from:null};
 if(!from)return null;
 if(provider==="brevo"&&env.BREVO_API_KEY)return {provider,origin,from};
 if(provider==="resend"&&env.RESEND_API_KEY)return {provider,origin,from};
 if(provider==="gmail-api"&&env.GMAIL_CLIENT_ID&&env.GMAIL_CLIENT_SECRET&&env.GMAIL_REFRESH_TOKEN&&normalizeEmail(env.GMAIL_USER)===from)return {provider,origin,from};
 if(provider==="smtp"&&env.SMTP_HOST&&env.SMTP_USER&&env.SMTP_PASS&&[465,587,2525].includes(Number(env.SMTP_PORT)))return {provider,origin,from};
 return null;
}
function makeMessage(cfg,to,rawToken,kind){
 if(!normalizeEmail(to)||!validToken(rawToken))throw Error("Invalid message");
 const url=cfg.origin+"/#activate="+rawToken;
 const subject=kind==="link"?"Potwierdź adres e-mail – Menel Game":"Aktywuj konto – Menel Game";
 const text=(kind==="link"?"Potwierdź nowy adres e-mail swojego konta.":"Dziękujemy za rejestrację w Menel Game Szczecin Edition.")+"\n\n"+url+"\n\nNa stronie potwierdź swoje hasło. Link jest jednorazowy i ważny przez 24 godziny.\nJeśli to nie Ty, zignoruj tę wiadomość.\n\nMenel Game Szczecin Edition";
 return {subject,text,url};
}
async function requestJson(fetcher,url,opts,provider){
 const response=await fetcher(url,{...opts,signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error(provider+" HTTP "+response.status);
 return response.json();
}
function createMailer(env=process.env,fetcher=globalThis.fetch,loadSmtp=()=>require("nodemailer")){
 let transporter,accessCache=null;
 async function send(to,rawToken,kind="register"){
  const cfg=config(env);if(!cfg)throw Error("Mail provider is not configured");
  to=normalizeEmail(to);const msg=makeMessage(cfg,to,rawToken,kind);
  if(cfg.provider==="google-script"){
   const result=await requestJson(fetcher,env.GOOGLE_MAIL_URL,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({secret:env.GOOGLE_MAIL_SECRET,email:to,token:rawToken,kind})},"google script");
   if(result?.ok!==true)throw Error("Google mail gateway rejected request");return result;
  }
  if(cfg.provider==="brevo"){
   return requestJson(fetcher,"https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":env.BREVO_API_KEY,"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({sender:{name:"Menel Game Szczecin Edition",email:cfg.from},to:[{email:to}],subject:msg.subject,textContent:msg.text})},"brevo");
  }
  if(cfg.provider==="resend"){
   return requestJson(fetcher,"https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:"Menel Game Szczecin Edition <"+cfg.from+">",to:[to],subject:msg.subject,text:msg.text})},"resend");
  }
  if(cfg.provider==="smtp"){
   const port=Number(env.SMTP_PORT);
   transporter??=loadSmtp().createTransport({host:env.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000});
   const result=await transporter.sendMail({from:{name:"Menel Game Szczecin Edition",address:cfg.from},to,subject:msg.subject,text:msg.text});
   if(!result.accepted?.length)throw Error("SMTP message was not accepted");return {accepted:true};
  }
  if(!accessCache||accessCache.expires<Date.now()+60000){
   const data=await requestJson(fetcher,"https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:env.GMAIL_CLIENT_ID,client_secret:env.GMAIL_CLIENT_SECRET,refresh_token:env.GMAIL_REFRESH_TOKEN,grant_type:"refresh_token"})},"gmail token");
   if(typeof data.access_token!=="string")throw Error("Invalid Gmail response");
   accessCache={token:data.access_token,expires:Date.now()+Number(data.expires_in||3600)*1000};
  }
  const mime=["From: Menel Game Szczecin Edition <"+cfg.from+">","To: "+to,"Subject: =?UTF-8?B?"+Buffer.from(msg.subject).toString("base64")+"?=","MIME-Version: 1.0","Content-Type: text/plain; charset=UTF-8","Content-Transfer-Encoding: base64","",Buffer.from(msg.text).toString("base64").match(/.{1,76}/g).join("\r\n")].join("\r\n");
  return requestJson(fetcher,"https://gmail.googleapis.com/gmail/v1/users/me/messages/send",{method:"POST",headers:{Authorization:"Bearer "+accessCache.token,"Content-Type":"application/json"},body:JSON.stringify({raw:Buffer.from(mime).toString("base64url")})},"gmail");
 }
 return {configured:()=>!!config(env),send};
}
module.exports={normalizeEmail,token,validToken,tokenHash,publicOrigin,config,makeMessage,createMailer};
