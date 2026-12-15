import { z } from "zod";
import { getShowBySlug, SHOWS } from "@/data/shows";
import type { MiaBrief } from "@/lib/mia/types";
import type { CategorySlug, Show } from "@/lib/types";

/*
 * La présentation stocke des décisions (spectacles, style, palette), jamais des faits.
 * Prix, délais et contraintes sont relus dans le catalogue à chaque rendu.
 */

export const DECK_STYLES = ["onirique", "elegant", "futuriste", "festif", "intime"] as const;
export type DeckStyle = (typeof DECK_STYLES)[number];

export const DECK_EFFECTS = ["drones", "lasers", "mapping", "immersif", "scene"] as const;
export type DeckEffect = (typeof DECK_EFFECTS)[number];

const HEX = /^#[0-9a-fA-F]{6}$/;

export type DeckColors = { night: string; primary: string; secondary: string; accent: string };
export type DeckPalette = { name: string; colors: DeckColors };

export type MiaDeck = {
  version: number;
  title: string;
  tagline: string;
  style: DeckStyle;
  palette: DeckPalette;
  showSlugs: string[];
  budgetMode: "standard" | "econome";
  notes: string[];
  /** Lieu saisi dans le Studio ; sinon celui de la mémoire du projet. */
  placeQuery?: string | null;
  place?: DeckPlace | null;
};

export type DeckPlace = {
  query: string;
  label: string;
  lat: number;
  lng: number;
  source: "geoplateforme" | "reference";
};

export const PALETTES: DeckPalette[] = [
  { name: "Nuit royale", colors: { night: "#07060f", primary: "#8b5cf6", secondary: "#38bdf8", accent: "#f5d0fe" } },
  { name: "Cryo", colors: { night: "#03070d", primary: "#22d3ee", secondary: "#6366f1", accent: "#e0f2fe" } },
  { name: "Or et ivoire", colors: { night: "#0c0a08", primary: "#d4b483", secondary: "#f5efe6", accent: "#a78bfa" } },
  { name: "Aurore", colors: { night: "#0b0710", primary: "#f472b6", secondary: "#fb923c", accent: "#fde68a" } },
  { name: "Braise", colors: { night: "#0d0705", primary: "#f97316", secondary: "#e11d48", accent: "#fde68a" } },
  { name: "Émeraude", colors: { night: "#040b0a", primary: "#34d399", secondary: "#0ea5e9", accent: "#d1fae5" } },
];

const STYLE_META: Record<DeckStyle, { label: string; mood: string; keywords: string[]; palette: string; tagline: string; categories: CategorySlug[] }> = {
  onirique: {
    label: "Onirique",
    mood: "Une nuit qui se raconte lentement : la lumière apparaît, se transforme, puis laisse le ciel au silence.",
    keywords: ["Halo", "Lenteur", "Ciel profond", "Révélation"],
    palette: "Nuit royale",
    tagline: "Une nuit qui se souvient de vous.",
    categories: ["drone-shows", "mapping-video", "experiences-immersives"],
  },
  elegant: {
    label: "Élégant",
    mood: "Peu d'effets, bien placés. Des lignes nettes, une lumière chaude, un final retenu plutôt que spectaculaire.",
    keywords: ["Sobriété", "Or pâle", "Architecture", "Silence"],
    palette: "Or et ivoire",
    tagline: "La lumière comme une signature.",
    categories: ["mapping-video", "drone-shows", "laser-shows"],
  },
  futuriste: {
    label: "Futuriste",
    mood: "Géométries précises, faisceaux tendus, formations qui se recomposent. Une précision presque technique, froide et lumineuse.",
    keywords: ["Géométrie", "Faisceaux", "Synchronisation", "Précision"],
    palette: "Cryo",
    tagline: "Le ciel, recalculé.",
    categories: ["drone-shows", "laser-shows", "spectacles-technologiques"],
  },
  festif: {
    label: "Festif",
    mood: "Rythme soutenu, couleurs franches, un final qui fait se lever le public.",
    keywords: ["Rythme", "Éclat", "Partage", "Final"],
    palette: "Aurore",
    tagline: "Tout le monde lève les yeux en même temps.",
    categories: ["laser-shows", "drone-shows", "experiences-immersives"],
  },
  intime: {
    label: "Intime",
    mood: "Une lumière proche, à hauteur d'invités. On traverse l'expérience plutôt que de la regarder de loin.",
    keywords: ["Proximité", "Chaleur", "Murmure", "Immersion"],
    palette: "Braise",
    tagline: "Une lumière à hauteur de regard.",
    categories: ["experiences-immersives", "laser-shows", "mapping-video"],
  },
};

