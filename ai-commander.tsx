// components/ai/ai-commander.tsx
"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge, ModeBadge, VerdictBadge } from "@/components/ui/badge";
import { fmtUSD, cn } from "@/lib/utils";
import type { CommanderPayload } from "@/lib/types";

interface RulesVerdict {
  suggested_mode: string;
  trading_lockdown: boolean;
  money_status: string;
  reasons: string[];
}

interface AnalyzeResponse {
  ok: boolean;
  payload?: CommanderPayload;
  rules?: RulesVerdict;
  tokens_used?: number | null;
  error?: string;
}

export function AICommander() {
  const [data, setData] = useState<CommanderPayload | null>(null);
  const [rules, setRules] = useState<RulesVerdict | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tokens, setTokens] = useState<number | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  // Load latest cached analysis on mount
  useEffect(() => {
    fetch("/api/ai/analyze")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok && j.latest) {
          setData(j.latest.payload);
          setGeneratedAt(j.latest.created_at);
        }
      })
      .catch(() => {});
  }, []);

  async function generate() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/ai/analyze", { method: "POST" });
      const j = (await res.json()) as AnalyzeResponse;
      if (!j.ok || !j.payload) throw new Error(j.error || "Failed");
      setData(j.payload);
      setRules(j.rules ?? null);
      setTokens(j.tokens_used ?? null);
      setGeneratedAt(new Date().toISOString());
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to generate");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Top bar with action */}
      <div className="panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="label-uppercase mb-1">AI Commander</div>
          <div className="text-base font-bold leading-tight">
            What should I do next?
          </div>
          {generatedAt && (
            <div className="text-[11px] text-ink-muted mt-1.5">
              Last analysis · {new Date(generatedAt).toLocaleString()}
              {tokens != null && (
                <span className="text-ink-dim"> · {tokens} tokens</span>
              )}
            </div>
          )}
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className={cn(
            "btn btn-primary min-w-[180px]",
            loading && "opacity-60 cursor-wait"
          )}
        >
          {loading ? "Analyzing…" : "⚡ Generate AI Analysis"}
        </button>
      </div>

      {err && (
        <div className="panel p-4 border-danger text-danger text-sm">
          {err}
          <div className="text-ink-muted text-xs mt-1.5">
            Check OPENAI_API_KEY in .env.local and that Supabase tables exist.
          </div>
        </div>
      )}

      {!data && !err && !loading && (
        <div className="panel p-6 text-center text-ink-muted">
          No analysis yet. Hit <span className="text-accent font-bold">Generate</span>.
        </div>
      )}

      {data && <CommanderView data={data} rules={rules} />}
    </div>
  );
}

