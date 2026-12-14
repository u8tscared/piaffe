-- Envoi de la prospection par e-mail aux structures de la Base France (admin › Base France › Envoi).
-- Rien ne part tant que la campagne n'est pas lancée à la main depuis l'admin.

CREATE TABLE prospection_campagne (
  id TEXT PRIMARY KEY,                    -- 'principale'
  etat TEXT NOT NULL DEFAULT 'brouillon', -- brouillon | active | pause
  from_name TEXT NOT NULL,
  from_address TEXT NOT NULL,
  reply_to TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,                     -- texte du 1er mail ; variables {nom} {ville}
  relance_subject TEXT NOT NULL,
  relance_body TEXT NOT NULL,
  started_at TEXT,                        -- 1er lancement : point de départ de la chauffe
  paused_reason TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- File d'envoi : une ligne par structure et par étape (1 = premier mail, 2 = relance).
CREATE TABLE prospection_envois (
  id TEXT PRIMARY KEY,                    -- pen_xxx
  annuaire_id TEXT NOT NULL,
  email TEXT NOT NULL,
  etape INTEGER NOT NULL,
  rang INTEGER NOT NULL,                  -- ordre d'envoi (Auvergne-Rhône-Alpes d'abord, adresses du site du club d'abord)
  statut TEXT NOT NULL DEFAULT 'a_envoyer', -- a_envoyer | envoye | erreur | ecarte
  provider_id TEXT,
  error TEXT,
  repondu_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  sent_at TEXT,
  UNIQUE (annuaire_id, etape)
);
CREATE INDEX idx_penvois_file ON prospection_envois(statut, etape, rang);
CREATE INDEX idx_penvois_email ON prospection_envois(email);
CREATE INDEX idx_penvois_sent ON prospection_envois(etape, sent_at);
