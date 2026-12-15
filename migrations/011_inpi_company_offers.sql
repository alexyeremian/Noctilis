-- Notes lues sur le site public, pour que Mia réponde sans inventer. Un prix n'est gardé que s'il est écrit sur la page.

ALTER TABLE inpi_event_companies
  ADD COLUMN IF NOT EXISTS crawl_status TEXT NOT NULL DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS inpi_company_notes (
  id BIGSERIAL PRIMARY KEY,
  siren CHAR(9) NOT NULL REFERENCES inpi_event_companies (siren) ON DELETE CASCADE,
  excerpt TEXT NOT NULL,
  source_url TEXT NOT NULL,
  CHECK (char_length(excerpt) BETWEEN 12 AND 240),
  CHECK (source_url LIKE 'https://%')
);

CREATE INDEX IF NOT EXISTS inpi_company_notes_siren_idx ON inpi_company_notes (siren);

CREATE TABLE IF NOT EXISTS inpi_company_offers (
  id BIGSERIAL PRIMARY KEY,
  siren CHAR(9) NOT NULL REFERENCES inpi_event_companies (siren) ON DELETE CASCADE,
  label TEXT NOT NULL,
  price_label TEXT,
  amount_eur INTEGER,
  source_url TEXT NOT NULL,
  CHECK (char_length(label) BETWEEN 2 AND 180),
  CHECK (amount_eur IS NULL OR amount_eur >= 0),
  CHECK (source_url LIKE 'https://%')
);

CREATE INDEX IF NOT EXISTS inpi_company_offers_siren_idx ON inpi_company_offers (siren);

ALTER TABLE inpi_company_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE inpi_company_offers ENABLE ROW LEVEL SECURITY;
