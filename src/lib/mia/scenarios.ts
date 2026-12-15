import { runMiaTurn, runWithClient, type HistoryTurn } from "@/lib/mia/agent";
import { readAllowlistedPage, useCompanySource, usePageReader } from "@/lib/mia/companies";
import { claudeRequestBody, parseCompletionStream, MiaModelError, publicModelError, type LlmMessage, type ModelClient, type ModelResult } from "@/lib/mia/llm";
import { noteExplicitFacts } from "@/lib/mia/memory";
import { executeTool } from "@/lib/mia/tools";
import { emptyBrief } from "@/lib/mia/types";
import type { DirectoryEntry } from "@/lib/directory/tech-shows";
import { getShowBySlug, SHOWS } from "@/data/shows";
import { applyDeckOps, changedSections, parseDeckCommand, resolveDeck } from "@/lib/mia/deck";

const FIXTURE: DirectoryEntry[] = [
  {
    id: "whirr:dronisos",
    name: "Dronisos",
    trades: ["Spectacle de drones", "Drones en intérieur"],
    place: "France · global",
    website: "https://www.dronisos.com/",
    profileUrl: "https://whirrwork.com/providers/dronisos",
    source: "Whirrwork",
    offer: "Vend le spectacle",
    priceLabel: "Prix publié ailleurs : à partir de 12 000 USD",
  },
  {
    id: "whirr:skymagic",
    name: "SkyMagic",
    trades: ["Spectacle de drones"],
    place: "Royaume-Uni",
    website: null,
    profileUrl: "https://whirrwork.com/providers/skymagic",
    source: "Whirrwork",
    offer: "Vend le matériel",
    priceLabel: null,
  },
  {
    id: "vj:lumiere",
    name: "Atelier Lumière",
    trades: ["Mapping vidéo"],
    place: "Lyon, France",
    website: "https://vjbooking.com/artists/lumiere",
    profileUrl: "https://vjbooking.com/artists/lumiere",
    source: "VJBooking",
    offer: "Atelier de mapping",
    priceLabel: null,
  },
];

export async function runMiaScenarios(): Promise<string[]> {
  useCompanySource(async () => ({
    entries: FIXTURE,
    notes: ["Shows de drones : Whirrwork.", "Mapping vidéo : VJBooking."],
    fetchedAt: "2026-12-15T00:00:00.000Z",
  }));
  usePageReader(async (entry) => `Page publique de ${entry.name}. Vend des spectacles de drones en France.`);
  const notes: string[] = [];
  notes.push(await scenarioMemory());
  notes.push(await scenarioBudgetCeiling());
  notes.push(await scenarioConversation());
  notes.push(await scenarioComplex());
  notes.push(await scenarioAside());
  notes.push(await scenarioResume());
  notes.push(await scenarioNoAvailability());
  notes.push(await scenarioNoInvention());
  notes.push(await scenarioStream());
  notes.push(await scenarioClaudeRequest());
  notes.push(await scenarioMissingModel());
  notes.push(await scenarioBudgetStop());
  notes.push(await scenarioRealCompanies());
  notes.push(await scenarioDeckTruth());
  notes.push(await scenarioDeckEdits());
  notes.push(await scenarioDeckByModel());
  return notes;
}

async function scenarioMemory(): Promise<string> {
  let brief = emptyBrief();
  brief = noteExplicitFacts(brief, "Bonjour, je voudrais organiser un événement pour mon entreprise.");
  assert(brief.eventLabel === "événement d'entreprise", "l'événement d'entreprise n'est pas retenu");
  brief = noteExplicitFacts(brief, "Ce serait pour environ 200 personnes.");
  assert(brief.attendees === 200, "les 200 personnes ne sont pas retenues");
  assert(brief.eventLabel === "événement d'entreprise", "l'événement a été oublié");
  brief = noteExplicitFacts(brief, "Et plutôt un spectacle de drones.");
  assert(brief.categories.includes("drone-shows"), "les drones ne sont pas retenus");
  assert(brief.attendees === 200, "les 200 personnes ont été perdues");
  return "mémoire : entreprise, 200 personnes, drones";
}

