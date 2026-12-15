-- Compteur durable des appels Claude. Il survit au redémarrage du serveur.

CREATE TABLE IF NOT EXISTS mia_model_calls (
  day DATE NOT NULL,
  scope TEXT NOT NULL,
  calls INTEGER NOT NULL DEFAULT 0 CHECK (calls >= 0),
  PRIMARY KEY (day, scope)
);

ALTER TABLE mia_model_calls ENABLE ROW LEVEL SECURITY;
