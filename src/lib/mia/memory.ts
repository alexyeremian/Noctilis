import { findCity } from "@/lib/mia/gazetteer";
import { getShowBySlug } from "@/data/shows";
import type { CategorySlug } from "@/lib/types";
import { emptyBrief, type MiaBrief } from "@/lib/mia/types";

const CATEGORIES: { slug: CategorySlug; pattern: RegExp }[] = [
  { slug: "drone-shows", pattern: /drone/ },
  { slug: "laser-shows", pattern: /laser/ },
  { slug: "mapping-video", pattern: /mapping|fa[cç]ade/ },
  { slug: "experiences-immersives", pattern: /immers/ },
  { slug: "spectacles-technologiques", pattern: /robot|holograph|automate/ },
];

const MONTHS = [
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

/** Retient ce que la personne vient de dire, sans rédiger la réponse. */
export function noteExplicitFacts(brief: MiaBrief, message: string): MiaBrief {
  const next = cloneBrief(brief);
  const lower = message.toLowerCase();

  const event = readEvent(lower);
  if (event) next.eventLabel = event;

  const attendees = readAttendees(lower);
  if (attendees !== null) next.attendees = attendees;

  const budget = readBudget(message);
  if (budget !== null) next.budgetEur = budget;

  const date = readDate(lower);
  if (date) next.dateLabel = date;

  const city = findCity(message);
  if (city) next.location = city.name;

  const categories = CATEGORIES.filter((item) => item.pattern.test(lower)).map((item) => item.slug);
  if (categories.length > 0) next.categories = [...new Set(categories)];

  if (/ch[âa]teau/.test(lower) && !next.constraints.includes("proche d'un château")) {
    next.constraints = [...next.constraints, "proche d'un château"];
  }
  if (/\bext[ée]rieur\b/.test(lower) && !next.constraints.includes("extérieur")) {
    next.constraints = [...next.constraints, "extérieur"];
  }
  if (/\bint[ée]rieur\b/.test(lower) && !next.constraints.includes("intérieur")) {
    next.constraints = [...next.constraints, "intérieur"];
  }

  if (/ajoute le transport/i.test(message) && !next.options.includes("Transport")) {
    next.options = [...next.options, "Transport"];
  }
  if (/sans transport/i.test(message)) next.options = next.options.filter((item) => item !== "Transport");
  if (/ajoute la coordination/i.test(message) && !next.options.includes("Coordination")) {
    next.options = [...next.options, "Coordination"];
  }
  if (/sans coordination/i.test(message)) next.options = next.options.filter((item) => item !== "Coordination");

  const rejects =
    /autre proposition|un autre spectacle|autre chose|pas celui|pas ça|pas ca|pas ce spectacle/.test(lower);
  if (rejects && next.selectedShowSlug) {
    next.dismissed = [...new Set([...next.dismissed, next.selectedShowSlug])];
    next.selectedShowSlug = null;
  }

  return next;
}

export type MemoryPatch = {
  eventLabel?: string;
  dateLabel?: string;
  location?: string;
  attendees?: number;
  budgetEur?: number;
  categories?: CategorySlug[];
  aesthetic?: string;
  constraints?: string[];
  selectedShowSlug?: string;
  dismissShowSlug?: string;
  decisions?: string[];
  unknowns?: string[];
  summary?: string;
  clear?: string[];
};

/** N'accepte une valeur que si la personne l'a dite, ou si elle est déjà dans le projet. */
export function applyMemoryPatch(
  brief: MiaBrief,
  patch: MemoryPatch,
  corpus: string
): { brief: MiaBrief; saved: string[]; rejected: string[] } {
  const next = cloneBrief(brief);
  const saved: string[] = [];
  const rejected: string[] = [];
  const clear = new Set(patch.clear ?? []);

  const keep = (field: string, value: string) => grounded(value, corpus) || grounded(value, corpusOf(brief));

  if (clear.has("eventLabel")) {
    next.eventLabel = null;
    saved.push("eventLabel");
  } else if (typeof patch.eventLabel === "string" && patch.eventLabel.trim()) {
    const value = clip(patch.eventLabel, 160);
    if (keep("eventLabel", value)) {
      next.eventLabel = value;
      saved.push("eventLabel");
    } else rejected.push("eventLabel");
  }

  if (clear.has("dateLabel")) {
    next.dateLabel = null;
    saved.push("dateLabel");
  } else if (typeof patch.dateLabel === "string" && patch.dateLabel.trim()) {
    const value = clip(patch.dateLabel, 80);
    if (keep("dateLabel", value)) {
      next.dateLabel = value;
      saved.push("dateLabel");
    } else rejected.push("dateLabel");
  }

  if (clear.has("location")) {
    next.location = null;
    saved.push("location");
  } else if (typeof patch.location === "string" && patch.location.trim()) {
    const value = clip(patch.location, 80);
    if (keep("location", value)) {
      next.location = value;
      saved.push("location");
    } else rejected.push("location");
  }

  if (clear.has("attendees")) {
    next.attendees = null;
    saved.push("attendees");
  } else if (typeof patch.attendees === "number" && Number.isInteger(patch.attendees)) {
    if (patch.attendees >= 1 && patch.attendees <= 100_000 && numberGrounded(patch.attendees, corpus)) {
      next.attendees = patch.attendees;
      saved.push("attendees");
    } else rejected.push("attendees");
  }

  if (clear.has("budgetEur")) {
    next.budgetEur = null;
    saved.push("budgetEur");
  } else if (typeof patch.budgetEur === "number" && Number.isInteger(patch.budgetEur)) {
    if (patch.budgetEur >= 0 && patch.budgetEur <= 10_000_000 && numberGrounded(patch.budgetEur, corpus)) {
      next.budgetEur = patch.budgetEur;
      saved.push("budgetEur");
    } else rejected.push("budgetEur");
  }

  if (Array.isArray(patch.categories) && patch.categories.length > 0) {
    const known = patch.categories.filter((slug) => CATEGORIES.some((item) => item.slug === slug));
    const allowed = known.filter((slug) => categoryGrounded(slug, corpus) || next.categories.includes(slug));
    if (allowed.length > 0) {
      next.categories = [...new Set(allowed)];
      saved.push("categories");
    } else rejected.push("categories");
  }

  if (typeof patch.aesthetic === "string" && patch.aesthetic.trim() && keep("aesthetic", patch.aesthetic)) {
    next.aesthetic = clip(patch.aesthetic, 80);
    saved.push("aesthetic");
  }

  if (Array.isArray(patch.constraints)) {
    const fresh = patch.constraints
      .filter((item) => typeof item === "string" && keep("constraint", item))
      .map((item) => clip(item, 120))
      .slice(0, 8);
    if (fresh.length > 0) {
      next.constraints = [...new Set([...next.constraints, ...fresh])].slice(0, 8);
      saved.push("constraints");
    }
  }

  if (typeof patch.dismissShowSlug === "string" && getShowBySlug(patch.dismissShowSlug)) {
    next.dismissed = [...new Set([...next.dismissed, patch.dismissShowSlug])];
    if (next.selectedShowSlug === patch.dismissShowSlug) next.selectedShowSlug = null;
    saved.push("dismissed");
  }

  if (clear.has("selectedShowSlug")) {
    next.selectedShowSlug = null;
    saved.push("selectedShowSlug");
  } else if (typeof patch.selectedShowSlug === "string") {
    if (getShowBySlug(patch.selectedShowSlug) && !next.dismissed.includes(patch.selectedShowSlug)) {
      next.selectedShowSlug = patch.selectedShowSlug;
      saved.push("selectedShowSlug");
    } else rejected.push("selectedShowSlug");
  }

  if (Array.isArray(patch.decisions)) {
    const lines = patch.decisions
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => clip(item, 180))
      .slice(0, 8);
    if (lines.length > 0) {
      next.decisions = [...new Set([...next.decisions, ...lines])].slice(-12);
      saved.push("decisions");
    }
  }

  if (Array.isArray(patch.unknowns)) {
    next.unknowns = patch.unknowns
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => clip(item, 160))
      .slice(0, 8);
    saved.push("unknowns");
  }

  if (typeof patch.summary === "string" && patch.summary.trim()) {
    next.summary = clip(patch.summary, 1200);
    saved.push("summary");
  }

  return { brief: next, saved, rejected };
}

