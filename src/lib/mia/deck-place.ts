import { deckPlaceQuery, type MiaDeck } from "@/lib/mia/deck";
import { findCity } from "@/lib/mia/gazetteer";
import { geocodeTrusted } from "@/lib/mia/places";
import type { MiaBrief } from "@/lib/mia/types";

/** Géocode le lieu de la présentation quand il a changé. Rien n'est inventé si la recherche échoue. */
export async function locateDeck(deck: MiaDeck, brief: MiaBrief): Promise<MiaDeck> {
  const query = deckPlaceQuery(deck, brief);
  if (!query) return deck.place ? { ...deck, place: null } : deck;
  if (deck.place?.query === query) return deck;
  const found = await geocodeTrusted(query);
  if (found) {
    return { ...deck, place: { query, label: found.name, lat: found.lat, lng: found.lng, source: "geoplateforme" } };
  }
  const city = findCity(query);
  if (city) {
    return { ...deck, place: { query, label: `Centre de ${city.name}`, lat: city.lat, lng: city.lng, source: "reference" } };
  }
  return { ...deck, place: null };
}
