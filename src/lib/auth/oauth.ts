import {
  createHash,
  createPublicKey,
  randomBytes,
  verify,
  type JsonWebKey,
} from "node:crypto";

export type OAuthProviderName = "google" | "apple";

const PUBLISHED_ORIGIN = "https://noctilis.apps.grok.bot";

export function oauthConfigured(provider: OAuthProviderName): boolean {
  if (provider === "google") {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
    );
  }
  return Boolean(
    process.env.APPLE_CLIENT_ID?.trim() && process.env.APPLE_CLIENT_SECRET?.trim()
  );
}

export function oauthAvailability(): { google: boolean; apple: boolean } {
  return {
    google: oauthConfigured("google"),
    apple: oauthConfigured("apple"),
  };
}

export function publicOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim() || process.env.AUTH_BASE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const hostHeader = request.headers.get("host") ?? "";
  const hostname = hostHeader.split(":")[0]?.toLowerCase() ?? "";
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
  ) {
    return `http://${hostHeader}`;
  }
  return PUBLISHED_ORIGIN;
}

export function oauthRedirectUri(request: Request, provider: OAuthProviderName): string {
  return `${publicOrigin(request)}/api/auth/callback/${provider}`;
}

export function createPkce(): { verifier: string; challenge: string } {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function createOAuthState(): string {
  return randomBytes(24).toString("base64url");
}

export function authorizeUrl(input: {
  provider: OAuthProviderName;
  request: Request;
  state: string;
  codeChallenge: string | null;
}): string {
  const redirectUri = oauthRedirectUri(input.request, input.provider);
  if (input.provider === "google") {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state: input.state,
      code_challenge: input.codeChallenge ?? "",
      code_challenge_method: "S256",
      prompt: "select_account",
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  const clientId = process.env.APPLE_CLIENT_ID?.trim() ?? "";
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    response_mode: "form_post",
    scope: "name email",
    state: input.state,
  });
  return `https://appleid.apple.com/auth/authorize?${params.toString()}`;
}

export type OAuthIdentity = {
  sub: string;
  email: string | null;
  emailVerified: boolean;
};

export async function exchangeOAuthCode(input: {
  provider: OAuthProviderName;
  request: Request;
  code: string;
  codeVerifier: string | null;
}): Promise<OAuthIdentity> {
  if (input.provider === "google") {
    return exchangeGoogle(input.request, input.code, input.codeVerifier);
  }
  return exchangeApple(input.request, input.code);
}

async function exchangeGoogle(
  request: Request,
  code: string,
  codeVerifier: string | null
): Promise<OAuthIdentity> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  if (!clientId || !clientSecret || !codeVerifier) throw new Error("oauth_failed");

  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: oauthRedirectUri(request, "google"),
    grant_type: "authorization_code",
    code_verifier: codeVerifier,
  });
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!tokenResponse.ok) throw new Error("oauth_failed");
  const tokenJson = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenJson.access_token) throw new Error("oauth_failed");

  const userResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!userResponse.ok) throw new Error("oauth_failed");
  const user = (await userResponse.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
  };
  if (!user.sub || !user.email || user.email_verified !== true) {
    throw new Error("oauth_failed");
  }
  return { sub: user.sub, email: user.email.toLowerCase(), emailVerified: true };
}

async function exchangeApple(
  request: Request,
  code: string
): Promise<OAuthIdentity> {
  const clientId = process.env.APPLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.APPLE_CLIENT_SECRET?.trim() ?? "";
  if (!clientId || !clientSecret) throw new Error("oauth_failed");

  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: oauthRedirectUri(request, "apple"),
    grant_type: "authorization_code",
  });
  const tokenResponse = await fetch("https://appleid.apple.com/auth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!tokenResponse.ok) throw new Error("oauth_failed");
  const tokenJson = (await tokenResponse.json()) as { id_token?: string };
  if (!tokenJson.id_token) throw new Error("oauth_failed");
  return verifyAppleIdToken(tokenJson.id_token, clientId);
}

async function verifyAppleIdToken(
  idToken: string,
  clientId: string
): Promise<OAuthIdentity> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("oauth_failed");
  const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== "RS256" || !header.kid) throw new Error("oauth_failed");

  const jwksResponse = await fetch("https://appleid.apple.com/auth/keys", {
    signal: AbortSignal.timeout(8000),
  });
  if (!jwksResponse.ok) throw new Error("oauth_failed");
  const jwks = (await jwksResponse.json()) as {
    keys?: Array<JsonWebKey & { kid?: string }>;
  };
  const jwk = jwks.keys?.find((key) => key.kid === header.kid);
  if (!jwk) throw new Error("oauth_failed");

  const key = createPublicKey({ key: jwk, format: "jwk" });
  const signature = Buffer.from(parts[2], "base64url");
  const signed = Buffer.from(`${parts[0]}.${parts[1]}`);
  const valid = verify("RSA-SHA256", signed, key, signature);
  if (!valid) throw new Error("oauth_failed");

  const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
    iss?: string;
    aud?: string | string[];
    exp?: number;
    sub?: string;
    email?: string;
    email_verified?: boolean | string;
  };
  const audienceOk =
    payload.aud === clientId ||
    (Array.isArray(payload.aud) && payload.aud.includes(clientId));
  if (
    payload.iss !== "https://appleid.apple.com" ||
    !audienceOk ||
    !payload.exp ||
    payload.exp * 1000 < Date.now() ||
    !payload.sub
  ) {
    throw new Error("oauth_failed");
  }
  const email = typeof payload.email === "string" ? payload.email.toLowerCase() : null;
  const emailVerified = payload.email_verified === true || payload.email_verified === "true";
  return { sub: payload.sub, email, emailVerified };
}
