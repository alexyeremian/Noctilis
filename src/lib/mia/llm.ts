/** Le texte part vers l'API Claude (Anthropic), et vers aucune autre adresse. */

const ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2026-10-21";
const DEFAULT_MODEL = "claude-sonnet-5-5";

export type LlmToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

/** Blocs renvoyés tels quels au tour suivant, signature de réflexion comprise. */
export type ReplayBlock =
  | { type: "thinking"; thinking: string; signature: string }
  | { type: "redacted_thinking"; data: string }
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> };

export type LlmMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: LlmToolCall[]; replay?: ReplayBlock[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type LlmTool = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export type ModelTurn = {
  messages: LlmMessage[];
  tools: LlmTool[];
  onDelta?: (text: string) => void;
  signal?: AbortSignal;
};

export type ModelResult = {
  text: string;
  toolCalls: LlmToolCall[];
  replay?: ReplayBlock[];
};

export type ModelClient = (turn: ModelTurn) => Promise<ModelResult>;

type OutBlock =
  | { type: "text"; text: string }
  | { type: "tool_result"; tool_use_id: string; content: string }
  | ReplayBlock;

type OutMessage = { role: "user" | "assistant"; content: string | OutBlock[] };

export class MiaModelError extends Error {
  constructor(public code: "missing_key" | "rejected_key" | "busy" | "timeout" | "upstream" | "empty" | "budget") {
    super(code);
  }
}

export function modelReady(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function claudeModel(): string {
  const requested = process.env.MIA_MODEL?.trim() ?? "";
  if (/^claude-[A-Za-z0-9._-]{1,48}$/.test(requested)) return requested;
  return DEFAULT_MODEL;
}

export function publicModelError(error: unknown): string {
  if (error instanceof MiaModelError) {
    if (error.code === "missing_key") {
      return "Mia n'est pas reliée à son modèle de langage. Votre message est gardé, et aucune réponse n'est inventée à sa place.";
    }
    if (error.code === "rejected_key") return "Le modèle a refusé la clé. Aucune réponse n'a été produite.";
    if (error.code === "busy") return "Le modèle est saturé. Réessayez dans un instant. Rien n'a été confirmé.";
    if (error.code === "timeout") return "Le modèle a mis trop de temps. La réponse n'est pas complète.";
    if (error.code === "empty") return "Le modèle n'a rien rédigé. Rien n'est confirmé à sa place.";
    if (error.code === "budget") {
      return "Le plafond d'appels du jour est atteint. Votre message est gardé, et Claude n'a pas été rappelé.";
    }
  }
  return "Le modèle n'a pas répondu. Rien n'a été confirmé à sa place.";
}

export function claudeRequestBody(turn: ModelTurn): Record<string, unknown> {
  const translated = toAnthropicMessages(turn.messages);
  const body: Record<string, unknown> = {
    model: claudeModel(),
    max_tokens: 1600,
    stream: true,
    thinking: { type: "between_tools" },
    output_config: { effort: "medium" },
    messages: translated.messages,
  };
  if (translated.system) body.system = translated.system;
  if (turn.tools.length > 0) {
    body.tools = turn.tools.map((tool) => ({
      name: tool.function.name,
      description: tool.function.description,
      input_schema: tool.function.parameters,
    }));
    body.tool_choice = { type: "auto" };
  }
  return body;
}

export const liveClient: ModelClient = async (turn) => {
  const key = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
  if (!key) throw new MiaModelError("missing_key");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 40_000);
  const onAbort = () => controller.abort();
  turn.signal?.addEventListener("abort", onAbort);
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "x-api-key": key,
        "anthropic-version": ANTHROPIC_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(claudeRequestBody(turn)),
    });
    if (response.status === 401 || response.status === 403) throw new MiaModelError("rejected_key");
    if (response.status === 429 || response.status === 529) throw new MiaModelError("busy");
    if (!response.ok || !response.body) throw new MiaModelError("upstream");
    return await parseCompletionStream(response.body, turn.onDelta);
  } catch (error) {
    if (error instanceof MiaModelError) throw error;
    if (controller.signal.aborted && !turn.signal?.aborted) throw new MiaModelError("timeout");
    throw new MiaModelError("upstream");
  } finally {
    clearTimeout(timer);
    turn.signal?.removeEventListener("abort", onAbort);
  }
};