function CommanderView({
  data,
  rules
}: {
  data: CommanderPayload;
  rules: RulesVerdict | null;
}) {
  return (
    <>
      {/* Mode + diagnosis */}
      <Card>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <ModeBadge mode={data.mode} />
          {rules?.trading_lockdown && (
            <Badge tone="bad">RULES OVERRIDE · LOCKDOWN</Badge>
          )}
        </div>
        <div className="text-[11px] label-uppercase mb-1.5">🔥 Brutal Diagnosis</div>
        <p className="text-[15px] leading-relaxed text-ink">
          {data.brutal_diagnosis}
        </p>
      </Card>

      {/* Priority + War Session */}
      <div className="grid sm:grid-cols-2 gap-3">
        <Card className="border-accent/40">
          <div className="label-uppercase text-accent mb-1.5">🎯 Priority #1</div>
          <p className="text-base font-bold leading-snug">{data.priority_one}</p>
          <div className="mt-3 pt-3 border-t border-border/60">
            <div className="label-uppercase mb-1.5">🧠 One Decision Today</div>
            <p className="text-sm text-ink-2">{data.one_decision_today}</p>
          </div>
        </Card>

        <Card className="border-war/30">
          <div className="label-uppercase text-war mb-1.5">⚔ Recommended War Session</div>
          <div className="font-bold text-base">{data.recommended_war_session.mission}</div>
          <div className="flex flex-wrap gap-2 mt-2">
            <Badge tone="war">{data.recommended_war_session.category}</Badge>
            <Badge tone="neutral">{data.recommended_war_session.duration_min} min</Badge>
            <Badge tone="neutral">DIFF {data.recommended_war_session.difficulty}/5</Badge>
          </div>
          <div className="text-[12px] text-ink-muted mt-2">
            <span className="text-ink-dim">Output:</span>{" "}
            {data.recommended_war_session.expected_output}
          </div>
          <a
            href="/war"
            className="btn btn-war w-full mt-3 text-xs"
          >
            START WAR SESSION
          </a>
        </Card>
      </div>

      {/* Risk alerts */}
      {data.risk_alerts.length > 0 && (
        <Card className="border-danger/30">
          <div className="label-uppercase text-danger mb-2">⚠ Risk Alerts</div>
          <ul className="space-y-1.5">
            {data.risk_alerts.map((a, i) => (
              <li key={i} className="text-sm text-ink-2 leading-relaxed">
                <span className="text-danger">▸</span> {a}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Domain rows */}
      <div className="grid sm:grid-cols-3 gap-3">
        <Card>
          <CardHeader
            title="💰 Money"
            right={<VerdictBadge verdict={data.money_status.verdict} />}
          />
          <p className="text-sm text-ink-2 mb-2">{data.money_status.note}</p>
          <div className="text-[11px] text-ink-muted">
            Need <span className="font-mono text-ink">{fmtUSD(data.money_status.monthly_saving_needed_usd)}</span>/mo ·
            <span className="font-mono"> {data.money_status.months_remaining}</span> months left
          </div>
        </Card>

        <Card>
          <CardHeader
            title="📊 Trading"
            right={<VerdictBadge verdict={data.trading_discipline.verdict} />}
          />
          <p className="text-sm text-ink-2 mb-2">{data.trading_discipline.note}</p>
          {data.trading_discipline.auto_lock_recommended && (
            <Badge tone="bad">AUTO-LOCK RECOMMENDED</Badge>
          )}
        </Card>

        <Card>
          <CardHeader
            title="🛒 Ecom"
            right={<VerdictBadge verdict={data.ecom_decision.verdict} />}
          />
          <div className="text-sm font-bold mb-1">
            {data.ecom_decision.product_name ?? "—"}
          </div>
          <p className="text-sm text-ink-2">{data.ecom_decision.note}</p>
        </Card>
      </div>

      {/* Plans */}
      <div className="grid sm:grid-cols-2 gap-3">
        <Card>
          <div className="label-uppercase mb-2">Plan · 24h</div>
          <ol className="space-y-1.5 list-decimal list-inside marker:text-accent marker:font-bold">
            {data.plan_24h.map((s, i) => (
              <li key={i} className="text-sm text-ink-2">{s}</li>
            ))}
          </ol>
        </Card>
        <Card>
          <div className="label-uppercase mb-2">Plan · 7 days</div>
          <ol className="space-y-1.5 list-decimal list-inside marker:text-info marker:font-bold">
            {data.plan_7d.map((s, i) => (
              <li key={i} className="text-sm text-ink-2">{s}</li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Errors */}
      {data.errors_to_correct?.length > 0 && (
        <Card>
          <div className="label-uppercase text-warn mb-2">Errors to correct</div>
          <ul className="space-y-1">
            {data.errors_to_correct.map((e, i) => (
              <li key={i} className="text-sm text-ink-2">— {e}</li>
            ))}
          </ul>
        </Card>
      )}

      {/* Focus main */}
      <Card className="border-accent/30 bg-accent/5">
        <div className="label-uppercase text-accent mb-1.5">Focus · main</div>
        <p className="text-base font-bold">{data.focus_main}</p>
      </Card>

      {rules && rules.reasons.length > 0 && (
        <details className="panel p-3 text-sm">
          <summary className="cursor-pointer text-ink-muted text-xs uppercase tracking-wider font-bold">
            Local rules engine ({rules.reasons.length})
          </summary>
          <ul className="mt-2 space-y-1 text-ink-2">
            {rules.reasons.map((r, i) => (
              <li key={i}>· {r}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
