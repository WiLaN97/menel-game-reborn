const PHOTO_IDS=new Set(/*PHOTO_IDS_34*/["beer","beg-1","beg-2","beg-3","beg-4","big-cart","blanket-bed","bread","cardboard","carpet","cart","cigarette","cot","crate","find-01","find-02","find-03","find-04","find-05","find-06","find-07","find-08","find-09","find-10","find-11","find-12","find-13","find-14","find-15","find-16","find-17","find-18","find-19","find-20","find-21","find-22","find-23","find-24","find-25","find-26","find-27","find-28","find-29","find-30","find-31","find-32","find-33","find-34","find-35","find-36","find-37","find-38","find-39","find-40","find-41","find-42","find-43","find-44","find-45","find-46","find-47","find-48","find-49","find-50","hygiene","mat","mattress","metal-trolley","old-dresser","old-persian","pack","quilt-bed","rag-rug","repaired-cabinet","risk-black-market","risk-city-conspiracy","risk-counterfeit-story","risk-harbour-secret","risk-lost-fant","risk-market-deal","risk-missing-wallet","risk-mysterious-parcel","risk-night-deal","risk-street-scam","risk-urban-legend","risk-warehouse-story","roll","sack","sandwich","skill-attack","skill-contacts","skill-defense","skill-dexterity","skill-eagle","skill-education","skill-focus","skill-music","skill-pickpocket","skill-resourceful","skill-wise","stool","table","torn-rug","trolley","wine"]);
const photo34=(id,name,cls,fallback)=>PHOTO_IDS.has(id)?'<img class="'+cls+' real-photo34" src="/images/photos-v34/'+esc(id)+'.webp" alt="'+esc(name)+'" loading="lazy" decoding="async">':fallback;
let pvpData=null,gangData=null,achievementData=[],gearCatalog=[],inventoryData=[],featureBusy=false;
let skillCatalog=[],skillBusy=false,statePolling=false,skillPollAt=0;
let inventorySection="items",gangView="own";let skillView="all";let riskMarkup="";let inventoryFilter="all",shopFilter="all",lombardFilter="all",lombardOwned=false;let districtsLoading=false,potentialNextAt=0,potentialPollAt=0;
let melinaCatalog=[],melinaHomes=[],melinaSlots=[],melinaView="bed",melinaBusy=false;
let petCatalog=[];let petBusy=false;let mode="login";let player=null;let districts=[];let selectedId="stolczyn";let job=null;let clockOffset=0;let market=null;let marketLoading=false;let lastMarketAttempt=0;const DURATIONS=[1,10,30,60,180,360,540,720];let busy=false;let cityView="yard";let news=null,newsLoading=false,newsAttempt=0;let mapDrawn=false,mapZoom=1,mapCenters=new Map();
const $=s=>document.querySelector(s);
const money=cents=>new Intl.NumberFormat("pl-PL",{style:"currency",currency:"PLN"}).format(cents/100);
const duration=()=>DURATIONS[Number($("#durationSlider").value)];
async function api(url,opts={}){const r=await fetch(url,{headers:{"Content-Type":"application/json"},...opts});const d=await r.json();if(!r.ok)throw new Error(d.error||"Coś poszło nie tak.");return d}
function showAuth(){if(typeof centerOwner65!=="undefined")centerOwner65=null;$("#admin65Link")?.classList.add("hidden");document.body.classList.add("auth-screen");$("#authHead").classList.remove("hidden");$("#auth").classList.remove("hidden");$("#game").classList.add("hidden")}
function showGame(){document.body.classList.remove("auth-screen");$("#authHead").classList.add("hidden");$("#auth").classList.add("hidden");$("#game").classList.remove("hidden")}
function updateCityRibbon(key,show=!!key){
 $("#cityRibbon").classList.toggle("hidden",!show);$("#panoramaCityTitle").classList.toggle("hidden",!show);$("#cityQuick86").classList.toggle("hidden",!show);
 $("#cityPanorama").classList.toggle("city-context",show);
 document.querySelectorAll("#cityRibbon button").forEach(b=>{const selected=(b.dataset.cityView||b.dataset.cityDestination)===key;b.classList.toggle("selected",selected);if(selected)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
}
const sectionNavKeys=["profile","development","actions","inventory","pvp","gangs","settings","melina","pets","career","weapons","supplies"];
function updateSectionRibbon(page,key){$("#profileRibbon71").classList.toggle("hidden",page!=="profile");const active=page==="city"?key:page;$("#sectionRibbon").classList.toggle("hidden",!sectionNavKeys.includes(active));for(const name of sectionNavKeys)$("#sectionNav-"+name).classList.toggle("hidden",name!==active)}
function navigate(page,cityKey=null){const key=cityKey||(page==="city"?cityView:({pets:"petshop",melina:"homes",career:"workshops"}[page]||null));updateCityRibbon(key,!!key||page==="street56");updateSectionRibbon(page,key);if(page!=="street56")document.querySelectorAll("#cityQuick86 button").forEach(b=>b.removeAttribute("aria-current"));document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));document.querySelectorAll(".navlink").forEach(b=>{const active=b.dataset.page===((key||page==="street56")?"city":page);b.classList.toggle("active",active);if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});$("#gameMsg").textContent="";if(page==="pets"){loadPets();loadPet48()}if(page==="settings"){renderSettings48();loadAccount56()}if(page==="melina")loadMelina();if(page==="profile"){chooseSub("profile","stats");renderProfile();loadAchievements();loadRanking().catch(()=>{});loadRelations()}if(page==="actions"){showActionView("main");renderActions();loadOverview();loadRiskHistory()}if(page==="inventory"){selectInventorySection(inventorySection);renderInventory();loadInventoryHistory();loadCraft48()}if(page==="pvp"){selectPvpView(pvpView);loadPvp()}if(page==="development")loadSkills();if(page==="gangs"){chooseSub("gangs",gangView);loadGangs();loadGang48()}if(page==="career")loadCareer();if(page==="levels"){levelPage=Math.floor((player.level-1)/25);renderLevels()}}
document.querySelectorAll(".navlink").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.page==="inventory"){inventoryFilter="all";inventorySection="items";}if(b.dataset.page==="city")openCityView("yard");else navigate(b.dataset.page)}));
function renderPlayer(p){const oldJourney=player?.journey,changedDistrict=player?.district?.id!==p.district?.id||player?.id!==p.id;if(changedDistrict)$("#streetEventResult").textContent="";player=p;document.body.classList.toggle("zk-frame82",!!p.premiumCosmetics?.frame);document.body.classList.toggle("zk-badge82",!!p.premiumCosmetics?.badge);if(typeof adminStatus65==="function")adminStatus65();
 $("#starterPanel").classList.toggle("hidden",p.xp>0);
 if(p.weather){const w=p.weather,txt=(w.source==="Open-Meteo"?"Pogoda rzeczywista: ":"Pogoda w grze: ")+w.name+" · "+(w.bonus>0?"+":"")+w.bonus+"% puszek";$("#cityWeather").textContent=txt;$("#collectWeather").textContent=txt;}
 if(oldJourney&&!p.journey){selectedId=p.district.id;$("#gameMsg").textContent=p.travelNote||"Dotarłeś na miejsce."}
 if(p.journey)selectedId=p.journey.destination.id;$("#headerXP").textContent=p.xp+" XP";$("#headerAttack73").textContent=p.combat?.attack??0;$("#headerDefense73").textContent=p.combat?.defense??0;$("#username").textContent=p.username;$("#settingsUser").textContent=p.username;$("#settingsLogin").textContent=p.loginName||p.username;renderLevels();$("#cash").textContent=money(p.cashCents);$("#premiumBalance81").textContent=Number(p.premiumBalance||0).toLocaleString("pl-PL");$("#cans").textContent=p.cans;$("#level").textContent=p.level;$("#energy").textContent=p.energy+"/"+p.powerMax;renderDistrict(p.district);renderCondition();renderInventory();renderWeapons();renderMusic();renderPets();renderProfile();renderMelina();renderSkills();renderExtras();renderCraft48();renderSettings48();renderEquipment55();if(changedDistrict){market=null;$("#marketBars").replaceChildren();$("#marketTrend").textContent="";$("#marketClock").textContent="—";renderScrap();loadMarket();news=null;$("#newsStories").textContent="Redakcja zbiera wieści z dzielnicy…";loadNews()}}
const CITY_SCENES=new Set(["stolczyn","skolwin","golecino-goclaw","zelechowa","niebuszewo","warszewo","centrum","stare-miasto","pogodno","pomorzany","dabie","sloneczne","krzekowo","bukowe","gumience","arkonskie","plonia","zdroje","podjuchy","osow","zalom"]);
function renderDistrict(d){if(!d)return;const scene=$("#cityScene");scene.className="city-scene scene-"+(CITY_SCENES.has(d.id)?d.id:"stolczyn");scene.setAttribute("aria-label","Widok dzielnicy "+d.name);$("#headerDistrict").textContent=d.name;$("#panoramaDistrict").textContent=d.name;$("#districtName").textContent=d.name;$("#districtDescription").textContent=d.description;renderMap();renderScrap()}
$("#headerProfile").onclick=()=>navigate("profile");
$("#homeBrand").onclick=()=>openCityView("yard");
let levelPage=0;
const xpNumber=n=>Number(n).toLocaleString("pl-PL");
function renderLevels(){
 if(!player)return;
 const {level,earned,required,remaining,next}=LevelProgression.progressForXP(player.xp);
 $("#levelCurrent").textContent=level;$("#levelTotalXP").textContent=xpNumber(player.xp)+" XP";
 $("#levelProgress").max=required;$("#levelProgress").value=earned;$("#levelRemaining").textContent=xpNumber(remaining)+" XP do poziomu "+(level+1)+" ("+xpNumber(next)+" XP łącznie)";
 const start=25*levelPage+1,end=start+24;
 $("#levelsRange").textContent="Poziomy "+start+"–"+end;$("#levelsPrev").disabled=levelPage===0;
 $("#levelsTable").innerHTML=Array.from({length:25},(_,i)=>{const n=start+i,xp=LevelProgression.xpForLevel(n),cost=n===1?0:xp-LevelProgression.xpForLevel(n-1);return '<tr class="'+(n===level?'level-current':n<level?'level-done':'')+'"><td>'+n+'</td><td>'+xpNumber(cost)+'</td><td>'+xpNumber(xp)+'</td><td>'+(n===level?'Twój poziom':n<level?'Osiągnięty':'—')+'</td></tr>'}).join("");
}
$("#openLevels").onclick=$("#profileLevels").onclick=()=>navigate("levels");
$("#levelsPrev").onclick=()=>{levelPage=Math.max(0,levelPage-1);renderLevels()};
$("#levelsNext").onclick=()=>{levelPage++;renderLevels()};
$("#levelsMy").onclick=()=>{levelPage=Math.floor((player.level-1)/25);renderLevels()};
let renameBusy=false;
$("#renameForm").onsubmit=async e=>{
 e.preventDefault();if(!player||renameBusy||busy||featureBusy)return;
 const value=$("#renameName").value.trim();
 if(!/^[a-zA-Z0-9_]{3,20}$/.test(value)){$("#renameStatus").textContent="Podaj 3–20 znaków: litery, cyfry i _.";return}
 renameBusy=featureBusy=true;$("#renameSave").disabled=true;
 try{const id=player.id,d=await api("/api/settings/rename",{method:"POST",body:JSON.stringify({username:value})});if(player?.id===id){renderPlayer(d.player);$("#renameStatus").textContent=d.message;$("#renameName").value="";loadChat();loadMail();loadRanking().catch(()=>{})}}
 catch(e){$("#renameStatus").textContent=e.message}
 finally{renameBusy=featureBusy=false;$("#renameSave").disabled=false}
};

function openCityView(view,filter="all"){if(view==="supplies")shopFilter=filter;cityView=view;navigate("city",view);document.querySelectorAll(".city-view").forEach(el=>el.classList.toggle("hidden",el.id!=="city-"+view));if(view==="map"){renderMap();tick();drawImageMap()}if(view==="yard"){loadNews()}if(view==="collect")renderCollection();if(view==="beg"){renderBeg();loadCareer();loadDonations48()}if(view==="scrap"){closeScrapSale();renderScrap();loadMarket()}if(view==="supplies")renderCondition();if(view==="districts"){renderDistrictDirectory();loadDistricts()}if(view==="music")renderActions();if(view==="lombard")renderLombard();if(view==="weapons")renderWeapons();if(view==="market55")loadMarket55();if(view==="events55")loadEvents55();if(view==="equipment55")loadEquipment55();if(view==="center65"&&typeof loadCenter65==="function")loadCenter65()}
document.querySelectorAll("[data-city-view]").forEach(b=>b.onclick=()=>openCityView(b.dataset.cityView));
const CITY_DESTINATIONS={equipment:["melina","furn"],petshop:["pets","adopt"],laundry:["melina","hygiene"],homes:["melina","home"],workshops:["career","work"]};
function openCityDestination(key){const target=CITY_DESTINATIONS[key];if(!target)return;navigate(target[0],key);chooseSub(target[0],target[1]);}
document.querySelectorAll("[data-city-destination]").forEach(b=>b.onclick=()=>openCityDestination(b.dataset.cityDestination));
function renderDistrictDirectory(){
 if(!player)return;const sorted=[...districts].sort((a,b)=>a.name.localeCompare(b.name,"pl"));
 $("#cityDistrictDirectory").replaceChildren(...sorted.map(d=>{
  const row=document.createElement("article"),info=document.createElement("div"),name=document.createElement("strong"),desc=document.createElement("small"),button=document.createElement("button"),here=d.id===player.district.id,route=player.district.routes?.[d.id];
  row.className="city-district-entry"+(here?" here":"");name.textContent=d.name;desc.textContent=here?"Tu przebywasz · "+districtQuality(d):route?route.minutes+" min · "+money(route.fareCents)+" · potencjał: "+districtQuality(d):"Zobacz na mapie";
  info.append(name,desc);button.type="button";button.textContent=here?"Na mapie":"Zobacz trasę";button.onclick=()=>{openCityView("map");selectDistrict(d.id)};const img=document.createElement("img");img.className="district70-thumb";img.loading="lazy";img.alt="";img.src="/images/"+(["arkonskie","gumience","osow","plonia","podjuchy","zalom","zdroje"].includes(d.id)?"districts-v45":"districts-v70")+"/"+d.id+".webp";row.append(img,info,button);return row;
 }));
}


function selectDistrict(id){if(!districts.some(d=>d.id===id))return;selectedId=id;renderMap();if(mapZoom>1)applyMapZoom()}
function currentDistrictPotential(d){const latest=districts.find(x=>x.id===d.id);return latest&&Number(latest.potentialNextAt||0)>=Number(d.potentialNextAt||0)?latest:d}
function districtQuality(d){const v=currentDistrictPotential(d).potential??100;return (v<75?"niski":v<100?"umiarkowany":v<125?"dobry":v<150?"wysoki":"bardzo wysoki")+" · "+v+"%"}
function potentialTick(){if(!player)return;const now=Date.now()+clockOffset,next=potentialNextAt||player.district?.potentialNextAt||0;const label=next&&next>now?countdown(next-now).slice(3):"aktualizacja…";$("#potentialClock").textContent=label;$("#mapPotentialClock").textContent=label;$("#directoryPotentialClock").textContent=label;if(next&&now>=next&&!districtsLoading&&Date.now()-potentialPollAt>3000)loadDistricts(true)}

