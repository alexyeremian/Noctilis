import { getShowBySlug, SHOWS } from "@/data/shows";
import { listBookedDatesForShow } from "@/lib/db";
import { providersFor, toShowCard } from "@/lib/mia/catalog";
import { compareShows } from "@/lib/mia/compare";
import { buildConcepts } from "@/lib/mia/concepts";
import { applyDeckOps, DECK_EFFECTS, DECK_STYLES, deckOpsSchema, PALETTES, type MiaDeck } from "@/lib/mia/deck";
import { applyMemoryPatch, type MemoryPatch } from "@/lib/mia/memory";
import { describePlace } from "@/lib/mia/places";
import { buildEstimate } from "@/lib/mia/quotes";
import type { LlmTool, LlmToolCall } from "@/lib/mia/llm";
import type { MiaBlock, MiaBrief, QuoteModel } from "@/lib/mia/types";
import type { CategorySlug, Show } from "@/lib/types";

const CATEGORY_SLUGS = [
  "drone-shows",
  "laser-shows",
  "mapping-video",
  "experiences-immersives",
  "spectacles-technologiques",
] as const;

export const MIA_TOOLS: LlmTool[] = [
  {
    type: "function",
    function: {
      name: "update_memory",
      description:
        "Enregistre un fait dit par la personne, ou une correction. N'invente aucune valeur : un champ refusé n'est pas retenu.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          eventLabel: { type: "string" },
          dateLabel: { type: "string" },
          location: { type: "string" },
          attendees: { type: "integer" },
          budgetEur: { type: "integer" },
          categories: { type: "array", items: { type: "string", enum: [...CATEGORY_SLUGS] } },
          aesthetic: { type: "string" },
          constraints: { type: "array", items: { type: "string" } },
          selectedShowSlug: { type: "string" },
          dismissShowSlug: { type: "string" },
          decisions: { type: "array", items: { type: "string" } },
          unknowns: { type: "array", items: { type: "string" } },
          summary: { type: "string" },
          clear: {
            type: "array",
            items: { type: "string", enum: ["eventLabel", "dateLabel", "location", "attendees", "budgetEur", "selectedShowSlug"] },
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_shows",
      description:
        "Cherche dans le catalogue réel. Passe le budget et le public déjà connus quand la personne veut rester dedans. Ne confirme ni une date ni une disponibilité. Les spectacles au-dessus du budget sont listés à part.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          query: { type: "string" },
          category: { type: "string", enum: [...CATEGORY_SLUGS] },
          maxBudgetEur: { type: "integer" },
          attendees: { type: "integer" },
          setting: { type: "string", enum: ["Extérieur", "Intérieur", "Intérieur & Extérieur"] },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_providers",
      description:
        "Retourne les ateliers du catalogue qui portent les spectacles filtrés. La ville est celle de l'atelier, pas une preuve qu'il intervient sur le lieu du client.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: { type: "string", enum: [...CATEGORY_SLUGS] },
          query: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "lookup_place",
      description:
        "Géocode une adresse ou une commune via la Géoplateforme. Ne cherche pas un château ni un domaine. Ne vaut ni autorisation ni faisabilité.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: { query: { type: "string" } },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "compare_shows",
      description: "Compare deux ou trois spectacles qui existent dans le catalogue, et seulement ceux-là.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: { slugs: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 3 } },
        required: ["slugs"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "estimate_quote",
      description:
        "Prépare une estimation à partir du prix d'appel catalogue. Ce n'est pas un devis ferme et ce n'est pas une demande envoyée.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: { slug: { type: "string" } },
        required: ["slug"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "inspect_show",
      description:
        "Donne les caractéristiques catalogue d'un spectacle et dit explicitement si la disponibilité est connue. Elle ne l'est pas.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: { slug: { type: "string" } },
        required: ["slug"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "draft_directions",
      description: "Propose jusqu'à trois directions appuyées sur des spectacles réels du catalogue.",
      parameters: { type: "object", additionalProperties: false, properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "offer_suggestions",
      description: "Affiche jusqu'à trois suites cliquables, utiles dans CE projet, jamais les mêmes par habitude.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          items: {
            type: "array",
            maxItems: 3,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string" },
                message: { type: "string" },
              },
              required: ["label", "message"],
            },
          },
        },
        required: ["items"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "edit_presentation",
      description:
        "Crée ou modifie la présentation de Mia Studio avec des opérations validées. compose la construit depuis le catalogue. Les spectacles ajoutés viennent du catalogue ; un prix « sur devis » reste inconnu. N'écris ni HTML ni code.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          ops: {
            type: "array",
            minItems: 1,
            maxItems: 6,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                op: {
                  type: "string",
                  enum: ["compose", "set_style", "set_palette", "shift_palette", "add_effect", "remove_effect", "add_show", "remove_show", "swap_show", "budget_variant", "set_title"],
                },
                style: { type: "string", enum: [...DECK_STYLES] },
                preset: { type: "string", enum: PALETTES.map((item) => item.name) },
                colors: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    night: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" },
                    primary: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" },
                    secondary: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" },
                    accent: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" },
                  },
                  required: ["night", "primary", "secondary", "accent"],
                },
                effect: { type: "string", enum: [...DECK_EFFECTS] },
                slug: { type: "string" },
                from: { type: "string" },
                to: { type: "string" },
                mode: { type: "string", enum: ["econome", "standard"] },
                title: { type: "string" },
                tagline: { type: "string" },
              },
              required: ["op"],
            },
          },
        },
        required: ["ops"],
      },
    },
  },
];

