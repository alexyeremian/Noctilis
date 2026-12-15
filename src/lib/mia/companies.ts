import { loadTechShowDirectory, type DirectoryEntry, type DirectorySnapshot } from "@/lib/directory/tech-shows";
import { commissionEur, commissionRate } from "@/lib/mia/commission";
import type { ConceptModel, MiaBrief, ProviderCardModel, QuoteModel } from "@/lib/mia/types";
import type { CategorySlug } from "@/lib/types";

const DRONE_TRADES = ["Spectacle de drones", "Drones en intérieur", "Drones et pyrotechnie", "Drones de fête"];
const ALLOWED_HOSTS = new Set(["whirrwork.com", "www.whirrwork.com", "vjbooking.com", "www.vjbooking.com"]);

const UNCOVERED =
  "Les annuaires ouverts branchés ne listent pas les shows laser ni les expériences immersives. Aucune entreprise n'est ajoutée pour combler ce trou.";

let source: () => Promise<DirectorySnapshot> = loadTechShowDirectory;
let pageReader: (entry: DirectoryEntry) => Promise<string | null> = readAllowlistedPage;

export function useCompanySource(next: () => Promise<DirectorySnapshot>): void {
  source = next;
}

export function usePageReader(next: (entry: DirectoryEntry) => Promise<string | null>): void {
  pageReader = next;
}

export async function companyDirectory(): Promise<DirectorySnapshot> {
  return source();
}

export function rankCompanies(
  entries: DirectoryEntry[],
  query: { text?: string; category?: CategorySlug | null; place?: string | null }
): { hits: DirectoryEntry[]; uncovered: string | null } {
  if (query.category === "laser-shows" || query.category === "experiences-immersives") {
    return { hits: [], uncovered: UNCOVERED };
  }
  const trades = tradesFor(query.category ?? null);
  const words = tokens(query.text ?? "");
  const place = tokens(query.place ?? "");
  let pool = entries;
  if (trades) pool = entries.filter((entry) => entry.trades.some((trade) => trades.includes(trade)));
  else if (words.length > 0) pool = entries.filter((entry) => words.some((word) => blob(entry).includes(word)));
  else return { hits: [], uncovered: null };
  const ranked = [...pool].sort(
    (left, right) => score(right, words, place) - score(left, words, place) || left.name.localeCompare(right.name, "fr")
  );
  if (ranked.length === 0 && words.some((word) => word.startsWith("laser") || word.startsWith("immers"))) {
    return { hits: [], uncovered: UNCOVERED };
  }
  return { hits: ranked.slice(0, 4), uncovered: null };
}

export function companyCard(entry: DirectoryEntry, place: string | null): ProviderCardModel {
  const here = place && normalize(entry.place).includes(normalize(place));
  return {
    id: entry.id,
    name: entry.name,
    city: entry.place,
    specialties: entry.trades,
    image: "",
    imageNote: `Pas de photo Noctilis. Fiche lue chez ${entry.source}.`,
    coverage: entry.offer,
    priceLabel: entry.priceLabel ?? "Prix non publié",
    catalogNote: `Source ${entry.source}. Ce n'est pas une note ni un avis Noctilis.`,
    certifications: [],
    shows: [{ slug: entry.id, title: entry.offer }],
    fit: here ? `Le lieu publié mentionne ${place}.` : `Lieu publié : ${entry.place}. Ce n'est pas une preuve d'intervention sur le lieu du projet.`,
    source: entry.source,
    profileUrl: entry.profileUrl,
  };
}

export function companyFacts(entry: DirectoryEntry) {
  return {
    id: entry.id,
    name: entry.name,
    trades: entry.trades,
    place: entry.place,
    offer: entry.offer,
    priceLabel: entry.priceLabel,
    source: entry.source,
    profileUrl: entry.profileUrl,
    website: entry.website,
    fitsBudget: false,
    budgetNote: "Aucun prix en euros n'est publié ici. Ne dis pas que l'entreprise rentre dans le budget.",
    availability: { known: false, explanation: "Aucun calendrier prestataire n'est branché." },
  };
}

export function companyConcepts(entries: DirectoryEntry[]): ConceptModel[] {
  return entries.slice(0, 3).map((entry) => ({
    name: entry.trades[0] ?? "Spectacle",
    pitch: `${entry.name} — ${entry.offer}.`,
    direction: `Entreprise publiée : ${entry.place}.`,
    showSlug: entry.id,
    showTitle: entry.offer,
    image: "",
    imageNote: `Pas de visuel Noctilis. La fiche vient de ${entry.source}.`,
    providerName: entry.name,
    budgetNote: entry.priceLabel ?? "Aucun prix publié. Rien n'est présenté comme adapté au budget.",
    constraints: [`Source : ${entry.source}.`, "Disponibilité non consultée.", "Pas de certification recopiée."],
    runningOrder: ["Lire la page publique avant de la désigner.", "Le prix, s'il existe, est celui publié ailleurs."],
  }));
}

export function companyQuote(entry: DirectoryEntry): QuoteModel {
  const rate = commissionRate();
  return {
    id: "pending",
    kind: "estimation",
    title: `Repère de prix — ${entry.name}`,
    providerName: entry.name,
    providerId: entry.id,
    showSlug: entry.id,
    lines: [
      {
        label: entry.offer,
        amountEur: null,
        note: entry.priceLabel ?? "Aucun prix publié par l'annuaire. Aucun montant n'est inventé.",
      },
    ],
    htEur: null,
    vatNote: "Taux de TVA non publié.",
    ttcNote: "TTC non calculé.",
    commissionRate: rate,
    commissionEur: commissionEur(null, rate),
    commissionNote: "Pas de commission chiffrée : aucun montant HT n'est publié en euros.",
    status: "estimation",
    disclaimer: `Prix éventuellement publié par ${entry.source}, pas un devis Noctilis et pas une disponibilité.`,
  };
}

export async function readCompanyPage(entry: DirectoryEntry): Promise<string | null> {
  return pageReader(entry);
}

export async function readAllowlistedPage(entry: DirectoryEntry): Promise<string | null> {
  let url: URL;
  try {
    url = new URL(entry.profileUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) return null;
  const response = await fetch(url, {
    redirect: "manual",
    headers: { Accept: "text/html, text/plain", "User-Agent": "Noctilis/1.0" },
    signal: AbortSignal.timeout(8_000),
  });
  if (response.status < 200 || response.status >= 300) return null;
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("html") && !type.includes("text")) return null;
  const html = await response.text();
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, 1_800) || null;
}

function tradesFor(category: CategorySlug | null): string[] | null {
  if (category === "drone-shows") return DRONE_TRADES;
  if (category === "mapping-video") return ["Mapping vidéo"];
  if (category === "spectacles-technologiques") return [...DRONE_TRADES, "Mapping vidéo"];
  return null;
}

function score(entry: DirectoryEntry, words: string[], place: string[]): number {
  const text = blob(entry);
  let value = 0;
  for (const word of words) if (text.includes(word)) value += 3;
  if (place.some((word) => word.length > 2 && text.includes(word))) value += 5;
  if (entry.offer.startsWith("Vend le spectacle")) value += 4;
  if (entry.offer === "Atelier de mapping") value += 2;
  if (entry.website) value += 1;
  return value;
}

function blob(entry: DirectoryEntry): string {
  return normalize([entry.name, entry.place, entry.offer, entry.trades.join(" ")].join(" "));
}

function tokens(value: string): string[] {
  return normalize(value)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2);
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
