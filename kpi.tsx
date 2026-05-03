// components/ui/kpi.tsx
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function KPI({
  label,
  value,
  hint,
  tone = "default",
  className
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "good" | "bad" | "warn";
  className?: string;
}) {
  const toneCls =
    tone === "good"
      ? "text-accent"
      : tone === "bad"
      ? "text-danger"
      : tone === "warn"
      ? "text-warn"
      : "text-ink";
  return (
    <div className={cn("panel-2 p-3", className)}>
      <div className="label-uppercase mb-1.5">{label}</div>
      <div className={cn("kpi-num", toneCls)}>{value}</div>
      {hint && <div className="text-[11px] text-ink-muted mt-1.5">{hint}</div>}
    </div>
  );
}
