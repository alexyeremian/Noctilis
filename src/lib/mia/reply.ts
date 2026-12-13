import { SHOWS, getShowBySlug } from "@/data/shows";
import { chosenShow, comparisonShows, providersFor, showsForBrief, toShowCard } from "@/lib/mia/catalog";
import { compareShows } from "@/lib/mia/compare";
import { buildConcepts } from "@/lib/mia/concepts";
import { describePlace } from "@/lib/mia/places";
import { buildEstimate } from "@/lib/mia/quotes";
import { polishText } from "@/lib/mia/model";
import { detectIntent, mergeBrief, missingQuestion } from "@/lib/mia/understand";
import type { MiaAction, MiaBlock, MiaBrief, QuoteModel } from "@/lib/mia/types";

export async function buildReply(input: {
  brief: MiaBrief;
  message: string;
  userId: string;
  action?: MiaAction;
}): Promise<{ brief: MiaBrief; text: string; blocks: MiaBlock[]; quote: QuoteModel | null }> {
  const brief = mergeBrief(input.brief, input.message, input.action);
  const titled = matchShowByTitle(input.message);
  if (titled) {
    brief.selectedShowSlug = titled.slug;
    brief.categories = [titled.category];
  }
  const intent = detectIntent(input.message, input.action);
  const blocks: MiaBlock[] = [];
  let quote: QuoteModel | null = null;
  const shows = showsForBrief(brief);
  const question = missingQuestion(brief, intent);

  if (intent === "concepts" || (intent === "discover" && brief.categories.length === 0 && !brief.selectedShowSlug)) {
    const concepts = buildConcepts(brief);
    if (concepts.length > 0) {
      blocks.push({ type: "concepts", items: concepts });
      blocks.push({
        type: "suggestions",
        items: concepts.map((concept) => ({
          label: concept.name,
          message: `Je pars sur ${concept.showTitle}.`,
        })),
      });
    }
  }

  if (intent === "places") {
    blocks.push({ type: "places", place: await describePlace(brief) });
  }

  if (intent === "compare") {
    const compared = comparisonShows(brief);
    blocks.push({ type: "comparison", comparison: compareShows(compared) });
    blocks.push({
      type: "providers",
      items: providersFor(compared, brief),
    });
  } else if (shows.length > 0 && intent !== "concepts" && intent !== "places") {
    blocks.push({ type: "shows", items: shows.map((show) => toShowCard(show, brief)) });
    blocks.push({ type: "providers", items: providersFor(shows, brief) });
    blocks.push({
      type: "suggestions",
      items: [
        ...shows.slice(0, 2).map((show) => ({
          label: `Estimer ${show.title}`,
          message: `Prépare une estimation pour ${show.title}.`,
        })),
        { label: "Comparer les ateliers", message: "Compare ces ateliers." },
      ],
    });
  }

  const wantsQuote = intent === "quote" || input.action?.type === "quote_show" || /estimation pour/i.test(input.message);
  const show =
    (input.action && "slug" in input.action ? getShowBySlug(input.action.slug) : null) ??
    matchShowByTitle(input.message) ??
    (wantsQuote ? chosenShow(brief) : null);
  if (show && (wantsQuote || input.action?.type === "select_show")) {
    brief.selectedShowSlug = show.slug;
    if (wantsQuote || input.action?.type === "quote_show") {
      quote = buildEstimate(brief, show);
      blocks.push({ type: "quote", quote });
    }
  }

  if (question && !blocks.some((block) => block.type === "suggestions")) {
    blocks.push({
      type: "suggestions",
      items: suggestionsFor(question, brief),
    });
  }

  const text = await polishText(narrate(brief, intent, question, blocks), input.userId);
  return { brief, text, blocks, quote };
}

function matchShowByTitle(message: string): ReturnType<typeof getShowBySlug> {
  const lower = message.toLowerCase();
  const found = SHOWS.find((show) => lower.includes(show.title.toLowerCase()));
  return found ? getShowBySlug(found.slug) : undefined;
}

function narrate(
  brief: MiaBrief,
  intent: string,
  question: string | null,
  blocks: MiaBlock[]
): string {
  const parts: string[] = [];
  if (blocks.some((block) => block.type === "concepts")) {
    parts.push("Trois directions existent dans le catalogue. Chacune s'appuie sur un spectacle déjà publié.");
  }
  if (blocks.some((block) => block.type === "shows")) {
    parts.push("Voici ce que le catalogue permet de montrer, sans inventer d'atelier.");
  }
  if (blocks.some((block) => block.type === "places")) {
    parts.push("Le point, s'il y en a un, est un repère. Il ne vaut ni visite technique, ni autorisation.");
  }
  if (blocks.some((block) => block.type === "comparison")) {
    parts.push("La comparaison ne retient que les ateliers du catalogue. Ce qui manque est indiqué.");
  }
  if (blocks.some((block) => block.type === "quote")) {
    parts.push("L'estimation reprend le prix d'appel. Ce n'est pas un devis ferme.");
  }
  if (brief.budgetEur !== null && parts.length === 0) {
    parts.push(`Budget retenu : ${brief.budgetEur.toLocaleString("fr-FR")} €.`);
  }
  if (question) parts.push(question);
  if (parts.length === 0) {
    parts.push("Je garde le fil. Dites-moi ce qui change.");
  }
  return parts.join(" ");
}

function suggestionsFor(question: string, brief: MiaBrief): { label: string; message: string }[] {
  if (question.includes("ville")) {
    return [
      { label: "Lyon", message: "À Lyon." },
      { label: "Paris", message: "À Paris." },
      { label: "Versailles", message: "Près de Versailles." },
    ];
  }
  if (question.includes("spectacle")) {
    return [
      { label: "Drones", message: "Un spectacle de drones." },
      { label: "Mapping", message: "Un mapping vidéo." },
      { label: "Immersif", message: "Une expérience immersive." },
    ];
  }
  if (question.includes("budget") && brief.budgetEur === null) {
    return [
      { label: "80 000 €", message: "Budget de 80 000 €." },
      { label: "150 000 €", message: "Budget de 150 000 €." },
    ];
  }
  if (question.includes("direction")) {
    return [
      { label: "Drones", message: "Je préfère un spectacle de drones." },
      { label: "Lasers", message: "Je préfère un spectacle laser." },
      { label: "Mapping", message: "Je préfère un mapping vidéo." },
    ];
  }
  return [];
}
