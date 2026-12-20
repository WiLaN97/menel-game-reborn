/*
 * Menel Game Szczecin Edition – activation mail gateway.
 * Deploy as a Web app, executing as the owner. Never share the secret.
 * Run setupOnce manually just once, then copy MG_MAIL_SECRET from Script properties.
 */
const GAME_ORIGIN = "https://menel-game-reborn.onrender.com";
function setupOnce() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("MG_MAIL_SECRET")) {
    props.setProperty("MG_MAIL_SECRET", Utilities.getUuid().replace(/-/g,"") + Utilities.getUuid().replace(/-/g,""));
  }
  // Request the mail-sending permission without sending a message.
  MailApp.getRemainingDailyQuota();
}
function reply_(ok) {
  return ContentService.createTextOutput(JSON.stringify({ok:ok})).setMimeType(ContentService.MimeType.JSON);
}
function equal_(a,b) {
  if(typeof a !== "string" || typeof b !== "string" || a.length !== b.length || b.length < 48) return false;
  let diff=0;
  for(let i=0;i<b.length;i++) diff |= a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
function doPost(e) {
  let lock;
  try {
    if(!e || !e.postData || e.postData.contents.length>2000) return reply_(false);
    const input=JSON.parse(e.postData.contents),props=PropertiesService.getScriptProperties();
    if(!equal_(input.secret,props.getProperty("MG_MAIL_SECRET"))) return reply_(false);
    const email=input.email,token=input.token,kind=input.kind;
    if(typeof email!=="string"||email.length>254||!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/.test(email)) return reply_(false);
    if(typeof token!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(token)||!["register","link"].includes(kind)) return reply_(false);
    lock=LockService.getScriptLock();if(!lock.tryLock(5000))return reply_(false);
    // App-specific daily ceiling leaves some quota for other account activities.
    const date=Utilities.formatDate(new Date(),"Etc/UTC","yyyy-MM-dd");
    let count=props.getProperty("MG_MAIL_DAY")===date?Number(props.getProperty("MG_MAIL_COUNT")||0):0;
    if(count>=80||MailApp.getRemainingDailyQuota()<1)return reply_(false);
    const subject=kind==="link"?"Potwierdź adres e-mail – Menel Game":"Aktywuj konto – Menel Game";
    const text=(kind==="link"?"Potwierdź adres e-mail swojego konta.":"Dziękujemy za rejestrację w Menel Game Szczecin Edition.")+
      "\n\n"+GAME_ORIGIN+"/#activate="+token+
      "\n\nNa stronie potwierdź hasło. Link jest jednorazowy i ważny przez 24 godziny. Jeśli to nie Ty, zignoruj wiadomość.";
    MailApp.sendEmail({to:email,subject:subject,body:text,name:"Menel Game Szczecin Edition"});
    props.setProperties({MG_MAIL_DAY:date,MG_MAIL_COUNT:String(count+1)});
    return reply_(true);
  } catch(err) {
    // Do not write recipients, access secrets or activation tokens to logs.
    return reply_(false);
  } finally { if(lock && lock.hasLock()) lock.releaseLock(); }
}
