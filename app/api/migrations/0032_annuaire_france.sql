-- Base France : toutes les structures équestres de France, pour la prospection par e-mail (admin › Base France).
-- Sources publiques, chacune notée sur la ligne :
--   1. annuaire officiel FFE « Trouver un club » (ffe.com/trouver-un-club) : nom, adresse, téléphones, site web.
--      La FFE ne publie pas les e-mails (seulement un formulaire de contact) : on garde le lien du formulaire.
--   2. OpenStreetMap (© les contributeurs d'OpenStreetMap, licence ODbL) : e-mails et sites saisis par la communauté.
--   3. le site web public du club (accueil, page contact, mentions légales), en respectant son robots.txt.
-- Aucune donnée n'est dans le dépôt (public) : tout est relevé par le Worker et reste dans D1.

CREATE TABLE annuaire (
  id TEXT PRIMARY KEY,                    -- ffe<numéro public> ou osm<n|w|r><id>
  origin TEXT NOT NULL,                   -- ffe | osm
  name TEXT NOT NULL,
  ffe_number TEXT,
  ffe_status TEXT,                        -- CLAG | CLAF | ORAG | ORAF | EC …
  labels TEXT,                            -- labels FFE séparés par |
  address TEXT,
  postcode TEXT,
  city TEXT,
  dep TEXT,
  region TEXT,
  lat REAL,
  lng REAL,
  phone TEXT,
  phone2 TEXT,
  website TEXT,
  site_host TEXT,                         -- domaine du site, sans www (fusion avec OpenStreetMap)
  ffe_contact_url TEXT,                   -- formulaire de contact FFE (pas d'adresse publiée)
  email TEXT,                             -- meilleure adresse trouvée
  email_source TEXT,                      -- page exacte où elle a été lue, ou « OpenStreetMap … »
  email_origin TEXT,                      -- site | osm
  emails_other TEXT,                      -- autres adresses trouvées, séparées par |
  crawl_status TEXT,                      -- todo | en_cours | ok | aucun | robots | erreur | sans_site | reseau_social | site_ffe (mini-site FFE, pas d'e-mail publié)
  crawl_note TEXT,
  crawl_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_annuaire_crawl ON annuaire(crawl_status);
CREATE INDEX idx_annuaire_lat ON annuaire(lat);
CREATE INDEX idx_annuaire_host ON annuaire(site_host);

-- Points de relevé : cercles de l'annuaire FFE et tuiles OpenStreetMap.
CREATE TABLE annuaire_points (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,                     -- ffe | osm
  lat REAL NOT NULL,                      -- ffe : centre ; osm : sud
  lng REAL NOT NULL,                      -- ffe : centre ; osm : ouest
  size REAL NOT NULL,                     -- ffe : pas de la grille (°) ; osm : côté de la tuile (°)
  status TEXT NOT NULL DEFAULT 'todo',    -- todo | ok | erreur
  found INTEGER,
  note TEXT,
  done_at TEXT
);
CREATE INDEX idx_annuaire_points ON annuaire_points(status, kind);

-- Fiches OpenStreetMap ayant un e-mail ou un site, avant fusion avec l'annuaire FFE.
CREATE TABLE annuaire_osm (
  id TEXT PRIMARY KEY,                    -- n123, w456, r789
  name TEXT,
  lat REAL,
  lng REAL,
  email TEXT,
  website TEXT,
  site_host TEXT,
  phone TEXT,
  city TEXT,
  postcode TEXT,
  merged_into TEXT
);

-- Désinscriptions : jamais réécrire à ces adresses, quelle que soit la source.
CREATE TABLE annuaire_optout (
  email TEXT PRIMARY KEY,
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  reason TEXT
);
