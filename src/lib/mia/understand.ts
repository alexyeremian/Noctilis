import type { CategorySlug } from "@/lib/types";
import { findCity } from "@/lib/mia/gazetteer";
import { emptyBrief, type MiaAction, type MiaBrief, type MiaIntent } from "@/lib/mia/types";

const CATEGORY_WORDS: { slug: CategorySlug; words: string[] }[] = [
  { slug: "drone-shows", words: ["drone", "drones", "essaim"] },
  { slug: "laser-shows", words: ["laser", "lasers"] },
  { slug: "mapping-video", words: ["mapping", "façade", "facade", "projection"] },
  { slug: "experiences-immersives", words: ["immers", "immersif", "immersive"] },
  {
    slug: "spectacles-technologiques",
    words: ["hologram", "led", "interacti", "technolog"],
  },
];

export function parseBudget(text: string): number | null {
  const compact = text.replace(/\u00a0/g, " ");
  const thousands = compact.match(/(\d+(?:[.,]\d+)?)\s*k\b/i);
  if (thousands) {
    return Math.round(Number(thousands[1].replace(",", ".")) * 1000);
  }
  const amount = compact.match(
    /(\d{1,3}(?:[ .]\d{3})+|\d{4,7})\s*(?:€|eur|euros)/i
  );
  if (!amount) return null;
  const value = Number(amount[1].replace(/[ .]/g, ""));
  return Number.isFinite(value) ? value : null;
}

export function parseAttendees(text: string): number | null {
  const match = text.match(
    /(\d[\d\s\u00a0.]*)\s*(personnes|invités|invites|participants|spectateurs)/i
  );
  if (!match) return null;
  const value = Number(match[1].replace(/[\s\u00a0.]/g, ""));
  return Number.isFinite(value) ? value : null;
}

export function parseDate(text: string): string | null {
  const numeric = text.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (numeric) return `${numeric[1]}/${numeric[2]}/${numeric[3]}`;
  const months = [
    "janvier",
    "février",
    "fevrier",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "aout",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
    "decembre",
  ];
  const lower = text.toLowerCase();
  const named = months.find((month) => lower.includes(month));
  if (named) {
    const day = lower.match(new RegExp(`(\\d{1,2})\\s+${named}`));
    return day ? `${day[1]} ${named}` : named;
  }
  const season = ["printemps", "été", "ete", "automne", "hiver"].find((item) => lower.includes(item));
  if (season === "ete") return "été";
  return season ?? null;
}

function categoriesIn(text: string): CategorySlug[] {
  const lower = text.toLowerCase();
  return CATEGORY_WORDS.filter((entry) => entry.words.some((word) => lower.includes(word))).map(
    (entry) => entry.slug
  );
}

function eventLabel(text: string): string | null {
  const lower = text.toLowerCase();
  const pairs: [string, string][] = [
    ["inauguration", "Inauguration"],
    ["entreprise", "Événement d'entreprise"],
    ["soirée", "Soirée"],
    ["soiree", "Soirée"],
    ["gala", "Gala"],
    ["mariage", "Mariage"],
    ["festival", "Festival"],
    ["collectivit", "Collectivité"],
    ["mairie", "Collectivité"],
    ["lancement", "Lancement"],
    ["anniversaire", "Anniversaire"],
    ["convention", "Convention"],
    ["conférence", "Conférence"],
    ["conference", "Conférence"],
    ["fête", "Fête"],
    ["fete", "Fête"],
    ["privé", "Événement privé"],
    ["prive", "Événement privé"],
  ];
  const found = pairs.find(([needle]) => lower.includes(needle));
  return found ? found[1] : null;
}

