# Gmail na darmowym Renderze (Google Apps Script)

Wysyłka działa przez HTTPS, bez SMTP i hasła do Gmail. Skrypt jest uruchamiany na koncie Google właściciela, a uprawnienie MailApp pozwala wysyłać e-maile, ale nie odczytywać skrzynki. Ma ustalony temat i link wyłącznie do Menel Game, sprawdza sekret i token; nie jest ogólną usługą wysyłania e-maili. Limit samego skryptu: 80 adresatów dziennie (Google może mieć niższy pozostały limit).

1. Otwórz https://script.google.com/ i utwórz nowy projekt. Wklej cały kod z `Code.gs`.
2. Z listy funkcji wybierz `setupOnce` i kliknij Uruchom. Zatwierdź uprawnienie wysyłania maili na swoim koncie. Funkcja NIE wysyła żadnego maila.
3. W ustawieniach projektu (koło zębate), w sekcji właściwości skryptu, odczytaj `MG_MAIL_SECRET`. Nie udostępniaj tej wartości i nie wpisuj jej w czacie. Jeśli nie widzisz właściwości, odśwież ustawienia.
4. Wybierz Wdróż → Nowe wdrożenie → Aplikacja internetowa. Uruchom jako: Ja. Dostęp: Każdy (w tym bez zalogowania). Wdróż i skopiuj URL zakończony `/exec`. Publiczny URL sam nie daje możliwości wysyłki, ponieważ funkcja wymaga sekretu, nie obsługuje dowolnego tematu/treści, a link zawsze wskazuje grę.
5. Otwórz https://dashboard.render.com/web/srv-dcirmoeq1p3s73coj76g/env i dodaj nowe zmienne środowiskowe, nie kasując istniejących:

| Nazwa | Wartość |
| --- | --- |
| MAIL_PROVIDER | google-script |
| GOOGLE_MAIL_URL | URL aplikacji internetowej skopiowany z Google |
| GOOGLE_MAIL_SECRET | wartość MG_MAIL_SECRET z właściwości skryptu |
| APP_PUBLIC_URL | https://menel-game-reborn.onrender.com |

6. Zapisz zmienne i poczekaj na wdrożenie. Zarejestruj konto testowe na swoim adresie. Sprawdź również spam. Otwórz link, potwierdź hasło i zaloguj się.

Jeśli masz konto Google Workspace, administrator może blokować aplikacje publiczne lub wysyłanie wiadomości. W takim wypadku trzeba użyć innego dostawcy poczty. Aby wycofać dostęp, usuń wdrożenie skryptu albo zmień sekret i również zaktualizuj go w Render.
