import { knowledgeFromModel, knowledgeFromText, readCompanySite, readPublicSite } from "@/lib/inpi/crawl";
import { sql } from "@/lib/db";
import { searchOrganiserKnowledge } from "@/lib/inpi/knowledge";
import { executeTool } from "@/lib/mia/tools";
import { emptyBrief } from "@/lib/mia/types";

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

const page = "Nous organisons des salons professionnels à Paris. Location de salle à partir de 1 500 €.";
const fallback = knowledgeFromText(page, "https://exemple.test/");
assert(fallback.offers.some((offer) => offer.amountEur === 1500), "le prix 1 500 € est perdu");
assert(
  fallback.excerpts.some((excerpt) => excerpt.toLowerCase().includes("salons professionnels")),
  "l'extrait utile est perdu"
);

const modeled = knowledgeFromModel(
  page,
  JSON.stringify({
    excerpts: ["Nous organisons des salons professionnels à Paris.", "Show de drones inventé à Lyon."],
    offers: [
      { label: "Location de salle à partir de 1 500 €", amountEur: 1500, priceLabel: "1 500 €" },
      { label: "Show inventé", amountEur: 9999, priceLabel: "9 999 €" },
    ],
  }),
  "https://exemple.test/"
);
assert(modeled.excerpts.length === 1, "un extrait absent de la page est gardé");
assert(modeled.offers.length === 1 && modeled.offers[0]?.amountEur === 1500, "un prix absent de la page est gardé");
assert(!JSON.stringify(modeled).includes("9999") && !JSON.stringify(modeled).includes("inventé"), "une invention est gardée");

const personal = knowledgeFromModel(
  "Contactez marie@exemple.test pour un salon professionnel.",
  JSON.stringify({ excerpts: ["Contactez marie@exemple.test pour un salon professionnel."], offers: [] }),
  "https://exemple.test/"
);
assert(personal.excerpts.length === 0, "une adresse e-mail est gardée");

async function networkGuards(): Promise<void> {
  let fetches = 0;
  const boom: typeof fetch = async () => {
    fetches += 1;
    return new Response("no");
  };
  const publicAddress = async () => [{ address: "1.1.1.1" }];
  assert((await readPublicSite("https://127.0.0.1/", boom)) === null && fetches === 0, "une adresse IP est ouverte");
  assert((await readPublicSite("https://localhost/admin", boom)) === null && fetches === 0, "localhost est ouvert");
  assert((await readPublicSite("javascript:alert(1)", boom)) === null && fetches === 0, "une adresse javascript est ouverte");
  assert((await readPublicSite("http://exemple.test/", boom)) === null && fetches === 0, "une adresse non chiffrée est ouverte");
  assert(
    (await readPublicSite("https://exemple.test/", boom, async () => [{ address: "169.254.169.254" }])) === null && fetches === 0,
    "une adresse de métadonnée est ouverte"
  );
  assert(
    (await readPublicSite("https://exemple.test/", boom, async () => [{ address: "10.0.0.8" }])) === null && fetches === 0,
    "une adresse privée est ouverte"
  );

  delete process.env.ANTHROPIC_API_KEY;
  const home = `<html><body><a href="/prestations">Prestations</a><p>${page}</p></body></html>`;
  const service = "<html><body><p>Formule journée 800 € pour un séminaire.</p></body></html>";
  const reading = await readCompanySite(
    "https://exemple.test/accueil",
    async (input) => {
      const url = String(input);
      if (url.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /\n", { headers: { "content-type": "text/plain" } });
      if (url.includes("/prestations")) return new Response(service, { headers: { "content-type": "text/html" } });
      return new Response(home, { headers: { "content-type": "text/html" } });
    },
    publicAddress
  );
  assert(reading !== null, "la page publique n'est pas lue");
  if (!reading) return;
  assert(reading.offers.some((offer) => offer.amountEur === 1500), "le prix de l'accueil est perdu");
  assert(reading.offers.some((offer) => offer.amountEur === 800), "le prix de la page prestations est perdu");
  assert(reading.excerpts.some((excerpt) => /salons professionnels/i.test(excerpt)), "l'extrait de l'accueil est perdu");

  const offsite = await readPublicSite(
    "https://exemple.test/",
    async (input) => {
      const url = String(input);
      if (url.includes("ailleurs.test")) return new Response("secret hors site", { headers: { "content-type": "text/html" } });
      return new Response(`<a href="https://ailleurs.test/tarif">tarif</a><p>Organisation de foires à Lyon.</p>`, {
        headers: { "content-type": "text/html" },
      });
    },
    publicAddress
  );
  assert(offsite !== null && !offsite.text.includes("secret"), "un autre domaine est suivi");
}

async function storedKnowledge(): Promise<void> {
  if (process.env.DATABASE_URL) {
    console.log("base distante : essai d'écriture ignoré");
    return;
  }
  await sql(
    `INSERT INTO inpi_event_companies (siren, name, naf, city, website, activity_text, inpi_status, crawl_status)
     VALUES ('402559595', 'CHATEAUFORM FRANCE', '82.30Z', 'PERSAN', 'https://chateauform.com', 'organisation de séminaires', 'stored', 'done')`
  );
  await sql(
    `INSERT INTO inpi_company_notes (siren, excerpt, source_url)
     VALUES ('402559595', 'Nous organisons des séminaires en résidentiel.', 'https://chateauform.com/')`
  );
  await sql(
    `INSERT INTO inpi_company_offers (siren, label, price_label, amount_eur, source_url)
     VALUES ('402559595', 'Séminaire résidentiel à partir de 1 500 €', '1 500 €', 1500, 'https://chateauform.com/')`
  );
  await sql(
    `INSERT INTO inpi_event_companies (siren, name, naf, city, website, activity_text, inpi_status, crawl_status)
     VALUES ('111111111', 'SALLE ATTENDUE', '82.30Z', 'LYON', 'https://attente.example', 'organisation de congrès', 'stored', 'pending')`
  );
  const found = await searchOrganiserKnowledge("séminaires");
  assert(found[0]?.name === "CHATEAUFORM FRANCE", "la société lue n'est pas retrouvée");
  assert(found[0]?.excerpts[0]?.includes("séminaires en résidentiel") === true, "l'extrait stocké manque");
  assert(found[0]?.prices[0]?.amountEur === 1500, "le prix stocké manque");
  const waiting = await searchOrganiserKnowledge("ATTENDUE");
  assert(waiting[0]?.siteRead === false, "un site non lu est présenté comme lu");
  const viaMia = await executeTool(
    { id: "t", type: "function", function: { name: "search_organisers", arguments: JSON.stringify({ query: "PERSAN" }) } },
    emptyBrief(),
    ""
  );
  const companies = (viaMia.forModel as { companies: { name: string }[] }).companies;
  assert(companies.some((item) => item.name === "CHATEAUFORM FRANCE"), "Mia ne reçoit pas la société lue");
  assert(!JSON.stringify(viaMia.forModel).includes("Show de drones"), "Mia reçoit un fait inventé");
}

networkGuards()
  .then(() => storedKnowledge())
  .then(() => console.log("lecture : extraits réels, prix écrits, rien hors de la page"))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
