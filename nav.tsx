// components/shell/nav.tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/dashboard", label: "Commander", icon: "◉" },
  { href: "/war", label: "War", icon: "⚔" },
  { href: "/money", label: "Money", icon: "$" },
  { href: "/trading", label: "Trading", icon: "↗" },
  { href: "/ecom", label: "Ecom", icon: "▣" },
  { href: "/daily", label: "Daily", icon: "☀" },
  { href: "/weekly", label: "Weekly", icon: "▤" },
  { href: "/settings", label: "Set", icon: "⚙" }
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="sticky top-0 z-50 bg-bg-2/80 backdrop-blur border-b border-border">
      <div className="flex items-center gap-1 overflow-x-auto px-3 py-2 scrollbar-none">
        <Link href="/dashboard" className="flex items-center gap-2 mr-3 shrink-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent-2 text-[#001b16] font-black flex items-center justify-center shadow-glow text-sm">
            L
          </span>
          <div className="leading-none hidden sm:block">
            <div className="text-[13px] font-black tracking-wide">
              LIFE <span className="text-accent">OS</span>
            </div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-ink-muted font-bold mt-0.5">
              V12 · AI Engine
            </div>
          </div>
        </Link>
        {TABS.map((t) => {
          const active = path?.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border text-xs font-semibold transition-all",
                active
                  ? "border-accent text-accent bg-accent/10 shadow-[inset_0_0_0_1px_rgba(0,212,170,0.1)]"
                  : "border-border bg-panel-2 text-ink-muted hover:text-ink hover:border-border-2"
              )}
            >
              <span className="text-sm">{t.icon}</span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
