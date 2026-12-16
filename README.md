# Bolig.Velgerne

En boligvelger for nye boligprosjekter. **Kunder** utforsker prosjektene, legger inn boligønsker og sender dem inn. **Admin** ser kundene og varsler om innsendte ønsker.

---

## 1. Kom i gang

**Du trenger:** [Node.js](https://nodejs.org) **22.13 eller nyere** (sjekk med `node -v`) og Git. Ingen database må installeres.

```bash
cd Smidigprosjekt
npm run setup      # installerer og bygger alt (1–3 minutter)
npm start
```

Åpne **http://localhost:3000** i nettleseren (ikke åpne HTML-filer direkte).

Databasen (`database/aluminium.db`) opprettes automatisk første gang serveren starter.

### Valgfritt: AI-chatten

Chatten trenger en Gemini API-nøkkel. Uten den virker alt annet, men chatten svarer «AI-assistenten er ikke satt opp».

1. Kopier `.env.example` til `.env` (`cp .env.example .env`, eller `Copy-Item .env.example .env` i PowerShell).
2. Skriv nøkkelen etter `GEMINI_API_KEY=` i `.env`.
3. Start serveren på nytt. Del aldri `.env` (den er ikke i git).

---

## 2. Lag en admin

Admin kan **ikke** opprettes fra nettsiden (av sikkerhetsgrunner). Slik gjør du det:

Logg inn ved å bruke Admin sin info for: admin@test.no og passord: test123

Man kan deretter registrere brukere og velge boliger som de ønsker. Admin vil kunne se status på disse ønskene i sin dashboard.

---

## 3. Hvem kan gjøre hva

|                                                   |      Gjest      | Kunde | Admin |
| ------------------------------------------------- | :-------------: | :---: | :---: |
| Se forsiden, søke og se prosjekt A–D              |       ✅        |  ✅   |  ✅   |
| Bruke AI-chatten                                  |       ✅        |  ✅   |  ✅   |
| Registrere seg og logge inn                       |       ✅        |   –   |   –   |
| Legge til boligønsker                             | 🔒 må logge inn |  ✅   |   –   |
| Prioritere, fjerne og **bekrefte (sende)** ønsker |        –        |  ✅   |   –   |
| **Min side** (profil og sendte ønsker)            |        –        |  ✅   |   –   |
| **Dashbord:** antall kunder, kundeliste med søk   |        –        |   –   |  ✅   |
| **Brukere:** legge til og slette kunder           |        –        |   –   |  ✅   |
| **Varsler:** se sendte ønsker, «marker som lest»  |        –        |   –   |  ✅   |

---

## 4. Slik fungerer det

1. **Forsiden:** velg et prosjekt (A–D) eller søk, og trykk «Se prosjekt».
2. **Prosjektsiden:** filtrer leiligheter, se plantegning, 3D-modell, sol/utsikt og pris. Logget inn kunde trykker **«Legg til boligønske»**.
3. **«Mine boligønsker»** (knapp øverst): sorter med ↑ ↓, fjern, og trykk **«Bekreft boligønskene»**. Listen er da _sendt_ og låst («Start på nytt» åpner den igjen).
4. **Admin** får et varsel («Ny») under `/admin/varsler`. **Kunden** ser status på **Min side**.

Boligønskene lagres i databasen, knyttet til brukeren som er logget inn.

### Adresser

| Adresse                                             | Hva                               |
| --------------------------------------------------- | --------------------------------- |
| `/`                                                 | Forsiden                          |
| `/prosjektA` `/prosjektB` `/prosjektC` `/prosjektD` | Prosjektsidene                    |
| `/login.html` · `/register.html`                    | Innlogging og registrering        |
| `/min-side`                                         | Kundens profil og ønsker          |
| `/admin` · `/admin/brukere` · `/admin/varsler`      | Admin: dashbord, brukere, varsler |

---

## 5. Prosjektet

**Teknologi:** Node.js + Express + SQLite (innebygd i Node) · React/Vite (forside og prosjekt A, B, C) · vanlig HTML/JS (prosjekt D, admin, Min side).

```
back-end/     Server, API, innlogging, admin, ønsker
database/     schema.sql (kjøres automatisk) og selve databasen (ikke i git)
frontend/
  forside/    Forsiden (React)           prosjektA/B/C  Prosjektsider (React)
  prosjektD/  Prosjekt D (vanlig JS)     admin/  min-side/  Admin og Min side
  shared/     Felles tema (shared.css) og toppmeny/ønskeliste (shared.js)
```

Design og farger ligger i `frontend/shared/shared.css`.

---

## 6. Kommandoer

| Kommando                      | Gjør                                       |
| ----------------------------- | ------------------------------------------ |
| `npm run setup`               | Installerer og bygger alt (første gang)    |
| `npm start`                   | Starter serveren på http://localhost:3000  |
| `npm run make-admin -- epost` | Gjør en registrert bruker til admin        |
| `npm run build:apps`          | Bygger forside og prosjekt A, B, C på nytt |

**Endrer du kode:** i `back-end/` → start serveren på nytt. I forside eller prosjekt A, B, C → `npm run build:apps`, deretter Ctrl+F5. Prosjekt D, admin, Min side og shared → bare Ctrl+F5.

---

## 7. Feilsøking

| Problem                                 | Løsning                                                                                                          |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `Cannot find module …`                  | Kjør `npm run setup`                                                                                             |
| Feil om `node:sqlite` eller gammel Node | Oppdater Node til 22.13 eller nyere                                                                              |
| Blank side på `/` eller et prosjekt     | Bygget mangler: `npm run build:apps`                                                                             |
| `EADDRINUSE` / port 3000 er opptatt     | Stopp den andre serveren, eller sett `PORT=3001` i `.env`                                                        |
| «AI-assistenten er ikke satt opp»       | Legg inn `GEMINI_API_KEY` i `.env` og start på nytt                                                              |
| Endringer vises ikke                    | Start serveren på nytt (backend) eller Ctrl+F5 (frontend)                                                        |
| Vil starte helt på nytt                 | Stopp serveren og slett `database/aluminium.db` (og `.db-wal`/`.db-shm`). **Alle brukere og ønsker forsvinner.** |

> Dette er satt opp for lokal utvikling, ikke for en offentlig server. Hver PC har sin egen database.
