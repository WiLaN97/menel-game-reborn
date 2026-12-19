// Fictional game equipment; these names refer to virtual items, not real-world sales.
const WEAPONS=[
 ["toothpicks","Wykałaczki",1,1,"Drobna pamiątka z baru mlecznego. Pierwszy przedmiot w kolekcji."],
 ["broken-bottle","Rozbita butelka",100,3,"Znaleziony na podwórku kawałek szkła. Wirtualny przedmiot o niewielkiej premii."],
 ["water-balloon","Bomba wodna",150,6,"Kolorowy balonik z wodą, idealny do komicznego pojedynku w grze."],
 ["fireworks","Fajerwerki",380,9,"Zapomniana pamiątka po sylwestrze. W kolekcji daje mały bonus."],
 ["spray","Spray",500,12,"Stara puszka farby z osiedlowego zakamarka."],
 ["belt","Pasek",750,15,"Wysłużony skórzany pasek znaleziony w lumpeksie."],
 ["baton","Gumowa pałka",1500,18,"Przedmiot z miejskiej kroniki, dostępny wyłącznie w fikcyjnym ekwipunku."],
 ["manhole","Pokrywa kanałowa",2250,21,"Ciężki kawał miejskiej infrastruktury. W grze imponuje rozmiarami."],
 ["chain","Łańcuch",7500,25,"Zardzewiałe metalowe ogniwa z warsztatu."],
 ["knuckles","Kastet",8500,28,"Kolekcjonerski metalowy przedmiot, dający premię w wirtualnych pojedynkach."],
 ["pipe","Rura",8800,31,"Kawałek metalowej rury z odzysku."],
 ["hammer","Młotek",9500,34,"Przyrząd z osiedlowego warsztatu. W grze ma własną statystykę ataku."],
 ["pepper","Rozpylacz z pieprzem",10000,37,"Kolejny przedmiot w katalogu wirtualnego wyposażenia."],
 ["stun","Paralizator elektryczny",20000,41,"Elektroniczny rekwizyt o wyższym bonusie ataku w grze."],
 ["extinguisher","Gaśnica",22000,44,"Czerwony sprzęt z wyposażenia budynku, nowy okaz w kolekcji."],
 ["sword","Miecz",30000,47,"Zabytkowy eksponat rodem z muzealnej wystawy."],
 ["old-gun","Stara giwera",60000,50,"Antyczny rekwizyt z wystawy poświęconej piratom."],
 ["pistol","Pistolet",100000,54,"Najcenniejszy przedmiot w aktualnym katalogu fikcyjnych pojedynków."]
].map(([key,name,priceCents,attack,description])=>({key,name,priceCents,attack,description,defense:0,bonus:0,slot:"attack",minXP:0}));
const rows=[
 ["sidewalk","Chodnik",0,1,null,"Początek ulicznej przygody. Zimno, gwarno i bez wygód."],
 ["park","Park",100,4,null,"Świeże powietrze, miękka trawa i odgłosy ptaków — oddech od miejskiego zgiełku."],
 ["bench","Ławka w parku",150,8,"pogodno","Podwórkowy hotel średniej klasy. Nieco niewygodny, lecz blisko zieleni."],
 ["cardboard-home","Karton menela",380,17,null,"Osłona z odzyskanego pudła dla początkującego mieszkańca ulicy."],
 ["well","Studnia",500,21,null,"Stara studnia w parku, w fikcyjnym świecie gry służy jako nietypowa kryjówka."],
 ["bridge","Pod mostem",750,24,null,"Klasyczna miejscówka pod miejskim mostem, z dala od ciekawskich spojrzeń."],
 ["catacombs","Katakumby",1500,28,"centrum","W szczecińskich podziemiach krążą legendy o tajemniczych lokatorach. W grze można się tu schronić."],
 ["water-castle","Zamek na wodzie",2250,31,"dabie","Fantazyjna baza nad wodą, z dala od gwaru dużego miasta."],
 ["treehouse","Domek na drzewie",7500,34,"warszewo","Kolejny szczebel ulicznej kariery. Twój własny kąt wysoko wśród gałęzi."],
 ["tent","Namiot",8500,42,null,"Pierwszy własny dach nad głową. Teraz masz nieco więcej wygody."],
 ["wolves","Stado wilków",30000,51,null,"Baśniowa kryjówka pod opieką wilczej watahy w fikcyjnym świecie gry."],
 ["caravan","Przyczepa kempingowa",100000,58,null,"Własna przyczepa to już prawdziwy awans. Wreszcie masz zamykane schronienie."],
 ["car-home","Auto na osiedlu wieżowców",160000,64,"bukowe","W trakcie wyprawy po szczecińskich osiedlach znalazłeś stary pojazd. W grze może służyć jako baza."],
 ["tomb","Grobowiec",200000,73,null,"Stary grobowiec na cmentarzu to wyjątkowo nietypowy adres. Legenda głosi, że nie zawsze jest pusty."],
 ["garage","Garaż podziemny",250000,82,null,"Miejsce parkingowe w fikcyjnym świecie gry, z dala od deszczu i wiatru."],
 ["distillery","Stara fabryka wódki",350000,89,"skolwin","Krąży legenda o beczkach ukrytych pod starą szczecińską fabryką. Przestronna, cicha baza."],
 ["crane","Dźwig",500000,102,null,"Z kabiny dźwigu oglądasz nabrzeże Szczecina z góry. Ciasno, ale z niezwykłym widokiem."],
 ["tower","Stara wieża",700000,125,null,"Nareszcie mury prawdziwego budynku. Stara wieża ma swój klimat i daje solidną ochronę."],
 ["gazebo","Altanka",2500000,147,"krzekowo","Niewielka altana pozwala odetchnąć i urządzić spokojny kąt na działkach."],
 ["castle","Zamek",6900000,158,"stare-miasto","Stare mury szczecińskiego zamku to niezwykłe schronienie dla bohatera gry."],
 ["hideout","Dziupla paserska",22400000,176,"pomorzany","Tajemnicza, fikcyjna garażowa kryjówka z miejskiej kroniki. Kolejny krok w rozwoju postaci."],
 ["palace","Pałac",59000000,200,"centrum","Gratulacje! W grze masz już własny szczeciński pałac. Najwyższy poziom mieszkaniowy."]
];
const HOMES=rows.map(([key,name,priceCents,defense,district,description],i)=>{const level=i+1;return {key,level,name,priceCents,defense,district,description,minXP:0,contacts:0,basePower:Math.min(320,100+Math.floor(i*220/21)),cap:Math.min(500,200+Math.floor(i*300/21)),comfort:4+Math.floor(i*12/21),stashMax:Math.round(50000*Math.pow(600,i/21))}});
module.exports={WEAPONS,HOMES};
