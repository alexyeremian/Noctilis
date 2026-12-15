import { getShowBySlug } from "@/data/shows";
import { searchOrganiserKnowledge } from "@/lib/inpi/knowledge";
import {
  companyCard,
  companyConcepts,
  companyDirectory,
  companyFacts,
  companyQuote,
  rankCompanies,
  readCompanyPage,
} from "@/lib/mia/companies";
import { applyDeckOps, DECK_EFFECTS, DECK_STYLES, deckOpsSchema, PALETTES, type MiaDeck } from "@/lib/mia/deck";
import { applyMemoryPatch, type MemoryPatch } from "@/lib/mia/memory";
import { describePlace } from "@/lib/mia/places";
import type { LlmTool, LlmToolCall } from "@/lib/mia/llm";
import type { MiaBlock, MiaBrief, ProviderCardModel, QuoteModel } from "@/lib/mia/types";
import type { CategorySlug } from "@/lib/types";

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
      name: "search_organisers",
      description:
        "Cherche une société organisatrice de foires, salons ou congrès déjà enregistrée. Retourne le texte du registre et, si l'agent de lecture est passé, les extraits et les prix écrits sur son site. N'invente rien : si le site n'est pas lu, siteRead est faux.",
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
      name: "search_shows",
      description:
        "Cherche des entreprises réelles dans les annuaires ouverts (shows de drones, ateliers de mapping). Ne confirme ni un prix en euros, ni une date, ni une disponibilité. Le laser et l'immersif ne sont pas couverts : l'outil le dit, sans inventer de nom.",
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
        "Retourne des entreprises qui existent dans les annuaires ouverts. La ville publiée n'est pas une preuve qu'elles interviennent sur le lieu du projet. Avant de désigner la mieux adaptée, appelle read_company.",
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
      description: "Compare deux ou trois entreprises déjà renvoyées par la recherche, et seulement celles-là.",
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
        "Prépare un repère de prix pour une entreprise de l'annuaire. Sans prix publié en euros, le montant reste vide. Ce n'est pas un devis.",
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
        "Donne les faits publiés d'une entreprise de l'annuaire. La disponibilité n'est pas connue.",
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
      name: "read_company",
      description:
        "Lit la page publique d'une entreprise déjà listée par la recherche. L'identifiant doit venir de cette liste. N'invente pas d'adresse.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: { id: { type: "string" } },
        required: ["id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "draft_directions",
      description: "Propose jusqu'à trois directions appuyées sur des entreprises des annuaires ouverts.",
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
        "Crée ou modifie la maquette visuelle de Mia Studio. Ses titres sont une mise en scène, pas des entreprises à recommander. Les entreprises citées viennent de search_providers. N'écris ni HTML ni code.",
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
      case "search_organisers":
        return searchOrganisers(brief, record);
      case "search_shows":
        return searchCompanies(brief, record);
      case "search_providers":
        return searchCompanies(brief, record);
      case "lookup_place":
        return lookupPlace(brief, record);
      case "compare_shows":
        return compare(brief, record);
      case "estimate_quote":
        return estimate(brief, record);
      case "inspect_show":
        return inspect(brief, record);
      case "read_company":
        return readCompany(brief, record);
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

async function searchOrganisers(brief: MiaBrief, record: Record<string, unknown>): Promise<ToolOutcome> {
  const query = typeof record.query === "string" ? record.query.trim() : "";
  if (query.length < 2) return fail(brief, "Précise un nom, une ville ou une prestation. Le registre entier n'est pas une réponse.");
  const found = await searchOrganiserKnowledge(query);
  const items = found.map(organiserCard);
  return {
    ok: true,
    brief,
    blocks: items.length > 0 ? [{ type: "providers", items }] : [],
    quote: null,
    forModel: {
      companies: found,
      rule: "Cite seulement le texte du registre, les extraits et les prix renvoyés. Si siteRead est faux, dis que le site n'a pas encore été lu. N'invente aucune prestation.",
    },
  };
}

function organiserCard(company: Awaited<ReturnType<typeof searchOrganiserKnowledge>>[number]): ProviderCardModel {
  const price = company.prices.find((item) => item.priceLabel || item.amountEur !== null);
  return {
    id: company.siren,
    name: company.name,
    city: company.city ?? "Ville non publiée",
    specialties: ["Organisation de foires, salons et congrès"],
    image: "",
    imageNote: company.siteRead ? "Pas de photo Noctilis. Notes tirées du site public." : "Le site public n'a pas encore été lu.",
    coverage: "NAF 82.30Z",
    priceLabel: price?.priceLabel ?? (price?.amountEur != null ? `${price.amountEur.toLocaleString("fr-FR")} €` : "Aucun prix publié sur le site"),
    catalogNote: "Ces éléments servent à Mia. Un prix affiché est un prix écrit sur le site, pas un devis.",
    certifications: [],
    shows: [],
    fit: company.excerpts.join(" ") || company.registryActivity || "Aucun texte utile n'est encore retenu.",
    source: company.siteRead ? "Site lu pour Mia" : "Registre, site pas encore lu",
    profileUrl: company.website,
  };
}

async function searchCompanies(brief: MiaBrief, record: Record<string, unknown>): Promise<ToolOutcome> {
  const query = typeof record.query === "string" ? record.query : "";
  const category = isCategory(record.category) ? record.category : brief.categories[0] ?? null;
  if (!query && !category) return fail(brief, "Précise un métier ou un nom. L'annuaire entier n'est pas une réponse.");
  const snapshot = await companyDirectory();
  if (snapshot.entries.length === 0) {
    return fail(brief, snapshot.notes.join(" ") || "Les annuaires ouverts n'ont pas répondu. Aucune entreprise n'est inventée.");
  }
  const found = rankCompanies(snapshot.entries, { text: query, category, place: brief.location });
  const dismissed = new Set(brief.dismissed);
  const hits = found.hits.filter((entry) => !dismissed.has(entry.id));
  const items = hits.map((entry) => companyCard(entry, brief.location));
  return {
    ok: true,
    brief,
    blocks: items.length > 0 ? [{ type: "providers", items }] : [],
    quote: null,
    forModel: {
      companies: hits.map(companyFacts),
      uncovered: found.uncovered,
      sources: snapshot.notes,
      availability: "non consultée",
      next: hits.length > 0 ? "Appelle read_company sur une ou deux id avant de désigner la mieux adaptée." : "Aucune entreprise à lire.",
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

async function compare(brief: MiaBrief, record: Record<string, unknown>): Promise<ToolOutcome> {
  const slugs = Array.isArray(record.slugs) ? record.slugs.filter((item): item is string => typeof item === "string") : [];
  const snapshot = await companyDirectory();
  const found = slugs
    .map((slug) => snapshot.entries.find((entry) => entry.id === slug))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    .slice(0, 3);
  if (found.length < 2) return fail(brief, "Une des entreprises demandées n'est pas dans l'annuaire ouvert.");
  const items = found.map((entry) => companyCard(entry, brief.location));
  const comparison = {
    title: "Entreprises publiées",
    columns: found.map((entry) => ({ id: entry.id, name: entry.name })),
    rows: [
      { label: "Métier", values: found.map((entry) => entry.trades.join(", ")) },
      { label: "Offre", values: found.map((entry) => entry.offer) },
      { label: "Lieu publié", values: found.map((entry) => entry.place) },
      { label: "Prix", values: found.map((entry) => entry.priceLabel ?? "Non publié") },
      { label: "Source", values: found.map((entry) => entry.source) },
    ],
    comment: "Comparaison des faits publiés. Ni disponibilité, ni devis Noctilis.",
  };
  return {
    ok: true,
    brief,
    blocks: [
      { type: "comparison", comparison },
      { type: "providers", items },
    ],
    quote: null,
    forModel: comparison,
  };
}

async function estimate(brief: MiaBrief, record: Record<string, unknown>): Promise<ToolOutcome> {
  const slug = typeof record.slug === "string" ? record.slug : "";
  const snapshot = await companyDirectory();
  const entry = snapshot.entries.find((item) => item.id === slug);
  if (!entry) return fail(brief, "Cette entreprise n'est pas dans l'annuaire ouvert. Aucune estimation créée.");
  const quote = companyQuote(entry);
  return {
    ok: true,
    brief: { ...brief, selectedShowSlug: entry.id },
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
  const snapshot = await companyDirectory();
  const entry = snapshot.entries.find((item) => item.id === slug);
  if (!entry) {
    return {
      ok: false,
      brief,
      blocks: [],
      quote: null,
      forModel: {
        ok: false,
        error: "Cette entreprise n'est pas dans l'annuaire ouvert.",
        availability: {
          known: false,
          explanation: "Aucun calendrier prestataire n'est branché.",
        },
      },
    };
  }
  return { ok: true, brief, blocks: [], quote: null, forModel: companyFacts(entry) };
}

async function readCompany(brief: MiaBrief, record: Record<string, unknown>): Promise<ToolOutcome> {
  const id = typeof record.id === "string" ? record.id : "";
  const snapshot = await companyDirectory();
  const entry = snapshot.entries.find((item) => item.id === id);
  if (!entry) return fail(brief, "Cette entreprise n'est pas dans l'annuaire ouvert. Sa page n'est pas lue.");
  const excerpt = await readCompanyPage(entry);
  return {
    ok: excerpt !== null,
    brief,
    blocks: [],
    quote: null,
    forModel: {
      ...companyFacts(entry),
      pageExcerpt: excerpt,
      pageNote: excerpt
        ? "Extrait de la page publique. N'ajoute aucun fait qui n'y figure pas."
        : "La page publique n'a pas pu être lue. Reste sur les faits de l'annuaire.",
    },
  };
}

async function directions(brief: MiaBrief): Promise<ToolOutcome> {
  const snapshot = await companyDirectory();
  const category = brief.categories[0] ?? "drone-shows";
  const found = rankCompanies(snapshot.entries, { category, place: brief.location });
  const items = companyConcepts(found.hits);
  if (items.length === 0) {
    return fail(brief, found.uncovered ?? "L'annuaire ouvert ne donne aucune entreprise pour ce filtre.");
  }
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
