// app/(app)/daily/page.tsx
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DailyForm } from "@/components/daily/daily-form";
import { buildSnapshot } from "@/lib/store/snapshot";

export const dynamic = "force-dynamic";

export default async function DailyPage() {
  const snap = await buildSnapshot().catch(() => null);
  const today = snap?.daily.today;
  const last7 = snap?.daily.last_7d ?? [];

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-black tracking-tight">☀ Daily</h1>
        <p className="text-xs text-ink-muted uppercase tracking-[0.18em] font-bold mt-1">
          Ultra-rapid log · 30 seconds max
        </p>
      </header>

      <Card>
        <CardHeader title="Today" subtitle={snap?.today ?? ""} />
        <DailyForm initial={today ?? undefined} />
      </Card>

      <Card>
        <CardHeader title="Last 7 days" />
        {last7.length === 0 ? (
          <p className="text-sm text-ink-muted">No entries yet.</p>
        ) : (
          <div className="space-y-2">
            {last7.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between panel-2 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="font-mono text-sm tabular">{d.log_date}</div>
                  <Badge tone={
                    d.verdict === "EXECUTED" ? "good"
                    : d.verdict === "DONE" ? "info"
                    : d.verdict === "DRIFT" ? "warn"
                    : "bad"
                  }>{d.verdict ?? "—"}</Badge>
                </div>
                <div className="text-xs text-ink-muted font-mono tabular">
                  E{d.energy}·F{d.focus} · {d.actions_done}a · +{d.xp_earned}xp
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