function renderMap(){
 if(!player)return;renderCollection();renderBeg();const d=districts.find(x=>x.id===selectedId)||player.district;
 const remote=d.id!==player.district.id,t=player.journey;
 const make=x=>{const b=document.createElement("button");b.type="button";b.className="district-row"+(x.id===selectedId?" chosen":"");const r=player.district.routes?.[x.id];b.textContent=x.name+(x.id===player.district.id?" · tutaj":r?" · "+r.minutes+" min":"")+" · "+(currentDistrictPotential(x).potential??100)+"%";b.setAttribute("aria-pressed",String(x.id===selectedId));b.onclick=()=>selectDistrict(x.id);return b};
 $("#districtList").replaceChildren(...[...districts].sort((a,b)=>a.name.localeCompare(b.name,"pl")).map(make));renderDistrictDirectory();updateMapSelection();
 $("#selectedName").textContent=d.name;if(typeof mapPhoto70==="function")mapPhoto70(d);$("#selectedPotential").textContent=districtQuality(d);$("#travelOrigin").textContent="Początek trasy: "+player.district.name;$("#selectedRequirement").textContent=remote?"Cel podróży":"Jesteś tutaj";
 $("#travelSetup").classList.toggle("hidden",!remote||!!job||!!t||!!player.work);
 $("#journeyActive").classList.toggle("hidden",!t);
 const blocked=job?"Najpierw zakończ zbieranie puszek.":player.work?"Najpierw zakończ fuchę.":"";
 $("#travelBlocked").classList.toggle("hidden",!blocked);$("#travelBlocked").textContent=blocked;
 const route=player.district.routes?.[d.id];
 $("#travelQuote").textContent=route?route.minutes+" min · bilet "+money(route.fareCents):"";
 $("#travelTicket").textContent=route?"Kup bilet · "+money(route.fareCents):"Kup bilet";
 $("#travelTicket").disabled=busy||!route||!!t||!!job||!!player.work||player.cashCents<route.fareCents;
 $("#travelFree").disabled=busy||!route||!!t||!!job||!!player.work;
 $("#travelHint").textContent=player.travelNote||"";
 tick();
}
function renderCollection(){
 if(!player)return;const d=player.district,t=player.journey,blocked=t?"Jesteś w drodze. Poczekaj na przyjazd.":"";
 $("#collectDistrict").textContent=d.name;$("#collectQuality").textContent=districtQuality(d);$("#collectOwned").textContent=player.cans;
 $("#collectScene").className="city-scene collect-scene scene-"+(CITY_SCENES.has(d.id)?d.id:"stolczyn");$("#collectBlocked").textContent=blocked;$("#collectBlocked").classList.toggle("hidden",!blocked);
 $("#collectionSetup").classList.toggle("hidden",!!job||!!t);
 $("#collectionActive").classList.toggle("hidden",!job);
 $("#collectionHint").textContent="Możesz zamknąć stronę. Czas biegnie także po wylogowaniu.";updateEstimate();
}
function renderBeg(){
 if(!player)return;$("#begLocation").textContent="Aktualna dzielnica: "+player.district.name;$("#begSpotName").textContent=player.begSpot?.name||"Okolice przedszkola";const currentPhoto=$("#begCurrentPhoto");currentPhoto.src="/images/photos-v36/spot-"+(player.begSpot?.id||1)+".webp";currentPhoto.alt=player.begSpot?.name||"Aktualne miejsce żebrania";renderBegSpots();
 $("#begReward").textContent="Średni datek: "+money(player.begEstimateCents||0)+" (bez bonusu bandy) · szansa na rupieć do lombardu (do 4%) · koszt 5 MP · miejsce +"+money(player.begSpot?.bonusCents||0)+(donationBonus()?" · bonus +"+donationBonus()+"%":"");$("#begClean").textContent="Czystość: "+player.cleanliness+"%"+(player.journey?" · Jesteś w drodze":job||player.work?" · Masz już zajęcie":"");
 $("#begDistrict").disabled=busy||!!job||!!player.work||!!player.journey||player.energy<5;
 const current=player.begContainer?.id||1;
 $("#begContainers").innerHTML=(player.begContainers||[]).map(c=>'<article class="beg-container">'+photo34('beg-'+c.id,c.name,'beg-art','<div class="beg-art beg-art-'+c.id+'" role="img" aria-label="'+esc(c.name)+'"></div>')+'<div><h3>'+esc(c.name)+'</h3><p>Datki +'+c.bonus+'% · '+money(c.priceCents)+'</p><small>'+c.minXP+' XP</small><button data-container-buy="'+c.id+'" '+(c.id!==current+1||player.xp<c.minXP||player.cashCents<c.priceCents||busy||featureBusy?'disabled':'')+'>'+(c.id===current?'Aktualny':c.id<current?'Kupiono':c.id>current+1?'Najpierw poprzedni':player.xp<c.minXP?'Brakuje XP':player.cashCents<c.priceCents?'Brakuje gotówki':'Kup')+'</button></div></article>').join("");
 document.querySelectorAll("[data-container-buy]").forEach(b=>b.onclick=()=>perform("/api/beg-container/buy",{id:Number(b.dataset.containerBuy)}));
}
function updateEstimate(){const m=duration(),rent=Math.max(5,Math.ceil(m*50/60));$("#rentCartCost").textContent=money(rent)+" za ten czas";$("#durationLabel").textContent=m>=60?Math.floor(m/60)+" godz. "+(m%60)+" min":m+" min";$("#collectionBonusHint").textContent=collectionBonus()?"Stały bonus: +"+collectionBonus()+"%":"";$("#collectionConditionHint").textContent="Kondycja: "+(player?.collectionEfficiency??100)+"% · potencjał i kondycja ustalane przy rozpoczęciu zbierania.";$("#collectionPowerCost").textContent="Koszt: "+Math.ceil(m/15)+" MP · masz "+(player?.energy??0)+" MP";if(player)$("#startCollect").disabled=busy||!!job||!!player.journey||player.energy<Math.ceil(m/15)||($("#rentCart").checked&&player.cashCents<rent)}
$("#durationSlider").oninput=updateEstimate;$("#rentCart").onchange=updateEstimate;
function setJob(data){job=data.job||null;renderProfileActivity();if(Number.isFinite(data.serverNow))clockOffset=data.serverNow-Date.now();renderMap();renderCareer();tick()}
function countdown(ms){const t=Math.max(0,Math.ceil(ms/1000));return [Math.floor(t/3600),Math.floor(t%3600/60),t%60].map(n=>String(n).padStart(2,"0")).join(":")}
function tick(){
  marketTick();newsTick();potentialTick();skillTick();extraTick();renderActions();journeyTick();renderHygieneControls();if(typeof renderSpeed83==="function")renderSpeed83();$("#jobBanner").classList.toggle("hidden",!job);if(!job)return;
  const end=Date.parse(job.endsAt),start=Date.parse(job.startedAt),now=Date.now()+clockOffset,remaining=end-now,ready=remaining<=0;
  $("#jobBannerText").textContent=ready?"Zbieranie ukończone — odbierz nagrodę!":"Zbieranie: "+job.district.name+" · "+countdown(remaining);
  $("#jobLocation").textContent="Zbieranie w dzielnicy "+job.district.name;$("#jobClock").textContent=ready?"Gotowe!":countdown(remaining);
  $("#jobProgress").value=Math.min(100,Math.max(0,100*(now-start)/(end-start)));$("#jobRewards").textContent=ready?"Sprawdź, ile udało Ci się zebrać.":"Wynik poznasz po zakończeniu zbierania.";
  $("#claimCollect").disabled=busy||!ready;$("#cancelCollect").disabled=busy||ready;
}
function renderActions(){
 if(!player)return;const p=player,t=p.skills?.training,now=Date.now()+clockOffset,blocked=!!(job||p.journey||p.work);
 $("#actionCollectStatus").textContent=job?"Trwa zbieranie · "+countdown(Date.parse(job.endsAt)-now):"Brak aktywnego zbierania · "+p.cans+" puszek w plecaku";
 $("#actionLastFind").textContent=p.lastFind?"Ostatnie znalezisko: "+p.lastFind:"Ostatnie znalezisko: —";
 $("#actionFocusStatus").textContent=t?"Aktywne szkolenie · "+countdown(Date.parse(t.endsAt)-now)+(t.focused?" · wykorzystano koncentrację":""):"Nie masz aktywnego szkolenia.";
 $("#actionFocus").disabled=skillBusy||!t||t.focused||p.energy<5||Date.parse(t.endsAt)-now<60000;
 $("#actionCollectGo").textContent=job?"Zobacz zbieranie / odbierz":"Idź zbierać";
 $("#actionCollectGo").disabled=!job&&(busy||featureBusy||!!p.journey);
 $("#actionCollectTime").disabled=!!job;
 renderMusicBalance();renderPetTrainingClock();
 const active=p.work?.kind==="risk"?p.work:null,remaining=active?Date.parse(active.endsAt)-now:0;
 $("#actionSummary").textContent="Zręczność: "+(p.skills?.levels?.dexterity||0)+" · Kieszonkowiec: "+(p.skills?.levels?.pickpocket||0)+" · Czystość: "+p.cleanliness+"% · Dzielnica: "+p.district.name;
 $("#riskActive").classList.toggle("hidden",!active);
 $("#actionRiskStatus").textContent=active?active.name+" · "+(remaining>0?countdown(remaining):"Zakończono – odbierz wynik"):"";
 $("#riskClaim").disabled=featureBusy||!active||remaining>0;
 $("#riskCancel").disabled=featureBusy||!active||remaining<=0;
 const cards=(p.riskActions||[]).map((a,i)=>{
  const locked=p.level<a.minLevel,disabled=featureBusy||!!(p.journey||p.work)||locked||p.energy<a.mp;
  return '<article class="risk-row"><h3>'+esc(a.name)+'</h3>'+ (i<11?'<img class="real-risk-photo" src="/images/music-v33/'+(a.id==='fuel-risk'?'fuel-alt':esc(a.id))+'.webp" alt="">':photo34('risk-'+a.id,a.name,'real-risk-photo','<span class="skill-art risk-thumb risk-thumb-'+(i-11)+'" role="img" aria-label="Ilustracja wydarzenia"></span>')) +'<div class="risk-copy"><p>'+esc(a.description)+'</p><dl><div><dt>Czas:</dt><dd>'+a.minutes+' min</dd></div><div><dt>Nagroda przy sukcesie:</dt><dd>'+money(Math.ceil(a.maxCents*.5))+' – '+money(a.maxCents)+'</dd></div><div><dt>Średni wynik (z ryzykiem):</dt><dd>'+money(a.expectedCents||0)+'</dd></div><div><dt>Szansa sukcesu:</dt><dd>'+a.chance+'% (maks. '+a.maxChance+'%)</dd></div><div><dt>Ryzyko straty:</dt><dd>do '+money(a.maxLoss)+'</dd></div><div><dt>Wymagania:</dt><dd>poziom '+a.minLevel+' · '+a.mp+' MP</dd></div></dl><button data-risk-start="'+esc(a.id)+'" '+(disabled?'disabled':'')+'>'+(locked?'Od poziomu '+a.minLevel:(p.journey||p.work)?'Zajęte':p.energy<a.mp?'Brak MP':'Start')+'</button></div></article>';
 }).join("");
 if(riskMarkup!==cards){riskMarkup=cards;$("#riskCards").innerHTML=cards;document.querySelectorAll("[data-risk-start]").forEach(b=>b.onclick=()=>featureAction("/api/actions/risk",{id:b.dataset.riskStart},d=>{$("#actionResult").textContent=d.message}));}
 $("#profilePetName").disabled=!p.pet||featureBusy;
 $("#profilePetContest").disabled=!p.pet||!!p.petTrip||blocked||p.energy<3||p.petContestAt>now||featureBusy;
 $("#petContestStatus").textContent=p.petContestAt>now?"Następne zawody: "+countdown(p.petContestAt-now):"Zawody sprawnościowe bez walki, dostępne co godzinę.";
}
async function loadOverview(){
 if(!player)return;const id=player.id;
 try{const d=await api("/api/profile/overview");if(player?.id!==id)return;const e=d.events||{},get=k=>e[k]||{count:0,total:0},don=get("beg_cents"),sale=get("can_sale_cents");
 $("#characterPosition").textContent=d.position;$("#actionCollected").textContent="Zebrano łącznie: "+get("collection").total+" puszek · sprzedano za "+money(sale.total);
 const rows=(r)=>'<div class="overview-ledger">'+r.map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join("")+'</div>';
 $("#profileBalance").innerHTML=rows([["Gotówka",money(player.cashCents)],["Schowek",money(player.stashCents)],["Sprzedaż puszek",money(sale.total)],["Datki",money(don.total)],["Muzyka",money(get("music_cents").total)],["Zyski z akcji",money(get("risk_gain_cents").total)],["Straty z akcji",money(get("risk_loss_cents").total)],["Targ — sprzedaż po prowizji",money(get("market55_sale_cents").total)],["Targ — zakupy",money(get("market55_buy_cents").total)],["Wydarzenia miejskie",money(get("city55_cents").total)],["Wyposażenie osobiste",money(get("equipment55_cents").total)],["Łącznie zebrane puszki",get("collection").total]]);
 $("#profileDonations").innerHTML=rows([["Liczba datków",don.count],["Suma datków",money(don.total)],["Średni datek",money(don.count?Math.round(don.total/don.count):0)]]);
 }catch(e){$("#profileBalance").textContent="Nie udało się wczytać bilansu.";$("#profileDonations").textContent="Nie udało się wczytać datków."}
}
async function loadRelations(){if(!player)return;const id=player.id;try{const d=await api("/api/profile/relations");if(player?.id!==id)return;$("#relationList").innerHTML=["friend","blocked"].map(kind=>'<h3>'+(kind==="friend"?"Znajomi":"Zablokowani")+'</h3>'+((d.relations||[]).filter(r=>r.kind===kind).map(r=>'<p>'+esc(r.username)+'</p>').join("")||'<p>Brak.</p>')).join("")}catch(e){$("#relationStatus").textContent=e.message}}
$("#relationForm").onsubmit=async e=>{e.preventDefault();try{const d=await api("/api/profile/relations",{method:"POST",body:JSON.stringify({username:$("#relationUser").value,kind:$("#relationKind").value})});$("#relationStatus").textContent=d.message;$("#relationUser").value="";loadRelations()}catch(e){$("#relationStatus").textContent=e.message}};
document.querySelectorAll("[data-profile-tab]").forEach(b=>b.onclick=()=>chooseSub("profile",b.dataset.profileTab));
document.querySelectorAll("[data-profile-link]").forEach(b=>b.onclick=()=>{if(b.dataset.profileLink==="mail"){if($("#streetChat").classList.contains("chat-collapsed"))$("#chatToggle").click();showMail("overview")}else navigate(b.dataset.profileLink)});
$("#profilePetBuy").onclick=()=>{navigate("pets");chooseSub("pets","adopt")};
$("#profilePetName").onclick=()=>{const name=prompt("Imię zwierzaka (1–24 znaki)",player?.petNickname||player?.pet?.name||"");if(name!==null&&name.trim())featureAction("/api/pets/name",{name})};
$("#profilePetContest").onclick=()=>featureAction("/api/pets/contest",{},d=>{$("#petContestStatus").textContent=d.message});
$("#actionTrain").onclick=()=>navigate("development");
document.querySelectorAll("[data-action-nav]").forEach(b=>b.onclick=()=>{showActionView(b.dataset.actionNav);if(b.dataset.actionNav==="history")loadRiskHistory()});
function showActionView(view){for(const k of ["main","crime","history"]){const b=$("#actionNav-"+k);b.classList.toggle("selected",k===view);b.setAttribute("aria-pressed",String(k===view))}for(const [id,key] of [["actionMain","main"],["actionCrime","crime"],["actionHistory","history"]])$("#"+id).classList.toggle("hidden",view!==key)}
$("#riskChoose").onclick=()=>showActionView("crime");
$("#riskSeeHistory").onclick=()=>{showActionView("history");loadRiskHistory()};
$("#riskBack").onclick=$("#riskHistoryBack").onclick=()=>showActionView("main");
$("#actionCollectGo").onclick=()=>{if(job){openCityView("collect");return}const index=Number($("#actionCollectTime").value);$("#durationSlider").value=index;perform("/api/collection/start",{district:player.district.id,minutes:DURATIONS[index],rentCart:false})};
$("#actionFocus").onclick=()=>trainingAction("focus");
$("#riskClaim").onclick=()=>featureAction("/api/work/claim",{},d=>{$("#actionResult").textContent=d.message;loadRiskHistory();loadOverview()});
$("#riskCancel").onclick=()=>{if(confirm("Przerwać akcję bez nagrody?"))featureAction("/api/work/cancel",{},d=>{$("#actionResult").textContent=d.message})};
async function loadRiskHistory(){if(!player)return;const id=player.id;try{const d=await api("/api/actions/history");if(player?.id!==id)return;$("#riskHistory").innerHTML=(d.history||[]).map(r=>'<div><span>'+esc(r.name)+'<small>'+new Date(r.date).toLocaleString("pl-PL")+'</small></span><b class="'+(r.success?'market-up':'market-down')+'">'+(r.success?'+':'−')+money(r.amount)+'</b></div>').join("")||"<p>Nie masz jeszcze zakończonych akcji.</p>"}catch(e){$("#riskHistory").textContent="Historia chwilowo niedostępna."}}
function collectibleCard(x,p,inLombard){
 const quantity=p.collectibles?.[x.id]||0,art=x.art%25,atlas=x.art<25?"a":"b";
 return '<article class="collectible-card rarity-'+esc(x.rarity)+'">'+photo34(x.id,x.name,'collectible-art','<span role="img" aria-label="'+esc(x.name)+'" class="collectible-art atlas-'+atlas+' tile-'+art+'"></span>')+'<div><h3>'+esc(x.name)+'</h3><p class="rarity-label">'+esc(x.label)+'</p><p>Cena: <b>'+money(x.priceCents)+'</b> · Posiadasz: '+quantity+'</p></div>'+(inLombard?(quantity?'<div class="collectible-buttons"><button data-sell-find="'+esc(x.id)+'" data-quantity="1" '+(busy?'disabled':'')+'>Sprzedaj 1</button>'+(quantity>1?'<button data-sell-find="'+esc(x.id)+'" data-quantity="'+quantity+'" '+(busy?'disabled':'')+'>Sprzedaj wszystkie</button>':'')+'</div>':'<small>Nie posiadasz</small>'):'<button data-open-lombard>Do lombardu</button>')+'</article>';
}
function renderLombard(){
 if(!player)return;
 const p=player,items=(p.collectibleCatalog||[]).filter(x=>(lombardFilter==="all"||lombardFilter===x.rarity)&&(!lombardOwned||p.collectibles?.[x.id]>0));
 $("#lombardCash").textContent=money(p.cashCents);
 $("#lombardItems").innerHTML=items.map(x=>collectibleCard(x,p,true)).join("")||"<p>Nie masz przedmiotów w tej kategorii.</p>";
 document.querySelectorAll("[data-sell-find]").forEach(b=>b.onclick=()=>perform("/api/lombard/sell",{id:b.dataset.sellFind,quantity:Number(b.dataset.quantity)}));
}
$("#lombardRarity").onchange=()=>{lombardFilter=$("#lombardRarity").value;renderLombard()};
$("#lombardOwned").onchange=()=>{lombardOwned=$("#lombardOwned").checked;renderLombard()};
function renderInventory(){
 if(!player)return;const p=player,owned=(p.supplyCatalog||[]).filter(x=>p.supplies?.[x.id]>0),items=owned.filter(x=>inventoryFilter==="all"||x.stat===inventoryFilter);
 $("#inventoryCash").textContent=money(p.cashCents);$("#inventoryCans").textContent=p.cans;const finds=(p.collectibleCatalog||[]).filter(x=>p.collectibles?.[x.id]>0);$("#inventoryCount").textContent=owned.reduce((n,x)=>n+p.supplies[x.id],0)+finds.reduce((n,x)=>n+p.collectibles[x.id],0);
 $("#inventoryCategoryHeading").textContent=inventoryFilter==="all"?"Twój plecak":inventoryFilter==="collectibles"?"Znaleziska":CONDITION_CATEGORIES[inventoryFilter];
 $("#inventoryCategoryStatus").textContent=inventoryFilter==="all"?"Rupiecie: "+(p.inventoryUsed||0)+" / "+(p.inventoryCapacity||500)+" miejsc":inventoryFilter==="collectibles"?finds.reduce((n,x)=>n+p.collectibles[x.id],0)+" szt. znalezisk / "+(p.inventoryCapacity||500)+" miejsc":CONDITION_LABELS[inventoryFilter]+": "+(p[inventoryFilter]??100)+"% · "+items.reduce((n,x)=>n+p.supplies[x.id],0)+" szt. w tej kategorii";
 selectSupplyFilter("[data-inventory-filter]","inventoryFilter",inventorySection==="items"?inventoryFilter:"");
 $("#inventoryLastFind").textContent=p.lastFind?"Ostatnie znalezisko: "+p.lastFind:"Nie zapisano jeszcze ostatniego znaleziska.";
 $("#inventoryBlock").textContent=p.journey||p.work||job?"Możesz używać zapasów bez przerywania zajęcia.":"";
 const supplyHtml=items.map(x=>'<article class="inventory-item">'+photo34(x.id,x.name,'supply-icon','<span class="supply-icon" aria-hidden="true">'+esc(x.icon)+'</span>')+'<div><h3>'+esc(x.name)+'</h3><p>'+esc(CONDITION_LABELS[x.stat])+' +'+x.gain+' pkt proc.</p><b>Ilość: '+p.supplies[x.id]+'</b><p>Odsprzedaż: 50% ceny zakupu (zaokrąglenie do grosza w dół)</p><div class="supply-actions"><button data-supply-use="'+esc(x.id)+'" '+(busy||p[x.stat]>=100?'disabled':'')+'>Użyj</button> <button data-supply-sell="'+esc(x.id)+'" data-quantity="1" '+(busy?'disabled':'')+'>Sprzedaj 1 · '+money(Math.floor(x.priceCents/2))+'</button> '+(p.supplies[x.id]>1?'<button data-supply-sell="'+esc(x.id)+'" data-quantity="'+p.supplies[x.id]+'" '+(busy?'disabled':'')+'>Sprzedaj wszystkie · '+money(Math.floor(x.priceCents*p.supplies[x.id]/2))+'</button>':'')+'</div></div></article>').join("");
 const findHtml=(inventoryFilter==="all"||inventoryFilter==="collectibles")?finds.map(x=>collectibleCard(x,p,false)).join(""):"";
 $("#inventoryItems").innerHTML=supplyHtml+findHtml||"<p>Nie masz przedmiotów w tej kategorii.</p>";
 $("#inventoryShop").textContent=inventoryFilter==="collectibles"?"Lombard":"Sklep";
 document.querySelectorAll("[data-open-lombard]").forEach(b=>b.onclick=()=>openCityView("lombard"));
 if(cityView==="lombard")renderLombard();
 document.querySelectorAll("#inventoryItems [data-supply-use]").forEach(b=>b.onclick=()=>perform("/api/inventory/use",{id:b.dataset.supplyUse}));
 document.querySelectorAll("#inventoryItems [data-supply-sell]").forEach(b=>b.onclick=()=>{const quantity=Number(b.dataset.quantity);if(quantity===1||confirm("Sprzedać wszystkie "+quantity+" szt.?"))perform("/api/inventory/sell",{id:b.dataset.supplySell,quantity});});
}
async function loadInventoryHistory(){if(!player)return;const id=player.id;try{$("#inventoryHistory").textContent="Wczytywanie…";const d=await api("/api/inventory");if(player?.id!==id)return;$("#inventoryHistory").innerHTML=(d.history||[]).map(r=>'<div><span>'+esc(r.district||"Zbieranie puszek")+'<small>'+new Date(r.date).toLocaleString("pl-PL")+'</small><small>'+esc(r.items===null?"Szczegóły znalezisk nie były jeszcze zapisywane":r.items.length?r.items.map(x=>x.name+" ×"+x.quantity).join(", "):"Bez dodatkowych znalezisk")+'</small></span><b>+'+r.cans+' puszek</b></div>').join("")||"<p>Brak zakończonych tras.</p>"}catch(e){$("#inventoryHistory").textContent="Historia chwilowo niedostępna."}}

setInterval(tick,1000);
async function perform(url,body){if(busy)return;busy=true;renderMap();renderScrap();try{const d=await api(url,{method:"POST",body:JSON.stringify(body||{})});if(Object.hasOwn(d,"job"))setJob(d);if(d.player){renderPlayer(d.player);}if(d.market)setMarket(d.market);$("#gameMsg").textContent=d.message||"";}catch(e){$("#gameMsg").textContent=e.message;if(url.includes("/cans/sell"))await loadMarket();try{const d=await api("/api/me");if(d.player){setJob(d);renderPlayer(d.player)}}catch{}}finally{busy=false;renderMap();renderScrap();renderCondition();renderInventory();renderWeapons();if(!market)loadMarket()}}
$("#startCollect").onclick=()=>perform("/api/collection/start",{district:player.district.id,minutes:duration(),rentCart:$("#rentCart").checked});
$("#travelTicket").onclick=()=>perform("/api/districts/travel",{district:selectedId,mode:"ticket"});
$("#travelFree").onclick=()=>perform("/api/districts/travel",{district:selectedId,mode:"free"});
$("#journeyMap").onclick=()=>openCityView("map");
function journeyTick(){
 const t=player?.journey;
 $("#journeyBanner").classList.toggle("hidden",!t);
 if(!t)return;
 const remaining=Date.parse(t.endsAt)-(Date.now()+clockOffset),text=remaining>0?countdown(remaining):"Dojeżdżasz…";
 $("#journeyBannerText").textContent="W drodze: "+t.destination.name+" · "+text;
 $("#journeyDestination").textContent=t.origin.name+" → "+t.destination.name;
 $("#journeyClock").textContent=text;
}
$("#begDistrict").onclick=()=>perform("/api/action/beg",{district:player.district.id});
$("#claimCollect").onclick=()=>perform("/api/collection/claim");
$("#cancelCollect").onclick=()=>{if(confirm("Przerwać zbieranie? Nie otrzymasz puszek ani XP."))perform("/api/collection/cancel")};
function marketTick(){if(!market)return;const remaining=market.nextAt-(Date.now()+clockOffset);$("#marketClock").textContent=countdown(remaining).slice(3);if(player&&remaining<=0&&!marketLoading&&Date.now()-lastMarketAttempt>3000)loadMarket()}
function setMarket(data){if(!data||player&&data.district!==player.district.id)return;market=data;clockOffset=data.serverNow-Date.now();const difference=data.priceCents-data.previousPriceCents;$("#marketTrend").textContent=(difference>0?"+":"")+difference+" gr od poprzedniego kursu";$("#marketTrend").className=difference>=0?"market-up":"market-down";$("#marketBars").replaceChildren(...data.history.map(x=>{const b=document.createElement("div");b.className="market-bar";b.style.height=(x.priceCents/20*100)+"%";b.title=x.priceCents+" gr";b.textContent=x.priceCents;b.setAttribute("aria-label",x.priceCents+" groszy");return b}));renderScrap();updateEstimate();marketTick()}
async function loadMarket(){if(marketLoading)return;marketLoading=true;lastMarketAttempt=Date.now();try{setMarket(await api("/api/market"))}catch(e){if(!market)$("#canPrice").textContent="Brak kursu"}finally{marketLoading=false;if(player&&!market&&Date.now()-lastMarketAttempt<3000)setTimeout(()=>{if(player&&!market)loadMarket()},3000)}}
setInterval(()=>{if(player&&cityView==="scrap"&&$("#page-city").classList.contains("active"))loadMarket()},30000);
function renderScrap(){if(!player)return;$("#scrapDistrict").textContent=player.district.name;renderDistrictPrices();$("#ownedCans").textContent=player.cans;$("#canPrice").textContent=market?market.priceCents+" gr ("+money(market.priceCents)+")":"—";const el=$("#sellQuantity");el.max=player.cans;el.disabled=player.cans===0||busy||!!player.journey;$("#sellAll").disabled=player.cans===0||busy||!!player.journey;if(Number(el.value)>player.cans||Number(el.value)<1)el.value=player.cans?Math.min(player.cans,Math.max(1,Number(el.value)||1)):0;const qty=Number(el.value);const valid=Number.isInteger(qty)&&qty>=1&&qty<=player.cans;$("#sellTotal").textContent=money(valid&&market?qty*market.priceCents:0);$("#sellCans").disabled=busy||!valid||!market||!!player.journey}
$("#sellQuantity").oninput=()=>{const qty=Number($("#sellQuantity").value);const ok=player&&Number.isInteger(qty)&&qty>=1&&qty<=player.cans;$("#sellTotal").textContent=money(ok&&market?qty*market.priceCents:0);$("#sellCans").disabled=busy||!ok||!market||!!player.journey};
$("#sellAll").onclick=()=>{$("#sellQuantity").value=player.cans;renderScrap()};
$("#sellCans").onclick=()=>perform("/api/cans/sell",{quantity:Number($("#sellQuantity").value),tick:market?.tick,district:market?.district,priceCents:market?.priceCents});
async function loadDistricts(force=false){if(districtsLoading||districts.length&&!force)return;districtsLoading=true;potentialPollAt=Date.now();try{const d=await api("/api/districts");districts=d.districts;potentialNextAt=d.potentialNextAt||0;if(Number.isFinite(d.serverNow))clockOffset=d.serverNow-Date.now();renderMap();renderScrap();if(cityView==="map")drawImageMap()}catch(e){if(!districts.length)$("#gameMsg").textContent="Nie udało się wczytać mapy. Odśwież stronę."}finally{districtsLoading=false}}

