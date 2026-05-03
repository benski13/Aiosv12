// components/ai/weekly-review.tsx
"use client";
import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fmtUSD, fmtPct } from "@/lib/utils";
import type { WeeklyAIPayload } from "@/lib/types";

export function WeeklyReviewCmd() {
  const [data, setData] = useState<WeeklyAIPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/ai/weekly", { method: "POST" });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || "Failed");
      setData(j.payload);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="label-uppercase mb-1">Weekly review</div>
          <div className="text-base font-bold">Generate brutal weekly report</div>
          <div className="text-[11px] text-ink-muted mt-1">
            Pulls last 7-30 days · ~$0.005 token cost
          </div>
        </div>
        <button onClick={run} disabled={loading} className="btn btn-primary">
          {loading ? "Generating…" : "▤ Generate Weekly Review"}
        </button>
      </div>

      {err && <div className="panel p-4 border-danger text-danger text-sm">{err}</div>}

      {data && (
        <>
          <Card>
            <CardHeader title="Summary" />
            <p className="text-[15px] leading-relaxed">{data.summary}</p>
          </Card>

          <div className="grid sm:grid-cols-2 gap-3">
            <Card className="border-danger/20">
              <CardHeader title="🔥 Major errors" />
              <ul className="space-y-1 text-sm">
                {data.major_errors.map((e, i) => <li key={i}>— {e}</li>)}
              </ul>
            </Card>
            <Card className="border-accent/20">
              <CardHeader title="✅ Wins" />
              <ul className="space-y-1 text-sm">
                {data.wins.map((w, i) => <li key={i}>— {w}</li>)}
              </ul>
            </Card>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <Card>
              <CardHeader title="📊 Trading" right={
                <Badge tone={data.trading_review.discipline_score >= 7 ? "good" : data.trading_review.discipline_score >= 5 ? "warn" : "bad"}>
                  {data.trading_review.discipline_score}/10
                </Badge>
              } />
              <div className="font-mono text-2xl font-bold tabular mb-1.5">
                {fmtUSD(data.trading_review.pnl_usd, { sign: true })}
              </div>
              <p className="text-xs text-ink-muted">{data.trading_review.note}</p>
            </Card>

            <Card>
              <CardHeader title="💰 Money" right={
                <Badge tone={data.money_review.on_track ? "good" : "warn"}>
                  {data.money_review.on_track ? "ON TRACK" : "OFF"}
                </Badge>
              } />
              <div className="font-mono text-2xl font-bold tabular mb-1.5">
                {fmtUSD(data.money_review.delta_usd, { sign: true })}
              </div>
              <p className="text-xs text-ink-muted">{data.money_review.note}</p>
            </Card>

            <Card>
              <CardHeader title="🛒 Ecom" right={<Badge tone="info">{data.ecom_review.active_tests} tests</Badge>} />
              {data.ecom_review.recommended_kills.length > 0 && (
                <div className="text-xs mb-1">
                  <span className="text-danger font-bold">KILL:</span>{" "}
                  {data.ecom_review.recommended_kills.join(", ")}
                </div>
              )}
              {data.ecom_review.recommended_scales.length > 0 && (
                <div className="text-xs">
                  <span className="text-accent font-bold">SCALE:</span>{" "}
                  {data.ecom_review.recommended_scales.join(", ")}
                </div>
              )}
            </Card>
          </div>

          <Card>
            <CardHeader
              title="🎯 Habits"
              right={<Badge tone="neutral">{fmtPct(data.habits_review.mission_done_rate)} mission · {data.habits_review.war_sessions} war</Badge>}
            />
            <p className="text-sm">{data.habits_review.note}</p>
          </Card>

          <Card className="border-accent/40 bg-accent/5">
            <div className="label-uppercase text-accent mb-1.5">Next week · main focus</div>
            <p className="text-base font-bold">{data.next_week_focus}</p>
          </Card>

          <Card className="border-danger/40">
            <div className="label-uppercase text-danger mb-1.5">🔥 Brutal truth</div>
            <p className="text-base font-bold leading-snug">{data.brutal_truth}</p>
          </Card>
        </>
      )}
    </div>
  );
}
