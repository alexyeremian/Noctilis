-- Un mot de passe n'ouvre un compte qu'après le lien de confirmation.
-- Les comptes déjà créés restent utilisables.

ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

UPDATE users
SET email_verified_at = created_at
WHERE email_verified_at IS NULL;

CREATE TABLE IF NOT EXISTS pending_signups (
  email TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('consumer', 'provider')),
  password_hash TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE pending_signups ENABLE ROW LEVEL SECURITY;
