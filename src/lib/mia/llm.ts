/** Le texte part vers l'API xAI, et vers aucune autre adresse. */

const ENDPOINT = "https://api.x.ai/v1/chat/completions";

export type LlmToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

export type LlmMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: LlmToolCall[] }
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
};

export type ModelClient = (turn: ModelTurn) => Promise<ModelResult>;

export class MiaModelError extends Error {
  constructor(public code: "missing_key" | "rejected_key" | "busy" | "timeout" | "upstream" | "empty") {
    super(code);
  }
}

export function modelReady(): boolean {
  return Boolean(process.env.XAI_API_KEY?.trim());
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
  }
  return "Le modèle n'a pas répondu. Rien n'a été confirmé à sa place.";
}

export const liveClient: ModelClient = async (turn) => {
  const key = process.env.XAI_API_KEY?.trim() ?? "";
  if (!key) throw new MiaModelError("missing_key");
  const model = process.env.MIA_MODEL?.trim() || "grok-4.7";
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(model)) throw new MiaModelError("upstream");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 40_000);
  const onAbort = () => controller.abort();
  turn.signal?.addEventListener("abort", onAbort);
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        max_tokens: 1400,
        stream: true,
        messages: turn.messages,
        tools: turn.tools,
        tool_choice: "auto",
      }),
    });
    if (response.status === 401 || response.status === 403) throw new MiaModelError("rejected_key");
    if (response.status === 429) throw new MiaModelError("busy");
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

export async function parseCompletionStream(
  body: ReadableStream<Uint8Array>,
  onDelta?: (text: string) => void
): Promise<ModelResult> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  const calls = new Map<number, { id: string; name: string; arguments: string }>();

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
      const delta = readDelta(parsed);
      if (!delta) continue;
      if (delta.content) {
        text += delta.content;
        onDelta?.(delta.content);
      }
      for (const call of delta.toolCalls) {
        const current = calls.get(call.index) ?? { id: "", name: "", arguments: "" };
        if (call.id) current.id = call.id;
        if (call.name) current.name = call.name;
        if (call.arguments) current.arguments += call.arguments;
        calls.set(call.index, current);
      }
    }
  }

  const toolCalls: LlmToolCall[] = [...calls.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([, call], index) => ({
      id: call.id || `call_${index}`,
      type: "function" as const,
      function: { name: call.name, arguments: call.arguments || "{}" },
    }))
    .filter((call) => call.function.name);

  return { text, toolCalls };
}

function readDelta(payload: unknown): {
  content: string;
  toolCalls: { index: number; id?: string; name?: string; arguments?: string }[];
} | null {
  if (!payload || typeof payload !== "object") return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") return null;
  const delta = (choices[0] as { delta?: unknown }).delta;
  if (!delta || typeof delta !== "object") return null;
  const content = typeof (delta as { content?: unknown }).content === "string" ? (delta as { content: string }).content : "";
  const rawCalls = (delta as { tool_calls?: unknown }).tool_calls;
  const toolCalls = Array.isArray(rawCalls)
    ? rawCalls.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const record = item as {
          index?: unknown;
          id?: unknown;
          function?: { name?: unknown; arguments?: unknown };
        };
        const index = typeof record.index === "number" ? record.index : 0;
        return [
          {
            index,
            id: typeof record.id === "string" ? record.id : undefined,
            name: typeof record.function?.name === "string" ? record.function.name : undefined,
            arguments: typeof record.function?.arguments === "string" ? record.function.arguments : undefined,
          },
        ];
      })
    : [];
  return { content, toolCalls };
}
