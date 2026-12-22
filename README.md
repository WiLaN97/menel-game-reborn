# Menel Game Szczecin Edition

Niezależna, retro przeglądarkowa gra społecznościowa. Wersja testowa.

## Uruchomienie
- Node.js 20+
- PostgreSQL
- `npm install`
- ustaw `DATABASE_URL` oraz `SESSION_SECRET` (min. 32 znaki)
- `npm start`

## Pakiet startowy (0.24)
Nowe postacie: 10 zł, 100 MP, 0 puszek, poziom 1 (0 XP), zapasy: 2 bułki, 1 piwo i 2 papierosy. Istniejące postacie pozostają bez zmian. Balans wstępny.

## Funkcje
- rejestracja/logowanie z bcrypt i trwałymi sesjami w PostgreSQL
- wspólna ekonomia, puszki, żebranie, granie na ulicy, XP i ranking
- sklep i ekwipunek
- bandy do 10 osób

## Wdrożenie
Render: build `npm install`, start `npm start`, health check `/healthz`.
Ustaw zmienne `DATABASE_URL` i `SESSION_SECRET`. Dla prywatnego adresu PostgreSQL Render użyj połączenia wewnętrznego w tym samym regionie.

## Aktualizacja 0.25
- Retro panel z panoramą Szczecina i zakładkami Akcje, Kształcenie oraz Przegląd.
- Jedenaście umiejętności (dziewięć podstawowych oraz dwie zachowane specjalizacje); nowe poziomy zapisywane w PostgreSQL.
- Akcje muzyczne, fikcyjna akcja ryzyka, koncentracja w trakcie nauki i historia ostatniego znaleziska.
- Bilans z zapisanych zdarzeń, statystyki datków, ranking, lista znajomych i blokady nowych wiadomości oraz zaproszeń.
- Imiona zwierząt i niebojowe zawody sprawnościowe. Migracja rozszerza istniejące tabele bez kasowania kont.

## Aktualizacja 0.26
- 12 autorskich fikcyjnych akcji ryzyka: 10–360 minut, stopnie trudności, koszt MP, maksymalna nagroda i strata. Wynik zapisuje się przy starcie i jest odbierany po czasie; zajęcie trwa offline oraz wyklucza równoczesną fuchę lub zbieranie.
- Osobny Inwentarz z posiadanymi zapasami, liczbą puszek, ostatnim znaleziskiem i historią 50 ostatnich tras. Szczegóły przedmiotów są zapisywane od 0.26, starsze trasy pokazują jedynie liczbę puszek.
- Kompaktowy, tekstowy pasek nawigacji retro.

## Aktualizacja 0.26.1
- Znacznie zwiększone nagrody za udane akcje ryzyka: 20–40 zł na początku, do 1500–3000 zł w najtrudniejszej akcji. Przedział widoczny w katalogu. Szanse, ryzyko strat, MP i czas pozostają bez zmian, a wcześniej rozpoczęte akcje zachowują zapisany wynik.

## Aktualizacja 0.27
- Dwurzędowe podmenu miasta na dole panoramy Szczecina; 13 aktywnych zakładek.
- Osobna lista dzielnic z trasą, kosztem i czasem przejazdu, oraz panel muzyki ulicznej. Sklepy i usługi otwierają istniejące funkcje i zachowują nawigację miasta.

## Aktualizacja 0.27.1
- Poprawiono nazwę aktywnego osiedla na „Moja dzielnica”.
- Usunięto z głównego paska powtarzające się wejścia do zwierząt, meliny i fuch. Są dostępne z menu miasta (sklep zoologiczny, mieszkania, wyposażenie, pralnia, fuchy); wszystkie dotychczasowe podzakładki pozostają działające.

## Aktualizacja 0.27.2
- Klikalne wskaźniki kondycji w górnym pasku i profilu. Najedzenie, Upojenie, Nikotyna prowadzą do odpowiednich kategorii własnego inwentarza, Higiena do mycia. Przycisk Sklep przekazuje kategorię do supermarketu.