export type ToolOutcome = {
  ok: boolean;
  brief: MiaBrief;
  blocks: MiaBlock[];
  quote: QuoteModel | null;
  forModel: unknown;
  deck?: MiaDeck;
};

export async function executeTool(
  call: LlmToolCall,
  brief: MiaBrief,
  corpus: string,
  deck: MiaDeck | null = null
): Promise<ToolOutcome> {
  let args: unknown = {};
  try {
    args = JSON.parse(call.function.arguments || "{}") as unknown;
  } catch {
    return fail(brief, "Arguments illisibles.");
  }
  if (!args || typeof args !== "object" || Array.isArray(args)) return fail(brief, "Arguments illisibles.");
  const record = args as Record<string, unknown>;
  try {
    switch (call.function.name) {
      case "update_memory":
        return updateMemory(brief, record, corpus);
      case "search_shows":
        return searchShows(brief, record);
      case "search_providers":
        return searchProviders(brief, record);
      case "lookup_place":
        return lookupPlace(brief, record);
      case "compare_shows":
        return compare(brief, record);
      case "estimate_quote":
        return estimate(brief, record);
      case "inspect_show":
        return inspect(brief, record);
      case "draft_directions":
        return directions(brief);
      case "offer_suggestions":
        return suggestions(brief, record);
      case "edit_presentation":
        return editPresentation(brief, record, deck);
      default:
        return fail(brief, "Outil inconnu.");
    }
  } catch {
    return fail(brief, "L'outil n'a pas abouti.");
  }
}

