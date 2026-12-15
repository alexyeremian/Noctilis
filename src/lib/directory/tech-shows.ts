/** Annuaires ouverts des vendeurs de spectacles technologiques. Aucune fiche n'est inventée. */

const SHOW_USE_CASES = {
  "drone-light-show": "Spectacle de drones",
  "indoor-drone-show": "Drones en intérieur",
  "pyro-drone-show": "Drones et pyrotechnie",
  "drone-fireworks-wedding": "Drones de fête",
} as const;

const CACHE_MS = 6 * 60 * 60 * 1000;
const regions = new Intl.DisplayNames(["fr"], { type: "region" });

export type DirectoryEntry = {
  id: string;
  name: string;
  trades: string[];
  place: string;
  website: string | null;
  profileUrl: string;
  source: "Whirrwork" | "VJBooking";
  offer: string;
  priceLabel: string | null;
};

export type DirectorySnapshot = {
  entries: DirectoryEntry[];
  notes: string[];
  fetchedAt: string | null;
};

type MutableEntry = DirectoryEntry;

let memory: { at: number; snapshot: DirectorySnapshot } | null = null;

export async function loadTechShowDirectory(): Promise<DirectorySnapshot> {
  if (memory && Date.now() - memory.at < CACHE_MS) return memory.snapshot;
  const notes: string[] = [];
  const entries: MutableEntry[] = [];

  try {
    entries.push(...(await loadWhirrwork()));
    notes.push("Shows de drones : Whirrwork, annuaire ouvert des prestataires.");
  } catch {
    notes.push("L'annuaire des shows de drones n'a pas répondu.");
  }

  try {
    entries.push(...(await loadMappingArtists()));
    notes.push("Mapping vidéo : VJBooking. Données © VJBooking et leurs auteurs.");
  } catch {
    notes.push("L'annuaire des ateliers de mapping n'a pas répondu.");
  }

  entries.sort((left, right) => left.name.localeCompare(right.name, "fr"));
  const snapshot: DirectorySnapshot = {
    entries,
    notes,
    fetchedAt: entries.length > 0 ? new Date().toISOString() : null,
  };
  if (entries.length > 0) memory = { at: Date.now(), snapshot };
  return snapshot;
}

async function loadWhirrwork(): Promise<DirectoryEntry[]> {
  const byId = new Map<string, DirectoryEntry>();
  await Promise.all(
    Object.entries(SHOW_USE_CASES).map(async ([useCase, trade]) => {
      const providers = await pagedWhirrwork(useCase);
      for (const provider of providers) {
        const entry = whirrworkEntry(provider, trade);
        if (!entry) continue;
        const existing = byId.get(entry.id);
        if (!existing) {
          byId.set(entry.id, entry);
          continue;
        }
        for (const item of entry.trades) {
          if (!existing.trades.includes(item)) existing.trades.push(item);
        }
        existing.offer = broaderOffer(existing.offer, entry.offer);
        existing.priceLabel = existing.priceLabel ?? entry.priceLabel;
      }
    })
  );
  return [...byId.values()];
}

async function pagedWhirrwork(useCase: string): Promise<unknown[]> {
  const collected: unknown[] = [];
  let url: string | null = `https://whirrwork.com/api/providers?use_case=${encodeURIComponent(useCase)}&limit=50`;
  for (let page = 0; page < 6 && url; page += 1) {
    const payload = (await fetchJson(url)) as { providers?: unknown[]; pagination?: { next?: string | null } };
    if (Array.isArray(payload.providers)) collected.push(...payload.providers);
    const next = payload.pagination?.next;
    url = typeof next === "string" && next.startsWith("https://whirrwork.com/api/providers?") ? next : null;
  }
  return collected;
}

