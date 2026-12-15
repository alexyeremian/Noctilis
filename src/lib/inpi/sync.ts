import { sql } from "@/lib/db";
import { readCompanySite } from "@/lib/inpi/crawl";
import { DEPARTMENTS } from "@/lib/inpi/departments";
import { fetchInpiCompany, inpiConfigured } from "@/lib/inpi/client";
import { EVENT_NAF, extractInpiCompany, publicCompanyFromSearchHit, type PublicCompany } from "@/lib/inpi/extract";

const SEARCH = "https://recherche-entreprises.api.gouv.fr/search";
const PAGE_SIZE = 25;

export type SyncProgress = {
  discovered: number;
  pending: number;
  stored: number;
  discoveryDone: boolean;
  inpiReady: boolean;
  advanced: number;
  note: string;
};

type Cursor = { department_index: number; page: number; discovery_done: boolean };

export async function advanceInpiSync(options?: {
  budgetMs?: number;
  minIntervalMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<SyncProgress> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  const waitSeconds = Math.max(0, Math.round((options?.minIntervalMs ?? 8_000) / 1000));
  const locked = await sql<Cursor>(
    `UPDATE inpi_sync_cursor
     SET updated_at = now()
     WHERE id = 1 AND updated_at < now() - make_interval(secs => $1)
     RETURNING department_index, page, discovery_done`,
    [waitSeconds]
  );
  if (locked.length === 0) {
    return { ...(await counts()), advanced: 0, note: "Une récupération est déjà en cours." };
  }
  let cursor = locked[0];
  const deadline = Date.now() + (options?.budgetMs ?? 20_000);
  let advanced = 0;
  let note = "Lot enregistré.";
  try {
    const crawled = await crawlWaiting(fetchImpl);
    if (crawled > 0) note = `${crawled} site public lu pour Mia.`;
    while (Date.now() < deadline) {
      if (!cursor.discovery_done) {
        const step = await discoverPage(cursor, fetchImpl);
        cursor = step.cursor;
        advanced += step.found;
        note = step.note;
        if (step.found === 0 && cursor.discovery_done) break;
        continue;
      }
      if (!inpiConfigured()) {
        note = "Sociétés repérées. Le compte INPI n'est pas encore relié : les sites et le texte d'activité restent vides.";
        break;
      }
      const enriched = await enrichPending(fetchImpl);
      advanced += enriched;
      note = enriched > 0 ? "Fiches lues au registre INPI." : "Rien de nouveau à lire au registre.";
      if (enriched === 0) break;
    }
  } finally {
    await sql(
      `UPDATE inpi_sync_cursor
       SET department_index = $1, page = $2, discovery_done = $3, updated_at = now()
       WHERE id = 1`,
      [cursor.department_index, cursor.page, cursor.discovery_done]
    );
  }
  return { ...(await counts()), advanced, note };
}

async function discoverPage(cursor: Cursor, fetchImpl: typeof fetch): Promise<{ cursor: Cursor; found: number; note: string }> {
  const department = DEPARTMENTS[cursor.department_index];
  if (!department) return { cursor: { ...cursor, discovery_done: true }, found: 0, note: "Repérage terminé." };
  const url = `${SEARCH}?activite_principale=${EVENT_NAF}&etat_administratif=A&departement=${department}&page=${cursor.page}&per_page=${PAGE_SIZE}`;
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json", "User-Agent": "Noctilis/1.0" },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`annuaire ${response.status}`);
  const payload = (await response.json()) as { results?: unknown[]; total_pages?: unknown };
  const results = Array.isArray(payload.results) ? payload.results : [];
  let found = 0;
  for (const hit of results) {
    const company = publicCompanyFromSearchHit(hit);
    if (!company) continue;
    await upsertPublic(company);
    found += 1;
  }
  const totalPages = typeof payload.total_pages === "number" ? payload.total_pages : cursor.page;
  const departmentDone = results.length === 0 || cursor.page >= totalPages;
  const next = departmentDone
    ? { department_index: cursor.department_index + 1, page: 1, discovery_done: cursor.department_index + 1 >= DEPARTMENTS.length }
    : { department_index: cursor.department_index, page: cursor.page + 1, discovery_done: false };
  const capped = typeof payload.total_pages === "number" && payload.total_pages >= 10_000;
  return {
    cursor: next,
    found,
    note: capped
      ? `Le département ${department} dépasse le plafond de l'annuaire public. La suite passe par le registre INPI.`
      : `Département ${department}, page ${cursor.page}.`,
  };
}

async function enrichPending(fetchImpl: typeof fetch): Promise<number> {
  const rows = await sql<{ siren: string }>(
    `SELECT siren FROM inpi_event_companies
     WHERE inpi_status = 'pending'
     ORDER BY siren
     LIMIT 8`
  );
  let done = 0;
  for (const row of rows) {
    try {
      const payload = await fetchInpiCompany(row.siren, fetchImpl);
      if (!payload) {
        await sql(`UPDATE inpi_event_companies SET inpi_status = 'error', inpi_error = 'introuvable', updated_at = now() WHERE siren = $1`, [row.siren]);
        continue;
      }
      const extracted = extractInpiCompany(payload);
      if (!extracted || !extracted.diffusible || extracted.ceased || (extracted.naf && extracted.naf !== EVENT_NAF)) {
        await sql(`UPDATE inpi_event_companies SET inpi_status = 'hidden', inpi_error = null, updated_at = now() WHERE siren = $1`, [row.siren]);
        continue;
      }
      await sql(
        `UPDATE inpi_event_companies SET
           name = COALESCE($2, name),
           naf = COALESCE($3, naf),
           address = CASE WHEN $4::boolean THEN COALESCE($5, address) ELSE address END,
           postal_code = CASE WHEN $4::boolean THEN COALESCE($6, postal_code) ELSE postal_code END,
           city = CASE WHEN $4::boolean THEN COALESCE($7, city) ELSE city END,
           website = COALESCE($8, website),
           activity_text = COALESCE($9, activity_text),
           commercial_outreach_allowed = commercial_outreach_allowed AND $10,
           crawl_status = CASE
             WHEN COALESCE($8, website) IS NOT NULL AND crawl_status IN ('pending', 'no_site') THEN 'pending'
             WHEN COALESCE($8, website) IS NULL THEN 'no_site'
             ELSE crawl_status
           END,
           inpi_status = 'stored',
           inpi_error = null,
           updated_at = now()
         WHERE siren = $1`,
        [
          row.siren,
          extracted.name,
          extracted.naf,
          extracted.legalEntity,
          extracted.address,
          extracted.postalCode,
          extracted.city,
          extracted.website,
          extracted.activityText,
          extracted.commercialOutreachAllowed,
        ]
      );
      done += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "lecture impossible";
      if (message === "identifiants INPI refusés" || message === "compte INPI absent" || message === "INPI saturé") throw error;
      await sql(`UPDATE inpi_event_companies SET inpi_status = 'error', inpi_error = $2, updated_at = now() WHERE siren = $1`, [
        row.siren,
        message.slice(0, 160),
      ]);
    }
  }
  return done;
}

async function crawlWaiting(fetchImpl: typeof fetch): Promise<number> {
  const rows = await sql<{ siren: string; website: string }>(
    `SELECT siren, website FROM inpi_event_companies
     WHERE inpi_status = 'stored' AND website IS NOT NULL AND crawl_status = 'pending'
     ORDER BY siren
     LIMIT 2`
  );
  let done = 0;
  for (const row of rows) {
    try {
      const reading = await readCompanySite(row.website, fetchImpl);
      if (!reading) {
        await sql(`UPDATE inpi_event_companies SET crawl_status = 'skipped', updated_at = now() WHERE siren = $1`, [row.siren]);
        continue;
      }
      await sql(`DELETE FROM inpi_company_notes WHERE siren = $1`, [row.siren]);
      await sql(`DELETE FROM inpi_company_offers WHERE siren = $1`, [row.siren]);
      for (const excerpt of reading.excerpts) {
        await sql(`INSERT INTO inpi_company_notes (siren, excerpt, source_url) VALUES ($1, $2, $3)`, [
          row.siren,
          excerpt,
          reading.sourceUrl,
        ]);
      }
      for (const offer of reading.offers) {
        await sql(
          `INSERT INTO inpi_company_offers (siren, label, price_label, amount_eur, source_url)
           VALUES ($1, $2, $3, $4, $5)`,
          [row.siren, offer.label.slice(0, 180), offer.priceLabel, offer.amountEur, offer.sourceUrl]
        );
      }
      await sql(`UPDATE inpi_event_companies SET crawl_status = 'done', updated_at = now() WHERE siren = $1`, [row.siren]);
      done += 1;
    } catch {
      await sql(`UPDATE inpi_event_companies SET crawl_status = 'error', updated_at = now() WHERE siren = $1`, [row.siren]);
    }
  }
  return done;
}

async function upsertPublic(company: PublicCompany): Promise<void> {
  await sql(
    `INSERT INTO inpi_event_companies
       (siren, name, naf, address, postal_code, city, latitude, longitude, commercial_outreach_allowed)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (siren) DO UPDATE SET
       name = EXCLUDED.name,
       address = COALESCE(inpi_event_companies.address, EXCLUDED.address),
       postal_code = COALESCE(inpi_event_companies.postal_code, EXCLUDED.postal_code),
       city = COALESCE(inpi_event_companies.city, EXCLUDED.city),
       latitude = COALESCE(inpi_event_companies.latitude, EXCLUDED.latitude),
       longitude = COALESCE(inpi_event_companies.longitude, EXCLUDED.longitude),
       commercial_outreach_allowed = EXCLUDED.commercial_outreach_allowed,
       updated_at = now()`,
    [
      company.siren,
      company.name,
      company.naf,
      company.address,
      company.postalCode,
      company.city,
      company.latitude,
      company.longitude,
      company.commercialOutreachAllowed,
    ]
  );
}

export async function counts(): Promise<Omit<SyncProgress, "advanced" | "note">> {
  const rows = await sql<{ discovered: number; pending: number; stored: number; discovery_done: boolean }>(
    `SELECT
       (SELECT count(*)::int FROM inpi_event_companies) AS discovered,
       (SELECT count(*)::int FROM inpi_event_companies WHERE inpi_status = 'pending') AS pending,
       (SELECT count(*)::int FROM inpi_event_companies WHERE inpi_status = 'stored') AS stored,
       discovery_done
     FROM inpi_sync_cursor WHERE id = 1`
  );
  const row = rows[0];
  return {
    discovered: row?.discovered ?? 0,
    pending: row?.pending ?? 0,
    stored: row?.stored ?? 0,
    discoveryDone: row?.discovery_done ?? false,
    inpiReady: inpiConfigured(),
  };
}

export async function listEventCompanies(query: string): Promise<{
  companies: {
    siren: string;
    name: string;
    city: string | null;
    postalCode: string | null;
    website: string | null;
    activityText: string | null;
    status: string;
    excerpts: string[];
    offers: { label: string; priceLabel: string | null; amountEur: number | null; sourceUrl: string }[];
  }[];
  total: number;
}> {
  const needle = query.replace(/[%_\\]/g, "").trim().slice(0, 80);
  const like = needle ? `%${needle}%` : "%";
  const companies = await sql<{
    siren: string;
    name: string;
    city: string | null;
    postal_code: string | null;
    website: string | null;
    activity_text: string | null;
    inpi_status: string;
  }>(
    `SELECT siren, name, city, postal_code, website, activity_text, inpi_status
     FROM inpi_event_companies
     WHERE inpi_status IN ('pending', 'stored') AND name ILIKE $1
     ORDER BY name
     LIMIT 50`,
    [like]
  );
  const totals = await sql<{ total: number }>(
    `SELECT count(*)::int AS total FROM inpi_event_companies WHERE inpi_status IN ('pending', 'stored') AND name ILIKE $1`,
    [like]
  );
  const sirens = companies.map((row) => row.siren);
  const notes = sirens.length
    ? await sql<{ siren: string; excerpt: string }>(
        `SELECT siren, excerpt FROM inpi_company_notes
         WHERE siren IN (${sirens.map((_, index) => `$${index + 1}`).join(", ")})
         ORDER BY id`,
        sirens
      )
    : [];
  const offers = sirens.length
    ? await sql<{ siren: string; label: string; price_label: string | null; amount_eur: number | null; source_url: string }>(
        `SELECT siren, label, price_label, amount_eur, source_url
         FROM inpi_company_offers
         WHERE siren IN (${sirens.map((_, index) => `$${index + 1}`).join(", ")})
         ORDER BY amount_eur NULLS LAST, label`,
        sirens
      )
    : [];
  return {
    total: totals[0]?.total ?? 0,
    companies: companies.map((row) => ({
      siren: row.siren,
      name: row.name,
      city: row.city,
      postalCode: row.postal_code,
      website: row.website,
      activityText: row.activity_text,
      status: row.inpi_status,
      excerpts: notes.filter((note) => note.siren === row.siren).map((note) => note.excerpt),
      offers: offers
        .filter((offer) => offer.siren === row.siren)
        .map((offer) => ({
          label: offer.label,
          priceLabel: offer.price_label,
          amountEur: offer.amount_eur,
          sourceUrl: offer.source_url,
        })),
    })),
  };
}
