import { takeBudget } from "@/lib/rate-limit";

const HOUR_MS = 60 * 60 * 1000;

/** Modèle optionnel. Sans clé, Mia reste sur le catalogue. */
export async function polishText(text: string, userId: string): Promise<string> {
  const key = process.env.MIA_API_KEY?.trim();
  const url = process.env.MIA_API_URL?.trim();
  if (!key || !url) return text;
  const allowed = takeBudget([
    { key: `mia-model:${userId}`, max: 6, windowMs: HOUR_MS },
    { key: "mia-model:all", max: 40, windowMs: HOUR_MS },
  ]);
  if (!allowed) return text;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.MIA_MODEL?.trim() || "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 180,
        messages: [
          {
            role: "system",
            content:
              "Réécris en deux phrases françaises. N'ajoute aucun lieu, prix, pourcentage, entreprise ou spectacle absent du texte. Réponds uniquement par le texte.",
          },
          { role: "user", content: text.slice(0, 800) },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return text;
    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const next = payload.choices?.[0]?.message?.content?.trim();
    if (!next || next.length > 600) return text;
    return next;
  } catch {
    return text;
  }
}
