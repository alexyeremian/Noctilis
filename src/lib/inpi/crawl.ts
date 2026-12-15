import { lookup } from "node:dns/promises";
import { reserveClaudeCall } from "@/lib/mia/budget";
import { completeClaudeText, modelReady } from "@/lib/mia/llm";

export type PageOffer = {
  label: string;
  priceLabel: string | null;
  amountEur: number | null;
  sourceUrl: string;
};

/** Ce que l'agent de lecture a le droit de transmettre à Mia : des citations de la page, pas un résumé inventé. */
export type SiteReading = {
  sourceUrl: string;
  excerpts: string[];
  offers: PageOffer[];
};

export type HostLookup = (host: string) => Promise<{ address: string }[]>;

const BLOCKED_HOSTS = new Set(["localhost", "localhost.localdomain", "metadata.google.internal"]);
const USEFUL =
  /salon|congr[eè]s|foire|s[eé]minaire|prestation|service|tarif|formule|capacit[eé]|participant|[eé]v[eé]nement|organisation|accueil|stand|exposition|€|\beur\b/i;

export function knowledgeFromText(text: string, sourceUrl: string): SiteReading {
  const body = flatten(text);
  const excerpts: string[] = [];
  for (const match of body.matchAll(new RegExp(`[^.!?]{0,120}(?:${USEFUL.source})[^.!?]{0,80}`, "gi"))) {
    const excerpt = keepExcerpt(match[0], body);
    if (!excerpt || excerpts.includes(excerpt)) continue;
    excerpts.push(excerpt);
    if (excerpts.length === 8) break;
  }
  return { sourceUrl, excerpts, offers: offersFromText(body, sourceUrl) };
}

export function knowledgeFromModel(pageText: string, raw: string, sourceUrl: string): SiteReading {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return { sourceUrl, excerpts: [], offers: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return { sourceUrl, excerpts: [], offers: [] };
  }
  const record = parsed && typeof parsed === "object" ? (parsed as { excerpts?: unknown; offers?: unknown }) : {};
  const page = flatten(pageText);
  const excerpts: string[] = [];
  if (Array.isArray(record.excerpts)) {
    for (const item of record.excerpts) {
      if (typeof item !== "string") continue;
      const excerpt = keepExcerpt(item, page);
      if (!excerpt || excerpts.includes(excerpt)) continue;
      excerpts.push(excerpt);
      if (excerpts.length === 8) break;
    }
  }
  const offers = offersFromModel(page, Array.isArray(record.offers) ? record.offers : [], sourceUrl);
  return { sourceUrl, excerpts, offers };
}

export async function readPublicSite(
  website: string,
  fetchImpl: typeof fetch = fetch,
  resolve: HostLookup = defaultLookup
): Promise<{ text: string; sourceUrl: string } | null> {
  const start = await publicUrl(website, resolve);
  if (!start) return null;
  if (await robotsBlockHome(start, fetchImpl)) return null;
  const home = await fetchPage(start, fetchImpl, resolve);
  if (!home) return null;
  const parts = [home.text];
  for (const link of serviceLinks(home.html, start).slice(0, 2)) {
    const next = await publicUrl(link, resolve);
    if (!next || next.host !== start.host) continue;
    const page = await fetchPage(next, fetchImpl, resolve);
    if (page) parts.push(page.text);
  }
  return { text: parts.join("\n").slice(0, 12_000), sourceUrl: home.url };
}

