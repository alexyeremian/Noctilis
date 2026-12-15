-- Sociétés NAF 82.30Z. Identité publique seulement : pas de dirigeants, pas de données personnelles.

CREATE TABLE IF NOT EXISTS inpi_event_companies (
  siren CHAR(9) PRIMARY KEY,
  name TEXT NOT NULL,
  naf TEXT NOT NULL,
  address TEXT,
  postal_code TEXT,
  city TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  website TEXT,
  activity_text TEXT,
  commercial_outreach_allowed BOOLEAN NOT NULL DEFAULT false,
  inpi_status TEXT NOT NULL DEFAULT 'pending',
  inpi_error TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (siren ~ '^[0-9]{9}$'),
  CHECK (inpi_status IN ('pending', 'stored', 'hidden', 'error'))
);

CREATE INDEX IF NOT EXISTS inpi_event_companies_status_idx
  ON inpi_event_companies (inpi_status, name);

CREATE TABLE IF NOT EXISTS inpi_sync_cursor (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  department_index INTEGER NOT NULL DEFAULT 0,
  page INTEGER NOT NULL DEFAULT 1,
  discovery_done BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT '2000-01-01'
);

INSERT INTO inpi_sync_cursor (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE inpi_event_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE inpi_sync_cursor ENABLE ROW LEVEL SECURITY;
