let mode="login";let player=null;let districts=[];let selectedId="stolczyn";let job=null;let clockOffset=0;let market=null;let marketLoading=false;let lastMarketAttempt=0;const DURATIONS=[1,10,30,60,180,360,540,720];let busy=false;let cityView="yard";let news=null,newsLoading=false,newsAttempt=0;let boundaryData=null,mapLoading=false,mapFull=null,mapZoom=1,mapCenters=new Map();
const $=s=>document.querySelector(s);
const money=cents=>new Intl.NumberFormat("pl-PL",{style:"currency",currency:"PLN"}).format(cents/100);
const duration=()=>DURATIONS[Number($("#durationSlider").value)];
async function api(url,opts={}){const r=await fetch(url,{headers:{"Content-Type":"application/json"},...opts});const d=await r.json();if(!r.ok)throw new Error(d.error||"Coś poszło nie tak.");return d}
function showAuth(){$("#authHead").classList.remove("hidden");$("#auth").classList.remove("hidden");$("#game").classList.add("hidden")}
function showGame(){$("#authHead").classList.add("hidden");$("#auth").classList.add("hidden");$("#game").classList.remove("hidden")}
function navigate(page){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));document.querySelectorAll(".navlink").forEach(b=>{const active=b.dataset.page===page;b.classList.toggle("active",active);if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});$("#gameMsg").textContent="";if(page==="shop"){loadShop();loadInventory()}if(page==="ranking")loadRanking();if(page==="gangs")loadGangs()}
document.querySelectorAll(".navlink").forEach(b=>b.addEventListener("click",()=>b.dataset.page==="city"?openCityView("yard"):navigate(b.dataset.page)));
function renderPlayer(p){player=p;$("#headerCash").textContent=money(p.cashCents);$("#headerXP").textContent=p.xp+" pkt";$("#headerEnergy").textContent=p.energy+"%";$("#username").textContent=p.username;$("#settingsUser").textContent=p.username;$("#cash").textContent=money(p.cashCents);$("#cans").textContent=p.cans;$("#level").textContent=p.level;$("#energy").textContent=p.energy+"%";$("#hunger").textContent=p.hunger+"%";renderDistrict(p.district)}
function renderDistrict(d){if(!d)return;$("#headerDistrict").textContent=d.name;$("#districtName").textContent=d.name;$("#districtDescription").textContent=d.description;renderMap();renderScrap()}
function openCityView(view){navigate("city");cityView=view;document.querySelectorAll(".city-view").forEach(el=>el.classList.toggle("hidden",el.id!=="city-"+view));document.querySelectorAll(".city-tabs button").forEach(b=>b.classList.toggle("selected",b.dataset.cityView===view));if(view==="map"){renderMap();tick();loadBoundaries()}if(view==="yard"){loadNews()}if(view==="scrap"){renderScrap();loadMarket()}}
document.querySelectorAll("[data-city-view]").forEach(b=>b.onclick=()=>openCityView(b.dataset.cityView));
$("#shopScrap").onclick=()=>openCityView("scrap");
function selectDistrict(id){if(!districts.some(d=>d.id===id))return;selectedId=id;renderMap()}
function renderMap(){
  const d=districts.find(x=>x.id===selectedId)||districts[0];if(!player||!d)return;
  $("#mapLevel").textContent=player.level;
  const make=x=>{const b=document.createElement("button");const locked=x.minLevel>player.level;b.type="button";b.className="district-row"+(locked?" locked":"")+(x.id===selectedId?" chosen":"");b.textContent=x.name+" · "+x.rate+" puszek/min · poziom "+x.minLevel;b.setAttribute("aria-pressed",String(x.id===selectedId));b.onclick=()=>selectDistrict(x.id);return b};
  $("#districtList").replaceChildren(...[...districts].sort((a,b)=>a.minLevel-b.minLevel||a.rate-b.rate).map(make));
  updateMapSelection();
  $("#selectedName").textContent=d.name;$("#selectedDescription").textContent=d.description;$("#selectedRate").textContent=d.rate+" puszek/min";$("#selectedRequirement").textContent="Poziom "+d.minLevel;
  $("#collectionSetup").classList.toggle("hidden",!!job);$("#collectionActive").classList.toggle("hidden",!job);
  const locked=d.minLevel>player.level;$("#startCollect").disabled=busy||locked||!!job;$("#travelButton").disabled=busy||locked||!!job||d.id===player.district.id;$("#begDistrict").disabled=busy||locked||!!job;
  $("#collectionHint").textContent=locked?"Odblokujesz to osiedle na poziomie "+d.minLevel+".":"Możesz zamknąć stronę. Czas biegnie także po wylogowaniu.";
  updateEstimate();tick();
}
function updateEstimate(){const d=districts.find(x=>x.id===selectedId);if(!d)return;const m=duration();$("#durationLabel").textContent=m>=60?Math.floor(m/60)+" godz. "+(m%60)+" min":m+" min";$("#expectedCans").textContent=m*d.rate;$("#expectedCash").textContent=market?money(m*d.rate*market.priceCents):"—";$("#expectedXP").textContent=Math.ceil(m/10)*(1+d.tier)+" XP"}
$("#durationSlider").oninput=updateEstimate;
function setJob(data){job=data.job||null;if(Number.isFinite(data.serverNow))clockOffset=data.serverNow-Date.now();if(job)selectedId=job.district.id;renderMap();tick()}
function countdown(ms){const t=Math.max(0,Math.ceil(ms/1000));return [Math.floor(t/3600),Math.floor(t%3600/60),t%60].map(n=>String(n).padStart(2,"0")).join(":")}
function tick(){
  marketTick();newsTick();$("#jobBanner").classList.toggle("hidden",!job);if(!job)return;
  const end=Date.parse(job.endsAt),start=Date.parse(job.startedAt),now=Date.now()+clockOffset,remaining=end-now,ready=remaining<=0;
  $("#jobBannerText").textContent=ready?"Zbieranie ukończone — odbierz "+job.cans+" puszek!":"Zbieranie: "+job.district.name+" · "+countdown(remaining);
  $("#jobLocation").textContent="Zbieranie na osiedlu "+job.district.name;$("#jobClock").textContent=ready?"Gotowe!":countdown(remaining);
  $("#jobProgress").value=Math.min(100,Math.max(0,100*(now-start)/(end-start)));$("#jobRewards").textContent="Nagroda: "+job.cans+" puszek i "+job.xp+" XP";
  $("#claimCollect").disabled=busy||!ready;$("#cancelCollect").disabled=busy||ready;
}
setInterval(tick,1000);
async function perform(url,body){if(busy)return;busy=true;renderMap();renderScrap();try{const d=await api(url,{method:"POST",body:JSON.stringify(body||{})});if(Object.hasOwn(d,"job"))setJob(d);if(d.market)setMarket(d.market);if(d.player){renderPlayer(d.player);if(url.includes("travel"))selectedId=d.player.district.id}$("#gameMsg").textContent=d.message||"";}catch(e){$("#gameMsg").textContent=e.message;if(url.includes("/cans/sell"))await loadMarket();try{const d=await api("/api/me");if(d.player){setJob(d);renderPlayer(d.player)}}catch{}}finally{busy=false;renderMap();renderScrap()}}
$("#startCollect").onclick=()=>perform("/api/collection/start",{district:selectedId,minutes:duration()});
$("#travelButton").onclick=()=>perform("/api/districts/travel",{district:selectedId});
$("#begDistrict").onclick=()=>perform("/api/action/beg",{district:selectedId});
$("#claimCollect").onclick=()=>perform("/api/collection/claim");
$("#cancelCollect").onclick=()=>{if(confirm("Przerwać zbieranie? Nie otrzymasz puszek ani XP."))perform("/api/collection/cancel")};
function marketTick(){if(!market)return;const remaining=market.nextAt-(Date.now()+clockOffset);$("#marketClock").textContent=countdown(remaining).slice(3);if(player&&remaining<=0&&!marketLoading&&Date.now()-lastMarketAttempt>3000)loadMarket()}
function setMarket(data){market=data;clockOffset=data.serverNow-Date.now();const difference=data.priceCents-data.previousPriceCents;$("#marketTrend").textContent=(difference>0?"+":"")+difference+" gr od poprzedniego kursu";$("#marketTrend").className=difference>=0?"market-up":"market-down";$("#marketBars").replaceChildren(...data.history.map(x=>{const b=document.createElement("div");b.className="market-bar";b.style.height=(x.priceCents/20*100)+"%";b.title=x.priceCents+" gr";b.textContent=x.priceCents;b.setAttribute("aria-label",x.priceCents+" groszy");return b}));renderScrap();updateEstimate();marketTick()}
async function loadMarket(){if(marketLoading)return;marketLoading=true;lastMarketAttempt=Date.now();try{setMarket(await api("/api/market"))}catch(e){if(!market)$("#canPrice").textContent="Brak kursu"}finally{marketLoading=false}}
setInterval(()=>{if(player)loadMarket()},20000);
function renderScrap(){if(!player)return;$("#ownedCans").textContent=player.cans;$("#canPrice").textContent=market?market.priceCents+" gr ("+money(market.priceCents)+")":"—";const el=$("#sellQuantity");el.max=player.cans;el.disabled=player.cans===0||busy;$("#sellAll").disabled=player.cans===0||busy;if(Number(el.value)>player.cans||Number(el.value)<1)el.value=player.cans?Math.min(player.cans,Math.max(1,Number(el.value)||1)):0;const qty=Number(el.value);const valid=Number.isInteger(qty)&&qty>=1&&qty<=player.cans;$("#sellTotal").textContent=money(valid&&market?qty*market.priceCents:0);$("#sellCans").disabled=busy||!valid||!market}
$("#sellQuantity").oninput=()=>{const qty=Number($("#sellQuantity").value);const ok=player&&Number.isInteger(qty)&&qty>=1&&qty<=player.cans;$("#sellTotal").textContent=money(ok&&market?qty*market.priceCents:0);$("#sellCans").disabled=busy||!ok||!market};
$("#sellAll").onclick=()=>{$("#sellQuantity").value=player.cans;renderScrap()};
$("#sellCans").onclick=()=>perform("/api/cans/sell",{quantity:Number($("#sellQuantity").value),tick:market?.tick});
async function loadDistricts(){if(districts.length)return;try{const d=await api("/api/districts");districts=d.districts;setMarket(d.market);renderMap();renderScrap()}catch(e){$("#gameMsg").textContent="Nie udało się wczytać mapy. Odśwież stronę."}}
async function refresh(){const d=await api("/api/me");if(!d.player){player=null;job=null;showAuth();return}selectedId=d.player.district.id;setJob(d);renderPlayer(d.player);showGame();navigate("city");await loadDistricts();loadMarket();loadNews();openCityView(cityView)}
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));$("#authSubmit").textContent=mode==="login"?"Wejdź do gry":"Załóż konto";$("#authMsg").textContent=""});
$("#authForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{await api("/api/"+mode,{method:"POST",body:JSON.stringify({username:f.get("username"),password:f.get("password")})});e.target.reset();await refresh()}catch(err){$("#authMsg").textContent=err.message}};
async function logout(){await api("/api/logout",{method:"POST"});player=null;job=null;cityView="yard";showAuth()}$("#logout").onclick=logout;$("#settingsLogout").onclick=logout;
async function loadRanking(){const d=await api("/api/leaderboard");$("#leaderboard").innerHTML=d.players.map(p=>"<li><b>"+esc(p.username)+"</b> — lvl "+p.level+" · "+p.xp+" XP</li>").join("")||"<li>Jeszcze pusto.</li>"}
async function loadShop(){const d=await api("/api/shop");const icons={coat:"/images/coat.svg",carton:"/images/carton.svg",guitar:"/images/guitar.svg"};$("#shop").innerHTML=d.items.map(i=>'<div class="shop-item"><img class="shop-icon" src="'+(icons[i.key]||"/images/carton.svg")+'" alt=""><div class="shop-copy"><b>'+esc(i.name)+'</b><small>'+esc(i.description)+'</small></div><button data-buy="'+i.key+'">'+i.price+' zł</button></div>').join("");document.querySelectorAll("[data-buy]").forEach(b=>b.onclick=async()=>{try{await api("/api/shop/buy",{method:"POST",body:JSON.stringify({key:b.dataset.buy})});await refresh();navigate("shop")}catch(e){$("#gameMsg").textContent=e.message}})}
async function loadInventory(){const d=await api("/api/inventory");const icons={coat:"/images/coat.svg",carton:"/images/carton.svg",guitar:"/images/guitar.svg"};$("#inventory").innerHTML=d.items.length?d.items.map(i=>'<span class="inventory-item"><img class="inventory-icon" src="'+(icons[i.key]||"/images/carton.svg")+'" alt=""><span>'+esc(i.name)+" × "+i.quantity+"</span></span>").join(""):"Pusto w kieszeniach."}
async function loadGangs(){const d=await api("/api/gangs");$("#gangs").innerHTML=d.gangs.map(g=>'<div class="gang-item"><span><b>'+esc(g.name)+'</b><small> · '+esc(g.leader)+' · '+g.members+'/10</small></span><button data-join="'+g.id+'">Dołącz</button></div>').join("")||'<p>Nie ma jeszcze żadnej bandy.</p>';document.querySelectorAll("[data-join]").forEach(b=>b.onclick=async()=>{try{await api("/api/gangs/join/"+b.dataset.join,{method:"POST"});$("#leaveGang").classList.remove("hidden");await loadGangs()}catch(e){$("#gameMsg").textContent=e.message}})}
$("#gangForm").onsubmit=async e=>{e.preventDefault();const name=new FormData(e.target).get("name");try{await api("/api/gangs",{method:"POST",body:JSON.stringify({name})});e.target.reset();$("#leaveGang").classList.remove("hidden");await loadGangs()}catch(err){$("#gameMsg").textContent=err.message}};
$("#leaveGang").onclick=async()=>{try{await api("/api/gangs/leave",{method:"POST"});$("#leaveGang").classList.add("hidden");await loadGangs()}catch(e){$("#gameMsg").textContent=e.message}};
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
// A synchronized fictional local news edition every 10 minutes.
function newsTick(){if(!news)return;const remaining=news.nextAt-(Date.now()+clockOffset);$("#newsClock").textContent=countdown(remaining).slice(3);if(player&&remaining<=0&&!newsLoading&&Date.now()-newsAttempt>3000)loadNews()}
async function loadNews(){if(newsLoading)return;newsLoading=true;newsAttempt=Date.now();try{const data=await api("/api/news");if(!news||news.tick!==data.tick){const date=new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",minute:"2-digit"});$("#newsStories").replaceChildren(...data.items.map((item,i)=>{const a=document.createElement("article");a.className="news-story"+(!i?" latest":"");const meta=document.createElement("div");meta.className="news-meta";meta.textContent=item.place+" · "+date.format(new Date(item.publishedAt));const h=document.createElement("h3");h.textContent=item.title;const p=document.createElement("p");p.textContent=item.body;a.append(meta,h,p);return a}))}news=data;clockOffset=data.serverNow-Date.now();newsTick()}catch(e){if(!news)$("#newsStories").textContent="Redakcja chwilowo niedostępna. Kolejna próba za chwilę."}finally{newsLoading=false}}
setInterval(()=>{if(player)loadNews()},30000);

// Render actual OSM relation boundaries. Nothing is drawn as a boundary unless returned by OSM.
const NS="http://www.w3.org/2000/svg",TILE_Z=11,WORLD=256*2**TILE_Z;
const svgEl=(tag,attrs={})=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
function project(pt){const lon=pt[0],lat=pt[1]*Math.PI/180;return [(lon+180)/360*WORLD,(1-Math.asinh(Math.tan(lat))/Math.PI)/2*WORLD]}
function ringPath(r){return r.map((p,i)=>{const [x,y]=project(p);return (i?"L":"M")+x.toFixed(2)+" "+y.toFixed(2)}).join(" ")+" Z"}
function featureCenter(f){const ring=f.outer.reduce((a,b)=>b.length>a.length?b:a,[]).map(project);let area=0,cx=0,cy=0;
  if(!ring.length)return null;const [ox,oy]=ring[0];for(let i=0;i<ring.length-1;i++){const x=ring[i][0]-ox,y=ring[i][1]-oy,u=ring[i+1][0]-ox,v=ring[i+1][1]-oy,k=x*v-u*y;area+=k;cx+=(x+u)*k;cy+=(y+v)*k}return Math.abs(area)>1e-10?[ox+cx/(3*area),oy+cy/(3*area)]:ring[0]}
function updateMapSelection(){if(!boundaryData||!player)return;document.querySelectorAll("#mapCanvas .district-shape").forEach(el=>{const d=districts.find(x=>x.id===el.dataset.id);el.classList.toggle("playable",!!d);el.classList.toggle("locked",!!d&&d.minLevel>player.level);el.classList.toggle("chosen",!!d&&d.id===selectedId);if(d)el.setAttribute("aria-pressed",String(d.id===selectedId))})}
function applyMapZoom(){if(!mapFull)return;const [x,y,w,h]=mapFull;const target=mapZoom===1?[x+w/2,y+h/2]:mapCenters.get(selectedId)||[x+w/2,y+h/2];const ww=w/mapZoom,hh=h/mapZoom;const xx=Math.min(x+w-ww,Math.max(x,target[0]-ww/2)),yy=Math.min(y+h-hh,Math.max(y,target[1]-hh/2));$("#mapCanvas").setAttribute("viewBox",[xx,yy,ww,hh].join(" "));$("#zoomIn").disabled=mapZoom>=4;$("#zoomOut").disabled=mapZoom<=1}
$("#zoomIn").onclick=()=>{mapZoom=Math.min(4,mapZoom*1.5);applyMapZoom()};$("#zoomOut").onclick=()=>{mapZoom=Math.max(1,mapZoom/1.5);applyMapZoom()};$("#zoomReset").onclick=()=>{mapZoom=1;applyMapZoom()};
function drawBoundaries(data){
  if(!data.features?.length)throw Error("Brak geometrii");
  const svg=$("#mapCanvas");svg.replaceChildren();mapCenters.clear();
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const f of [...data.features,...(data.city?[data.city]:[])])for(const ring of f.outer)for(const pt of ring){const [x,y]=project(pt);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
  const pad=12;mapFull=[minX-pad,minY-pad,maxX-minX+2*pad,maxY-minY+2*pad];if(!mapFull.every(Number.isFinite)||mapFull[2]<1||mapFull[3]<1)throw Error("Błędny zasięg mapy");
  const tiles=svgEl("g",{"aria-hidden":"true","class":"base-tiles"});const [x,y,w,h]=mapFull;
  for(let ix=Math.floor(x/256);ix<=Math.floor((x+w)/256);ix++)for(let iy=Math.floor(y/256);iy<=Math.floor((y+h)/256);iy++)tiles.append(svgEl("image",{x:ix*256,y:iy*256,width:256,height:256,href:"https://tile.openstreetmap.org/"+TILE_Z+"/"+ix+"/"+iy+".png"}));
  svg.append(tiles);
  if(data.city){const path=svgEl("path",{d:[...data.city.outer,...data.city.inner].map(ringPath).join(" "),"class":"city-outline","fill-rule":"evenodd","aria-hidden":"true"});svg.append(path)}
  const labels=svgEl("g",{"class":"map-labels","aria-hidden":"true"}),font=Math.max(5,w/80);
  const known=new Map(districts.map(d=>[CityBoundaries.key(d.name),d]));
  for(const f of data.features){const d=known.get(CityBoundaries.key(f.name)),center=featureCenter(f);const path=svgEl("path",{d:[...f.outer,...f.inner].map(ringPath).join(" "),"class":"district-shape","fill-rule":"evenodd"});
    const title=svgEl("title");title.textContent=f.name+(d?" · "+d.rate+" puszek/min · poziom "+d.minLevel:" · poza aktualną rozgrywką");path.append(title);
    if(d){path.dataset.id=d.id;path.setAttribute("role","button");path.setAttribute("tabindex","0");path.setAttribute("aria-label",title.textContent);const choose=()=>{selectDistrict(d.id);if(mapZoom>1)applyMapZoom()};path.addEventListener("click",choose);path.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose()}});if(center)mapCenters.set(d.id,center)}
    svg.append(path);
    if(center){const label=svgEl("text",{x:center[0],y:center[1],"font-size":d?font:font*.77,"text-anchor":"middle","class":d?"label-playable":"label-inactive"});label.textContent=f.name;labels.append(label)}
  }svg.append(labels);$("#mapStatus").classList.add("hidden");svg.classList.remove("hidden");$("#mapZoom").classList.remove("hidden");
  const stamp=new Date(data.updatedAt||data.fetchedAt);$("#mapDate").textContent="OSM · "+data.features.length+" osiedli · dane "+(Number.isNaN(stamp.getTime())?"—":stamp.toLocaleDateString("pl-PL"))+(data.stale?" (z pamięci)":"");
  updateMapSelection();applyMapZoom();
}
async function loadBoundaries(force=false){
  if(mapLoading||boundaryData&&!force)return;mapLoading=true;$("#mapStatus").classList.remove("hidden");$("#retryMap").classList.add("hidden");$("#mapStatus strong").textContent="Wczytywanie aktualnych granic osiedli…";
  try{
    let data;
    try{const c=localStorage.getItem("szczecin-osm-boundaries-v1");if(c&&!force){const cached=JSON.parse(c);if(Date.now()-cached.fetchedAt<86400000&&cached.features?.length>=20)data=cached}}catch{}
    if(!data)try{data=await api("/api/map-boundaries",{signal:AbortSignal.timeout(33000)})}catch{}
    if(!data){const r=await fetch("https://overpass-api.de/api/interpreter?data="+encodeURIComponent(CityBoundaries.query),{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error("HTTP "+r.status);data={...CityBoundaries.parse(await r.json()),fetchedAt:Date.now()}}
    if(!data.features||data.features.length<20)throw Error("Niepełne granice");boundaryData=data;drawBoundaries(data);try{localStorage.setItem("szczecin-osm-boundaries-v1",JSON.stringify(data))}catch{}
  }catch(e){boundaryData=null;$("#mapStatus strong").textContent="Usługa granic jest chwilowo niedostępna.";$("#retryMap").classList.remove("hidden");$("#mapDate").textContent="Zobacz urzędową mapę lub wybierz osiedle z listy."}finally{mapLoading=false}
}
$("#retryMap").onclick=()=>loadBoundaries(true);
refresh().catch(e=>{console.error(e);showAuth()});