async function scenarioBudgetCeiling(): Promise<string> {
  let brief = noteExplicitFacts(emptyBrief(), "Mon budget est de 10 000 €.");
  assert(brief.budgetEur === 10000, "10 000 € non lu");
  brief = noteExplicitFacts(brief, "Finalement, je ne peux dépasser 6 000 €.");
  assert(brief.budgetEur === 6000, "le plafond 6 000 € n'a pas remplacé 10 000");
  const search = await executeTool(
    call("search_shows", { category: "drone-shows", maxBudgetEur: 6000, attendees: 200 }),
    brief,
    "budget 6000"
  );
  const payload = search.forModel as { companies: { name: string; fitsBudget: boolean }[] };
  assert(payload.companies.length > 0, "aucune entreprise réelle");
  assert(payload.companies.every((item) => item.fitsBudget === false), "une entreprise sans prix en euros est vendue comme adaptée au budget");
  assert(!payload.companies.some((item) => item.name === "Atelier Ciel Noir"), "une entreprise factice est revenue");
  const rejected = await executeTool(call("update_memory", { budgetEur: 99000 }), brief, "Finalement, je ne peux dépasser 6 000 €.");
  assert((rejected.forModel as { rejected: string[] }).rejected.includes("budgetEur"), "un budget inventé a été accepté");
  assert(rejected.brief.budgetEur === 6000, "le budget a été écrasé");
  return "budget : 10 000 puis 6 000, rien au-dessus n'est vendu comme adapté";
}

async function scenarioConversation(): Promise<string> {
  const prompts: string[] = [];
  const client = scripted((turn) => {
    prompts.push(systemOf(turn));
    const last = lastUser(turn);
    if (/spectaculaire/.test(last) && !hasTool(turn)) {
      return tools([{ name: "draft_directions", arguments: {} }]);
    }
    if (hasTool(turn)) return text("Pour un effet spectaculaire, je partirais d'une direction du catalogue, pas d'une idée hors liste.");
    return text("D'accord. Je garde ça et j'attends la suite.");
  });
  let brief = emptyBrief();
  const history: HistoryTurn[] = [];
  const steps = [
    "Bonjour, je voudrais organiser un événement pour mon entreprise.",
    "Ce serait pour environ 200 personnes.",
    "J'aimerais quelque chose d'assez spectaculaire.",
    "Et plutôt un spectacle de drones.",
  ];
  for (const message of steps) {
    const result = await runWithClient({ brief, history, message }, client);
    history.push({ role: "user", text: message });
    history.push({ role: "mia", text: result.text, blocks: result.blocks });
    brief = result.brief;
  }
  assert(brief.attendees === 200, "la conversation oublie les 200 personnes");
  assert(brief.categories.includes("drone-shows"), "la conversation oublie les drones");
  assert(prompts.at(-1)?.includes("200") === true, "le modèle ne reçoit pas les 200 personnes");
  assert(/drone-shows/.test(prompts.at(-1) ?? ""), "le modèle ne reçoit pas la catégorie drones");
  assert(history.some((item) => item.blocks?.some((block) => block.type === "concepts")), "aucune direction catalogue");
  return "conversation : le fil tient jusqu'aux drones";
}

async function scenarioComplex(): Promise<string> {
  const client = scripted((turn) => {
    if (!hasTool(turn)) {
      return tools([
        { name: "lookup_place", arguments: { query: "Versailles" } },
        { name: "search_shows", arguments: { category: "drone-shows", attendees: 300 } },
        { name: "search_providers", arguments: { category: "drone-shows" } },
      ]);
    }
    const joined = toolText(turn);
    const ids = [...joined.matchAll(/"id":"(whirr:[^"]+|vj:[^"]+)"/g)].map((item) => item[1]);
    if (ids.length >= 2 && !joined.includes("compare_shows")) {
      return tools([
        { name: "compare_shows", arguments: { slugs: [ids[0], ids[1]] } },
        { name: "estimate_quote", arguments: { slug: ids[0] } },
      ]);
    }
    return text("Le repère est géocodé, ce n'est pas une autorisation. L'estimation ne fixe pas de montant, et la disponibilité n'est pas connue.");
  });
  const message = "Trouve-moi un endroit original à proximité de Versailles pour organiser un spectacle de drones, compare les prestataires et prépare-moi un devis.";
  const result = await runWithClient({ brief: emptyBrief(), history: [], message }, client);
  const place = result.blocks.find((block) => block.type === "places");
  const quote = result.blocks.find((block) => block.type === "quote");
  const comparison = result.blocks.find((block) => block.type === "comparison");
  assert(place?.type === "places", "aucun lieu");
  if (place?.type === "places") {
    const said = `${place.place.detail} ${place.place.regulatory}`;
    assert(/autoris|instruite|vérifier/i.test(said), "le lieu ne dit pas ce qui reste à vérifier");
    assert(!/est autorisé|site validé|techniquement exploitable/i.test(said), "le lieu est présenté comme autorisé");
  }
  assert(comparison?.type === "comparison", "pas de comparaison");
  assert(quote?.type === "quote", "pas d'estimation");
  if (quote?.type === "quote") {
    assert(quote.quote.htEur === null, "un montant en euros a été inventé");
    assert(quote.quote.providerName === "Dronisos", "l'estimation ne porte pas l'entreprise réelle");
    assert(quote.quote.status === "estimation", "l'estimation est présentée comme un devis ferme");
    assert(/pas un devis/i.test(quote.quote.disclaimer), "le prix publié est présenté comme un devis Noctilis");
  }
  assert(result.brief.location === "Versailles", "Versailles n'est pas en mémoire");
  assert(result.brief.categories.includes("drone-shows"), "les drones ne sont pas en mémoire");
  return "demande composée : lieu, comparaison, estimation catalogue";
}

