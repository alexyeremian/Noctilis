import type { IntakeSlot, MiaBrief } from "@/lib/mia/types";

export type SpokenShow = {
  title: string;
  subtitle: string;
  pitch: string;
  providerName: string;
  providerCity: string;
  priceLabel: string;
  duration: string;
  audience: string;
  setting: string;
  coverage: string;
  caution: string | null;
};

export type TurnKind = "hello" | "thanks" | "meta" | "talk";

const ASK: Record<IntakeSlot, [string, string]> = {
  event: [
    "C'est pour quelle occasion ?",
    "Dites-le simplement : un mariage, une inauguration, une soirée d'entreprise, un festival, ou autre chose.",
  ],
  effect: [
    "Vous le voyez plutôt dans le ciel, sur une façade, ou au milieu des invités ?",
    "Qu'est-ce que les gens doivent raconter le lendemain : le ciel, le bâtiment, ou d'avoir été dedans ?",
  ],
  location: [
    "Où est-ce que ça se passe ?",
    "Une ville, un domaine, un château : vous avez déjà un lieu ?",
  ],
  date: [
    "Vous avez une date, ou seulement une saison ?",
    "C'est calé, ou le calendrier est encore ouvert ?",
  ],
  attendees: [
    "Vous serez combien, à peu près ?",
    "Plutôt une tablée, une centaine, ou une foule ?",
  ],
  budget: [
    "Vous avez une enveloppe en tête pour le spectacle ?",
    "Même un ordre de grandeur m'aide. On part sur combien ?",
  ],
};

