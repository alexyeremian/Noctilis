const BASE = "https://registre-national-entreprises.inpi.fr";

let cached: { token: string; until: number } | null = null;

export function inpiConfigured(): boolean {
  return Boolean(process.env.INPI_USERNAME?.trim() && process.env.INPI_PASSWORD?.trim());
}

export async function fetchInpiCompany(siren: string, fetchImpl: typeof fetch = fetch): Promise<unknown> {
  if (!/^\d{9}$/.test(siren)) throw new Error("siren illisible");
  const token = await accessToken(fetchImpl);
  const response = await fetchImpl(`${BASE}/api/companies/${siren}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (response.status === 401) {
    cached = null;
    throw new Error("identifiants INPI refusés");
  }
  if (response.status === 404) return null;
  if (response.status === 429) throw new Error("INPI saturé");
  if (!response.ok) throw new Error(`INPI ${response.status}`);
  return response.json();
}

async function accessToken(fetchImpl: typeof fetch): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const username = process.env.INPI_USERNAME?.trim() ?? "";
  const password = process.env.INPI_PASSWORD ?? "";
  if (!username || !password) throw new Error("compte INPI absent");
  const response = await fetchImpl(`${BASE}/api/sso/login`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 403) throw new Error("identifiants INPI refusés");
  if (!response.ok) throw new Error(`INPI ${response.status}`);
  const payload = (await response.json()) as { token?: unknown };
  if (typeof payload.token !== "string" || payload.token.length < 8) throw new Error("jeton INPI absent");
  cached = { token: payload.token, until: Date.now() + 20 * 60 * 1000 };
  return payload.token;
}