const EFFECT_CATEGORY: Record<DeckEffect, CategorySlug> = {
  drones: "drone-shows",
  lasers: "laser-shows",
  mapping: "mapping-video",
  immersif: "experiences-immersives",
  scene: "spectacles-technologiques",
};

const EFFECT_LABEL: Record<DeckEffect, string> = {
  drones: "drones",
  lasers: "laser",
  mapping: "mapping",
  immersif: "expérience immersive",
  scene: "scène technologique",
};

const colorsSchema = z.object({
  night: z.string().regex(HEX),
  primary: z.string().regex(HEX),
  secondary: z.string().regex(HEX),
  accent: z.string().regex(HEX),
});

export const deckOpSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("compose"), style: z.enum(DECK_STYLES).optional() }),
  z.object({ op: z.literal("set_style"), style: z.enum(DECK_STYLES) }),
  z.object({
    op: z.literal("set_palette"),
    preset: z.string().max(40).optional(),
    colors: colorsSchema.optional(),
  }),
  z.object({ op: z.literal("shift_palette") }),
  z.object({ op: z.literal("add_effect"), effect: z.enum(DECK_EFFECTS) }),
  z.object({ op: z.literal("remove_effect"), effect: z.enum(DECK_EFFECTS) }),
  z.object({ op: z.literal("add_show"), slug: z.string().max(80) }),
  z.object({ op: z.literal("remove_show"), slug: z.string().max(80) }),
  z.object({ op: z.literal("swap_show"), from: z.string().max(80), to: z.string().max(80) }),
  z.object({ op: z.literal("budget_variant"), mode: z.enum(["econome", "standard"]) }),
  z.object({ op: z.literal("refresh") }),
  z.object({ op: z.literal("set_place"), query: z.string().trim().min(2).max(120) }),
  z.object({
    op: z.literal("set_title"),
    title: z.string().trim().min(1).max(80).optional(),
    tagline: z.string().trim().min(1).max(140).optional(),
  }),
]);

export type DeckOp = z.infer<typeof deckOpSchema>;
export const deckOpsSchema = z.array(deckOpSchema).min(1).max(6);

const storedDeckSchema = z.object({
  version: z.number().int().nonnegative(),
  title: z.string().max(80),
  tagline: z.string().max(140),
  style: z.enum(DECK_STYLES),
  palette: z.object({ name: z.string().max(40), colors: colorsSchema }),
  showSlugs: z.array(z.string()).max(4),
  budgetMode: z.enum(["standard", "econome"]),
  notes: z.array(z.string()).max(8),
  placeQuery: z.string().max(120).nullable().optional(),
  place: z
    .object({
      query: z.string().max(120),
      label: z.string().max(200),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      source: z.enum(["geoplateforme", "reference"]),
    })
    .nullable()
    .optional(),
});

export function readStoredDeck(value: unknown): MiaDeck | null {
  const parsed = storedDeckSchema.safeParse(typeof value === "string" ? safeJson(value) : value);
  if (!parsed.success) return null;
  return { ...parsed.data, showSlugs: parsed.data.showSlugs.filter((slug) => Boolean(getShowBySlug(slug))) };
}

