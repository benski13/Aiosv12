// components/war/war-session.tsx
"use client";
import { useEffect, useRef, useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";

const MOCK_USER_ID =
  process.env.NEXT_PUBLIC_MOCK_USER_ID ||
  "00000000-0000-0000-0000-000000000001";

type Category = "trading" | "ecom" | "learning" | "admin" | "build" | "other";

export function WarSession() {
  const [phase, setPhase] = useState<"setup" | "running" | "review">("setup");
  const [mission, setMission] = useState("");
  const [category, setCategory] = useState<Category>("trading");
  const [duration, setDuration] = useState(45);
  const [difficulty, setDifficulty] = useState(3);
  const [expectedOutput, setExpectedOutput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);

  // running state
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [distractions, setDistractions] = useState(0);
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  // review state
  const [completed, setCompleted] = useState(true);
  const [quality, setQuality] = useState(7);
  const [focus, setFocus] = useState(7);
  const [notes, setNotes] = useState("");
  const [actualMin, setActualMin] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  // timer
  useEffect(() => {
    if (phase !== "running") return;
    tickRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (tickRef.current) clearInterval(tickRef.current);
          setPhase("review");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [phase]);

  async function startSession() {
    if (!mission.trim()) return alert("Mission required");
    try {
      const sb = createSupabaseBrowser();
      const { data, error } = await sb
        .from("war_sessions")
        .insert({
          user_id: MOCK_USER_ID,
          mission: mission.trim(),
          category,
          difficulty,
          duration_target_min: duration,
          expected_output: expectedOutput || null
        })
        .select()
        .single();
      if (error) throw error;
      setSessionId(data.id);
      setSecondsLeft(duration * 60);
      setActualMin(duration);
      setPhase("running");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    }
  }

  function stopEarly() {
    if (!confirm("Stop the session now?")) return;
    if (tickRef.current) clearInterval(tickRef.current);
    const usedSec = duration * 60 - secondsLeft;
    setActualMin(Math.round(usedSec / 60));
    setPhase("review");
  }

  async function finalize() {
    if (!sessionId) return;
    setMsg(null);
    try {
      const xp = Math.round(quality * focus * (completed ? 1 : 0.5) * (1 - distractions * 0.05));
      const sb = createSupabaseBrowser();
      const { error } = await sb
        .from("war_sessions")
        .update({
          ended_at: new Date().toISOString(),
          duration_actual_min: actualMin,
          completed,
          quality_score: quality,
          focus_score: focus,
          distractions,
          xp_earned: xp,
          notes: notes || null
        })
        .eq("id", sessionId);
      if (error) throw error;
      setMsg(`Session saved · +${xp} XP`);
      setTimeout(() => {
        setPhase("setup");
        setMission(""); setExpectedOutput(""); setNotes("");
        setDistractions(0); setSessionId(null); setMsg(null);
      }, 1200);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }

  if (phase === "setup") {
    return (
      <div className="space-y-3">
        <label className="block">
          <div className="label-uppercase mb-1.5">Mission (one concrete deliverable)</div>
          <input className="input" value={mission} onChange={(e) => setMission(e.target.value)} placeholder="e.g. Backtest London BO 50 setups" />
        </label>
        <label className="block">
          <div className="label-uppercase mb-1.5">Category</div>
          <div className="grid grid-cols-3 gap-2">
            {(["trading", "ecom", "learning", "admin", "build", "other"] as Category[]).map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`btn ${category === c ? "btn-primary" : "btn-ghost"}`}
              >
                {c}
              </button>
            ))}
          </div>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <div className="label-uppercase mb-1.5">Duration · {duration} min</div>
            <input type="range" min={15} max={180} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full accent-[#00d4aa]" />
          </label>
          <label className="block">
            <div className="label-uppercase mb-1.5">Difficulty · {difficulty}/5</div>
            <input type="range" min={1} max={5} value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} className="w-full accent-[#ff3838]" />
          </label>
        </div>
        <label className="block">
          <div className="label-uppercase mb-1.5">Expected output</div>
          <input className="input" value={expectedOutput} onChange={(e) => setExpectedOutput(e.target.value)} placeholder="What does done look like?" />
        </label>
        <button onClick={startSession} className="btn btn-war w-full text-base">⚔ ENGAGE</button>
        <style>{`.input{width:100%;background:#161d2a;border:1px solid #243044;color:#f0f4f8;border-radius:10px;padding:10px 12px;font-size:14px}.input:focus{outline:none;border-color:#00d4aa}`}</style>
      </div>
    );
  }

  if (phase === "running") {
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    return (
      <div className="text-center space-y-4 py-4">
        <Badge tone="war">WAR · {category}</Badge>
        <div className="font-mono text-7xl font-black tabular tracking-tight text-war animate-pulse-glow rounded-2xl py-6 border border-war/30 bg-war/5">
          {String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
        </div>
        <div className="text-base font-bold">{mission}</div>
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => setDistractions((d) => d + 1)} className="btn btn-ghost text-sm">
            Distraction +1<br />
            <span className="text-warn font-mono">{distractions}</span>
          </button>
          <button onClick={() => setSecondsLeft((s) => s + 300)} className="btn btn-ghost text-sm">+5 min</button>
          <button onClick={stopEarly} className="btn btn-ghost text-sm border-danger/40 text-danger">Stop early</button>
        </div>
      </div>
    );
  }

  // review
  return (
    <div className="space-y-3">
      <Badge tone={completed ? "good" : "warn"}>{completed ? "COMPLETED" : "PARTIAL"}</Badge>
      <label className="flex items-center justify-between gap-3 panel-2 p-3 cursor-pointer">
        <span className="text-sm font-bold">Mission completed?</span>
        <input type="checkbox" className="w-5 h-5 accent-[#00d4aa]" checked={completed} onChange={(e) => setCompleted(e.target.checked)} />
      </label>
      <label className="block">
        <div className="label-uppercase mb-1.5">Quality · {quality}/10</div>
        <input type="range" min={0} max={10} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-[#00d4aa]" />
      </label>
      <label className="block">
        <div className="label-uppercase mb-1.5">Focus · {focus}/10</div>
        <input type="range" min={0} max={10} value={focus} onChange={(e) => setFocus(Number(e.target.value))} className="w-full accent-[#00d4aa]" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <div className="panel-2 p-3">
          <div className="label-uppercase mb-1">Distractions</div>
          <div className="font-mono text-2xl font-bold tabular text-warn">{distractions}</div>
        </div>
        <div className="panel-2 p-3">
          <div className="label-uppercase mb-1">Actual minutes</div>
          <input type="number" className="font-mono text-2xl font-bold tabular bg-transparent border-0 outline-none w-full" value={actualMin} onChange={(e) => setActualMin(Number(e.target.value))} />
        </div>
      </div>
      <label className="block">
        <div className="label-uppercase mb-1.5">Notes</div>
        <textarea className="input min-h-[70px]" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What did I produce / break / learn" />
      </label>
      <button onClick={finalize} className="btn btn-primary w-full">Save session</button>
      {msg && <div className="text-xs text-ink-muted">{msg}</div>}
      <style>{`.input{width:100%;background:#161d2a;border:1px solid #243044;color:#f0f4f8;border-radius:10px;padding:10px 12px;font-size:14px}.input:focus{outline:none;border-color:#00d4aa}`}</style>
    </div>
  );
}