async function scenarioAside(): Promise<string> {
  const client = scripted(() =>
    text("Un drone show s'écrit dans le ciel. Un mapping se projette sur un bâtiment, si son propriétaire est d'accord. Je ne lance aucune demande.")
  );
  const result = await runWithClient({
    brief: emptyBrief(),
    history: [],
    message: "Quelle est la différence entre un spectacle de drones et un mapping vidéo ?",
  }, client);
  assert(!result.blocks.some((block) => block.type === "quote"), "une question a déclenché une estimation");
  assert(!/réservation est faite|devis a été envoyé/i.test(result.text), "une action inexistante est annoncée");
  return "hors parcours : réponse sans réservation";
}

async function scenarioResume(): Promise<string> {
  const brief = noteExplicitFacts(emptyBrief(), "Anniversaire d'entreprise à Lyon pour 400 personnes.");
  const history: HistoryTurn[] = [
    { role: "user", text: "Anniversaire d'entreprise à Lyon pour 400 personnes, plutôt spectaculaire.", blocks: [] },
    { role: "mia", text: "Je retiens Lyon et 400 personnes.", blocks: [] },
  ];
  let seen = "";
  const client: ModelClient = async (turn) => {
    seen = turn.messages.map((item) => ("content" in item ? item.content ?? "" : "")).join("\n");
    return text("On reprend l'anniversaire à Lyon, pour 400 personnes.");
  };
  const result = await runWithClient({ brief, history, message: "Reprenons le projet dont on parlait hier." }, client);
  assert(seen.includes("Lyon"), "Lyon n'est pas redonné au modèle");
  assert(seen.includes("400"), "les 400 personnes ne sont pas redonnées au modèle");
  assert(result.brief.location === "Lyon", "le lieu n'est plus dans le projet");
  assert(result.brief.attendees === 400, "le public n'est plus dans le projet");
  return "reprise : Lyon et 400 personnes sont encore là";
}

async function scenarioNoAvailability(): Promise<string> {
  const brief = { ...emptyBrief(), selectedShowSlug: "constellation-imperiale", categories: ["drone-shows" as const] };
  const client = scripted((turn) => {
    if (!hasTool(turn)) return tools([{ name: "inspect_show", arguments: { slug: "constellation-imperiale" } }]);
    const payload = toolText(turn);
    assert(/"known":false/.test(payload), "la disponibilité est marquée connue");
    assert(/Aucun calendrier prestataire/.test(payload), "l'absence de calendrier n'est pas dite");
    return text("La disponibilité du 15 août n'est pas connue. Je peux la faire vérifier auprès de l'atelier, sans l'affirmer.");
  });
  const result = await runWithClient({
    brief,
    history: [],
    message: "Est-ce que ce prestataire est disponible le 15 août ?",
  }, client);
  assert(/pas connue/.test(result.text), "la réponse invente une disponibilité");
  assert(!result.blocks.some((block) => block.type === "quote"), "une question de date crée une estimation");
  return "disponibilité : rien n'est affirmé";
}

async function scenarioNoInvention(): Promise<string> {
  const missing = await executeTool(call("estimate_quote", { slug: "spectacle-invente" }), emptyBrief(), "");
  assert(missing.ok === false, "un spectacle inventé a une estimation");
  assert(missing.quote === null, "un devis a été créé pour un spectacle absent");
  const client = scripted((turn) => {
    if (!hasTool(turn)) return tools([{ name: "estimate_quote", arguments: { slug: "spectacle-invente" } }]);
    return text("Ce nom n'est pas au catalogue, donc je ne prépare pas d'estimation.");
  });
  const result = await runWithClient({ brief: emptyBrief(), history: [], message: "Fais un devis pour Spectacle Inventé." }, client);
  assert(result.quote === null, "l'agent annonce une estimation qui n'existe pas");
  return "invention : un spectacle absent ne produit pas de devis";
}

