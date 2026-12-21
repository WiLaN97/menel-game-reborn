const {randomInt}=require("node:crypto");
const groups=[
 ["common","Zwykły",[
 ["Pilot bez baterii",120],["Dziurawy kalosz",80],["Zardzewiały garnek",250],["Budzik bez wskazówek",200],["Pęknięte lusterko",150],["Stary czajnik",350],["Patelnia po przejściach",400],["Kaseta disco polo",250],["Ładowarka do nieznanego telefonu",300],["Pusty portfel",200],["Złamany parasol",150],["Kalkulator z bazaru",350],["Kapeć bez pary",50],["Przedłużacz po przejściach",450],["Stara klawiatura",500],["Kubek najlepszego dziadka",200],["Zegarek bez paska",400],["Złoty ząb z plastiku",100],["Wieszak z monopolowego",150],["Płyta z Windowsem XP",500]]],
 ["uncommon","Niezwykły",[
 ["Telewizor kineskopowy",2500],["Radio babci",1800],["Odkurzacz bez rury",1500],["Nokia nie do zdarcia",3000],["Magnetowid",2200],["Żelazko na duszę",1800],["Wiertarka sąsiada",3500],["Kołpak od Passata",1200],["Złoty łańcuch z odpustu",1000],["Konsola z bazaru – 9999 gier",2800],["Rower bez siodełka",4000],["Mikrofalówka z niespodzianką",2500],["Skradziony znak „Zakaz picia alkoholu”",2000],["Futro po ciotce Grażynie",3500],["Automat do gum z 1998 roku",4500]]],
 ["rare","Rzadki",[
 ["Złota proteza szczękowa",18000],["Oryginalny dres Adidas z 1989 roku",10000],["Kryształowy kieliszek króla meliny",12000],["Amiga znaleziona pod śmietnikiem",25000],["Święty dres ortalionowy",15000],["Zaginiony puchar wędkarski",13000],["Telefon z numerem do prezydenta",20000],["Złoty kapsel kolekcjonerski",16000],["Magnetofon z tajnymi nagraniami",22000],["Kamień z autografem papieża",19000]]],
 ["super","Super rzadki",[
 ["Legendarny klapek Mojżesza",150000],["Złoty wózek sklepowy",200000],["Święty Graal monopolowego",300000],["Korona Króla Meneli",500000],["Diamentowa butelka po jabolu",1000000]]]
];
const COLLECTIBLES=groups.flatMap(([rarity,label,items])=>items.map(([name,priceCents])=>({name,priceCents,rarity,label}))).map((x,i)=>Object.freeze({...x,id:"find-"+String(i+1).padStart(2,"0"),art:i}));
const getCollectible=id=>COLLECTIBLES.find(x=>x.id===id)||null;
function rollCollectible(eff,roll=n=>randomInt(n)){
 if(roll(100000)>=Math.floor(8000*Math.max(0,Math.min(1,eff))))return null;
 const n=roll(1000),rarity=n<800?"common":n<970?"uncommon":n<999?"rare":"super";
 const items=COLLECTIBLES.filter(x=>x.rarity===rarity);
 return items[roll(items.length)];
}
// Datki are immediate, so their drop rate is half the can-collection rate.
const rollDonationCollectible=(eff,roll)=>rollCollectible(eff*.5,roll);
module.exports={COLLECTIBLES,getCollectible,rollCollectible,rollDonationCollectible};
