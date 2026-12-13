/** Centres-villes publics, repères seulement. Pas des sites de spectacle. */
export type CityAnchor = {
  name: string;
  aliases: string[];
  lat: number;
  lng: number;
};

export const CITY_ANCHORS: CityAnchor[] = [
  { name: "Paris", aliases: ["paris"], lat: 48.8566, lng: 2.3522 },
  { name: "Lyon", aliases: ["lyon"], lat: 45.764, lng: 4.8357 },
  { name: "Versailles", aliases: ["versailles"], lat: 48.8049, lng: 2.1204 },
  { name: "Bordeaux", aliases: ["bordeaux"], lat: 44.8378, lng: -0.5792 },
  { name: "Nantes", aliases: ["nantes"], lat: 47.2184, lng: -1.5536 },
  { name: "Marseille", aliases: ["marseille"], lat: 43.2965, lng: 5.3698 },
  { name: "Lille", aliases: ["lille"], lat: 50.6292, lng: 3.0573 },
  { name: "Toulouse", aliases: ["toulouse"], lat: 43.6047, lng: 1.4442 },
  { name: "Nice", aliases: ["nice"], lat: 43.7102, lng: 7.262 },
  { name: "Strasbourg", aliases: ["strasbourg"], lat: 48.5734, lng: 7.7521 },
  { name: "Rennes", aliases: ["rennes"], lat: 48.1173, lng: -1.6778 },
  { name: "Montpellier", aliases: ["montpellier"], lat: 43.6108, lng: 3.8767 },
  { name: "Cannes", aliases: ["cannes"], lat: 43.5528, lng: 7.0174 },
  { name: "Annecy", aliases: ["annecy"], lat: 45.8992, lng: 6.1294 },
  { name: "Grenoble", aliases: ["grenoble"], lat: 45.1885, lng: 5.7245 },
  { name: "Reims", aliases: ["reims"], lat: 49.2583, lng: 4.0317 },
  { name: "Dijon", aliases: ["dijon"], lat: 47.322, lng: 5.0415 },
  { name: "Tours", aliases: ["tours"], lat: 47.3941, lng: 0.6848 },
  { name: "Orléans", aliases: ["orleans", "orléans"], lat: 47.9029, lng: 1.9093 },
  { name: "Aix-en-Provence", aliases: ["aix-en-provence", "aix en provence"], lat: 43.5297, lng: 5.4474 },
  { name: "Biarritz", aliases: ["biarritz"], lat: 43.4832, lng: -1.5586 },
  { name: "Deauville", aliases: ["deauville"], lat: 49.357, lng: 0.075 },
  { name: "Saint-Tropez", aliases: ["saint-tropez", "saint tropez", "st tropez"], lat: 43.2677, lng: 6.6407 },
];

export function findCity(text: string): CityAnchor | null {
  const hay = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
  let found: CityAnchor | null = null;
  for (const city of CITY_ANCHORS) {
    for (const alias of city.aliases) {
      const needle = alias.normalize("NFD").replace(/\p{Diacritic}/gu, "");
      const pattern = new RegExp(`(^|[^a-z])${needle}([^a-z]|$)`);
      if (pattern.test(hay)) found = city;
    }
  }
  return found;
}
