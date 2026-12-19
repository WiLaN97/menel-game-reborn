let skillCatalog=[],skillBusy=false,statePolling=false,skillPollAt=0;
let melinaCatalog=[],melinaHomes=[],melinaSlots=[],melinaView="all",melinaBusy=false;
const AVATAR_KEYS=["avatar-1","avatar-2","avatar-3","avatar-4","avatar-5","avatar-6"];let avatarBusy=false;let avatarRequest=0;let petCatalog=[];let petBusy=false;let mode="login";let player=null;let districts=[];let selectedId="stolczyn";let job=null;let clockOffset=0;let market=null;let marketLoading=false;let lastMarketAttempt=0;const DURATIONS=[1,10,30,60,180,360,540,720];let busy=false;let cityView="yard";let news=null,newsLoading=false,newsAttempt=0;let mapDrawn=false,mapZoom=1,mapCenters=new Map();
const $=s=>document.querySelector(s);
const money=cents=>new Intl.NumberFormat("pl-PL",{style:"currency",currency:"PLN"}).format(cents/100);
const duration=()=>DURATIONS[Number($("#durationSlider").value)];
async function api(url,opts={}){const r=await fetch(url,{headers:{"Content-Type":"application/json"},...opts});const d=await r.json();if(!r.ok)throw new Error(d.error||"Coś poszło nie tak.");return d}
function showAuth(){document.body.classList.add("auth-screen");$("#authHead").classList.remove("hidden");$("#auth").classList.remove("hidden");$("#game").classList.add("hidden")}
function showGame(){document.body.classList.remove("auth-screen");$("#authHead").classList.add("hidden");$("#auth").classList.add("hidden");$("#game").classList.remove("hidden")}
function navigate(page){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));document.querySelectorAll(".navlink").forEach(b=>{const active=b.dataset.page===page;b.classList.toggle("active",active);if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});$("#gameMsg").textContent="";if(page==="shop"){loadShop();loadInventory()}if(page==="pets")loadPets();if(page==="melina")loadMelina();if(page==="profile")renderProfile();if(page==="development")loadSkills();if(page==="ranking")loadRanking();if(page==="gangs")loadGangs()}
document.querySelectorAll(".navlink").forEach(b=>b.addEventListener("click",()=>b.dataset.page==="city"?openCityView("yard"):navigate(b.dataset.page)));
function renderPlayer(p){const changedDistrict=player?.district?.id!==p.district?.id;player=p;$("#headerXP").textContent=p.xp+" XP";$("#username").textContent=p.username;$("#settingsUser").textContent=p.username;$("#cash").textContent=money(p.cashCents);$("#cans").textContent=p.cans;$("#level").textContent=p.level;$("#energy").textContent=p.energy+"/"+p.powerMax;renderDistrict(p.district);renderPets();renderProfile();renderMelina();renderSkills();if(changedDistrict){market=null;$("#marketBars").replaceChildren();$("#marketTrend").textContent="";$("#marketClock").textContent="—";renderScrap();loadMarket()}}
const CITY_SCENES=new Set(["stolczyn","skolwin","golecino-goclaw","zelechowa","niebuszewo","warszewo","centrum","stare-miasto","pogodno","pomorzany","dabie","sloneczne","krzekowo","bukowe"]);
function renderDistrict(d){if(!d)return;const scene=$("#cityScene");scene.className="city-scene scene-"+(CITY_SCENES.has(d.id)?d.id:"stolczyn");scene.setAttribute("aria-label","Ilustrowana ulica osiedla "+d.name);$("#headerDistrict").textContent=d.name;$("#districtName").textContent=d.name;$("#districtDescription").textContent=d.description;renderMap();renderScrap()}
function openCityView(view){navigate("city");cityView=view;document.querySelectorAll(".city-view").forEach(el=>el.classList.toggle("hidden",el.id!=="city-"+view));document.querySelectorAll(".city-tabs button").forEach(b=>b.classList.toggle("selected",b.dataset.cityView===view));if(view==="map"){renderMap();tick();drawImageMap()}if(view==="yard"){loadNews()}if(view==="scrap"){renderScrap();loadMarket()}}
document.querySelectorAll("[data-city-view]").forEach(b=>b.onclick=()=>openCityView(b.dataset.cityView));
$("#shopScrap").onclick=()=>openCityView("scrap");
function selectDistrict(id){if(!districts.some(d=>d.id===id))return;selectedId=id;renderMap();if(mapZoom>1)applyMapZoom()}
function districtQuality(d){return ["podstawowy","umiarkowany","dobry","bardzo dobry","wysoki","najwyższy"][Math.min(5,Math.max(0,d.tier-1))]}
function renderMap(){
  const d=districts.find(x=>x.id===selectedId)||districts[0];if(!player||!d)return;
  $("#mapLevel").textContent=player.level;
  const make=x=>{const b=document.createElement("button");const locked=x.minLevel>player.level;b.type="button";b.className="district-row"+(locked?" locked":"")+(x.id===selectedId?" chosen":"");b.textContent=x.name+" · potencjał: "+districtQuality(x)+" · poziom "+x.minLevel;b.setAttribute("aria-pressed",String(x.id===selectedId));b.onclick=()=>selectDistrict(x.id);return b};
  $("#districtList").replaceChildren(...[...districts].sort((a,b)=>a.minLevel-b.minLevel||a.rate-b.rate).map(make));
  updateMapSelection();
  $("#selectedName").textContent=d.name;$("#selectedDescription").textContent=d.description;$("#selectedRate").textContent="Potencjał: "+districtQuality(d);$("#selectedRequirement").textContent="Poziom "+d.minLevel;
  $("#collectionSetup").classList.toggle("hidden",!!job);$("#collectionActive").classList.toggle("hidden",!job);
  $("#begReward").textContent="Losowe datki · koszt 5 MP"+(donationBonus()?" · bonus +"+donationBonus()+"%":"")+(player.cleanliness<100?" · czystość "+player.cleanliness+"%":"");
  const locked=d.minLevel>player.level;$("#startCollect").disabled=busy||locked||!!job||player.energy<Math.ceil(duration()/15);$("#travelButton").disabled=busy||locked||!!job||d.id===player.district.id;$("#begDistrict").disabled=busy||locked||!!job||player.energy<5;
  $("#collectionHint").textContent=locked?"Odblokujesz to osiedle na poziomie "+d.minLevel+".":"Możesz zamknąć stronę. Czas biegnie także po wylogowaniu.";
  updateEstimate();tick();
}
function updateEstimate(){const m=duration();$("#durationLabel").textContent=m>=60?Math.floor(m/60)+" godz. "+(m%60)+" min":m+" min";$("#collectionBonusHint").textContent=collectionBonus()?"Łączny bonus: +"+collectionBonus()+"%":"";$("#collectionPowerCost").textContent="Koszt: "+Math.ceil(m/15)+" MP · masz "+(player?.energy??0)+" MP";if(player){const d=districts.find(x=>x.id===selectedId);$("#startCollect").disabled=busy||!!job||!d||d.minLevel>player.level||player.energy<Math.ceil(m/15)}}
$("#durationSlider").oninput=updateEstimate;
function setJob(data){job=data.job||null;renderProfileActivity();if(Number.isFinite(data.serverNow))clockOffset=data.serverNow-Date.now();if(job)selectedId=job.district.id;renderMap();tick()}
function countdown(ms){const t=Math.max(0,Math.ceil(ms/1000));return [Math.floor(t/3600),Math.floor(t%3600/60),t%60].map(n=>String(n).padStart(2,"0")).join(":")}
function tick(){
  marketTick();newsTick();skillTick();$("#jobBanner").classList.toggle("hidden",!job);if(!job)return;
  const end=Date.parse(job.endsAt),start=Date.parse(job.startedAt),now=Date.now()+clockOffset,remaining=end-now,ready=remaining<=0;
  $("#jobBannerText").textContent=ready?"Zbieranie ukończone — odbierz nagrodę!":"Zbieranie: "+job.district.name+" · "+countdown(remaining);
  $("#jobLocation").textContent="Zbieranie na osiedlu "+job.district.name;$("#jobClock").textContent=ready?"Gotowe!":countdown(remaining);
  $("#jobProgress").value=Math.min(100,Math.max(0,100*(now-start)/(end-start)));$("#jobRewards").textContent=ready?"Sprawdź, ile udało Ci się zebrać.":"Wynik poznasz po zakończeniu zbierania.";
  $("#claimCollect").disabled=busy||!ready;$("#cancelCollect").disabled=busy||ready;
}
setInterval(tick,1000);
async function perform(url,body){if(busy)return;busy=true;renderMap();renderScrap();try{const d=await api(url,{method:"POST",body:JSON.stringify(body||{})});if(Object.hasOwn(d,"job"))setJob(d);if(d.player){renderPlayer(d.player);if(url.includes("travel"))selectedId=d.player.district.id}if(d.market)setMarket(d.market);$("#gameMsg").textContent=d.message||"";}catch(e){$("#gameMsg").textContent=e.message;if(url.includes("/cans/sell"))await loadMarket();try{const d=await api("/api/me");if(d.player){setJob(d);renderPlayer(d.player)}}catch{}}finally{busy=false;renderMap();renderScrap();if(!market)loadMarket()}}
$("#startCollect").onclick=()=>perform("/api/collection/start",{district:selectedId,minutes:duration()});
$("#travelButton").onclick=()=>perform("/api/districts/travel",{district:selectedId});
$("#begDistrict").onclick=()=>perform("/api/action/beg",{district:selectedId});
$("#claimCollect").onclick=()=>perform("/api/collection/claim");
$("#cancelCollect").onclick=()=>{if(confirm("Przerwać zbieranie? Nie otrzymasz puszek ani XP."))perform("/api/collection/cancel")};
function marketTick(){if(!market)return;const remaining=market.nextAt-(Date.now()+clockOffset);$("#marketClock").textContent=countdown(remaining).slice(3);if(player&&remaining<=0&&!marketLoading&&Date.now()-lastMarketAttempt>3000)loadMarket()}
function setMarket(data){if(!data||player&&data.district!==player.district.id)return;market=data;clockOffset=data.serverNow-Date.now();const difference=data.priceCents-data.previousPriceCents;$("#marketTrend").textContent=(difference>0?"+":"")+difference+" gr od poprzedniego kursu";$("#marketTrend").className=difference>=0?"market-up":"market-down";$("#marketBars").replaceChildren(...data.history.map(x=>{const b=document.createElement("div");b.className="market-bar";b.style.height=(x.priceCents/20*100)+"%";b.title=x.priceCents+" gr";b.textContent=x.priceCents;b.setAttribute("aria-label",x.priceCents+" groszy");return b}));renderScrap();updateEstimate();marketTick()}
async function loadMarket(){if(marketLoading)return;marketLoading=true;lastMarketAttempt=Date.now();try{setMarket(await api("/api/market"))}catch(e){if(!market)$("#canPrice").textContent="Brak kursu"}finally{marketLoading=false;if(player&&!market&&Date.now()-lastMarketAttempt<3000)setTimeout(()=>{if(player&&!market)loadMarket()},3000)}}
setInterval(()=>{if(player)loadMarket()},20000);
function renderScrap(){if(!player)return;$("#scrapDistrict").textContent=player.district.name;renderDistrictPrices();$("#ownedCans").textContent=player.cans;$("#canPrice").textContent=market?market.priceCents+" gr ("+money(market.priceCents)+")":"—";const el=$("#sellQuantity");el.max=player.cans;el.disabled=player.cans===0||busy;$("#sellAll").disabled=player.cans===0||busy;if(Number(el.value)>player.cans||Number(el.value)<1)el.value=player.cans?Math.min(player.cans,Math.max(1,Number(el.value)||1)):0;const qty=Number(el.value);const valid=Number.isInteger(qty)&&qty>=1&&qty<=player.cans;$("#sellTotal").textContent=money(valid&&market?qty*market.priceCents:0);$("#sellCans").disabled=busy||!valid||!market}
$("#sellQuantity").oninput=()=>{const qty=Number($("#sellQuantity").value);const ok=player&&Number.isInteger(qty)&&qty>=1&&qty<=player.cans;$("#sellTotal").textContent=money(ok&&market?qty*market.priceCents:0);$("#sellCans").disabled=busy||!ok||!market};
$("#sellAll").onclick=()=>{$("#sellQuantity").value=player.cans;renderScrap()};
$("#sellCans").onclick=()=>perform("/api/cans/sell",{quantity:Number($("#sellQuantity").value),tick:market?.tick,district:market?.district});
async function loadDistricts(){if(districts.length)return;try{const d=await api("/api/districts");districts=d.districts;renderMap();renderScrap();if(cityView==="map")drawImageMap()}catch(e){$("#gameMsg").textContent="Nie udało się wczytać mapy. Odśwież stronę."}}
async function refresh(){const d=await api("/api/me");if(!d.player){player=null;job=null;showAuth();return}selectedId=d.player.district.id;setJob(d);renderPlayer(d.player);showGame();navigate("city");await loadDistricts();loadMarket();loadNews();openCityView(cityView)}
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;$("#authForm input[name=password]").autocomplete=mode==="login"?"current-password":"new-password";document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));$("#authSubmit").textContent=mode==="login"?"Wejdź do gry":"Załóż konto";$("#authMsg").textContent=""});
$("#authForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{await api("/api/"+mode,{method:"POST",body:JSON.stringify({username:f.get("username"),password:f.get("password")})});e.target.reset();await refresh()}catch(err){$("#authMsg").textContent=err.message}};
async function logout(){skillCatalog=[];market=null;melinaCatalog=[];melinaHomes=[];melinaSlots=[];melinaView="all";avatarRequest++;avatarBusy=false;petCatalog=[];await api("/api/logout",{method:"POST"});player=null;job=null;cityView="yard";showAuth()}$("#settingsLogout").onclick=logout;
function renderDistrictPrices(){
 const el=$("#districtPrices");if(!player)return;
 if(!player.skills?.levels?.wise){el.innerHTML='<p class="skill-note">Naucz się Wszechwiedzącego w zakładce Rozwój, aby porównać kursy wszystkich osiedli.</p>';return;}
 if(!market?.districtPrices){el.textContent="Wczytywanie kursów osiedli…";return;}
 el.innerHTML='<h2>Kursy w całym Szczecinie</h2><div class="remote-price-grid">'+[...market.districtPrices].sort((a,b)=>b.priceCents-a.priceCents).map(d=>'<div class="'+(d.id===player.district.id?'current-price':'')+'"><span>'+esc(d.name)+(d.minLevel>player.level?' (poz. '+d.minLevel+')':'')+'</span><b>'+d.priceCents+' gr</b></div>').join("")+'</div><p class="skill-note">Sprzedawać możesz w skupie osiedla, w którym aktualnie przebywasz.</p>';
}
async function loadSkills(){
 try{const d=await api("/api/skills");if(!player||d.player.id!==player.id)return;skillCatalog=d.catalog;renderPlayer(d.player)}catch(e){$("#skillCards").textContent="Nie udało się wczytać umiejętności. Spróbuj ponownie."}
}
function skillEffect(id,lvl){
 if(!lvl)return "Brak bonusu";
 if(id==="eagle")return "+"+lvl*5+"% do puszek";
 if(id==="wise")return "Podgląd cen wszystkich skupów";
 if(id==="focus")return "−"+lvl*5+"% czasu nauki";
 if(id==="resourceful")return "+"+lvl*3+"% do datków";
 if(id==="contacts")return lvl>=5?"Dostęp do kwatery":lvl>=3?"Dostęp do domku na działkach":"Dostęp do budki kolejarskiej";
 return "";
}
function skillDuration(minutes){const secs=Math.ceil(minutes*60*(100-(player.skills?.levels?.focus||0)*5)/100);return Math.floor(secs/60)+" min"+(secs%60?" "+secs%60+" s":"")}
function renderSkills(){
 if(!player)return;
 $("#skillCash").textContent=money(player.cashCents);$("#powerOverview").textContent=player.energy+" / "+player.powerMax+" MP";$("#powerBar").max=player.powerMax;$("#powerBar").value=player.energy;$("#powerDaily").textContent="+"+player.comfort+" MP";
 const training=player.skills?.training;$("#skillTraining").classList.toggle("hidden",!training);
 if(!skillCatalog.length)return;
 const opened=new Set([...document.querySelectorAll("#skillCards details[open]")].map(x=>x.dataset.skill));
 $("#skillCards").innerHTML=skillCatalog.map(s=>{
 const lvl=player.skills?.levels?.[s.id]||0,next=s.levels[lvl],active=training?.id===s.id,bonus=skillEffect(s.id,lvl);
 const button=next?'<button data-learn="'+esc(s.id)+'" '+(training||skillBusy||player.cashCents<next.priceCents?'disabled':'')+'>'+(active?'Nauka trwa':training?'Zakończ obecną naukę':player.cashCents<next.priceCents?'Brakuje '+money(next.priceCents-player.cashCents):'Rozpocznij naukę')+'</button>':'<b class="skill-max">Maksymalny poziom</b>';
 return '<article class="skill-card"><div class="skill-head"><span class="skill-art skill-'+s.id+'" role="img" aria-label="'+esc(s.name)+'"></span><div><h2>'+esc(s.name)+'</h2><p>'+esc(s.description)+'</p><b>Poziom '+lvl+' / '+s.levels.length+'</b></div></div><div class="skill-current"><small>Obecny bonus</small><strong>'+bonus+'</strong></div>'+(next?'<div class="skill-next"><small>Następny poziom '+next.level+'</small><b>'+money(next.priceCents)+' · '+skillDuration(next.minutes)+'</b><span>'+skillEffect(s.id,next.level)+'</span></div>':'')+button+'<details data-skill="'+s.id+'" '+(opened.has(s.id)?'open':'')+'><summary>Przegląd poziomów</summary><div class="skill-levels">'+s.levels.map(l=>'<div class="'+(l.level<=lvl?'learned':'')+'"><b>Poz. '+l.level+'</b><span>'+money(l.priceCents)+' · '+l.minutes+' min</span><span>'+skillEffect(s.id,l.level)+'</span></div>').join("")+'</div></details></article>';
 }).join("");
 document.querySelectorAll("[data-learn]").forEach(b=>b.onclick=async()=>{if(skillBusy)return;skillBusy=true;renderSkills();try{const d=await api("/api/skills/start",{method:"POST",body:JSON.stringify({id:b.dataset.learn})});renderPlayer(d.player);$("#gameMsg").textContent=d.message}catch(e){$("#gameMsg").textContent=e.message}finally{skillBusy=false;renderSkills()}});
 skillTick();
}
function skillTick(){
 if(!player)return;
 const training=player.skills?.training,now=Date.now()+clockOffset;
 if(training){const remain=Date.parse(training.endsAt)-now;const name=skillCatalog.find(x=>x.id===training.id)?.name||(training.id==="eagle"?"Sokole Oko":"Wszechwiedzący");$("#skillTraining").textContent="Nauka: "+name+" · "+(remain>0?countdown(remain):"Ukończono, zapisuję…");}
 const due=training&&Date.parse(training.endsAt)<=now;
 if(!statePolling&&!busy&&!skillBusy&&!melinaBusy&&!petBusy&&Date.now()-skillPollAt>(due?3000:30000)){
  skillPollAt=Date.now();statePolling=true;const id=player.id;
  api("/api/me").then(d=>{if(player?.id===id&&d.player&&!busy&&!skillBusy&&!melinaBusy&&!petBusy){const wise=player.skills?.levels?.wise;setJob(d);renderPlayer(d.player);if(wise!==player.skills?.levels?.wise)loadMarket()}}).catch(()=>{}).finally(()=>{statePolling=false});
 }
}
async function loadPets(){try{const d=await api("/api/pets");petCatalog=d.pets;renderPets()}catch(e){$("#petCatalogue").textContent="Nie udało się wczytać zwierząt. Spróbuj ponownie."}}
function collectionBonus(){return (player?.melina?.collectionBonus||0)+(player?.skills?.levels?.eagle||0)*5}
function donationBonus(){return (player?.pet?.donationBonus||0)+(player?.melina?.donationBonus||0)+(player?.skills?.levels?.resourceful||0)*3}
function melinaArt(item){return '<div class="melina-art melina-art-'+esc(item.id)+'" role="img" aria-label="'+esc(item.name)+'"></div>'}
function melinaStats(item){return '<div class="melina-stats"><span> Puszki <b>+'+item.collectionBonus+'%</b></span><span>Datki <b>+'+item.donationBonus+'%</b></span><span>Limit MP <b>+'+item.powerCapacity+'</b></span><span>Komfort <b>+'+item.comfort+'</b></span></div>'}
async function loadMelina(){
  try{const d=await api("/api/melina");melinaCatalog=d.items;melinaSlots=d.slots;melinaHomes=d.homes||[];renderMelina()}catch(e){$("#melinaCatalogue").textContent="Nie udało się wczytać wyposażenia. Spróbuj ponownie."}
}
async function updateMelina(action,id){
  if(melinaBusy||!player)return;melinaBusy=true;renderMelina();
  try{const d=await api("/api/melina/"+action,{method:"POST",body:JSON.stringify({id})});renderPlayer(d.player);$("#gameMsg").textContent=d.message}
  catch(e){$("#gameMsg").textContent=e.message}
  finally{melinaBusy=false;renderMelina()}
}
function renderMelina(){
  if(!player)return;
  $("#melinaCash").textContent=money(player.cashCents);
  $("#melinaHome").textContent="Poziom "+player.melina.home.level+" · "+player.melina.home.name;
  $("#melinaClean").textContent=player.cleanliness+"%";$("#melinaCleanBar").value=player.cleanliness;
  $("#melinaWash").disabled=melinaBusy||!!job||player.energy<3||player.cleanliness>=100;
  const currentHome=player.melina.home.level;
  $("#melinaHomes").innerHTML=melinaHomes.map(h=>{
    const current=h.level===currentHome,previous=h.level<currentHome,next=h.level===currentHome+1,missing=[];
    if(player.xp<h.minXP)missing.push(h.minXP+" XP");
    if((player.skills?.levels?.contacts||0)<h.contacts)missing.push("Znajomości "+h.contacts);
    if(player.cashCents<h.priceCents)missing.push("Brakuje "+money(h.priceCents-player.cashCents));
    const label=current?"Twoja melina":previous?"Poprzednia baza":!next?"Najpierw poprzedni poziom":missing.length?missing.join(" · "):"Przeprowadź się";
    return '<article class="home-card '+(current?'current-home':'')+'"><div class="home-art home-art-'+h.level+'" role="img" aria-label="'+esc(h.name)+'"></div><div class="home-copy"><small>Poziom '+h.level+'</small><h3>'+esc(h.name)+'</h3><p>'+esc(h.description)+'</p><div class="home-benefits"><span>Baza '+h.basePower+' MP</span><span>Limit '+h.cap+' MP</span><span>Komfort +'+h.comfort+'</span></div><p class="home-req">'+(h.priceCents?money(h.priceCents)+' · '+h.minXP+' XP · Znajomości '+h.contacts:'Za darmo')+'</p><button data-home="'+h.level+'" '+(!next||missing.length||melinaBusy?'disabled':'')+'>'+label+'</button></div></article>';
  }).join("");
  document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>updateMelina("upgrade",Number(b.dataset.home)));
  $("#melinaCansBonus").textContent="+"+(player.melina?.collectionBonus||0)+"%";$("#melinaPowerMax").textContent=player.powerMax;$("#melinaComfort").textContent="+"+player.comfort+" MP";
  $("#melinaDonationBonus").textContent="+"+(player.melina?.donationBonus||0)+"%";
  if(!melinaCatalog.length)return;
  const owned=new Set(player.melina?.owned||[]),equipped=new Map((player.melina?.items||[]).map(x=>[x.slot,x]));
  $("#melinaRoom").innerHTML=melinaSlots.map(slot=>{
    const item=equipped.get(slot.id);
    return '<div class="melina-slot"><h3>'+esc(slot.name)+'</h3>'+(item?melinaArt(item)+'<b>'+esc(item.name)+'</b>'+melinaStats(item):'<div class="melina-empty">Puste miejsce</div><b>Brak wyposażenia</b>')+'</div>';
  }).join("");
  $("#melinaTabs").innerHTML=[{id:"all",name:"Wszystko"},...melinaSlots].map(s=>'<button class="'+(s.id===melinaView?'selected':'')+'" type="button" data-melina-tab="'+esc(s.id)+'" aria-pressed="'+(s.id===melinaView)+'">'+esc(s.name)+'</button>').join("");
  document.querySelectorAll("[data-melina-tab]").forEach(b=>b.onclick=()=>{melinaView=b.dataset.melinaTab;renderMelina()});
  const list=melinaCatalog.filter(x=>(melinaView==="all"||melinaView===x.slot)&&(!$("#melinaAvailable").checked||player.xp>=x.minXP||owned.has(x.id)));
  $("#melinaCatalogue").innerHTML=list.map(item=>{
    const has=owned.has(item.id),active=equipped.get(item.slot)?.id===item.id,locked=!has&&player.xp<item.minXP,poor=!has&&player.cashCents<item.priceCents;
    const label=active?"Schowaj":has?"Ustaw w melinie":locked?"Brakuje "+(item.minXP-player.xp)+" XP":poor?"Brakuje "+money(item.priceCents-player.cashCents):"Kup i ustaw";
    return '<article class="melina-card '+(active?'melina-equipped':'')+'">'+melinaArt(item)+'<div class="melina-card-copy"><h3>'+esc(item.name)+'</h3><p>'+esc(item.description)+'</p>'+melinaStats(item)+'<div class="pet-price"><b>'+money(item.priceCents)+'</b><span>★ '+item.minXP+' XP</span></div><button data-melina-item="'+esc(item.id)+'" data-melina-action="'+(active?'remove':has?'equip':'buy')+'" '+(locked||poor||melinaBusy?'disabled':'')+'>'+label+'</button></div></article>'
  }).join("")||"<p>Nie masz jeszcze dostępu do przedmiotów w tej kategorii.</p>";
  document.querySelectorAll("[data-melina-item]").forEach(b=>b.onclick=()=>updateMelina(b.dataset.melinaAction,b.dataset.melinaItem));
}
$("#melinaAvailable").onchange=renderMelina;$("#melinaWash").onclick=()=>updateMelina("wash");
function renderProfileActivity(){
  if(!player)return;$("#characterActivity").textContent=job?"Zbieranie puszek":"Wolny czas";
}
function renderProfile(){
  if(!player)return;
  const p=player,key=AVATAR_KEYS.includes(p.avatarKey)?p.avatarKey:AVATAR_KEYS[0],pet=p.pet;
  for(const el of [$("#characterAvatar")]){el.classList.remove(...AVATAR_KEYS);el.classList.add(key)}
  $("#characterName").textContent=p.username;$("#characterDistrict").textContent=p.district?.name||"Szczecin";
  $("#characterLevel").textContent=p.level;$("#characterXP").textContent=p.xp+" XP";
  const progress=((p.xp%100)+100)%100;$("#characterXPBar").value=progress;$("#characterNextXP").textContent=(100-progress)+" XP do kolejnego poziomu";
  $("#characterCash").textContent=money(p.cashCents);$("#characterCans").textContent=p.cans;
  $("#characterEnergy").textContent=p.energy+"/"+p.powerMax+" MP";$("#characterEnergyBar").max=p.powerMax;$("#characterEnergyBar").value=p.energy;
  
  $("#characterHome").textContent=p.melina?.home?.name||"Stołczyn";$("#characterClean").textContent=p.cleanliness+"%";
  $("#characterPet").innerHTML=pet?petPortrait(pet)+'<div><b>'+esc(pet.name)+'</b><p>Aktywny zwierzak</p></div>':'<p>Nie masz aktywnego zwierzaka.</p>';
  $("#characterAttack").textContent="+"+(pet?.attack||0);$("#characterDefense").textContent="+"+(pet?.defense||0);
  $("#characterDonation").textContent="+"+donationBonus()+"%";$("#characterCollectionBonus").textContent="+"+collectionBonus()+"%";$("#characterPetCount").textContent=(p.ownedPets||[]).length;
  renderProfileActivity();
  document.querySelectorAll("[data-avatar]").forEach(b=>{const active=b.dataset.avatar===key;b.classList.toggle("selected",active);b.setAttribute("aria-pressed",String(active));b.disabled=avatarBusy||active;b.querySelector(".avatar-state").textContent=active?"Wybrany":"Wybierz"});
}
document.querySelectorAll("[data-avatar]").forEach(b=>b.onclick=async()=>{
  if(avatarBusy||!player)return;const id=player.id,request=++avatarRequest;avatarBusy=true;$("#avatarStatus").textContent="Zapisywanie…";renderProfile();
  try{const d=await api("/api/profile/avatar",{method:"POST",body:JSON.stringify({avatarKey:b.dataset.avatar})});if(request!==avatarRequest||player?.id!==id)return;player.avatarKey=d.avatarKey;$("#avatarStatus").textContent=d.message}
  catch(e){if(request===avatarRequest)$("#avatarStatus").textContent=e.message}
  finally{if(request===avatarRequest){avatarBusy=false;renderProfile()}}
});
function petPortrait(p){return '<div class="pet-portrait pet-art pet-art-'+esc(p.id)+'" role="img" aria-label="'+esc(p.name)+'"></div>'}
function petStats(p){return '<div class="pet-stats"><span title="Atak">⚔ <b>+'+p.attack+'</b></span><span title="Obrona">🛡 <b>+'+p.defense+'</b></span><span class="pet-heart" title="Bonus do datków">♥ <b>+'+p.donationBonus+'%</b></span></div>'}
function renderPets(){
  if(!player)return;
  $("#petCash").textContent=money(player.cashCents);
  const a=player.pet;
  $("#activePet").innerHTML=a?petPortrait(a)+'<div><small>TWÓJ AKTYWNY KOMPAN</small><h2>'+esc(a.name)+'</h2>'+petStats(a)+'<p>Łączny bonus do losowych datków: +'+donationBonus()+'%</p></div>':'<div><h2>Nie masz jeszcze zwierzaka</h2><p>Wybierz pierwszego kompana z listy.</p></div>';
  if(!petCatalog.length)return;
  const owned=new Set(player.ownedPets||[]);
  const list=petCatalog.filter(p=>!$("#petsAvailable").checked||player.xp>=p.minXP||owned.has(p.id));
  $("#petCatalogue").innerHTML=list.map(p=>{
    const active=a?.id===p.id,has=owned.has(p.id),locked=player.xp<p.minXP&&!has,poor=player.cashCents<p.priceCents;
    const label=active?"Aktywny":has?"Wybierz":locked?"Brakuje "+(p.minXP-player.xp)+" XP":poor?"Brakuje "+money(p.priceCents-player.cashCents):"Przygarnij";
    return '<article class="pet-card '+(active?'pet-active':locked?'pet-locked':'')+'">'+petPortrait(p)+'<div class="pet-copy"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p>'+petStats(p)+'<div class="pet-price"><b>'+money(p.priceCents)+'</b><span>★ '+p.minXP+' XP</span></div><button class="'+(active?'secondary':'primary')+'" data-pet="'+esc(p.id)+'" data-pet-action="'+(has?'activate':'buy')+'" '+(active||locked||(!has&&poor)||petBusy?'disabled':'')+'>'+label+'</button></div></article>'
  }).join("");
  document.querySelectorAll("[data-pet]").forEach(b=>b.onclick=async()=>{
    if(petBusy||!player)return;petBusy=true;const id=b.dataset.pet,action=b.dataset.petAction;renderPets();
    try{const d=await api("/api/pets/"+action,{method:"POST",body:JSON.stringify({id})});renderPlayer(d.player);$("#gameMsg").textContent=d.message}
    catch(e){$("#gameMsg").textContent=e.message}
    finally{petBusy=false;renderPets()}
  })
}
$("#petsAvailable").onchange=renderPets;
async function loadRanking(){const d=await api("/api/leaderboard");$("#leaderboard").innerHTML=d.players.map(p=>"<li><b>"+esc(p.username)+"</b> — lvl "+p.level+" · "+p.xp+" XP</li>").join("")||"<li>Jeszcze pusto.</li>"}
async function loadShop(){const d=await api("/api/shop");const icons={coat:"/images/coat.svg",carton:"/images/carton.svg",guitar:"/images/guitar.svg"};$("#shop").innerHTML=d.items.map(i=>'<div class="shop-item"><img class="shop-icon" src="'+(icons[i.key]||"/images/carton.svg")+'" alt=""><div class="shop-copy"><b>'+esc(i.name)+'</b><small>'+esc(i.description)+'</small></div><button data-buy="'+i.key+'">'+i.price+' zł</button></div>').join("");document.querySelectorAll("[data-buy]").forEach(b=>b.onclick=async()=>{try{await api("/api/shop/buy",{method:"POST",body:JSON.stringify({key:b.dataset.buy})});await refresh();navigate("shop")}catch(e){$("#gameMsg").textContent=e.message}})}
async function loadInventory(){const d=await api("/api/inventory");const icons={coat:"/images/coat.svg",carton:"/images/carton.svg",guitar:"/images/guitar.svg"};$("#inventory").innerHTML=d.items.length?d.items.map(i=>'<span class="inventory-item"><img class="inventory-icon" src="'+(icons[i.key]||"/images/carton.svg")+'" alt=""><span>'+esc(i.name)+" × "+i.quantity+"</span></span>").join(""):"Pusto w kieszeniach."}
async function loadGangs(){const d=await api("/api/gangs");$("#gangs").innerHTML=d.gangs.map(g=>'<div class="gang-item"><span><b>'+esc(g.name)+'</b><small> · '+esc(g.leader)+' · '+g.members+'/10</small></span><button data-join="'+g.id+'">Dołącz</button></div>').join("")||'<p>Nie ma jeszcze żadnej bandy.</p>';document.querySelectorAll("[data-join]").forEach(b=>b.onclick=async()=>{try{await api("/api/gangs/join/"+b.dataset.join,{method:"POST"});$("#leaveGang").classList.remove("hidden");await loadGangs()}catch(e){$("#gameMsg").textContent=e.message}})}
$("#gangForm").onsubmit=async e=>{e.preventDefault();const name=new FormData(e.target).get("name");try{await api("/api/gangs",{method:"POST",body:JSON.stringify({name})});e.target.reset();$("#leaveGang").classList.remove("hidden");await loadGangs()}catch(err){$("#gameMsg").textContent=err.message}};
$("#leaveGang").onclick=async()=>{try{await api("/api/gangs/leave",{method:"POST"});$("#leaveGang").classList.add("hidden");await loadGangs()}catch(e){$("#gameMsg").textContent=e.message}};
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
// A synchronized fictional local news edition every 10 minutes.
function newsTick(){if(!news)return;const remaining=news.nextAt-(Date.now()+clockOffset);if(player&&remaining<=0&&!newsLoading&&Date.now()-newsAttempt>3000)loadNews()}
async function loadNews(){if(newsLoading)return;newsLoading=true;newsAttempt=Date.now();try{const data=await api("/api/news");if(!news||news.tick!==data.tick){const date=new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",minute:"2-digit"});$("#newsStories").replaceChildren(...data.items.map((item,i)=>{const a=document.createElement("article");a.className="news-story"+(!i?" latest":"");const meta=document.createElement("div");meta.className="news-meta";meta.textContent=item.place+" · "+date.format(new Date(item.publishedAt));const h=document.createElement("h3");h.textContent=item.title;const p=document.createElement("p");p.textContent=item.body;a.append(meta,h,p);return a}))}news=data;clockOffset=data.serverNow-Date.now();newsTick()}catch(e){if(!news)$("#newsStories").textContent="Redakcja chwilowo niedostępna. Kolejna próba za chwilę."}finally{newsLoading=false}}
setInterval(()=>{if(player)loadNews()},30000);

// The illustrated vector map is drawn directly into the page; no old raster is loaded.
function updateMapSelection(){if(!mapDrawn||!player)return;document.querySelectorAll("#mapCanvas .district-shape, #mapCanvas .map-label-chip").forEach(el=>{const d=districts.find(x=>x.id===el.dataset.id);el.classList.toggle("locked",!!d&&d.minLevel>player.level);el.classList.toggle("chosen",!!d&&d.id===selectedId);if(d&&el.classList.contains("district-shape"))el.setAttribute("aria-pressed",String(d.id===selectedId))})}
function applyMapZoom(){const [bx,by,bw,bh]=CityMap.bounds,w=bw/mapZoom,h=bh/mapZoom;const target=mapZoom===1?[bx+bw/2,by+bh/2]:mapCenters.get(selectedId)||[bx+bw/2,by+bh/2];const x=Math.min(bx+bw-w,Math.max(bx,target[0]-w/2)),y=Math.min(by+bh-h,Math.max(by,target[1]-h/2));$("#mapCanvas").setAttribute("viewBox",[x,y,w,h].join(" "));$("#zoomIn").disabled=mapZoom>=3;$("#zoomOut").disabled=mapZoom<=1}
$("#zoomIn").onclick=()=>{mapZoom=Math.min(3,mapZoom*1.5);applyMapZoom()};$("#zoomOut").onclick=()=>{mapZoom=Math.max(1,mapZoom/1.5);applyMapZoom()};$("#zoomReset").onclick=()=>{mapZoom=1;applyMapZoom()};
function drawImageMap(){
  if(mapDrawn||!districts.length)return;mapCenters.clear();
  for(const area of CityMap.areas){const d=districts.find(x=>x.id===area.id);if(!d)continue;mapCenters.set(d.id,area.center);
    const choose=()=>selectDistrict(d.id);
    for(const node of document.querySelectorAll('#mapCanvas [data-id="'+d.id+'"]')){
      node.addEventListener("click",choose);
      if(node.classList.contains("district-shape")){
        const label=d.name+" · potencjał: "+districtQuality(d)+" · poziom "+d.minLevel;node.setAttribute("aria-label",label);node.querySelector("title").textContent=label;
        node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose()}});
      }
    }
  }
  mapDrawn=true;updateMapSelection();applyMapZoom();
}
refresh().catch(e=>{console.error(e);showAuth()});

