import type { MiaDeck } from "@/lib/mia/deck";
import { liveClient, MiaModelError, type LlmMessage, type ModelClient } from "@/lib/mia/llm";
import { noteExplicitFacts } from "@/lib/mia/memory";
import { systemPrompt } from "@/lib/mia/prompt";
import { executeTool, MIA_TOOLS } from "@/lib/mia/tools";
import type { MiaBlock, MiaBrief, QuoteModel } from "@/lib/mia/types";

export type HistoryTurn = {
  role: "user" | "mia";
  text: string;
  blocks?: MiaBlock[];
};

export type AgentTurn = {
  brief: MiaBrief;
  deck?: MiaDeck | null;
  history: HistoryTurn[];
  message: string;
  signal?: AbortSignal;
  onDeck?: (deck: MiaDeck, brief: MiaBrief) => void;
  onDelta?: (text: string) => void;
  onBlock?: (block: MiaBlock) => void;
  onAction?: (tool: string, ok: boolean) => Promise<void>;
  /** Avant chaque appel Claude. Doit refuser quand le plafond du jour est atteint. */
  beforeModel?: () => Promise<void>;
};

export type AgentResult = {
  brief: MiaBrief;
  text: string;
  blocks: MiaBlock[];
  quote: QuoteModel | null;
  deck: MiaDeck | null;
  deckChanged: boolean;
};

export async function runMiaTurn(input: AgentTurn): Promise<AgentResult> {
  return runWithClient(input, liveClient);
}

export async function runWithClient(input: AgentTurn, client: ModelClient): Promise<AgentResult> {
  let brief = noteExplicitFacts(input.brief, input.message);
  let deck = input.deck ?? null;
  let deckChanged = false;
  const corpus = [input.message, ...input.history.filter((item) => item.role === "user").map((item) => item.text)].join("\n");
  const messages: LlmMessage[] = [
    { role: "system", content: systemPrompt(brief, deck) },
    ...recentHistory(input.history),
    { role: "user", content: input.message },
  ];
  const blocks: MiaBlock[] = [];
  let quote: QuoteModel | null = null;
  let text = "";
  const seen = new Map<string, number>();

  for (let round = 0; round < 3; round += 1) {
    await input.beforeModel?.();
    const turn = await client({ messages, tools: MIA_TOOLS, onDelta: input.onDelta, signal: input.signal });
    text += turn.text;
    if (turn.toolCalls.length === 0) break;
    const calls = turn.toolCalls.slice(0, 4);
    const kept = new Set(calls.map((call) => call.id));
    messages.push({
      role: "assistant",
      content: turn.text || null,
      tool_calls: calls,
      replay: turn.replay?.filter((block) => block.type !== "tool_use" || kept.has(block.id)),
    });
    for (const call of calls) {
      const key = `${call.function.name}:${call.function.arguments}`;
      const count = (seen.get(key) ?? 0) + 1;
      seen.set(key, count);
      const outcome =
        count > 2
          ? {
              ok: false,
              brief,
              blocks: [],
              quote: null,
              forModel: { ok: false, error: "Cet appel a déjà échoué. Dis-le, et change de voie." },
            }
          : await executeTool(call, brief, corpus, deck);
      brief = outcome.brief;
      if (outcome.deck) {
        deck = outcome.deck;
        deckChanged = true;
        input.onDeck?.(deck, brief);
      }
      quote = outcome.quote ?? quote;
      for (const block of outcome.blocks) {
        blocks.push(block);
        input.onBlock?.(block);
      }
      await input.onAction?.(call.function.name, outcome.ok);
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: boundJson(outcome.forModel),
      });
    }
    messages[0] = { role: "system", content: systemPrompt(brief, deck) };
  }

  const trimmed = text.trim();
  if (!trimmed && blocks.length === 0 && !deckChanged) throw new MiaModelError("empty");
  return {
    brief,
    text: trimmed || "Voici ce que les outils ont renvoyé. Le modèle n'a pas rédigé de synthèse.",
    blocks,
    quote,
    deck,
    deckChanged,
  };
}

function recentHistory(history: HistoryTurn[]): LlmMessage[] {
  return history.slice(-14).map((item) =>
    item.role === "user"
      ? { role: "user" as const, content: item.text.slice(0, 2000) }
      : { role: "assistant" as const, content: `${item.text}${blockNote(item.blocks ?? [])}`.slice(0, 4000) }
  );
}

function blockNote(blocks: MiaBlock[]): string {
  if (blocks.length === 0) return "";
  const parts = blocks.map((block) => {
    if (block.type === "shows") return `spectacles ${block.items.map((item) => item.title).join(", ")}`;
    if (block.type === "providers") return `ateliers ${block.items.map((item) => item.name).join(", ")}`;
    if (block.type === "places") return `lieu ${block.place.headline}`;
    if (block.type === "comparison") return `comparaison ${block.comparison.title}`;
    if (block.type === "quote") return `estimation ${block.quote.title} (${block.quote.status})`;
    if (block.type === "concepts") return `directions ${block.items.map((item) => item.name).join(", ")}`;
    return "suggestions";
  });
  return `\n[Affiché : ${parts.join(" ; ")}]`;
}

function boundJson(value: unknown): string {
  const json = JSON.stringify(value);
  if (json.length <= 12_000) return json;
  return JSON.stringify({ truncated: true, preview: json.slice(0, 12_000) });
}