async function refresh(){const d=await api("/api/me");if(!d.player){player=null;job=null;showAuth();if(sharedId48())openPublic48(sharedId48(),true);return}selectedId=d.player.district.id;setJob(d);renderPlayer(d.player);showGame();presencePaused=false;loadPvp();loadPresence();loadChat();loadMail();navigate("city");await loadDistricts(true);loadMarket();loadNews();openCityView(cityView);if(sharedId48())openPublic48(sharedId48());if(typeof premiumReturn81==="function")premiumReturn81()}
function authMode57(value){
 mode=value==="register"?"register":"login";const reg=mode==="register",u=$("#authUsername57"),email=$("#authEmail57");
 $("#authUsernameLabel57").textContent=reg?"Nazwa menela":"Login lub e-mail";u.maxLength=reg?20:254;u.minLength=reg?3:1;
 $("#authEmailLabel57").classList.toggle("hidden",!reg);email.disabled=!reg;email.required=reg;
 $("#authForm input[name=password]").autocomplete=reg?"new-password":"current-password";
 document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.mode===mode));
 $("#authSubmit").textContent=reg?"Załóż konto":"Wejdź do gry";$("#authMsg").textContent="";
}
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>authMode57(b.dataset.mode));
$("#authForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),button=$("#authSubmit");button.disabled=true;
 try{const d=await api("/api/"+mode,{method:"POST",body:JSON.stringify({username:f.get("username"),password:f.get("password"),email:f.get("email"),ref:new URLSearchParams(location.search).get("ref")})});
 if(d.pending){const address=f.get("email");e.target.reset();authMode57("login");$("#authUsername57").value=address||"";$("#resend57").elements.email.value=address||"";$("#authMsg").textContent=d.message;return}
 e.target.reset();await refresh()}catch(err){$("#authMsg").textContent=err.message}finally{button.disabled=false}};
$("#resend57").onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{const d=await api("/api/email/resend",{method:"POST",body:JSON.stringify({email:new FormData(e.target).get("email")})});$("#authMsg").textContent=d.message}catch(err){$("#authMsg").textContent=err.message}finally{if(b)b.disabled=false}};
async function logout(){setRankingTab("players",false);for(const [kind,state] of Object.entries(rankingState)){state.page=0;state.sort=kind==="players"?"xp":"points";state.dir="desc";state.request++}equipment55=null;market55=null;events55=null;crafting48=null;gang48=null;pet48=null;profileEditId=null;publicProfileId=null;potentialNextAt=0;potentialPollAt=0;districts=[];inventoryFilter=shopFilter="all";inventorySection="items";gangView="own";careerData=null;pvpData=null;selectedPvpReport=null;pvpView="fight";gangData=null;achievementData=[];gearCatalog=[];inventoryData=[];skillCatalog=[];market=null;melinaCatalog=[];melinaHomes=[];melinaSlots=[];melinaView="bed";petCatalog=[];presencePaused=true;await presenceRequest;try{await api("/api/logout",{method:"POST"})}catch(e){presencePaused=false;loadPresence();$("#gameMsg").textContent=e.message;return}$("#onlineCount").textContent="—";player=null;job=null;chatSignature=null;mailData=null;mailPeer=null;threadSignature="";mailView="overview";$("#mailOverview").classList.remove("hidden");$("#mailConversation").classList.add("hidden");$("#mailCompose").classList.add("hidden");selectMailFilter("threads");selectChat("public");$("#mailBadge").classList.add("hidden");$("#mailThreadList").replaceChildren();$("#mailInvites").replaceChildren();$("#mailThreadMessages").replaceChildren();$("#mailInput").value="";$("#mailReplyInput").value="";$("#chatMessages").replaceChildren();cityView="yard";showAuth()}$("#settingsLogout").onclick=logout;
function renderDistrictPrices(){
 const el=$("#districtPrices");if(!player)return;
 if(!player.skills?.levels?.wise){el.innerHTML='<p class="skill-note">Naucz się Wszechwiedzącego w zakładce Szkolenia, aby porównać kursy wszystkich dzielnic.</p>';return;}
 if(!market?.districtPrices){el.textContent="Wczytywanie kursów dzielnic…";return;}
 el.innerHTML='<h2>Kursy w całym Szczecinie</h2><div class="remote-price-grid">'+[...market.districtPrices].sort((a,b)=>b.priceCents-a.priceCents).map(d=>'<div class="'+(d.id===player.district.id?'current-price':'')+'"><span>'+esc(d.name)+(d.minLevel>player.level?' (poz. '+d.minLevel+')':'')+'</span><b>'+d.priceCents+' gr</b></div>').join("")+'</div><p class="skill-note">Sprzedawać możesz w skupie dzielnicy, w której aktualnie przebywasz.</p>';
}
async function loadSkills(){
 try{const d=await api("/api/skills");if(!player||d.player.id!==player.id)return;skillCatalog=d.catalog;renderPlayer(d.player)}catch(e){$("#skillCards").textContent="Nie udało się wczytać umiejętności. Spróbuj ponownie."}
}
function skillEffect(id,lvl){
 if(!lvl)return "Brak bonusu";
 if(id==="dexterity")return "+"+lvl*2+"% do puszek";if(id==="education")return "−"+lvl+"% czasu nauki";if(id==="music")return "+"+lvl*5+"% nagrody muzycznej";if(id==="pickpocket")return "+"+lvl*2+" pkt proc. szansy akcji";if(id==="eagle")return "+"+lvl*5+"% do puszek";
 if(id==="wise")return "Podgląd cen wszystkich skupów";
 if(id==="focus")return "−"+lvl*5+"% czasu nauki";
 if(id==="attack")return "+"+lvl+" ataku";
 if(id==="defense")return "+"+lvl+" obrony";
 if(id==="resourceful")return "+"+lvl*3+"% do datków";
 if(id==="contacts")return lvl>=15?"Dostęp do kwatery":lvl>=8?"Dostęp do domku na działkach":lvl>=3?"Dostęp do budki kolejarskiej":"Znajomości "+lvl+" / 3 do budki";
 return "";
}
function renderSkills(){
 if(!player)return;
 $("#skillCash").textContent=money(player.cashCents);$("#powerOverview").textContent=player.energy+" / "+player.powerMax+" MP";$("#powerBar").max=player.powerMax;$("#powerBar").value=player.energy;$("#powerDaily").textContent="+"+player.comfort+" MP";
 const training=player.skills?.training,queue=player.skills?.queue,queues=player.skills?.queues||(queue?[queue]:[]),queueFull=queues.length>=(player.skills?.queueLimit||1);$("#skillTraining").classList.toggle("hidden",!training);
 $("#skillQueue72").classList.toggle("hidden",!queue);if(queue){$("#skillQueueLabel72").textContent="W kolejce ("+queues.length+"/"+(player.skills?.queueLimit||1)+"): "+queues.map(q=>(skillCatalog.find(s=>s.id===q.id)?.name||q.id)+" · poz. "+q.level).join(" → ");$("#skillQueueClock72").textContent="Czas: "+fullDuration(queue.durationSeconds)+" · opłacono "+money(queue.priceCents)+" · start po poprzednim szkoleniu";$("#cancelQueue72").disabled=skillBusy;}
 if(!skillCatalog.length)return;
 const opened=new Set([...document.querySelectorAll("#skillCards details[open]")].map(x=>x.dataset.skill));
 const groups=[["Atak i sprawność",["attack","defense","dexterity"]],["Edukacja",["resourceful","education"]],["Zdolności",["music","focus","pickpocket","contacts"]],["Specjalizacje",["eagle","wise"]]], filters={economy:["eagle","resourceful","dexterity","music","pickpocket"],knowledge:["wise","contacts","focus","education"],combat:["attack","defense","dexterity"]};
 const selected=skillView==="all"?groups:[[null,filters[skillView]||[]]];
 const row=s=>{
 const lvl=player.skills?.levels?.[s.id]||0,next=player.skills?.quotes?.[s.id],active=training?.id===s.id,bonus=skillEffect(s.id,lvl),pct=s.unlimited?0:Math.min(100,Math.round(lvl/s.levels.length*100));
 const button=next?'<button data-learn="'+esc(s.id)+'" '+(queueFull||skillBusy||player.cashCents<next.priceCents?'disabled':'')+'>'+(queueFull?'Kolejka pełna':player.cashCents<next.priceCents?'Brak gotówki':training?'Dodaj do kolejki':'Zacznij szkolenie')+'</button>':'<b class="skill-max">Maksymalny poziom</b>';
 const bar=s.unlimited?'<div class="skill-progress unlimited" aria-label="Bez limitu poziomów"><b>∞</b></div>':'<div class="skill-progress '+(pct===100?'full':'')+'" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+pct+'%"></span><b>'+pct+'%</b></div>';
 return '<article class="skill-card skill-row"><div class="skill-thumb">'+photo34('skill-'+s.id,s.name,'skill-art','<span class="skill-art skill-'+s.id+'" role="img" aria-label="'+esc(s.name)+'"></span>')+'</div><div class="skill-row-detail"><h2>'+esc(s.name)+'</h2>'+bar+'<p>'+esc(s.description)+'</p><strong>'+esc(bonus)+'</strong>'+(next?'<p>Następny poziom: <b>'+money(next.priceCents)+'</b><br>Czas trwania: '+fullDuration(next.durationSeconds)+'<br><small>Premia nauki bandy doliczana na starcie.</small></p>':'<p>Najwyższy poziom osiągnięty.'+(lvl>s.levels.length?' Zachowano wcześniejszy poziom.':'')+'</p>')+'</div><div class="skill-row-control"><b>'+lvl+' / '+(s.unlimited?'∞':s.levels.length)+'</b>'+button+'</div>'+(s.unlimited?'':'<details data-skill="'+s.id+'" '+(opened.has(s.id)?'open':'')+'><summary>Przegląd poziomów</summary><div class="skill-levels">'+s.levels.map(l=>'<div class="'+(l.level<=lvl?'learned':'')+'"><b>Poz. '+l.level+'</b><span>'+money(l.priceCents)+' · '+l.minutes+' min</span><span>'+skillEffect(s.id,l.level)+'</span></div>').join("")+'</div></details>')+'</article>';
 };
 $("#skillCards").innerHTML=selected.map(([title,ids])=>(title?'<h2 class="skill-section">'+title+'</h2>':'')+ids.map(id=>skillCatalog.find(s=>s.id===id)).filter(Boolean).map(row).join("")).join("");
 document.querySelectorAll("[data-learn]").forEach(b=>b.onclick=async()=>{if(skillBusy)return;skillBusy=true;renderSkills();try{const d=await api("/api/skills/start",{method:"POST",body:JSON.stringify({id:b.dataset.learn})});renderPlayer(d.player);$("#gameMsg").textContent=d.message}catch(e){$("#gameMsg").textContent=e.message}finally{skillBusy=false;renderSkills()}});
 skillTick();
}
function renderPowerClock(now=Date.now()+clockOffset){
 if(!player)return;
 const full=player.energy>=player.powerMax,remaining=Math.max(0,(player.powerNextAt||now)-now);
 const gain=Math.min(player.powerMax-player.energy,player.powerNextGain||4);
 const text=full?"Pełny zapas":remaining>0?"+"+gain+" MP za "+countdown(remaining).replace(/^00:/,""):"Regeneracja…";
 $("#energyNext").textContent=text;
 $("#powerNextClock").textContent=full?"MP jest pełne":text;
}
function skillTick(){
 if(!player)return;
 const training=player.skills?.training,queue=player.skills?.queue,now=Date.now()+clockOffset;
 if(queue&&training){$("#skillQueueClock72").textContent="Start za "+fullDuration(Math.max(0,Date.parse(training.endsAt)-now)/1000)+" · czas nauki "+fullDuration(queue.durationSeconds)+" · opłacono "+money(queue.priceCents);}
 renderPowerClock(now);
 if(training){const remain=Date.parse(training.endsAt)-now;const name=skillCatalog.find(x=>x.id===training.id)?.name||(training.id==="eagle"?"Sokole Oko":"Wszechwiedzący");$("#skillTrainingClock").textContent="Nauka: "+name+" · "+(remain>0?fullDuration(remain/1000):"Ukończono, zapisuję…");$("#focusTraining").disabled=skillBusy||!!training.focused||player.energy<5||remain<60000;$("#focusTraining").textContent=training.focused?"Koncentracja wykorzystana":"Koncentracja · 5 MP";$("#cancelTraining").disabled=skillBusy||remain<=0;$("#trainingHelp").textContent="Koncentracja skraca pozostały czas o 20% (raz na szkolenie). Przerwanie: zwrot "+money(training.refundCents||0)+". ";}
 const due=(player.energy<player.powerMax&&player.powerNextAt&&player.powerNextAt<=now)||(player.activeDefense?.endsAt&&Date.parse(player.activeDefense.endsAt)<=now)||(player.petTraining?.active&&player.petTraining.active.endsAt<=now)||(player.petTraining?.secondary&&player.petTraining.secondary.endsAt<=now)||(training&&Date.parse(training.endsAt)<=now)||(player.journey&&Date.parse(player.journey.endsAt)<=now);
 if(!statePolling&&!busy&&!skillBusy&&!melinaBusy&&!petBusy&&!featureBusy&&Date.now()-skillPollAt>(due?3000:30000)){
  skillPollAt=Date.now();statePolling=true;const id=player.id;
  api("/api/me").then(d=>{if(player?.id===id&&d.player&&!busy&&!skillBusy&&!melinaBusy&&!petBusy&&!featureBusy){const wise=player.skills?.levels?.wise;setJob(d);renderPlayer(d.player);if(wise!==player.skills?.levels?.wise)loadMarket()}}).catch(()=>{}).finally(()=>{statePolling=false});
 }
}
async function trainingAction(action){if(skillBusy||!player)return;skillBusy=true;renderSkills();try{const d=await api("/api/skills/"+action,{method:"POST",body:JSON.stringify(action==="focus"?{activity:$("#focusActivity56")?.value||"none"}:action==="cancel-queue"?{id:player.skills.queue?.id,level:player.skills.queue?.level}:{endsAt:player.skills.training?.endsAt})});renderPlayer(d.player);$("#gameMsg").textContent=d.message}catch(e){$("#gameMsg").textContent=e.message}finally{skillBusy=false;renderSkills()}}
$("#focusTraining").onclick=()=>trainingAction("focus");
$("#cancelTraining").onclick=()=>{if(confirm("Przerwać naukę? Odzyskasz 80% kosztu. Oczekująca nauka tej samej umiejętności zostanie również anulowana z pełnym zwrotem."))trainingAction("cancel")};
$("#cancelQueue72").onclick=()=>{if(confirm("Usunąć szkolenie z kolejki? Otrzymasz pełny zwrot kosztu."))trainingAction("cancel-queue")};
$("#begSpotsLink").onclick=()=>{$("#begSpotHeading").scrollIntoView?.({behavior:"smooth",block:"start"})};
function openScrapSale(){ $("#scrapSale").classList.remove("hidden");$("#scrapWindow").setAttribute("aria-expanded","true");}
function closeScrapSale(){ $("#scrapSale").classList.add("hidden");$("#scrapWindow").setAttribute("aria-expanded","false");if($("#scrapSale").contains?.(document.activeElement))document.activeElement.blur?.();}
const scrapService=$("#scrapService");
scrapService.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"||e.pointerType==="pen")openScrapSale()});
scrapService.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"||e.pointerType==="pen")closeScrapSale()});
$("#scrapWindow").onclick=e=>{if(e?.pointerType==="touch"&&!$("#scrapSale").classList.contains("hidden"))closeScrapSale();else openScrapSale()};
$("#scrapClose").onclick=()=>{closeScrapSale();$("#scrapWindow").focus?.()};
scrapService.addEventListener("focusout",e=>{if(e.relatedTarget&&!scrapService.contains(e.relatedTarget)&&!scrapService.matches(":hover"))closeScrapSale()});
document.addEventListener?.("pointerdown",e=>{if(cityView==="scrap"&&!scrapService.contains(e.target))closeScrapSale()});
document.addEventListener?.("keydown",e=>{if(e.key==="Escape"){if(cityView==="scrap")closeScrapSale();}});
async function loadPets(){try{const d=await api("/api/pets");petCatalog=d.pets;renderPets()}catch(e){$("#petCatalogue").textContent="Nie udało się wczytać zwierząt. Spróbuj ponownie."}}
function collectionBonus(){return (player?.melina?.collectionBonus||0)+(player?.skills?.levels?.eagle||0)*5+(player?.skills?.levels?.dexterity||0)*2+(player?.bagBonus||0)+(player?.expansion48?.bonus?.collection||0)}
function donationBonus(){return (player?.pet?.donationBonus||0)+(player?.melina?.donationBonus||0)+(player?.skills?.levels?.resourceful||0)*3+Math.max(0,(player?.petRank||0)-1)+(player?.begContainer?.bonus||0)+(player?.expansion48?.bonus?.donation||0)+(player?.expansion55?.bonus?.donation||0)}
function melinaArt(item){if(item.zkPrice)return '<img class="melina-art real-photo34" src="'+esc(item.photo)+'" alt="'+esc(item.name)+'" data-fallback82="'+esc(item.fallback||"/images/photos-v34/cot.webp")+'">';return photo34(item.id,item.name,"melina-art",'<div class="melina-art melina-art-'+esc(item.id)+'" role="img" aria-label="'+esc(item.name)+'"></div>')}
function melinaStats(item){return '<div class="melina-stats"><span> Puszki <b>+'+item.collectionBonus+'%</b></span><span>Datki <b>+'+item.donationBonus+'%</b></span><span>Limit MP <b>+'+item.powerCapacity+'</b></span><span>Komfort <b>+'+item.comfort+'</b></span></div>'}
async function loadMelina(){
  try{const d=await api("/api/melina");melinaCatalog=d.items;melinaSlots=d.slots;melinaHomes=d.homes||[];renderMelina()}catch(e){$("#melinaCatalogue").textContent="Nie udało się wczytać wyposażenia. Spróbuj ponownie."}
}
async function updateMelina(action,id){
  if(melinaBusy||!player)return;melinaBusy=true;renderMelina();
  try{const d=await api("/api/melina/"+action,{method:"POST",body:JSON.stringify(action==="wash"?{mode:id}:{id})});renderPlayer(d.player);$("#gameMsg").textContent=d.message}
  catch(e){$("#gameMsg").textContent=e.message}
  finally{melinaBusy=false;renderMelina()}
}
const stuffPhoto=(item,kind)=>'<img class="street-photo" src="/images/street-v32/'+esc(item.photo||item.key)+'.webp" alt="'+esc(item.name)+'" decoding="async">';
const newPhoto=(key,name,cls="street-photo")=>'<img class="'+cls+'" src="/images/photos-v36/'+esc(key)+'.webp" alt="'+esc(name)+'" loading="lazy" decoding="async">';
let weaponTab="attack";
function currentDefense(p=player){const a=p?.activeDefense;return a&&(!a.endsAt||Date.parse(a.endsAt)>Date.now()+clockOffset)?a:null;}
function defenseDuration(x){return x.minutes?"Maks. "+fullDuration(x.minutes*60)+" lub do obrony":"Do następnej obrony";}
function defenseBonuses(x){return x.defense?"🛡 Obrona +"+x.defense:"Zręczność w obronie +"+x.dexterity;}
function renderWeapons(){
 if(!player)return;const p=player,owned=new Set(p.ownedWeapons||[]),protection=currentDefense(p),def=weaponTab==="defense";
 $("#weaponCash").textContent=money(p.cashCents);
 $("#weaponAttackTab").classList.toggle("selected",!def);$("#weaponDefenseTab").classList.toggle("selected",def);
 $("#weaponsOwnedLabel").classList.toggle("hidden",def);
 $("#weaponCategoryHelp").textContent=def?"Ochrona działa tylko podczas obrony przed innym graczem. Możesz aktywować jeden przedmiot naraz. Znika po obronie lub po upływie czasu.":"Broń ofensywna jest trwałym wyposażeniem i zwiększa siłę ataku.";
 if(def){
 $("#weaponList").innerHTML=(p.defenseCatalog||[]).map(x=>{
 const active=protection?.key===x.key,poor=p.cashCents<x.priceCents;
 return '<article class="street-shop-card">'+newPhoto(x.photo,x.name)+'<div><h3>'+esc(x.name)+'</h3><p>'+esc(x.description)+'</p><b class="street-stat defense-stat">'+defenseBonuses(x)+'</b><p>'+esc(defenseDuration(x))+(active&&protection.endsAt?' · Pozostało '+fullDuration((Date.parse(protection.endsAt)-Date.now()-clockOffset)/1000):'')+'</p><button data-defense-buy="'+esc(x.key)+'" '+(protection||poor||busy?'disabled':'')+'>'+(active?'Aktywna ochrona':protection?'Masz aktywną ochronę':'Kup za '+money(x.priceCents))+'</button>'+(poor&&!protection?'<small> Brakuje '+money(x.priceCents-p.cashCents)+'</small>':'')+'</div></article>';
 }).join("");
 document.querySelectorAll("[data-defense-buy]").forEach(b=>b.onclick=()=>perform("/api/weapons/defense/buy",{id:b.dataset.defenseBuy}));
 }else{
 $("#weaponList").innerHTML=(p.weaponCatalog||[]).filter(x=>!$("#weaponsOwned").checked||owned.has(x.key)).map(x=>{
 const has=owned.has(x.key),active=p.weapon?.key===x.key,poor=p.cashCents<x.priceCents;
 return '<article class="street-shop-card">'+stuffPhoto(x,"weapon")+'<div><h3>'+esc(x.name)+'</h3><p>'+esc(x.description)+'</p><b class="street-stat attack-stat">⚔ Atak +'+x.attack+'</b><p>'+money(x.priceCents)+(has?' · Kupiony':'')+'</p><button data-weapon="'+esc(x.key)+'" data-weapon-action="'+(has?'equip':'buy')+'" '+(active||(!has&&poor)||busy?'disabled':'')+'>'+(active?'Wyposażony':has?'Wyposaż':'Kup za '+money(x.priceCents))+'</button>'+(has?'<button data-weapon-sell56="'+esc(x.key)+'">Sprzedaj za '+money(Math.floor(x.priceCents/2))+'</button>':'')+(poor&&!has?'<small> Brakuje '+money(x.priceCents-p.cashCents)+'</small>':'')+'</div></article>';
 }).join("")||"<p>Nie masz jeszcze broni.</p>";
 document.querySelectorAll("[data-weapon]").forEach(b=>b.onclick=()=>perform("/api/weapons/"+b.dataset.weaponAction,{id:b.dataset.weapon}));document.querySelectorAll("[data-weapon-sell56]").forEach(b=>b.onclick=()=>{if(confirm("Sprzedać broń za połowę ceny?"))featureAction("/api/56/weapon/sell",{id:b.dataset.weaponSell56},renderWeapons)});
 }
}
$("#weaponsOwned").onchange=renderWeapons;
$("#weaponAttackTab").onclick=()=>{weaponTab="attack";renderWeapons()};
$("#weaponDefenseTab").onclick=()=>{weaponTab="defense";renderWeapons()};
function renderBegSpots(){
 if(!player)return;const p=player;
 const rows=p.begSpots?.length?p.begSpots:(careerData?.spots||[]);
 const cards=rows.map(s=>{
 const current=s.id===p.begSpot?.id;
 return '<article class="street-shop-card beg-place '+(current?'current-home':'')+'"><img class="street-photo beg-place-photo" src="/images/photos-v36/spot-'+Number(s.id)+'.webp" alt="'+esc(s.name)+'" width="136" height="112" decoding="async"><div><h3>'+esc(s.name)+'</h3><p>'+esc(s.description||"")+'</p><b class="street-stat">💵 +'+money(s.bonusCents||0)+' za zbiórkę</b><p>'+(current?'Aktualnie tutaj żebrzesz':'Dostępne bez opłat')+'</p><button data-spot-go="'+s.id+'" '+(current||busy?'disabled':'')+'>'+(current?'Jesteś tutaj':'Idź')+'</button></div></article>';
 }).join("");
 for(const id of ["cityBegSpotCards","begSpotCards"]){const el=$("#"+id);if(el&&el.dataset.markup!==cards){el.innerHTML=cards;el.dataset.markup=cards;}}
 document.querySelectorAll("[data-spot-go]").forEach(b=>b.onclick=()=>perform("/api/beg-spot/go",{id:Number(b.dataset.spotGo)}));
}
function renderMelina(){
  if(!player)return;
  $("#melinaCash").textContent=money(player.cashCents);
  $("#melinaHome").textContent="Poziom "+player.melina.home.level+" · "+player.melina.home.name;
  renderHygieneControls();
  const currentHome=player.melina.home.key,ownedHome=new Set(player.ownedHomes||[]);
  $("#melinaHomes").innerHTML=melinaHomes.map(h=>{
    const current=h.key===currentHome,has=ownedHome.has(h.key),poor=!has&&player.cashCents<h.priceCents,away=h.district&&h.district!==player.district.id,area=districts.find(d=>d.id===h.district)?.name||({"pogodno":"Pogodno","centrum":"Centrum","dabie":"Dąbie","warszewo":"Warszewo","bukowe":"Bukowe-Klęskowo","skolwin":"Skolwin","krzekowo":"Krzekowo-Bezrzecze","stare-miasto":"Stare Miasto","pomorzany":"Pomorzany"}[h.district])||"Dostępne wszędzie";
    const label=current?"Zamieszkany":away?"Dojedź do dzielnicy":has?"Zamieszkaj":h.priceCents?"Kup za "+money(h.priceCents):"Zamieszkaj";
    return '<article class="home-card street-shop-card '+(current?'current-home':'')+'">'+stuffPhoto(h,"home")+'<div class="home-copy"><h3>'+esc(h.name)+'</h3><p>'+esc(h.description)+'</p><p>Dzielnica: '+esc(area)+'</p><b class="street-stat defense-stat">🛡 Obrona +'+h.defense+'</b><div class="home-benefits"><span>Baza '+h.basePower+' MP</span><span>Limit '+h.cap+' MP</span></div><p class="home-req">'+(has?'Posiadasz':h.priceCents?money(h.priceCents):'Za darmo')+'</p><button '+(away&&!current?'data-home-route="'+esc(h.district)+'"':'data-home="'+esc(h.key)+'"')+' '+(current||(!away&&poor)||melinaBusy?'disabled':'')+'>'+label+'</button></div></article>';
  }).join("");
  document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>updateMelina("upgrade",b.dataset.home));
  document.querySelectorAll("[data-home-route]").forEach(b=>b.onclick=()=>{openCityView("map");selectDistrict(b.dataset.homeRoute)});
  $("#melinaCansBonus").textContent="+"+(player.melina?.collectionBonus||0)+"%";$("#melinaPowerMax").textContent=player.powerMax;$("#melinaComfort").textContent="+"+player.comfort+" MP";
  $("#melinaDonationBonus").textContent="+"+(player.melina?.donationBonus||0)+"%";
  if(!melinaCatalog.length)return;
  const owned=new Set(player.melina?.owned||[]),equipped=new Map((player.melina?.items||[]).map(x=>[x.slot,x]));
  $("#melinaRoom").innerHTML=melinaSlots.map(slot=>{
    const item=equipped.get(slot.id);
    return '<div class="melina-slot"><h3>'+esc(slot.name)+'</h3>'+(item?melinaArt(item)+'<b>'+esc(item.name)+'</b>'+melinaStats(item):'<div class="melina-empty">Puste miejsce</div><b>Brak wyposażenia</b>')+'</div>';
  }).join("");
  $("#melinaTabs").innerHTML=melinaSlots.map(s=>'<button class="'+(s.id===melinaView?'selected':'')+'" type="button" data-melina-tab="'+esc(s.id)+'" aria-pressed="'+(s.id===melinaView)+'">'+esc(s.name)+'</button>').join("");
  document.querySelectorAll("[data-melina-tab]").forEach(b=>b.onclick=()=>{melinaView=b.dataset.melinaTab;renderMelina()});
  const list=melinaCatalog.filter(x=>(!x.zkPrice||owned.has(x.id))&&(melinaView===x.slot)&&(!$("#melinaAvailable").checked||player.cashCents>=x.priceCents||owned.has(x.id)));
  $("#melinaCatalogue").innerHTML=list.map(item=>{
    const has=owned.has(item.id),active=equipped.get(item.slot)?.id===item.id,poor=!has&&player.cashCents<item.priceCents;
    const label=active?"Schowaj":has?"Ustaw w melinie":poor?"Brakuje "+money(item.priceCents-player.cashCents):"Kup i ustaw";
    return '<article class="melina-card '+(active?'melina-equipped':'')+'">'+melinaArt(item)+'<div class="melina-card-copy"><h3>'+esc(item.name)+'</h3><p>'+esc(item.description)+'</p>'+melinaStats(item)+'<div class="pet-price"><b>'+(item.zkPrice?item.zkPrice+" ZK":money(item.priceCents))+'</b></div><button data-melina-item="'+esc(item.id)+'" data-melina-action="'+(active?'remove':has?'equip':'buy')+'" '+(poor||melinaBusy?'disabled':'')+'>'+label+'</button></div></article>'
  }).join("")||"<p>Nie masz jeszcze dostępu do przedmiotów w tej kategorii.</p>";
  document.querySelectorAll("[data-melina-item]").forEach(b=>b.onclick=()=>updateMelina(b.dataset.melinaAction,b.dataset.melinaItem));
}
const CONDITION_LABELS={hunger:"Najedzenie",intoxication:"Upojenie",nicotine:"Nikotyna",cleanliness:"Higiena"};
const CONDITION_CATEGORIES={hunger:"Jedzenie",intoxication:"Alkohol",nicotine:"Papierosy"};
function selectSupplyFilter(selector,key,value){document.querySelectorAll(selector).forEach(b=>{const selected=b.dataset[key]===value;b.classList.toggle("selected",selected);b.setAttribute("aria-pressed",String(selected))});}
function openCondition(key){
 if(key==="cleanliness"){openHygiene();return;}
 if(!Object.hasOwn(CONDITION_CATEGORIES,key))return;
 inventoryFilter=key;inventorySection="items";navigate("inventory");
}
function selectInventorySection(view){
 inventorySection=view;
 $("#inventoryItemsPane").classList.toggle("hidden",view!=="items");
 $("#craftingPanel").classList.toggle("hidden",!["relics","craft"].includes(view));
 $("#inventoryHistoryPane").classList.toggle("hidden",view!=="history");
 $("#inventoryShop").classList.toggle("hidden",view!=="items");
 $("#craftingBody").dataset.view=view;
 for(const [id,key] of [["inventoryRelicsTab","relics"],["inventoryCraftTab","craft"],["inventoryHistoryTab","history"]]){const b=$("#"+id);b.classList.toggle("selected",view===key);b.setAttribute("aria-pressed",String(view===key))}
 renderInventory();
}
document.querySelectorAll("[data-inventory-filter]").forEach(b=>b.onclick=()=>{inventoryFilter=b.dataset.inventoryFilter;selectInventorySection("items")});
document.querySelectorAll("[data-inventory-section]").forEach(b=>b.onclick=()=>{selectInventorySection(b.dataset.inventorySection);if(inventorySection==="history")loadInventoryHistory();else loadCraft48()});
document.querySelectorAll("[data-shop-filter]").forEach(b=>b.onclick=()=>{shopFilter=b.dataset.shopFilter;renderCondition()});
$("#inventoryShop").onclick=()=>inventoryFilter==="collectibles"?openCityView("lombard"):openCityView("supplies",inventoryFilter);

