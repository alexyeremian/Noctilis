import { z } from "zod";

export const EVENT_TYPE_OPTIONS = [
  { value: "entreprise", label: "Événement d'entreprise & convention" },
  { value: "lancement-produit", label: "Lancement de produit & keynote" },
  { value: "inauguration", label: "Inauguration & anniversaire de marque" },
  { value: "gala-prive", label: "Soirée de gala & dîner d'exception" },
  { value: "mariage-exception", label: "Mariage & célébration privée" },
  { value: "festival", label: "Festival, concert & arène" },
  { value: "collectivite", label: "Événement municipal & collectivité" },
] as const;

export const BUDGET_OPTIONS = [
  { value: "moins-10k", label: "Moins de 10 000 €" },
  { value: "10k-25k", label: "10 000 € – 25 000 €" },
  { value: "25k-60k", label: "25 000 € – 60 000 €" },
  { value: "60k-120k", label: "60 000 € – 120 000 €" },
  { value: "plus-120k", label: "Plus de 120 000 € (Grand format)" },
  { value: "a-definir", label: "À définir avec un producteur" },
] as const;

export const ATTENDEE_OPTIONS = [
  { value: "moins-100", label: "Moins de 100 participants" },
  { value: "100-300", label: "100 à 300 participants" },
  { value: "300-1000", label: "300 à 1 000 participants" },
  { value: "1000-5000", label: "1 000 à 5 000 spectateurs" },
  { value: "plus-5000", label: "Plus de 5 000 spectateurs" },
] as const;

export const bookingSchema = z.object({
  source: z.enum(["booking_page", "enterprise_page"]).default("booking_page"),
  fullName: z
    .string()
    .trim()
    .min(2, "Veuillez renseigner votre nom et prénom (2 caractères minimum).")
    .max(120, "Le nom ne doit pas dépasser 120 caractères."),
  companyName: z
    .string()
    .trim()
    .max(140, "Le nom de l'organisation est trop long.")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Veuillez saisir une adresse e-mail valide."),
  phone: z
    .string()
    .trim()
    .min(8, "Veuillez indiquer un numéro de téléphone joignable.")
    .max(30, "Le numéro de téléphone semble trop long."),
  eventType: z
    .string()
    .trim()
    .min(2, "Veuillez sélectionner un type d'événement."),
  eventDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Veuillez sélectionner une date souhaitée valide (AAAA-MM-JJ)."),
  location: z
    .string()
    .trim()
    .min(2, "Veuillez indiquer la ville ou le lieu pressenti.")
    .max(160, "Le lieu est trop long."),
  attendees: z
    .string()
    .trim()
    .min(1, "Veuillez préciser le nombre approximatif de participants."),
  budgetRange: z
    .string()
    .trim()
    .min(1, "Veuillez indiquer une enveloppe budgétaire."),
  showSlug: z.string().trim().optional().or(z.literal("")),
  details: z
    .string()
    .trim()
    .max(2500, "Votre message ne peut pas dépasser 2 500 caractères.")
    .optional()
    .or(z.literal("")),
});

export type BookingFormInput = z.infer<typeof bookingSchema>;

export const contactSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Veuillez indiquer votre nom et prénom.")
    .max(120),
  organization: z.string().trim().max(140).optional().or(z.literal("")),
  email: z.string().trim().email("Veuillez saisir une adresse e-mail valide."),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  subject: z
    .string()
    .trim()
    .min(3, "Veuillez sélectionner ou saisir un objet."),
  message: z
    .string()
    .trim()
    .min(10, "Veuillez détailler votre demande (10 caractères minimum).")
    .max(3000, "Votre message ne peut pas dépasser 3 000 caractères."),
});

export type ContactFormInput = z.infer<typeof contactSchema>;