export function toAnthropicMessages(messages: LlmMessage[]): { system: string; messages: OutMessage[] } {
  const systemParts: string[] = [];
  const out: OutMessage[] = [];

  const push = (role: "user" | "assistant", content: string | OutBlock[]) => {
    const last = out[out.length - 1];
    if (last?.role === role) {
      const blocks = asBlocks(last.content);
      blocks.push(...asBlocks(content));
      last.content = blocks;
      return;
    }
    out.push({ role, content });
  };

  for (const message of messages) {
    if (message.role === "system") {
      systemParts.push(message.content);
      continue;
    }
    if (message.role === "user") {
      push("user", message.content);
      continue;
    }
    if (message.role === "tool") {
      push("user", [{ type: "tool_result", tool_use_id: message.tool_call_id, content: message.content }]);
      continue;
    }
    if (message.role !== "assistant") continue;
    if (message.replay && message.replay.length > 0) {
      push("assistant", message.replay);
      continue;
    }
    const blocks: OutBlock[] = [];
    if (message.content) blocks.push({ type: "text", text: message.content });
    for (const call of message.tool_calls ?? []) {
      blocks.push({
        type: "tool_use",
        id: call.id,
        name: call.function.name,
        input: parseToolInput(call.function.arguments),
      });
    }
    if (blocks.length === 1 && blocks[0]?.type === "text") push("assistant", blocks[0].text);
    else if (blocks.length > 0) push("assistant", blocks);
  }

  if (out[0]?.role !== "user") out.unshift({ role: "user", content: "Bonjour." });
  return { system: systemParts.filter(Boolean).join("\n\n"), messages: out };
}

function asBlocks(content: string | OutBlock[]): OutBlock[] {
  return typeof content === "string" ? [{ type: "text", text: content }] : [...content];
}

function parseToolInput(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || "{}") as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    /* arguments illisibles : l'outil recevra un objet vide */
  }
  return {};
}

type OpenBlock = {
  kind: "text" | "thinking" | "redacted_thinking" | "tool_use";
  text: string;
  signature: string;
  id: string;
  name: string;
  arguments: string;
  data: string;
};

export async function parseCompletionStream(
  body: ReadableStream<Uint8Array>,
  onDelta?: (text: string) => void
): Promise<ModelResult> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let stopReason = "";
  const blocks = new Map<number, OpenBlock>();

  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(payload);
      } catch {
        continue;
      }
      const event = readStreamEvent(parsed);
      if (event.kind === "error") throw new MiaModelError(event.code);
      if (event.kind === "stop") stopReason = event.reason;
      if (event.kind === "start") blocks.set(event.index, event.block);
      if (event.kind === "delta") {
        const current = blocks.get(event.index) ?? emptyBlock("text");
        if (event.text) {
          current.text += event.text;
          if (current.kind === "text") {
            text += event.text;
            onDelta?.(event.text);
          }
        }
        if (event.signature) current.signature += event.signature;
        if (event.partialJson) current.arguments += event.partialJson;
        blocks.set(event.index, current);
      }
    }
  }

  const replay = [...blocks.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([, block]) => toReplay(block))
    .filter((block): block is ReplayBlock => block !== null);

  const toolCalls: LlmToolCall[] = replay.flatMap((block, index) => {
    if (block.type !== "tool_use" || !block.name) return [];
    return [
      {
        id: block.id || `call_${index}`,
        type: "function" as const,
        function: { name: block.name, arguments: JSON.stringify(block.input) },
      },
    ];
  });

  if (!text.trim() && stopReason === "refusal") {
    text = "Je ne peux pas répondre à cette demande.";
  }

  return { text, toolCalls, replay: replay.length > 0 ? replay : undefined };
}

function emptyBlock(kind: OpenBlock["kind"]): OpenBlock {
  return { kind, text: "", signature: "", id: "", name: "", arguments: "", data: "" };
}

