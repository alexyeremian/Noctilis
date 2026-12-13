import { SHOWS, getShowBySlug } from "@/data/shows";
import { bestShows, chosenShow, comparisonShows, providersFor, showsForBrief, toShowCard } from "@/lib/mia/catalog";
import { compareShows } from "@/lib/mia/compare";
import { buildConcepts } from "@/lib/mia/concepts";
import { describePlace } from "@/lib/mia/places";
import { buildEstimate } from "@/lib/mia/quotes";
import { polishText } from "@/lib/mia/model";
import { detectIntent, intakeQuestion, mergeBrief, missingQuestion } from "@/lib/mia/understand";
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
  const lower = input.message.toLowerCase();
  const asksAdvice = /recommand|meilleure|propose-moi|que me conseilles|vas-y|c'est bon/.test(lower);
  const asksCatalog = /catalogue|quels spectacles|montre/.test(lower);
  const question = missingQuestion(brief, intent);
  const stillListening =
    intent === "discover" &&
    !input.action &&
    !titled &&
    !asksAdvice &&
    !asksCatalog &&
    intakeQuestion(brief) !== null;

  if (stillListening && question) {
    blocks.push({ type: "suggestions", items: suggestionsFor(question, brief) });
    const text = await polishText(consult(brief, question), input.userId);
    return { brief, text, blocks, quote: null };
  }

  const shows = asksCatalog ? showsForBrief(advisingBrief(brief)) : bestShows(advisingBrief(brief));

  if (
    intent === "concepts" ||
    (intent === "discover" &&
      brief.categories.length === 0 &&
      !brief.selectedShowSlug &&
      !brief.aesthetic &&
      intakeQuestion(brief) !== null)
  ) {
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
    const picked = shows.slice(0, asksCatalog ? 3 : 1);
    blocks.push({ type: "shows", items: picked.map((show) => toShowCard(show, brief)) });
    blocks.push({ type: "providers", items: providersFor(picked, brief) });
    blocks.push({
      type: "suggestions",
      items: [
        {
          label: `Estimer ${picked[0].title}`,
          message: `Prépare une estimation pour ${picked[0].title}.`,
        },
        { label: "Comparer", message: "Compare ces ateliers." },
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

  const text = await polishText(narrate(brief, question, blocks), input.userId);
  return { brief, text, blocks, quote };
}

function matchShowByTitle(message: string): ReturnType<typeof getShowBySlug> {
  const lower = message.toLowerCase();
  const found = SHOWS.find((show) => lower.includes(show.title.toLowerCase()));
  return found ? getShowBySlug(found.slug) : undefined;
}

function advisingBrief(brief: MiaBrief): MiaBrief {
  if (brief.categories.length > 0 || brief.selectedShowSlug) return brief;
  const categories =
    brief.aesthetic === "Immersif"
      ? (["experiences-immersives"] as MiaBrief["categories"])
      : brief.aesthetic === "Futuriste"
        ? (["spectacles-technologiques"] as MiaBrief["categories"])
        : brief.aesthetic === "Spectaculaire"
          ? (["drone-shows"] as MiaBrief["categories"])
          : brief.categories;
  return { ...brief, categories };
}

function remembered(brief: MiaBrief): string {
  const bits: string[] = [];
  if (brief.eventLabel) bits.push(brief.eventLabel.toLowerCase());
  if (brief.aesthetic) bits.push(brief.aesthetic.toLowerCase());
  if (brief.location) bits.push(`à ${brief.location}`);
  if (brief.dateLabel) bits.push(brief.dateLabel);
  if (brief.attendees !== null) bits.push(`${brief.attendees.toLocaleString("fr-FR")} personnes`);
  if (brief.budgetEur !== null) {
    bits.push(`un budget de ${brief.budgetEur.toLocaleString("fr-FR")} €`);
  }
  if (bits.length === 0) return "Je vous écoute.";
  return `Je retiens : ${bits.join(", ")}.`;
}

function consult(brief: MiaBrief, question: string): string {
  return `${remembered(brief)} ${question} Je m'en sers pour vous proposer ensuite la prestation du catalogue la plus juste.`;
}

function narrate(brief: MiaBrief, question: string | null, blocks: MiaBlock[]): string {
  const show = blocks.find((block) => block.type === "shows");
  const parts: string[] = [remembered(brief)];
  if (show && show.type === "shows" && show.items[0]) {
    const pick = show.items[0];
    parts.push(
      `Avec ce que vous m'avez dit, la prestation la plus juste du catalogue est ${pick.title}, portée par ${pick.providerName}. ${pick.note} Le prix affiché est celui du catalogue, pas un devis ferme.`
    );
  }
  if (blocks.some((block) => block.type === "concepts")) {
    parts.push("Voici trois directions déjà publiées. Dites-moi celle qui vous attire.");
  }
  if (blocks.some((block) => block.type === "places")) {
    parts.push("Le point, s'il y en a un, est un repère. Il ne vaut ni visite technique, ni autorisation.");
  }
  if (blocks.some((block) => block.type === "comparison")) {
    parts.push("Je compare seulement des ateliers du catalogue. Ce qui manque est indiqué.");
  }
  if (blocks.some((block) => block.type === "quote")) {
    parts.push("L'estimation reprend le prix d'appel. Un atelier doit encore la confirmer.");
  }
  if (question && !show) parts.push(question);
  if (parts.length === 1 && parts[0] === "Je vous écoute.") {
    parts.push("Dites-moi ce qui change, je réajuste la proposition.");
  }
  return parts.join(" ");
}

function suggestionsFor(question: string, brief: MiaBrief): { label: string; message: string }[] {
  if (question.includes("occasion")) {
    return [
      { label: "Mariage", message: "C'est pour un mariage." },
      { label: "Inauguration", message: "C'est pour une inauguration." },
      { label: "Entreprise", message: "C'est une soirée d'entreprise." },
    ];
  }
  if (question.includes("effet") || question.includes("direction")) {
    return [
      { label: "Dans le ciel", message: "Je veux quelque chose de spectaculaire dans le ciel." },
      { label: "Sur une façade", message: "Je veux un mapping sur une façade." },
      { label: "Autour des invités", message: "Je veux une expérience immersive." },
    ];
  }
  if (question.includes("ville") || question.includes("avoir lieu")) {
    return [
      { label: "Lyon", message: "À Lyon." },
      { label: "Paris", message: "À Paris." },
      { label: "Versailles", message: "Près de Versailles." },
    ];
  }
  if (question.includes("date") || question.includes("saison")) {
    return [
      { label: "Cet été", message: "Ce sera cet été." },
      { label: "En septembre", message: "Ce sera en septembre." },
      { label: "Pas encore", message: "La date n'est pas encore fixée, disons à l'automne." },
    ];
  }
  if (question.includes("personnes")) {
    return [
      { label: "150 personnes", message: "Environ 150 personnes." },
      { label: "500 personnes", message: "Environ 500 personnes." },
      { label: "2 000 personnes", message: "Environ 2 000 personnes." },
    ];
  }
  if (question.includes("budget") && brief.budgetEur === null) {
    return [
      { label: "40 000 €", message: "Budget de 40 000 €." },
      { label: "80 000 €", message: "Budget de 80 000 €." },
      { label: "150 000 €", message: "Budget de 150 000 €." },
    ];
  }
  if (question.includes("spectacle")) {
    return [
      { label: "Drones", message: "Un spectacle de drones." },
      { label: "Mapping", message: "Un mapping vidéo." },
      { label: "Immersif", message: "Une expérience immersive." },
    ];
  }
  return [];
}
