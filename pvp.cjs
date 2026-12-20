// Server-only fictional game mechanics. No persistent health or real-world combat.
const {randomInt}=require("node:crypto");
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const value=n=>Math.max(0,Number(n)||0);
const ratio=(a,b)=>a+b>0?a/(a+b):.5;
const balance=(a,b)=>2*ratio(a,b)-1;
const normalize=s=>({attack:Math.max(1,value(s.attack)),defense:Math.max(1,value(s.defense)),dexterity:value(s.dexterity)});
const PVP={cost:10,maxRounds:10,hp:100,attackCooldownMs:180000,protectionMs:600000,maxPairAttacks:3};
function resolveDuel(attacker,defender,roll=randomInt){
 const stats={attacker:normalize(attacker),defender:normalize(defender)},hp={attacker:PVP.hp,defender:PVP.hp},rounds=[];
 const other=key=>key==="attacker"?"defender":"attacker";
 const hit=(by,to)=>{
  const a=stats[by],d=stats[to],precision=clamp(Math.round(80+18*balance(a.attack,d.defense)+15*balance(a.dexterity+1,d.dexterity+1)),45,96);
  if(roll(0,100)>=precision)return {by,to,hit:false,critical:false,damage:0,hpAfter:hp[to]};
  const critical=roll(0,100)<Math.round(6+18*ratio(a.dexterity+1,d.dexterity+1));
  const base=(6+18*ratio(a.attack,d.defense))*roll(85,116)/100;
  const damage=Math.min(hp[to],Math.max(1,Math.round(base*(critical?1.5:1))));
  hp[to]-=damage;return {by,to,hit:true,critical,damage,hpAfter:hp[to]};
 };
 for(let round=1;round<=PVP.maxRounds&&hp.attacker>0&&hp.defender>0;round++){
  const first=roll(0,100)<Math.round(100*ratio(stats.attacker.dexterity+5,stats.defender.dexterity+5))?"attacker":"defender",second=other(first);
  const actions=[hit(first,second)];if(hp[second]>0)actions.push(hit(second,first));
  rounds.push({round,actions,hp:{...hp}});
 }
 const winner=hp.attacker===hp.defender?null:hp.attacker>hp.defender?"attacker":"defender";
 return {version:1,winner,hp:{...hp},rounds,stats};
}
const strength=s=>Math.max(1,value(s.attack)+value(s.defense)+value(s.dexterity)*.5);
function duelRewards(outcome,attackerRating,defenderRating,loserWallet){
 const aRating=value(attackerRating),dRating=value(defenderRating),r={attacker:{ratingDelta:0,xp:0},defender:{ratingDelta:0,xp:0},lootCents:0};
 if(!outcome.winner)return r;
 const w=outcome.winner,l=w==="attacker"?"defender":"attacker",wRating=w==="attacker"?aRating:dRating,lRating=l==="attacker"?aRating:dRating;
 const difficulty=ratio(strength(outcome.stats[l]),strength(outcome.stats[w]));
 r[w].ratingDelta=clamp(Math.round(8+12*difficulty+(lRating-wRating)/200),6,20);
 r[l].ratingDelta=lRating ? -Math.min(lRating,clamp(Math.round(4+6*difficulty),4,10)) : 0;
 r[w].xp=clamp(Math.round(3+7*difficulty),3,10);
 r.lootCents=Math.max(0,Math.floor(value(loserWallet)*.05));
 return r;
}
module.exports={PVP,resolveDuel,duelRewards};