function renderCondition(){
 if(!player)return;
 const p=player,block="";
 function bars(){return Object.entries(CONDITION_LABELS).map(([k,label])=>{const val=Math.min(100,Math.max(0,Number(p[k]??100)));return '<button type="button" class="condition-meter condition-link condition-'+k+'" data-condition-link="'+k+'" aria-label="'+label+' '+val+'%, otwórz '+(CONDITION_CATEGORIES[k]||"higienę")+'" title="Otwórz '+(CONDITION_CATEGORIES[k]||"higienę")+'"><span class="condition-caption77"><span class="condition-icon77" aria-hidden="true">'+({satiety:'🍞',hunger:'🍞',food:'🍞',intoxication:'🍺',alcohol:'🍺',nicotine:'🚬',cleanliness:'🧽'}[k]||'●')+'</span><span class="condition-name77">'+label+'</span><b>'+val+'%</b></span><progress max="100" value="'+val+'" aria-hidden="true"></progress></button>'}).join("")}
 $("#conditionHud").innerHTML=bars();
 document.querySelectorAll("[data-condition-link]").forEach(b=>b.onclick=()=>openCondition(b.dataset.conditionLink));
 selectSupplyFilter("[data-shop-filter]","shopFilter",shopFilter);
 $("#supplyCash").textContent=money(p.cashCents);$("#supplyEfficiency").textContent=(p.collectionEfficiency??100)+"%";
 $("#supplyBlock").textContent="Możesz kupować i używać zapasów także podczas zajęcia.";
 const disabled=busy||!!block;
 $("#supplyCards").innerHTML=(p.supplyCatalog||[]).filter(x=>shopFilter==="all"||x.stat===shopFilter).map(x=>{
 const count=p.supplies?.[x.id]||0,full=(p[x.stat]??100)>=100;
 return '<article class="supply-card">'+photo34(x.id,x.name,'supply-icon','<div class="supply-icon" aria-hidden="true">'+esc(x.icon)+'</div>')+'<div><h3>'+esc(x.name)+'</h3><p>'+esc(CONDITION_LABELS[x.stat])+' +'+x.gain+' pkt proc.</p><b>Masz: '+count+'</b></div><div class="supply-actions"><button data-supply-buy="'+esc(x.id)+'" '+(disabled||p.cashCents<x.priceCents?'disabled':'')+'>Kup · '+money(x.priceCents)+'</button><button class="secondary" data-supply-use="'+esc(x.id)+'" '+(disabled||!count||full?'disabled':'')+'>'+(full?"Pełny wskaźnik":"Użyj")+'</button></div></article>'}).join("");
 document.querySelectorAll("[data-supply-buy]").forEach(b=>b.onclick=()=>perform("/api/shop/buy",{id:b.dataset.supplyBuy}));
 document.querySelectorAll("[data-supply-use]").forEach(b=>b.onclick=()=>perform("/api/inventory/use",{id:b.dataset.supplyUse}));
}
$("#profileSupplies").onclick=()=>openCityView("supplies");
function renderHygieneControls(){
 if(!player)return;const p=player,clean=p.cleanliness,remaining=Math.max(0,(p.freeWashNextAt||0)-(Date.now()+clockOffset)),block=p.journey?"Poczekaj na przyjazd.":clean>=100?"Higiena jest pełna.":"",disabled=melinaBusy||!!block;
 $("#melinaClean").textContent=clean+"%";$("#melinaCleanBar").value=clean;
 $("#hygienePenalty").textContent="Wpływ na datki: −"+Math.round((100-clean)*.2)+"%.";
 $("#hygieneBlock").textContent=block;
 $("#freeWashStatus").textContent=remaining>0?"Darmowe mycie za "+countdown(remaining):"Dostępne teraz · co 30 minut";
 $("#melinaWashGain").textContent="+"+(Math.min(100,25+p.melina.home.level*10))+"% higieny · 3 MP";
 $("#freeWash").disabled=disabled||remaining>0;$("#melinaWash").disabled=disabled||p.energy<3;const washPrice=p.showerPriceCents??2500,spongePrice=p.spongePriceCents??600;$("#paidWashGain").textContent="Przywraca 100% higieny";$("#paidWash").textContent="Kup za "+money(washPrice);$("#paidWash").disabled=disabled||p.cashCents<washPrice;$("#spongeWash").textContent="Kup za "+money(spongePrice);$("#spongeWash").disabled=disabled||p.cashCents<spongePrice;
}
$("#melinaAvailable").onchange=renderMelina;
$("#melinaWash").onclick=()=>updateMelina("wash","mp");
$("#freeWash").onclick=()=>updateMelina("wash","free");
$("#paidWash").onclick=()=>updateMelina("wash","paid");
$("#spongeWash").onclick=()=>updateMelina("wash","sponge");
function openHygiene(){navigate("melina","laundry");chooseSub("melina","hygiene");renderHygieneControls()}
$("#profileHygiene").onclick=$("#begHygiene").onclick=openHygiene;
$("#profileIntoxication").onclick=$("#profileDrink").onclick=()=>openCondition("intoxication");
$("#profileEat").onclick=()=>openCondition("hunger");
$("#profileNicotine").onclick=()=>openCondition("nicotine");
$("#profileSettings").onclick=()=>navigate("settings");
$("#profileDailyTask").onclick=()=>{navigate("career");chooseSub("career","daily")};
function renderProfileDaily(){
 const button=$("#profileDailyTask"),status=$("#profileDailyStatus");
 const tasks=careerData?.tasks?.filter(t=>t.period==="day");
 button.classList.remove("daily-ready","daily-completed");
 if(!tasks?.length){status.textContent="Sprawdź zadania dzienne";return;}
 const done=tasks.filter(t=>t.claimed||t.progress>=t.target).length,ready=tasks.filter(t=>!t.claimed&&t.progress>=t.target).length;
 if(ready){button.classList.add("daily-ready");status.textContent="Zadania dnia: "+done+"/"+tasks.length+" · nagrody do odebrania: "+ready;}
 else if(done===tasks.length){button.classList.add("daily-completed");status.textContent="Wykonano wszystkie zadania dnia ("+done+"/"+tasks.length+")";}
 else if(done===0)status.textContent="Nie wykonano jeszcze żadnego zadania dnia";
 else status.textContent="Zadania dnia: "+done+"/"+tasks.length+" ukończone";
}