export function renderMemory(brief: MiaBrief): string {
  const line = (label: string, value: string | number | null) =>
    `- ${label} : ${value === null || value === "" ? "inconnu" : value}`;
  return [
    line("Événement", brief.eventLabel),
    line("Date", brief.dateLabel),
    line("Lieu", brief.location),
    line("Participants", brief.attendees),
    line("Budget €", brief.budgetEur),
    line("Catégories", brief.categories.join(", ") || null),
    line("Effet recherché", brief.aesthetic),
    line("Contraintes", brief.constraints.join(" ; ") || null),
    line("Spectacle retenu", brief.selectedShowSlug),
    line("Spectacles écartés", brief.dismissed.join(", ") || null),
    line("Options non chiffrées", brief.options.join(", ") || null),
    brief.decisions.length > 0 ? `Décisions :\n${brief.decisions.map((item) => `- ${item}`).join("\n")}` : "Décisions : aucune.",
    brief.unknowns.length > 0 ? `Encore ouvert :\n${brief.unknowns.map((item) => `- ${item}`).join("\n")}` : "Encore ouvert : rien de noté.",
    brief.summary ? `Résumé des échanges plus anciens : ${brief.summary}` : "Résumé des échanges plus anciens : aucun.",
  ].join("\n");
}

export function cloneBrief(brief: MiaBrief): MiaBrief {
  return {
    ...emptyBrief(),
    ...brief,
    categories: [...(brief.categories ?? [])],
    constraints: [...(brief.constraints ?? [])],
    options: [...(brief.options ?? [])],
    deferred: [...(brief.deferred ?? [])],
    dismissed: [...(brief.dismissed ?? [])],
    decisions: [...(brief.decisions ?? [])],
    unknowns: [...(brief.unknowns ?? [])],
    summary: brief.summary ?? "",
  };
}

