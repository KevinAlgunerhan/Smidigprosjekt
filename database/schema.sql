-- SQLite-skjema for Aluminium. Kjøres automatisk av serveren ved oppstart
-- (back-end/database.js), så filen må kunne kjøres om igjen uten å slette data:
-- CREATE ... IF NOT EXISTS og INSERT OR IGNORE.
--
-- Eksempeldata (prosjekter, leiligheter ...) legges bare inn hvis raden ikke
-- finnes fra før. Endringer her påvirker derfor ikke en eksisterende database.
-- Slett database/aluminium.db for å starte på nytt med dataene under.

CREATE TABLE IF NOT EXISTS users (
    authUid TEXT NOT NULL UNIQUE,
    id TEXT NOT NULL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL,
    phoneNumber TEXT,
    address TEXT,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addresses (
    street TEXT NOT NULL,
    id TEXT NOT NULL PRIMARY KEY,
    userId TEXT NOT NULL,
    zipCode TEXT NOT NULL,
    city TEXT NOT NULL,
    country TEXT,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS roles (
    roleName TEXT NOT NULL,
    id TEXT NOT NULL PRIMARY KEY,
    userId TEXT NOT NULL,
    UNIQUE (userId, roleName),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_logs (
    actionType TEXT NOT NULL,
    id TEXT NOT NULL PRIMARY KEY,
    userId TEXT NOT NULL,
    "timestamp" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
    theme TEXT NOT NULL DEFAULT 'light',
    id TEXT NOT NULL PRIMARY KEY,
    userId TEXT NOT NULL UNIQUE,
    notificationsEnabled INTEGER NOT NULL DEFAULT 1 CHECK (notificationsEnabled IN (0, 1)),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

-- priceFrom og homes gjelder prosjekter uten leiligheter i `apartments`. Finnes det
-- leiligheter, brukes laveste pris og antallet blant dem i stedet (se back-end/projects.js).
CREATE TABLE IF NOT EXISTS projects (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    place TEXT NOT NULL,
    homes INTEGER NOT NULL CHECK (homes >= 0),
    priceFrom INTEGER NOT NULL CHECK (priceFrom >= 0),
    status TEXT NOT NULL,
    wallColor TEXT NOT NULL,
    roofColor TEXT NOT NULL,
    sortOrder INTEGER NOT NULL DEFAULT 0,
    pagePath TEXT  -- adressen til prosjektets egen side, f.eks. /prosjektA (NULL = ingen side ennå)
);

INSERT OR IGNORE INTO projects (id, name, place, homes, priceFrom, status, wallColor, roofColor, sortOrder, pagePath) VALUES
    ('A', 'Prosjekt A', 'Oslo', 9,  5000000, 'Kommer snart',   '#fde68a', '#7c2d12', 1, '/prosjektA'),
    ('B', 'Prosjekt B', 'Oslo', 15, 5000000, 'Salgsstart nå',  '#f4efe6', '#c2410c', 2, '/prosjektB'),
    ('C', 'Prosjekt C', 'Oslo', 12, 5000000, 'Få igjen',       '#dbeafe', '#1e3a8a', 3, '/prosjektC'),
    ('D', 'Prosjekt D', 'Oslo', 10, 2900000, 'Salgsstart nå',  '#d1fae5', '#065f46', 4, '/prosjektD');

-- Databaser som ble laget før pagePath fantes: fyll inn adressene til de fire sidene.
UPDATE projects SET pagePath = '/prosjekt' || id
 WHERE pagePath IS NULL AND id IN ('A', 'B', 'C', 'D');

-- Gamle databaser hadde plassholdere for antall boliger. Rettes bare hvis tallet
-- ikke er endret siden (manuelle endringer overskrives aldri).
UPDATE projects SET homes = 9  WHERE id = 'A' AND homes = 40;
UPDATE projects SET homes = 15 WHERE id = 'B' AND homes = 24;
UPDATE projects SET homes = 10 WHERE id = 'D' AND homes = 18;

CREATE TABLE IF NOT EXISTS apartments (
    id TEXT NOT NULL PRIMARY KEY,
    projectId TEXT NOT NULL,
    floorNumber INTEGER NOT NULL,
    slot INTEGER NOT NULL CHECK (slot IN (0, 1)),  -- 0 = venstre, 1 = høyre i fasaden
    rooms INTEGER NOT NULL,
    areaM2 INTEGER NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    marketValue INTEGER NOT NULL CHECK (marketValue >= 0),
    facing TEXT NOT NULL,
    sunLabel TEXT NOT NULL,
    viewLabel TEXT NOT NULL,
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

INSERT OR IGNORE INTO apartments (id, projectId, floorNumber, slot, rooms, areaM2, price, marketValue, facing, sunLabel, viewLabel) VALUES
    ('D101', 'D', 1, 0, 2, 38, 2900000, 3150000, 'Øst',  'Morgensol',      'Skog og åser'),
    ('D102', 'D', 1, 1, 2, 42, 3100000, 3350000, 'Vest', 'Kveldssol',      'Fjord og by'),
    ('D201', 'D', 2, 0, 2, 40, 3200000, 3450000, 'Øst',  'Morgensol',      'Skog og åser'),
    ('D202', 'D', 2, 1, 3, 58, 4000000, 4350000, 'Vest', 'Kveldssol',      'Fjord og by'),
    ('D301', 'D', 3, 0, 3, 60, 4300000, 4650000, 'Øst',  'Morgensol',      'Skog og åser'),
    ('D302', 'D', 3, 1, 2, 44, 3600000, 3900000, 'Vest', 'Kveldssol',      'Fjord og by'),
    ('D401', 'D', 4, 0, 3, 62, 4600000, 5000000, 'Øst',  'Morgensol',      'Skog og åser'),
    ('D402', 'D', 4, 1, 3, 61, 4600000, 4950000, 'Vest', 'Kveldssol',      'Fjord og by'),
    ('D501', 'D', 5, 0, 3, 64, 5000000, 5450000, 'Sør',  'Sol hele dagen', 'Fjord, by og åser'),
    ('D502', 'D', 5, 1, 4, 88, 6400000, 7000000, 'Sør',  'Sol hele dagen', 'Fjord, by og åser');

-- Planløsninger deles av alle leiligheter med samme antall rom.
-- Koordinatene bruker et rutenett på 200 x 160.
CREATE TABLE IF NOT EXISTS floor_plan_rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rooms INTEGER NOT NULL,
    sortOrder INTEGER NOT NULL,
    label TEXT NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    isBalcony INTEGER NOT NULL DEFAULT 0 CHECK (isBalcony IN (0, 1)),
    UNIQUE (rooms, sortOrder)
);

INSERT OR IGNORE INTO floor_plan_rooms (rooms, sortOrder, label, x, y, width, height, isBalcony) VALUES
    (2, 1, 'Sov',          0,   0,   90,  70, 0),
    (2, 2, 'Bad',          90,  0,   55,  70, 0),
    (2, 3, 'Entré',        145, 0,   55,  70, 0),
    (2, 4, 'Stue/kjøkken', 0,   70,  200, 70, 0),
    (2, 5, 'Balkong',      20,  140, 110, 20, 1),
    (3, 1, 'Sov',          0,   0,   70,  65, 0),
    (3, 2, 'Sov',          70,  0,   70,  65, 0),
    (3, 3, 'Bad',          140, 0,   60,  35, 0),
    (3, 4, 'Entré',        140, 35,  60,  30, 0),
    (3, 5, 'Stue/kjøkken', 0,   65,  200, 75, 0),
    (3, 6, 'Balkong',      20,  140, 110, 20, 1),
    (4, 1, 'Sov',          0,   0,   66,  65, 0),
    (4, 2, 'Sov',          66,  0,   66,  65, 0),
    (4, 3, 'Sov',          132, 0,   68,  65, 0),
    (4, 4, 'Entré',        0,   65,  50,  40, 0),
    (4, 5, 'Bad',          50,  65,  60,  40, 0),
    (4, 6, 'Kjøkken',      0,   105, 110, 35, 0),
    (4, 7, 'Stue',         110, 65,  90,  75, 0),
    (4, 8, 'Balkong',      120, 140, 70,  20, 1);

CREATE TABLE IF NOT EXISTS project_amenities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    projectId TEXT NOT NULL,
    sortOrder INTEGER NOT NULL,
    label TEXT NOT NULL,
    UNIQUE (projectId, sortOrder),
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

INSERT OR IGNORE INTO project_amenities (projectId, sortOrder, label) VALUES
    ('D', 1, 'Barnehage 300 m'),
    ('D', 2, 'Matbutikk 250 m'),
    ('D', 3, 'Buss/trikk 4 min'),
    ('D', 4, 'Marka 12 min'),
    ('D', 5, 'Fjorden 15 min');

-- Boligønsker per innlogget bruker (prioritert rekkefølge i `position`).
-- apartmentId har ingen fremmednøkkel: leilighetene i prosjekt A og B ligger
-- foreløpig i frontend-koden og ikke i `apartments`.
-- En admin-side kan senere lese disse tabellene direkte.
CREATE TABLE IF NOT EXISTS wishes (
    userId TEXT NOT NULL,
    projectId TEXT NOT NULL,
    apartmentId TEXT NOT NULL,
    position INTEGER NOT NULL,
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (userId, projectId, apartmentId),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

-- En rad finnes bare når brukeren har bekreftet ønskene sine.
CREATE TABLE IF NOT EXISTS wish_lists (
    userId TEXT NOT NULL PRIMARY KEY,
    confirmedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

-- Innloggingssesjoner. Ligger i databasen så brukere forblir innlogget når
-- serveren startes på nytt (se back-end/sessionStore.js).
CREATE TABLE IF NOT EXISTS sessions (
    sid TEXT NOT NULL PRIMARY KEY,
    data TEXT NOT NULL,
    expiresAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions (expiresAt);

-- Hemmeligheter generert første gang serveren starter (f.eks. nøkkelen som
-- signerer innloggingskapselen), hvis de ikke er satt i .env.
CREATE TABLE IF NOT EXISTS app_secrets (
    name TEXT NOT NULL PRIMARY KEY,
    value TEXT NOT NULL
);

-- Hvilke bekreftede ønskelister en admin har sett (varsler). Lagrer tidspunktet
-- som ble sett; bekrefter kunden på nytt etter «Start på nytt», blir varselet nytt igjen.
CREATE TABLE IF NOT EXISTS admin_seen (
    userId TEXT NOT NULL PRIMARY KEY,
    confirmedAt TEXT NOT NULL,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

-- «Meld interesse» fra forsiden. Krever ikke innlogging, så kontaktinfo lagres
-- her og ikke i users. Samme e-post kan bare melde interesse én gang per prosjekt
-- (ellers ville antallet interesserte blitt oppblåst). seenAt = når admin så varselet.
CREATE TABLE IF NOT EXISTS interests (
    id TEXT NOT NULL PRIMARY KEY,
    projectId TEXT NOT NULL,
    fullName TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE,
    phone TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    seenAt TEXT,
    UNIQUE (projectId, email),
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS interests_by_project ON interests (projectId);
