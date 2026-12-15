import type { AccountRole, Viewer } from "@/lib/auth/types";

const PUBLIC_PATHS = [
  "/connexion",
  "/mentions",
  "/",
  "/spectacles",
  "/annuaire",
  "/entreprises",
  "/proposer",
  "/reserver",
  "/contact",
  "/comment-ca-marche",
  "/mia",
];

/** Catalogue, conversation Mia, entrée et mentions : ouverts sans session. */
export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

const EXACT_PATHS = new Set([
  "/",
  "/reserver",
  "/spectacles",
  "/annuaire",
  "/proposer",
  "/entreprises",
  "/contact",
  "/comment-ca-marche",
  "/mia",
]);

/** Le consommateur ne voit pas Proposer. L'invité et le prestataire, si. */
export function canSeeProposer(role: AccountRole | null): boolean {
  return role !== "consumer";
}

export function proposeHref(_viewer: Pick<Viewer, "role"> | null): string {
  return "/proposer";
}

export function reserveHref(
  _viewer: Pick<Viewer, "role"> | null,
  path = "/reserver"
): string {
  return path;
}

/** Chemin interne sûr, sans redirection ouverte. */
export function sanitizeNext(input: string | null | undefined): string | null {
  if (!input || input.length > 180) return null;
  if (!input.startsWith("/") || input.startsWith("//") || input.includes("\\")) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(input, "https://noctilis.local");
  } catch {
    return null;
  }
  if (url.origin !== "https://noctilis.local") return null;
  const path = url.pathname;
  const showPath = /^\/spectacles\/[a-z0-9-]+$/.test(path);
  if (!EXACT_PATHS.has(path) && !showPath) return null;

  const params = new URLSearchParams();
  const spectacle = url.searchParams.get("spectacle");
  const date = url.searchParams.get("date");
  if (spectacle && /^[a-z0-9-]{1,80}$/.test(spectacle)) {
    params.set("spectacle", spectacle);
  }
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    params.set("date", date);
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** Après l'entrée : le prestataire n'atterrit pas sur « je réserve ». */
export function landingFor(
  role: AccountRole,
  requested: string | null | undefined
): string {
  const next = sanitizeNext(requested);
  if (role === "provider") {
    if (!next || next.startsWith("/reserver")) return "/proposer";
    return next;
  }
  if (!next || next.startsWith("/proposer")) return "/spectacles";
  return next;
}
