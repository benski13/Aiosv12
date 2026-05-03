// lib/store/snapshot.ts — assembles the full UserSnapshot from DB
import { createSupabaseAdmin, MOCK_USER_ID } from "@/lib/supabase/server";
import {
  type UserSnapshot,
  type DailyLog,
  type WarSession,
  type Trade,
  type MoneySnapshot,
  type EcomProduct,
  type Decision,
  type User
} from "@/lib/types";
import { todayISO, monthsBetween } from "@/lib/utils";

export async function buildSnapshot(userId = MOCK_USER_ID): Promise<UserSnapshot> {
  const sb = createSupabaseAdmin();

  const [
    { data: user },
    { data: dailyAll },
    { data: warAll },
    { data: tradesAll },
    { data: moneyAll },
    { data: ecomAll },
    { data: decisionsAll }
  ] = await Promise.all([
    sb.from("users").select("*").eq("id", userId).single(),
    sb.from("daily_logs").select("*").eq("user_id", userId).order("log_date", { ascending: false }).limit(30),
    sb.from("war_sessions").select("*").eq("user_id", userId).order("started_at", { ascending: false }).limit(30),
    sb.from("trades").select("*").eq("user_id", userId).order("trade_date", { ascending: false }).limit(60),
    sb.from("money_snapshots").select("*").eq("user_id", userId).order("snapshot_date", { ascending: false }).limit(60),
    sb.from("ecom_products").select("*").eq("user_id", userId),
    sb.from("decisions").select("*").eq("user_id", userId).order("decided_at", { ascending: false }).limit(20)
  ]);

  if (!user) throw new Error("User not found. Run schema.sql or check NEXT_PUBLIC_MOCK_USER_ID.");

  const today = todayISO((user as User).timezone || "Europe/Paris");

  // ---- Capital math ----
  const lastMoney = (moneyAll as MoneySnapshot[] | null)?.[0];
  const moneyOldest30 = (moneyAll as MoneySnapshot[] | null)?.find(
    (m) => Date.parse(m.snapshot_date) <= Date.now() - 30 * 86_400_000
  );
  const currentCapital = lastMoney?.total_usd ?? (user as User).starting_capital ?? 0;
  const last30dDelta = lastMoney && moneyOldest30
    ? Number(lastMoney.total_usd) - Number(moneyOldest30.total_usd)
    : 0;
  const monthsRemaining = Math.max(0, monthsBetween(today, (user as User).capital_deadline));
  const gap = Number((user as User).capital_target_usd) - Number(currentCapital);
  const monthlySavingNeeded = monthsRemaining > 0 ? gap / monthsRemaining : gap;

  // ---- Daily ----
  const daily = (dailyAll as DailyLog[] | null) ?? [];
  const last7d = daily.slice(0, 7);
  const todayLog = daily.find((d) => d.log_date === today) ?? null;
  let streakMissionDone = 0;
  for (const d of daily) {
    if (d.mission_done) streakMissionDone++;
    else break;
  }

  // ---- War ----
  const war = (warAll as WarSession[] | null) ?? [];
  const last7dWar = war.filter(
    (w) => Date.parse(w.started_at) >= Date.now() - 7 * 86_400_000
  );
  const weekFocusMin = last7dWar.reduce(
    (acc, w) => acc + (w.duration_actual_min ?? w.duration_target_min ?? 0),
    0
  );

  // ---- Trading ----
  const trades = (tradesAll as Trade[] | null) ?? [];
  const last30dTrades = trades.filter(
    (t) => Date.parse(t.trade_date) >= Date.now() - 30 * 86_400_000
  );
  const pnl30d = last30dTrades.reduce((acc, t) => acc + Number(t.pnl_usd ?? 0), 0);
  const closed30d = last30dTrades.filter((t) => t.pnl_usd !== null);
  const wins30d = closed30d.filter((t) => Number(t.pnl_usd) > 0).length;
  const winRate30d = closed30d.length ? wins30d / closed30d.length : 0;
  const ruleRespectN = last30dTrades.filter((t) => t.rule_respected !== null).length;
  const ruleRespectRate = ruleRespectN
    ? last30dTrades.filter((t) => t.rule_respected === true).length / ruleRespectN
    : 0;
  const emotionalCount = last30dTrades.filter((t) => t.emotional_trade).length;

  // ---- Ecom ----
  const ecom = (ecomAll as EcomProduct[] | null) ?? [];
  const ecomNet30d = ecom.reduce(
    (acc, p) => acc + Number(p.revenue_usd ?? 0) - Number(p.spend_usd ?? 0),
    0
  );

  return {
    user: user as User,
    today,
    capital: {
      current_usd: Number(currentCapital),
      target_usd: Number((user as User).capital_target_usd),
      deadline: (user as User).capital_deadline,
      months_remaining: Number(monthsRemaining.toFixed(1)),
      monthly_saving_needed_usd: Number(monthlySavingNeeded.toFixed(2)),
      last_30d_delta_usd: Number(last30dDelta.toFixed(2))
    },
    daily: { today: todayLog, last_7d: last7d, streak_mission_done: streakMissionDone },
    war: { last_7d: last7dWar, week_focus_min: weekFocusMin },
    trading: {
      last_30d: last30dTrades,
      pnl_30d_usd: Number(pnl30d.toFixed(2)),
      win_rate_30d: Number(winRate30d.toFixed(3)),
      rule_respect_rate_30d: Number(ruleRespectRate.toFixed(3)),
      emotional_trade_count_30d: emotionalCount
    },
    ecom: { products: ecom, net_30d_usd: Number(ecomNet30d.toFixed(2)) },
    decisions: { recent: (decisionsAll as Decision[] | null) ?? [] }
  };
}
