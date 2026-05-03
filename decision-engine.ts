// lib/ai/decision-engine.ts
// Fast local rules — runs without an API call. Used to:
//  - flag mode candidates BEFORE calling AI (cheap & deterministic)
//  - act as a safety net if AI fails
//  - power instant in-app warnings (e.g., trading auto-lock)
import type { Mode, UserSnapshot, EcomVerdict } from "@/lib/types";

export interface RulesVerdict {
  suggested_mode: Mode;
  trading_lockdown: boolean;
  money_status: "ON_TRACK" | "BEHIND" | "DANGER" | "AHEAD";
  reasons: string[];
}

export function runRules(snap: UserSnapshot): RulesVerdict {
  const reasons: string[] = [];

  // --- Trading discipline ---
  const tr = snap.trading;
  let tradingLockdown = false;
  if (tr.last_30d.length >= 5) {
    if (tr.rule_respect_rate_30d < 0.7) {
      tradingLockdown = true;
      reasons.push(`Rule respect rate ${(tr.rule_respect_rate_30d * 100).toFixed(0)}% < 70%`);
    }
    if (tr.emotional_trade_count_30d > 3) {
      tradingLockdown = true;
      reasons.push(`${tr.emotional_trade_count_30d} emotional trades in 30d`);
    }
    if (tr.pnl_30d_usd < -0.05 * snap.capital.current_usd) {
      tradingLockdown = true;
      reasons.push(`30d PnL ${tr.pnl_30d_usd.toFixed(0)} USD < -5% of capital`);
    }
  }

  // --- Money status ---
  // Linear projection: needed monthly saving vs current trajectory
  const cap = snap.capital;
  const linearGap = cap.monthly_saving_needed_usd; // already computed
  const recentMonthlyDelta = cap.last_30d_delta_usd;
  let moneyStatus: RulesVerdict["money_status"] = "ON_TRACK";
  if (cap.current_usd >= cap.target_usd) moneyStatus = "AHEAD";
  else if (recentMonthlyDelta >= linearGap) moneyStatus = "ON_TRACK";
  else if (recentMonthlyDelta >= linearGap * 0.5) {
    moneyStatus = "BEHIND";
    reasons.push(`Monthly delta ${recentMonthlyDelta.toFixed(0)} USD < required ${linearGap.toFixed(0)} USD`);
  } else {
    moneyStatus = "DANGER";
    reasons.push(`Monthly delta way below target — DANGER zone`);
  }

  // --- Mode selection (priority order) ---
  let mode: Mode = "ATTACK";
  if (tradingLockdown) mode = "TRADING_LOCKDOWN";
  else if (moneyStatus === "DANGER") mode = "MONEY_MODE";
  else if (moneyStatus === "BEHIND") mode = "MONEY_MODE";
  else {
    // recovery if exhausted recently
    const last3 = snap.daily.last_7d.slice(0, 3);
    const avgEnergy =
      last3.reduce((a, d) => a + (d.energy ?? 0), 0) / Math.max(1, last3.length);
    if (avgEnergy > 0 && avgEnergy < 4) {
      mode = "RECOVERY";
      reasons.push(`Avg energy last 3d = ${avgEnergy.toFixed(1)}/10`);
    } else if (snap.ecom.products.some((p) => p.status === "scaling")) {
      mode = "ECOM_PUSH";
    }
  }

  return {
    suggested_mode: mode,
    trading_lockdown: tradingLockdown,
    money_status: moneyStatus,
    reasons
  };
}

/** Quick local ecom verdict per product — used as a draft before AI confirms. */
export function ecomQuickVerdict(p: {
  spend_usd: number;
  revenue_usd: number;
  margin_usd: number | null;
  cpa_target_usd: number | null;
  cpa_actual_usd: number | null;
  units_sold: number;
}): { verdict: EcomVerdict; reason: string } {
  const roas = p.spend_usd > 0 ? p.revenue_usd / p.spend_usd : 0;

  // Not enough data
  if (p.spend_usd < 50 && p.units_sold < 3) {
    return { verdict: "TEST", reason: "Insufficient data — keep testing to threshold" };
  }
  // Cleanly profitable & scaling potential
  if (roas >= 2.5 && p.units_sold >= 10) {
    return { verdict: "SCALE", reason: `ROAS ${roas.toFixed(2)} with ${p.units_sold} units` };
  }
  // CPA too high vs target
  if (p.cpa_target_usd && p.cpa_actual_usd && p.cpa_actual_usd > p.cpa_target_usd * 1.5) {
    return { verdict: "KILL", reason: `CPA ${p.cpa_actual_usd} > 1.5x target ${p.cpa_target_usd}` };
  }
  // Bleeding cash
  if (p.spend_usd > 100 && roas < 1) {
    return { verdict: "KILL", reason: `ROAS ${roas.toFixed(2)} on ${p.spend_usd}$ spend` };
  }
  // Marginal — try a creative/offer fix
  if (roas >= 1 && roas < 2) {
    return { verdict: "IMPROVE", reason: `ROAS ${roas.toFixed(2)} — fix creative/offer/pricing` };
  }
  return { verdict: "TEST", reason: "Borderline — give it one more controlled test" };
}