async function scenarioStream(): Promise<string> {
  const parts = [
    'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Bon"}}\n\n',
    'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"jour"}}\n\n',
    'event: content_block_start\ndata: {"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"c1","name":"search_shows","input":{}}}\n\n',
    'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\\"cate"}}\n\n',
    'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"gory\\":\\"drone-shows\\"}"}}\n\n',
    'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"tool_use"}}\n\n',
  ];
  const received: string[] = [];
  const parsed = await parseCompletionStream(streamFrom(parts), (piece) => received.push(piece));
  assert(parsed.text === "Bonjour", `texte streamé inattendu : ${parsed.text}`);
  assert(received.join("") === "Bonjour", "les deltas ne reconstruisent pas le texte");
  assert(parsed.toolCalls[0]?.function.name === "search_shows", "l'appel d'outil n'est pas reconstitué");
  assert(parsed.toolCalls[0]?.function.arguments.includes("drone-shows"), "les arguments d'outil sont coupés");
  assert(parsed.replay?.some((block) => block.type === "tool_use") === true, "le bloc d'outil n'est pas conservé");
  return "flux : les tokens et l'appel d'outil sont reconstitués";
}

async function scenarioClaudeRequest(): Promise<string> {
  const saved = process.env.MIA_MODEL;
  delete process.env.MIA_MODEL;
  try {
    const body = claudeRequestBody({
      messages: [
        { role: "system", content: "Tu es Mia." },
        { role: "user", content: "Un laser à Annecy" },
        {
          role: "assistant",
          content: "Je cherche.",
          replay: [
            { type: "thinking", thinking: "", signature: "sig" },
            { type: "text", text: "Je cherche." },
            { type: "tool_use", id: "c1", name: "search_shows", input: { category: "laser-shows" } },
          ],
        },
        { role: "tool", tool_call_id: "c1", content: "{\"ok\":true}" },
        { role: "tool", tool_call_id: "c2", content: "{\"ok\":false}" },
      ],
      tools: [],
    });
    assert(body.model === "claude-sonnet-5-5", `modèle inattendu : ${String(body.model)}`);
    assert(!("temperature" in body), "un paramètre d'échantillonnage est envoyé");
    assert((body.thinking as { type?: string }).type === "between_tools", "le mode de réflexion est absent");
    const messages = body.messages as { role: string; content: string | { type: string }[] }[];
    const assistant = messages.find((item) => item.role === "assistant");
    assert(
      Array.isArray(assistant?.content) && assistant.content.some((block) => block.type === "thinking"),
      "la réflexion n'est pas renvoyée au tour suivant"
    );
    const last = messages.filter((item) => item.role === "user").at(-1);
    const results = Array.isArray(last?.content) ? last.content.filter((block) => block.type === "tool_result") : [];
    assert(results.length === 2, "les résultats d'outils ne sont pas groupés");
  } finally {
    if (saved) process.env.MIA_MODEL = saved;
  }
  return "claude : la requête part vers Anthropic, sans paramètre d'échantillonnage";
}

async function scenarioMissingModel(): Promise<string> {
  const saved = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  try {
    await runMiaTurn({ brief: emptyBrief(), history: [], message: "Bonjour" });
    throw new Error("une réponse a été produite sans modèle");
  } catch (error) {
    assert(error instanceof MiaModelError && error.code === "missing_key", "l'absence de clé n'est pas signalée");
  } finally {
    if (saved) process.env.ANTHROPIC_API_KEY = saved;
  }
  return "modèle absent : aucune réponse inventée";
}

async function scenarioBudgetStop(): Promise<string> {
  let calls = 0;
  const client = scripted(() => {
    calls += 1;
    return tools([{ name: "search_shows", arguments: { query: "drone" } }]);
  });
  try {
    await runWithClient(
      {
        brief: emptyBrief(),
        history: [],
        message: "Un show de drones",
        beforeModel: async () => {
          if (calls >= 1) throw new MiaModelError("budget");
        },
      },
      client
    );
    throw new Error("le plafond n'a pas arrêté Mia");
  } catch (error) {
    assert(error instanceof MiaModelError && error.code === "budget", "le second appel n'est pas refusé");
  }
  assert(calls === 1, "Claude a été rappelé après le plafond");
  assert(publicModelError(new MiaModelError("budget")).includes("plafond"), "le message de plafond est absent");
  return "plafond : le second appel Claude n'est pas lancé";
}

