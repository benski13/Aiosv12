// components/settings/settings-form.tsx
"use client";
import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import type { User } from "@/lib/types";

const MOCK_USER_ID =
  process.env.NEXT_PUBLIC_MOCK_USER_ID ||
  "00000000-0000-0000-0000-000000000001";

export function SettingsForm({ initial }: { initial: User }) {
  const [u, setU] = useState({
    display_name: initial.display_name ?? "",
    capital_target_usd: String(initial.capital_target_usd ?? 68000),
    capital_deadline: initial.capital_deadline ?? "2028-03-01",
    starting_capital: String(initial.starting_capital ?? 0),
    timezone: initial.timezone ?? "Europe/Paris"
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const sb = createSupabaseBrowser();
      const { error } = await sb
        .from("users")
        .update({
          display_name: u.display_name || null,
          capital_target_usd: Number(u.capital_target_usd),
          capital_deadline: u.capital_deadline,
          starting_capital: Number(u.starting_capital),
          timezone: u.timezone
        })
        .eq("id", MOCK_USER_ID);
      if (error) throw error;
      setMsg("Saved.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <Field label="Display name" value={u.display_name} onChange={(v) => setU({ ...u, display_name: v })} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Capital target USD" type="number" value={u.capital_target_usd} onChange={(v) => setU({ ...u, capital_target_usd: v })} />
        <Field label="Deadline" type="date" value={u.capital_deadline} onChange={(v) => setU({ ...u, capital_deadline: v })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Starting capital USD" type="number" value={u.starting_capital} onChange={(v) => setU({ ...u, starting_capital: v })} />
        <Field label="Timezone" value={u.timezone} onChange={(v) => setU({ ...u, timezone: v })} />
      </div>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn btn-primary">
          {saving ? "Saving…" : "Save settings"}
        </button>
        {msg && <span className="text-xs text-ink-muted">{msg}</span>}
      </div>
      <style>{`.input{width:100%;background:#161d2a;border:1px solid #243044;color:#f0f4f8;border-radius:10px;padding:10px 12px;font-size:14px}.input:focus{outline:none;border-color:#00d4aa}`}</style>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text"
}: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="block">
      <div className="label-uppercase mb-1.5">{label}</div>
      <input type={type} className="input" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
