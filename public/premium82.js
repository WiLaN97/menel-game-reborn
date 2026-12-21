"use strict";
let zk82=null,zkBusy82=false,zkTab82="packages";
const zkRoot82=document.getElementById("premiumContent82");
const zkTabs82=document.getElementById("premiumTabs82");
const zkPhoto82=(url,alt="",fallback="/images/photos-v34/find-43.webp")=>'<img class="zk-photo82" src="'+esc(url)+'" alt="'+esc(alt)+'" data-fallback82="'+esc(fallback)+'" loading="lazy">';
document.addEventListener("error",e=>{const el=e.target;if(el?.tagName==="IMG"&&el.dataset.fallback82){const fallback=el.dataset.fallback82;delete el.dataset.fallback82;el.src=fallback;}},true);
const zkPrice82=n=>Number(n).toLocaleString("pl-PL")+" ZK";
const zkBtn82=(label,action,disabled=false)=>'<button type="button" class="zk-buy82" data-zk82="'+esc(JSON.stringify(action))+'" '+(disabled||zkBusy82?"disabled":"")+'>'+esc(label)+'</button>';
const zkRow82=(name,description,img,buttons,fallback)=>'<article class="zk-row82">'+zkPhoto82(img,name,fallback)+'<div><h3>'+esc(name)+'</h3><p>'+esc(description)+'</p><div class="zk-actions82">'+buttons+'</div></div></article>';
function zkRender82(){
 if(!zk82||!player)return;
 const d=zk82,balance=d.balance,poor=n=>balance<n;
 zkTabs82.querySelectorAll("button").forEach(b=>{b.classList.toggle("selected",b.dataset.tab82===zkTab82);b.setAttribute("aria-pressed",String(b.dataset.tab82===zkTab82));});
 document.getElementById("premiumPackagePane82").hidden=zkTab82!=="packages";
 zkRoot82.hidden=zkTab82==="packages";
 if(zkTab82==="packages")return;
 let html="";
 if(zkTab82==="gang"){
  const g=d.gang;
  if(!g)html="<p>Dołącz do bandy, aby odblokować wspólny skarbiec i ulepszenia.</p>";
  else{
   html='<h2>'+esc(g.name)+' · skarbiec '+zkPrice82(g.balance)+'</h2><p>Limit członków: '+g.capacity+'. Wpłaty są dobrowolne, bezzwrotne. Rozbudowę zatwierdza lider.</p><div class="zk-deposit82"><label>Wpłać ZK <input type="number" min="1" max="'+Math.min(balance,100000)+'" id="zkDeposit82" value="10"></label>'+zkBtn82("Wpłać",{action:"contribute",gangId:g.id},balance<1)+'</div>';
   html+=g.items.map(x=>zkRow82(x.name,"Poziom "+x.level+"/"+x.max+" · "+x.description,x.image,zkBtn82(x.nextPrice===null?"Maks. poziom":"Ulepsz za "+zkPrice82(x.nextPrice),{action:"gang",id:x.id,gangId:g.id,price:x.nextPrice},g.role!=="leader"||x.nextPrice===null||g.balance<x.nextPrice))).join("");
   html+=zkRow82("Zmiana nazwy bandy","Lider może zmienić nazwę bandy.", "/images/photos-v34/skill-resourceful.webp",'<input type="text" id="zkGangName82" maxlength="24" placeholder="Nowa nazwa">'+zkBtn82("Zmień za 50 ZK",{action:"rename",gangId:g.id,price:50},g.role!=="leader"||g.balance<50));
  }
 }else if(zkTab82==="speed"){
  html="<p>Skróć trwającą czynność. Cena zakończenia zależy od pozostałego czasu. Skracanie nie zmienia wcześniej wyliczonych nagród.</p>";
  html+=d.activities.map(t=>{const left=t.endsAt-(Date.now()+clockOffset);return zkRow82(t.name,"Pozostało: "+Math.max(1,Math.ceil(left/60000))+" min",t.image,d.speeds.filter(s=>s.minutes*60000<left).map(s=>zkBtn82((s.minutes<60?s.minutes+" min":s.minutes/60+" h")+" · "+zkPrice82(s.price),{action:"speed",id:t.id,endsAt:t.endsAt,minutes:s.minutes,maxPrice:s.price},poor(s.price))).join("")+zkBtn82("Zakończ · "+zkPrice82(t.finishPrice),{action:"speed",id:t.id,endsAt:t.endsAt,minutes:"finish",maxPrice:t.finishPrice},poor(t.finishPrice)));}).join("")||"<p>Nie masz obecnie czynności do skrócenia.</p>";
 }else if(zkTab82==="furniture"||zkTab82==="personal"){
  const isMelina=zkTab82==="furniture",owned=isMelina?(player.melina?.owned||[]):(player.expansion55?.owned||[]);
  html=(isMelina?d.furniture:d.personal).map(x=>{
   const equipped=isMelina?player.melina?.items?.some(i=>i.id===x.id):player.expansion55?.equipped?.[x.slot]===x.id;
   const desc=isMelina?("Limit MP +"+x.powerCapacity+" (do limitu mieszkania) · Komfort +"+x.comfort+" · Puszki +"+x.collectionBonus+"% · Datki +"+x.donationBonus+"%"):b48(x.bonus);
   return zkRow82(x.name,desc,isMelina?x.photo:x.image,owned.includes(x.id)?zkBtn82(equipped?"Zdejmij":"Załóż / ustaw",{action:"equip",type:zkTab82,id:x.id,equipped}):zkBtn82("Kup za "+zkPrice82(x.zkPrice),{action:zkTab82,id:x.id,price:x.zkPrice},poor(x.zkPrice)),x.fallback);
  }).join("");
 }else if(zkTab82==="services"){
  html=d.services.map(s=>zkRow82(s.name,s.description+(s.id==="studyqueue"&&player.premiumServices?.studyUntil?" Do "+new Date(player.premiumServices.studyUntil).toLocaleString("pl-PL"):s.id==="petqueue"&&player.premiumServices?.petUntil?" Do "+new Date(player.premiumServices.petUntil).toLocaleString("pl-PL"):s.id==="inventory"?" Obecnie: "+player.inventoryCapacity+" miejsc.":""),s.image,zkBtn82(player.premiumCosmetics?.[s.id]?"Posiadasz":"Kup za "+zkPrice82(s.price),{action:"service",id:s.id,price:s.price,balance},!!player.premiumCosmetics?.[s.id]||poor(s.price)||(s.id==="inventory"&&player.inventoryCapacity>=2500)||(s.id.startsWith("mp")&&player.energy>=player.powerMax)))).join("");
 }else if(zkTab82==="history"){
  html='<p>Za nowe osiągnięcie otrzymasz 2 ZK, a za odebrane zadanie tygodniowe 3 ZK.</p>'+d.history.map(x=>'<div class="premium81-history-row"><span>'+esc(new Date(x.created_at).toLocaleString("pl-PL"))+'</span><b>'+esc(x.action)+'</b><span>'+esc(String(x.amount))+' ZK</span></div>').join("");
 }
 zkRoot82.innerHTML=html;
}
async function loadZk82(){
 if(!player)return;const owner=player.id;
 try{const d=await api("/api/premium82");if(player?.id!==owner)return;zk82=d;document.getElementById("premiumWallet81").textContent=zkPrice82(d.balance);document.getElementById("premiumBalance81").textContent=Number(d.balance).toLocaleString("pl-PL");zkRender82();}
 catch(e){if(player?.id===owner)zkRoot82.textContent=e.message;}
}
zkTabs82.addEventListener("click",e=>{const b=e.target.closest("[data-tab82]");if(!b)return;zkTab82=b.dataset.tab82;zkRender82();loadZk82();});
zkRoot82.addEventListener("click",async e=>{
 const b=e.target.closest("[data-zk82]");if(!b||zkBusy82||!player)return;
 const data=JSON.parse(b.dataset.zk82);
 if(data.action==="contribute")data.amount=Number(document.getElementById("zkDeposit82").value);
 if(data.action==="rename")data.name=document.getElementById("zkGangName82").value;
 if(data.action!=="equip"&&!confirm("Potwierdzić: "+b.textContent+"?"+(data.action==="contribute"?" Wpłata "+data.amount+" ZK jest bezzwrotna.":"")))return;
 zkBusy82=true;b.disabled=true;const owner=player.id;
 try{const result=data.action==="equip"?await api(data.type==="furniture"?"/api/melina/"+(data.equipped?"remove":"equip"):"/api/equipment55/equip",{method:"POST",body:JSON.stringify({id:data.id})}):await api("/api/premium82/use",{method:"POST",body:JSON.stringify(data)});
 if(player?.id!==owner)return;
 if(result.player)renderPlayer(result.player);
 if(Object.hasOwn(result,"job"))setJob(result);
 document.getElementById("zkStatus82").textContent=result.message||"Zapisano.";
 }catch(err){document.getElementById("zkStatus82").textContent=err.message;}
 finally{zkBusy82=false;if(player?.id===owner)await loadZk82();}
});

