import { findCity } from "@/lib/mia/gazetteer";
import type { CategorySlug } from "@/lib/types";
import type { MiaBrief, PlaceCardModel } from "@/lib/mia/types";

export async function describePlace(brief: MiaBrief): Promise<PlaceCardModel> {
  const city = brief.location ? findCity(brief.location) : null;
  const reminders = regulatoryReminders(brief.categories, brief.constraints);
  if (brief.location) {
    const geocoded = await geocodeTrusted(brief.location);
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

export function regulatoryReminders(categories: CategorySlug[], constraints: string[]): string[] {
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

const GENERIC = new Set([
  "chateau", "domaine", "allee", "avenue", "boulevard", "chemin", "place", "route", "salle", "parc", "jardin", "jardins",
  "centre", "ville", "pres", "proche", "cote", "plage", "port", "musee", "eglise", "abbaye", "mairie", "hotel", "lieu",
  "dans", "pour", "avec", "sur", "les", "des", "une", "aux", "rue", "quai", "cours", "saint", "sainte",
]);

function plain(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function distinctive(query: string): string[] {
  return plain(query)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 4 && !GENERIC.has(word));
}

/**
 * La Base Adresse Nationale cherche des adresses, pas des monuments : « Château de Chambord »
 * peut renvoyer une « Allée du Château » ailleurs. Un résultat n'est gardé que s'il contient
 * un mot distinctif de la demande ; sinon on recherche ces seuls mots.
 */
export async function geocodeTrusted(query: string): Promise<{ name: string; lat: number; lng: number } | null> {
  const words = distinctive(query);
  const matches = (name: string) => {
    const tokens = plain(name).split(/[^a-z0-9]+/);
    return words.some((word) => tokens.includes(word));
  };
  const direct = await geocodeCandidates(query);
  if (words.length === 0) return direct[0] ?? null;
  const exact = direct.find((item) => matches(item.name));
  if (exact) return exact;
  const short = words.join(" ");
  const towns = await geocodeCandidates(short, "municipality");
  const town = towns.find((item) => matches(item.name));
  if (town) return town;
  const loose = await geocodeCandidates(short);
  return loose.find((item) => matches(item.name)) ?? null;
}

export async function geocode(query: string): Promise<{ name: string; lat: number; lng: number } | null> {
  return (await geocodeCandidates(query))[0] ?? null;
}

async function geocodeCandidates(
  query: string,
  type?: "municipality"
): Promise<{ name: string; lat: number; lng: number }[]> {
  const url = new URL("https://data.geopf.fr/geocodage/search");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "5");
  if (type) url.searchParams.set("type", type);
  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "NOCTILIS/1.0 (contact@noctilis.fr)",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      features?: {
        geometry?: { coordinates?: [number, number] };
        properties?: { label?: string; score?: number; type?: string; postcode?: string; context?: string };
      }[];
    };
    return (payload.features ?? []).flatMap((feature) => {
      const coordinates = feature.geometry?.coordinates;
      if (!coordinates || coordinates.length < 2) return [];
      const [lng, lat] = coordinates;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
      const props = feature.properties ?? {};
      if (typeof props.score === "number" && props.score < 0.5) return [];
      const label = props.label?.trim() || query;
      const department = props.context?.split(",")[1]?.trim();
      const name =
        props.type === "municipality" && props.postcode
          ? `${label} (${props.postcode}${department ? `, ${department}` : ""})`
          : label;
      return [{ name, lat, lng }];
    });
  } catch {
    return [];
  }
}