async function scenarioRealCompanies(): Promise<string> {
  const drones = await executeTool(call("search_providers", { category: "drone-shows", query: "France" }), emptyBrief(), "drones en France");
  const names = (drones.forModel as { companies: { name: string; id: string }[] }).companies.map((item) => item.name);
  assert(names[0] === "Dronisos", "l'entreprise qui vend le spectacle en France n'est pas en tête");
  assert(!names.includes("Atelier Ciel Noir"), "le catalogue factice est encore proposé");
  const laser = await executeTool(call("search_shows", { category: "laser-shows" }), emptyBrief(), "laser");
  const uncovered = (laser.forModel as { uncovered: string | null; companies: unknown[] }).uncovered ?? "";
  assert(/laser/i.test(uncovered) && (laser.forModel as { companies: unknown[] }).companies.length === 0, "un show laser inventé a été ajouté");
  const page = await executeTool(call("read_company", { id: "whirr:dronisos" }), emptyBrief(), "");
  assert(/Page publique de Dronisos/.test(JSON.stringify(page.forModel)), "la page publique n'est pas lue");
  const foreign = await executeTool(call("read_company", { id: "https://example.test" }), emptyBrief(), "");
  assert(foreign.ok === false, "une adresse hors annuaire a été lue");
  const blocked = await readAllowlistedPage({ ...FIXTURE[0], profileUrl: "https://169.254.169.254/latest" });
  assert(blocked === null, "une adresse hors des annuaires a été ouverte");
  return "annuaire : entreprises réelles, laser non inventé, page lue";
}

function call(name: string, args: unknown) {
  return { id: "t", type: "function" as const, function: { name, arguments: JSON.stringify(args) } };
}

function scripted(reply: (turn: { messages: LlmMessage[] }) => ModelResult): ModelClient {
  return async (turn) => reply(turn);
}

function text(content: string): ModelResult {
  return { text: content, toolCalls: [] };
}

function tools(items: { name: string; arguments: unknown }[]): ModelResult {
  return {
    text: "",
    toolCalls: items.map((item, index) => ({
      id: `c${index}`,
      type: "function" as const,
      function: { name: item.name, arguments: JSON.stringify(item.arguments) },
    })),
  };
}

function systemOf(turn: { messages: LlmMessage[] }): string {
  const first = turn.messages[0];
  return first && first.role === "system" ? first.content : "";
}

function lastUser(turn: { messages: LlmMessage[] }): string {
  const found = [...turn.messages].reverse().find((item) => item.role === "user");
  return found && found.role === "user" ? found.content : "";
}

function hasTool(turn: { messages: LlmMessage[] }): boolean {
  return turn.messages.some((item) => item.role === "tool");
}

function toolText(turn: { messages: LlmMessage[] }): string {
  return turn.messages
    .filter((item) => item.role === "tool")
    .map((item) => (item.role === "tool" ? item.content : ""))
    .join("\n");
}

function streamFrom(parts: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const part of parts) controller.enqueue(encoder.encode(part));
      controller.close();
    },
  });
}

async function scenarioDeckTruth(): Promise<string> {
  const brief = noteExplicitFacts(emptyBrief(), "Un mariage pour 200 personnes, budget 30 000 €.");
  const { deck } = applyDeckOps(null, brief, [{ op: "compose" }]);
  const view = resolveDeck(deck, brief);
  const budget = view.sections.find((section) => section.id === "budget");
  if (budget?.id !== "budget") throw new Error("la section budget manque");
  for (const line of budget.lines) {
    const show = SHOWS.find((item) => item.title === line.label);
    assert(Boolean(show), `spectacle hors catalogue : ${line.label}`);
    assert(line.amountEur === (show?.priceFromEur ?? null), `prix inventé pour ${line.label}`);
  }
  const known = budget.lines.reduce((sum, line) => sum + (line.amountEur ?? 0), 0);
  assert(budget.knownTotalEur === known, "le total connu ne correspond pas aux lignes");
  const withQuote = applyDeckOps(deck, brief, [{ op: "add_show", slug: "eclipse-pyrotechnique" }]).deck;
  const quoted = resolveDeck(withQuote, brief).sections.find((section) => section.id === "budget");
  assert(quoted?.id === "budget" && quoted.unknownCount >= 1, "un spectacle sur devis a reçu un montant");
  return "présentation : chaque prix vient du catalogue, « sur devis » reste inconnu";
}