## Aktualizacja 0.28
- Wspólny losowy potencjał wszystkich dzielnic 55–190% bazowego tempa, zmieniający się co 30 minut. Wpływa na liczbę puszek i jest zapisywany pośrednio w nagrodzie ustalonej przy starcie zbierania. Widoczny na liście dzielnic, mapie i ekranie zbierania.
- Zakupy w supermarkecie oraz korzystanie z zapasów są możliwe także podczas aktywnych zajęć i podróży; nie przerywają ich i nie przeliczają już zapisanej nagrody. Higiena możliwa podczas zajęć, z wyjątkiem przejazdu.
- Nowy logotyp i 24 autorskie ilustracje: 12 akcji ryzyka, 11 umiejętności, 1 zbieranie.

## Aktualizacja 0.56
- Nowe usługi miasta: gazeta z liczbą graczy i aktywnych kont w dzielnicach, morale, półgodzinna ochrona po przegranej, leczenie, ubezpieczenie, bezpłatne losowanie dzienne i rzeczywista pogoda Open-Meteo (awaryjnie symulowana).
- Wpływ podaży i sprzedaży puszek na kurs kolejnych okresów, sprzedaż broni za połowę ceny, anulowanie ataków, dodatkowe zajęcia koncentracji.
- Punkty i medale rankingu, medale walk, sygnatura tekstowa, polecenia po 100 XP, darmowy datkowy link dla niezalogowanych z limitami.
- Bandy: dodatkowy majątek, morale, mobilizacja, zastępcy, zarządzanie członkami, wypłaty, hasło naboru i opis.
- Urlopy 1–7 dni, zmiana hasła, kod odzyskiwania jednorazowy, kontaktowy (niezweryfikowany) e-mail, usunięcie konta z potwierdzeniem. Nie ma wysyłki e-mail bez konfiguracji dostawcy.
- Migracje rozszerzające istniejącą bazę, bez resetu postępu. Punkty rankingu przy rozliczeniu raz na dzień, od chwili aktualizacji.

## Aktualizacja 0.57 – aktywacja e-mail
- Nowe konta są tworzone dopiero po potwierdzeniu jednorazowego linku (24 h) i hasła. Hasz tokenu oraz hasło bcrypt są zapisane wyłącznie po stronie serwera. Dotychczasowe konta nie tracą dostępu, a w ustawieniach mogą przypiąć potwierdzony adres e-mail.
- Logowanie nazwą menela albo potwierdzonym adresem. Ponowna wysyłka ograniczona do pięciu wiadomości na zgłoszenie, raz na minutę. Link nie znajduje się w logach HTTP (fragment URL).
- Wymagana konfiguracja nadawcy. Domyślna odmowa rejestracji, jeśli poczta nie jest skonfigurowana. Polecane na darmowym Renderze: Google Apps Script, instrukcja w [google-mail/README.md](google-mail/README.md).
- Alternatywne konfiguracje: `MAIL_PROVIDER=brevo` + `BREVO_API_KEY` + `MAIL_FROM`; `resend` + `RESEND_API_KEY` + `MAIL_FROM`; `gmail-api` + `GMAIL_USER`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`; dla płatnego Rendera `smtp` + `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. Zawsze ustaw `APP_PUBLIC_URL` na zaufany adres HTTPS gry. Sekrety wyłącznie w zmiennych środowiskowych — nie w repozytorium.

## Aktualizacja 0.65
Centrum miasta: bank, zlecenia dzielnicowe, albumy, rotacyjny czarny rynek, licytacje, historia cen, rankingi okresowe, wspólne zadania bandy i komunikaty. Panel administracji jest dostępny w ustawieniach po zalogowaniu na konto właściciela. Konfiguracja `ADMIN_LOGIN` wskazuje dokładny, istniejący login przy pierwszej migracji; rola zostaje trwale związana z ID konta. Brak konta kończy migrację bez nadania uprawnień. Panel nie pozwala przeglądać haseł ani prywatnych rozmów. Licytacje rozliczają uczestnicy po upływie 24 godzin. Bez odsetek bankowych.