export async function readCompanySite(
  website: string,
  fetchImpl: typeof fetch = fetch,
  resolve: HostLookup = defaultLookup
): Promise<SiteReading | null> {
  const page = await readPublicSite(website, fetchImpl, resolve);
  if (!page) return null;
  if (modelReady()) {
    try {
      const allowed = await reserveClaudeCall("inpi-scout", false);
      if (allowed) {
        const answer = await completeClaudeText(
          `Texte public du site d'une société. Réponds seulement par un JSON {"excerpts":["..."],"offers":[{"label":"...","amountEur":null,"priceLabel":null}]}. Chaque excerpt est une citation exacte, déjà écrite dans le texte, de 12 à 240 caractères, utile pour dire ce que la société organise, ses prestations, ses lieux, sa capacité ou un prix. amountEur est un entier d'euros seulement si ce montant est écrit en euros dans le texte, sinon null. N'ajoute aucun fait. N'inclus ni nom de personne, ni adresse e-mail, ni numéro de téléphone. Huit extraits au plus. S'il n'y a rien d'utile, excerpts est [].\n\n${page.text.slice(0, 8_000)}`
        );
        if (answer) {
          const modeled = knowledgeFromModel(page.text, answer, page.sourceUrl);
          const literal = knowledgeFromText(page.text, page.sourceUrl);
          if (modeled.excerpts.length === 0) modeled.excerpts = literal.excerpts;
          if (modeled.offers.length === 0) modeled.offers = literal.offers;
          if (modeled.excerpts.length > 0 || modeled.offers.length > 0) return modeled;
        }
      }
    } catch {
      // Les citations tirées du texte restent disponibles si Claude ne répond pas.
    }
  }
  return knowledgeFromText(page.text, page.sourceUrl);
}

export function offersFromText(text: string, sourceUrl: string): PageOffer[] {
  const body = flatten(text);
  const offers: PageOffer[] = [];
  for (const match of body.matchAll(/(\d{1,3}(?:[ .]\d{3})+|\d{1,7})\s*(?:€|\beur\b)/gi)) {
    const index = match.index ?? 0;
    const label = sentenceAround(body, index, match[0].length);
    if (label.length < 8 || label.length > 180 || offers.some((item) => item.label === label)) continue;
    const amount = euroAmountWritten(match[0], parseEuro(match[1]));
    offers.push({
      label,
      priceLabel: match[0].replace(/\s+/g, " ").trim(),
      amountEur: amount,
      sourceUrl,
    });
    if (offers.length === 8) break;
  }
  return offers;
}

function sentenceAround(body: string, index: number, length: number): string {
  const left = body.slice(0, index);
  let start = Math.max(0, index - 90);
  for (const mark of [". ", "! ", "? "]) {
    const at = left.lastIndexOf(mark);
    if (at >= 0) start = Math.max(start, at + mark.length);
  }
  const right = body.slice(index + length);
  const stops = [".", "!", "?"].map((mark) => right.indexOf(mark)).filter((at) => at >= 0);
  const end = stops.length > 0 ? index + length + Math.min(...stops) + 1 : Math.min(body.length, index + length + 40);
  return body.slice(start, end).replace(/\s+/g, " ").trim();
}

function offersFromModel(page: string, rows: unknown[], sourceUrl: string): PageOffer[] {
  const offers: PageOffer[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as { label?: unknown; amountEur?: unknown; priceLabel?: unknown };
    const label = typeof record.label === "string" ? record.label.replace(/\s+/g, " ").trim() : "";
    if (label.length < 8 || label.length > 180 || !page.toLowerCase().includes(label.toLowerCase())) continue;
    const amount = typeof record.amountEur === "number" && Number.isInteger(record.amountEur) ? record.amountEur : null;
    const priceLabel = typeof record.priceLabel === "string" ? record.priceLabel.replace(/\s+/g, " ").trim().slice(0, 40) : null;
    offers.push({
      label,
      priceLabel: priceLabel && page.toLowerCase().includes(priceLabel.toLowerCase()) ? priceLabel : null,
      amountEur: amount !== null && euroAmountWritten(page, amount) ? amount : null,
      sourceUrl,
    });
    if (offers.length === 8) break;
  }
  return offers;
}

async function defaultLookup(host: string): Promise<{ address: string }[]> {
  return lookup(host, { all: true, verbatim: true });
}

