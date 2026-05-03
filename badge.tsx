// components/ui/badge.tsx
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

type Tone = "neutral" | "good" | "bad" | "warn" | "info" | "war" | "purple";

const TONE_CLS: Record<Tone, string> = {
  neutral: "border-border bg-panel-2 text-ink-2",
  good: "border-accent text-accent bg-accent/10",
  bad: "border-danger text-danger bg-danger/10",
  warn: "border-warn text-warn bg-warn/10",
  info: "border-info text-info bg-info/10",
  war: "border-war text-war bg-war/10",
  purple: "border-purple text-purple bg-purple/10"
};

export function Badge({
  children,
  tone = "neutral",
  className
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span className={cn("chip", TONE_CLS[tone], className)}>{children}</span>
  );
}

export function ModeBadge({ mode }: { mode: string }) {
  const t: Tone =
    mode === "TRADING_LOCKDOWN" ? "bad"
      : mode === "MONEY_MODE" ? "warn"
      : mode === "ATTACK" ? "good"
      : mode === "ECOM_PUSH" ? "info"
      : mode === "RECOVERY" ? "purple"
      : "neutral";
  return <Badge tone={t}>{mode.replaceAll("_", " ")}</Badge>;
}

export function VerdictBadge({ verdict }: { verdict: string | null | undefined }) {
  if (!verdict) return null;
  const t: Tone =
    verdict === "ON_TRACK" || verdict === "AHEAD" || verdict === "DISCIPLINED" || verdict === "SCALE" ? "good"
      : verdict === "BEHIND" || verdict === "DRIFTING" || verdict === "IMPROVE" || verdict === "TEST" ? "warn"
      : verdict === "DANGER" || verdict === "TILT" || verdict === "KILL" ? "bad"
      : "neutral";
  return <Badge tone={t}>{verdict.replaceAll("_", " ")}</Badge>;
}
