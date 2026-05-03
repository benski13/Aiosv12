// lib/ai/engine.ts — OpenAI adapter for Commander + Weekly analyses
import OpenAI from "openai";
import {
  COMMANDER_SYSTEM,
  WEEKLY_SYSTEM,
  buildCommanderUserPrompt,
  buildWeeklyUserPrompt
} from "@/lib/ai/prompts";
import type { CommanderPayload, UserSnapshot, WeeklyAIPayload } from "@/lib/types";

let _client: OpenAI | null = null;
function client(): OpenAI {
  if (!_client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY is missing in .env.local");
    _client = new OpenAI({ apiKey });
  }
  return _client;
}

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

export interface AIResult<T> {
  payload: T;
  raw: string;
  tokens_used: number | null;
}

async function callJSON(
  system: string,
  user: string
): Promise<{ raw: string; tokens: number | null }> {
  const res = await client().chat.completions.create({
    model: MODEL,
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user }
    ]
  });
  const raw = res.choices[0]?.message?.content ?? "";
  const tokens = res.usage?.total_tokens ?? null;
  if (!raw) throw new Error("Empty AI response");
  return { raw, tokens };
}

function safeParse<T>(raw: string): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    // strip code fences if model misbehaves
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return JSON.parse(cleaned) as T;
  }
}

export async function analyzeUserState(
  snapshot: UserSnapshot
): Promise<AIResult<CommanderPayload>> {
  const snapJson = JSON.stringify(snapshot, null, 2);
  const { raw, tokens } = await callJSON(
    COMMANDER_SYSTEM,
    buildCommanderUserPrompt(snapJson)
  );
  const payload = safeParse<CommanderPayload>(raw);
  return { payload, raw, tokens_used: tokens };
}

export async function generateWeeklyReview(
  snapshot: UserSnapshot
): Promise<AIResult<WeeklyAIPayload>> {
  const snapJson = JSON.stringify(snapshot, null, 2);
  const { raw, tokens } = await callJSON(
    WEEKLY_SYSTEM,
    buildWeeklyUserPrompt(snapJson)
  );
  const payload = safeParse<WeeklyAIPayload>(raw);
  return { payload, raw, tokens_used: tokens };
}
