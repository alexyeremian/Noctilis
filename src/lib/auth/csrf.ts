/** Écritures : même origine, ou navigation directe. Le callback OAuth est exclu (jeton state). */
export function assertSameOriginWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (!site) {
    const origin = request.headers.get("origin");
    return Boolean(origin && origin !== "null");
  }
  return false;
}
