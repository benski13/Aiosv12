// app/api/ai/analyze/route.ts
import { NextResponse } from "next/server";
import { buildSnapshot } from "@/lib/store/snapshot";
import { analyzeUserState } from "@/lib/ai/engine";
import { runRules } from "@/lib/ai/decision-engine";
import { createSupabaseAdmin, MOCK_USER_ID } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const userId = url.searchParams.get("user_id") || MOCK_USER_ID;

    const snapshot = await buildSnapshot(userId);
    const rules = runRules(snapshot);

    const result = await analyzeUserState(snapshot);
    // Override mode hint with rules if AI disagrees in dangerous direction
    if (rules.trading_lockdown && result.payload.mode !== "TRADING_LOCKDOWN") {
      result.payload.mode = "TRADING_LOCKDOWN";
      result.payload.trading_discipline.auto_lock_recommended = true;
      result.payload.risk_alerts = [
        "RULES OVERRIDE: trading lockdown forced — discipline thresholds breached.",
        ...(result.payload.risk_alerts ?? [])
      ];
    }

    // Persist to ai_analyses table (best-effort; ignore if RLS blocks anon)
    try {
      const sb = createSupabaseAdmin();
      await sb.from("ai_analyses").insert({
        user_id: userId,
        kind: "commander",
        payload: result.payload,
        raw_text: result.raw,
        tokens_used: result.tokens_used
      });
    } catch (e) {
      console.warn("[ai/analyze] persist failed:", e);
    }

    return NextResponse.json({
      ok: true,
      payload: result.payload,
      rules,
      tokens_used: result.tokens_used
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("[ai/analyze] error:", err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

// GET returns last cached analysis, useful on initial load
export async function GET(req: Request) {
  const url = new URL(req.url);
  const userId = url.searchParams.get("user_id") || MOCK_USER_ID;
  const sb = createSupabaseAdmin();
  const { data, error } = await sb
    .from("ai_analyses")
    .select("*")
    .eq("user_id", userId)
    .eq("kind", "commander")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, latest: data });
}
