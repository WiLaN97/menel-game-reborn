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