function updateMemory(brief: MiaBrief, record: Record<string, unknown>, corpus: string): ToolOutcome {
  const patch: MemoryPatch = {};
  if (typeof record.eventLabel === "string") patch.eventLabel = record.eventLabel;
  if (typeof record.dateLabel === "string") patch.dateLabel = record.dateLabel;
  if (typeof record.location === "string") patch.location = record.location;
  if (typeof record.attendees === "number") patch.attendees = record.attendees;
  if (typeof record.budgetEur === "number") patch.budgetEur = record.budgetEur;
  if (Array.isArray(record.categories)) patch.categories = record.categories.filter(isCategory);
  if (typeof record.aesthetic === "string") patch.aesthetic = record.aesthetic;
  if (Array.isArray(record.constraints)) {
    patch.constraints = record.constraints.filter((item): item is string => typeof item === "string");
  }
  if (typeof record.selectedShowSlug === "string") patch.selectedShowSlug = record.selectedShowSlug;
  if (typeof record.dismissShowSlug === "string") patch.dismissShowSlug = record.dismissShowSlug;
  if (Array.isArray(record.decisions)) {
    patch.decisions = record.decisions.filter((item): item is string => typeof item === "string");
  }
  if (Array.isArray(record.unknowns)) {
    patch.unknowns = record.unknowns.filter((item): item is string => typeof item === "string");
  }
  if (typeof record.summary === "string") patch.summary = record.summary;
  if (Array.isArray(record.clear)) {
    patch.clear = record.clear.filter((item): item is string => typeof item === "string");
  }
  const applied = applyMemoryPatch(brief, patch, corpus);
  return {
    ok: applied.rejected.length === 0,
    brief: applied.brief,
    blocks: [],
    quote: null,
    forModel: {
      saved: applied.saved,
      rejected: applied.rejected,
      reason: applied.rejected.length > 0 ? "Champ refusé : il n'apparaît pas dans ce que la personne a dit." : "Mémoire mise à jour.",
    },
  };
}

function searchShows(brief: MiaBrief, record: Record<string, unknown>): ToolOutcome {
  const query = typeof record.query === "string" ? record.query : "";
  const category = isCategory(record.category) ? record.category : null;
  const maxBudget = typeof record.maxBudgetEur === "number" ? record.maxBudgetEur : null;
  const attendees = typeof record.attendees === "number" ? record.attendees : null;
  const setting = typeof record.setting === "string" ? record.setting : null;
  if (!query && !category && maxBudget === null && attendees === null && !setting) {
    return fail(brief, "Précise au moins un critère. Le catalogue entier n'est pas une réponse.");
  }
  const pool = SHOWS.filter((show) => {
    if (category && show.category !== category) return false;
    if (setting && show.indoorOutdoor !== setting) return false;
    if (attendees !== null && attendees > show.audienceMax) return false;
    if (query && !matches(show, query)) return false;
    if (brief.dismissed.includes(show.slug)) return false;
    return true;
  });
  const within: Show[] = [];
  const unknown: Show[] = [];
  const above: Show[] = [];
  for (const show of pool) {
    if (maxBudget === null || show.priceFromEur === null) {
      if (maxBudget !== null && show.priceFromEur === null) unknown.push(show);
      else within.push(show);
    } else if (show.priceFromEur <= maxBudget) within.push(show);
    else above.push(show);
  }
  const ranked = within.sort((left, right) => score(right, attendees, maxBudget) - score(left, attendees, maxBudget)).slice(0, 3);
  const cards = ranked.map((show) => toShowCard(show, { ...brief, attendees, budgetEur: maxBudget }));
  return {
    ok: true,
    brief,
    blocks: cards.length > 0 ? [{ type: "shows", items: cards }] : [],
    quote: null,
    forModel: {
      withinBudget: cards.map(publicShow),
      priceUnknown: unknown.slice(0, 3).map((show) => ({
        slug: show.slug,
        title: show.title,
        priceLabel: show.priceLabel,
        note: "Prix non publié. Ne pas le présenter comme adapté au budget.",
      })),
      aboveBudget: above.slice(0, 5).map((show) => ({
        slug: show.slug,
        title: show.title,
        priceFromEur: show.priceFromEur,
        priceLabel: show.priceLabel,
      })),
      availability: "non consultée",
    },
  };
}

