-- Trace des outils appelés par Mia. Le texte de la conversation n'y est pas recopié.

CREATE TABLE IF NOT EXISTS mia_actions (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES mia_projects(id) ON DELETE CASCADE,
  tool_name TEXT NOT NULL,
  ok BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mia_actions_project ON mia_actions (project_id, created_at DESC);

ALTER TABLE mia_actions ENABLE ROW LEVEL SECURITY;