function renderProfileActivity(){
  if(!player)return;$("#characterActivity").textContent=player.journey?"Podróż do "+player.journey.destination.name:job?"Zbieranie puszek"+(player.work?" + "+player.work.name:""):player.work?player.work.name:"Wolny czas";
}
function renderProfile(){
  if(!player)return;
  const p=player,pet=p.pet;
  $("#characterName").textContent=p.username;$("#characterJournalTitle").textContent=p.journalTitle||"";$("#characterJournalTitle").hidden=!p.journalTitle;$("#characterDistrict").textContent=p.district?.name||"Szczecin";
  $("#characterLevel").textContent=p.level;$("#characterXP").textContent=p.xp+" XP";
  const progress=LevelProgression.progressForXP(p.xp);$("#characterXPBar").max=progress.required;$("#characterXPBar").value=progress.earned;$("#characterNextXP").textContent=progress.remaining+" XP do kolejnego poziomu";
  $("#characterCash").textContent=money(p.cashCents);$("#characterCans").textContent=p.cans;
  $("#characterEnergy").textContent=p.energy+"/"+p.powerMax+" MP";$("#characterEnergyBar").max=p.powerMax;$("#characterEnergyBar").value=p.energy;
  
  $("#characterHome").textContent=p.melina?.home?.name||"Stołczyn";$("#characterClean").textContent=p.cleanliness+"%";$("#profileCleanBar").value=p.cleanliness;
  $("#profileIntoxication").textContent=p.intoxication+"%";$("#profileEat").textContent="Jedz · "+p.hunger+"%";$("#profileNicotine").textContent=p.nicotine+"%";renderProfileDaily();
  $("#characterPet").innerHTML=pet?petPortrait(pet)+'<div><b>'+esc(p.petNickname||pet.name)+'</b>'+petStats(pet,Math.max(0,(p.petRank||1)-1))+'<p>Aktywny zwierzak</p></div>':'<p>Nie masz aktywnego zwierzaka.</p>';
  $("#characterAttack").textContent=p.combat.attack;$("#characterDefense").textContent=p.combat.defense;$("#characterDexterity").textContent=p.combat.dexterity||0;
  $("#characterDonation").textContent="+"+donationBonus()+"% · +"+money(p.begSpot?.bonusCents||0);$("#characterCollectionBonus").textContent="+"+collectionBonus()+"%";$("#characterPetCount").textContent=(p.ownedPets||[]).length;
  renderProfileActivity();renderActions();
  const weapon=p.weapon,home=p.melina?.home;
  $("#profileWeapon").innerHTML=weapon?stuffPhoto(weapon,"weapon")+'<div><b>'+esc(weapon.name)+'</b><p class="street-stat attack-stat">⚔ Atak +'+weapon.attack+'</p><button id="profileWeaponChange" class="secondary">Zmień broń</button></div>':'<p>Nie masz wyposażonej broni.</p>';
  if($("#profileWeaponChange"))$("#profileWeaponChange").onclick=()=>{weaponTab="attack";$("#weaponsOwned").checked=true;openCityView("weapons") };
  const protection=currentDefense(p);$("#profileDefense").innerHTML=protection?newPhoto(protection.photo,protection.name)+'<div><b>'+esc(protection.name)+'</b><p>'+defenseBonuses(protection)+'</p><small>'+esc(defenseDuration(protection))+'</small></div>':"<p>Brak aktywnej ochrony.</p>";
  $("#profileHousing").innerHTML=home?stuffPhoto(home,"home")+'<div><b>'+esc(home.name)+'</b><p class="street-stat defense-stat">🛡 Obrona +'+home.defense+'</p><p>Limit '+p.powerMax+' MP</p></div>':'<p>Brak mieszkania.</p>';
  const instrument=p.music?.instrument;
 $("#profileInstrument").innerHTML=instrument?musicPhoto(instrument.id,instrument.name)+'<div><b>'+esc(instrument.name)+'</b><p>'+money(instrument.dailyCents)+' / 24 h</p></div>':"<p>Liść</p>";renderMusicBalance();
  $("#profileBegSpot").innerHTML=p.begSpot?newPhoto("spot-"+p.begSpot.id,p.begSpot.name)+'<div><b>'+esc(p.begSpot.name)+'</b><p>+'+money(p.begSpot.bonusCents)+' za zbiórkę</p></div>':"";
  $("#profileWeaponShop").onclick=()=>{weaponTab="attack";$("#weaponsOwned").checked=false;openCityView("weapons")};
  $("#profileHomeShop").onclick=()=>openCityDestination("homes");
  $("#profileMusicLink").onclick=()=>openCityView("music");
  $("#profileBegLink").onclick=()=>openCityView("beg");
}
function petPortrait(p){return '<img class="pet-portrait pet-art pet-photo" src="/images/pets-v31/'+esc(p.id)+'.webp" alt="'+esc(p.name)+'" decoding="async">'}
function petStats(p,bonus=0){return '<div class="pet-stats"><span>Atak <b>+'+(p.attack+bonus)+'</b></span><span>Obrona <b>+'+(p.defense+bonus)+'</b></span><span>Datki <b>+'+(p.donationBonus+bonus)+'%</b></span></div>'}
function petBond(id){return Math.min(20,Math.floor(Math.sqrt(Math.max(0,Number(player?.petWalks?.[id])||0)))+1)}
const musicPhoto=(id,name)=>'<img class="street-photo" src="/images/music-v33/'+esc(id)+'.webp" alt="'+esc(name)+'">';
function renderMusicBalance(){
 if(!player?.music)return;
 const m=player.music,elapsed=Math.max(0,Date.now()+clockOffset-m.asOf),amount=m.bankCents+Math.floor((elapsed*m.instrument.dailyCents+m.remainder)/86400000);
 $("#musicBank").textContent=money(amount);$("#profileMusicBank").textContent="Do odebrania: "+money(amount);
 $("#musicClaim").disabled=$("#profileMusicClaim").disabled=featureBusy||amount<1;
}
function renderMusic(){
 if(!player?.music)return;const m=player.music;
 $("#musicCash").textContent=money(player.cashCents);
 $("#musicActive").innerHTML=musicPhoto(m.instrument.id,m.instrument.name)+'<div><h3>'+esc(m.instrument.name)+'</h3><p>Dochód: <b>'+money(m.instrument.dailyCents)+' / 24 h</b></p><p>Aktywny instrument</p></div>';
 $("#musicList").innerHTML=m.catalog.map(x=>{const own=m.owned.includes(x.id),on=x.id===m.instrument.id;return '<article class="street-shop-card">'+musicPhoto(x.id,x.name)+'<div><h3>'+esc(x.name)+'</h3><p>'+esc(x.description)+'</p><p class="music-income">+'+money(x.dailyCents)+' / 24 h</p><button data-music="'+esc(x.id)+'" '+(on||featureBusy||(!own&&player.cashCents<x.priceCents)?'disabled':'')+'>'+(on?'Aktywny':own?'Wybierz':'Kup za '+money(x.priceCents))+'</button></div></article>'}).join("");
 document.querySelectorAll("[data-music]").forEach(b=>b.onclick=()=>featureAction("/api/music/equip",{id:b.dataset.music},d=>{$("#cityMusicResult").textContent=d.message}));
 renderMusicBalance();
}
$("#musicClaim").onclick=$("#profileMusicClaim").onclick=()=>featureAction("/api/music/claim",{},d=>{$("#cityMusicResult").textContent=d.message;loadOverview()});
const fullDuration=seconds=>{const s=Math.max(0,Math.ceil(seconds)),d=Math.floor(s/86400);return (d?d+" dni, ":"")+countdown((s%86400)*1000)};
function renderPetTrainingClock(){
 if(!player?.petTraining)return;const a=player.petTraining.active;
 $("#petTrainingStatus").textContent=a?("Trwa szkolenie: "+(a.pet===player.pet?.id?player.pet.name:(petCatalog.find(x=>x.id===a.pet)?.name||"Inny zwierzak"))+" · pozostało "+fullDuration((a.endsAt-Date.now()-clockOffset)/1000)):"Wybierz trening aktywnego zwierzaka. Każdy trening dodaje 1 punkt.";
 const second=player.petTraining.secondary,status=$("#petTrainingStatus83");if(status){status.hidden=!second;status.textContent=second?"Drugi trening: "+second.stat+" · "+fullDuration((second.endsAt-Date.now()-clockOffset)/1000):"";}
 if(a){const progress=$("#petTrainingProgress");if(progress){progress.value=Math.max(0,Math.min(100,100*(Date.now()+clockOffset-a.startedAt)/(a.endsAt-a.startedAt)));}}
}
function renderPetTraining(){
 const t=player?.petTraining;if(!t)return;
 const a=t.active,active=[a,t.secondary].filter(Boolean);
 $("#petTrainingList").innerHTML=t.quotes.length?t.quotes.map(q=>{const running=active.some(x=>x.pet===player.pet?.id&&x.stat===q.id);return '<article class="street-shop-card">'+musicPhoto("train"+q.id,q.name)+'<div><h3>'+esc(q.name)+' · '+q.points+'</h3><progress '+(running?'id="petTrainingProgress" ':'')+'max="100" value="0"></progress><p>Podwyższa '+q.stat+' o 1'+(q.id==="tricks"?" (premia do datków)":"")+'</p><p>Następny poziom: '+money(q.priceCents)+'</p><p>Czas trwania: '+fullDuration(q.seconds)+'</p><button data-pet-train="'+q.id+'" '+(running||active.length>=(t.slotLimit||1)||featureBusy||player.cashCents<q.priceCents?'disabled':'')+'>'+(running?"Trwa szkolenie":"Zacznij szkolenie")+'</button></div></article>'}).join(""):"<p>Najpierw wybierz zwierzaka.</p>";
 document.querySelectorAll("[data-pet-train]").forEach(b=>b.onclick=()=>featureAction("/api/pets/train",{id:b.dataset.petTrain}));
 renderPetTrainingClock();
}
function renderPets(){
 if(!player)return;renderPetTraining();
 $("#petCash").textContent=money(player.cashCents);
 const a=player.pet,owned=new Set(player.ownedPets||[]),rank=player.petRank||1;
 $("#petOwnedCount").textContent=owned.size+" / "+(petCatalog.length||30);
 $("#activePet").innerHTML=a?petPortrait(a)+'<div class="active-pet-copy"><div class="active-pet-title"><h2>'+esc(a.name)+'</h2><span class="pet-status">Aktywny</span></div>'+petStats(a,rank-1)+'<div class="pet-bond"><span>Więź: '+rank+' / 20</span><progress max="20" value="'+rank+'"></progress></div><p>'+(player.petTrip?esc(player.petTrip.name)+' jest na spacerze.':'Gotowy do spaceru.')+'</p><button class="secondary" data-pet-view="walk">Spacery</button> <button class="secondary" data-pet-view="training">Trening</button></div>':'<div><h2>Nie masz jeszcze zwierzaka</h2><button data-pet-view="adopt">Przygarnij pierwszego kompana</button></div>';
 if(!petCatalog.length)return;
 const list=petCatalog.filter(p=>!owned.has(p.id)&&(!$("#petsAvailable").checked||(player.xp>=p.minXP&&player.cashCents>=p.priceCents)));
 const ownedList=petCatalog.filter(p=>owned.has(p.id)).sort((x,y)=>Number(y.id===a?.id)-Number(x.id===a?.id)||x.priceCents-y.priceCents);
 $("#ownedPetList").innerHTML=ownedList.map(p=>{const active=p.id===a?.id,level=petBond(p.id);return '<article class="pet-card owned-pet '+(active?'pet-active':'')+'">'+petPortrait(p)+'<div class="pet-copy"><div class="pet-card-title"><h3>'+esc(p.name)+'</h3>'+(active?'<span class="pet-status">Aktywny</span>':'')+'</div>'+petStats({...p,attack:p.attack+(player.petTraining?.levels?.[p.id]?.attack||0),defense:p.defense+(player.petTraining?.levels?.[p.id]?.defense||0),donationBonus:p.donationBonus+(player.petTraining?.levels?.[p.id]?.tricks||0)},level-1)+'<small>Więź '+level+'/20 · spacery: '+(player.petWalks?.[p.id]||0)+'</small><button data-pet="'+esc(p.id)+'" data-pet-action="activate" '+(active||petBusy?'disabled':'')+'>'+(active?'Wybrany':'Ustaw jako kompana')+'</button></div></article>'}).join("")||'<p class="pet-empty">Nie masz jeszcze zwierząt. Przejdź do zakładki Przygarnij.</p>';
 $("#petCatalogue").innerHTML=list.map(p=>{
 const locked=player.xp<p.minXP,poor=player.cashCents<p.priceCents;
 const label="Kup za "+money(p.priceCents);
 return '<article class="pet-card '+(locked?'pet-locked':'')+'">'+petPortrait(p)+'<div class="pet-copy"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p>'+petStats(p)+'<div class="pet-price"><b>'+money(p.priceCents)+'</b>'+(poor?'<span>Brakuje '+money(p.priceCents-player.cashCents)+'</span>':'')+'</div><button data-pet="'+esc(p.id)+'" data-pet-action="buy" '+(locked||poor||petBusy?'disabled':'')+'>'+label+'</button></div></article>'
 }).join("")||'<p class="pet-empty">'+(owned.size===petCatalog.length?'Masz już wszystkie zwierzaki.':'Brak zwierząt spełniających filtr.')+'</p>';
 document.querySelectorAll("[data-pet-view]").forEach(b=>b.onclick=()=>chooseSub("pets",b.dataset.petView));
 document.querySelectorAll("[data-pet]").forEach(b=>b.onclick=async()=>{
 if(petBusy||!player)return;petBusy=true;const id=b.dataset.pet,action=b.dataset.petAction;renderPets();
 try{const d=await api("/api/pets/"+action,{method:"POST",body:JSON.stringify({id})});renderPlayer(d.player);$("#gameMsg").textContent=d.message;if(action==="buy")chooseSub("pets","active")}
 catch(e){$("#gameMsg").textContent=e.message}
 finally{petBusy=false;renderPets()}
 })
}
$("#petsAvailable").onchange=renderPets;
async function loadRanking(){return loadRankingTable(rankingTab)}
const gearArt=g=>'<span class="gear-art gear-art-'+g.art+'" role="img" aria-label="'+esc(g.name)+'"></span>';
const gearStats=g=>[g.attack?"Atak +"+g.attack:"",g.defense?"Obrona +"+g.defense:"",g.bonus?"Puszki +"+g.bonus+"%":""].filter(Boolean).join(" · ");
async function featureAction(url,body,after){
 if(featureBusy||!player)return;featureBusy=true;renderExtras();renderMusic();renderPetTraining();
 try{const d=await api(url,{method:"POST",body:JSON.stringify(body||{})});if(d.player)renderPlayer(d.player);$("#gameMsg").textContent=d.message||"Zapisano.";if(after)await after(d);}
 catch(e){$("#gameMsg").textContent=e.message}
 finally{featureBusy=false;renderExtras();renderMusic();renderPetTraining()}
}
function cashInput(id){const n=Number($(id).value);return Number.isFinite(n)?Math.round(n*100):0}
$("#stashDeposit").onclick=()=>featureAction("/api/stash",{action:"deposit",amountCents:cashInput("#stashAmount")},()=>{$("#stashAmount").value=""});
$("#stashWithdraw").onclick=()=>featureAction("/api/stash",{action:"withdraw",amountCents:cashInput("#stashAmount")},()=>{$("#stashAmount").value=""});
let pvpView="fight",selectedPvpReport=null,pvpLoading=false;
function selectPvpView(view){pvpView=view;for(const [id,v] of [["pvpFight","fight"],["pvpHistory","history"],["pvpRanking","ranking"]]){$("#"+id+"Tab").classList.toggle("selected",view===v);$("#"+id+"Pane").classList.toggle("hidden",view!==v)}renderPvp()}
async function loadPvp(){
 if(!player||pvpLoading)return;pvpLoading=true;const id=player.id;
 try{const d=await api("/api/pvp");if(player?.id!==id)return;pvpData=d;renderPvp()}catch(e){$("#pvpStatus").textContent=e.message}finally{pvpLoading=false}
}
function reportOutcome(r){
 if(!r.winner)return "Remis";
 return String(r[r.winner]?.id)===String(player?.id)?"Wygrana":"Przegrana";
}
function renderPvpReport(report){
 const box=$("#pvpReport");if(!report){box.innerHTML="<p>Wybierz raport z historii pojedynków.</p>";return;}
 const sides=["attacker","defender"],outcome=reportOutcome(report),me=sides.find(x=>String(report[x]?.id)===String(player?.id)),reward=report.rewards?.[me]||{},win=outcome==="Wygrana",draw=outcome==="Remis";
 const portrait=side=>{
  const p=report[side],stats=report.stats[side],hp=report.hp[side],winner=report.winner===side;
  return '<div class="pvp-fighter '+(winner?'pvp-fighter-winner':'')+'"><img src="/images/avatar-shared-v32.webp" alt="" class="pvp-avatar"><h3>'+esc(p.name)+'</h3><small>Poziom '+p.level+' · '+(side==="attacker"?"Atakujący":"Broniący")+'</small><p>ATT '+stats.attack+' · DEF '+stats.defense+' · DEX '+stats.dexterity+'</p><progress value="'+hp+'" max="100" aria-label="Pozostałe HP"></progress><b>'+hp+' / 100 HP</b></div>';
 };
 box.innerHTML='<article class="pvp-report-card"><h2 class="'+(draw?'':win?'market-up':'market-down')+'">'+outcome+'</h2><div class="pvp-report-fighters">'+portrait("attacker")+'<b class="pvp-vs">VS</b>'+portrait("defender")+'</div><p>'+report.rounds.length+' rund'+(report.defenseUsed?' · Wykorzystano ochronę: '+esc(report.defenseUsed):'')+'</p><div class="pvp-report-reward"><span>Gotówka <b>'+(draw?'0,00 zł':(win?'+':'−')+money(report.rewards.lootCents))+'</b></span><span>XP <b>+'+(reward.xp||0)+'</b></span><span>Punkty PvP <b>'+((reward.ratingDelta||0)>=0?'+':'')+(reward.ratingDelta||0)+'</b></span><span>MP <b>'+(me==="attacker"?'−'+report.mpCost:'0')+'</b></span></div><details class="pvp-rounds" open><summary>Przebieg walki</summary>'+report.rounds.map(round=>'<div class="pvp-round"><b>Runda '+round.round+'</b>'+round.actions.map(a=>'<p>'+esc(report[a.by].name)+': '+(a.hit?(a.critical?'trafienie krytyczne':'trafienie')+' · −'+a.damage+' HP':'unik przeciwnika')+'</p>').join("")+'<small>'+esc(report.attacker.name)+': '+round.hp.attacker+' HP · '+esc(report.defender.name)+': '+round.hp.defender+' HP</small></div>').join("")+'</details></article>';
}
function renderPvp(){if(!player)return;const p=player,pvp=p.pvp,stats=pvpData?.stats||p.combat;
 $("#pvpAttack").textContent=stats.attack;$("#pvpDefense").textContent=stats.defense;$("#pvpDexterity").textContent=stats.dexterity||0;$("#pvpRating").textContent=pvp.rating||0;$("#pvpWins").textContent=pvp.wins;$("#pvpLosses").textContent=pvp.losses;$("#pvpDraws").textContent=pvp.draws||0;$("#pvpWinRate").textContent=(pvp.winRate||0)+"%";$("#pvpLootWon").textContent=money(pvp.lootWon||0);$("#pvpLootLost").textContent=money(pvp.lootLost||0);$("#pvpStreak").textContent=pvp.streak||0;$("#pvpBestStreak").textContent=pvp.bestStreak||0;
 $("#pvpToggle").textContent=pvp.enabled?"Wyłącz pojedynki":"Włącz pojedynki";$("#pvpToggle").disabled=featureBusy||(!pvp.enabled&&p.level<2);
 const eligible=pvp.enabled&&!(Date.parse(p.expansion48?.vacationUntil)>Date.now()+clockOffset)&&!pvpData?.pending&&!job&&!p.work&&!p.journey&&p.energy>=10&&pvp.nextAt<=Date.now()+clockOffset&&!featureBusy;
 const targets=pvpData?.targets||[];
 $("#pvpTargets").innerHTML=targets.map(t=>{const limited=(t.attacksToday||0)>=3;return '<div class="fight-row"><div><b>'+esc(t.username)+'</b><small>Poziom '+t.level+' · ATT '+(t.attack||0)+' · DEF '+t.defense+' · DEX '+(t.dexterity||0)+' · PvP '+(t.rating||0)+'</small><small>Ataki: '+(t.attacksToday||0)+'/3 w ostatnich 24 h</small></div><button data-fight="'+esc(String(t.id))+'" data-limited="'+(limited?'1':'0')+'" '+(!eligible||limited?'disabled':'')+'>'+(limited?"Limit ataków":"Pojedynek · 10 MP")+'</button></div>'}).join("")||"<p>Brak dostępnych rywali w tej dzielnicy.</p>";
 const hist=pvpData?.history||[];
 $("#pvpHistory").innerHTML=hist.map(h=>{const outcome=h.outcome||(h.won?"win":"loss"),label=outcome==="draw"?"Remis":outcome==="win"?"Wygrana":"Przegrana";return '<div class="fight-row"><div><b>'+esc(h.attacker)+' kontra '+esc(h.defender)+'</b><small>'+new Date(h.created_at).toLocaleString("pl-PL")+'</small></div><b class="'+(outcome==="draw"?'':outcome==="win"?'market-up':'market-down')+'">'+label+(outcome==="draw"?'':' '+(outcome==="win"?'+':'−')+money(h.loot_cents))+'</b>'+(h.report?'<button data-pvp-report="'+esc(String(h.id))+'">Raport</button>':'<small>Starszy pojedynek</small>')+'</div>'}).join("")||"<p>Brak walk.</p>";
 if(pvpData?.interruptions?.length)$("#pvpHistory").innerHTML+=pvpData.interruptions.map(h=>row48(h.attacker+" kontra "+h.defender,h.status==="avoided"?"Uniknięto ataku":"Pojedynek odwołany")).join("");
 $("#pvpPosition").textContent=pvpData?.position?"Twoja pozycja: "+pvpData.position:"Ranking zostanie wczytany po otwarciu zakładki.";
 $("#pvpRanking").innerHTML=(pvpData?.ranking||[]).map(r=>'<div class="fight-row pvp-rank-row"><div><b>'+r.position+'. '+esc(r.username)+(r.position===1&&r.wins>0?' · Król Szczecina':'')+'</b><small>Poziom '+r.level+' · W/P/R '+r.wins+'/'+r.losses+'/'+r.draws+' · Rekord serii '+r.bestStreak+'</small></div><b>'+r.rating+' pkt</b></div>').join("")||"<p>Brak graczy w rankingu.</p>";
 if(pvpView==="history"&&!selectedPvpReport){const h=hist.find(h=>h.report);if(h)selectedPvpReport=h.report}
 renderPvpReport(selectedPvpReport);
 document.querySelectorAll("[data-pvp-report]").forEach(b=>b.onclick=()=>{const h=hist.find(x=>String(x.id)===b.dataset.pvpReport);if(h?.report){selectedPvpReport=h.report;renderPvpReport(selectedPvpReport);$("#pvpReport").scrollIntoView?.({behavior:"smooth",block:"start"})}});
 document.querySelectorAll("[data-fight]").forEach(b=>b.onclick=()=>featureAction("/api/pvp/fight",{id:b.dataset.fight},async d=>{selectedPvpReport=d.report||null;selectPvpView(d.pending?"fight":"history");await loadPvp()}));
 extraTick();
}
$("#pvpToggle").onclick=()=>featureAction("/api/pvp/toggle",{enabled:!player.pvp.enabled},loadPvp);
$("#pvpRefresh").onclick=loadPvp;
$("#pvpFightTab").onclick=()=>selectPvpView("fight");
$("#pvpHistoryTab").onclick=()=>{selectPvpView("history");loadPvp()};
$("#pvpRankingTab").onclick=()=>{selectPvpView("ranking");loadPvp()};
setInterval(()=>{if(player&&$("#page-pvp").classList.contains("active"))loadPvp()},30000);
async function loadAchievements(){try{achievementData=(await api("/api/achievements")).achievements;renderAchievements()}catch(e){$("#achievementList").textContent=e.message}}
function renderAchievements(){if(!achievementData.length)return;$("#achievementList").innerHTML=achievementData.map(a=>'<article><h3>'+esc(a.name)+'</h3><p>'+esc(a.description)+'</p><progress value="'+Math.min(a.progress,a.target)+'" max="'+a.target+'"></progress><p>'+Math.min(a.progress,a.target)+' / '+a.target+' · '+money(a.rewardCents)+' · '+a.xp+' XP</p><button data-achievement="'+a.id+'" '+(a.claimed||a.progress<a.target||featureBusy?'disabled':'')+'>'+(a.claimed?"Odebrano":"Odbierz nagrodę")+'</button></article>').join("");document.querySelectorAll("[data-achievement]").forEach(b=>b.onclick=()=>featureAction("/api/achievements/claim",{id:b.dataset.achievement},loadAchievements))}
async function refreshGangs(){await Promise.all([loadGangs(),loadGang48()])}
async function loadGangs(){try{gangData=await api("/api/gangs");renderGangs()}catch(e){$("#gangs").textContent=e.message}}
function renderGangs(){if(!gangData)return;const g=gangData.own;$("#gangForm").classList.toggle("hidden",!!g);$("#leaveGang").classList.toggle("hidden",!g);
 $("#myGang").innerHTML=g?'<div class="gang-dashboard"><h2>'+esc(g.name)+' · poziom '+g.level+'</h2><div class="gang-metrics"><b>Skarbiec: '+money(g.treasuryCents)+'</b><b>Rywalizacja: '+g.rivalryPoints+' pkt</b><b>Atak i obrona: +'+g.level*2+'</b></div><div class="stash-controls"><input id="gangAmount" type="number" min=".01" step=".01" placeholder="Kwota (zł)"><button id="gangDonate">Wpłać składkę</button>'+(g.role==="leader"&&g.nextCost?'<button id="gangUpgrade" '+(g.treasuryCents<g.nextCost||featureBusy?'disabled':'')+'>Rozbuduj · '+money(g.nextCost)+'</button>':'')+'</div>'+(g.role==="leader"?'<button id="gangInvite">Zaproś gracza</button>':'')+'<h3>Skład bandy</h3>'+g.roster.map(m=>'<div class="fight-row"><b>'+esc(m.username)+'</b><span>'+(m.role==="leader"?"Lider":"Członek")+' · '+m.xp+' XP · '+m.pvp_wins+' zwycięstw</span></div>').join("")+'</div>':"<p>Nie należysz do żadnej bandy.</p>";
 if($("#gangInvite"))$("#gangInvite").onclick=()=>composeMail();
 if($("#gangDonate"))$("#gangDonate").onclick=()=>featureAction("/api/gangs/contribute",{amountCents:cashInput("#gangAmount")},refreshGangs);
 if($("#gangUpgrade"))$("#gangUpgrade").onclick=()=>featureAction("/api/gangs/upgrade",{},refreshGangs);
 $("#gangs").innerHTML=gangData.gangs.map((x,i)=>'<div class="fight-row"><div><b>'+(i+1)+'. '+esc(x.name)+'</b><small>Lider: '+esc(x.leader)+' · Poz. '+x.level+' · '+x.members+'/'+(x.capacity??10+2*(x.level-1))+' osób · '+x.rivalry_points+' pkt</small></div><button data-join="'+esc(String(x.id))+'" '+(g||featureBusy?'disabled':'')+'>Dołącz</button></div>').join("")||"<p>Nie ma jeszcze band.</p>";
 document.querySelectorAll("[data-join]").forEach(b=>b.onclick=()=>{const g=gangData.gangs.find(x=>String(x.id)===b.dataset.join);const password=g?.protected?prompt("Hasło bandy:"):null;if(g?.protected&&password===null)return;featureAction("/api/gangs/join/"+b.dataset.join,{password},async()=>{await refreshGangs();chooseSub("gangs","own")})});
}
$("#gangForm").onsubmit=e=>{e.preventDefault();featureAction("/api/gangs",{name:new FormData(e.target).get("name")},async()=>{e.target.reset();await refreshGangs()})};
$("#leaveGang").onclick=()=>{if(confirm("Opuścić bandę?"))featureAction("/api/gangs/leave",{},async()=>{await refreshGangs();const d=await api("/api/me");if(d.player)renderPlayer(d.player)})};
$("#streetEventButton").onclick=()=>featureAction("/api/events/search",{},d=>{$("#streetEventResult").textContent=d.message});
function extraTick(){if(!player)return;careerTick();const now=Date.now()+clockOffset,remain=player.streetEventAt-now;
 $("#streetEventButton").disabled=featureBusy||!!player.journey||player.energy<4||remain>0;
 $("#streetEventHint").textContent=remain>0?"Kolejna okazja za "+countdown(remain):player.journey?"Dostępne po zakończeniu przejazdu.":player.energy<4?"Potrzebujesz 4 MP.":"Rozejrzyj się w dzielnicy "+player.district.name+" · 5% szansy na 1 Złoty Kapsel.";
 updatePending48();const wait=player.pvp.nextAt-now,eligible=player.pvp.enabled&&!(Date.parse(player.expansion48?.vacationUntil)>now)&&!pvpData?.pending&&!job&&!player.work&&!player.journey&&player.energy>=10&&wait<=0&&!featureBusy;
 $("#pvpStatus").textContent=Date.parse(player.expansion48?.vacationUntil)>now?"Trwa urlop.":pvpData?.pending?"Pojedynek zaplanowany.":!player.pvp.enabled?"Włącz pojedynki, aby walczyć.":job||player.work||player.journey?"Zakończ aktualne zajęcie.":wait>0?"Kolejny pojedynek za "+countdown(wait):player.energy<10?"Brakuje MenelPower.":"Możesz rozpocząć pojedynek.";
 document.querySelectorAll("[data-fight]").forEach(b=>b.disabled=!eligible||b.dataset.limited==="1");
}
function renderExtras(){if(!player)return;
 $("#stashBalance").textContent=money(player.stashCents);$("#stashLimit").textContent=" / "+money(player.stashMax);
 $("#stashDeposit").disabled=featureBusy||player.cashCents<=0||player.stashCents>=player.stashMax;$("#stashWithdraw").disabled=featureBusy||player.stashCents<=0;
 renderPvp();renderAchievements();renderCareer();renderActions();extraTick();
}
let careerData=null,careerLoading=false;
async function loadCareer(){
 if(careerLoading||!player)return;careerLoading=true;const id=player.id;
 try{const d=await api("/api/career");if(player?.id!==id)return;careerData=d;renderCareer();renderProfileDaily()}
 catch(e){$("#careerNotice").textContent=e.message;$("#profileDailyStatus").textContent="Sprawdź zadania dzienne"}
 finally{careerLoading=false}
}
function renderCareer(){
 if(!player)return;
 const p=player,t=p.work,trip=p.petTrip;
 $("#careerBalance").textContent=money(p.cashCents);
 $("#workActive").classList.toggle("hidden",!t);
 $("#workActiveName").textContent=t?.name||"";
 $("#workBanner").classList.toggle("hidden",!t);
 $("#petWalkPanel").innerHTML=p.pet?'<div>'+petPortrait(p.pet)+'<div><h3>'+esc(p.pet.name)+' · więź '+p.petRank+'/20</h3><p>Spacery: '+(p.petWalks[p.pet.id]||0)+' · bonus do ataku, obrony i datków: +'+(p.petRank-1)+'</p><p>Kolejny poziom po '+(p.petRank<20?p.petRank*p.petRank:"—")+' spacerach.</p></div></div>':'<p>Przygarnij zwierzaka w zakładce Zwierzęta.</p>';
 $("#petWalkStatus").textContent=trip?trip.name+" jest na spacerze.":"Spacer trwa 4 godziny, kosztuje 3 MP i może trwać w czasie zbierania puszek.";
 if(careerData){
  $("#workCards").innerHTML=(p.workOptions||careerData.work).map(w=>{
   const occupied=!!(t||p.journey),poor=p.energy<w.mp,active=t?.id===w.id;
   const hours=Math.floor(w.minutes/60),mins=w.minutes%60,time=[hours?hours+" godz.":"",mins?mins+" min":""].filter(Boolean).join(" ");
   return '<article class="street-shop-card work-card'+(active?' current-home':'')+'"><img class="street-photo work-photo" src="/images/work-v44/'+esc(w.id)+'.jpg" alt="'+esc(w.name)+'" width="108" height="108" loading="lazy" decoding="async"><div><h3>'+esc(w.name)+'</h3><p>'+esc(w.description)+'</p><p>Czas trwania: <b>'+time+'</b> · Koszt: <b>'+w.mp+' MP</b></p><p class="work-pay">Wypłata: <b>'+money(Math.floor(w.cents*.8))+' – '+money(Math.ceil(w.cents*1.2))+'</b> · +'+w.xp+' XP</p><button data-work-start="'+esc(w.id)+'" '+(featureBusy||occupied||poor?'disabled':'')+'>'+(active?"Fucha w toku":occupied?"Masz już zajęcie":poor?"Brakuje MP":"Rozpocznij fuchę")+'</button></div></article>';
  }).join("");
  renderBegSpots();
  for(const period of ["day","week"]){
   $("#tasks-"+period).innerHTML=careerData.tasks.filter(x=>x.period===period).map(x=>'<article><h3>'+esc(x.name)+'</h3><progress max="'+x.target+'" value="'+Math.min(x.target,x.progress)+'"></progress><p>'+Math.min(x.progress,x.target).toLocaleString("pl-PL")+' / '+x.target.toLocaleString("pl-PL")+' · '+money(x.rewardCents)+' · '+x.xp+' XP</p><button data-task-id="'+x.id+'" data-cycle="'+x.cycle+'" '+(featureBusy||x.claimed||x.progress<x.target?'disabled':'')+'>'+(x.claimed?"Odebrano":"Odbierz nagrodę")+'</button></article>').join("");
  }
  document.querySelectorAll("[data-work-start]").forEach(b=>b.onclick=()=>featureAction("/api/work/start",{id:b.dataset.workStart},loadCareer));
  document.querySelectorAll("[data-task-id]").forEach(b=>b.onclick=()=>featureAction("/api/tasks/claim",{id:b.dataset.taskId,cycle:b.dataset.cycle},loadCareer));
 }
 careerTick();
}
function careerTick(){
 if(!player)return;
 const t=player.work,trip=player.petTrip,now=Date.now()+clockOffset;
 if(t){const left=Date.parse(t.endsAt)-now;$("#workClock").textContent=left>0?countdown(left):"Gotowe!";$("#workBannerText").textContent=left>0?t.name+" · "+countdown(left):"Zajęcie ukończone — odbierz wynik!";$("#openWorkBanner").textContent=t.kind==="risk"?"Zobacz akcję":"Zobacz fuchę";$("#workClaim").disabled=featureBusy||left>0;$("#workCancel").disabled=featureBusy||left<=0;}
 $("#petWalkStart").disabled=featureBusy||!player.pet||!!trip||player.energy<3;
 $("#petWalkClaim").classList.toggle("hidden",!trip);$("#petWalkStart").classList.toggle("hidden",!!trip);
 if(trip){const left=Date.parse(trip.endsAt)-now;$("#petWalkStatus").textContent=trip.name+" · "+(left>0?countdown(left):"Spacer ukończony!");$("#petWalkClaim").disabled=featureBusy||left>0}
}
$("#workClaim").onclick=()=>featureAction("/api/work/claim",{},loadCareer);
$("#workCancel").onclick=()=>{if(confirm("Przerwać fuchę bez wynagrodzenia?"))featureAction("/api/work/cancel",{},loadCareer)};
$("#petWalkStart").onclick=()=>featureAction("/api/pets/trip/start",{},loadCareer);
$("#petWalkClaim").onclick=()=>featureAction("/api/pets/trip/claim",{},loadCareer);
$("#openWorkBanner").onclick=()=>{if(player?.work?.kind==="risk"){navigate("actions");requestAnimationFrame(()=>{$("#riskActive").scrollIntoView({behavior:"auto",block:"center"});});}else{navigate("career");chooseSub("career","work");}};