## Aktualizacja 0.69
Niski nagłówek z ilustracjami, panorama Szczecina i karta postaci nad ciemnym panelem. Przywrócono dwie poziome grupy menu miasta; podkategorie innych zakładek pozostają z prawej na większym ekranie. Podglądy statyczne: `/preview69.html` i `/preview69-city.html`. Bez zmian w ekonomii, kontach ani bazie danych.

## Aktualizacja 0.70 — Dziennik ulicy
Jedna zbiorcza wersja, bez resetu kont, XP, pieniędzy, inwentarzy lub uprawnień. Zachowano dwurzędowe menu miasta 0.69. Punkty dziennika są wyłącznie kosmetyczne, nie zmieniają ekonomii ani statystyk walki. Wyzwania rotują według czasu Europe/Warsaw; odebranie następuje w transakcji i tylko raz na dany okres. Paszport korzysta z istniejących zapisów zbiórek i wydarzeń oraz nowych zapisów podróży; nie odtwarza niezapisanej historii.

### Zmiany
1. Dziennik ulicy w profilu.
2. Widok dzisiejszego postępu.
3. Rotujące zadania dzienne.
4. Rotujące zadania tygodniowe.
5. Zbieranie puszek w trzech dzielnicach jako osobne wyzwanie.
6. Pasek postępu wyzwań.
7. Bezpieczne odbieranie punktów.
8. Licznik punktów dziennika.
9. Miesięczny sezon aktywności.
10. Cztery progi sezonowe.
11. Licznik kolejnych aktywnych dni.
12. Paszport 21 dzielnic.
13. Licznik puszek według dzielnicy.
14. Historia odwiedzin nowych dzielnic.
15. Filtr odwiedzonych dzielnic.
16. Ulubione dzielnice zapisywane na koncie.
17. Szybkie przejście z paszportu do mapy.
18. Cztery tytuły odkrywcy.
19. Wybrany tytuł w profilu prywatnym i publicznym.
20. Własny cel dziennej zbiórki.
21. Własny cel oszczędności.
22. Bilans udokumentowanych wpływów i wydatków za 7 lub 30 dni.
23. Historia zdarzeń z filtrowaniem i stronicowaniem.
24. Zapis zakończonych szkoleń postaci i zwierzaka.
25. 14 lokalnych zdjęć starszych dzielnic.
26. Miniatury wszystkich 21 dzielnic w katalogu i podglądzie trasy.
27. Fotografie 50 rupieci w albumach.
28. Wyszukiwarki i filtr dostępności w pięciu katalogach.
29. Bezpieczny wizualny komunikat przy błędzie ładowania zdjęcia.
30. Zbiorcze statystyki działań w panelu administratora.
31. Korekta albumów (zerowy stan nie oznacza odkrycia) i deterministycznej nagrody weekendowej.

## Aktualizacja 0.71 — wygląd według grafiki właściciela
Węższy, klasyczny profil z czterema papierowymi przyciskami, kompaktowe zakładki nad panelem, fotografia Szczecina z góry i faktura papieru, miniaturowy nagłówek, karta postaci pod nagłówkiem. Zachowano wszystkie istniejące funkcje i obydwa rzędy menu miasta. Podglądy: /preview71.html oraz /preview71-city.html.

