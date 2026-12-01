-- Notifications sur le téléphone (Web Push standard, VAPID) et rappels programmés.
-- Un abonnement = un appareil (navigateur ou appli installée) d'une personne. L'adresse (endpoint) est unique :
-- si un autre compte s'abonne depuis le même appareil, l'abonnement change de propriétaire.
CREATE TABLE push_subscriptions (
  id TEXT PRIMARY KEY,
  club_id TEXT REFERENCES clubs(id) ON DELETE SET NULL,   -- club courant au moment de l'abonnement (information)
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  ua TEXT,                                                -- appareil lisible (« iPhone », « Android · Chrome »)
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_ok_at TEXT,
  fail_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_push_subs_user ON push_subscriptions(user_id);

-- Rappels : envoyés par la tâche planifiée de chaque minute quand fire_at (UTC) est passé.
-- status : pending | sending | sent | no_device | failed | expired | cancelled
CREATE TABLE reminders (
  id TEXT PRIMARY KEY,
  club_id TEXT NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- la personne qui reçoit le rappel
  created_by TEXT,
  title TEXT NOT NULL,
  body TEXT,
  url TEXT,                                               -- écran à ouvrir au toucher (ex. /#emp-jour)
  fire_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  source_id TEXT,                                         -- fiche d'origine (tâche t12, soin…), pour remplacer ou annuler
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_at TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_reminders_due ON reminders(status, fire_at);
CREATE INDEX idx_reminders_club ON reminders(club_id, user_id, fire_at);
CREATE INDEX idx_reminders_source ON reminders(club_id, source_id);
