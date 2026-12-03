-- Secrets que le serveur fabrique lui-même (aucune saisie à la main dans Cloudflare) :
--   vapid_public / vapid_private : clés des notifications sur téléphone, créées au premier besoin ;
--   stripe_whsec_platform_<live|test> / stripe_whsec_connect_<live|test> : secrets de signature des
--   webhooks que l'appli crée elle-même dans Stripe dès qu'une clé Stripe est posée.
-- Une variable Cloudflare du même rôle reste prioritaire. Jamais renvoyé par une route.
CREATE TABLE server_secrets (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
