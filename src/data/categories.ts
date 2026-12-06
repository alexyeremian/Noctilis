import type { ShowCategory } from "@/lib/types";

export const SHOW_CATEGORIES: ShowCategory[] = [
  {
    slug: "drone-shows",
    name: "Drone shows",
    shortLabel: "Drones",
    tagline: "Ciels chorégraphiés",
    description:
      "Essaims lumineux indoor et fresques aériennes grand format, avec ou sans pyrotechnie, pour galas, villes et stades.",
    image: "/images/cat-drone-shows.jpg",
    accentFrom: "#7c3aed",
    accentTo: "#38bdf8",
  },
  {
    slug: "laser-shows",
    name: "Laser shows",
    shortLabel: "Lasers",
    tagline: "Faisceaux & arènes",
    description:
      "Graphismes laser architecturés, du salon privé au stade, synchronisés sur une partition originale.",
    image: "/images/cat-laser-shows.jpg",
    accentFrom: "#22d3ee",
    accentTo: "#a78bfa",
  },
  {
    slug: "mapping-video",
    name: "Mapping vidéo",
    shortLabel: "Mapping",
    tagline: "Façades & dômes",
    description:
      "Récits projetés sur façades, dômes et volumes, pour inaugurations, keynotes et patrimonie vivant.",
    image: "/images/cat-mapping-video.jpg",
    accentFrom: "#818cf8",
    accentTo: "#f472b6",
  },
  {
    slug: "experiences-immersives",
    name: "Expériences immersives",
    shortLabel: "Immersif",
    tagline: "Espaces sensibles",
    description:
      "Parcours d'eau, de lumière et de son qui enveloppent les invités plutôt que de les placer face à une scène.",
    image: "/images/cat-immersive.jpg",
    accentFrom: "#2dd4bf",
    accentTo: "#60a5fa",
  },
  {
    slug: "spectacles-technologiques",
    name: "Spectacles technologiques",
    shortLabel: "Techno",
    tagline: "Scènes augmentées",
    description:
      "Hologrammes, bras lumineux et micro-drones indoor pour révélations de marque et conventions.",
    image: "/images/cat-tech-shows.jpg",
    accentFrom: "#c084fc",
    accentTo: "#38bdf8",
  },
];