export type DeckApplyResult = { deck: MiaDeck; notes: string[] };

export function applyDeckOps(current: MiaDeck | null, brief: MiaBrief, ops: DeckOp[]): DeckApplyResult {
  let deck = current ?? composeDeck(brief);
  const notes: string[] = [];
  for (const op of ops) {
    const step = applyOne(deck, brief, op);
    deck = step.deck;
    notes.push(...step.notes);
  }
  return { deck: { ...deck, version: (current?.version ?? 0) + 1, notes: notes.slice(0, 8) }, notes };
}

export function composeDeck(brief: MiaBrief, style?: DeckStyle): MiaDeck {
  const chosenStyle = style ?? styleFromBrief(brief);
  const meta = STYLE_META[chosenStyle];
  const categories = brief.categories.length > 0 ? brief.categories : meta.categories;
  const slugs: string[] = [];
  const selected = brief.selectedShowSlug ? getShowBySlug(brief.selectedShowSlug) : null;
  if (selected) slugs.push(selected.slug);
  for (const category of categories) {
    if (slugs.length >= 3) break;
    if (slugs.some((slug) => getShowBySlug(slug)?.category === category)) continue;
    const pick = bestInCategory(category, brief, slugs, "standard");
    if (pick) slugs.push(pick.slug);
  }
  return {
    version: 0,
    title: (brief.eventLabel ?? "Votre soirée").slice(0, 80),
    tagline: meta.tagline,
    style: chosenStyle,
    palette: paletteByName(meta.palette),
    showSlugs: slugs,
    budgetMode: "standard",
    notes: [],
  };
}

