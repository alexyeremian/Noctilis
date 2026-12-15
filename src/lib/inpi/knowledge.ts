import { sql } from "@/lib/db";

export type OrganiserKnowledge = {
  siren: string;
  name: string;
  city: string | null;
  website: string | null;
  registryActivity: string | null;
  siteRead: boolean;
  excerpts: string[];
  prices: { label: string; priceLabel: string | null; amountEur: number | null }[];
};

/** Recherche dans ce que l'agent de lecture a déjà retenu. Ne va pas sur Internet. */
export async function searchOrganiserKnowledge(query: string): Promise<OrganiserKnowledge[]> {
  const needle = query.replace(/[%_\\]/g, "").trim().slice(0, 80);
  if (needle.length < 2) return [];
  const like = `%${needle}%`;
  const companies = await sql<{
    siren: string;
    name: string;
    city: string | null;
    website: string | null;
    activity_text: string | null;
    crawl_status: string;
  }>(
    `SELECT siren, name, city, website, activity_text, crawl_status
     FROM inpi_event_companies
     WHERE inpi_status IN ('pending', 'stored')
       AND (
         name ILIKE $1 OR COALESCE(city, '') ILIKE $1 OR COALESCE(activity_text, '') ILIKE $1
         OR EXISTS (SELECT 1 FROM inpi_company_notes WHERE siren = inpi_event_companies.siren AND excerpt ILIKE $1)
         OR EXISTS (SELECT 1 FROM inpi_company_offers WHERE siren = inpi_event_companies.siren AND label ILIKE $1)
       )
     ORDER BY (crawl_status = 'done') DESC, name
     LIMIT 6`,
    [like]
  );
  if (companies.length === 0) return [];
  const notes = await loadNotes(companies.map((row) => row.siren));
  const offers = await loadOffers(companies.map((row) => row.siren));
  return companies.map((row) => ({
    siren: row.siren,
    name: row.name,
    city: row.city,
    website: row.website,
    registryActivity: row.activity_text,
    siteRead: row.crawl_status === "done",
    excerpts: notes.filter((note) => note.siren === row.siren).map((note) => note.excerpt),
    prices: offers
      .filter((offer) => offer.siren === row.siren)
      .map((offer) => ({ label: offer.label, priceLabel: offer.price_label, amountEur: offer.amount_eur })),
  }));
}

async function loadNotes(sirens: string[]) {
  return sql<{ siren: string; excerpt: string }>(
    `SELECT siren, excerpt FROM inpi_company_notes
     WHERE siren IN (${sirens.map((_, index) => `$${index + 1}`).join(", ")})
     ORDER BY id`,
    sirens
  );
}

async function loadOffers(sirens: string[]) {
  return sql<{ siren: string; label: string; price_label: string | null; amount_eur: number | null }>(
    `SELECT siren, label, price_label, amount_eur FROM inpi_company_offers
     WHERE siren IN (${sirens.map((_, index) => `$${index + 1}`).join(", ")})
     ORDER BY amount_eur NULLS LAST, label`,
    sirens
  );
}