## Aktualizacja 0.72 — kolejka szkoleń
Jedno aktywne szkolenie postaci i jedno oczekujące. Kolejka rezerwuje koszt i czas nauki na etapie zamówienia, uruchamia następne szkolenie na końcu bieżącego także offline. Trening zwierzaka i zbieranie puszek pozostają niezależne. Usunięcie oczekującej nauki zwraca jej cały koszt; przerwanie aktywnego szkolenia zwraca 80%. Przy anulowaniu aktywnego szkolenia tego samego rodzaju oczekujący, zależny poziom jest zwracany w całości. Dotychczasowe szkolenia nie ulegają resetowi.

### 0.73 – Klasyczny interfejs

Postarzany nagłówek, osobne symbole nawigacji, typografia, papierowe podkategorie, karta postaci i naprzemienne ciemne listy. Zdjęcie i zasady wyświetlania panoramy oraz dwurzędowe menu miasta pozostają bez zmian. Podgląd: /preview73.html i /preview73-city.html.

### 0.74 – Zwarte panele i Centrum miasta

Panele dopasowane do wysokości zawartości, spokojna cienka ramka bez szarych bloków, mniej podwójnych obramowań. Naprawiono niezdefiniowaną zmienną daty przy odczycie danych Centrum miasta. Nagłówek, tło i menu miasta bez zmian.

### 0.75 – Podwórko i wieści

Widok dzielnicy bez siatki szarych kafli: fotografia z papierowym brzegiem, boczne papierowe akcje, zwięzłe zdarzenie i wiadomości w układzie wierszy. Istniejące menu, panorama i logika gry bez zmian.

### 0.76 – Postarzane wnętrze

Ciemna brązowo-grafitowa faktura i nieregularny brzeg wspólnego panelu, fotografia w papierowej oprawie z taśmą, wieści w swobodnym układzie. Nagłówek, tło, menu, akcje i zdjęcia bez zmian.

### 0.77 – Dźwigozaury i fotografie

Lewostronne logowanie z odsłoniętym kadrem panoramy, ikonki kondycji, fotografie szpitala, ubezpieczenia, gazety, banku i losowania. Bez zmian mechaniki gry i menu.

### 0.78 – Gazeta Miejska

Gazeta w układzie starego druku, fotografia dzielnicy, główna wiadomość, siedem kolejnych lokalnych doniesień, wiadomości ze wszystkich pozostałych dzielnic i wybór wydania. Odświeżanie co minutę. Kursy puszek usunięte z gazety i jej API; w skupie dane pozostałych dzielnic nadal wymagają ukończenia szkolenia „Wszechwiedzący”.

### 0.79 – Rupiecie z datków

Żebranie może dać jeden z 50 przedmiotów lombardu obok gotówki i XP. Szansa do 4% zależy od kondycji, a proporcje rzadkości pozostają takie jak podczas zbierania puszek. Znalezisko zapisuje się w inwentarzu, albumie i historii; bardzo rzadki przedmiot zostaje ogłoszony na czacie. Muzyka, datki od graczy i ceny lombardu pozostają bez zmian.

Darmowe koło fortuny 0.79: 10 różnych pól, 9 rodzajów nagrody, ważone szanse, animacja do wyniku wybranego przez serwer, odnowienie o północy czasu warszawskiego. Wynik i nagroda są zapisywane atomowo.

### 0.80 – Większe fotografie

Katalogi z większymi zdjęciami po lewej, opisami i przyciskami po prawej. Zachowano tło, menu, ceny oraz mechaniki.

### 0.81 – Złote Kapsle

Przywrócono cztery kwadratowe pola posiadanego wyposażenia meliny. Portfel ZK, historia zamówień i proponowane pakiety PLN są przygotowane. Sklep jest **nieaktywny**: domyślnie nie można rozpocząć prawdziwej płatności. ZK nie mają wymiany na PLN, transferów ani użycia w losowaniach.

