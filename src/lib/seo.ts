import type { Show } from "@/lib/types";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://noctilis.fr";

export const SITE_NAME = "NOCTILIS";
export const SITE_TAGLINE = "Scènes célestes & spectacles augmentés";
export const SITE_DESCRIPTION =
  "Découvrez, comparez et réservez des spectacles technologiques et lumineux d'exception : drone shows, laser shows, mapping vidéo architectural, expériences immersives et performances robotiques.";

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/images/hero-drones.jpg`,
    description: SITE_DESCRIPTION,
    email: "contact@noctilis.fr",
    telephone: "+33 1 86 95 42 10",
    address: {
      "@type": "PostalAddress",
      streetAddress: "14 Rue de Turenne",
      addressLocality: "Paris",
      postalCode: "75004",
      addressCountry: "FR",
    },
    areaServed: ["FR", "CH", "BE", "MC", "LU"],
  };
}

export function buildShowJsonLd(show: Show) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: show.title,
    description: show.shortDescription,
    serviceType: show.categoryLabel,
    image: `${SITE_URL}${show.coverImage}`,
    provider: {
      "@type": "Organization",
      name: `${SITE_NAME} — ${show.provider.name}`,
      url: SITE_URL,
    },
    areaServed: show.coverageZone,
    offers:
      show.priceFromEur !== null
        ? {
            "@type": "Offer",
            priceCurrency: "EUR",
            price: show.priceFromEur,
            availability: "https://schema.org/InStock",
            url: `${SITE_URL}/spectacles/${show.slug}`,
          }
        : {
            "@type": "Offer",
            priceCurrency: "EUR",
            description: "Tarification sur devis personnalisé",
            url: `${SITE_URL}/reserver?spectacle=${show.slug}`,
          },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}