document.getElementById("gangPremium82").onclick=()=>{zkTab82="gang";openPremium81();};

const quickSpeeds83=[[15,2],[60,6],[360,30],[720,55],[1440,100],[2880,180]];
function quickActivity83(id){
 const p=player;if(!p)return null;
 const t={study:p.skills?.training,pet:p.petTraining?.active,pet2:p.petTraining?.secondary,travel:p.journey,work:p.work,walk:p.petTrip,collection:job}[id];
 if(!t)return null;
 const endsAt=typeof t.endsAt==="number"?t.endsAt:Date.parse(t.endsAt);
 return Number.isFinite(endsAt)?{endsAt}:null;
}
function renderSpeed83(){
 const now=Date.now()+clockOffset,balance=Number(player?.premiumBalance||0);
 document.querySelectorAll("[data-speed83]").forEach(el=>{
  const id=el.dataset.speed83,t=quickActivity83(id),left=t?t.endsAt-now:0;
  if(left<=0){el.hidden=true;el.innerHTML="";delete el.dataset.signature;return;}
  el.hidden=false;
  const price=Math.max(1,Math.ceil(left/60000*100/1440));
  const options=quickSpeeds83.filter(([min])=>min*60000<left).map(([min,n])=>[String(min),n,min<60?min+" min":min/60+" h"]);
  options.push(["finish",price,"Zakończ"]);
  const signature=JSON.stringify([t.endsAt,options,balance,busy,zkBusy82]);
  if(el.dataset.signature===signature)return;
  const previous=el.querySelector("select")?.value;
  el.dataset.signature=signature;
  el.innerHTML='<select aria-label="O ile skrócić czas">'+options.map(([min,n,label])=>'<option value="'+min+'" data-price="'+n+'" '+(n>balance?'disabled':'')+'>'+label+' · '+n+' ZK</option>').join("")+'</select> <button type="button" class="zk-quick83">Skróć</button>';
  const select=el.querySelector("select"),button=el.querySelector("button");
  if(previous&&options.some(([m,n])=>m===previous&&n<=balance))select.value=previous;
  const availability=()=>{button.disabled=busy||zkBusy82||!select.selectedOptions[0]||Number(select.selectedOptions[0].dataset.price)>balance||select.selectedOptions[0].disabled;};
  availability();select.onchange=availability;
  button.onclick=async()=>{
   if(busy||zkBusy82||button.disabled)return;
   const val=select.value,maxPrice=Number(select.selectedOptions[0].dataset.price);
   if(!confirm((val==="finish"?"Zakończyć czynność":"Skrócić czynność o "+select.selectedOptions[0].textContent.split(" · ")[0])+" za "+maxPrice+" ZK?"))return;
   button.disabled=true;await perform("/api/premium82/use",{action:"speed",id,endsAt:t.endsAt,minutes:val==="finish"?"finish":Number(val),maxPrice});
   renderSpeed83();
  };
 });
}
