import { findCity } from "@/lib/mia/gazetteer";
import type { CategorySlug } from "@/lib/types";
import type { MiaBrief, PlaceCardModel } from "@/lib/mia/types";

export async function describePlace(brief: MiaBrief): Promise<PlaceCardModel> {
  const city = brief.location ? findCity(brief.location) : null;
  const reminders = regulatoryReminders(brief.categories, brief.constraints);
  if (brief.location) {
    const geocoded = await geocode(brief.location);
    if (geocoded) {
      return {
        status: "geocoded",
        headline: geocoded.name,
        detail:
          "Point issu de la Géoplateforme, Base Adresse Nationale. Ce n'est pas une autorisation de spectacle, ni une fiche de lieu vérifiée sur le terrain.",
        points: [
          {
            id: "geocode",
            name: geocoded.name,
            lat: geocoded.lat,
            lng: geocoded.lng,
            kind: "repere",
            caption: "Repère officiel de l'adresse ou de la commune. Adéquation technique et réglementaire encore à vérifier.",
          },
        ],
        geography: "Coordonnées de la Base Adresse Nationale. Distance vers un site de spectacle : non calculée.",
        technical: "Non évaluée : superficie, obstacles et accès ne sont pas connus.",
        regulatory: "Non instruite. Un terrain visible n'autorise pas le spectacle.",
        reminders,
      };
    }
  }

  if (!city) {
    return {
      status: "unavailable",
      headline: "Aucun lieu proposé",
      detail: brief.location
        ? `Je ne connais pas de coordonnées pour « ${brief.location} ». Je n'en invente pas.`
        : "La recherche de lieux n'est pas lancée : il manque une ville ou une adresse.",
      points: [],
      geography: "Non établie.",
      technical: "Non évaluée.",
      regulatory: "Non instruite.",
      reminders,
    };
  }

  return {
    status: "reference",
    headline: `Centre de ${city.name}`,
    detail:
      "La Géoplateforme n'a pas répondu. Le point est le centre-ville connu, pas un site de spectacle.",
    points: [
      {
        id: city.name,
        name: `Centre de ${city.name}`,
        lat: city.lat,
        lng: city.lng,
        kind: "repere",
        caption: "Repère de centre-ville. Ni superficie, ni autorisation, ni accès ne sont connus.",
      },
    ],
    geography: "Repère de ville seulement. Distance vers un site réel : non calculée.",
    technical: "Inconnue : emprise, obstacles, stationnement, réseaux.",
    regulatory: "À instruire séparément. Rien ici ne vaut autorisation.",
    reminders,
  };
}

function regulatoryReminders(categories: CategorySlug[], constraints: string[]): string[] {
  const notes = [
    "L'adéquation géographique, la faisabilité technique et la faisabilité réglementaire sont trois sujets distincts.",
  ];
  if (categories.includes("drone-shows")) {
    notes.push("Drones : contraintes aéronautiques et autorisations (DGAC, préfecture, mairie) à vérifier. Le repère ne les tranche pas.");
  } else if (categories.length === 0) {
    notes.push("Si le spectacle inclut des drones, les contraintes aéronautiques et les autorisations restent à instruire.");
  }
  if (categories.includes("mapping-video")) {
    notes.push("Mapping : accord du propriétaire du bâtiment, recul et alimentation à confirmer.");
  }
  if (categories.includes("laser-shows")) {
    notes.push("Lasers : classe, public et voisinage aérien à faire valider.");
  }
  if (constraints.includes("pyrotechnie")) {
    notes.push("Pyrotechnie : régime d'autorisation propre, non déduit du terrain.");
  }
  return notes;
}

async function geocode(query: string): Promise<{ name: string; lat: number; lng: number } | null> {
  const url = new URL("https://data.geopf.fr/geocodage/search");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "1");
  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "NOCTILIS/1.0 (contact@noctilis.fr)",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      features?: {
        geometry?: { coordinates?: [number, number] };
        properties?: { label?: string; score?: number };
      }[];
    };
    const feature = payload.features?.[0];
    const coordinates = feature?.geometry?.coordinates;
    if (!coordinates || coordinates.length < 2) return null;
    const [lng, lat] = coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (typeof feature.properties?.score === "number" && feature.properties.score < 0.5) return null;
    return {
      name: feature.properties?.label?.trim() || query,
      lat,
      lng,
    };
  } catch {
    return null;
  }
}
