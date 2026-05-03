// lib/types.ts — domain types shared across server & client

export type Mode =
  | "ATTACK"
  | "RECOVERY"
  | "MONEY_MODE"
  | "TRADING_LOCKDOWN"
  | "ECOM_PUSH";

export type EcomVerdict = "KILL" | "TEST" | "SCALE" | "IMPROVE";

// ---------- DB ROWS ----------
export interface User {
  id: string;
  display_name: string | null;
  capital_target_usd: number;
  capital_deadline: string; // ISO date
  starting_capital: number;
  timezone: string;
}

export interface DailyLog {
  id: string;
  user_id: string;
  log_date: string;
  energy: number | null;
  focus: number | null;
  sleep_hours: number | null;
  mission_done: boolean;
  actions_done: number;
  notes: string | null;
  xp_earned: number;
  verdict: string | null;
}

export interface WarSession {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  category: "trading" | "ecom" | "learning" | "admin" | "build" | "other";
  mission: string;
  difficulty: number;
  duration_target_min: number;
  duration_actual_min: number | null;
  expected_output: string | null;
  completed: boolean;
  quality_score: number | null;
  focus_score: number | null;
  distractions: number;
  xp_earned: number;
  notes: string | null;
}

export interface Trade {
  id: string;
  user_id: string;
  trade_date: string;
  symbol: string;
  side: "long" | "short";
  entry: number | null;
  exit: number | null;
  size: number | null;
  pnl_usd: number | null;
  rr_planned: number | null;
  rr_realized: number | null;
  setup: string | null;
  rule_respected: boolean | null;
  emotional_trade: boolean;
  quality: "A" | "B" | "C" | "F" | null;
  checklist_score: number | null;
  notes: string | null;
}

export interface MoneySnapshot {
  id: string;
  user_id: string;
  snapshot_date: string;
  total_usd: number;
  source_breakdown: Record<string, number> | null;
  monthly_saving_usd: number | null;
  notes: string | null;
}

export interface EcomProduct {
  id: string;
  user_id: string;
  name: string;
  status: "idea" | "testing" | "scaling" | "killed" | "paused";
  cogs_usd: number | null;
  sell_price_usd: number | null;
  margin_usd: number | null;
  cpa_target_usd: number | null;
  cpa_actual_usd: number | null;
  spend_usd: number;
  revenue_usd: number;
  units_sold: number;
  ai_verdict: EcomVerdict | null;
  ai_reason: string | null;
  notes: string | null;
}

export interface WeeklyReview {
  id: string;
  user_id: string;
  week_start: string;
  week_end: string;
  payload: WeeklyAIPayload;
  summary_md: string | null;
  next_week_focus: string | null;
  major_errors: string | null;
}

export interface Decision {
  id: string;
  user_id: string;
  decided_at: string;
  domain:
    | "money"
    | "trading"
    | "ecom"
    | "discipline"
    | "health"
    | "learning"
    | "strategy";
  mode: Mode | null;
  source: "user" | "ai" | "rules" | "hybrid";
  decision: string;
  rationale: string | null;
  outcome: string | null;
  payload: Record<string, unknown> | null;
}

// ---------- AI PAYLOADS ----------
export interface CommanderPayload {
  brutal_diagnosis: string;
  priority_one: string;
  recommended_war_session: {
    category: WarSession["category"];
    mission: string;
    duration_min: number;
    difficulty: number;
    expected_output: string;
  };
  risk_alerts: string[];
  money_status: {
    verdict: "ON_TRACK" | "BEHIND" | "DANGER" | "AHEAD";
    note: string;
    monthly_saving_needed_usd: number;
    months_remaining: number;
  };
  trading_discipline: {
    verdict: "DISCIPLINED" | "DRIFTING" | "TILT" | "INSUFFICIENT_DATA";
    note: string;
    auto_lock_recommended: boolean;
  };
  ecom_decision: { product_name: string | null; verdict: EcomVerdict | null; note: string };
  one_decision_today: string;
  mode: Mode;
  plan_24h: string[];
  plan_7d: string[];
  errors_to_correct: string[];
  focus_main: string;
}

export interface WeeklyAIPayload {
  summary: string;
  major_errors: string[];
  wins: string[];
  next_week_focus: string;
  trading_review: { trades_count: number; pnl_usd: number; discipline_score: number; note: string };
  money_review: { delta_usd: number; on_track: boolean; note: string };
  ecom_review: { active_tests: number; recommended_kills: string[]; recommended_scales: string[] };
  habits_review: { mission_done_rate: number; war_sessions: number; note: string };
  brutal_truth: string;
}

// ---------- SNAPSHOT ----------
// All-in-one user state shipped to the AI engine
export interface UserSnapshot {
  user: User;
  today: string;
  capital: {
    current_usd: number;
    target_usd: number;
    deadline: string;
    months_remaining: number;
    monthly_saving_needed_usd: number;
    last_30d_delta_usd: number;
  };
  daily: {
    today: DailyLog | null;
    last_7d: DailyLog[];
    streak_mission_done: number;
  };
  war: { last_7d: WarSession[]; week_focus_min: number };
  trading: {
    last_30d: Trade[];
    pnl_30d_usd: number;
    win_rate_30d: number;
    rule_respect_rate_30d: number;
    emotional_trade_count_30d: number;
  };
  ecom: { products: EcomProduct[]; net_30d_usd: number };
  decisions: { recent: Decision[] };
}
