-- Comptes NOCTILIS : e-mail, sessions, profil (rôle + questionnaire).
-- La base applicative (DATABASE_URL / PGlite) n'a pas auth.users :
-- l'identité vit dans users, le profil métier dans profiles.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  google_sub TEXT UNIQUE,
  apple_sub TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('consumer', 'provider', 'client', 'enterprise', 'admin')),
  audience_kind TEXT CHECK (audience_kind IS NULL OR audience_kind IN ('particulier', 'entreprise')),
  usage_frequency TEXT CHECK (usage_frequency IS NULL OR usage_frequency IN ('une_fois', 'quelques_fois', 'regulierement')),
  org_size TEXT CHECK (org_size IS NULL OR org_size IN ('independant', 'moyenne', 'grande')),
  discipline TEXT CHECK (discipline IS NULL OR discipline IN ('drones', 'lasers', 'mapping', 'immersif', 'robotique', 'pyrotechnie')),
  onboarded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- RLS : un compte ne lit et ne modifie que son profil.
-- app.user_id est posé par le serveur pour la requête en cours.
-- Les tables users et sessions restent réservées au rôle propriétaire
-- (aucune politique permissive : un rôle non propriétaire ne voit rien).
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_select_own ON profiles;
CREATE POLICY profiles_select_own ON profiles
  FOR SELECT
  USING (id = NULLIF(current_setting('app.user_id', true), ''));

DROP POLICY IF EXISTS profiles_insert_own ON profiles;
CREATE POLICY profiles_insert_own ON profiles
  FOR INSERT
  WITH CHECK (id = NULLIF(current_setting('app.user_id', true), ''));

DROP POLICY IF EXISTS profiles_update_own ON profiles;
CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE
  USING (id = NULLIF(current_setting('app.user_id', true), ''))
  WITH CHECK (id = NULLIF(current_setting('app.user_id', true), ''));