export function whirrworkEntry(provider: unknown, trade: string): DirectoryEntry | null {
  if (!provider || typeof provider !== "object") return null;
  const record = provider as {
    id?: unknown;
    name?: unknown;
    url?: unknown;
    website?: unknown;
    hq_country?: unknown;
    service_regions?: unknown;
    engagement_models?: unknown;
    min_published_price_usd?: unknown;
  };
  const name = cleanName(record.name);
  const id = typeof record.id === "string" ? record.id : "";
  const profileUrl = safeHttp(record.url);
  if (!name || !id || !profileUrl || !profileUrl.startsWith("https://whirrwork.com/")) return null;
  const country = countryName(record.hq_country);
  const regionsServed = Array.isArray(record.service_regions)
    ? record.service_regions.filter((item): item is string => typeof item === "string").map(countryName)
    : [];
  const place = [country, ...regionsServed.filter((item) => item && item !== country)].filter(Boolean).slice(0, 4).join(" · ");
  const models = Array.isArray(record.engagement_models)
    ? record.engagement_models.filter((item): item is string => typeof item === "string")
    : [];
  const price =
    typeof record.min_published_price_usd === "number" && record.min_published_price_usd > 0
      ? `Prix publié ailleurs : à partir de ${Math.round(record.min_published_price_usd).toLocaleString("fr-FR")} USD`
      : null;
  return {
    id: `whirr:${id}`,
    name,
    trades: [trade],
    place: place || "Pays non publié",
    website: safeHttp(record.website),
    profileUrl,
    source: "Whirrwork",
    offer: offerLabel(models),
    priceLabel: price,
  };
}

function offerLabel(models: string[]): string {
  const sells = models.includes("service");
  const gear = models.includes("purchase");
  if (sells && gear) return "Vend le spectacle et le matériel";
  if (sells) return "Vend le spectacle";
  if (gear) return "Vend le matériel";
  return "Prestation publiée par l'annuaire";
}

function broaderOffer(current: string, next: string): string {
  if (current === next) return current;
  if (current.includes("spectacle") && next.includes("matériel")) return "Vend le spectacle et le matériel";
  if (next.includes("spectacle") && current.includes("matériel")) return "Vend le spectacle et le matériel";
  if (next.startsWith("Vend le spectacle")) return next;
  return current;
}

async function loadMappingArtists(): Promise<DirectoryEntry[]> {
  const entries: DirectoryEntry[] = [];
  const base = "https://cpbdknfsoacqvtzvyspc.supabase.co/functions/v1/public-api/artists";
  let offset = 0;
  let total = Number.POSITIVE_INFINITY;
  while (offset < total && offset < 2_000) {
    const payload = (await fetchJson(`${base}?limit=100&offset=${offset}`)) as {
      data?: unknown[];
      pagination?: { total?: unknown };
    };
    const rows = payload.data ?? [];
    if (rows.length === 0) break;
    for (const artist of rows) {
      const entry = mappingEntry(artist);
      if (entry) entries.push(entry);
    }
    total = typeof payload.pagination?.total === "number" ? payload.pagination.total : offset + rows.length;
    offset += rows.length;
  }
  return entries;
}

export function mappingEntry(artist: unknown): DirectoryEntry | null {
  if (!artist || typeof artist !== "object") return null;
  const record = artist as {
    slug?: unknown;
    name?: unknown;
    url?: unknown;
    website?: unknown;
    country?: unknown;
    city?: unknown;
    expertise?: unknown;
  };
  const expertise = Array.isArray(record.expertise)
    ? record.expertise.filter((item): item is string => typeof item === "string")
    : [];
  if (!expertise.some((item) => item.toLowerCase() === "projection mapping")) return null;
  const name = cleanName(record.name);
  const slug = typeof record.slug === "string" ? record.slug : "";
  const profileUrl = safeHttp(record.url);
  if (!name || !slug || !profileUrl || !profileUrl.startsWith("https://vjbooking.com/")) return null;
  const city = cleanName(record.city);
  const country = cleanName(record.country);
  return {
    id: `vj:${slug}`,
    name,
    trades: ["Mapping vidéo"],
    place: [city, country].filter(Boolean).join(", ") || "Lieu non publié",
    website: safeHttp(record.website),
    profileUrl,
    source: "VJBooking",
    offer: "Atelier de mapping",
    priceLabel: null,
  };
}

function cleanName(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (trimmed.length < 2 || trimmed.length > 120) return "";
  return trimmed;
}

function countryName(value: unknown): string {
  if (typeof value !== "string") return "";
  const code = value.trim();
  if (/^[A-Za-z]{2}$/.test(code)) return regions.of(code.toUpperCase()) ?? code.toUpperCase();
  return cleanName(code);
}

export function safeHttp(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 400) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "Noctilis/1.0" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`annuaire ${response.status}`);
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error("annuaire illisible");
  return response.json();
}
