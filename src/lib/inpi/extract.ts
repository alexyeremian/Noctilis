/** Champs publics d'une société. Aucun dirigeant, aucune date de naissance. */

export const EVENT_NAF = "82.30Z";

export type PublicCompany = {
  siren: string;
  name: string;
  naf: typeof EVENT_NAF;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  commercialOutreachAllowed: boolean;
};

export type InpiExtract = {
  name: string | null;
  naf: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  website: string | null;
  activityText: string | null;
  diffusible: boolean;
  commercialOutreachAllowed: boolean;
  ceased: boolean;
  legalEntity: boolean;
};

export function publicCompanyFromSearchHit(hit: unknown): PublicCompany | null {
  const row = asRecord(hit);
  if (!row) return null;
  if (row.statut_diffusion !== "O" || row.etat_administratif !== "A") return null;
  if (row.activite_principale !== EVENT_NAF) return null;
  const siren = typeof row.siren === "string" && /^\d{9}$/.test(row.siren) ? row.siren : "";
  const name = clean(row.nom_complet) || clean(row.nom_raison_sociale);
  if (!siren || !name) return null;
  const siege = asRecord(row.siege) ?? {};
  return {
    siren,
    name: name.slice(0, 180),
    naf: EVENT_NAF,
    address: clean(siege.adresse),
    postalCode: clean(siege.code_postal),
    city: clean(siege.libelle_commune),
    latitude: coordinate(siege.latitude, -90, 90),
    longitude: coordinate(siege.longitude, -180, 180),
    commercialOutreachAllowed: row.opposition_diffusion_commerciale !== true,
  };
}

export function extractInpiCompany(payload: unknown): InpiExtract | null {
  const root = asRecord(payload);
  if (!root) return null;
  const formality = asRecord(root.formality) ?? root;
  const content = asRecord(formality.content) ?? formality;
  const morale = asRecord(asRecord(content.personneMorale)?.identite);
  const physique = asRecord(content.personnePhysique);
  if (!morale && !physique) return null;
  const entreprise = asRecord(morale?.entreprise);
  const description = asRecord(morale?.description);
  const address = postalAddress(asRecord(asRecord(asRecord(content.personneMorale)?.adresseEntreprise)?.adresse));
  const domains = Array.isArray(morale?.nomsDeDomaine) ? morale.nomsDeDomaine : [];
  const ape = normalizeApe(entreprise?.codeApe) ?? findApe(content);
  return {
    name: clean(entreprise?.denomination) || clean(entreprise?.nomCommercial),
    naf: ape,
    address: address?.line ?? null,
    postalCode: address?.postalCode ?? null,
    city: address?.city ?? null,
    website: domains.map(domainOf).find((item): item is string => Boolean(item)) ?? null,
    activityText: clip(clean(description?.objet)),
    diffusible: formality.diffusionINSEE !== "N" && root.diffusionINSEE !== "N",
    commercialOutreachAllowed: formality.diffusionCommerciale !== false && root.diffusionCommerciale !== false,
    ceased: Boolean(content.natureCessation || content.evenementCessation),
    legalEntity: Boolean(morale),
  };
}

export function websiteFromDomain(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 200 || /\s/.test(trimmed)) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase();
    if (!host.includes(".") || host.endsWith(".") || /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return null;
    return `https://${host}`;
  } catch {
    return null;
  }
}

function domainOf(value: unknown): string | null {
  const record = asRecord(value);
  const raw = typeof value === "string" ? value : record ? clean(record.nomDomaine) : null;
  return raw ? websiteFromDomain(raw) : null;
}

function postalAddress(value: Record<string, unknown> | null): { line: string; postalCode: string | null; city: string | null } | null {
  if (!value) return null;
  const postalCode = clean(value.codePostal);
  const city = clean(value.commune);
  const street = [clean(value.numVoie), clean(value.typeVoie), clean(value.voie)].filter(Boolean).join(" ");
  const line = [street, [postalCode, city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  if (!line) return null;
  return { line, postalCode, city };
}

function findApe(value: unknown): string | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findApe(item);
      if (found) return found;
    }
    return null;
  }
  const record = asRecord(value);
  if (!record) return null;
  if ("descriptionPersonne" in record || "dateDeNaissance" in record || "numeroSecu" in record) return null;
  const direct = normalizeApe(record.codeApe) ?? normalizeApe(record.codeAPE);
  if (direct) return direct;
  for (const [key, child] of Object.entries(record)) {
    if (key === "pouvoirs" || key === "composition" || key === "individu") continue;
    const found = findApe(child);
    if (found) return found;
  }
  return null;
}

function normalizeApe(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.replace(/\s/g, "").toUpperCase().match(/^(\d{2})\.?(\d{2})([A-Z])$/);
  return match ? `${match[1]}.${match[2]}${match[3]}` : null;
}

function coordinate(value: unknown, min: number, max: number): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isFinite(number) || number < min || number > max) return null;
  return number;
}

function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed.length > 0 ? trimmed : null;
}

function clip(value: string | null): string | null {
  if (!value) return null;
  return value.slice(0, 600);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}