Operator: Stripe Checkout (BLIK, karta, płatność jednorazowa). Przed uruchomieniem: zweryfikować konto sprzedawcy, warunki operatora i wymagania konsumenckie gry, przygotować regulamin sprzedaży i zwrotów, określić zastosowania ZK oraz wykonać pełny test w odrębnym środowisku testowym; rozstrzygnąć obsługę częściowych zwrotów i sporów. Po akceptacji w Render ustawić STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET i dopiero potem PREMIUM81_LIVE=1. Nie wysyłać sekretów w czacie. Webhook: https://menel-game-reborn.onrender.com/api/premium81/webhook (checkout.session.completed, checkout.session.async_payment_succeeded, charge.refunded). Serwer sprawdza podpis, odczytuje sesję z API Stripe, weryfikuje zapisane zamówienie, kwotę, walutę i jednorazowo dopisuje saldo w transakcji. Wyłączenie sklepu nie wyłącza podpisanych webhooków. Tylko środowisko live może zasilić produkcyjny portfel; do testów użyć odrębnej bazy i testowego adaptera.

### 0.82 — wydawanie Złotych Kapsli
- Sklep ZK: 5 mebli premium, 10 przedmiotów osobistych, 7 rozbudów bandy (do 10 poziomów), zmiana nazwy, 6 skróceń oraz zakończenie czynności wg pozostałego czasu, 5 usług.
- Dobrowolne bezzwrotne wpłaty ZK do skarbca bandy (bez wypłat); lider wydaje kapsle skarbca. Bonusy mają rzeczywisty wpływ na miejsca, skarbiec, walkę, puszki i szkolenia.
- Nagrody 2 ZK za nowo odebrane osiągnięcie i 3 ZK za zadanie tygodniowe. Nie przyznajemy kapsli za już odebrane nagrody.
- Transakcje w blokadzie gracza/bandy; zapis kosztu w ledgerze, ceny wyłącznie serwerowe, bez opłat realnych. Płatności 0.81 nadal wyłączone.
- Fotografie pochodzą z dotychczasowych lokalnych zasobów oraz wskazanych plików Wikimedia Commons (licencje w premium82-photo-credits.html); przy błędzie ładowania nowe fotografie mają lokalny zamiennik.
- Limit MP zależy nadal od mieszkania; dodatkowe kolejki czasowe i limit ekwipunku pozostają do zaprojektowania.

### 0.84 — szerokość miasta i miejsca reklamowe

Miasto używa takiej samej szerokości obszaru roboczego jak pozostałe zakładki, z zachowaniem nawigacji.
Trzy miejsca reklamowe: górne lewe (do 250 × 100), dolne lewe i dolne prawe (do 300 × 200). Ich rozmiar i widoczność zależą od wolnej przestrzeni; gdy czat lub układ zajmuje potrzebny obszar, miejsca są ukrywane. Nie są przyklejane przy przewijaniu.
Podgląd: /preview84.html i /preview84-city.html. Właściwa gra nie wyświetla pustych banerów i nie ładuje sieci reklamowej przed jej integracją oraz konfiguracją zgód.

### 0.85 — balans zarobków i zapasów
- Zbieranie puszek niezależne od wspólnego slotu fuch/przestępstw; podróż nadal wymaga zakończenia obu.
- Wynagrodzenia oparte na szacunkowej wartości puszek w tym samym czasie (bieżący lokalny kurs, potencjał, pogoda, kondycja, własne ulepszenia; bez najmu i bonusów rewiru/bandy). Fuchy ±20%, przestępstwa średnio +15% po uwzględnieniu porażek. Nagroda rozstrzygana na starcie.
- Datki: podwojona podstawa i premie liczone również od miejscówki. Sprzedaż zapasów w inwentarzu za 50% ceny zakupu, w dół do pełnego grosza.
- Koło fortuny: 100 ZK z szansą 5% zamiast 10 zł, nadal 10 pól.
- Wielopoziomowe szkolenia: cena bazowa × (1,25 + 0,15 × liczba ukończonych poziomów); bez zmiany limitów, czasu, już kupionych szkoleń i treningów bez limitu.
