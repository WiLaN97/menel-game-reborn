# Szczecin — mapa, zbieranie i skup
- Stołczyn jest domyślną lokacją; 14 osiedli, mapa schematyczna (nie granice geodezyjne).
- Inspiracja geografią: Urząd Statystyczny w Szczecinie, https://szczecin.stat.gov.pl/files/gfx/szczecin/pl/defaultstronaopisowa/1457/1/1/rocznik_szczecin_2023___mapa_1.pdf
- Inspiracja rozwojem: ranking rekomendacji mieszkańców Otodom/ING https://www.ing.pl/_fileserver/item/1126416 oraz zestawienie median cen transakcyjnych mScanner https://mscanner.pl/blog/ceny-mieszkan-szczecin .
- Wymagania poziomów, stawki 1–6 puszek/min i kurs skupu 3–20 gr w walucie gry są fikcyjnym balansem, nie pomiarami odpadów, statusem społeczności ani prawdziwymi cenami skupu.
- Wybierz dostępne osiedle, czas 1–720 min. Serwer zapisuje start i koniec, nagrodę i osiedle w PostgreSQL. Zamknięcie strony nic nie przerywa; odbiór wymaga zakończenia czasu. Przerwanie nie daje nagrody. Tylko jedna sesja zbierania jednocześnie.
- Kurs jest wspólny dla graczy i przeliczany co 5 minut; zapis gotówki uwzględnia grosze. Historyczna inspiracja: https://www.elektroda.pl/rtvforum/topic1301983.html (dyskusja z 2009 r.) oraz https://komputery.spryciarze.pl/zobacz/jak-uzywac-bota-do-menelgame (opis filmu o czasach zbierania). Puszki można sprzedać pojedynczo lub wszystkie przez skup. Serwer blokuje przedwczesny i podwójny odbiór oraz sprzedaż ponad stan.
