-- Le cookie visiteur est un jeton aléatoire émis par le serveur, pas un identifiant choisi par le navigateur.

CREATE TABLE IF NOT EXISTS mia_guest_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mia_guest_tokens_user ON mia_guest_tokens (user_id);

ALTER TABLE mia_guest_tokens ENABLE ROW LEVEL SECURITY;
