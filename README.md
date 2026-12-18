# Menel Game Reborn 0.3.0

Niezależna, retro przeglądarkowa gra społecznościowa. Wersja testowa.

## Uruchomienie
- Node.js 20+
- PostgreSQL
- `npm install`
- ustaw `DATABASE_URL` oraz `SESSION_SECRET` (min. 32 znaki)
- `npm start`

## Funkcje
- rejestracja/logowanie z bcrypt i trwałymi sesjami w PostgreSQL
- wspólna ekonomia, puszki, żebranie, granie na ulicy, XP i ranking
- sklep i ekwipunek
- bandy do 10 osób

## Wdrożenie
Render: build `npm install`, start `npm start`, health check `/healthz`.
Ustaw zmienne `DATABASE_URL` i `SESSION_SECRET`. Dla prywatnego adresu PostgreSQL Render użyj połączenia wewnętrznego w tym samym regionie.