export function detectIntent(text: string, action?: MiaAction): MiaIntent {
  if (action?.type === "compare") return "compare";
  if (action?.type === "quote_show") return "quote";
  if (action?.type === "places") return "places";
  const lower = text.toLowerCase();
  if (/compar/.test(lower)) return "compare";
  if (/devis|chiffr|combien ça|combien ca|budget/.test(lower) && /devis|chiffr|estimation/.test(lower)) {
    return "quote";
  }
  if (/\bdevis\b/.test(lower)) return "quote";
  if (/concept/.test(lower)) return "concepts";
  if (/lieu|endroit|parc|stade|près de|pres de|proche|où |ou organiser|carte/.test(lower)) {
    return "places";
  }
  if (/finalement|plutôt|plutot|préfère|prefere/.test(lower)) return "update";
  return "discover";
}

export function mergeBrief(previous: MiaBrief, text: string, action?: MiaAction): MiaBrief {
  const next: MiaBrief = {
    ...previous,
    categories: [...previous.categories],
    constraints: [...previous.constraints],
    options: [...previous.options],
  };
  const lower = text.toLowerCase();
  const foundCategories = categoriesIn(text);
  const replacing = /finalement|plutôt|plutot|préfère|prefere/.test(lower);
  if (foundCategories.length > 0) {
    next.categories = replacing ? foundCategories : unique([...next.categories, ...foundCategories]);
  }
  const event = eventLabel(text);
  if (event) next.eventLabel = event;
  const budget = parseBudget(text);
  if (budget !== null) next.budgetEur = budget;
  const attendees = parseAttendees(text);
  if (attendees !== null) next.attendees = attendees;
  const date = parseDate(text);
  if (date) next.dateLabel = date;
  const city = findCity(text);
  if (city) next.location = city.name;
  if (/pyro|feu d'artifice|feu d’artifice/.test(lower) && !next.constraints.includes("pyrotechnie")) {
    next.constraints.push("pyrotechnie");
  }
  if (/futuriste|spectaculaire|impressionnant|immersif/.test(lower)) {
    next.aesthetic = lower.includes("futur")
      ? "Futuriste"
      : lower.includes("immers")
        ? "Immersif"
        : "Spectaculaire";
  }
  if (action?.type === "select_show" || action?.type === "quote_show") {
    next.selectedShowSlug = action.slug;
  }
  if (/transport/.test(lower) && !next.options.includes("Transport")) next.options.push("Transport");
  if (/coordination/.test(lower) && !next.options.includes("Coordination")) {
    next.options.push("Coordination");
  }
  if (/sans transport/.test(lower)) next.options = next.options.filter((item) => item !== "Transport");
  if (/sans coordination/.test(lower)) {
    next.options = next.options.filter((item) => item !== "Coordination");
  }
  return next;
}

/** Une seule question à la fois, dans l'ordre utile pour choisir une prestation. */
export function intakeQuestion(brief: MiaBrief): string | null {
  if (!brief.eventLabel) return "Pour quelle occasion préparez-vous cela ?";
  if (brief.categories.length === 0 && !brief.selectedShowSlug && !brief.aesthetic) {
    return "Quel effet cherchez-vous : le ciel, une façade, ou les invités au milieu du spectacle ?";
  }
  if (!brief.location) return "Où cela doit-il avoir lieu ?";
  if (!brief.dateLabel) return "Avez-vous déjà une date, ou au moins une saison ?";
  if (brief.attendees === null) return "Combien de personnes environ seront là ?";
  if (brief.budgetEur === null) return "Quel budget souhaitez-vous consacrer au spectacle ?";
  return null;
}

export function missingQuestion(brief: MiaBrief, intent: MiaIntent): string | null {
  if (intent === "places" && !brief.location) {
    return "Dans quelle ville, ou près de quel lieu ?";
  }
  if (intent === "quote" && brief.categories.length === 0 && !brief.selectedShowSlug) {
    return "Quel spectacle dois-je chiffrer ?";
  }
  if (intent === "compare" || intent === "concepts") return null;
  return intakeQuestion(brief);
}

export function freshBrief(): MiaBrief {
  return emptyBrief();
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}
