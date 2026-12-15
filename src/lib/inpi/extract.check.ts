import { extractInpiCompany, publicCompanyFromSearchHit, websiteFromDomain } from "@/lib/inpi/extract";
import { advanceInpiSync, listEventCompanies } from "@/lib/inpi/sync";

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

const hit = {
  siren: "402559595",
  nom_complet: "CHATEAUFORM' FRANCE",
  activite_principale: "82.30Z",
  etat_administratif: "A",
  statut_diffusion: "O",
  opposition_diffusion_commerciale: true,
  dirigeants: [{ nom: "NE-DOIT-PAS-ETRE-COPIE", prenoms: "BEATRICE" }],
  siege: {
    adresse: "22 RUE DU HUIT MAI 1945 95340 PERSAN",
    code_postal: "95340",
    libelle_commune: "PERSAN",
    latitude: "49.146",
    longitude: "2.278",
  },
};

const company = publicCompanyFromSearchHit(hit);
assert(company?.name === "CHATEAUFORM' FRANCE", "le nom public manque");
assert(company?.latitude === 49.146, "la latitude manque");
assert(company?.commercialOutreachAllowed === false, "l'opposition commerciale est ignorée");
assert(!JSON.stringify(company).includes("NE-DOIT-PAS-ETRE-COPIE"), "un dirigeant a été copié");
assert(publicCompanyFromSearchHit({ ...hit, statut_diffusion: "N" }) === null, "une société non diffusible passe");
assert(websiteFromDomain("javascript:alert(1)") === null, "un domaine dangereux passe");
assert(websiteFromDomain("inpi.fr") === "https://inpi.fr", "le domaine n'est pas normalisé");

const extracted = extractInpiCompany({
  formality: {
    diffusionINSEE: "O",
    diffusionCommerciale: true,
    content: {
      natureCessation: null,
      personneMorale: {
        identite: {
          entreprise: { denomination: "INPI", codeApe: "8230Z", siren: "123456789" },
          description: { objet: "administration de formalités" },
          nomsDeDomaine: [{ nomDomaine: "inpi.fr" }],
        },
        adresseEntreprise: {
          adresse: { numVoie: "15", typeVoie: "RUE", voie: "des Minimes", codePostal: "92400", commune: "Courbevoie" },
        },
        composition: {
          pouvoirs: [{ individu: { descriptionPersonne: { nom: "Martin", numeroSecu: "151019240000000", dateDeNaissance: "1951-01" } } }],
        },
      },
    },
  },
});
assert(extracted?.naf === "82.30Z", "le code APE n'est pas normalisé");
assert(extracted?.website === "https://inpi.fr", "le domaine du registre manque");
assert(extracted?.address === "15 RUE des Minimes, 92400 Courbevoie", "l'adresse du siège manque");
assert(extracted?.activityText === "administration de formalités", "l'objet social manque");
assert(!JSON.stringify(extracted).includes("151019240000000"), "un numéro personnel a été repris");
assert(!JSON.stringify(extracted).includes("Martin"), "un dirigeant a été repris");

const hidden = extractInpiCompany({
  formality: { diffusionINSEE: "N", content: { personneMorale: { identite: { entreprise: { denomination: "Secrète", codeApe: "82.30Z" } } } } },
});
assert(hidden?.diffusible === false, "une fiche non diffusible est gardée");

async function syncRound(): Promise<void> {
  if (process.env.DATABASE_URL) {
    console.log("base distante : essai d'écriture ignoré");
    return;
  }
  const search = async () =>
    new Response(
      JSON.stringify({
        results: [hit, { ...hit, siren: "111111111", statut_diffusion: "N", nom_complet: "CACHEE" }],
        total_pages: 1,
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  const first = await advanceInpiSync({
    budgetMs: 1_500,
    minIntervalMs: 0,
    fetchImpl: (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (!url.includes("recherche-entreprises")) throw new Error(url);
      return search();
    }) as typeof fetch,
  });
  assert(first.discovered >= 1, "aucune société repérée");
  const listed = await listEventCompanies("CHATEAUFORM");
  assert(listed.companies.some((item) => item.siren === "402559595"), "la société repérée n'est pas en base");
  assert(listed.companies.every((item) => item.website === null), "un site a été inventé");
  const hiddenRows = await listEventCompanies("CACHEE");
  assert(hiddenRows.total === 0, "une société non diffusible est en base");

  process.env.INPI_USERNAME = "compte@example.test";
  process.env.INPI_PASSWORD = "secret-de-test";
  const second = await advanceInpiSync({
    budgetMs: 2_000,
    minIntervalMs: 0,
    fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/sso/login")) {
        const body = JSON.parse(String(init?.body ?? "{}")) as { password?: string };
        assert(body.password === "secret-de-test", "le mot de passe n'est pas transmis au login");
        return new Response(JSON.stringify({ token: "jeton-de-test-12345678" }), { status: 200 });
      }
      if (url.endsWith("/api/companies/402559595")) {
        return new Response(
          JSON.stringify({
            formality: {
              diffusionINSEE: "O",
              content: {
                personneMorale: {
                  identite: {
                    entreprise: { denomination: "CHATEAUFORM' FRANCE", codeApe: "82.30Z" },
                    description: { objet: "organisation de séminaires" },
                    nomsDeDomaine: [{ nomDomaine: "chateauform.com" }],
                  },
                },
              },
            },
          }),
          { status: 200 }
        );
      }
      return search();
    }) as typeof fetch,
  });
  assert(second.stored >= 1, "la fiche INPI n'est pas enregistrée");
  const after = await listEventCompanies("CHATEAUFORM");
  assert(after.companies[0]?.website === "https://chateauform.com", "le domaine déclaré n'est pas enregistré");
  assert(after.companies[0]?.activityText === "organisation de séminaires", "le texte d'activité manque");
  delete process.env.INPI_USERNAME;
  delete process.env.INPI_PASSWORD;
}

syncRound()
  .then(() => console.log("inpi : sociétés 82.30Z filtrées, domaine lu, rien d'inventé"))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