function searchProviders(brief: MiaBrief, record: Record<string, unknown>): ToolOutcome {
  const category = isCategory(record.category) ? record.category : null;
  const query = typeof record.query === "string" ? record.query : "";
  const shows = SHOWS.filter((show) => {
    if (category && show.category !== category) return false;
    if (query && !matches(show, query) && !normalize(show.provider.name).includes(normalize(query))) return false;
    return true;
  });
  if (shows.length === 0) return fail(brief, "Aucun atelier du catalogue ne correspond.");
  const items = providersFor(shows.slice(0, 6), brief).slice(0, 3);
  return {
    ok: true,
    brief,
    blocks: [{ type: "providers", items }],
    quote: null,
    forModel: {
      providers: items.map((item) => ({
        id: item.id,
        name: item.name,
        workshopCity: item.city,
        coverage: item.coverage,
        priceLabel: item.priceLabel,
        shows: item.shows,
        availability: "non consultée",
      })),
    },
  };
}

async function lookupPlace(brief: MiaBrief, record: Record<string, unknown>): Promise<ToolOutcome> {
  const query = typeof record.query === "string" ? record.query.trim() : "";
  if (query.length < 2) return fail(brief, "Il manque un lieu à géocoder.");
  const place = await describePlace({ ...brief, location: query.slice(0, 120) });
  return {
    ok: place.status !== "unavailable",
    brief: { ...brief, location: brief.location ?? query.slice(0, 80) },
    blocks: [{ type: "places", place }],
    quote: null,
    forModel: {
      status: place.status,
      headline: place.headline,
      detail: place.detail,
      geography: place.geography,
      technical: place.technical,
      regulatory: place.regulatory,
      reminders: place.reminders,
      points: place.points.map((point) => ({ name: point.name, lat: point.lat, lng: point.lng, caption: point.caption })),
    },
  };
}

function compare(brief: MiaBrief, record: Record<string, unknown>): ToolOutcome {
  const slugs = Array.isArray(record.slugs) ? record.slugs.filter((item): item is string => typeof item === "string") : [];
  const shows = slugs.map((slug) => getShowBySlug(slug));
  if (shows.some((show) => !show) || shows.length < 2) {
    return fail(brief, "Un des spectacles demandés n'est pas au catalogue.");
  }
  const found = shows.filter((show): show is Show => Boolean(show)).slice(0, 3);
  const comparison = compareShows(found);
  return {
    ok: true,
    brief,
    blocks: [
      { type: "comparison", comparison },
      { type: "providers", items: providersFor(found, brief) },
    ],
    quote: null,
    forModel: comparison,
  };
}

function estimate(brief: MiaBrief, record: Record<string, unknown>): ToolOutcome {
  const slug = typeof record.slug === "string" ? record.slug : "";
  const show = getShowBySlug(slug);
  if (!show) return fail(brief, "Ce spectacle n'est pas au catalogue. Aucune estimation créée.");
  const quote = buildEstimate(brief, show);
  return {
    ok: true,
    brief: { ...brief, selectedShowSlug: show.slug, categories: [show.category] },
    blocks: [{ type: "quote", quote }],
    quote,
    forModel: {
      recorded: false,
      status: quote.status,
      title: quote.title,
      providerName: quote.providerName,
      htEur: quote.htEur,
      lines: quote.lines,
      disclaimer: quote.disclaimer,
    },
  };
}

async function inspect(brief: MiaBrief, record: Record<string, unknown>): Promise<ToolOutcome> {
  const slug = typeof record.slug === "string" ? record.slug : "";
  const show = getShowBySlug(slug);
  if (!show) return fail(brief, "Ce spectacle n'est pas au catalogue.");
  const requests = await listBookedDatesForShow(show.slug).catch(() => [] as string[]);
  const facts = {
    slug: show.slug,
    title: show.title,
    provider: show.provider.name,
    city: show.provider.city,
    coverage: show.coverageZone,
    priceLabel: show.priceLabel,
    priceFromEur: show.priceFromEur,
    duration: show.durationLabel,
    audience: show.audienceLabel,
    setting: show.indoorOutdoor,
    leadTimeDays: show.leadTimeDays,
    setup: show.setupTime,
    technical: show.technicalSpecs,
    availability: {
      known: false,
      explanation:
        "Aucun calendrier prestataire n'est branché. Une date n'est pas libre parce qu'elle est absente des demandes déjà déposées sur la plateforme.",
      platformRequestDates: requests,
    },
  };
  return { ok: true, brief, blocks: [], quote: null, forModel: facts };
}

