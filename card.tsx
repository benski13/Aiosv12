// components/ui/card.tsx
import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

export function Card({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("panel p-4", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  right
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 mb-3">
      <div>
        <div className="text-sm font-bold tracking-tight">{title}</div>
        {subtitle && (
          <div className="text-xs text-ink-muted mt-0.5">{subtitle}</div>
        )}
      </div>
      {right}
    </div>
  );
}
