import { SHOWS, getShowBySlug } from "@/data/shows";
import { bestShows, chosenShow, comparisonShows, providersFor, showsForBrief, toShowCard } from "@/lib/mia/catalog";
import { compareShows } from "@/lib/mia/compare";
import { buildConcepts } from "@/lib/mia/concepts";
import { describePlace } from "@/lib/mia/places";
import { buildEstimate } from "@/lib/mia/quotes";
import { polishText } from "@/lib/mia/model";
import { detectIntent, effectKnown, mergeBrief, missingQuestion, nextSlot } from "@/lib/mia/understand";
import type { MiaAction, MiaBlock, MiaBrief, QuoteModel } from "@/lib/mia/types";
import {
  classifyTurn,
  continueText,
  helloText,
  listenText,
  proposeText,
  toolText,
  type SpokenShow,
} from "@/lib/mia/voice";
import type { Show } from "@/lib/types";

export async function buildReply(input: {
  brief: MiaBrief;
  message: string;
  userId: string;
  action?: MiaAction;
}): Promise<{ brief: MiaBrief; text: string; blocks: MiaBlock[]; quote: QuoteModel | null }> {
  const previous = input.brief;
  const brief = mergeBrief(previous, input.message, input.action);
  const titled = matchShowByTitle(input.message);
  if (titled) {
    brief.selectedShowSlug = titled.slug;
    brief.categories = [titled.category];
  }
  applyCorrections(previous, brief, input.message);
  const intent = detectIntent(input.message, input.action);
  const blocks: MiaBlock[] = [];
  let quote: QuoteModel | null = null;
  const lower = input.message.toLowerCase();
  const asksAdvice = /recommand|meilleure|propose-moi|que me conseilles|vas-y|c'est bon|qu'est-ce que tu proposes|tu proposes quoi/.test(
    lower
  );
  const asksCatalog = /catalogue|quels spectacles|montre-les|montre les/.test(lower);
  const turn = classifyTurn(input.message);
  const slot = nextSlot(brief);
  const question = missingQuestion(brief, intent);
  const revising =
    Boolean(previous.selectedShowSlug) &&
    /autre proposition|un autre spectacle|autre chose|pas celui|pas ça|pas ca|pas ce spectacle|trop cher|moins cher|plus intime|moins spectaculaire/.test(
      lower
    );

  if (turn === "hello" && !hasSubstance(brief)) {
    blocks.push({ type: "suggestions", items: suggestionsFor("occasion", brief) });
    const text = await polishText(helloText(), input.userId);
    return { brief, text, blocks, quote: null };
  }

  const stillListening =
    intent === "discover" &&
    !input.action &&
    !titled &&
    !asksAdvice &&
    !asksCatalog &&
    !revising &&
    slot !== null &&
    !brief.selectedShowSlug;

  if (stillListening && slot) {
    blocks.push({ type: "suggestions", items: suggestionsFor(question ?? "", brief) });
    const text = await polishText(
      listenText({ previous, brief, message: input.message, slot, turn }),
      input.userId
    );
    return { brief, text, blocks, quote: null };
  }

  const chatting =
    intent === "discover" &&
    !input.action &&
    !titled &&
    !asksAdvice &&
    !asksCatalog &&
    Boolean(brief.selectedShowSlug) &&
    !directionChanged(previous, brief);

  if (chatting && brief.selectedShowSlug) {
    const current = getShowBySlug(brief.selectedShowSlug);
    blocks.push({
      type: "suggestions",
      items: followSuggestions(current?.title ?? "ce spectacle", question),
    });
    const text = await polishText(
      continueText({
        previous,
        message: input.message,
        brief,
        show: current ? speakOf(current, brief) : null,
        slot,
        turn,
      }),
      input.userId
    );
    return { brief, text, blocks, quote: null };
  }

  const shows = asksCatalog ? showsForBrief(advisingBrief(brief)) : bestShows(advisingBrief(brief));

  if (intent === "concepts" || (asksAdvice && !effectKnown(brief) && !brief.selectedShowSlug)) {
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
  } else if (shows.length > 0 && intent !== "concepts" && intent !== "places" && effectKnown(advisingBrief(brief))) {
    const picked = shows.slice(0, asksCatalog ? 3 : 1);
    if (!asksCatalog) brief.selectedShowSlug = picked[0].slug;
    blocks.push({ type: "shows", items: picked.map((show) => toShowCard(show, brief)) });
    blocks.push({ type: "providers", items: providersFor(picked, brief) });
    blocks.push({
      type: "suggestions",
      items: [
        {
          label: `Estimer ${picked[0].title}`,
          message: `Prépare une estimation pour ${picked[0].title}.`,
        },
        { label: "Une autre piste", message: "Je voudrais une autre proposition." },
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

  const spokenPick = blocks.some((block) => block.type === "shows") ? shows[0] : show;
  const spoken = spokenPick ? speakOf(spokenPick, brief) : null;
  const kinds = blocks.map((block) => block.type);
  const repeated = Boolean(spokenPick && (brief.dismissed ?? []).includes(spokenPick.slug));
  const proposal =
    spoken && kinds.includes("shows") && !kinds.includes("quote") && !kinds.includes("comparison")
      ? proposeText({ previous, brief, show: spoken, slot, repeated })
      : "";
  const tools = toolText(kinds, spoken);
  const text = await polishText(proposal || tools || "Dites-moi ce que vous voulez ajuster, je réoriente la proposition.", input.userId);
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

function speakOf(show: Show, brief: MiaBrief): SpokenShow {
  return {
    title: show.title,
    subtitle: show.subtitle,
    pitch: show.shortDescription,
    providerName: show.provider.name,
    providerCity: show.provider.city,
    priceLabel: show.priceLabel,
    duration: show.durationLabel,
    audience: show.audienceLabel,
    setting: show.indoorOutdoor,
    coverage: show.coverageZone,
    caution: audienceCaution(show, brief),
  };
}

function audienceCaution(show: Show, brief: MiaBrief): string | null {
  const notes: string[] = [];
  if (brief.attendees !== null && brief.attendees < show.audienceMin) {
    notes.push(
      `Le catalogue le prévoit plutôt à partir de ${show.audienceMin.toLocaleString("fr-FR")} personnes, et vous m'en avez annoncé ${brief.attendees.toLocaleString("fr-FR")}.`
    );
  } else if (brief.attendees !== null && brief.attendees > show.audienceMax) {
    notes.push(`Le catalogue s'arrête à ${show.audienceMax.toLocaleString("fr-FR")} personnes, et vous êtes au-dessus.`);
  }
  if (brief.budgetEur !== null && show.priceFromEur !== null && show.priceFromEur > brief.budgetEur) {
    notes.push(
      `Le prix d'appel dépasse les ${brief.budgetEur.toLocaleString("fr-FR")} € que vous m'avez indiqués.`
    );
  }
  return notes.length > 0 ? notes.join(" ") : null;
}

function hasSubstance(brief: MiaBrief): boolean {
  return Boolean(
    brief.eventLabel ||
      brief.location ||
      brief.dateLabel ||
      brief.aesthetic ||
      brief.selectedShowSlug ||
      brief.categories.length > 0 ||
      brief.attendees !== null ||
      brief.budgetEur !== null
  );
}

function directionChanged(previous: MiaBrief, brief: MiaBrief): boolean {
  return (
    previous.eventLabel !== brief.eventLabel ||
    previous.aesthetic !== brief.aesthetic ||
    previous.attendees !== brief.attendees ||
    previous.budgetEur !== brief.budgetEur ||
    previous.categories.join() !== brief.categories.join() ||
    (previous.dismissed ?? []).join() !== (brief.dismissed ?? []).join() ||
    (previous.selectedShowSlug !== brief.selectedShowSlug && brief.selectedShowSlug === null)
  );
}

function applyCorrections(previous: MiaBrief, brief: MiaBrief, message: string): void {
  const lower = message.toLowerCase();
  const reject = /autre proposition|un autre spectacle|autre chose|pas celui|pas ça|pas ca|pas ce spectacle|change de spectacle/.test(
    lower
  );
  const cheaper = /trop cher|moins cher|trop élevé|trop eleve/.test(lower);
  const intimate = /plus intime|moins spectaculaire|autour des gens|plus proche des invités/.test(lower);
  if ((reject || cheaper || intimate) && previous.selectedShowSlug) {
    if (!brief.dismissed.includes(previous.selectedShowSlug)) brief.dismissed.push(previous.selectedShowSlug);
    if (brief.selectedShowSlug === previous.selectedShowSlug) brief.selectedShowSlug = null;
  }
  if (cheaper && previous.selectedShowSlug) {
    const current = getShowBySlug(previous.selectedShowSlug);
    if (current?.priceFromEur != null && (brief.budgetEur === null || brief.budgetEur >= current.priceFromEur)) {
      brief.budgetEur = current.priceFromEur - 1;
    }
  }
  if (intimate) {
    brief.aesthetic = "Immersif";
    brief.categories = ["experiences-immersives"];
    brief.selectedShowSlug = null;
  }
}

function followSuggestions(title: string, question: string | null): { label: string; message: string }[] {
  const items = [
    { label: `Estimer ${title}`, message: `Prépare une estimation pour ${title}.` },
    { label: "Une autre piste", message: "Je voudrais une autre proposition." },
  ];
  if (question?.includes("budget")) items.push({ label: "40 000 €", message: "Budget de 40 000 €." });
  else if (question?.includes("personnes")) items.push({ label: "200 personnes", message: "Environ 200 personnes." });
  else if (question?.includes("date") || question?.includes("saison")) {
    items.push({ label: "Cet été", message: "Ce sera cet été." });
  } else if (question?.includes("avoir lieu") || question?.includes("ville")) {
    items.push({ label: "Lyon", message: "À Lyon." });
  }
  return items;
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
