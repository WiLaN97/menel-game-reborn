# Szczecin — mapa, zbieranie i skup
- Stołczyn jest domyślną lokacją; 14 osiedli, mapa schematyczna (nie granice geodezyjne).
- Inspiracja geografią: Urząd Statystyczny w Szczecinie, https://szczecin.stat.gov.pl/files/gfx/szczecin/pl/defaultstronaopisowa/1457/1/1/rocznik_szczecin_2023___mapa_1.pdf
- Inspiracja rozwojem: ranking rekomendacji mieszkańców Otodom/ING https://www.ing.pl/_fileserver/item/1126416 oraz zestawienie median cen transakcyjnych mScanner https://mscanner.pl/blog/ceny-mieszkan-szczecin .
- Wymagania poziomów, stawki 1–6 puszek/min i kurs skupu 3–20 gr w walucie gry są fikcyjnym balansem, nie pomiarami odpadów, statusem społeczności ani prawdziwymi cenami skupu.
- Wybierz dostępne osiedle, czas 1–720 min. Serwer zapisuje start i koniec, nagrodę i osiedle w PostgreSQL. Zamknięcie strony nic nie przerywa; odbiór wymaga zakończenia czasu. Przerwanie nie daje nagrody. Tylko jedna sesja zbierania jednocześnie.
- Kurs jest wspólny dla graczy i przeliczany co 5 minut; zapis gotówki uwzględnia grosze. Historyczna inspiracja: https://www.elektroda.pl/rtvforum/topic1301983.html (dyskusja z 2009 r.) oraz https://komputery.spryciarze.pl/zobacz/jak-uzywac-bota-do-menelgame (opis filmu o czasach zbierania). Puszki można sprzedać pojedynczo lub wszystkie przez skup. Serwer blokuje przedwczesny i podwójny odbiór oraz sprzedaż ponad stan.

## 0.7 — mapa i ekran początkowy
- Podkład i granice geograficzne z OpenStreetMap (ODbL): https://www.openstreetmap.org/copyright. Relacja miasta 2873415; osiedla są filtrowane na podstawie oficjalnego wykazu 37 nazw. Dane granic są pobierane przez Overpass, cache serwerowy 24 h i zapasowa próba z przeglądarki. W razie braku danych pozostaje lista 14 grywalnych osiedli. Nie wyświetlamy zmyślonych granic.
- Źródło kontrolne: uchwała Rady Miasta Szczecin XIX/495/26 z 24.02.2026, mapa na stronie 32 dokumentu: https://bip.um.szczecin.pl/files/ABB932F5A0724306A5D4F776C6F8D3DD/495.pdf#page=33 (dane SIP z kwietnia 2025).
- Główny ekran: ilustracja, pasek nawigacji miejskiej i 3 fikcyjne wiadomości, synchronicznie zmieniane co 10 min. Zbieranie i żebranie tylko na mapie. Granie na ulicy wyłączone, gitara wycofana ze sklepu; posiadane przedmioty zachowane.

## 0.8 — stała mapa obrazkowa
Mapa OSM została zastąpiona grafiką dostarczoną przez właściciela projektu (`public/images/szczecin-districts.webp`, 606×606). 14 ręcznie dopasowanych wielokątów SVG pozwala wybierać osiedla, a wybrany obszar jest podświetlany. Powiększenie, dostęp z klawiatury i lista pozostają dostępne. Obraz jest przechowywany lokalnie na serwerze i nie ma zależności od usługi mapowej. Podkład ma charakter poglądowy, nie potwierdzono aktualności prawnej granic.
