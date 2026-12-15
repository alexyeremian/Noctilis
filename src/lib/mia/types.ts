import type { CategorySlug } from "@/lib/types";

export type MiaIntent = "discover" | "places" | "compare" | "quote" | "concepts" | "update";

export type IntakeSlot = "event" | "effect" | "location" | "date" | "attendees" | "budget";

export type MiaBrief = {
  eventLabel: string | null;
  dateLabel: string | null;
  location: string | null;
  attendees: number | null;
  budgetEur: number | null;
  categories: CategorySlug[];
  aesthetic: string | null;
  constraints: string[];
  selectedShowSlug: string | null;
  options: string[];
  /** Sujets que la personne a laissés ouverts, pour ne pas reposer la même question. */
  deferred: IntakeSlot[];
  /** Spectacles déjà écartés dans la conversation. */
  dismissed: string[];
  /** Mémoire longue : décisions et zones encore ouvertes, isolées dans ce projet. */
  summary: string;
  decisions: string[];
  unknowns: string[];
};

export type MiaAction =
  | { type: "select_show"; slug: string }
  | { type: "quote_show"; slug: string }
  | { type: "compare" }
  | { type: "places" };

export type ShowCardModel = {
  slug: string;
  title: string;
  subtitle: string;
  image: string;
  priceLabel: string;
  priceFromEur: number | null;
  providerName: string;
  city: string;
  duration: string;
  audience: string;
  setting: string;
  note: string;
};

export type ProviderCardModel = {
  id: string;
  name: string;
  city: string;
  specialties: string[];
  image: string;
  imageNote: string;
  coverage: string;
  priceLabel: string;
  catalogNote: string;
  certifications: string[];
  shows: { slug: string; title: string }[];
  fit: string;
  source?: string;
  profileUrl?: string | null;
};

export type MapPoint = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: "repere" | "lieu";
  caption: string;
};

export type PlaceCardModel = {
  status: "unavailable" | "reference" | "geocoded";
  headline: string;
  detail: string;
  points: MapPoint[];
  geography: string;
  technical: string;
  regulatory: string;
  reminders: string[];
};

export type ComparisonModel = {
  title: string;
  columns: { id: string; name: string }[];
  rows: { label: string; values: string[] }[];
  comment: string;
};

export type QuoteLine = {
  label: string;
  amountEur: number | null;
  note: string;
};

export type QuoteModel = {
  id: string;
  kind: "estimation";
  title: string;
  providerName: string;
  providerId: string;
  showSlug: string;
  lines: QuoteLine[];
  htEur: number | null;
  vatNote: string;
  ttcNote: string;
  commissionRate: number;
  commissionEur: number | null;
  commissionNote: string;
  status: "estimation" | "demande_plateforme";
  disclaimer: string;
};

export type ConceptModel = {
  name: string;
  pitch: string;
  direction: string;
  showSlug: string;
  showTitle: string;
  image: string;
  imageNote: string;
  providerName: string;
  budgetNote: string;
  constraints: string[];
  runningOrder: string[];
};

export type SuggestionModel = { label: string; message: string };

export type MiaBlock =
  | { type: "shows"; items: ShowCardModel[] }
  | { type: "providers"; items: ProviderCardModel[] }
  | { type: "places"; place: PlaceCardModel }
  | { type: "comparison"; comparison: ComparisonModel }
  | { type: "quote"; quote: QuoteModel }
  | { type: "concepts"; items: ConceptModel[] }
  | { type: "suggestions"; items: SuggestionModel[] };

export type ProjectSummary = {
  id: string;
  title: string;
  updatedAt: string;
};

export type MiaMessage = {
  id: string;
  role: "user" | "mia";
  text: string;
  blocks: MiaBlock[];
};

export function emptyBrief(): MiaBrief {
  return {
    eventLabel: null,
    dateLabel: null,
    location: null,
    attendees: null,
    budgetEur: null,
    categories: [],
    aesthetic: null,
    constraints: [],
    selectedShowSlug: null,
    options: [],
      deferred: [],
      dismissed: [],
      summary: "",
      decisions: [],
      unknowns: [],
    };
}
