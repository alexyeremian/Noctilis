import { mappingEntry, safeHttp, whirrworkEntry } from "@/lib/directory/tech-shows";

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

const drone = whirrworkEntry(
  {
    id: "dronisos",
    name: "Dronisos",
    url: "https://whirrwork.com/providers/dronisos/",
    website: "https://www.dronisos.com/",
    hq_country: "FR",
    service_regions: ["FR", "US"],
    engagement_models: ["service"],
    min_published_price_usd: 12000,
  },
  "Spectacle de drones"
);
assert(drone?.place.startsWith("France") === true, "le pays n'est pas en français");
assert(drone?.offer === "Vend le spectacle", "la vente du spectacle n'est pas reconnue");
assert(drone?.website === "https://www.dronisos.com/", "le site est perdu");
assert(safeHttp("javascript:alert(1)") === null, "un lien script est accepté");

const gear = whirrworkEntry(
  {
    id: "verge",
    name: "Verge",
    url: "https://whirrwork.com/providers/verge/",
    engagement_models: ["purchase"],
  },
  "Spectacle de drones"
);
assert(gear?.offer === "Vend le matériel", "le matériel n'est pas distingué");

const artist = mappingEntry({
  slug: "nova",
  name: "Nova Event",
  url: "https://vjbooking.com/artists/nova",
  country: "France",
  city: "Lyon",
  expertise: ["Projection Mapping", "Motion Graphics"],
  website: "https://nova-event.com/",
});
assert(artist?.trades[0] === "Mapping vidéo", "le mapping n'est pas retenu");
assert(mappingEntry({ slug: "vj", name: "VJ", url: "https://vjbooking.com/artists/vj", expertise: ["Motion Graphics"] }) === null, "un VJ hors mapping est entré");
assert(mappingEntry({ slug: "x", name: "X", url: "https://evil.example/artists/x", expertise: ["Projection Mapping"] }) === null, "un profil hors VJBooking est entré");

console.log("annuaire : fiches filtrées, liens sûrs");