export function classifyTurn(message: string): TurnKind {
  const lower = message.toLowerCase().trim();
  if (/^(bonjour|bonsoir|salut|hello|coucou|hey)\b/.test(lower) && lower.length < 28) return "hello";
  if (
    /qui es-tu|qui es tu|t'es qui|tu es qui|c'est qui|qu'est-ce que tu|c'est quoi mia|à quoi tu sers|a quoi tu sers|comment tu fonctionnes|comment ça marche|comment ca marche|pourquoi tu (me )?demand|c'est quoi un|c'est quoi une|qu'est-ce qu'un|qu'est-ce qu'une|tu peux faire quoi|tu sais faire/.test(
      lower
    )
  ) {
    return "meta";
  }
  if (/^(merci|super|parfait|génial|genial|ok merci|d'accord)\b/.test(lower) && lower.length < 42) return "thanks";
  return "talk";
}

export function helloText(): string {
  return "Bonjour. Je suis Mia. Racontez-moi votre événement comme vous le diriez à quelqu'un : l'occasion, l'endroit, ce que vous voulez que les gens ressentent. Je vous réponds, je garde ce qui compte, et je ne vous propose un spectacle du catalogue que lorsque j'ai de quoi le choisir juste.";
}

export function metaAnswer(message: string): string {
  const lower = message.toLowerCase();
  if (/drone/.test(lower)) {
    return "Un drone show, dans le catalogue, c'est un essaim lumineux : sous une verrière, ou en fresque dans le ciel, parfois avec de la pyrotechnie. Ça se voit de loin.";
  }
  if (/mapping|façade|facade/.test(lower)) {
    return "Le mapping, c'est un film projeté sur une façade, un dôme ou un volume. Le bâtiment devient l'écran.";
  }
  if (/laser/.test(lower)) {
    return "Un laser show va ici du salon privé au grand format : des faisceaux calés sur une musique.";
  }
  if (/immers/.test(lower)) {
    return "L'immersif enveloppe les invités, eau, lumière, son. On est dedans, pas face à une scène.";
  }
  if (/hologram|technolog/.test(lower)) {
    return "Les spectacles technologiques du catalogue, ce sont des hologrammes, des bras lumineux, des micro-drones en salle. Souvent pour une marque ou une convention.";
  }
  if (/pourquoi/.test(lower)) {
    return "Je ne vous fais pas remplir une fiche. Je demande seulement ce qui change le choix : l'occasion, l'effet, le lieu, la date, la jauge, le budget. Sinon je risque de vous proposer un stade à la place d'une table.";
  }
  if (/comment/.test(lower)) {
    return "Vous me parlez, je retiens, je vous réponds. Quand j'en sais assez, je vous propose une seule prestation du catalogue, avec le prix qui y est affiché. Ce n'est un devis ferme que lorsqu'un atelier l'a confirmé.";
  }
  return "Je suis Mia. Je vous aide à choisir un spectacle du catalogue Noctilis. Je ne sors pas du catalogue, et je n'invente ni un prix ni une disponibilité.";
}

export function listenText(input: {
  previous: MiaBrief;
  brief: MiaBrief;
  message: string;
  slot: IntakeSlot;
  turn: TurnKind;
}): string {
  if (input.turn === "hello") return helloText();
  if (input.turn === "meta") {
    return join(metaAnswer(input.message), ask(input.slot, false));
  }
  const picture = freshPicture(input.previous, input.brief);
  const deferred = justDeferred(input.previous, input.brief);
  const stuck = !picture && deferred.length === 0 && input.turn !== "thanks";
  const head =
    input.turn === "thanks"
      ? "Avec plaisir."
      : picture
        ? picture
        : deferred.length > 0
          ? deferLine(deferred[0])
          : stuckLine(input.slot, input.message);
  const deferredNote = picture && deferred.length > 0 ? deferLine(deferred[0]) : "";
  const comment =
    picture && deferred.length === 0 && countNew(input.previous, input.brief) === 1
      ? aside(input.brief, input.slot)
      : "";
  return join(head, deferredNote, comment, ask(input.slot, stuck));
}

export function proposeText(input: {
  previous: MiaBrief;
  brief: MiaBrief;
  show: SpokenShow;
  slot: IntakeSlot | null;
  repeated: boolean;
}): string {
  const picture = freshPicture(input.previous, input.brief);
  const switched = (input.brief.dismissed ?? []).length > (input.previous.dismissed ?? []).length;
  const lead = picture ? picture : switched ? "D'accord, je change." : "Avec ce que vous m'avez dit, je peux trancher.";
  const again = input.repeated
    ? "J'ai déjà écarté les pistes les plus proches, je reviens donc sur celle-ci."
    : "";
  const offer = `Je vous propose ${input.show.title}, ${input.show.subtitle.charAt(0).toLowerCase()}${input.show.subtitle.slice(1)}. ${input.show.pitch} C'est ${input.show.providerName}, à ${input.show.providerCity}. Le catalogue indique ${input.show.priceLabel}. Ce n'est pas un devis ferme.`;
  const gap = input.slot
    ? gapLine(input.slot)
    : "Si le budget, l'ambiance ou le lieu ne vont pas, dites-le : je change.";
  return join(lead, again, offer, input.show.caution ?? "", gap);
}

export function continueText(input: {
  previous: MiaBrief;
  message: string;
  brief: MiaBrief;
  show: SpokenShow | null;
  slot: IntakeSlot | null;
  turn: TurnKind;
}): string {
  const picture = freshPicture(input.previous, input.brief);
  if (input.turn === "thanks") {
    return join(picture ?? "", "Avec plaisir. On peut préparer l'estimation, partir sur un autre spectacle, ou reprendre un point.");
  }
  if (input.turn === "meta") return join(picture ?? "", metaAnswer(input.message));
  const show = input.show;
  const lower = input.message.toLowerCase();
  if (show && /pourquoi (celui|celle|ça|ca|ce spectacle|cette)/.test(lower)) {
    return `Je reste sur ${show.title} parce que c'est la prestation du catalogue la plus proche de ce que vous m'avez décrit. ${show.pitch}`;
  }
  if (show && /prix|coût|coute|coûte|combien/.test(lower) && !/personnes|invités|invites/.test(lower)) {
    return `${show.title} est affiché ainsi au catalogue : ${show.priceLabel}. Un atelier doit encore confirmer, je ne vous engage pas.`;
  }
  if (show && /qui le (fait|porte)|quel atelier|quelle entreprise|d'où|d'ou/.test(lower)) {
    return `C'est ${show.providerName}, basé à ${show.providerCity}. Zone annoncée au catalogue : ${show.coverage}.`;
  }
  if (show && /durée|duree|combien de temps|longtemps/.test(lower)) {
    return `La durée au catalogue est ${show.duration}.`;
  }
  if (show && /intérieur|interieur|extérieur|exterieur|dehors|dedans/.test(lower)) {
    return `Le catalogue le situe en ${show.setting.toLowerCase()}.`;
  }
  if (show && /jauge|public|personnes/.test(lower)) {
    return `La jauge catalogue est ${show.audience}.`;
  }
  const next = input.slot ? ask(input.slot, false) : "Vous voulez que je détaille l'estimation, ou que je cherche une autre piste ?";
  return join(
    picture ?? "",
    show ? `Je reste avec vous sur ${show.title}.` : "Je vous écoute.",
    next
  );
}

export function toolText(kinds: string[], show: SpokenShow | null): string {
  if (kinds.includes("quote")) {
    return show
      ? `Je prépare l'estimation de ${show.title} à partir du prix d'appel du catalogue. Un atelier doit encore la confirmer.`
      : "Je prépare l'estimation à partir du prix d'appel du catalogue. Un atelier doit encore la confirmer.";
  }
  if (kinds.includes("comparison")) {
    return "Je mets côte à côte des ateliers du catalogue. Ce qui n'est pas écrit, je ne l'invente pas.";
  }
  if (kinds.includes("places")) {
    return "Je vous montre un repère quand j'en ai un. Ce n'est ni une visite technique, ni une autorisation.";
  }
  if (kinds.includes("concepts")) {
    return "Voici trois directions déjà publiées. Dites-moi celle qui vous attire, ou décrivez-la autrement.";
  }
  return "";
}

function ask(slot: IntakeSlot, alternate: boolean): string {
  return ASK[slot][alternate ? 1 : 0];
}

function gapLine(slot: IntakeSlot): string {
  const lines: Record<IntakeSlot, string> = {
    event: "L'occasion m'aiderait encore à affiner, si vous l'avez.",
    effect: "Dites-moi ensuite si vous le voulez dans le ciel, sur une façade, ou au milieu des invités.",
    location: "Le lieu m'aiderait à vérifier que c'est jouable.",
    date: "La date peut rester ouverte : elle sert surtout à parler délai.",
    attendees: "La jauge m'éviterait de viser trop grand ou trop intime.",
    budget: "Un budget, même approximatif, m'évite de rester hors d'échelle.",
  };
  return lines[slot];
}

function deferLine(slot: IntakeSlot): string {
  const lines: Record<IntakeSlot, string> = {
    event: "L'occasion peut rester floue pour l'instant.",
    effect: "On ne fige pas l'ambiance tout de suite.",
    location: "Le lieu peut attendre.",
    date: "La date reste ouverte, ça ne bloque rien.",
    attendees: "Sans jauge précise, je reste sur une échelle souple.",
    budget: "Sans budget, je vous donnerai le prix du catalogue et vous me direz si c'est trop.",
  };
  return lines[slot];
}

function stuckLine(slot: IntakeSlot, message: string): string {
  if (message.trim().length > 36) {
    const hints: Record<IntakeSlot, string> = {
      event: "J'entends ce que vous racontez. Il me faut d'abord l'occasion, même en un mot.",
      effect: "Je vous suis. Il me manque encore l'effet que vous cherchez.",
      location: "Je n'ai pas reconnu de lieu dans ce que vous écrivez.",
      date: "Je n'ai pas vu de date, ni même une saison.",
      attendees: "Je n'ai pas vu de nombre de personnes.",
      budget: "Je n'ai pas vu de montant.",
    };
    return hints[slot];
  }
  return "Dites-moi ça avec vos mots, même si ce n'est pas précis.";
}

function aside(brief: MiaBrief, slot: IntakeSlot): string {
  if (slot === "effect" && brief.eventLabel === "Mariage") {
    return "Pour un mariage, je cherche soit le moment où tout le monde lève les yeux, soit celui où l'on reste près des mariés.";
  }
  if (slot === "effect" && brief.eventLabel === "Inauguration") {
    return "Une inauguration a souvent un bâtiment à révéler. Le ciel marche aussi, si la façade n'est pas le sujet.";
  }
  if (slot === "effect" && brief.eventLabel === "Événement d'entreprise") {
    return "Pour une soirée d'entreprise, certains veulent un final que toute la salle voit, d'autres un moment plus proche des équipes.";
  }
  if (slot === "effect") {
    return "Le même événement peut vivre dans le ciel, sur un mur, ou au milieu des gens. Ce n'est pas le même souvenir.";
  }
  if (slot === "location" && (brief.aesthetic === "Spectaculaire" || brief.categories.includes("drone-shows"))) {
    return "Le ciel demande un extérieur et un peu d'espace autour.";
  }
  if (slot === "location") return "Le lieu change ce qui est jouable, pas seulement le nom d'une ville.";
  if (slot === "date") return "Sans date, rien n'est bloqué. Une saison me suffit pour parler délai.";
  if (slot === "attendees" && (brief.aesthetic === "Spectaculaire" || brief.categories.includes("drone-shows"))) {
    return "Deux cents personnes et dix mille, ce n'est pas le même ciel.";
  }
  if (slot === "attendees") return "La jauge m'empêche de vous proposer un stade pour une table, ou l'inverse.";
  if (slot === "budget") return "Un ordre de grandeur suffit. Je m'en sers pour rester dans le catalogue, pas pour vous facturer.";
  return "";
}

function freshPicture(previous: MiaBrief, brief: MiaBrief): string | null {
  const parts: string[] = [];
  if (brief.eventLabel && brief.eventLabel !== previous.eventLabel) parts.push(eventClause(brief.eventLabel));
  const effect = effectClause(previous, brief);
  if (effect) parts.push(effect);
  if (brief.location && brief.location !== previous.location) parts.push(`ça se passe à ${brief.location}`);
  if (brief.dateLabel && brief.dateLabel !== previous.dateLabel) parts.push(dateClause(brief.dateLabel));
  if (brief.attendees !== null && brief.attendees !== previous.attendees) {
    parts.push(`vous serez environ ${brief.attendees.toLocaleString("fr-FR")} personnes`);
  }
  if (brief.budgetEur !== null && brief.budgetEur !== previous.budgetEur) {
    parts.push(`vous visez ${brief.budgetEur.toLocaleString("fr-FR")} € pour le spectacle`);
  }
  if (parts.length === 0) return null;
  if (parts.length === 1) return `${capitalize(parts[0])}.`;
  return `${capitalize(parts[0])}, ${parts.slice(1).join(", ")}.`;
}

function countNew(previous: MiaBrief, brief: MiaBrief): number {
  let count = 0;
  if (brief.eventLabel && brief.eventLabel !== previous.eventLabel) count += 1;
  if (effectClause(previous, brief)) count += 1;
  if (brief.location && brief.location !== previous.location) count += 1;
  if (brief.dateLabel && brief.dateLabel !== previous.dateLabel) count += 1;
  if (brief.attendees !== null && brief.attendees !== previous.attendees) count += 1;
  if (brief.budgetEur !== null && brief.budgetEur !== previous.budgetEur) count += 1;
  return count;
}

function dateClause(label: string): string {
  if (label === "printemps") return "ce sera au printemps";
  if (label === "été") return "ce sera cet été";
  if (label === "automne") return "ce sera cet automne";
  if (label === "hiver") return "ce sera cet hiver";
  return `vous visez ${label}`;
}

function eventClause(label: string): string {
  const clauses: Record<string, string> = {
    Mariage: "un mariage",
    Inauguration: "une inauguration",
    "Événement d'entreprise": "une soirée d'entreprise",
    Soirée: "une soirée",
    Gala: "un gala",
    Festival: "un festival",
    Collectivité: "un événement de collectivité",
    Lancement: "un lancement",
    Anniversaire: "un anniversaire",
    Convention: "une convention",
    Conférence: "une conférence",
    Fête: "une fête",
    "Événement privé": "un événement privé",
  };
  return clauses[label] ?? label.toLowerCase();
}

function effectClause(previous: MiaBrief, brief: MiaBrief): string | null {
  const changedCategory = brief.categories.join() !== previous.categories.join();
  const changedAesthetic = brief.aesthetic !== previous.aesthetic;
  if (!changedCategory && !changedAesthetic) return null;
  if (brief.categories.includes("mapping-video")) return "on part sur la façade";
  if (brief.categories.includes("experiences-immersives") || brief.aesthetic === "Immersif") {
    return "on se rapproche des invités";
  }
  if (brief.categories.includes("laser-shows")) return "on part sur les lasers";
  if (brief.categories.includes("spectacles-technologiques") || brief.aesthetic === "Futuriste") {
    return "on part sur une scène plus technologique";
  }
  if (brief.categories.includes("drone-shows") || brief.aesthetic === "Spectaculaire") {
    return "on part sur le ciel";
  }
  return null;
}

function justDeferred(previous: MiaBrief, brief: MiaBrief): IntakeSlot[] {
  const before = new Set(previous.deferred ?? []);
  return (brief.deferred ?? []).filter((slot) => !before.has(slot));
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function join(...parts: string[]): string {
  return parts
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(" ")
    .replace(/\s+/g, " ");
}