function applyOne(deck: MiaDeck, brief: MiaBrief, op: DeckOp): DeckApplyResult {
  switch (op.op) {
    case "compose": {
      const fresh = composeDeck(brief, op.style ?? deck.style);
      return {
        deck: { ...fresh, title: deck.title || fresh.title, placeQuery: deck.placeQuery, place: deck.place },
        notes: ["Présentation recomposée depuis le catalogue."],
      };
    }
    case "set_style": {
      const meta = STYLE_META[op.style];
      return {
        deck: { ...deck, style: op.style, palette: paletteByName(meta.palette), tagline: meta.tagline },
        notes: [`Direction ${meta.label.toLowerCase()}, palette ${meta.palette}.`],
      };
    }
    case "set_palette": {
      if (op.colors) return { deck: { ...deck, palette: { name: "Sur mesure", colors: op.colors } }, notes: ["Palette sur mesure."] };
      const preset = op.preset ? PALETTES.find((item) => normalize(item.name) === normalize(op.preset ?? "")) : null;
      if (!preset) return { deck, notes: ["Cette palette n'existe pas. Palettes disponibles : " + PALETTES.map((item) => item.name).join(", ") + "."] };
      return { deck: { ...deck, palette: preset }, notes: [`Palette ${preset.name}.`] };
    }
    case "shift_palette": {
      const index = PALETTES.findIndex((item) => item.name === deck.palette.name);
      const next = PALETTES[(index + 1) % PALETTES.length];
      return { deck: { ...deck, palette: next }, notes: [`Palette ${next.name}.`] };
    }
    case "add_effect": {
      const category = EFFECT_CATEGORY[op.effect];
      if (deck.showSlugs.some((slug) => getShowBySlug(slug)?.category === category)) {
        return { deck, notes: [`La présentation contient déjà un spectacle ${EFFECT_LABEL[op.effect]}.`] };
      }
      const pick = bestInCategory(category, brief, deck.showSlugs, deck.budgetMode);
      if (!pick) return { deck, notes: [`Le catalogue n'a pas de spectacle ${EFFECT_LABEL[op.effect]} disponible pour ce projet.`] };
      const slugs = deck.showSlugs.length >= 4 ? [...deck.showSlugs.slice(0, 3), pick.slug] : [...deck.showSlugs, pick.slug];
      return { deck: { ...deck, showSlugs: slugs }, notes: [`${pick.title} ajouté (${pick.priceLabel}).`] };
    }
    case "remove_effect": {
      const category = EFFECT_CATEGORY[op.effect];
      const slugs = deck.showSlugs.filter((slug) => getShowBySlug(slug)?.category !== category);
      if (slugs.length === deck.showSlugs.length) return { deck, notes: [`Aucun spectacle ${EFFECT_LABEL[op.effect]} à retirer.`] };
      return { deck: { ...deck, showSlugs: slugs }, notes: [`Spectacle ${EFFECT_LABEL[op.effect]} retiré.`] };
    }
    case "add_show": {
      const show = getShowBySlug(op.slug);
      if (!show) return { deck, notes: ["Ce spectacle n'est pas au catalogue."] };
      if (deck.showSlugs.includes(show.slug)) return { deck, notes: [`${show.title} est déjà dans la présentation.`] };
      if (deck.showSlugs.length >= 4) return { deck, notes: ["Quatre spectacles au plus. Retirez-en un d'abord."] };
      return { deck: { ...deck, showSlugs: [...deck.showSlugs, show.slug] }, notes: [`${show.title} ajouté.`] };
    }
    case "remove_show": {
      const show = getShowBySlug(op.slug);
      if (!show || !deck.showSlugs.includes(show.slug)) return { deck, notes: ["Ce spectacle n'est pas dans la présentation."] };
      return { deck: { ...deck, showSlugs: deck.showSlugs.filter((slug) => slug !== show.slug) }, notes: [`${show.title} retiré.`] };
    }
    case "swap_show": {
      const to = getShowBySlug(op.to);
      if (!to) return { deck, notes: ["Le spectacle de remplacement n'est pas au catalogue."] };
      if (!deck.showSlugs.includes(op.from)) return { deck, notes: ["Le spectacle à remplacer n'est pas dans la présentation."] };
      const slugs = deck.showSlugs.map((slug) => (slug === op.from ? to.slug : slug));
      return { deck: { ...deck, showSlugs: [...new Set(slugs)] }, notes: [`Remplacé par ${to.title}.`] };
    }
    case "budget_variant": {
      if (op.mode === "standard") {
        const fresh = composeDeck(brief, deck.style);
        return { deck: { ...deck, showSlugs: fresh.showSlugs, budgetMode: "standard" }, notes: ["Retour à la sélection standard."] };
      }
      const notes: string[] = [];
      const slugs = deck.showSlugs.map((slug) => {
        const show = getShowBySlug(slug);
        if (!show) return slug;
        const cheaper = SHOWS.filter(
          (item) =>
            item.category === show.category &&
            item.priceFromEur !== null &&
            (show.priceFromEur === null || item.priceFromEur < show.priceFromEur) &&
            !deck.showSlugs.includes(item.slug) &&
            !brief.dismissed.includes(item.slug)
        ).sort((a, b) => (a.priceFromEur ?? 0) - (b.priceFromEur ?? 0))[0];
        if (!cheaper) {
          notes.push(`Pas d'alternative moins chère publiée au catalogue pour ${show.title}.`);
          return slug;
        }
        notes.push(`${show.title} (${show.priceLabel}) remplacé par ${cheaper.title} (${cheaper.priceLabel}).`);
        return cheaper.slug;
      });
      return { deck: { ...deck, showSlugs: [...new Set(slugs)], budgetMode: "econome" }, notes };
    }
    case "refresh":
      return { deck, notes: [] };
    case "set_place":
      return { deck: { ...deck, placeQuery: op.query, place: null }, notes: [`Lieu : ${op.query}.`] };
    case "set_title":
      return {
        deck: { ...deck, title: op.title ?? deck.title, tagline: op.tagline ?? deck.tagline },
        notes: ["Titre mis à jour."],
      };
  }
}

