import { findCity } from "@/lib/mia/gazetteer";
import type { CategorySlug } from "@/lib/types";
import type { MiaBrief, PlaceCardModel } from "@/lib/mia/types";

export function mapConfigured(): boolean {
  return Boolean(process.env.MAPBOX_TOKEN?.trim());
}

export async function describePlace(brief: MiaBrief): Promise<PlaceCardModel> {
  const city = brief.location ? findCity(brief.location) : null;
  const reminders = regulatoryReminders(brief.categories, brief.constraints);
  if (mapConfigured() && brief.location) {
    const geocoded = await geocode(brief.location);
    if (geocoded) {
      return {
        status: "geocoded",
        headline: geocoded.name,
        detail:
          "Point issu du géocodage. Ce n'est pas une autorisation de spectacle, ni une fiche de lieu vérifiée sur le terrain.",
        points: [
          {
            id: "geocode",
            name: geocoded.name,
            lat: geocoded.lat,
            lng: geocoded.lng,
            kind: "repere",
            caption: "Repère géocodé. Adéquation technique et réglementaire encore à vérifier.",
          },
        ],
        geography: "Repère cartographique seulement.",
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
    detail: mapConfigured()
      ? "Le géocodage n'a pas répondu. Le point est le centre-ville connu, pas un site de spectacle."
      : "La recherche de parcs, domaines ou stades n'est pas branchée. Le point est le centre-ville, pas un lieu validé.",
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
  const token = process.env.MAPBOX_TOKEN?.trim();
  if (!token) return null;
  const url = new URL(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`);
  url.searchParams.set("access_token", token);
  url.searchParams.set("limit", "1");
  url.searchParams.set("language", "fr");
  url.searchParams.set("country", "fr");
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      features?: { place_name?: string; center?: [number, number] }[];
    };
    const feature = payload.features?.[0];
    if (!feature?.center || feature.center.length < 2) return null;
    return {
      name: feature.place_name ?? query,
      lng: feature.center[0],
      lat: feature.center[1],
    };
  } catch {
    return null;
  }
}
