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

Chatten trenger en Gemini API-nøkkel. Uten den virker alt annet, men chatten svarer «AI-assistenten er ikke satt opp». (Dette er gratis for enkel versjonen)

1. Kopier `.env.example` til `.env` (`cp .env.example .env`, eller `Copy-Item .env.example .env` i PowerShell).
2. Skriv nøkkelen etter `GEMINI_API_KEY=` i `.env`.
3. Start serveren på nytt. Del aldri `.env` (den er ikke i git).

---

## 2. Admin-innlogging

En admin opprettes **automatisk** første gang serveren starter (finnes den fra før, hoppes det over):

| E-post          | Passord   |
| --------------- | --------- |
| `admin@test.no` | `test123` |

Gå til **/login**. Admin sendes rett til dashbordet (`/admin`). Kunder kan registrere seg på **/register**, velge boliger de ønsker, og admin ser status på ønskene i dashbordet.

- Flere admin? Registrer brukeren på **/register**, og kjør `npm run make-admin -- epost@eksempel.no`. Admin kan ikke opprettes fra nettsiden.

---

## 3. Hvem kan gjøre hva

|                                                                     |      Gjest      | Kunde | Admin |
| ------------------------------------------------------------------- | :-------------: | :---: | :---: |
| Se forsiden, søke og se prosjekt A–D                                |       ✅        |  ✅   |  ✅   |
| Bruke AI-chatten                                                    |       ✅        |  ✅   |  ✅   |
| **Meld interesse** for et prosjekt                                  |       ✅        |  ✅   |   –   |
| Registrere seg og logge inn                                         |       ✅        |   –   |   –   |
| Legge til boligønsker                                               | 🔒 må logge inn |  ✅   |   –   |
| Prioritere, fjerne og **bekrefte (sende)** ønsker                   |        –        |  ✅   |   –   |
| **Min side** (profil og sendte ønsker)                              |        –        |  ✅   |   –   |
| **Dashbord:** kunder, og antall interesserte per prosjekt           |        –        |   –   |  ✅   |
| **Brukere:** legge til og slette kunder                             |        –        |   –   |  ✅   |
| **Varsler:** interessemeldinger og sendte ønsker, «marker som lest» |        –        |   –   |  ✅   |

---

## 4. Slik fungerer det

1. **Forsiden:** velg et prosjekt (A–D) eller søk, og trykk «Se prosjekt».
2. **Prosjektsiden:** filtrer leiligheter, se plantegning, 3D-modell, sol/utsikt og pris. Logget inn kunde trykker **«Legg til boligønske»**.
3. **«Mine boligønsker»** (knapp øverst): sorter med ↑ ↓, fjern, og trykk **«Bekreft boligønskene»**. Listen er da _sendt_ og låst («Start på nytt» åpner den igjen).
4. **Admin** får et varsel («Ny») under `/admin/varsler`. **Kunden** ser status på **Min side**.

Boligønskene lagres i databasen, knyttet til brukeren som er logget inn.

### Telefonnummer ved registrering

**Telefonnummer er påkrevd** når man registrerer seg (og når admin legger inn en bruker). Admin ser det i kundelisten, og kunden ser det på Min side.

### Meld interesse

Under hvert prosjekt på forsiden er en **«Meld interesse»**-knapp:

- **Innlogget kunde:** ingen popup. Navn, e-post og telefon hentes fra kontoen og sendes til admin med en gang, og en kort bekreftelse vises øverst på siden.
- **Gjest (ikke innlogget):** en popup med prosjektinfo (navn, sted, antall boliger, status og pris) og et skjema med **fullt navn, e-post og telefonnummer**.

**Admin** kan verken melde interesse eller legge til boligønsker: «Meld interesse»-knappene vises ikke for admin, «Legg til boligønske» er grå og låst, og serveren avviser det også.

Felles for alle:

- Samme e-post kan bare melde interesse én gang per prosjekt.
- Admin får et varsel («Ny») med kontaktinfoen under `/admin/varsler`, og ser **antall interesserte per prosjekt** på dashbordet.
- Skjemaet har hastighetsgrense mot spam (standard 20 per time per IP, kan endres med `INTEREST_RATE_LIMIT` i `.env`).
- Interessemeldingene inneholder personopplysninger (navn, e-post, telefon) og lagres i tabellen `interests`. Databasen er ikke i git.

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

**Prosjektene på forsiden** («Velg prosjekt») leses fra tabellen `projects` i databasen: navn, sted, status, farger, pris, antall boliger og adressen til prosjektets egen side (`pagePath`). Pris og antall boliger regnes ut fra prosjektets leiligheter når de ligger i `apartments` (nå bare prosjekt D). Endre dem i databasen, ikke i koden.

---

## 6. Kommandoer

| Kommando                      | Gjør                                                               |
| ----------------------------- | ------------------------------------------------------------------ |
| `npm run setup`               | Installerer og bygger alt (første gang)                            |
| `npm start`                   | Starter serveren på http://localhost:3000                          |
| `npm run make-admin -- epost` | Gjør en registrert bruker til admin (i tillegg til standard-admin) |
| `npm run build:apps`          | Bygger forside og prosjekt A, B, C på nytt                         |

---

> Dette er satt opp for lokal utvikling, ikke for en offentlig server. Hver PC har sin egen database.
