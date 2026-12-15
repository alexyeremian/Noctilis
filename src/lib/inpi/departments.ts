/** Départements reconnus par l'annuaire des entreprises, pour ne pas dépasser le plafond de 10 000 réponses. */
export const DEPARTMENTS = [
  ...Array.from({ length: 19 }, (_, index) => String(index + 1).padStart(2, "0")),
  "2A",
  "2B",
  ...Array.from({ length: 75 }, (_, index) => String(index + 21).padStart(2, "0")),
  "971",
  "972",
  "973",
  "974",
  "975",
  "976",
];
