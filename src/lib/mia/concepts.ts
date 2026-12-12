import { SHOWS } from "@/data/shows";
import type { MiaBrief, ConceptModel } from "@/lib/mia/types";
import type { CategorySlug, Show } from "@/lib/types";

const NAMES: Record<CategorySlug, { name: string; direction: string }> = {
  "drone-shows": {
    name: "Ciel écrit",
    direction: "Une fresque aérienne, lisible de loin, sans occuper la salle.",
  },
  "laser-shows": {
    name: "Faisceaux",
    direction: "Une architecture de lumière, du salon au stade.",
  },
  "mapping-video": {
    name: "Façade récit",
    direction: "Le bâtiment devient l'écran, si le propriétaire l'autorise.",
  },
  "experiences-immersives": {
    name: "Nuit enveloppante",
    direction: "Les invités traversent la lumière plutôt que de lui faire face.",
  },
  "spectacles-technologiques": {
    name: "Scène augmentée",
    direction: "La prise de parole ou la révélation passe par la scène.",
  },
};

export function buildConcepts(brief: MiaBrief): ConceptModel[] {
  const preferred = brief.categories.length > 0 ? brief.categories : defaultCategories(brief);
  const used = new Set<string>();
  const concepts: ConceptModel[] = [];
  for (const slug of preferred) {
    const show = SHOWS.find((item) => item.category === slug && !used.has(item.provider.id));
    if (!show) continue;
    used.add(show.provider.id);
    concepts.push(toConcept(show, brief));
    if (concepts.length === 3) break;
  }
  if (concepts.length < 3) {
    for (const show of SHOWS) {
      if (used.has(show.provider.id)) continue;
      used.add(show.provider.id);
      concepts.push(toConcept(show, brief));
      if (concepts.length === 3) break;
    }
  }
  return concepts;
}

function defaultCategories(brief: MiaBrief): CategorySlug[] {
  if (brief.aesthetic === "Immersif") {
    return ["experiences-immersives", "mapping-video", "drone-shows"];
  }
  return ["drone-shows", "mapping-video", "experiences-immersives"];
}

function toConcept(show: Show, brief: MiaBrief): ConceptModel {
  const meta = NAMES[show.category];
  const budgetNote =
    brief.budgetEur === null
      ? "Budget non indiqué. Le prix d'appel catalogue est une estimation."
      : show.priceFromEur === null
        ? `Budget indiqué : ${brief.budgetEur.toLocaleString("fr-FR")} €. Ce spectacle est sur devis.`
        : show.priceFromEur <= brief.budgetEur
          ? `Prix d'appel ${show.priceFromEur.toLocaleString("fr-FR")} €, dans le budget indiqué. Le reste n'est pas affecté.`
          : `Prix d'appel ${show.priceFromEur.toLocaleString("fr-FR")} €, au-dessus du budget indiqué.`;
  return {
    name: meta.name,
    pitch: show.shortDescription,
    direction: meta.direction,
    showSlug: show.slug,
    showTitle: show.title,
    image: show.coverImage,
    imageNote: "Image du catalogue NOCTILIS. Ce n'est pas une réalisation de ce projet.",
    providerName: show.provider.name,
    budgetNote,
    constraints: show.technicalSpecs.slice(0, 3).map((spec) => `${spec.label} : ${spec.value}`),
    runningOrder: [
      "Accueil et installation, selon le délai catalogue.",
      show.durationLabel + " de spectacle.",
      "Repli. Les autorisations se traitent avant, pas le soir même.",
    ],
  };
}