function toReplay(block: OpenBlock): ReplayBlock | null {
  if (block.kind === "text") return block.text ? { type: "text", text: block.text } : null;
  if (block.kind === "thinking") return { type: "thinking", thinking: block.text, signature: block.signature };
  if (block.kind === "redacted_thinking") return block.data ? { type: "redacted_thinking", data: block.data } : null;
  if (!block.name) return null;
  return { type: "tool_use", id: block.id, name: block.name, input: parseToolInput(block.arguments || "{}") };
}

function readStreamEvent(payload: unknown):
  | { kind: "ignore" }
  | { kind: "error"; code: "busy" | "upstream" }
  | { kind: "stop"; reason: string }
  | { kind: "start"; index: number; block: OpenBlock }
  | { kind: "delta"; index: number; text?: string; signature?: string; partialJson?: string } {
  if (!payload || typeof payload !== "object") return { kind: "ignore" };
  const record = payload as {
    type?: unknown;
    index?: unknown;
    error?: { type?: unknown };
    delta?: { stop_reason?: unknown; type?: unknown; text?: unknown; thinking?: unknown; signature?: unknown; partial_json?: unknown };
    content_block?: { type?: unknown; id?: unknown; name?: unknown; text?: unknown; thinking?: unknown; signature?: unknown; data?: unknown };
  };
  if (record.type === "error") {
    const name = typeof record.error?.type === "string" ? record.error.type : "";
    return { kind: "error", code: name === "overloaded_error" || name === "rate_limit_error" ? "busy" : "upstream" };
  }
  if (record.type === "message_delta") {
    const reason = record.delta?.stop_reason;
    return { kind: "stop", reason: typeof reason === "string" ? reason : "" };
  }
  const index = typeof record.index === "number" ? record.index : 0;
  if (record.type === "content_block_start" && record.content_block && typeof record.content_block === "object") {
    const block = record.content_block;
    const kind = block.type;
    if (kind === "tool_use") {
      return {
        kind: "start",
        index,
        block: {
          ...emptyBlock("tool_use"),
          id: typeof block.id === "string" ? block.id : "",
          name: typeof block.name === "string" ? block.name : "",
        },
      };
    }
    if (kind === "thinking") {
      return {
        kind: "start",
        index,
        block: {
          ...emptyBlock("thinking"),
          text: typeof block.thinking === "string" ? block.thinking : "",
          signature: typeof block.signature === "string" ? block.signature : "",
        },
      };
    }
    if (kind === "redacted_thinking") {
      return {
        kind: "start",
        index,
        block: { ...emptyBlock("redacted_thinking"), data: typeof block.data === "string" ? block.data : "" },
      };
    }
    if (kind === "text") {
      return {
        kind: "start",
        index,
        block: { ...emptyBlock("text"), text: typeof block.text === "string" ? block.text : "" },
      };
    }
    return { kind: "ignore" };
  }
  if (record.type === "content_block_delta" && record.delta && typeof record.delta === "object") {
    const delta = record.delta;
    if (delta.type === "text_delta" && typeof delta.text === "string") return { kind: "delta", index, text: delta.text };
    if (delta.type === "thinking_delta" && typeof delta.thinking === "string") return { kind: "delta", index, text: delta.thinking };
    if (delta.type === "signature_delta" && typeof delta.signature === "string") return { kind: "delta", index, signature: delta.signature };
    if (delta.type === "input_json_delta" && typeof delta.partial_json === "string") {
      return { kind: "delta", index, partialJson: delta.partial_json };
    }
  }
  return { kind: "ignore" };
}

/** Un court appel sans outil. null si la clé manque ou si Claude ne répond pas. */
export async function completeClaudeText(prompt: string): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return null;
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: claudeModel(),
      max_tokens: 800,
      messages: [{ role: "user", content: prompt.slice(0, 12_000) }],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { content?: { type?: string; text?: string }[] };
  if (!Array.isArray(payload.content)) return null;
  const text = payload.content
    .filter((block) => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n")
    .trim();
  return text || null;
}
