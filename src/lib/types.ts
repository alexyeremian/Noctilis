export type CategorySlug =
  | "drone-shows"
  | "laser-shows"
  | "mapping-video"
  | "experiences-immersives"
  | "spectacles-technologiques";

export type BudgetTier = "essentiel" | "signature" | "prestige" | "monumental";

export type EventTypeSlug =
  | "entreprise"
  | "lancement-produit"
  | "inauguration"
  | "gala-prive"
  | "mariage-exception"
  | "festival"
  | "collectivite";

export interface ShowCategory {
  slug: CategorySlug;
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  image: string;
  accentFrom: string;
  accentTo: string;
}

export interface ShowGalleryItem {
  src: string;
  alt: string;
  caption: string;
  sceneTag: string;
}

export interface TechnicalSpec {
  label: string;
  value: string;
}

export interface ProviderSummary {
  id: string;
  name: string;
  city: string;
  certifications: string[];
  rating: number;
}

export interface Show {
  slug: string;
  title: string;
  subtitle: string;
  category: CategorySlug;
  categoryLabel: string;
  shortDescription: string;
  experienceDescription: string;
  highlights: string[];
  pricingMode: "from_price" | "custom_quote";
  priceFromEur: number | null;
  priceLabel: string;
  budgetTier: BudgetTier;
  durationLabel: string;
  audienceMin: number;
  audienceMax: number;
  audienceLabel: string;
  eventTypes: EventTypeSlug[];
  eventTypeLabels: string[];
  coverageZone: string;
  leadTimeDays: number;
  setupTime: string;
  indoorOutdoor: "Extérieur" | "Intérieur" | "Intérieur & Extérieur";
  technicalSpecs: TechnicalSpec[];
  coverImage: string;
  gallery: ShowGalleryItem[];
  videoPreviewCaption: string;
  videoPreviewDuration: string;
  featured: boolean;
  provider: ProviderSummary;
}

export interface BookingRecord {
  id: string;
  reference: string;
  source: "booking_page" | "enterprise_page";
  fullName: string;
  companyName: string | null;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  location: string;
  attendees: string;
  budgetRange: string;
  showSlug: string | null;
  showTitle: string | null;
  details: string | null;
  estimatedDepositEur: number | null;
  status: string;
  createdAt: string;
}

export interface ContactRecord {
  id: string;
  reference: string;
  fullName: string;
  organization: string | null;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface AvailabilitySlot {
  date: string;
  label: string;
  dayName: string;
  status: "available" | "limited" | "booked";
  remainingCrews: number;
  note: string;
}