function bestInCategory(category: CategorySlug, brief: MiaBrief, exclude: string[], mode: MiaDeck["budgetMode"]): Show | null {
  const pool = SHOWS.filter(
    (show) => show.category === category && !exclude.includes(show.slug) && !brief.dismissed.includes(show.slug)
  );
  if (pool.length === 0) return null;
  const audienceFit = (show: Show) =>
    brief.attendees === null || (brief.attendees >= show.audienceMin * 0.5 && brief.attendees <= show.audienceMax);
  const fitting = pool.filter(audienceFit);
  const candidates = fitting.length > 0 ? fitting : pool;
  if (mode === "econome") {
    const priced = candidates.filter((show) => show.priceFromEur !== null).sort((a, b) => (a.priceFromEur ?? 0) - (b.priceFromEur ?? 0));
    return priced[0] ?? candidates[0];
  }
  if (brief.budgetEur !== null) {
    const inside = candidates.filter((show) => show.priceFromEur !== null && show.priceFromEur <= (brief.budgetEur ?? 0));
    if (inside.length > 0) return inside.sort((a, b) => (b.priceFromEur ?? 0) - (a.priceFromEur ?? 0))[0];
  }
  return candidates.find((show) => show.featured) ?? candidates[0];
}

function styleFromBrief(brief: MiaBrief): DeckStyle {
  const text = normalize(`${brief.aesthetic ?? ""} ${brief.eventLabel ?? ""}`);
  if (/futur|techno/.test(text)) return "futuriste";
  if (/elegan|chic|mariage|gala/.test(text)) return "elegant";
  if (/festi|festival|anniversaire/.test(text)) return "festif";
  if (/intime|immersi/.test(text)) return "intime";
  return "onirique";
}

export function paletteByName(name: string): DeckPalette {
  return PALETTES.find((item) => item.name === name) ?? PALETTES[0];
}

/** Commandes courtes du Studio. Ce qui n'est pas reconnu part à Mia dans la conversation. */
export function parseDeckCommand(input: string): DeckOp[] | null {
  const text = normalize(input);
  const ops: DeckOp[] = [];
  const style: [RegExp, DeckStyle][] = [
    [/futur|techno|high.?tech|cyber/, "futuriste"],
    [/elegan|chic|sobre|raffin|classe/, "elegant"],
    [/festi|fun|joyeu|fete|dynamique/, "festif"],
    [/intime|chaleureu|cosy|proche/, "intime"],
    [/oniri|poeti|reve|feeri/, "onirique"],
  ];
  for (const [pattern, value] of style) {
    if (pattern.test(text)) {
      ops.push({ op: "set_style", style: value });
      break;
    }
  }
  if (/moins cher|econom|budget serre|reduire le budget|baisser le (prix|budget|cout)|plus abordable/.test(text)) {
    ops.push({ op: "budget_variant", mode: "econome" });
  } else if (/version standard|annule.*econom/.test(text)) {
    ops.push({ op: "budget_variant", mode: "standard" });
  }
  const effects: [RegExp, DeckEffect][] = [
    [/laser/, "lasers"],
    [/drone/, "drones"],
    [/mapping|projection/, "mapping"],
    [/immersi/, "immersif"],
    [/scene|hologram/, "scene"],
  ];
  const removing = /\b(retire|enleve|supprime|sans|pas de)\b/.test(text);
  const adding = /\b(ajoute|ajouter|mets|mettre|avec|rajoute|un|une|des)\b/.test(text);
  for (const [pattern, effect] of effects) {
    if (!pattern.test(text)) continue;
    if (removing) ops.push({ op: "remove_effect", effect });
    else if (adding) ops.push({ op: "add_effect", effect });
  }
  if (/couleur|palette|teinte/.test(text)) {
    const named: [RegExp, string][] = [
      [/\bor\b|dore|ivoire|beige/, "Or et ivoire"],
      [/cyan|glace|froid|cryo/, "Cryo"],
      [/rose|aurore|pastel/, "Aurore"],
      [/orange|chaud|braise|rouge/, "Braise"],
      [/vert|emeraude/, "Émeraude"],
      [/violet|royal|nuit/, "Nuit royale"],
    ];
    const match = named.find(([pattern]) => pattern.test(text));
    ops.push(match ? { op: "set_palette", preset: match[1] } : { op: "shift_palette" });
  }
  const place = input.match(/lieu\s*[:：]\s*(.{2,120})/i);
  if (place) ops.push({ op: "set_place", query: place[1].trim() });
  const title = input.match(/titre\s*[:：]\s*(.{1,80})/i);
  if (title) ops.push({ op: "set_title", title: title[1].trim() });
  if (ops.length === 0 && /budget|personnes|invites|\bdate\b/.test(text) && /\d/.test(text)) ops.push({ op: "refresh" });
  return ops.length > 0 ? ops.slice(0, 6) : null;
}

