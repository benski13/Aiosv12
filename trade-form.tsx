// components/trading/trade-form.tsx
"use client";
import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";

const MOCK_USER_ID =
  process.env.NEXT_PUBLIC_MOCK_USER_ID ||
  "00000000-0000-0000-0000-000000000001";

export function TradeForm() {
  const [t, setT] = useState({
    symbol: "",
    side: "long" as "long" | "short",
    entry: "",
    exit: "",
    size: "",
    pnl_usd: "",
    rr_planned: "",
    rr_realized: "",
    setup: "",
    rule_respected: true,
    emotional_trade: false,
    quality: "B" as "A" | "B" | "C" | "F",
    checklist_score: 0,
    notes: ""
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const sb = createSupabaseBrowser();
      const { error } = await sb.from("trades").insert({
        user_id: MOCK_USER_ID,
        symbol: t.symbol.toUpperCase(),
        side: t.side,
        entry: numOrNull(t.entry),
        exit: numOrNull(t.exit),
        size: numOrNull(t.size),
        pnl_usd: numOrNull(t.pnl_usd),
        rr_planned: numOrNull(t.rr_planned),
        rr_realized: numOrNull(t.rr_realized),
        setup: t.setup || null,
        rule_respected: t.rule_respected,
        emotional_trade: t.emotional_trade,
        quality: t.quality,
        checklist_score: t.checklist_score,
        notes: t.notes || null
      });
      if (error) throw error;
      setMsg("Trade logged.");
      setT({ ...t, symbol: "", entry: "", exit: "", size: "", pnl_usd: "", notes: "" });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Input label="Symbol" value={t.symbol} onChange={(v) => setT({ ...t, symbol: v })} placeholder="EURUSD" />
        <label className="block">
          <div className="label-uppercase mb-1.5">Side</div>
          <div className="flex gap-2">
            {(["long", "short"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setT({ ...t, side: s })}
                className={`btn flex-1 ${t.side === s ? "btn-primary" : "btn-ghost"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </label>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Input label="Entry" value={t.entry} onChange={(v) => setT({ ...t, entry: v })} type="number" />
        <Input label="Exit" value={t.exit} onChange={(v) => setT({ ...t, exit: v })} type="number" />
        <Input label="Size" value={t.size} onChange={(v) => setT({ ...t, size: v })} type="number" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Input label="PnL USD" value={t.pnl_usd} onChange={(v) => setT({ ...t, pnl_usd: v })} type="number" />
        <Input label="RR planned" value={t.rr_planned} onChange={(v) => setT({ ...t, rr_planned: v })} type="number" />
        <Input label="RR realized" value={t.rr_realized} onChange={(v) => setT({ ...t, rr_realized: v })} type="number" />
      </div>
      <Input label="Setup name" value={t.setup} onChange={(v) => setT({ ...t, setup: v })} placeholder="e.g. London BO" />

      <div className="grid grid-cols-2 gap-3">
        <ToggleCard
          label="Rule respected?"
          value={t.rule_respected}
          onChange={(v) => setT({ ...t, rule_respected: v })}
          tone="good"
        />
        <ToggleCard
          label="Emotional trade?"
          value={t.emotional_trade}
          onChange={(v) => setT({ ...t, emotional_trade: v })}
          tone="bad"
        />
      </div>

      <label className="block">
        <div className="label-uppercase mb-1.5">Quality</div>
        <div className="flex gap-2">
          {(["A", "B", "C", "F"] as const).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setT({ ...t, quality: q })}
              className={`btn flex-1 ${t.quality === q ? "btn-primary" : "btn-ghost"}`}
            >
              {q}
            </button>
          ))}
        </div>
      </label>

      <Input label="Notes" value={t.notes} onChange={(v) => setT({ ...t, notes: v })} placeholder="What did I see / break / learn" />

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn btn-primary">
          {saving ? "Saving…" : "Log trade"}
        </button>
        {msg && <span className="text-xs text-ink-muted">{msg}</span>}
      </div>
      <style>{`.input{width:100%;background:#161d2a;border:1px solid #243044;color:#f0f4f8;border-radius:10px;padding:10px 12px;font-size:14px;font-family:'Geist Mono',monospace}.input:focus{outline:none;border-color:#00d4aa}`}</style>
    </div>
  );
}

function numOrNull(v: string): number | null {
  if (v === "" || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function Input({
  label, value, onChange, type = "text", placeholder
}: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <div className="label-uppercase mb-1.5">{label}</div>
      <input
        type={type}
        className="input"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function ToggleCard({
  label, value, onChange, tone
}: { label: string; value: boolean; onChange: (v: boolean) => void; tone: "good" | "bad" }) {
  const onCls = tone === "good" ? "border-accent text-accent bg-accent/10" : "border-danger text-danger bg-danger/10";
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`panel-2 p-3 text-left transition-all ${value ? onCls : "border-border"}`}
    >
      <div className="label-uppercase mb-1">{label}</div>
      <div className="text-sm font-bold">{value ? "Yes" : "No"}</div>
    </button>
  );
}
