import { getShowBySlug } from "@/data/shows";
import { listBookedDatesForShow } from "@/lib/db";
import type { AvailabilitySlot } from "@/lib/types";

const DAY_NAMES_FR = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const MONTH_NAMES_FR = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) % 10007;
  }
  return hash;
}

function formatDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Retourne les prochains créneaux indicatifs disponibles pour un spectacle.
 * Combine le délai minimal réglementaire (`leadTimeDays`), le planning indicatif
 * du studio partenaire et les dates déjà réservées en base (PostgreSQL / PGlite).
 */
export async function getUpcomingAvailability(
  showSlug: string,
  count = 8
): Promise<{
  showSlug: string;
  leadTimeDays: number;
  providerName: string;
  slots: AvailabilitySlot[];
}> {
  const show = getShowBySlug(showSlug);
  const resolvedSlug = show?.slug ?? "constellation-imperiale";
  const leadTimeDays = show?.leadTimeDays ?? 14;
  const providerName = show?.provider.name ?? "Collectif Noctilis";
  const bookedDates = new Set(await listBookedDatesForShow(resolvedSlug));

  const slots: AvailabilitySlot[] = [];
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() + Math.max(leadTimeDays, 7));

  let cursor = new Date(start);
  let safetyGuard = 0;

  while (slots.length < count && safetyGuard < 90) {
    safetyGuard += 1;
    const dayOfWeek = cursor.getDay();
    const isPrimeEventDay =
      dayOfWeek === 4 || dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 2;

    if (isPrimeEventDay) {
      const iso = formatDateIso(cursor);
      const seed = hashSeed(`${resolvedSlug}:${iso}`) % 10;

      let status: AvailabilitySlot["status"] = "available";
      let remainingCrews = 2;
      let note = "Équipe technique & direction artistique disponibles";

      if (bookedDates.has(iso) || seed === 0) {
        status = "booked";
        remainingCrews = 0;
        note = "Créneau déjà retenu — liste d'attente ou seconde équipe sur étude";
      } else if (seed === 1 || seed === 2) {
        status = "limited";
        remainingCrews = 1;
        note = "Dernière équipe disponible sur cette date";
      }

      slots.push({
        date: iso,
        dayName: DAY_NAMES_FR[dayOfWeek],
        label: `${cursor.getDate()} ${MONTH_NAMES_FR[cursor.getMonth()]} ${cursor.getFullYear()}`,
        status,
        remainingCrews,
        note,
      });
    }

    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() + 1);
  }

  return {
    showSlug: resolvedSlug,
    leadTimeDays,
    providerName,
    slots,
  };
}