/* ---------- Vue calculée ---------- */

export type DeckShowView = {
  slug: string;
  title: string;
  subtitle: string;
  category: CategorySlug;
  effect: DeckEffect;
  image: string;
  priceLabel: string;
  priceFromEur: number | null;
  providerName: string;
  duration: string;
  audience: string;
  setting: string;
};

export type DeckSection =
  | { id: "cover"; title: string; tagline: string; facts: { label: string; value: string }[] }
  | {
      id: "visual3d";
      effects: DeckEffect[];
      style: DeckStyle;
      colors: DeckColors;
      poster: string | null;
      caption: string;
    }
  | { id: "direction"; label: string; mood: string; keywords: string[]; paletteName: string; colors: DeckColors }
  | { id: "shows"; items: DeckShowView[] }
  | {
      id: "place";
      status: "none" | "located";
      query: string | null;
      label: string;
      lat: number | null;
      lng: number | null;
      source: string;
      reminders: string[];
    }
  | { id: "moodboard"; images: { src: string; alt: string; caption: string }[]; keywords: string[] }
  | {
      id: "budget";
      lines: { label: string; amountEur: number | null; note: string }[];
      knownTotalEur: number;
      unknownCount: number;
      budgetEur: number | null;
      status: "no_budget" | "inside" | "over" | "partial";
      note: string;
      mode: MiaDeck["budgetMode"];
    }
  | { id: "planning"; steps: { when: string; label: string; detail: string }[] }
  | { id: "constraints"; groups: { title: string; specs: string[] }[]; reminders: string[] };

export type DeckSectionId = DeckSection["id"];

export type DeckView = {
  version: number;
  title: string;
  style: DeckStyle;
  styleLabel: string;
  palette: DeckPalette;
  effects: DeckEffect[];
  notes: string[];
  sections: DeckSection[];
};

const CATEGORY_EFFECT: Record<CategorySlug, DeckEffect> = {
  "drone-shows": "drones",
  "laser-shows": "lasers",
  "mapping-video": "mapping",
  "experiences-immersives": "immersif",
  "spectacles-technologiques": "scene",
};