function directions(brief: MiaBrief): ToolOutcome {
  const items = buildConcepts(brief);
  if (items.length === 0) return fail(brief, "Le catalogue ne donne aucune direction pour ce filtre.");
  return {
    ok: true,
    brief,
    blocks: [{ type: "concepts", items }],
    quote: null,
    forModel: items.map((item) => ({
      name: item.name,
      showSlug: item.showSlug,
      showTitle: item.showTitle,
      providerName: item.providerName,
      direction: item.direction,
      budgetNote: item.budgetNote,
    })),
  };
}

function suggestions(brief: MiaBrief, record: Record<string, unknown>): ToolOutcome {
  const raw = Array.isArray(record.items) ? record.items : [];
  const items = raw
    .flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const label = typeof (item as { label?: unknown }).label === "string" ? (item as { label: string }).label.trim() : "";
      const message = typeof (item as { message?: unknown }).message === "string" ? (item as { message: string }).message.trim() : "";
      if (label.length < 2 || label.length > 48 || message.length < 2 || message.length > 180) return [];
      return [{ label, message }];
    })
    .slice(0, 3);
  if (items.length === 0) return fail(brief, "Suggestions vides.");
  return {
    ok: true,
    brief,
    blocks: [{ type: "suggestions", items }],
    quote: null,
    forModel: { shown: items.length },
  };
}

function editPresentation(brief: MiaBrief, record: Record<string, unknown>, deck: MiaDeck | null): ToolOutcome {
  const ops = deckOpsSchema.safeParse(record.ops);
  if (!ops.success) return fail(brief, "Opérations invalides. Utilise les champs prévus, sans HTML ni code.");
  const result = applyDeckOps(deck, brief, ops.data);
  return {
    ok: true,
    brief,
    blocks: [],
    quote: null,
    deck: result.deck,
    forModel: {
      ok: true,
      version: result.deck.version,
      style: result.deck.style,
      palette: result.deck.palette.name,
      budgetMode: result.deck.budgetMode,
      shows: result.deck.showSlugs.map((slug) => {
        const show = getShowBySlug(slug);
        return show ? { slug, title: show.title, price: show.priceLabel } : { slug };
      }),
      notes: result.notes,
    },
  };
}

function fail(brief: MiaBrief, error: string): ToolOutcome {
  return { ok: false, brief, blocks: [], quote: null, forModel: { ok: false, error } };
}

function isCategory(value: unknown): value is CategorySlug {
  return typeof value === "string" && (CATEGORY_SLUGS as readonly string[]).includes(value);
}

function matches(show: Show, query: string): boolean {
  const hay = normalize(`${show.title} ${show.subtitle} ${show.shortDescription} ${show.categoryLabel} ${show.provider.name}`);
  return normalize(query)
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .every((word) => hay.includes(word));
}

function score(show: Show, attendees: number | null, budget: number | null): number {
  let value = 0;
  if (budget !== null && show.priceFromEur !== null && show.priceFromEur <= budget) value += 3;
  if (attendees !== null && attendees >= show.audienceMin && attendees <= show.audienceMax) value += 4;
  if (attendees !== null && attendees < show.audienceMin) value -= 2;
  return value;
}

function publicShow(card: ReturnType<typeof toShowCard>) {
  return {
    slug: card.slug,
    title: card.title,
    providerName: card.providerName,
    city: card.city,
    priceLabel: card.priceLabel,
    priceFromEur: card.priceFromEur,
    duration: card.duration,
    audience: card.audience,
    setting: card.setting,
    note: card.note,
    availability: "non consultée",
  };
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}