async function scenarioDeckEdits(): Promise<string> {
  const brief = emptyBrief();
  const first = applyDeckOps(null, brief, [{ op: "compose" }]).deck;
  const before = resolveDeck(first, brief);
  const cheaper = applyDeckOps(first, brief, parseDeckCommand("Fais une version moins chère") ?? []).deck;
  for (const [index, slug] of first.showSlugs.entries()) {
    const was = getShowBySlug(slug)?.priceFromEur ?? null;
    const now = getShowBySlug(cheaper.showSlugs[index] ?? slug)?.priceFromEur ?? null;
    assert(was === null || now === null || now <= was, "la version moins chère coûte plus");
  }
  const palette = applyDeckOps(first, brief, parseDeckCommand("change les couleurs") ?? []).deck;
  const changed = changedSections(before, resolveDeck(palette, brief));
  assert(
    changed.length === 2 && changed.includes("direction") && changed.includes("visual3d"),
    `changer les couleurs a touché ${changed.join(", ")}`
  );
  const laser = applyDeckOps(first, brief, parseDeckCommand("ajoute un laser") ?? []).deck;
  assert(laser.showSlugs.some((slug) => getShowBySlug(slug)?.category === "laser-shows"), "le laser n'a pas été ajouté");
  const futur = parseDeckCommand("plus futuriste");
  assert(futur?.[0]?.op === "set_style", "« plus futuriste » non reconnu");
  assert(parseDeckCommand("bonjour, comment ça va ?") === null, "une phrase ordinaire a été prise pour une commande");
  const placeOps = parseDeckCommand("lieu : Annecy") ?? [];
  assert(placeOps[0]?.op === "set_place", "« lieu : Annecy » non reconnu");
  const unplaced = applyDeckOps(first, brief, placeOps).deck;
  const pending = resolveDeck(unplaced, brief).sections.find((section) => section.id === "place");
  assert(pending?.id === "place" && pending.status === "none" && pending.lat === null, "un point a été affiché sans géocodage");
  const located = { ...unplaced, place: { query: "Annecy", label: "Annecy (74000, Haute-Savoie)", lat: 45.9, lng: 6.12, source: "geoplateforme" as const } };
  const shown = resolveDeck(located, brief).sections.find((section) => section.id === "place");
  assert(shown?.id === "place" && shown.status === "located", "le lieu géocodé n'est pas affiché");
  const stale = resolveDeck({ ...located, placeQuery: "Lyon" }, brief).sections.find((section) => section.id === "place");
  assert(stale?.id === "place" && stale.status === "none", "un ancien point est resté après changement de lieu");
  return "studio : moins cher, couleurs, laser, style et lieu modifient seulement ce qu'il faut";
}

async function scenarioDeckByModel(): Promise<string> {
  const events: string[][] = [];
  const brief = emptyBrief();
  const start = applyDeckOps(null, brief, [{ op: "compose" }]).deck;
  const client = scripted((turn) => {
    if (!hasTool(turn)) {
      assert(systemOf(turn).includes("Présentation Mia Studio : v1"), "le modèle ne voit pas la présentation");
      return tools([{ name: "edit_presentation", arguments: { ops: [{ op: "set_style", style: "futuriste" }, { op: "add_effect", effect: "lasers" }] } }]);
    }
    return text("C'est plus futuriste, avec un laser du catalogue.");
  });
  const result = await runWithClient(
    {
      brief,
      deck: start,
      history: [],
      message: "Rends-la plus futuriste et ajoute un laser",
      onDeck: (deck, current) => events.push(changedSections(resolveDeck(start, brief), resolveDeck(deck, current))),
    },
    client
  );
  assert(result.deckChanged && result.deck?.style === "futuriste", "le style n'a pas changé");
  assert(events.length === 1 && events[0].includes("shows") && events[0].includes("direction"), "les sections modifiées sont fausses");
  const html = await executeTool(call("edit_presentation", { ops: [{ op: "inject", html: "<script>" }] }), brief, "", start);
  assert(!html.ok && !html.deck, "une opération inconnue a été acceptée");
  return "modèle : edit_presentation applique des opérations validées, refuse le reste";
}

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}
