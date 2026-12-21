"use strict";
let premiumBusy81=false, premiumData81=null;
const premiumRoot81=()=>document.getElementById("premiumPackages81");
function renderPremium81(d){
  document.getElementById("premiumWallet81").textContent=Number(d.balance||0).toLocaleString("pl-PL")+" ZK";
  document.getElementById("premiumBalance81").textContent=Number(d.balance||0).toLocaleString("pl-PL");
  premiumRoot81().innerHTML=(d.packages||[]).map(p=>'<article class="premium81-package"><img class="premium81-cap" src="https://upload.wikimedia.org/wikipedia/commons/b/b6/Cap_of_Klosterbier-Vertriebs_GmbH_-_Kloster_Scheyern_-_Kloster-Gold_hell.jpg" data-fallback82="/images/photos-v34/find-43.webp" alt="Złoty kapsel"><strong>'+esc(String(p.amount))+' ZK</strong><b>'+money(p.price)+'</b><button type="button" data-premium81="'+esc(p.id)+'" '+(!d.enabled||premiumBusy81?'disabled':'')+'>'+(d.enabled?'Przejdź do płatności':'Niedostępne')+'</button></article>').join("");
  const note=document.getElementById("premiumPayments81");
  note.textContent=d.enabled?"Płatność jednorazowa BLIK lub kartą na stronie Stripe. Kapsle pojawią się po potwierdzeniu płatności.":"Pakiety i ceny są wstępne. Płatności nie zostały jeszcze uruchomione.";
  const statuses={pending:"Oczekuje na płatność",paid:"Opłacono",refunded:"Zwrócono",failed:"Nieudana"};
  document.getElementById("premiumHistory81").innerHTML=(d.orders||[]).map(o=>'<div class="premium81-history-row"><span>'+esc(new Date(o.created_at).toLocaleString("pl-PL"))+'</span><b>'+esc(String(o.capsules))+' ZK · '+money(o.price_cents)+'</b><span>'+esc(statuses[o.status]||"—")+'</span></div>').join("")||"<p>Nie masz jeszcze zakupów.</p>";
}
async function loadPremium81(message){
  if(!player||premiumBusy81)return;
  premiumBusy81=true;premiumData81=null;
  const status=document.getElementById("premiumStatus81");premiumRoot81().textContent="";status.textContent="Wczytywanie portfela…";
  const owner=player.id;
  try{const d=await api("/api/premium81");if(player?.id!==owner)return;premiumData81=d;premiumBusy81=false;renderPremium81(d);
    status.textContent=message||(d.enabled?"Wybierz pakiet.":"Sklep premium w przygotowaniu — zakup wyłączony.");
  }catch(e){status.textContent=e.message;}finally{premiumBusy81=false;}
}
function openPremium81(message){navigate("premium81");loadPremium81(message);if(typeof loadZk82==="function")loadZk82();}
document.getElementById("premiumHud81").onclick=()=>openPremium81();
document.getElementById("premiumBack81").onclick=()=>openCityView("yard");
document.getElementById("premiumRefresh81").onclick=()=>{loadPremium81();if(typeof loadZk82==="function")loadZk82();};
premiumRoot81().addEventListener("click",async e=>{
  const b=e.target.closest("[data-premium81]");
  if(!b||premiumBusy81||!premiumData81?.enabled||!player)return;
  const p=premiumData81.packages.find(x=>x.id===b.dataset.premium81);if(!p)return;
  if(!confirm("Przejść do jednorazowej płatności "+money(p.price)+" za "+p.amount+" ZK?"))return;
  premiumBusy81=true;renderPremium81(premiumData81);
  try{const data=await api("/api/premium81/checkout",{method:"POST",body:JSON.stringify({packageId:p.id})});const url=new URL(data.url);if(url.origin!=="https://checkout.stripe.com")throw Error("Niepoprawny adres płatności.");window.location.assign(url.href);}
  catch(e){document.getElementById("premiumStatus81").textContent=e.message;premiumBusy81=false;renderPremium81(premiumData81);}
});
function premiumReturn81(){
  const url=new URL(window.location.href),value=url.searchParams.get("premium");
  if(!player||!["return","cancel"].includes(value))return;
  url.searchParams.delete("premium");history.replaceState(null,"",url.pathname+url.search+url.hash);
  openPremium81(value==="return"?"Sprawdź historię. Saldo aktualizuje się po potwierdzeniu płatności przez operatora.":"Powrót z płatności. Sprawdź status zamówienia.");
}
if(player)premiumReturn81();
