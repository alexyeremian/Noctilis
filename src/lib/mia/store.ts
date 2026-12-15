import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { readStoredDeck, type MiaDeck } from "@/lib/mia/deck";
import { emptyBrief, type MiaBlock, type MiaBrief, type QuoteModel } from "@/lib/mia/types";

export type StoredProject = {
  id: string;
  title: string;
  brief: MiaBrief;
  deck: MiaDeck | null;
  updatedAt: string;
};

export type StoredMessage = {
  id: string;
  role: "user" | "mia";
  text: string;
  blocks: MiaBlock[];
  createdAt: string;
};

export async function listProjects(userId: string): Promise<StoredProject[]> {
  const rows = await sql<{ id: string; title: string; brief: unknown; deck?: unknown; updated_at: string | Date }>(
    `SELECT id, title, brief, updated_at
     FROM mia_projects
     WHERE user_id = $1
     ORDER BY updated_at DESC
     LIMIT 30`,
    [userId]
  );
  return rows.map(toProject);
}

export async function createProject(userId: string, title: string, brief: MiaBrief): Promise<StoredProject> {
  const id = randomUUID();
  const rows = await sql<{ id: string; title: string; brief: unknown; deck?: unknown; updated_at: string | Date }>(
    `INSERT INTO mia_projects (id, user_id, title, brief)
     VALUES ($1, $2, $3, $4::jsonb)
     RETURNING id, title, brief, updated_at`,
    [id, userId, title.slice(0, 80), JSON.stringify(brief)]
  );
  return toProject(rows[0]);
}

export async function readProject(userId: string, projectId: string): Promise<StoredProject | null> {
  const rows = await sql<{ id: string; title: string; brief: unknown; deck?: unknown; updated_at: string | Date }>(
    `SELECT id, title, brief, deck, updated_at
     FROM mia_projects
     WHERE id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  return rows[0] ? toProject(rows[0]) : null;
}

export async function saveBrief(userId: string, projectId: string, brief: MiaBrief): Promise<void> {
  await sql(
    `UPDATE mia_projects
     SET brief = $3::jsonb, updated_at = NOW()
     WHERE id = $1 AND user_id = $2`,
    [projectId, userId, JSON.stringify(brief)]
  );
}

export async function saveDeck(userId: string, projectId: string, deck: MiaDeck): Promise<void> {
  await sql(
    `UPDATE mia_projects
     SET deck = $3::jsonb, updated_at = NOW()
     WHERE id = $1 AND user_id = $2`,
    [projectId, userId, JSON.stringify(deck)]
  );
}

export async function listMessages(userId: string, projectId: string): Promise<StoredMessage[]> {
  const rows = await sql<{
    id: string;
    role: "user" | "mia";
    text: string;
    blocks: unknown;
    created_at: string | Date;
  }>(
    `SELECT m.id, m.role, m.text, m.blocks, m.created_at
     FROM mia_messages m
     JOIN mia_projects p ON p.id = m.project_id
     WHERE m.project_id = $1 AND p.user_id = $2
     ORDER BY m.created_at ASC`,
    [projectId, userId]
  );
  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    text: row.text,
    blocks: asJson<MiaBlock[]>(row.blocks) ?? [],
    createdAt: String(row.created_at),
  }));
}

export async function appendMessage(input: {
  projectId: string;
  role: "user" | "mia";
  text: string;
  blocks: MiaBlock[];
}): Promise<StoredMessage> {
  const id = randomUUID();
  const rows = await sql<{ created_at: string | Date }>(
    `INSERT INTO mia_messages (id, project_id, role, text, blocks)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     RETURNING created_at`,
    [id, input.projectId, input.role, input.text, JSON.stringify(input.blocks)]
  );
  return {
    id,
    role: input.role,
    text: input.text,
    blocks: input.blocks,
    createdAt: String(rows[0]?.created_at ?? new Date().toISOString()),
  };
}

export async function saveQuote(userId: string, projectId: string, quote: QuoteModel): Promise<QuoteModel> {
  const id = randomUUID();
  const stored = { ...quote, id };
  await sql(
    `INSERT INTO mia_quotes (
      id, project_id, user_id, provider_id, provider_name, show_slug, status,
      amount_ht_eur, commission_rate, commission_eur, payload
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)`,
    [
      id,
      projectId,
      userId,
      quote.providerId,
      quote.providerName,
      quote.showSlug,
      quote.status,
      quote.htEur,
      quote.commissionRate,
      quote.commissionEur,
      JSON.stringify(stored),
    ]
  );
  return stored;
}

export async function readQuote(userId: string, quoteId: string): Promise<QuoteModel | null> {
  const rows = await sql<{ payload: unknown; status: QuoteModel["status"] }>(
    `SELECT payload, status FROM mia_quotes WHERE id = $1 AND user_id = $2`,
    [quoteId, userId]
  );
  const row = rows[0];
  if (!row) return null;
  const quote = asJson<QuoteModel>(row.payload);
  return { ...quote, status: row.status };
}

export async function renameProject(userId: string, projectId: string, title: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `UPDATE mia_projects
     SET title = $3, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [projectId, userId, title.slice(0, 80)]
  );
  return Boolean(rows[0]);
}

export async function deleteProject(userId: string, projectId: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `DELETE FROM mia_projects WHERE id = $1 AND user_id = $2 RETURNING id`,
    [projectId, userId]
  );
  return Boolean(rows[0]);
}

export async function logMiaAction(projectId: string, tool: string, ok: boolean): Promise<void> {
  const name = tool.slice(0, 64);
  await sql(
    `INSERT INTO mia_actions (id, project_id, tool_name, ok) VALUES ($1, $2, $3, $4)`,
    [randomUUID(), projectId, name, ok]
  );
}

export async function markQuoteRequested(userId: string, quoteId: string): Promise<QuoteModel | null> {
  const current = await readQuote(userId, quoteId);
  if (!current) return null;
  const next = { ...current, status: "demande_plateforme" as const };
  await sql(
    `UPDATE mia_quotes
     SET status = 'demande_plateforme', payload = $3::jsonb
     WHERE id = $1 AND user_id = $2`,
    [quoteId, userId, JSON.stringify(next)]
  );
  return next;
}

function toProject(row: {
  id: string;
  title: string;
  brief: unknown;
  deck?: unknown;
  updated_at: string | Date;
}): StoredProject {
  const brief = asJson<MiaBrief>(row.brief);
  return {
    id: row.id,
    title: row.title,
    brief: {
      ...emptyBrief(),
      ...brief,
      categories: brief.categories ?? [],
      constraints: brief.constraints ?? [],
      options: brief.options ?? [],
      deferred: brief.deferred ?? [],
      dismissed: brief.dismissed ?? [],
      summary: brief.summary ?? "",
      decisions: brief.decisions ?? [],
      unknowns: brief.unknowns ?? [],
    },
    deck: row.deck ? readStoredDeck(row.deck) : null,
    updatedAt: String(row.updated_at),
  };
}

function asJson<T>(value: unknown): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  return value as T;
}