export function resolveDeck(deck: MiaDeck, brief: MiaBrief): DeckView {
  const shows = deck.showSlugs.map((slug) => getShowBySlug(slug)).filter((show): show is Show => Boolean(show));
  const meta = STYLE_META[deck.style];
  const effects = [...new Set(shows.map((show) => CATEGORY_EFFECT[show.category]))];
  const sections: DeckSection[] = [
    {
      id: "cover",
      title: deck.title,
      tagline: deck.tagline,
      facts: [
        { label: "Occasion", value: brief.eventLabel ?? "À préciser" },
        { label: "Date", value: brief.dateLabel ?? "À préciser" },
        { label: "Lieu", value: brief.location ?? "À préciser" },
        { label: "Public", value: brief.attendees !== null ? `${brief.attendees.toLocaleString("fr-FR")} personnes` : "À préciser" },
      ],
    },
    {
      id: "visual3d",
      effects,
      style: deck.style,
      colors: deck.palette.colors,
      poster: shows[0]?.coverImage ?? null,
      caption:
        effects.length > 0
          ? "Visualisation conceptuelle : elle illustre la direction et les effets retenus, pas le spectacle réel de l'atelier."
          : "Visualisation conceptuelle, sans spectacle retenu pour l'instant.",
    },
    {
      id: "direction",
      label: meta.label,
      mood: meta.mood,
      keywords: meta.keywords,
      paletteName: deck.palette.name,
      colors: deck.palette.colors,
    },
    {
      id: "shows",
      items: shows.map((show) => ({
        slug: show.slug,
        title: show.title,
        subtitle: show.subtitle,
        category: show.category,
        effect: CATEGORY_EFFECT[show.category],
        image: show.coverImage,
        priceLabel: show.priceLabel,
        priceFromEur: show.priceFromEur,
        providerName: show.provider.name,
        duration: show.durationLabel,
        audience: show.audienceLabel,
        setting: show.indoorOutdoor,
      })),
    },
    placeSection(deck, brief, shows),
    {
      id: "moodboard",
      images: shows.flatMap((show) => show.gallery.slice(0, 2).map((item) => ({ src: item.src, alt: item.alt, caption: item.caption }))).slice(0, 6),
      keywords: meta.keywords,
    },
    budgetSection(shows, brief, deck.budgetMode),
    planningSection(shows, brief),
    {
      id: "constraints",
      groups: shows.map((show) => ({
        title: show.title,
        specs: show.technicalSpecs.map((spec) => `${spec.label} : ${spec.value}`),
      })),
      reminders: [
        "Aucune disponibilité n'est confirmée : l'atelier la vérifie à la demande.",
        "Les autorisations dépendent du lieu et de la date. Elles se traitent avec l'atelier, avant l'événement.",
      ],
    },
  ];
  return {
    version: deck.version,
    title: deck.title,
    style: deck.style,
    styleLabel: meta.label,
    palette: deck.palette,
    effects,
    notes: deck.notes,
    sections,
  };
}

/** Le lieu à chercher : celui du Studio s'il existe, sinon la mémoire du projet. */
export function deckPlaceQuery(deck: MiaDeck, brief: MiaBrief): string | null {
  return deck.placeQuery?.trim() || brief.location?.trim() || null;
}

const PLACE_REMINDERS: Record<CategorySlug, string> = {
  "drone-shows": "Drones : espace aérien et autorisations (DGAC, préfecture, mairie) à vérifier. La carte ne les tranche pas.",
  "laser-shows": "Lasers : classe, public et voisinage aérien à faire valider.",
  "mapping-video": "Mapping : accord du propriétaire du bâtiment, recul et alimentation à confirmer.",
  "experiences-immersives": "Expérience immersive : surface, accès du public et alimentation à confirmer sur place.",
  "spectacles-technologiques": "Scène : implantation, alimentation et sécurité du public à confirmer.",
};

function placeSection(deck: MiaDeck, brief: MiaBrief, shows: Show[]): DeckSection {
  const query = deckPlaceQuery(deck, brief);
  const reminders = [
    "Le repère situe l'adresse ou la commune. Ce n'est ni un site validé, ni une autorisation.",
    ...[...new Set(shows.map((show) => show.category))].map((category) => PLACE_REMINDERS[category]),
  ];
  const place = deck.place && query && deck.place.query === query ? deck.place : null;
  if (!place) {
    return {
      id: "place",
      status: "none",
      query,
      label: query ? `« ${query} » n'a pas été localisé.` : "Aucun lieu indiqué.",
      lat: null,
      lng: null,
      source: query ? "La Géoplateforme n'a rien renvoyé de fiable. Aucun point n'est inventé." : "Indiquez un lieu à Mia, ou « lieu : Annecy » dans le Studio.",
      reminders,
    };
  }
  return {
    id: "place",
    status: "located",
    query,
    label: place.label,
    lat: place.lat,
    lng: place.lng,
    source:
      place.source === "geoplateforme"
        ? "Point issu de la Géoplateforme (Base Adresse Nationale). Si ce n'est pas le bon endroit, précisez-le : « lieu : Chambord 41250 »."
        : "Centre-ville connu : la Géoplateforme n'a pas répondu.",
    reminders,
  };
}

