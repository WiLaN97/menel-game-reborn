"use strict";
const {randomInt}=require("node:crypto");
const {SETTINGS}=require("./neighborhood-news.cjs");
// Fictional, district-local events: 10 distinct encounters for every district.
const OUTCOMES=[
 ["Ktoś zostawił torbę z puszkami @.",24,0,3],
 ["Za pomoc przy przestawieniu skrzynki @ dostałeś kilka monet.",0,420,4],
 ["Znalazłeś worek aluminium @.",40,0,5],
 ["Gołębie rozgoniły się @. Na ziemi zostały trzy puszki.",3,0,1],
 ["Podczas spaceru @ dostrzegłeś kilka zapomnianych puszek.",8,0,1],
 ["Przechodzień @ oddał Ci drobne, które znalazł w kieszeni.",0,150,2],
 ["Mieszkaniec @ podarował Ci reklamówkę z pustymi puszkami.",15,0,2],
 ["Nie trafiła się żadna zdobycz @. Zapamiętałeś jednak ciekawą trasę.",0,0,1],
 ["Za drobną pomoc w porządkach @ otrzymałeś zapłatę.",0,250,3],
 ["Po niewielkim podwórkowym wydarzeniu @ udało Ci się zebrać puszki i drobny datek.",12,180,4],
];
const CAPSULE_CHANCE=5;
function makeStreetEvents(districts){
 return Object.fromEntries(districts.map(({id,name})=>{
  const places=SETTINGS[id];if(!places?.length)throw Error("Missing street event locations for "+id);
  return [id,OUTCOMES.map(([body,cans,cents,xp],i)=>({id:id+"-"+(i+1),district:id,label:name+" — "+body.replace("@",places[i%places.length]),cans,cents,xp}))];
 }));
}
function rollEvent(catalog,id,roll=randomInt){
 const pool=catalog[id];if(!pool?.length)throw Error("Unknown district");
 return {...pool[roll(pool.length)],capsules:roll(100)<CAPSULE_CHANCE?1:0};
}
module.exports={makeStreetEvents,rollEvent,CAPSULE_CHANCE};
