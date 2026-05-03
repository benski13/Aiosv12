// components/daily/daily-form.tsx
"use client";
import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { todayISO } from "@/lib/utils";

const MOCK_USER_ID =
  process.env.NEXT_PUBLIC_MOCK_USER_ID ||
  "00000000-0000-0000-0000-000000000001";

export function DailyForm({ initial }: { initial?: Partial<DailyEntry> }) {
  const [d, setD] = useState<DailyEntry>({
    log_date: initial?.log_date ?? todayISO(),
    energy: initial?.energy ?? 5,
    focus: initial?.focus ?? 5,
    sleep_hours: initial?.sleep_hours ?? 7,
    mission_done: initial?.mission_done ?? false,
    actions_done: initial?.actions_done ?? 0,
    notes: initial?.notes ?? ""
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const sb = createSupabaseBrowser();
      const xp = computeDailyXP(d);
      const verdict =
        d.mission_done && d.focus >= 7 ? "EXECUTED"
          : d.mission_done ? "DONE"
          : d.actions_done > 0 ? "DRIFT"
          : "ZERO";
      const { error } = await sb
        .from("daily_logs")
        .upsert(
          { ...d, user_id: MOCK_USER_ID, xp_earned: xp, verdict },
          { onConflict: "user_id,log_date" }
        );
      if (error) throw error;
      setMsg(`Saved · +${xp} XP · ${verdict}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <Field label="Date">
        <input
          type="date"
          className="input"
          value={d.log_date}
          onChange={(e) => setD({ ...d, log_date: e.target.value })}
        />
      </Field>

      <Slider label={`Energy · ${d.energy}/10`} value={d.energy} onChange={(v) => setD({ ...d, energy: v })} />
      <Slider label={`Focus · ${d.focus}/10`} value={d.focus} onChange={(v) => setD({ ...d, focus: v })} />

      <Field label="Sleep (hours)">
        <input
          type="number"
          step="0.5"
          min="0"
          max="14"
          className="input"
          value={d.sleep_hours}
          onChange={(e) => setD({ ...d, sleep_hours: Number(e.target.value) })}
        />
      </Field>

      <label className="flex items-center justify-between gap-3 panel-2 p-3 cursor-pointer">
        <span className="text-sm font-bold">Mission of the day done?</span>
        <input
          type="checkbox"
          className="w-5 h-5 accent-[#00d4aa]"
          checked={d.mission_done}
          onChange={(e) => setD({ ...d, mission_done: e.target.checked })}
        />
      </label>

      <Field label="Actions completed (count)">
        <input
          type="number"
          min="0"
          max="20"
          className="input"
          value={d.actions_done}
          onChange={(e) => setD({ ...d, actions_done: Number(e.target.value) })}
        />
      </Field>

      <Field label="Notes">
        <textarea
          className="input min-h-[80px] resize-y"
          value={d.notes}
          placeholder="One brutal line about today."
          onChange={(e) => setD({ ...d, notes: e.target.value })}
        />
      </Field>

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn btn-primary">
          {saving ? "Saving…" : "Save daily log"}
        </button>
        {msg && <span className="text-xs text-ink-muted">{msg}</span>}
      </div>

      <style>{`.input{width:100%;background:#161d2a;border:1px solid #243044;color:#f0f4f8;border-radius:10px;padding:10px 12px;font-size:14px}.input:focus{outline:none;border-color:#00d4aa}`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="label-uppercase mb-1.5">{label}</div>
      {children}
    </label>
  );
}

function Slider({
  label,
  value,
  onChange
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="label-uppercase mb-1.5">{label}</div>
      <input
        type="range"
        min={0}
        max={10}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#00d4aa]"
      />
    </label>
  );
}

function computeDailyXP(d: DailyEntry): number {
  let xp = 0;
  if (d.mission_done) xp += 50;
  xp += d.actions_done * 5;
  xp += Math.max(0, d.focus - 5) * 4;
  xp += Math.max(0, d.energy - 5) * 2;
  return xp;
}

interface DailyEntry {
  log_date: string;
  energy: number;
  focus: number;
  sleep_hours: number;
  mission_done: boolean;
  actions_done: number;
  notes: string;
}
