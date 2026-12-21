/* Spinner presentation: the authenticated server chooses and grants the prize. */
const raffle79Angle=(slot,turns=0)=>turns*360+(360-slot*36)%360;
function raffle79Time(ms){const n=Math.max(0,Math.ceil(ms/1000));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')}
function raffle79Slot(slots,raffle){if(!raffle)return 0;return raffle.reward79?.slot??slots.find(s=>s.kind===(raffle.prize?'cash':'none')&&s.amount===Number(raffle.prize))?.slot??0}
function raffle79Message(raffle){if(!raffle)return 'Zakręć kołem i sprawdź, co otrzymasz.';const r=raffle.reward79;return r?r.kind==='none'?'Dzisiaj bez wygranej.':'Wygrana: '+r.detail+'!':raffle.prize?'Wygrana: '+(raffle.prize/100).toFixed(2).replace('.',',')+' zł!':'Dzisiaj bez wygranej.'}
function raffle79Markup(d){
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const slots=d.raffleSlots||[],done=d.raffle!==null&&d.raffle!==undefined;
 const colors=['#8c6b3f','#315e58','#796038','#583737','#3f6376','#b18a38','#6b5370','#8c633e','#5c6940','#a07842'];
 const gradient=slots.map((s,i)=>colors[i]+' '+i*36+'deg '+(i+1)*36+'deg').join(',');
 const labels=slots.map((s,i)=>{const a=i*Math.PI/5;return '<span class="raffle79-field" style="left:'+(50+35*Math.sin(a))+'%;top:'+(50-35*Math.cos(a))+'%">'+e(s.label)+'</span>'}).join('');
 return '<div class="raffle79"><div class="raffle79-wheelbox"><div class="raffle79-pointer" aria-hidden="true"></div><div id="raffle79Rotor" class="raffle79-rotor" style="background:conic-gradient(from -18deg,'+gradient+');transform:rotate('+raffle79Angle(raffle79Slot(slots,d.raffle))+'deg)">'+labels+'<div class="raffle79-hub" aria-hidden="true">MG</div></div></div><div class="raffle79-copy"><h2>Koło fortuny</h2><p>Rozegraj jedno darmowe losowanie dziennie.</p><div id="raffle79Result" class="raffle79-result" role="status" aria-live="polite">'+e(raffle79Message(d.raffle))+'</div><button id="raffle79Spin" type="button" '+(done?'disabled':'')+'>'+(done?'Losowanie wykorzystane':'Zakręć kołem')+'</button><p class="raffle79-time">Do odnowienia losowania<br><strong id="raffle79Clock">—</strong><small>Codziennie o północy</small></p><details class="raffle79-odds"><summary>Nagrody i szanse</summary><ul>'+slots.map(s=>'<li><span>'+e(s.label)+'</span><b>'+s.weight+'%</b></li>').join('')+'</ul><small>Szanse są ważone, niezależnie od wielkości pól. MP do limitu postaci.</small></details></div></div>';
}
if(typeof module!=='undefined')module.exports={raffle79Angle,raffle79Time,raffle79Slot,raffle79Message,raffle79Markup};
