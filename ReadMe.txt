Aluminium – lokal installasjon
===============================

Krav
----
- Node.js 22.13 eller nyere (databasen bruker Node sin innebygde SQLite,
  `node:sqlite`). Sjekk versjonen med `node -v`.
- Ingen database må installeres. Alt lagres i filen `database/aluminium.db`.

Første oppsett på en PC
-----------------------
1. Åpne PowerShell i prosjektmappen og kjør:

   `Copy-Item .env.example .env`

   Legg inn `GEMINI_API_KEY` i `.env` hvis AI-assistenten skal virke. Ikke del
   `.env` eller legg den i versjonskontroll.

2. Installer serveren:

   `npm install`

3. Bygg de tre React-appene. Gjør dette én gang, og på nytt hver gang koden i
   den aktuelle mappen endres:

   `cd frontend/forside`     `npm install`  `npm run build`
   `cd ../prosjektA`         `npm install`  `npm run build`
   `cd ../prosjektB`         `npm install`  `npm run build`
   `cd ../..`

   Uten bygget er den aktuelle siden blank. Prosjekt D er vanlig HTML/JS og
   trenger ikke bygges.

4. Start serveren fra prosjektmappen:

   `npm start`

5. Åpne `http://localhost:3000/` i nettleseren. Ikke åpne HTML-filene direkte
   eller bruk Live Server.

Database
--------
- `database/schema.sql` kjøres automatisk hver gang serveren starter. Den
  oppretter tabellene og legger inn eksempeldata (prosjekter, leiligheter,
  planløsninger) bare hvis de mangler. Du trenger ikke kjøre noe SQL selv.
- Databasefilen `database/aluminium.db` ligger bare på din PC og er ikke i git.
  Hver PC får sin egen database. Registrer brukere på nytt på en ny PC.
- Eksempeldata som allerede ligger i databasen overskrives ikke når
  `schema.sql` endres. For å starte på nytt med dataene i `schema.sql`: stopp
  serveren og slett `database/aluminium.db` (og `.db-wal`/`.db-shm` hvis de
  finnes). Da forsvinner også registrerte brukere.
- Boligønsker til innloggede brukere lagres i tabellene `wishes` (ett ønske per
  rad, med rekkefølge) og `wish_lists` (finnes bare når ønskene er bekreftet).
  Man må være innlogget for å legge til boligønsker. Uten innlogging er knappen
  grå og låst, med forklaring ved hover.
- Vil du se eller endre innholdet, åpne `aluminium.db` i «DB Browser for
  SQLite» eller VS Code-utvidelsen «SQLite Viewer». Stopp serveren først hvis du
  skal endre.
- Bruk en annen fil med `DB_FILE=...` i `.env`.

Design
------
Alle sidene bruker forsidens uttrykk: mørk marineblå bakgrunn, Manrope-font,
himmelblå pillknapper og avrundede hvite kort. Det felles temaet ligger i
`frontend/shared/shared.css`. Prosjektene A, B og C har egne store stilark, så
temaet overstyrer det mest synlige derfra (knapper, kort, faner). Bruk de
`--ab-*` fargene i `shared.css` for nye sider.

Min side
--------
Innloggede kunder har en «Min side»-knapp på forsiden og alle prosjektsidene.
`/min-side` viser profilen og boligønskene de har lagt inn (og om de er sendt).
Admin sendes til dashbordet i stedet.

Admin
-----
- Admin kan ikke opprettes på nettsiden. Registrer brukeren som vanlig, og kjør
  deretter på maskinen der databasen ligger:

  `npm run make-admin -- epost@eksempel.no`

  Brukeren må logge inn på nytt. Admin sendes da til `/admin` i stedet for
  forsiden.
- `/admin` (dashbord) viser registrerte kunder. `/admin/varsler` viser kunder som
  har bekreftet og sendt boligønskene sine, med «Marker som lest».
- `/admin/brukere` lar admin legge til kunder og slette kunder. Sletting fjerner
  også kundens boligønsker og logger dem ut med en gang. Admin-brukere kan ikke
  slettes eller opprettes derfra (bruk `npm run make-admin`).
- Tilgangen sjekkes på serveren for hver forespørsel, og rollen leses fra
  databasen (tabellen `roles`). Fjernes rollen, mister brukeren tilgangen med en
  gang.

Annet
-----
Appen lagrer passord som bcrypt-hasher og opprettelsestidspunkt for nye kontoer
(`users.created_at`). Dette oppsettet er for lokal utvikling, ikke for en
offentlig produksjonsserver.