setInterval(()=>{if(player&&($("#page-career").classList.contains("active")||$("#page-profile").classList.contains("active")))loadCareer()},30000);

function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
// A shared district-specific edition on every minute boundary.
function newsTick(){
 if(!player?.district||newsLoading||Date.now()-newsAttempt<3000)return;
 if(!news||news.district!==player.district.id||news.nextAt<=Date.now()+clockOffset)loadNews();
}
async function loadNews(){
 if(!player?.district||newsLoading)return;
 const district=player.district.id;newsLoading=true;newsAttempt=Date.now();
 try{
  const data=await api("/api/news?district="+encodeURIComponent(district));
  if(player?.district?.id!==district||data.district!==district)return;
  if(!news||news.tick!==data.tick||news.district!==data.district){
   const date=new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",minute:"2-digit"});
   $("#newsStories").replaceChildren(...data.items.map((item,i)=>{
    const a=document.createElement("article");a.className="news-story"+(!i?" latest":"");
    const meta=document.createElement("div");meta.className="news-meta";meta.textContent=item.place+" · "+date.format(new Date(item.publishedAt));
    const h=document.createElement("h3");h.textContent=item.title;const p=document.createElement("p");p.textContent=item.body;a.append(meta,h,p);return a;
   }));
  }
  news=data;clockOffset=data.serverNow-Date.now();
 }catch(e){if(!news&&player?.district?.id===district)$("#newsStories").textContent="Redakcja chwilowo niedostępna. Kolejna próba za chwilę."}
 finally{newsLoading=false;if(player?.district?.id&&player.district.id!==district)loadNews()}
}