async function publicUrl(value: string, resolve: HostLookup): Promise<URL | null> {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (BLOCKED_HOSTS.has(host) || host.endsWith(".local") || host.endsWith(".internal") || isAddressLiteral(host)) return null;
  try {
    const found = await resolve(host);
    if (found.length === 0 || found.some((item) => isPrivateAddress(item.address))) return null;
  } catch {
    return null;
  }
  url.hostname = host;
  return url;
}

async function fetchPage(url: URL, fetchImpl: typeof fetch, resolve: HostLookup): Promise<{ url: string; html: string; text: string } | null> {
  let current = url;
  for (let hop = 0; hop < 3; hop += 1) {
    const response = await fetchImpl(current, {
      redirect: "manual",
      headers: { Accept: "text/html, text/plain", "User-Agent": "Noctilis/1.0" },
      signal: AbortSignal.timeout(8_000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) return null;
      const next = await publicUrl(new URL(location, current).toString(), resolve);
      if (!next || next.host !== url.host) return null;
      current = next;
      continue;
    }
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("html") && !type.includes("text")) return null;
    const html = (await response.text()).slice(0, 400_000);
    return { url: current.origin + current.pathname, html, text: visibleText(html) };
  }
  return null;
}

async function robotsBlockHome(url: URL, fetchImpl: typeof fetch): Promise<boolean> {
  try {
    const response = await fetchImpl(`${url.origin}/robots.txt`, {
      redirect: "manual",
      headers: { Accept: "text/plain", "User-Agent": "Noctilis/1.0" },
      signal: AbortSignal.timeout(4_000),
    });
    if (!response.ok) return false;
    const body = (await response.text()).slice(0, 20_000);
    const groups = body.split(/(?=user-agent\s*:)/i);
    return groups.some((group) => /^user-agent\s*:\s*\*/i.test(group) && /^disallow\s*:\s*\/\s*$/im.test(group));
  } catch {
    return false;
  }
}

function serviceLinks(html: string, page: URL): string[] {
  const found: string[] = [];
  for (const match of html.matchAll(/href\s*=\s*["']([^"'#]+)["']/gi)) {
    let url: URL;
    try {
      url = new URL(match[1], page);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" || url.host !== page.host) continue;
    if (!/prestation|service|tarif|offre|prix|formule|catalogue|salon|congres|congrès/i.test(`${url.pathname} ${match[1]}`)) continue;
    found.push(url.origin + url.pathname);
  }
  return [...new Set(found)];
}

function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&euro;|&#8364;/gi, "€")
    .replace(/&amp;/gi, "&");
}

function flatten(text: string): string {
  return text.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function keepExcerpt(value: string, page: string): string | null {
  const excerpt = flatten(value);
  if (excerpt.length < 12 || excerpt.length > 240) return null;
  if (!page.toLowerCase().includes(excerpt.toLowerCase())) return null;
  if (/@/.test(excerpt) || /(?:\+33|0)[1-9](?:[\s.]?\d{2}){4}/.test(excerpt)) return null;
  return excerpt;
}

function parseEuro(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits || digits.length > 7) return null;
  const amount = Number(digits);
  return Number.isInteger(amount) && amount >= 0 ? amount : null;
}

function euroAmountWritten(text: string, amount: number | null): number | null {
  if (amount === null) return null;
  const body = flatten(text).toLowerCase();
  const forms = [String(amount), group(amount, " "), group(amount, ".")];
  const written = forms.some((form) => {
    const token = form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`${token}\\s*(?:€|\\beur\\b)`).test(body) || new RegExp(`(?:€|\\beur\\b)\\s*${token}\\b`).test(body);
  });
  return written ? amount : null;
}

function group(amount: number, separator: string): string {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

function isAddressLiteral(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":");
}

function isPrivateAddress(address: string): boolean {
  const value = address.toLowerCase();
  if (value === "::1" || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80:")) return true;
  const parts = value.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) return false;
  const [a, b] = parts;
  return a === 0 || a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
}
