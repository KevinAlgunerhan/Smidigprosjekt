Aluminium – lokal installasjon
===============================

Krav
----
- Node.js 18 eller nyere
- MySQL Server eller XAMPP med MySQL/MariaDB

Første oppsett på en PC
-----------------------
1. Installer og start MySQL.
2. Åpne `database/Aluminium26.sql` i MySQL Workbench eller phpMyAdmin og kjør
   hele filen. Den oppretter databasen `website_db` og tabellene som appen bruker.
   Filen kan kjøres på nytt; den oppretter ikke tabeller som allerede finnes
   og sletter ikke data.
   Hvis `website_db` allerede finnes fra en tidligere versjon, kjør også
   `database/add-user-created-at.sql` én gang for å legge til opprettelsestid.
   Eksisterende brukere får ukjent opprettelsestid; nye registreringer lagres
   med tidspunkt automatisk.
3. Åpne PowerShell i prosjektmappen og kjør:

   `Copy-Item .env.example .env`

4. Rediger `.env` med MySQL-brukeren og passordet som er satt opp på denne PC-en.
   `.env.example` viser standardoppsett for lokal MySQL. Ikke del `.env` eller
   legg den i versjonskontroll.
5. Kjør følgende i prosjektmappen (serveren):

   `npm install`

6. Bygg forsiden (React/Vite). Dette må gjøres én gang, og på nytt hver gang
   koden i `frontend/forside` endres:

   `cd frontend/forside`
   `npm install`
   `npm run build`
   `cd ../..`

   Uten dette steget er forsiden på `http://localhost:3000/` blank.

7. Start serveren fra prosjektmappen:

   `npm start`

8. Åpne `http://localhost:3000/` i nettleseren. Ikke åpne HTML-filen direkte
   eller bruk Live Server.

På en annen lokal PC
--------------------
Kopier prosjektmappen til den andre PC-en og følg «Første oppsett» der også.
Hver PC får sin egen lokale database. SQL-filen inneholder bare databasestruktur,
ikke registrerte brukere eller andre data. Registrer brukere på nytt på den nye
PC-en, eller eksporter/importer en databasebackup dersom dataene skal flyttes.

Appen lagrer passord som bcrypt-hasher og opprettelsestidspunkt for nye kontoer
i `users`-tabellen (`users.created_at`). Tidligere kontoer har ingen kjent dato
fordi tidspunktet ikke ble lagret før. Dette oppsettet er for lokal utvikling,
ikke for en offentlig produksjonsserver.





