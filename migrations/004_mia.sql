-- Projets Mia : mémoire de conversation, estimations, demandes de validation.
-- Les prix restent des estimations tant qu'un prestataire ne les confirme pas.

CREATE TABLE IF NOT EXISTS mia_projects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  brief JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mia_projects_user ON mia_projects (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS mia_messages (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES mia_projects(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'mia')),
  text TEXT NOT NULL,
  blocks JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mia_messages_project ON mia_messages (project_id, created_at);

CREATE TABLE IF NOT EXISTS mia_quotes (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES mia_projects(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_id TEXT,
  provider_name TEXT,
  show_slug TEXT,
  status TEXT NOT NULL,
  amount_ht_eur INTEGER,
  commission_rate NUMERIC NOT NULL,
  commission_eur INTEGER,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mia_quotes_project ON mia_quotes (project_id, created_at DESC);

ALTER TABLE mia_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE mia_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE mia_quotes ENABLE ROW LEVEL SECURITY;
