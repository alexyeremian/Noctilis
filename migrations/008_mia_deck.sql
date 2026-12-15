-- Présentation Mia Studio : décisions seulement (spectacles, style, palette), relues dans le catalogue au rendu.
ALTER TABLE mia_projects ADD COLUMN IF NOT EXISTS deck JSONB;
