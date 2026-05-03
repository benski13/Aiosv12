// components/money/money-form.tsx
"use client";
import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { todayISO } from "@/lib/utils";

const MOCK_USER_ID =
  process.env.NEXT_PUBLIC_MOCK_USER_ID ||
  "00000000-0000-0000-0000-000000000001";

export function MoneyForm() {
  const [snapshotDate, setSnapshotDate] = useState(todayISO());
  const [total, setTotal] = useState("");
  const [bank, setBank] = useState("");
  const [broker, setBroker] = useState("");
  const [ecom, setEcom] = useState("");
  const [other, setOther] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const breakdown: Record<string, number> = {};
      if (bank) breakdown.bank = Number(bank);
      if (broker) breakdown.broker = Number(broker);
      if (ecom) breakdown.ecom_cash = Number(ecom);
      if (other) breakdown.other = Number(other);
      const computedTotal =
        total !== ""
          ? Number(total)
          : Object.values(breakdown).reduce((a, b) => a + b, 0);
      const sb = createSupabaseBrowser();
      const { error } = await sb.from("money_snapshots").upsert(
        {
          user_id: MOCK_USER_ID,
          snapshot_date: snapshotDate,
          total_usd: computedTotal,
          source_breakdown: Object.keys(breakdown).length ? breakdown : null
        },
        { onConflict: "user_id,snapshot_date" }
      );
      if (error) throw error;
      setMsg(`Saved — total ${computedTotal} USD`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Input label="Date" type="date" value={snapshotDate} onChange={setSnapshotDate} />
        <Input label="Total USD (optional, auto-summed)" type="number" value={total} onChange={setTotal} placeholder="e.g. 5400" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Bank" type="number" value={bank} onChange={setBank} />
        <Input label="Broker" type="number" value={broker} onChange={setBroker} />
        <Input label="Ecom cash" type="number" value={ecom} onChange={setEcom} />
        <Input label="Other" type="number" value={other} onChange={setOther} />
      </div>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn btn-primary">
          {saving ? "Saving…" : "Save snapshot"}
        </button>
        {msg && <span className="text-xs text-ink-muted">{msg}</span>}
      </div>
      <style>{`.input{width:100%;background:#161d2a;border:1px solid #243044;color:#f0f4f8;border-radius:10px;padding:10px 12px;font-size:14px;font-family:'Geist Mono',monospace}.input:focus{outline:none;border-color:#00d4aa}`}</style>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  placeholder
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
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
