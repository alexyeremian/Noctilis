import { SHOWS, getShowBySlug } from "@/data/shows";
import type { CategorySlug, Show } from "@/lib/types";
import type { MiaBrief, ProviderCardModel, ShowCardModel } from "@/lib/mia/types";

export function showsForBrief(brief: MiaBrief): Show[] {
  if (brief.categories.length === 0 && !brief.selectedShowSlug) return [];
  const pool = SHOWS.filter((show) => {
    if (brief.selectedShowSlug && show.slug === brief.selectedShowSlug) return true;
    if (brief.categories.length > 0 && !brief.categories.includes(show.category)) return false;
    if (brief.attendees !== null && brief.attendees > show.audienceMax) return false;
    return brief.categories.length > 0;
  });
  const ranked = [...pool].sort((left, right) => score(right, brief) - score(left, brief));
  const open = ranked.filter((show) => !(brief.dismissed ?? []).includes(show.slug));
  return (open.length > 0 ? open : ranked).slice(0, 3);
}

function score(show: Show, brief: MiaBrief): number {
  let value = 0;
  if (brief.budgetEur !== null && show.priceFromEur !== null) {
    value += show.priceFromEur <= brief.budgetEur ? 3 : -1;
  }
  if (brief.attendees !== null) {
    if (brief.attendees >= show.audienceMin && brief.attendees <= show.audienceMax) value += 4;
    else if (brief.attendees < show.audienceMin) value -= brief.attendees * 4 < show.audienceMin ? 8 : 3;
    else value -= 4;
  }
  if (brief.eventLabel && show.eventTypeLabels.some((label) => overlaps(label, brief.eventLabel))) {
    value += 2;
  }
  if (brief.selectedShowSlug === show.slug) value += 5;
  return value;
}

function overlaps(label: string, event: string | null): boolean {
  if (!event) return false;
  const left = label.toLowerCase();
  const right = event.toLowerCase();
  return left.includes(right.slice(0, 6)) || right.includes(left.slice(0, 6));
}

export function toShowCard(show: Show, brief: MiaBrief): ShowCardModel {
  const audienceNote =
    brief.attendees !== null && brief.attendees < show.audienceMin
      ? `Le public annoncé (${brief.attendees}) est sous le minimum catalogue (${show.audienceMin}).`
      : "Fourchette de public indiquée au catalogue.";
  return {
    slug: show.slug,
    title: show.title,
    subtitle: show.subtitle,
    image: show.coverImage,
    priceLabel: show.priceLabel,
    priceFromEur: show.priceFromEur,
    providerName: show.provider.name,
    city: show.provider.city,
    duration: show.durationLabel,
    audience: show.audienceLabel,
    setting: show.indoorOutdoor,
    note: audienceNote,
  };
}

export function providersFor(shows: Show[], brief: MiaBrief): ProviderCardModel[] {
  const byId = new Map<string, Show[]>();
  for (const show of shows.length > 0 ? shows : SHOWS) {
    const list = byId.get(show.provider.id) ?? [];
    list.push(show);
    byId.set(show.provider.id, list);
  }
  const source = shows.length > 0 ? shows : SHOWS.filter((show) => brief.categories.includes(show.category));
  const ids = [...new Set(source.map((show) => show.provider.id))];
  return ids.slice(0, 3).map((id) => {
    const owned = SHOWS.filter((show) => show.provider.id === id);
    const provider = owned[0].provider;
    const prices = owned.map((show) => show.priceFromEur).filter((price): price is number => price !== null);
    const min = prices.length > 0 ? Math.min(...prices) : null;
    return {
      id: provider.id,
      name: provider.name,
      city: provider.city,
      specialties: [...new Set(owned.map((show) => show.categoryLabel))],
      image: owned[0].coverImage,
      imageNote: "Image du catalogue, pas une preuve de disponibilité.",
      coverage: owned[0].coverageZone,
      priceLabel: min === null ? "Sur devis" : `À partir de ${min.toLocaleString("fr-FR")} €`,
      catalogNote: "Note catalogue " + provider.rating.toLocaleString("fr-FR") + " — pas un avis vérifié ici.",
      certifications: provider.certifications,
      shows: owned.slice(0, 3).map((show) => ({ slug: show.slug, title: show.title })),
      fit: fitLabel(owned[0], brief),
    };
  });
}

function fitLabel(show: Show, brief: MiaBrief): string {
  if (brief.budgetEur !== null && show.priceFromEur !== null && show.priceFromEur > brief.budgetEur) {
    return "Le prix d'appel catalogue dépasse le budget indiqué.";
  }
  if (brief.location && show.provider.city.toLowerCase() === brief.location.toLowerCase()) {
    return "L'atelier est dans la ville indiquée. La zone d'intervention reste celle du catalogue.";
  }
  return `Zone catalogue : ${show.coverageZone}.`;
}

export function comparisonShows(brief: MiaBrief): Show[] {
  const pool =
    brief.categories.length > 0
      ? SHOWS.filter((show) => brief.categories.includes(show.category))
      : SHOWS;
  const seen = new Set<string>();
  const picked: Show[] = [];
  for (const show of pool) {
    if (seen.has(show.provider.id)) continue;
    seen.add(show.provider.id);
    picked.push(show);
    if (picked.length === 3) break;
  }
  return picked;
}

/** La prestation du catalogue la plus proche de ce qui a été dit. */
export function bestShows(brief: MiaBrief): Show[] {
  const pool =
    brief.categories.length > 0
      ? SHOWS.filter((show) => brief.categories.includes(show.category))
      : SHOWS;
  const ranked = [...pool].sort((left, right) => score(right, brief) - score(left, brief));
  const open = ranked.filter((show) => !(brief.dismissed ?? []).includes(show.slug));
  return (open.length > 0 ? open : ranked).slice(0, 1);
}

export function chosenShow(brief: MiaBrief): Show | null {
  if (brief.selectedShowSlug) return getShowBySlug(brief.selectedShowSlug) ?? null;
  return showsForBrief(brief)[0] ?? null;
}