function budgetSection(shows: Show[], brief: MiaBrief, mode: MiaDeck["budgetMode"]): DeckSection {
  const lines = shows.map((show) => ({
    label: show.title,
    amountEur: show.priceFromEur,
    note: show.priceFromEur === null ? "Sur devis : montant non publié." : "Prix d'appel catalogue, hors options.",
  }));
  const knownTotalEur = lines.reduce((sum, line) => sum + (line.amountEur ?? 0), 0);
  const unknownCount = lines.filter((line) => line.amountEur === null).length;
  const budget = brief.budgetEur;
  let status: "no_budget" | "inside" | "over" | "partial" = "no_budget";
  let note = "Budget non indiqué. Les montants sont des prix d'appel, pas un devis.";
  if (budget !== null) {
    if (knownTotalEur > budget) {
      status = "over";
      note = `Les prix d'appel connus dépassent déjà le budget de ${(knownTotalEur - budget).toLocaleString("fr-FR")} €.`;
    } else if (unknownCount > 0) {
      status = "partial";
      note = `${unknownCount} spectacle${unknownCount > 1 ? "s" : ""} sur devis : le total reste inconnu.`;
    } else {
      status = "inside";
      note = "Les prix d'appel tiennent dans le budget. Options, déplacement et autorisations ne sont pas comptés.";
    }
  }
  return { id: "budget", lines, knownTotalEur, unknownCount, budgetEur: budget, status, note, mode };
}

function planningSection(shows: Show[], brief: MiaBrief): DeckSection {
  if (shows.length === 0) return { id: "planning", steps: [] };
  const lead = Math.max(...shows.map((show) => show.leadTimeDays));
  const longest = shows.reduce((a, b) => (a.leadTimeDays >= b.leadTimeDays ? a : b));
  const steps = [
    {
      when: `J-${lead}`,
      label: "Confirmer la demande",
      detail: `Délai catalogue le plus long : ${lead} jours (${longest.title}). Plus tôt, c'est mieux.`,
    },
    {
      when: `J-${Math.max(7, Math.round(lead / 2))}`,
      label: "Repérage et autorisations",
      detail: "Visite ou plans du lieu, dossiers administratifs avec l'atelier.",
    },
    ...shows.map((show) => ({
      when: "Veille / jour J",
      label: `Montage · ${show.title}`,
      detail: show.setupTime,
    })),
    {
      when: brief.dateLabel ?? "Jour J",
      label: "Le spectacle",
      detail: shows.map((show) => `${show.title} : ${show.durationLabel}`).join(" · "),
    },
  ];
  return { id: "planning", steps };
}

export function changedSections(before: DeckView | null, after: DeckView): DeckSectionId[] {
  if (!before) return after.sections.map((section) => section.id);
  const previous = new Map(before.sections.map((section) => [section.id, JSON.stringify(section)]));
  return after.sections.filter((section) => previous.get(section.id) !== JSON.stringify(section)).map((section) => section.id);
}

export function deckForModel(deck: MiaDeck | null): string {
  if (!deck) return "Aucune présentation.";
  const shows = deck.showSlugs.map((slug) => getShowBySlug(slug)?.title ?? slug).join(", ") || "aucun spectacle";
  return `v${deck.version} « ${deck.title} », direction ${STYLE_META[deck.style].label}, palette ${deck.palette.name}, ${
    deck.budgetMode === "econome" ? "version économe" : "version standard"
  }, maquette visuelle : ${shows}. Ces titres ne sont pas des entreprises réelles.`;
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function safeJson(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}