function readEvent(lower: string): string | null {
  const company = /entreprise|soci[ée]t[ée]|bo[îi]te/.test(lower);
  const anniversary = /anniversaire|\d+\s*ans/.test(lower);
  if (company && anniversary) return "anniversaire d'entreprise";
  if (/mariage/.test(lower)) return "mariage";
  if (company) return "événement d'entreprise";
  if (/mairie|collectivit/.test(lower)) return "événement de collectivité";
  if (/inaugur/.test(lower)) return "inauguration";
  if (/gala/.test(lower)) return "gala";
  if (/festival|concert/.test(lower)) return "festival";
  if (anniversary) return "anniversaire";
  if (/lancement/.test(lower)) return "lancement";
  return null;
}

function readAttendees(lower: string): number | null {
  const match = lower.match(/(\d{1,6})\s*(personnes|participants|invit[ée]s|spectateurs)/);
  if (!match) return null;
  const value = Number(match[1]);
  return value >= 1 && value <= 100_000 ? value : null;
}

function readBudget(message: string): number | null {
  const contextual = message.match(
    /(?:budget|d[ée]passer|plafond|maximum|max(?:imum)?|seulement|pas plus de)\D{0,30}(\d{1,3}(?:[ \u00a0.]\d{3})+|\d{2,7})/
  );
  const priced = message.match(/(\d{1,3}(?:[ \u00a0.]\d{3})+|\d{2,7})\s*(?:€|euros)/i);
  const source = contextual?.[1] ?? priced?.[1];
  if (!source) return null;
  const value = Number(source.replace(/[ \u00a0.]/g, ""));
  if (!Number.isInteger(value) || value < 0 || value > 10_000_000) return null;
  return value;
}

function readDate(lower: string): string | null {
  const month = MONTHS.join("|");
  const match = lower.match(new RegExp(`(\\d{1,2})\\s+(${month})(?:\\s+(20\\d{2}))?`));
  if (!match) return null;
  return match[0];
}

function grounded(value: string, corpus: string): boolean {
  const needle = normalize(value);
  if (needle.length < 3) return false;
  return normalize(corpus).includes(needle);
}

function numberGrounded(value: number, corpus: string): boolean {
  return corpus.replace(/[ \u00a0.]/g, "").includes(String(value));
}

function categoryGrounded(slug: CategorySlug, corpus: string): boolean {
  const cue = CATEGORIES.find((item) => item.slug === slug);
  return Boolean(cue && cue.pattern.test(corpus.toLowerCase()));
}

function corpusOf(brief: MiaBrief): string {
  return [
    brief.eventLabel,
    brief.dateLabel,
    brief.location,
    brief.aesthetic,
    brief.summary,
    ...brief.constraints,
    ...brief.decisions,
    String(brief.attendees ?? ""),
    String(brief.budgetEur ?? ""),
  ].join("\n");
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function clip(value: string, max: number): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed.length <= max ? trimmed : trimmed.slice(0, max);
}
