import type { ComparisonModel } from "@/lib/mia/types";
import type { Show } from "@/lib/types";

export function compareShows(shows: Show[]): ComparisonModel {
  const columns = shows.map((show) => ({ id: show.provider.id, name: show.provider.name }));
  const cell = (values: (string | null | undefined)[]) =>
    values.map((value) => (value && value.trim() ? value : "Non renseigné"));
  return {
    title: shows.length < 3 ? `${shows.length} atelier${shows.length > 1 ? "s" : ""} au catalogue` : "Trois ateliers du catalogue",
    columns,
    rows: [
      {
        label: "Spectacle",
        values: cell(shows.map((show) => show.title)),
      },
      {
        label: "Prix d'appel",
        values: cell(shows.map((show) => show.priceLabel)),
      },
      {
        label: "Ville de l'atelier",
        values: cell(shows.map((show) => show.provider.city)),
      },
      {
        label: "Zone catalogue",
        values: cell(shows.map((show) => show.coverageZone)),
      },
      {
        label: "Public",
        values: cell(shows.map((show) => show.audienceLabel)),
      },
      {
        label: "Délai catalogue",
        values: cell(shows.map((show) => `${show.leadTimeDays} jours`)),
      },
      {
        label: "Cadre",
        values: cell(shows.map((show) => show.indoorOutdoor)),
      },
      {
        label: "Disponibilité",
        values: cell(shows.map(() => null)),
      },
      {
        label: "Note catalogue",
        values: cell(shows.map((show) => show.provider.rating.toLocaleString("fr-FR"))),
      },
    ],
    comment:
      shows.length < 3
        ? "Le catalogue ne contient pas trois ateliers distincts pour cette demande. Aucune entreprise n'a été ajoutée."
        : "Les cases vides restent vides. La disponibilité n'est pas connue tant qu'une date n'est pas instruite.",
  };
}