// The illustrated vector map is drawn directly into the page; no old raster is loaded.
function updateMapSelection(){if(!mapDrawn||!player)return;document.querySelectorAll("#mapCanvas .district-shape, #mapCanvas .map-label-chip").forEach(el=>{const d=districts.find(x=>x.id===el.dataset.id);el.classList.remove("locked");el.classList.toggle("chosen",!!d&&d.id===selectedId);if(d&&el.classList.contains("district-shape"))el.setAttribute("aria-pressed",String(d.id===selectedId))})}
function applyMapZoom(){const [bx,by,bw,bh]=CityMap.bounds,w=bw/mapZoom,h=bh/mapZoom;const target=mapZoom===1?[bx+bw/2,by+bh/2]:mapCenters.get(selectedId)||[bx+bw/2,by+bh/2];const x=Math.min(bx+bw-w,Math.max(bx,target[0]-w/2)),y=Math.min(by+bh-h,Math.max(by,target[1]-h/2));$("#mapCanvas").setAttribute("viewBox",[x,y,w,h].join(" "));$("#zoomIn").disabled=mapZoom>=3;$("#zoomOut").disabled=mapZoom<=1}
$("#zoomIn").onclick=()=>{mapZoom=Math.min(3,mapZoom*1.5);applyMapZoom()};$("#zoomOut").onclick=()=>{mapZoom=Math.max(1,mapZoom/1.5);applyMapZoom()};$("#zoomReset").onclick=()=>{mapZoom=1;applyMapZoom()};
function drawImageMap(){
  if(mapDrawn||!districts.length)return;mapCenters.clear();
  for(const area of CityMap.areas){const d=districts.find(x=>x.id===area.id);if(!d)continue;mapCenters.set(d.id,area.center);
    const choose=()=>selectDistrict(d.id);
    for(const node of document.querySelectorAll('#mapCanvas [data-id="'+d.id+'"]')){
      node.addEventListener("click",choose);
      if(node.classList.contains("district-shape")){
        const label=d.name;node.setAttribute("aria-label",label);node.querySelector("title").textContent=label;
        node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose()}});
      }
    }
  }
  mapDrawn=true;updateMapSelection();applyMapZoom();
}
function chooseSub(group,key){
 document.querySelectorAll("[data-subgroup]").forEach(b=>{if(b.dataset.subgroup===group){const on=b.dataset.subtab===key;b.classList.toggle("selected",on);b.setAttribute("aria-pressed",String(on))}});
 document.querySelectorAll("[data-subpane]").forEach(p=>{if(p.dataset.subpane.startsWith(group+":"))p.classList.toggle("hidden",p.dataset.subpane!==group+":"+key)});
 if(group==="skill"){skillView=key;renderSkills()}
 if(group==="gangs"){gangView=key;$("#gangOwnPane").classList.toggle("hidden",key!=="own");$("#gangRankPane").classList.toggle("hidden",key!=="ranking");$("#gangExpandPanel").classList.toggle("hidden",key==="ranking"||key==="manage56");if(key==="manage56")loadGangManage56();$("#gang48Body").dataset.view=key;}
 if(group==="pets"&&key==="contests")loadPet48();
 if(group==="profile"&&key==="journal70"&&typeof loadJournal70==="function")loadJournal70();
 if(group==="profile"&&key==="ranking")loadRanking().catch(()=>{});
 if(group==="profile"&&key==="street56")loadProfile56();if(group==="profile"&&key==="ach")loadAchievements();if(group==="profile"&&["balance","donations","stats"].includes(key))loadOverview();if(group==="profile"&&key==="stats")loadCareer();if(group==="profile"&&key==="social")loadRelations();
 const cityServiceTab={melina:{home:"homes",furn:"equipment",stash:"homes",hygiene:"laundry"},pets:{active:"petshop",adopt:"petshop",walk:"petshop",training:"petshop",contests:"petshop"},career:{work:"workshops",spots:"beg",daily:"workshops",week:"workshops"}}[group]?.[key];
 if(cityServiceTab&&!$("#cityRibbon").classList.contains("hidden"))updateCityRibbon(cityServiceTab);
 if(group==="career")loadCareer();
}
document.querySelectorAll("[data-subgroup]").forEach(b=>{b.setAttribute("aria-pressed",String(b.classList.contains("selected")));b.onclick=()=>chooseSub(b.dataset.subgroup,b.dataset.subtab)});
let presenceRequest=null,presencePaused=false,presenceLastSuccess=0;
function loadPresence(){
 if(!player||presencePaused||presenceRequest)return presenceRequest;
 const id=player.id;
 presenceRequest=(async()=>{
  try{const data=await api("/api/presence",{method:"POST",body:"{}"});if(player?.id===id&&!presencePaused&&Number.isInteger(data.online)&&data.online>=0){$("#onlineCount").textContent=String(data.online);presenceLastSuccess=Date.now();$("#onlineIndicator").classList.remove("offline")}}
  catch{if(player?.id===id&&Date.now()-presenceLastSuccess>90000){$("#onlineCount").textContent="—";$("#onlineIndicator").classList.add("offline")}}
  finally{presenceRequest=null}
 })();return presenceRequest;
}
setInterval(loadPresence,25000);
document.addEventListener?.("visibilitychange",()=>{if(!document.hidden)loadPresence()});
let chatSignature=null,chatLoading=false,chatSending=false;
async function loadChat(){
 if(!player||chatLoading)return;chatLoading=true;const id=player.id;
 try{const data=await api("/api/chat");if(player?.id!==id)return;
 const list=data.messages||[],signature=list.map(m=>m.id+":"+!!m.premium82_cosmetics?.chat).join(",");
 if(signature===chatSignature&&$("#chatMessages").childElementCount)return;
 chatSignature=signature;const box=$("#chatMessages"),atBottom=box.scrollHeight-box.scrollTop-box.clientHeight<45;
 const nodes=list.map(m=>{const line=document.createElement("article"),head=document.createElement("div"),name=document.createElement(m.system_event||m.username===player.username?"b":"button"),time=document.createElement("time"),body=document.createElement("p");name.textContent=m.system_event?"★ SYSTEM":m.username;if(!m.system_event&&m.username!==player.username){name.type="button";name.className="chat-nick";name.title="Napisz prywatnie";name.onclick=()=>m.player_id?openThread({id:String(m.player_id),username:m.username}):composeMail(m.username);}if(m.premium82_cosmetics?.chat&&!m.system_event)name.classList.add("zk-goldnick82");time.textContent=new Date(m.created_at).toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Warsaw"});body.textContent=m.body;head.append(name,time);line.append(head,body);if(m.system_event)line.className="rare-chat";else if(m.username===player.username)line.className="own-chat";return line});
 if(!nodes.length){const empty=document.createElement("p");empty.className="chat-empty";empty.textContent="Jeszcze cisza. Napisz pierwszy.";nodes.push(empty)}
 const first=box.querySelector(".chat-empty");box.replaceChildren(...nodes);if(atBottom||first)box.scrollTop=box.scrollHeight;
 }catch(e){if(!$("#chatMessages").querySelector("article"))$("#chatMessages").textContent="Czat chwilowo niedostępny."}
 finally{chatLoading=false}
}
$("#chatForm").onsubmit=async e=>{e.preventDefault();if(!player||chatSending)return;const input=$("#chatInput"),message=input.value.trim();if(!message)return;chatSending=true;$("#chatStatus").textContent="";
 try{await api("/api/chat",{method:"POST",body:JSON.stringify({message})});input.value="";await loadChat()}catch(e){$("#chatStatus").textContent=e.message}finally{chatSending=false}};
$("#chatToggle").onclick=()=>{const closed=$("#streetChat").classList.toggle("chat-collapsed");document.body.classList.toggle("chat-closed",closed);$("#chatToggle").textContent=closed?"+":"−";$("#chatToggle").setAttribute("aria-expanded",String(!closed));};
if(window.matchMedia("(max-width:760px)").matches)$("#chatToggle").click();
setInterval(()=>{if(player&&!document.hidden&&!$("#streetChat").classList.contains("chat-collapsed"))loadChat()},8000);
let mailData=null,mailPeer=null,mailView="overview",mailTab="public",mailFilter="threads",mailLoading=false,threadLoading=false,mailSending=false,threadSignature="";
const post=(url,body)=>api(url,{method:"POST",body:JSON.stringify(body)});
const mailStatus=text=>$("#mailStatus").textContent=text;
const mailTime=v=>new Date(v).toLocaleString("pl-PL",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Warsaw"});
function selectChat(tab){
 mailTab=tab;$("#chatPublic").classList.toggle("hidden",tab!=="public");$("#chatMail").classList.toggle("hidden",tab!=="mail");
 for(const [id,value] of [["#chatTabPublic","public"],["#chatTabMail","mail"]]){$(id).classList.toggle("selected",tab===value);$(id).setAttribute("aria-pressed",String(tab===value))}
 if(tab==="mail")loadMail();else loadChat();
}
function showMail(view){
 mailView=view;selectChat("mail");
 for(const [id,v] of [["#mailOverview","overview"],["#mailConversation","thread"],["#mailCompose","compose"]])$(id).classList.toggle("hidden",v!==view);
 mailStatus("");updateMailPermissions();
}
function selectMailFilter(filter){mailFilter=filter;$("#mailThreadList").classList.toggle("hidden",filter!=="threads");$("#mailInvites").classList.toggle("hidden",filter!=="invites");$("#mailThreadsTab").classList.toggle("selected",filter==="threads");$("#mailInvitesTab").classList.toggle("selected",filter==="invites")}
function updateMailPermissions(){const can=!!mailData?.canInvite;$("#mailInviteButton").classList.toggle("hidden",!can);$("#mailReplyInvite").classList.toggle("hidden",!can)}
function emptyMail(text){const p=document.createElement("p");p.className="chat-empty";p.textContent=text;return p}
function renderMail(){
 if(!mailData)return;const total=mailData.unread+mailData.pending;$("#mailBadge").textContent=total>99?"99+":String(total);$("#mailBadge").classList.toggle("hidden",!total);
 $("#mailInvitesTab").textContent="Zaproszenia"+(mailData.pending?" ("+mailData.pending+")":"");updateMailPermissions();
 const threads=mailData.threads.map(t=>{const b=document.createElement("button"),title=document.createElement("strong"),preview=document.createElement("span"),time=document.createElement("small");b.type="button";b.className="mail-row"+(t.unread?" unread":"");title.textContent=t.username+(t.unread?" · "+t.unread:"");preview.textContent=(t.outgoing?"Ty: ":"")+t.body;time.textContent=mailTime(t.created_at);b.append(title,preview,time);b.onclick=()=>openThread({id:t.peer_id,username:t.username});return b});
 $("#mailThreadList").replaceChildren(...(threads.length?threads:[emptyMail("Nie masz jeszcze rozmów. Kliknij nick na czacie lub napisz nową wiadomość.")]));
 const invites=mailData.invites.map(i=>{const card=document.createElement("article"),title=document.createElement("strong"),detail=document.createElement("small");card.className="mail-invite";title.textContent=i.gang;detail.textContent=(i.incoming?"Od: "+i.sender:"Do: "+i.recipient)+" · "+mailTime(i.created_at);card.append(title,detail);
 if(i.incoming&&i.status==="pending"){const actions=document.createElement("div");actions.className="mail-actions";for(const [accept,label] of [[true,"Przyjmij"],[false,"Odrzuć"]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>respondInvite(i.id,accept);actions.append(b)}card.append(actions)}
 else {const st=document.createElement("small");st.textContent=({pending:"Oczekuje",accepted:"Przyjęte",declined:"Odrzucone",expired:"Wygasło"})[i.status]||i.status;card.append(st)}return card});
 $("#mailInvites").replaceChildren(...(invites.length?invites:[emptyMail("Brak zaproszeń do bandy.")]));
}
async function loadMail(){
 if(!player||mailLoading)return;mailLoading=true;const id=player.id;
 try{const data=await api("/api/mail");if(player?.id!==id)return;mailData=data;renderMail()}
 catch(e){if(mailTab==="mail"&&!mailData)mailStatus(e.message)}finally{mailLoading=false}
}
function openThread(peer){mailPeer=peer;threadSignature="";$("#mailThreadName").textContent=peer.username;$("#mailReplyInput").value="";$("#mailThreadMessages").replaceChildren(emptyMail("Wczytywanie rozmowy…"));showMail("thread");loadThread()}
async function loadThread(){
 if(!player||!mailPeer||mailView!=="thread"||mailTab!=="mail"||threadLoading)return;threadLoading=true;const id=player.id,peer=mailPeer.id;
 try{const d=await post("/api/mail/thread",{peerId:peer});if(player?.id!==id||mailPeer?.id!==peer||mailView!=="thread")return;
 const signature=d.messages.map(m=>m.id).join(",");const box=$("#mailThreadMessages"),bottom=box.scrollHeight-box.scrollTop-box.clientHeight<45;
 if(signature!==threadSignature||!signature){const nodes=d.messages.map(m=>{const article=document.createElement("article"),head=document.createElement("div"),name=document.createElement("b"),time=document.createElement("time"),body=document.createElement("p");name.textContent=m.outgoing?"Ty":d.peer.username;time.textContent=mailTime(m.created_at);body.textContent=m.body;head.append(name,time);article.append(head,body);if(m.outgoing)article.className="own-chat";return article});box.replaceChildren(...(nodes.length?nodes:[emptyMail("To początek prywatnej rozmowy.")]));if(bottom||!threadSignature)box.scrollTop=box.scrollHeight;threadSignature=signature}
 }catch(e){if(mailPeer?.id===peer)mailStatus(e.message)}finally{threadLoading=false;loadMail()}
}
function composeMail(username=""){if($("#streetChat").classList.contains("chat-collapsed"))$("#chatToggle").click();$("#mailRecipient").value=username;$("#mailInput").value="";showMail("compose");$("#mailRecipient").focus()}
async function sendMail(username,input){
 if(!player||mailSending)return;const message=input.value.trim();if(!message||!username.trim())return;mailSending=true;mailStatus("");
 try{const d=await post("/api/mail/send",{username,message});input.value="";if(mailView==="compose")openThread(d.peer);else await loadThread();loadMail()}
 catch(e){mailStatus(e.message)}finally{mailSending=false}
}
async function sendInvite(username){
 if(!player||mailSending)return;if(!username.trim()){mailStatus("Wpisz login gracza.");return}mailSending=true;mailStatus("");
 try{const d=await post("/api/gangs/invite",{username});mailStatus(d.message);loadMail()}catch(e){mailStatus(e.message)}finally{mailSending=false}
}
async function respondInvite(id,accept){
 if(mailSending)return;mailSending=true;mailStatus("");
 try{const d=await post("/api/gangs/invite/respond",{id,accept});mailStatus(d.message);await loadMail();if(accept){refreshGangs();const me=await api("/api/me");if(me.player)renderPlayer(me.player)}}catch(e){mailStatus(e.message)}finally{mailSending=false}
}
$("#chatTabPublic").onclick=()=>selectChat("public");$("#chatTabMail").onclick=()=>selectChat("mail");$("#mailNew").onclick=()=>composeMail();
$("#mailThreadsTab").onclick=()=>selectMailFilter("threads");$("#mailInvitesTab").onclick=()=>selectMailFilter("invites");
$("#mailThreadBack").onclick=$("#mailComposeBack").onclick=()=>showMail("overview");
$("#mailComposeForm").onsubmit=e=>{e.preventDefault();sendMail($("#mailRecipient").value,$("#mailInput"))};
$("#mailReplyForm").onsubmit=e=>{e.preventDefault();if(mailPeer)sendMail(mailPeer.username,$("#mailReplyInput"))};
$("#mailInviteButton").onclick=()=>sendInvite($("#mailRecipient").value);
$("#mailReplyInvite").onclick=()=>{if(mailPeer)sendInvite(mailPeer.username)};
for(const [id,form] of [["#chatInput","#chatForm"],["#mailInput","#mailComposeForm"],["#mailReplyInput","#mailReplyForm"]])$(id).addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();$(form).requestSubmit()}});
setInterval(()=>{if(player){if(mailTab==="mail"&&mailView==="thread"&&!$("#streetChat").classList.contains("chat-collapsed"))loadThread();else loadMail()}},10000);

// 0.48 panels use the same compact game controls and server-authoritative APIs.
let crafting48=null,gang48=null,pet48=null,publicProfileId=null,profileEditId=null;
let expansionLoads=new Set(),pendingPollAt=0,pendingRefreshAt=0;
const e48=s=>esc(String(s??""));
const b48=bonus=>Object.entries(bonus||{}).map(([k,v])=>({attack:"ATT",defense:"DEF",dexterity:"DEX",collection:"puszki",donation:"datki",study:"krótsza nauka",travel:"krótsze podróże",regen:"regeneracja MP"}[k]||k)+" +"+v+(["collection","donation","study","travel","regen"].includes(k)?"%":"")).join(" · ");
const row48=(title,desc,buttons="",photo="")=>'<div class="expansion-row">'+(photo?'<img class="expansion-thumb" src="/images/photos-v34/'+e48(photo)+'.webp" alt="">':"")+'<div class="expansion-copy"><b>'+e48(title)+'</b><small>'+desc+'</small></div>'+buttons+'</div>';
const btn48=(label,path,body={},disabled=false)=>'<button type="button" data-action48="'+e48(path)+'" data-body48="'+e48(JSON.stringify(body))+'" '+(disabled?"disabled":"")+'>'+e48(label)+'</button>';
function bind48(root,after){root.querySelectorAll?.("[data-action48]")?.forEach(b=>b.onclick=()=>featureAction(b.dataset.action48,JSON.parse(b.dataset.body48),after))}
async function loadPanel48(key,url,render){
 if(!player||expansionLoads.has(key))return;const id=player.id;expansionLoads.add(key);
 try{const data=await api(url);if(player?.id===id)render(data)}
 catch(e){const element=$("#"+({craft:"craftingBody",gang:"gang48Body",pet:"pet48Body",donation:"donationState"}[key]||"gameMsg"));if(element)element.textContent=e.message}
 finally{expansionLoads.delete(key)}
}
function loadCraft48(){return loadPanel48("craft","/api/crafting",d=>{crafting48=d;renderCraft48()})}
function renderCraft48(){
 if(!crafting48||!player)return;const p=player,x=p.expansion48||{},items=p.collectibles||{},owned=x.craftedOwned||{},equipped=x.craftedEquipped||[],root=$("#craftingBody");
 const relics=crafting48.relics.filter(r=>items[r.id]>0);
 root.innerHTML='<p>Jedno znalezisko i po jednym wykonanym przedmiocie z każdej kategorii mogą dawać premie. Założonego rupiecia nie można zużyć ani sprzedać.</p><p><b>Aktywne premie:</b> '+e48(b48(Object.fromEntries(Object.entries(x.bonus||{}).filter(([,n])=>n)))||"Brak")+'</p><div data-craft-pane="relics"><h3>Rupiecie</h3>'+
 (relics.map(r=>row48(r.name,e48(b48(r.bonus))+" · posiadasz "+items[r.id],btn48(x.equippedRelic===r.id?"Zdejmij":"Załóż","/api/crafting/relic",{id:x.equippedRelic===r.id?null:r.id}),r.id)).join("")||"<p>Nie masz znalezisk.</p>")+'</div><div data-craft-pane="craft"><h3>Projekty</h3>'+
 crafting48.recipes.map(r=>{const ingredients=Object.entries(r.ingredients).map(([id,n])=>e48(crafting48.relics.find(i=>i.id===id)?.name||id)+" "+Math.max(0,(items[id]||0)-(x.equippedRelic===id?1:0))+"/"+n).join(" · "),valid=Object.entries(r.ingredients).every(([id,n])=>(items[id]||0)-(x.equippedRelic===id?1:0)>=n);
 return row48(r.name,e48(({combat:"Walka",utility:"Zbieranie i datki",study:"Nauka"})[r.slot])+" · "+e48(b48(r.bonus))+"<br>"+ingredients+"<br>Koszt: "+money(r.cost),owned[r.id]?btn48(equipped.includes(r.id)?"Zdejmij":"Załóż","/api/crafting/equip",{id:r.id}):btn48("Wykonaj","/api/crafting/create",{id:r.id},!valid||p.cashCents<r.cost),r.photo)}).join("")+"</div>";
 root.dataset.view=inventorySection;bind48(root,()=>{renderCraft48()})
}

function donationLink48(){return (window.location?.origin||"https://menel-game-reborn.onrender.com")+"/?menel="+encodeURIComponent(player.id)}
$("#donationCopy").onclick=async()=>{if(!player)return;const link=donationLink48();try{await navigator.clipboard.writeText(link);$("#gameMsg").textContent="Link do datków skopiowany."}catch{ $("#donationState").textContent=link }};
$("#donationClaim").onclick=()=>featureAction("/api/donations/claim",{},loadDonations48);
function loadDonations48(){return loadPanel48("donation","/api/donations",d=>{
 $("#donationState").textContent="Pojemnik: "+money(d.bank)+" / "+money(d.capacity)+" · Dziś: "+d.count+"/50 datków";
 $("#donationCup").value=d.bank;$("#donationCup").max=d.capacity;$("#donationClaim").disabled=!d.bank;
 $("#donationRecent").innerHTML=d.recent.map(r=>row48(r.username,e48(new Date(r.created_at).toLocaleString("pl-PL")),money(r.amount))).join("")||"<p>Brak otrzymanych datków.</p>";
})}
function sharedId48(){try{return new URLSearchParams(window.location?.search||"").get("menel")}catch{return null}}
let publicBackTab=null;
async function openPublic48(id,preview=false,backTab=null){
 if(!/^\d{1,15}$/.test(String(id)))return;publicProfileId=id;publicBackTab=backTab;
 const root=preview?$("#sharedProfilePreview"):$("#publicProfileContent");
 if(preview)root.classList.remove("hidden");else navigate("public-profile");
 root.textContent="Wczytywanie profilu…";
 try{const {profile:p}=await api("/api/players/"+id);if(!preview&&String(publicProfileId)!==String(id))return;
 root.innerHTML='<div class="public-menel"><div class="avatar-art avatar-1 character-avatar"></div><div class="profile-social-data"><h2>'+e48(p.name)+'</h2>'+(p.journalTitle?'<p class="j70-title">'+e48(p.journalTitle)+'</p>':'')+'<p>Poziom '+p.level+' · '+p.xp+' XP · '+e48(p.district||"")+'</p><p>Banda: '+e48(p.gang||"—")+' · Wygrane: '+p.wins+'</p><p>Zwierzak: '+e48(p.pet?.name||"Nie pokazano")+'</p>'+(p.bio?'<p>'+e48(p.bio)+'</p>':"")+'</div></div>'+
 (preview?'<button id="guest56">Przekaż darmowy datek 0,10 zł</button><p id="guestStatus56"></p>':String(player?.id)===String(id)?'<p>To Twój profil. Link do datków: <input readonly value="'+e48(donationLink48())+'"></p>':'<div class="inline"><input id="publicAmount48" type="number" min=".01" max="10" step=".01" value="1" aria-label="Kwota datku"><button id="publicDonate48">Przekaż datek</button></div><p>Od 0,01 do 10 zł z Twojego portfela. Jeden datek dziennie dla tego gracza.</p>');
 root.insertAdjacentHTML("beforeend",'<p>Punkty rankingu: '+(p.rank||0)+' · Medal rankingu: '+e48(p.medal||"—")+' · Medal walk: '+e48(p.fightMedal||"—")+'</p><label>Sygnatura <input readonly value="'+e48(p.name+" | lvl "+p.level+" | "+p.xp+" XP | "+(p.rank||0)+" pkt")+'"></label>');if($("#guest56"))$("#guest56").onclick=async()=>{try{const d=await api("/api/56/guest",{method:"POST",body:JSON.stringify({id})});$("#guestStatus56").textContent=d.message;$("#guest56").disabled=true}catch(e){$("#guestStatus56").textContent=e.message}};
 if($("#publicDonate48"))$("#publicDonate48").onclick=()=>featureAction("/api/donations/send",{id,amountCents:cashInput("#publicAmount48")});
 }catch(e){root.textContent=e.message}
}
$("#publicBack").onclick=()=>{navigate("profile");if(publicBackTab==="ranking")chooseSub("profile","ranking");publicBackTab=null};
$("#profilePublicOpen").onclick=()=>openPublic48(player.id);
$("#publicSearch").onclick=async()=>{try{const d=await api("/api/players/search?q="+encodeURIComponent($("#publicSearchName").value));$("#publicSearchResults").innerHTML=d.players.map(p=>row48(p.name,"Poziom "+p.level,'<button data-public48="'+e48(p.id)+'">Profil</button>')).join("")||"<p>Nie znaleziono graczy.</p>";document.querySelectorAll("[data-public48]").forEach(b=>b.onclick=()=>openPublic48(b.dataset.public48))}catch(e){$("#publicSearchResults").textContent=e.message}};
function renderSettings48(){if(!player)return;const x=player.expansion48||{},active=x.vacationUntil&&Date.parse(x.vacationUntil)>Date.now()+clockOffset;
 if(profileEditId!==player.id){profileEditId=player.id;$("#profileBioEdit").value=x.bio||"";$("#profileHidePet").checked=!!x.hidePet}
 $("#vacationStatus").textContent=active?"Urlop do "+new Date(x.vacationUntil).toLocaleString("pl-PL"):"Urlop nieaktywny.";
 $("#vacationToggle").textContent=active?"Zakończ urlop":"Rozpocznij urlop";
}
$("#profileBioSave").onclick=()=>featureAction("/api/profile/edit",{bio:$("#profileBioEdit").value,hidePet:$("#profileHidePet").checked});
$("#vacationToggle").onclick=()=>featureAction("/api/settings/vacation",{enabled:!(player.expansion48?.vacationUntil&&Date.parse(player.expansion48.vacationUntil)>Date.now()+clockOffset),days:Number($("#vacationDays56").value)},renderSettings48);
function loadGang48(){return loadPanel48("gang","/api/gang/expanded",d=>{gang48=d;renderGang48()})}
$("#gang48Refresh").onclick=loadGang48;
const emblem48={shield:"◆",star:"★",crown:"♛",anchor:"⚓",bolt:"ϟ",wheel:"✥"};
function renderGang48(){
 if(!gang48||!player)return;const d=gang48,g=d.own,root=$("#gang48Body"),leader=g?.role==="leader",now=Date.now()+clockOffset;
 const tile=d.territories.map(t=>'<div class="territory-tile '+(g&&String(t.owner)===String(g.id)?"owned":"")+'"><b>'+e48(t.name)+'</b><small>'+e48(t.owner_name||"Wolny rewir")+'</small><small>'+((g&&String(t.owner)===String(g.id))?"Twój rewir":(t.points||0)+"/100 wpływu")+'</small><progress max="100" value="'+(g&&String(t.owner)===String(g.id)?100:t.points||0)+'"></progress>'+(Date.parse(t.protected_until)>now?'<small>Ochrona do '+e48(new Date(t.protected_until).toLocaleString("pl-PL"))+'</small>':"")+'</div>').join("");
 let html="<div data-gang-pane='territory'><h3>Rewiry Szczecina</h3><div class='territory-grid'>"+tile+"</div></div>";
 if(g){
 const own=d.territories.filter(t=>String(t.owner)===String(g.id)).length,patrolWait=Date.parse(d.patrolAt)+6*3600000>now;
 html='<div data-gang-pane="own"><h3>'+e48(emblem48[g.emblem]||"◆")+" "+e48(g.name)+'</h3><p>'+e48(g.motto||"")+'</p><p>Odznaczenia: '+(g.score>=30?" Zgrana ekipa ·":"")+(g.score>=100?" Weterani ·":"")+(own?" Władcy dzielnic ("+own+")":"")+(g.score<30&&!own?" Brak odznaczeń":"")+'</p></div>'+
 '<div data-gang-pane="training"><h3>Treningi bandy</h3>'+g.trainings.map(t=>row48(t.name,"Poziom "+(g.specialties?.[t.id]||0)+"/"+t.max+" · premia +"+(g.specialties?.[t.id]||0)*t.unit+(t.id==="study"?"%":""),leader&&t.next?btn48("Ulepsz · "+money(t.next.price),"/api/gang/specialty",{id:t.id},g.treasury<t.next.price):"")).join("")+
 (leader?'<h3>Ustawienia bandy</h3><div class="inline"><input id="gangMotto48" maxlength="120" placeholder="Motto" value="'+e48(g.motto||"")+'"><select id="gangEmblem48">'+Object.entries(emblem48).map(([id,v])=>'<option value="'+id+'" '+(g.emblem===id?"selected":"")+'>'+v+' '+id+'</option>').join("")+'</select><button id="gangStyle48">Zapisz</button></div><div class="inline"><input id="gangWithdraw48" type="number" min=".01" max="'+g.level*100+'" step=".01" placeholder="Kwota w zł"><button id="gangWithdrawButton48">Wypłać ze skarbca</button></div><p>Wypłata lidera raz na 24 godziny, do '+money(g.level*10000)+'.</p>':"")+
 '</div><div data-gang-pane="chat"><h3>Czat bandy</h3><div class="gang48-chat">'+(d.chat.map(m=>'<p><b>'+e48(m.username)+':</b> '+e48(m.body)+'</p>').join("")||"<p>Brak wiadomości.</p>")+'</div><div class="inline"><input id="gangChat48" maxlength="300" placeholder="Wiadomość do bandy"><button id="gangSend48">Wyślij</button></div>'+
 '</div><div data-gang-pane="pacts"><h3>Sojusze i wojny</h3><p>Wojna po akceptacji obu band trwa 72 godziny. Wygrane pojedynki między nimi dają punkty wojenne.</p>'+
 (leader?'<div class="inline"><select id="gangPactTarget48">'+d.gangs.filter(z=>String(z.id)!==String(g.id)).map(z=>'<option value="'+e48(z.id)+'">'+e48(z.name)+'</option>').join("")+'</select><button id="gangWar48">Zaproponuj wojnę</button><button id="gangAlliance48">Zaproponuj sojusz</button></div>':"")+
 (d.pacts.map(t=>row48(t.proposer_name+" – "+t.recipient_name,(t.kind==="war"?"Wojna":"Sojusz")+" · "+e48(({pending:"Oczekuje",active:"Aktywna",declined:"Odrzucona",ended:"Zakończona"})[t.status])+(t.kind==="war"?" · "+t.proposer_score+":"+t.recipient_score+(t.status==="ended"?" · "+(t.proposer_score===t.recipient_score?"Remis":"Wygrywa "+e48(t.proposer_score>t.recipient_score?t.proposer_name:t.recipient_name)):""):""),leader&&t.status==="pending"&&String(t.recipient)===String(g.id)?btn48("Akceptuj","/api/gang/pact/respond",{id:t.id,action:"accept"})+btn48("Odrzuć","/api/gang/pact/respond",{id:t.id,action:"decline"}):leader&&t.status==="active"&&t.kind==="alliance"?btn48("Zakończ","/api/gang/pact/respond",{id:t.id,action:"end"}):"")).join("")||"<p>Brak relacji.</p>")+
 '</div><div data-gang-pane="territory"><h3>Patrol</h3><p>Aktualna dzielnica: '+e48(player.district.name)+'. Patrol daje 10 punktów wpływu, zwycięstwo w pojedynku z inną bandą daje 15. Przejęcie przy 100 pkt; ochrona rewiru przez 24 h. Członkowie bandy zbierają na własnym rewirze o 10% więcej puszek.</p>'+btn48(patrolWait?"Patrol niedostępny":"Patroluj · 15 MP","/api/gang/patrol",{},patrolWait||player.energy<15)+'</div>'+html;
 }else html="<p>Dołącz do bandy, aby uczestniczyć w rywalizacji.</p>"+html;
 root.innerHTML=html;root.dataset.view=gangView;bind48(root,loadGang48);
 if($("#gangStyle48"))$("#gangStyle48").onclick=()=>featureAction("/api/gang/style",{motto:$("#gangMotto48").value,emblem:$("#gangEmblem48").value},loadGang48);
 if($("#gangWithdrawButton48"))$("#gangWithdrawButton48").onclick=()=>featureAction("/api/gang/withdraw",{amountCents:cashInput("#gangWithdraw48")},loadGang48);
 if($("#gangSend48"))$("#gangSend48").onclick=()=>featureAction("/api/gang/chat",{body:$("#gangChat48").value},loadGang48);
 for(const [el,kind] of [["gangWar48","war"],["gangAlliance48","alliance"]])if($("#"+el))$("#"+el).onclick=()=>featureAction("/api/gang/pact",{kind,id:$("#gangPactTarget48").value},loadGang48);
}
function loadPet48(){return loadPanel48("pet","/api/pets/competition",d=>{pet48=d;renderPet48()})}
$("#pet48Refresh").onclick=loadPet48;
function renderPet48(){if(!pet48||!player)return;const d=pet48,root=$("#pet48Body");
 root.innerHTML='<p>Zawody sprawnościowe z kompanami innych graczy. Bez obrażeń; wynik zależy od treningu, więzi i losowania.</p><p>Wygrane: '+d.wins+' · Przegrane: '+d.losses+' · Dzisiaj: '+(d.dailyCount||0)+'/10</p>'+btn48(d.enabled?"Zrezygnuj z rywalizacji":"Włącz rywalizację","/api/pets/competition/toggle",{enabled:!d.enabled})+
 '<h3>Rywalizacja w dzielnicy</h3>'+(d.rivals.map(r=>row48(r.name,e48(r.pet)+" · więź "+r.rank,btn48("Zawody · 5 MP","/api/pets/competition/start",{id:r.id,discipline:$("#petDiscipline55").value},!d.enabled||(d.dailyCount||0)>=10||d.nextAt>Date.now()+clockOffset||player.energy<5))).join("")||"<p>Brak chętnych rywali.</p>")+
 "<h3>Ostatnie wyniki</h3>"+(d.history.map(h=>row48(h.report.challenger+" – "+h.report.opponent,(h.report.discipline?e48(h.report.discipline)+" · ":"")+e48(h.report.petA)+" "+h.report.scoreA+" : "+h.report.scoreB+" "+e48(h.report.petB)+" · "+(h.report.winner?"Zwycięzca: "+e48(h.report.winner):"Remis"))).join("")||"<p>Brak zawodów.</p>");bind48(root,loadPet48);$("#petWeekly55").innerHTML=rankRows55(d.weekly||[],true)
}
function updatePending48(){
 const pending=pvpData?.pending;$("#pendingFightCard").classList.toggle("hidden",!pending);
 $("#pendingAlert").classList.toggle("hidden",!pending);
 if(!pending)return;
 const left=Date.parse(pending.endsAt)-Date.now()-clockOffset,txt=(pending.incoming?"Nadchodzący atak: ":"Pojedynek z: ")+pending.opponent+" · "+(left>0?countdown(left):"Oczekiwanie na wynik");
 $("#pendingFightInfo").textContent=txt;$("#pendingAlert").textContent=txt;$("#pendingCancel56").classList.toggle("hidden",pending.incoming);$("#pendingCancel56").disabled=left<=0;$("#pendingAvoid").classList.toggle("hidden",!pending.incoming);$("#pendingAvoid").disabled=!(player.skills?.levels?.dexterity>=20)||player.energy<5||left<=0;
 if(left<=0&&Date.now()-pendingRefreshAt>10000){pendingRefreshAt=Date.now();loadPvp()}
}
$("#pendingCancel56").onclick=()=>featureAction("/api/56/fight/cancel",{},loadPvp);
$("#pendingAvoid").onclick=()=>featureAction("/api/pvp/avoid",{},loadPvp);
$("#pendingAlert").onclick=()=>{navigate("pvp");selectPvpView("fight")};

setInterval(async()=>{if(!player||!gang48?.own||!$("#page-gangs").classList.contains("active"))return;const id=player.id;try{const d=await api("/api/gang/chat");if(player?.id!==id)return;const chat=document.querySelector(".gang48-chat");if(chat){chat.innerHTML=d.chat.map(m=>'<p><b>'+e48(m.username)+':</b> '+e48(m.body)+'</p>').join("")||"<p>Brak wiadomości.</p>";chat.scrollTop=chat.scrollHeight}}catch{}},10000);
// 0.55 — separate city tabs and expanded rankings.
let equipment55=null,market55=null,events55=null,events55Busy=false;
function rankRows55(rows,weekly=false){return rows.map((r,i)=>'<div class="fight-row"><b>'+(i+1)+'. '+e48(r.username)+'</b><span>'+e48(String(weekly?r.points:r.value))+(weekly?' pkt · '+r.wins+' wygranych':'')+'</span></div>').join("")||"<p>Brak wyników.</p>"}
// Sorting happens server-side, including players outside the currently visible page.
let rankingTab="players";
const rankingState={players:{sort:"xp",dir:"desc",page:0,request:0},gangs:{sort:"points",dir:"desc",page:0,request:0}};
const rankingColumns={players:["username","level","xp","cans","finds","events","pets","rank","weekly"],gangs:["name","leader","level","members","points"]};
function rankNumber(value){return Number(value||0).toLocaleString("pl-PL")}
function rankLink(id,name){return '<a class="ranking-player-link" href="/?menel='+encodeURIComponent(id)+'" data-ranking-profile="'+esc(String(id))+'">'+esc(name)+'</a>'}
function updateRankHeaders(kind){
 const state=rankingState[kind];
 for(const key of rankingColumns[kind]){const th=$("#rank-"+kind+"-"+key),active=state.sort===key;th.setAttribute("aria-sort",active?(state.dir==="asc"?"ascending":"descending"):"none");th.classList.toggle("rank-sorted",active);const marker=th.querySelector("span");if(marker)marker.textContent=active?(state.dir==="asc"?"▲":"▼"):"↕"}
}
function selectRankSort(kind,key){
 const state=rankingState[kind];if(!state||!rankingColumns[kind].includes(key))return;
 state.dir=state.sort===key?(state.dir==="asc"?"desc":"asc"):(["username","name","leader"].includes(key)?"asc":"desc");
 state.sort=key;state.page=0;updateRankHeaders(kind);return loadRankingTable(kind);
}
async function loadRankingTable(kind){
 if(!player)return;const state=rankingState[kind],request=++state.request,account=player.id,root=$("#"+(kind==="players"?"leaderboard":"rankGangBody")),status=$("#rank-"+kind+"-status"),prev=$("#rank-"+kind+"-prev"),next=$("#rank-"+kind+"-next"),columns=rankingColumns[kind].length+1;
 updateRankHeaders(kind);prev.disabled=next.disabled=true;status.textContent="Wczytywanie…";
 try {
 const d=await api("/api/ranking-table?kind="+kind+"&sort="+state.sort+"&dir="+state.dir+"&page="+state.page);
 if(state.request!==request||player?.id!==account)return;
 if(!d.rows.length&&state.page>0){state.page--;return loadRankingTable(kind)}
 const base=d.page*d.pageSize;
 root.innerHTML=d.rows.map((r,i)=>{
 const values=kind==="players"?[rankLink(r.id,r.username),...rankingColumns.players.slice(1).map(k=>rankNumber(r[k]))]:[esc(r.name),rankLink(r.leader_id,r.leader),...rankingColumns.gangs.slice(2).map(k=>rankNumber(r[k]))];
 return '<tr class="'+(kind==="players"&&String(r.id)===String(player.id)?"ranking-self":"")+'"><td>'+(base+i+1)+'</td>'+values.map(v=>'<td>'+v+'</td>').join("")+'</tr>'
 }).join("")||'<tr><td colspan="'+columns+'">Brak wyników.</td></tr>';
 root.querySelectorAll?.("[data-ranking-profile]").forEach(a=>a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();openPublic48(a.dataset.rankingProfile,false,"ranking")});
 status.textContent=d.rows.length?"Strona "+(d.page+1)+" · "+(base+1)+"–"+(base+d.rows.length):"Brak wyników";
 prev.disabled=d.page===0;next.disabled=!d.hasNext;
 }catch(e){if(state.request!==request||player?.id!==account)return;root.innerHTML='<tr><td colspan="'+columns+'">'+esc(e.message)+'</td></tr>';status.textContent="Nie udało się wczytać rankingu.";prev.disabled=state.page===0;next.disabled=true}
}
function setRankingTab(kind,load=true){
 if(!Object.hasOwn(rankingState,kind))return;rankingTab=kind;
 for(const [key,suffix] of [["players","Players"],["gangs","Gangs"]]){
 const active=key===kind,tab=$("#rankTab"+suffix);tab.classList.toggle("selected",active);tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;
 $("#rankPane"+suffix).classList.toggle("hidden",!active);
 }
 if(load)return loadRankingTable(kind);
}
$("#rankTabPlayers").onclick=()=>setRankingTab("players");
$("#rankTabGangs").onclick=()=>setRankingTab("gangs");
for(const [key,suffix] of [["players","Players"],["gangs","Gangs"]]){
 $("#rankTab"+suffix).onkeydown=e=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();const target=e.key==="Home"?"players":e.key==="End"?"gangs":key==="players"?"gangs":"players";setRankingTab(target);$("#rankTab"+(target==="players"?"Players":"Gangs")).focus()}
}
document.querySelectorAll("[data-rank-sort]").forEach(b=>b.onclick=()=>selectRankSort(b.dataset.rankKind,b.dataset.rankSort));
for(const kind of ["players","gangs"]){$("#rank-"+kind+"-prev").onclick=()=>{if(rankingState[kind].page>0){rankingState[kind].page--;loadRankingTable(kind)}};$("#rank-"+kind+"-next").onclick=()=>{rankingState[kind].page++;loadRankingTable(kind)}}
$("#petDiscipline55").onchange=renderPet48;
async function loadEquipment55(){try{const id=player?.id,d=await api("/api/equipment55");if(player?.id!==id)return;equipment55=d.catalog;renderEquipment55()}catch(e){$("#equipment55Body").textContent=e.message}}
function renderEquipment55(){
 if(!equipment55||!player)return;const x=player.expansion55||{},owned=x.owned||[],slots=x.equipped||{},root=$("#equipment55Body");
 root.innerHTML='<p><b>Aktywne premie:</b> '+e48(b48(Object.fromEntries(Object.entries(x.bonus||{}).filter(([,n])=>n)))||"Brak")+'</p>'+[["clothes","Odzież"],["shoes","Obuwie"],["bag","Sprzęt do zbierania"],["jewelry","Biżuteria"],["hands","Rękawice"],["watch","Zegarek"],["head","Nakrycie głowy"],["accessory","Akcesoria"]].filter(([slot])=>equipment55.some(e=>e.slot===slot&&(!e.zkPrice||owned.includes(e.id)))).map(([slot,label])=>'<h2>'+label+'</h2>'+equipment55.filter(e=>e.slot===slot&&(!e.zkPrice||owned.includes(e.id))).map(e=>row48(e.name,e48(b48(e.bonus))+' · '+(e.zkPrice?e.zkPrice+" ZK":money(e.price)),owned.includes(e.id)?btn48(slots[slot]===e.id?"Zdejmij":"Załóż","/api/equipment55/equip",{id:e.id}):btn48("Kup","/api/equipment55/buy",{id:e.id},player.cashCents<e.price),e.photo)).join("")).join("");bind48(root,loadEquipment55)
}
$("#equipment55Refresh").onclick=loadEquipment55;
async function loadMarket55(){try{const id=player?.id,d=await api("/api/market55");if(player?.id!==id)return;market55=d;renderMarket55()}catch(e){$("#market55Body").textContent=e.message}}
function renderMarket55(){
 if(!market55||!player)return;const root=$("#market55Body"),catalog=player.collectibleCatalog||[],items=player.collectibles||{},reserved=player.expansion48?.equippedRelic;
 const available=catalog.filter(i=>(items[i.id]||0)>(i.id===reserved?1:0));
 $("#market55Sell").innerHTML=available.length?'<h2>Wystaw znalezisko</h2><div class="inline"><select id="market55Item">'+available.map(i=>'<option value="'+e48(i.id)+'">'+e48(i.name)+' · lombard '+money(i.priceCents)+'</option>').join("")+'</select><label>Cena zł <input type="number" id="market55Price" step=".01" min=".01" placeholder="Cena"></label><button id="market55List">Wystaw 1 szt.</button></div>':"<p>Nie masz wolnych rupieci do wystawienia.</p>";
 const submit=$("#market55List");if(submit)submit.onclick=()=>featureAction("/api/market55/list",{id:$("#market55Item").value,price:cashInput("#market55Price")},loadMarket55);
 root.innerHTML=(market55.listings||[]).map(r=>{const i=catalog.find(i=>i.id===r.item),own=String(r.seller)===String(player.id),expired=Date.parse(r.expires_at)<=Date.now()+clockOffset;return row48(i?.name||r.item,e48(r.username)+' · '+money(r.price)+' · '+(expired?"Wygasła":'do '+e48(new Date(r.expires_at).toLocaleString("pl-PL"))),own?btn48(expired?"Odbierz":"Wycofaj","/api/market55/cancel",{id:r.id}):btn48("Kup","/api/market55/buy",{id:r.id},expired||player.cashCents<r.price),r.item)}).join("")||"<p>Brak ofert.</p>";bind48(root,loadMarket55)
}
$("#market55Refresh").onclick=loadMarket55;
async function loadEvents55(){if(events55Busy)return;events55Busy=true;try{const id=player?.id,d=await api("/api/city55");if(player?.id!==id)return;events55=d;renderEvents55()}catch(e){$("#events55Body").textContent=e.message}finally{events55Busy=false}}
function renderEvents55(){
 if(!events55||!player)return;const root=$("#events55Body"),d=events55;
 root.innerHTML='<p>Zmiana wydarzeń: '+e48(new Date(d.nextAt).toLocaleString("pl-PL"))+' · '+(d.claimed?"Nagroda tego cyklu odebrana":"Nagroda dostępna")+'</p>'+d.events.map(e=>{const here=e.id===player.district.id,progress=Math.min(e.quantity,e.progress);return row48(e.district+' – '+e.name,(e.kind==="cans"?"Oddaj "+e.quantity+" puszek":"Ukończ "+e.quantity+" lokalne wydarzenia przy podwórku")+' · '+progress+'/'+e.quantity+'<br>Nagroda: '+money(e.reward)+' · '+e.xp+' XP',here?btn48("Odbierz nagrodę","/api/city55/claim",{id:e.id,cycle:d.cycle},d.claimed||progress<e.quantity||!!player.journey)+(e.kind==="search"&&progress<e.quantity?' <button type="button" data-event-yard>Na podwórko</button>':""):'<button type="button" data-event-map="'+e48(e.id)+'">Zobacz trasę</button>')}).join("");bind48(root,loadEvents55);document.querySelectorAll("[data-event-map]").forEach(b=>b.onclick=()=>{openCityView("map");selectDistrict(b.dataset.eventMap)});document.querySelectorAll("[data-event-yard]").forEach(b=>b.onclick=()=>openCityView("yard"))
}
$("#events55Refresh").onclick=loadEvents55;
setInterval(()=>{if(player&&cityView==="events55"&&$("#page-city").classList.contains("active")&&events55?.nextAt<=Date.now()+clockOffset)loadEvents55()},15000);
refresh().catch(e=>{console.error(e);showAuth()});


