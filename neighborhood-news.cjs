// Original, satirical in-game dispatches, not real-world reports.
const MINUTE=60_000;
const SETTINGS={
 "stolczyn":["przy północnym nabrzeżu","na uliczce w stronę Odry","pod starymi kamienicami","przy podwórkowej bramie","obok przystanku na Stołczynie"],
 "skolwin":["przy drodze nad Odrę","w zaułku Skolwina","przy kolejowym nasypie","na północnej uliczce","obok pobliskich zabudowań"],
 "golecino-goclaw":["w okolicy Gocławia","przy drodze na Golęcino","niedaleko Odry","pod nabrzeżnym płotem","na uliczce pod wzgórzem"],
 "zelechowa":["na żelechowskim podwórku","przy drodze w stronę północy","obok starej bramy","na chodniku Żelechowej","przy zielonym skwerze Żelechowej"],
 "niebuszewo":["między kamienicami Niebuszewa","w podwórkowej bramie na Niebuszewie","przy ruchliwej ulicy Niebuszewa","obok lokalnego sklepu","na niebuszewskiej ławce"],
 "warszewo":["na warszewskiej górce","przy drodze pod górę","obok nowych bloków","na zacisznej ulicy Warszewa","przy zielonym zakątku Warszewa"],
 "centrum":["w bramie śródmiejskiej kamienicy","przy głównej ulicy Centrum","obok torów tramwajowych","na chodniku w samym Centrum","przy miejskim placu"],
 "stare-miasto":["w uliczce Starego Miasta","przy drodze na bulwary","pod zabytkowymi murami","niedaleko nadodrzańskiego spacerownika","przy brukowanej uliczce"],
 "pogodno":["na zadrzewionej ulicy Pogodna","obok ogródków na Pogodnie","przy willowym płocie","na spokojnym skwerze Pogodna","pod rozłożystym drzewem na Pogodnie"],
 "pomorzany":["na pomorzańskim chodniku","przy blokach Pomorzan","obok drogi na południe","na podwórzu Pomorzan","przy lokalnym przystanku na Pomorzanach"],
 "dabie":["nad jeziorem Dąbie","przy drodze do nabrzeża Dąbia","na uliczce Dąbia","obok zielonego zakątka Dąbia","na chodniku prawobrzeżnej dzielnicy Dąbie"],
 "sloneczne":["między blokami Słonecznego","na alejce Słonecznego","przy ławce na Słonecznym","obok pawilonu na Słonecznym","na placu między blokami Słonecznego"],
 "krzekowo":["na uliczce Krzekowa","przy płotach na Bezrzeczu","obok ogródków Krzekowa","na chodniku przy zachodniej granicy miasta","przy zakręcie na Krzekowie"],
 "bukowe":["u podnóża bukowych wzgórz","na alejce Bukowego","przy blokach w Klęskowie","obok zieleni Bukowego","przy drodze prowadzącej ku lasom Klęskowa"],
 "gumience":["na gumienieckiej uliczce","obok przystanku na Gumieńcach","przy blokach Gumieniec","na chodniku przy zachodniej arterii","przy osiedlowej bramie na Gumieńcach"],
 "arkonskie":["na skraju Lasu Arkońskiego","przy arkońskiej alejce","obok zieleni na Arkońskim","na chodniku Arkońskiego","przy ścieżce w stronę drzew"],
 "plonia":["na spokojnej uliczce Płoni","przy zieleni na Płoni","obok płotu w Płoni","przy drodze przez Płonię","na bocznej ścieżce Płoni"],
 "zdroje":["na skraju Puszczy Bukowej od strony Zdrojów","na uliczce Zdrojów","obok ścieżki w stronę lasu","przy przystanku w Zdrojach","pod drzewami w Zdrojach"],
 "podjuchy":["na drodze w stronę podjuskich wzgórz","w zaułku Podjuch","przy odrzańskiej stronie Podjuch","obok leśnej ścieżki Podjuch","na podwórku w Podjuchach"],
 "osow":["na spokojnej ulicy Osowa","przy leśnej drodze Osowa","obok ogródków Osowa","na zakręcie pod górkę na Osowie","przy płocie na Osowie"],
 "zalom":["przy drodze w stronę lasu w Załomiu","niedaleko kolejowego nasypu Załomia","na spokojnej ulicy Załomia","obok zieleni Załomia","przy podwórku w Załomiu"]
};
// 100 individually written stories. @ is filled with a location unique to the district.
const STORIES=[
 ["Puszkowy rekord","Zbieracz @ pochwalił się pełnym workiem. Koledzy żądają powtórki z niezależnym liczeniem."],
 ["Wózek na przeglądzie","Mechanik @ rozpoznał trzy rodzaje skrzypienia. Zaproponował abonament na oliwienie kół."],
 ["Kapsel wart fortunę","Znalezisko @ wyceniono na milion kapsli. Kupca nadal nie ma."],
 ["Wieczorna zmiana zbieraczy","Ekipa @ przekazała następcom pusty worek i mapę najlepszych chodników."],
 ["Pojedynek na zgniatanie","Rywalizacja @ skończyła się remisem. Obaj zawodnicy zapomnieli policzyć puszki."],
 ["Wielkie ważenie złomu","Waga @ pokazała zero. Dopiero po chwili odkryto, że wszyscy stoją obok niej."],
 ["Butelka powraca","Butelka @ po raz trzeci trafiła do tego samego handlarza. Otrzymała przydomek Bumerang."],
 ["Worek z awansem","Najstarszy worek @ został mianowany kierownikiem magazynu. Nikt nie chce go już wyrzucić."],
 ["Aluminiowa giełda","Dwaj handlarze @ obstawiają cenę puszek. Stawką jest kawa w plastikowym kubku."],
 ["Znalezisko tygodnia","Ktoś @ wyciągnął spod ławki idealnie okrągły kapsel. Komisja przyznała mu wyróżnienie."],
 ["Ławka miesiąca","Głosowanie @ zakończyło się remisem. Obie finalistki przyjęły wyniki na siedząco."],
 ["Karton z widokiem","Lokator @ reklamuje apartament z panoramą. Okno wyciął wczoraj."],
 ["Nowy dach","Majster @ rozłożył parasol nad skrzynką. Budynek dostał trzy gwiazdki od kolegi."],
 ["Meble z odzysku","Stary taboret @ otrzymał drugie życie. Trzecia noga jeszcze czeka na dostawę."],
 ["Przeprowadzka stulecia","Mieszkaniec @ przeniósł swój dobytek o dwa metry. Świętowanie trwało dłużej niż transport."],
 ["Koc wędrownik","Koc @ zniknął podczas wiatru i wrócił na sąsiedni płot. Właściciel nazywa go podróżnikiem."],
 ["Wystawa nowych melin","Architekci @ pokazali modele z kartonów. Jury doceniło wentylację przez wszystkie ściany."],
 ["Luksus na paletach","Konstrukcja @ ma piętro wyżej od konkurencji. Schody zostaną dostawione po wypłacie."],
 ["Rezerwacja miejsca","Ławka @ ma już listę rezerwową. Pierwsze miejsce zajmuje zapomniana reklamówka."],
 ["Spór o poduszkę","Dwaj lokatorzy @ rozstrzygnęli spór monetą. Poduszka trafiła do psa, który obserwował losowanie."],
 ["Koncert na życzenie","Muzyk @ zagrał trzy dźwięki. Publiczność poprosiła o czwarty."],
 ["Skrzypce bez strun","Artysta @ zaprezentował utwór składający się z ciszy. Zebrał gromkie brawa."],
 ["Festiwal gwizdania","Konkurs @ przegrał nawet wiatr. Jury zachowało werdykt dla siebie."],
 ["Kubkowy perkusista","Rytm @ grany na kubku przyciągnął słuchaczy. Kubek awansował na instrument solowy."],
 ["Nowy dyrygent","Kolega @ dyrygował trzema gołębiami. Żaden nie wszedł w odpowiednim momencie."],
 ["Akordeon na wypoczynku","Muzyk @ ogłosił przerwę. Akordeon odmówił komentarza."],
 ["Radio dla całej ekipy","Odbiornik @ złapał jedną stację i dwa trzaski. Program uznano za wyjątkowo różnorodny."],
 ["Bis na chodniku","Występ @ miał jeden bis. Artysta zapewnia, że drugi byłby płatny."],
 ["Gitarowy debiut","Początkujący gitarzysta @ nauczył się jednego akordu. Sąsiedzi znają go już na pamięć."],
 ["Orkiestra kluczy","Brzęczenie kluczy @ zostało uznane za muzykę awangardową. Bilety kosztowały po kapslu."],
 ["Pies kierownikiem zmiany","Pies @ objął stanowisko stróża. Pierwszą przerwę przeznaczył na drzemkę."],
 ["Kot na inspekcji","Kot @ sprawdził pięć kartonów i wybrał szósty, najmniejszy."],
 ["Gołębi parlament","Ptaki @ zwołały obrady w sprawie okruszków. Debatę przerwał przechodzień z bułką."],
 ["Wiewiórka księgowa","Wiewiórka @ zakopała oszczędności. Lokalni ekonomiści podziwiają jej dyscyplinę."],
 ["Pies bez biletu","Czworonóg @ wszedł na ławkę bez rezerwacji. Nikt nie odważył się wystawić mandatu."],
 ["Mewa z charakterem","Mewa @ przegoniła konkurencję od kromki. Objęła samozwańcze dowództwo stada."],
 ["Koci rekord snu","Kot @ przespał całe zebranie. Dostał tytuł specjalisty od koncentracji."],
 ["Trening posłuszeństwa","Zwierzaka @ uczono komendy „siad”. Wykonał ją trener, zwierzak patrzył."],
 ["Spóźniony ślimak","Zawodnik @ przybył na zawody po zakończeniu. Dostał medal za konsekwencję."],
 ["Ptasia narada","Wróble @ ćwiczyły chóralny śpiew. Każdy upierał się przy własnej partii."],
 ["Grosz pod krawężnikiem","Poszukiwacze @ znaleźli monetę. Po naradzie podzielili się satysfakcją z odkrycia."],
 ["Nowa miejscówka na datki","Bywalec @ pochwalił się rekordowym datkiem. Reszta podejrzewa magiczny kubek."],
 ["Kubek biznesmena","Kolekcjoner @ wymienił kubek na większy. Prognozowane wpływy zwiększył o sto procent."],
 ["Kolejka do skupu","Handlarze @ ustalili kolejność według liczby kół w wózkach. Pies zajął miejsce poza klasyfikacją."],
 ["Wielki handel wymienny","Targowanie @ trwało pół godziny. Na końcu obie strony zamieniły się identycznymi czapkami."],
 ["Ekspert od drobnych","Kasjer @ wypłacił rozmówcy dwa grosze. Plotka o dużej transakcji obiegła całą ekipę."],
 ["Kapsle w obiegu","Handlarz @ ustanowił własną walutę. Jeszcze tego samego dnia zbankrutował na zakupie herbaty."],
 ["Moneta szczęścia","Monetę @ podrzucono jedenaście razy. Zawsze lądowała na ziemi, co uznano za pewny zysk."],
 ["Kiermasz osobliwości","Na stoisku @ sprzedawano brakujące części różnych rzeczy. Najszybciej poszedł pusty wieszak."],
 ["Księgowość na serwetce","Finansista @ obliczył dzienny obrót. Wyniki zniknęły razem z papierem porwanym przez wiatr."],
 ["Brakujący rozkład","Podróżni @ próbowali odczytać godzinę z rozkładu. Ustalili jedynie, że wczoraj był wtorek."],
 ["Wyścig spacerowiczów","Dwóch zawodników @ ruszyło przed siebie. Po pięciu minutach obaj usiedli."],
 ["Ruchomy znak","Tabliczka @ przekręciła się na wietrze. Lokalny nawigator musiał zmienić trzy trasy."],
 ["Skrót na mapie","Przewodnik @ odkrył przejście o krok krótsze. Prowadzi wyłącznie do miejsca startu."],
 ["Punktualność mistrza","Piechur @ dotarł wcześniej niż planował. Zapomniał, po co przyszedł."],
 ["Przystanek na żądanie","Podróżnik @ machał do kolegi przez dziesięć minut. Kolega uznał, że to nowy trening."],
 ["Maraton wózków","Zawodnicy @ mieli tylko jeden warunek: cztery sprawne kółka. Do mety doszli pieszo."],
 ["Rozmowa o objazdach","Specjaliści @ analizowali mapę do góry nogami. Zaproponowali przemianowanie północy na południe."],
 ["Ekspedycja na drugą stronę ulicy","Odkrywcy @ zabrali zapasy na cały dzień. Podróż zakończyła się przed drugą kanapką."],
 ["Buty podróżnika","Wędrowiec @ ogłosił, że jego lewy but przejechał więcej niż prawy. Prawy nie zgłosił protestu."],
 ["Konkurs na kanapkę","Kucharz @ zrobił kanapkę z rekordowo grubą kromką. Nadzienie uciekło poza podium."],
 ["Bułka dnia","Piekarniczy znawca @ przyznał bułce maksymalną ocenę. Apelował tylko o dłuższy termin degustacji."],
 ["Herbata z niespodzianką","Degustator @ znalazł w kubku drugą torebkę. Nazwał napar podwójnym espresso."],
 ["Przerwa śniadaniowa","Ekipa @ rozpoczęła śniadanie przed południem i skończyła po obiedzie. Wynik wpisano do kroniki."],
 ["Mistrz prowiantu","Kolega @ przygotował zapas na dwa dni. Pierwszą część zjadł, drugą obiecał oszczędzić."],
 ["Spór o ostatni okruch","Dwaj smakosze @ podzielili resztę bułki na równe części. Gołąb zabrał obie."],
 ["Papierowa karta menu","Ktoś @ wypisał na kartce wszystkie swoje dania. Menu składa się z jednego słowa: chleb."],
 ["Wielka degustacja jabłek","Jury @ spróbowało trzech jabłek. Zwyciężyło czwarte, którego nikt nie miał odwagi nadgryźć."],
 ["Woda na medal","Wędrowiec @ ogłosił, że zimna woda jest napojem sezonu. Zgromadzeni zgodnie przytaknęli."],
 ["Nowa receptura zupy","Kucharz @ zdradził sekret udanego obiadu. Najważniejszy składnik to cierpliwość, drugi to garnek."],
 ["Pogodowy ekspert","Obserwator @ przewidział zachmurzenie, patrząc na chmury. Otrzymał ofertę kolejnych prognoz."],
 ["Parasol w roli namiotu","Właściciel parasola @ testował konstrukcję podczas wiatru. Test przeniósł się o kilka kroków dalej."],
 ["Wyścig liści","Zawodnicy @ wystawili po liściu. Wiatr zmienił zasady i przyznał pierwszeństwo papierkowi."],
 ["Wielkie suszenie skarpet","Mieszkańcy @ rozwiesili skarpety na sznurku. Zagrożenie deszczem zakończyło wystawę."],
 ["Słońce na urlopie","Obserwator @ czekał na promienie przez godzinę. W końcu poszedł za ciepłą herbatą."],
 ["Zawody z kałużą","Spacerowicze @ oceniali odbicia nieba. Kałuża wygrała bez udziału organizatora."],
 ["Kapelusz kontra wiatr","Kapelusz @ odleciał na kilka metrów. Po odzyskaniu otrzymał tytuł najdalszego podróżnika."],
 ["Kasztanowy kalendarz","Ekspert @ ustalił porę roku na podstawie jednego kasztana. Drugi kasztan potwierdził opinię."],
 ["Wieczór pod chmurką","Słuchacze @ czekali na pokaz gwiazd. Organizator zapomniał zamówić bezchmurne niebo."],
 ["Wiosenne porządki na wyrost","Ekipa @ przygotowała miotłę przed zobaczeniem śmieci. Zaoszczędziła sobie pracy, siadając na ławce."],
 ["Trening cierpliwości","Zawodnik @ siedział bez ruchu przez kwadrans. Sędzia odkrył, że po prostu zasnął."],
 ["Zręczność w praktyce","Mistrz @ rzucił kapslem do kubka za jedenastym razem. Dziesięć wcześniejszych prób nazwał rozgrzewką."],
 ["Szkoła wymowy","Mówca @ ćwiczył przemowę do publiczności. Najwierniejszym słuchaczem był kosz na śmieci."],
 ["Turniej w warcaby","Gracze @ zapomnieli pionków i zastąpili je kapslami. Regulamin dopisano po pierwszej partii."],
 ["Egzamin z matematyki","Uczeń @ poprawnie policzył do dziesięciu. W nagrodę dostał jedenaście kapsli do dalszych ćwiczeń."],
 ["Trening na schodkach","Sportowiec @ wszedł na trzeci stopień. Przyznał, że następny trening będzie już na pełnych schodach."],
 ["Mistrz koncentracji","Kolega @ patrzył na zegarek przez godzinę. Po wszystkim stwierdził, że czas jest wyjątkowo szybki."],
 ["Ćwiczenia równowagi","Zawodnik @ starał się utrzymać czapkę na głowie. Gdy przestał się ruszać, wynik znacznie się poprawił."],
 ["Debata oratorska","Uczestnicy @ rozważali, kto powinien przemawiać pierwszy. Żaden nie zdążył do swojej przemowy."],
 ["Wielkie rozciąganie","Trener @ pokazał ćwiczenie na ręce. Największy wynik osiągnął kolega sięgający po kanapkę."],
 ["Zaginiona prawa rękawiczka","Znalazca @ ogłosił nabór na lewą rękawiczkę. Przyszły trzy skarpety."],
 ["Kronika bramy","Pisarz @ spisał historię swojej ulubionej bramy. Zabrakło tylko zakończenia i pierwszej strony."],
 ["Podwórkowe wybory","Zgromadzeni @ wybrali prezesa od spraw ławek. Kandydat był jedynym, który już siedział."],
 ["Kapsuła czasu","Archiwiści @ schowali do pudełka dzisiejszą gazetę. Otwarcie zaplanowano na jutro po śniadaniu."],
 ["Zagadkowy cień","Detektyw @ śledził tajemniczy cień. Sprawa wyjaśniła się, gdy sam stanął w słońcu."],
 ["Gazeta bez adresata","Przechodzień @ podniósł stary numer gazety. Redakcja otrzymała pierwszą recenzję po terminie."],
 ["Wystawa płyt chodnikowych","Artysta @ zwrócił uwagę na wzory chodnika. Jeden z widzów nazwał wystawę całkowicie przyziemną."],
 ["Stare krzesło wraca do łask","Antykwariusz @ odkurzył krzesło. Historię jego pochodzenia ustalono na podstawie koloru farby."],
 ["Wielka narada ekipy","Zebranie @ zakończono uchwałą o następnym zebraniu. Termin ustalą po przerwie."],
 ["Najlepszy dowcip dnia","Opowiadacz @ rozśmieszył nawet siebie, zanim dotarł do puenty. Reszta prosi o wydanie drukiem."]
];
if(STORIES.length!==100)throw Error("Expected 100 news stories");
function makeNewsFeed(districts){
 const catalog=new Map(districts.map(({id,name})=>{
  const settings=SETTINGS[id];if(!settings)throw Error("Missing news settings: "+id);
  const items=STORIES.map(([title,body],i)=>({id:id+"-"+(i+1),place:name,title,body:body.replace("@",settings[i%settings.length])}));
  // Different, stable, full-length rotation for each district; same for everyone.
  let seed=Array.from(id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
  for(let i=items.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[items[i],items[j]]=[items[j],items[i]]}
  return [id,items];
 }));
 return function newsAt(now=Date.now(),district="stolczyn",limit=3){
  if(!catalog.has(district))district="stolczyn";
  const items=catalog.get(district),tick=Math.floor(now/MINUTE);
  return {district,tick,storyCount:items.length,nextAt:(tick+1)*MINUTE,serverNow:now,items:Array.from({length:Math.max(1,Math.min(12,Number.isInteger(limit)?limit:3))},(_,age)=>{
   const edition=tick-age,index=((edition%items.length)+items.length)%items.length;
   return {...items[index],publishedAt:edition*MINUTE};
  })};
 };
}
module.exports={makeNewsFeed,SETTINGS};
