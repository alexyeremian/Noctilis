import type { CategorySlug } from "@/lib/types";
import { findCity } from "@/lib/mia/gazetteer";
import {
  emptyBrief,
  type IntakeSlot,
  type MiaAction,
  type MiaBrief,
  type MiaIntent,
} from "@/lib/mia/types";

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
    deferred: [...(previous.deferred ?? [])],
    dismissed: [...(previous.dismissed ?? [])],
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
  if (/\bciel\b|dans les airs/.test(lower) && !next.aesthetic) next.aesthetic = "Spectaculaire";
  if (/au milieu|autour des invités|parmi les invités|proche des gens/.test(lower) && !next.aesthetic) {
    next.aesthetic = "Immersif";
  }
  for (const slot of uncertainSlots(previous, text)) {
    if (!slotFilled(next, slot) && !next.deferred.includes(slot)) next.deferred.push(slot);
  }
  return next;
}

const SLOT_QUESTION: Record<IntakeSlot, string> = {
  event: "Pour quelle occasion préparez-vous cela ?",
  effect: "Quel effet cherchez-vous : le ciel, une façade, ou les invités au milieu du spectacle ?",
  location: "Où cela doit-il avoir lieu ?",
  date: "Avez-vous déjà une date, ou au moins une saison ?",
  attendees: "Combien de personnes environ seront là ?",
  budget: "Quel budget souhaitez-vous consacrer au spectacle ?",
};

/** Prochain sujet utile, sans reposer ce que la personne a laissé ouvert. */
export function nextSlot(brief: MiaBrief): IntakeSlot | null {
  const skip = new Set(brief.deferred ?? []);
  if (!brief.eventLabel && !skip.has("event")) return "event";
  if (!effectKnown(brief) && !skip.has("effect")) return "effect";
  if (!brief.location && !skip.has("location")) return "location";
  if (!brief.dateLabel && !skip.has("date")) return "date";
  if (brief.attendees === null && !skip.has("attendees")) return "attendees";
  if (brief.budgetEur === null && !skip.has("budget")) return "budget";
  return null;
}

export function effectKnown(brief: MiaBrief): boolean {
  return brief.categories.length > 0 || Boolean(brief.selectedShowSlug) || Boolean(brief.aesthetic);
}

function slotFilled(brief: MiaBrief, slot: IntakeSlot): boolean {
  if (slot === "event") return Boolean(brief.eventLabel);
  if (slot === "effect") return effectKnown(brief);
  if (slot === "location") return Boolean(brief.location);
  if (slot === "date") return Boolean(brief.dateLabel);
  if (slot === "attendees") return brief.attendees !== null;
  return brief.budgetEur !== null;
}

function uncertainSlots(previous: MiaBrief, text: string): IntakeSlot[] {
  const lower = text.toLowerCase();
  const unsure =
    /je ne sais pas|j'en sais rien|jen sais rien|aucune idée|aucune idee|pas encore|on verra|plus tard|je sais pas|pas fixé|pas fixee|pas fixée|pas décidé|pas decide|à voir|a voir|aucune date|pas de budget|budget ouvert|date ouverte|peu importe/.test(
      lower
    );
  if (!unsure) return [];
  const named: IntakeSlot[] = [];
  if (/date|saison|quand/.test(lower)) named.push("date");
  if (/budget|enveloppe/.test(lower)) named.push("budget");
  if (/lieu|ville|adresse/.test(lower)) named.push("location");
  if (/personne|invité|invite|jauge/.test(lower)) named.push("attendees");
  if (/occasion/.test(lower)) named.push("event");
  if (/effet|ambiance|ciel|façade|facade/.test(lower)) named.push("effect");
  if (named.length > 0) return named;
  const current = nextSlot(previous);
  return current ? [current] : [];
}

/** Une seule question à la fois, dans l'ordre utile pour choisir une prestation. */
export function intakeQuestion(brief: MiaBrief): string | null {
  const slot = nextSlot(brief);
  return slot ? SLOT_QUESTION[slot] : null;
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