// 0.56 — new services, kept in the same compact retro navigation.
let street56="newspaper",streetRequest56=0,news78District="all",news78Next=0,news78Loading=false,news78Attempt=0;
const e56=v=>esc(String(v??""));
const date56=v=>v?new Date(v).toLocaleString("pl-PL"):"—";
const active56=v=>Date.parse(v)>Date.now()+clockOffset;
function button56(label,action,payload={},disabled=false){return '<button data-action56="'+e56(action)+'" data-payload56="'+e56(JSON.stringify(payload))+'" '+(disabled?'disabled':'')+'>'+e56(label)+'</button>'}
function bind56(root,after){root.querySelectorAll("[data-action56]").forEach(b=>b.onclick=()=>featureAction("/api/56/"+b.dataset.action56,JSON.parse(b.dataset.payload56),after))}
function feature77Row(photo,title,body){return '<article class="feature77-row"><img class="feature77-photo" src="'+photo+'" alt=""><div><h2>'+e56(title)+'</h2>'+body+'</div></article>'}
async function openStreet56(view,refresh=false){
 if(view==="back"){openCityView("yard");return}
 street56=view;document.querySelectorAll("#cityQuick86 button").forEach(b=>{if(b.dataset.open56===view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});const request=++streetRequest56; if(!refresh)navigate("street56");const root=$("#streetBody56");
 if(view==="newspaper"){if(!refresh)news78District="all";news78Loading=true;news78Attempt=Date.now();}
 $("#streetTitle56").textContent=({newspaper:"Gazeta miejska",health:"Szpital i morale",raffle:"Darmowe losowanie"})[view];
 if(!refresh)root.textContent="Wczytywanie…";
 try{
  const d=await api(view==="newspaper"?"/api/56/newspaper?district="+encodeURIComponent(news78District):"/api/56/status");
  if(request!==streetRequest56||!player||!$("#page-street56").classList.contains("active"))return;
  if(view==="newspaper"){
   news78District=d.selected;news78Next=d.nextAt;
   root.innerHTML=newspaper78Markup(d);
   const choose=id=>{news78District=id;openStreet56("newspaper",true)};
   $("#news78District").onchange=e=>choose(e.target.value);
   $("#news78Refresh").onclick=()=>openStreet56("newspaper",true);
   root.querySelectorAll("[data-news78-district]").forEach(b=>b.onclick=()=>{choose(b.dataset.news78District);root.scrollIntoView?.({behavior:"smooth",block:"start"})});
  }else if(view==="health"){
   const h=d.health;root.innerHTML=feature77Row('/images/photos-v34/blanket-bed.webp','Samopoczucie','<progress max="100" value="'+h.morale+'"></progress><p>Morale: '+h.morale+'/100 · wpływa na szkolenia i statystyki walk.</p>'+button56("Odpocznij · 10 MP","rest",{},h.morale>=100||player.energy<10))+feature77Row('/images/features-v77/hospital.webp','Szpital','<p>'+(active56(h.hospital)?"Ochrona przed walkami do "+date56(h.hospital):"Nie wymagasz leczenia.")+'</p>'+button56("Zakończ leczenie · "+money(h.cost),"treatment",{},!active56(h.hospital)))+feature77Row('/images/features-v77/insurance.webp','Ubezpieczenie','<p>'+(active56(h.insured)?"Aktywne do "+date56(h.insured):"75% zniżki na leczenie przez 7 dni.")+'</p>'+button56("Kup ubezpieczenie · 15,00 zł","insurance",{},active56(h.insured)))+'<p class="notice">Przegrana walka powoduje 30 minut przerwy od pojedynków. Szpital nie blokuje innych zajęć.</p>';
  }else{
   renderRaffle79(d,root);

  }
  bind56(root,()=>openStreet56(view));
 }catch(e){if(request===streetRequest56&&!refresh)root.textContent=e.message}finally{if(view==="newspaper"&&(request===streetRequest56||street56!=="newspaper"))news78Loading=false}
}
setInterval(()=>{if(player&&street56==="newspaper"&&$("#page-street56").classList.contains("active")&&!news78Loading&&news78Next<=Date.now()+clockOffset&&Date.now()-news78Attempt>10000){const control=$("#news78District");if(!control||document.activeElement!==control)openStreet56("newspaper",true)}},5000);
let raffle79Data=null,raffle79Busy=false,raffle79Retry=0;
function renderRaffle79(d,root){
 raffle79Data=d;root.innerHTML=raffle79Markup(d);
 const button=$("#raffle79Spin");button.disabled=button.disabled||raffle79Busy;button.onclick=spinRaffle79;
 raffle79Tick();
}
function raffle79Tick(){
 if(!player||street56!=="raffle"||!$("#page-street56").classList.contains("active")||!raffle79Data)return;
 const left=raffle79Data.raffleNextAt-(Date.now()+clockOffset),clock=$("#raffle79Clock");
 if(clock)clock.textContent=raffle79Time(left);
 if(left<=0&&!raffle79Busy&&Date.now()-raffle79Retry>5000){raffle79Retry=Date.now();openStreet56("raffle",true)}
}
async function spinRaffle79(){
 if(!player||raffle79Busy||raffle79Data?.raffle)return;
 const owner=player.id,button=$("#raffle79Spin"),rotor=$("#raffle79Rotor"),output=$("#raffle79Result");
 raffle79Busy=true;button.disabled=true;button.textContent="Losowanie…";output.textContent="Koło wybiera nagrodę…";
 try{
  const d=await api("/api/56/raffle",{method:"POST",body:"{}"});
  if(player?.id!==owner)return;
  // No reward is chosen on the client. The server result determines the final sector.
  const slot=d.raffle.reward79.slot;
  raffle79Data={...raffle79Data,raffle:d.raffle,raffleNextAt:d.raffleNextAt};
  if(d.player)renderPlayer(d.player);
  const stillHere=()=>player?.id===owner&&street56==="raffle"&&$("#page-street56").classList.contains("active")&&$("#raffle79Rotor")===rotor;
  if(stillHere()){
   rotor.style.transform="rotate("+raffle79Angle(slot,5)+"deg)";
   const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
   await new Promise(resolve=>setTimeout(resolve,reduced?50:4300));
  }
  if(stillHere()){output.textContent=raffle79Message(d.raffle);button.textContent="Losowanie wykorzystane";raffle79Tick();}
 }catch(e){
  if(player?.id===owner&&$("#raffle79Rotor")===rotor){output.textContent=e.message;button.textContent="Zakręć kołem";button.disabled=false;}
  // Reload status after a lost response so an awarded prize cannot appear available twice.
  if(player?.id===owner&&street56==="raffle"&&$("#page-street56").classList.contains("active")){raffle79Busy=false;await openStreet56("raffle",true);const current=$("#raffle79Result");if(current)current.textContent=e.message;}
 }finally{
  raffle79Busy=false;
  if(player?.id===owner&&street56==="raffle"&&$("#page-street56").classList.contains("active")&&$("#raffle79Rotor")!==rotor)openStreet56("raffle",true);
 }
}
setInterval(raffle79Tick,1000);
document.querySelectorAll("[data-open56]").forEach(b=>b.onclick=()=>openStreet56(b.dataset.open56));
async function loadProfile56(){
 const root=$("#profile56");if(!player)return;const id=player.id;root.textContent="Wczytywanie…";
 try{const d=await api("/api/56/status");if(player?.id!==id)return;const link=location.origin+"/?ref="+encodeURIComponent(id);
 root.innerHTML='<p>Twoje punkty rankingu: <b>'+d.rank+'</b></p><p>Medal rankingu: '+e56(d.medals.rank||"brak")+' · Medal walk: '+e56(d.medals.fight||"brak")+'</p><p>Codziennie najlepszych 7 graczy według XP otrzymuje punkty. Medale rankingu od 40 / 150 / 400 pkt, medale walk od 15 / 75 / 250 zwycięstw.</p><h2>Polecenia</h2><label>Twój link<input readonly value="'+e56(link)+'"></label><p>Zaproszeni: '+d.refs.total+' · do odbioru: '+d.refs.ready+' × 10 zł (po zdobyciu przez zaproszonego 100 XP).</p>'+button56("Odbierz nagrody","referrals",{},!d.refs.ready);
 bind56(root,loadProfile56);
 }catch(e){root.textContent=e.message}
}
async function loadGangManage56(){
 const root=$("#gangManage56");if(!player)return;root.textContent="Wczytywanie…";
 try{const d=await api("/api/56/gang"),g=d.own;if(!g){root.textContent="Najpierw dołącz do bandy.";return}
 const admin=["leader","deputy"].includes(g.role),leader=g.role==="leader";
 root.innerHTML='<p><b class="crest56 '+e56(g.crestColor||'gold')+'">'+e56(g.crest||'')+'</b> <b>'+e56(g.name)+'</b> · Skarbiec '+money(g.treasury)+' · Medal bandy: '+e56(g.medal||"—")+'</p><p>'+e56(g.description||"")+'</p><h2>Majątek bandy</h2>'+g.assets.map(a=>'<div class="retro56-row"><b>'+e56(a.name)+'</b><span>'+a.level+'/'+a.max+' '+({armory:"+3% ATT / poziom",base:"+3% DEF / poziom",income:"+2% datki / poziom",cohesion:"morale dla członków",boost:"+5% ATT i DEF przez 2 h"}[a.id])+'</span>'+button56(a.price===null?"Maksimum":"Ulepsz · "+money(a.price),"gang/manage",{action:"asset",id:a.id},!admin||a.price===null||g.treasury<a.price)+'</div>').join("")+'<p>'+button56("Integracja · 10 MP","gang/cohesion",{},!g.assets.find(a=>a.id==="cohesion")?.level)+'</p><p>'+button56("Mobilizacja · 20 MP","gang/manage",{action:"mobilize"},!admin||!g.assets.find(a=>a.id==="boost")?.level||active56(g.mobilized))+'</p><h2>Członkowie</h2>'+g.members.map(m=>'<div class="retro56-row"><b>'+e56(m.username)+'</b><span>'+e56(({leader:"Lider",deputy:"Zastępca",member:"Członek"})[m.role]||m.role)+'</span>'+(m.role!=="leader"&&String(m.id)!==String(player.id)&&admin?button56("Usuń","gang/manage",{action:"kick",id:m.id},!leader&&m.role!=="member")+(leader?button56(m.role==="deputy"?"Członek":"Zastępca","gang/manage",{action:m.role==="deputy"?"member":"deputy",id:m.id})+'<button data-pay56="'+e56(m.id)+'">Wypłać</button>':''):'')+'</div>').join("")+(leader?'<h2>Opis, herb i nabór</h2><label>Herb tekstowy<input id="gangCrest56" maxlength="8" value="'+e56(g.crest||"")+'"></label><label>Kolor<select id="gangCrestColor56">'+["gold","red","blue","green","silver"].map(c=>'<option value="'+c+'" '+(g.crestColor===c?"selected":"")+'>'+({gold:"Złoty",red:"Czerwony",blue:"Niebieski",green:"Zielony",silver:"Srebrny"}[c])+'</option>').join("")+'</select></label><label>Opis bandy<textarea id="gangDescription56" maxlength="500">'+e56(g.description||"")+'</textarea></label><label>Nowe hasło naboru<input id="gangPassword56" type="password" maxlength="72" autocomplete="new-password"></label><label><input id="gangRemovePassword56" type="checkbox"> Usuń obecne hasło</label><p>Nabór: '+(g.protected?"chroniony hasłem":"otwarty")+'</p><button id="gangStyle56">Zapisz</button>':'');
 bind56(root,loadGangManage56);root.querySelectorAll("[data-pay56]").forEach(b=>b.onclick=()=>{const v=prompt("Kwota wypłaty w zł:");if(v===null)return;featureAction("/api/56/gang/manage",{action:"pay",id:b.dataset.pay56,amount:Math.round(Number(v.replace(",","."))*100)},loadGangManage56)});
 if($("#gangStyle56"))$("#gangStyle56").onclick=()=>featureAction("/api/56/gang/manage",{action:"style",crest:$("#gangCrest56").value,color:$("#gangCrestColor56").value,description:$("#gangDescription56").value,password:$("#gangPassword56").value,removePassword:$("#gangRemovePassword56").checked},loadGangManage56);
 }catch(e){root.textContent=e.message}
}
async function loadAccount56(){try{const id=player?.id,d=await api("/api/email/status");if(player?.id!==id)return;const field=$("#account56").elements?.email;if(field)field.value=d.email||"";$("#emailStatus57").textContent=d.verified?"Potwierdzony adres: "+d.email:"Brak potwierdzonego adresu. Możesz powiązać e-mail ze swoim kontem."}catch{}}
$("#account56").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),action=e.submitter?.value;if(action==="delete"&&!confirm("Bezpowrotnie usunąć konto i cały postęp?"))return;const root=$("#account56Result");try{const d=await api(action==="email"?"/api/email/link":"/api/56/account",{method:"POST",body:JSON.stringify(action==="email"?{email:f.get("email"),password:f.get("current")}:{action,...Object.fromEntries(f)})});root.textContent=d.message+(d.code?" Kod: "+d.code:"");e.target.elements.current.value="";e.target.elements.password.value="";if(d.deleted)await logout()}catch(err){root.textContent=err.message}};
$("#recover56").onsubmit=async e=>{e.preventDefault();try{const d=await api("/api/56/recover",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});$("#authMsg").textContent=d.message;e.target.reset()}catch(err){$("#authMsg").textContent=err.message}};


// Link contains a high-entropy token in the URL fragment, not in server logs.
let activationToken57=null;
function activationFromHash57(){
 const fragment=window.location?.hash||"";if(!fragment)return;
 const raw=new URLSearchParams(fragment.replace(/^#/,"")).get("activate");
 if(!raw||!/^[A-Za-z0-9_-]{43}$/.test(raw))return;
 activationToken57=raw;$("#activationMsg57").textContent="";
 const dialog=$("#activateDialog57");if(dialog&&!dialog.open)dialog.showModal?.();
}
$("#activate57").onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{
 const d=await api("/api/email/confirm",{method:"POST",body:JSON.stringify({token:activationToken57,password:new FormData(e.target).get("password")})});
 e.target.reset();activationToken57=null;
 if(window.history?.replaceState)window.history.replaceState(null,"",window.location.pathname+window.location.search);
 $("#activateDialog57").close?.();if(player){$("#gameMsg").textContent=d.message;loadAccount56()}else{$("#authMsg").textContent=d.message}
 }catch(err){$("#activationMsg57").textContent=err.message}finally{if(b)b.disabled=false}};
$("#closeActivate57").onclick=()=>$("#activateDialog57").close?.();
activationFromHash57();window.addEventListener?.("hashchange",activationFromHash57);
