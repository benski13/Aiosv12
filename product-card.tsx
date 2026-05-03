// components/ecom/product-card.tsx
"use client";
import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Badge, VerdictBadge } from "@/components/ui/badge";
import { fmtUSD } from "@/lib/utils";
import { ecomQuickVerdict } from "@/lib/ai/decision-engine";
import type { EcomProduct } from "@/lib/types";

const MOCK_USER_ID =
  process.env.NEXT_PUBLIC_MOCK_USER_ID ||
  "00000000-0000-0000-0000-000000000001";

export function ProductCard({ p }: { p: EcomProduct }) {
  const quick = ecomQuickVerdict({
    spend_usd: Number(p.spend_usd),
    revenue_usd: Number(p.revenue_usd),
    margin_usd: p.margin_usd ? Number(p.margin_usd) : null,
    cpa_target_usd: p.cpa_target_usd ? Number(p.cpa_target_usd) : null,
    cpa_actual_usd: p.cpa_actual_usd ? Number(p.cpa_actual_usd) : null,
    units_sold: p.units_sold
  });
  const roas = p.spend_usd > 0 ? Number(p.revenue_usd) / Number(p.spend_usd) : 0;

  return (
    <div className="panel p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <div className="font-bold text-base">{p.name}</div>
          <div className="text-[11px] text-ink-muted uppercase tracking-wider mt-0.5">
            {p.status}
          </div>
        </div>
        <div className="flex flex-col gap-1.5 items-end">
          <VerdictBadge verdict={p.ai_verdict ?? quick.verdict} />
          {!p.ai_verdict && <span className="text-[10px] text-ink-dim">local rule</span>}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center mt-2">
        <Stat label="ROAS" value={roas.toFixed(2)} tone={roas >= 2 ? "good" : roas >= 1 ? "warn" : "bad"} />
        <Stat label="Spend" value={fmtUSD(Number(p.spend_usd))} />
        <Stat label="Revenue" value={fmtUSD(Number(p.revenue_usd))} />
      </div>
      <div className="text-[11px] text-ink-muted mt-2">{quick.reason}</div>
    </div>
  );
}

function Stat({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "good" | "warn" | "bad" }) {
  const cls =
    tone === "good" ? "text-accent" : tone === "warn" ? "text-warn" : tone === "bad" ? "text-danger" : "text-ink";
  return (
    <div className="panel-2 p-2">
      <div className="label-uppercase mb-0.5">{label}</div>
      <div className={`font-mono tabular text-sm font-bold ${cls}`}>{value}</div>
    </div>
  );
}

export function AddProductForm() {
  const [name, setName] = useState("");
  const [cogs, setCogs] = useState("");
  const [price, setPrice] = useState("");
  const [cpaTarget, setCpaTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    if (!name.trim()) return setMsg("Name required");
    setSaving(true);
    try {
      const sb = createSupabaseBrowser();
      const margin = cogs && price ? Number(price) - Number(cogs) : null;
      const { error } = await sb.from("ecom_products").insert({
        user_id: MOCK_USER_ID,
        name: name.trim(),
        status: "idea",
        cogs_usd: cogs ? Number(cogs) : null,
        sell_price_usd: price ? Number(price) : null,
        margin_usd: margin,
        cpa_target_usd: cpaTarget ? Number(cpaTarget) : null
      });
      if (error) throw error;
      setMsg("Added.");
      setName(""); setCogs(""); setPrice(""); setCpaTarget("");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="block col-span-2">
        <div className="label-uppercase mb-1.5">Product name</div>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="block">
        <div className="label-uppercase mb-1.5">COGS USD</div>
        <input type="number" className="input" value={cogs} onChange={(e) => setCogs(e.target.value)} />
      </label>
      <label className="block">
        <div className="label-uppercase mb-1.5">Sell price USD</div>
        <input type="number" className="input" value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label className="block col-span-2">
        <div className="label-uppercase mb-1.5">CPA target USD</div>
        <input type="number" className="input" value={cpaTarget} onChange={(e) => setCpaTarget(e.target.value)} />
      </label>
      <div className="col-span-2 flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn btn-primary">
          {saving ? "Adding…" : "Add product"}
        </button>
        {msg && <span className="text-xs text-ink-muted">{msg}</span>}
      </div>
      <style>{`.input{width:100%;background:#161d2a;border:1px solid #243044;color:#f0f4f8;border-radius:10px;padding:10px 12px;font-size:14px;font-family:'Geist Mono',monospace}.input:focus{outline:none;border-color:#00d4aa}`}</style>
    </div>
  );
}
