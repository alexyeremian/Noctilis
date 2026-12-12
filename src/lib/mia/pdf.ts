import type { QuoteModel } from "@/lib/mia/types";

/** PDF texte, sans bibliothèque. Les accents passent en WinAnsi. */
export function quotePdf(quote: QuoteModel): Uint8Array {
  const lines = [
    "NOCTILIS",
    quote.title,
    "Estimation, pas un devis ferme.",
    "",
    `Atelier : ${quote.providerName}`,
    "",
    ...quote.lines.map((line) => {
      const amount = line.amountEur === null ? "non chiffré" : `${line.amountEur.toLocaleString("fr-FR")} EUR`;
      return `${line.label} — ${amount}`;
    }),
    "",
    quote.htEur === null ? "Total HT : non chiffré" : `Total HT estimé : ${quote.htEur.toLocaleString("fr-FR")} EUR`,
    quote.vatNote,
    quote.ttcNote,
    "",
    `Commission plateforme ${(quote.commissionRate * 100).toLocaleString("fr-FR")} % : ${
      quote.commissionEur === null ? "non calculée" : `${quote.commissionEur.toLocaleString("fr-FR")} EUR`
    }`,
    quote.commissionNote,
    "",
    quote.disclaimer,
    `Statut : ${quote.status === "demande_plateforme" ? "demande transmise à la plateforme" : "estimation"}`,
  ];
  return renderPdf(lines);
}

function renderPdf(lines: string[]): Uint8Array {
  const escaped = lines.map((line) => winAnsi(line).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)"));
  let commands = "BT /F1 11 Tf 48 800 Td 14 TL\n";
  escaped.forEach((line, index) => {
    commands += index === 0 ? `(${line}) Tj\n` : `T* (${line}) Tj\n`;
  });
  commands += "ET";
  const stream = commands;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(pdf.length);
    pdf += object;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index < offsets.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}

function winAnsi(value: string): string {
  return value
    .replace(/€/g, "EUR")
    .replace(/[—–]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[\u202f\u00a0]/g, " ")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\x00-\xff]/g, "");
}
