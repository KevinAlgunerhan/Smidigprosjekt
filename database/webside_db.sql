CREATE DATABASE IF NOT EXISTS website_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE website_db;

CREATE TABLE IF NOT EXISTS users (
    authUid VARCHAR(255) NOT NULL UNIQUE,
    id CHAR(36) NOT NULL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    phoneNumber VARCHAR(30),
    address VARCHAR(255),
    password_hash VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS addresses (
    street VARCHAR(255) NOT NULL,
    id CHAR(36) NOT NULL PRIMARY KEY,
    userId CHAR(36) NOT NULL,
    zipCode VARCHAR(20) NOT NULL,
    city VARCHAR(100) NOT NULL,
    country VARCHAR(100),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS roles (
    roleName VARCHAR(50) NOT NULL,
    id CHAR(36) NOT NULL PRIMARY KEY,
    userId CHAR(36) NOT NULL,
    UNIQUE (userId, roleName),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
    actionType VARCHAR(100) NOT NULL,
    id CHAR(36) NOT NULL PRIMARY KEY,
    userId CHAR(36) NOT NULL,
    `timestamp` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
    id VARCHAR(10) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    place VARCHAR(100) NOT NULL,
    homes INT UNSIGNED NOT NULL,
    priceFrom INT UNSIGNED NOT NULL,
    status VARCHAR(100) NOT NULL,
    wallColor CHAR(7) NOT NULL,
    roofColor CHAR(7) NOT NULL,
    sortOrder INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO projects (id, name, place, homes, priceFrom, status, wallColor, roofColor, sortOrder) VALUES
    ('A', 'Amez',    'Oslo', 40, 10, 'Kommer snart',   '#fde68a', '#7c2d12', 1),
    ('B', 'Laibah',  'Oslo', 24, 10, 'Salgsstart nå',  '#f4efe6', '#c2410c', 2),
    ('C', 'Sabrina', 'Oslo', 12, 10, 'Få igjen',       '#dbeafe', '#1e3a8a', 3),
    ('D', 'Danish',  'Oslo', 18, 10, 'Salgsstart nå',  '#d1fae5', '#065f46', 4);

CREATE TABLE IF NOT EXISTS apartments (
    id VARCHAR(20) NOT NULL PRIMARY KEY,
    projectId VARCHAR(10) NOT NULL,
    floorNumber TINYINT UNSIGNED NOT NULL,
    slot TINYINT UNSIGNED NOT NULL COMMENT '0 = left, 1 = right on the facade',
    rooms TINYINT UNSIGNED NOT NULL,
    areaM2 SMALLINT UNSIGNED NOT NULL,
    price INT UNSIGNED NOT NULL,
    marketValue INT UNSIGNED NOT NULL,
    facing VARCHAR(10) NOT NULL,
    sunLabel VARCHAR(50) NOT NULL,
    viewLabel VARCHAR(100) NOT NULL,
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO apartments (id, projectId, floorNumber, slot, rooms, areaM2, price, marketValue, facing, sunLabel, viewLabel) VALUES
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

-- Floor plans are shared by every apartment with the same room count.
-- Coordinates use a 200 x 160 grid.
CREATE TABLE IF NOT EXISTS floor_plan_rooms (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    rooms TINYINT UNSIGNED NOT NULL,
    sortOrder TINYINT UNSIGNED NOT NULL,
    label VARCHAR(50) NOT NULL,
    x SMALLINT UNSIGNED NOT NULL,
    y SMALLINT UNSIGNED NOT NULL,
    width SMALLINT UNSIGNED NOT NULL,
    height SMALLINT UNSIGNED NOT NULL,
    isBalcony BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (rooms, sortOrder)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO floor_plan_rooms (rooms, sortOrder, label, x, y, width, height, isBalcony) VALUES
    (2, 1, 'Sov',          0,   0,  90, 70, FALSE),
    (2, 2, 'Bad',          90,  0,  55, 70, FALSE),
    (2, 3, 'Entré',        145, 0,  55, 70, FALSE),
    (2, 4, 'Stue/kjøkken', 0,   70, 200, 70, FALSE),
    (2, 5, 'Balkong',      20,  140, 110, 20, TRUE),
    (3, 1, 'Sov',          0,   0,  70, 65, FALSE),
    (3, 2, 'Sov',          70,  0,  70, 65, FALSE),
    (3, 3, 'Bad',          140, 0,  60, 35, FALSE),
    (3, 4, 'Entré',        140, 35, 60, 30, FALSE),
    (3, 5, 'Stue/kjøkken', 0,   65, 200, 75, FALSE),
    (3, 6, 'Balkong',      20,  140, 110, 20, TRUE),
    (4, 1, 'Sov',          0,   0,  66, 65, FALSE),
    (4, 2, 'Sov',          66,  0,  66, 65, FALSE),
    (4, 3, 'Sov',          132, 0,  68, 65, FALSE),
    (4, 4, 'Entré',        0,   65, 50, 40, FALSE),
    (4, 5, 'Bad',          50,  65, 60, 40, FALSE),
    (4, 6, 'Kjøkken',      0,   105, 110, 35, FALSE),
    (4, 7, 'Stue',         110, 65, 90, 75, FALSE),
    (4, 8, 'Balkong',      120, 140, 70, 20, TRUE);

CREATE TABLE IF NOT EXISTS project_amenities (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    projectId VARCHAR(10) NOT NULL,
    sortOrder TINYINT UNSIGNED NOT NULL,
    label VARCHAR(100) NOT NULL,
    UNIQUE (projectId, sortOrder),
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO project_amenities (projectId, sortOrder, label) VALUES
    ('D', 1, 'Barnehage 300 m'),
    ('D', 2, 'Matbutikk 250 m'),
    ('D', 3, 'Buss/trikk 4 min'),
    ('D', 4, 'Marka 12 min'),
    ('D', 5, 'Fjorden 15 min');

CREATE TABLE IF NOT EXISTS settings (
    theme VARCHAR(20) NOT NULL DEFAULT 'light',
    id CHAR(36) NOT NULL PRIMARY KEY,
    userId CHAR(36) NOT NULL UNIQUE,
    notificationsEnabled BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;