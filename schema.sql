-- ============================================================================
-- LIFE OS V12 — Supabase Schema
-- Run this entire file in Supabase SQL Editor.
-- Single-user friendly today, multi-tenant ready (everything keyed by user_id).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- USERS  (mirrors auth.users when you wire Supabase Auth; standalone for now)
-- ----------------------------------------------------------------------------
create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique,
  display_name  text,
  capital_target_usd  numeric(14,2) default 68000,
  capital_deadline    date          default '2028-03-01',
  starting_capital    numeric(14,2) default 0,
  timezone      text default 'Europe/Paris',
  created_at    timestamptz default now()
);

-- Seed the mock user used by NEXT_PUBLIC_MOCK_USER_ID
insert into public.users (id, display_name)
values ('00000000-0000-0000-0000-000000000001', 'Operator')
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- DAILY LOGS  (one per day per user)
-- ----------------------------------------------------------------------------
create table if not exists public.daily_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  log_date      date not null,
  energy        smallint check (energy between 0 and 10),
  focus         smallint check (focus between 0 and 10),
  sleep_hours   numeric(3,1),
  mission_done  boolean default false,
  actions_done  smallint default 0,
  notes         text,
  xp_earned     int default 0,
  verdict       text, -- e.g. "EXECUTED", "DRIFT", "ZERO"
  created_at    timestamptz default now(),
  unique (user_id, log_date)
);
create index if not exists daily_logs_user_date_idx on public.daily_logs(user_id, log_date desc);

-- ----------------------------------------------------------------------------
-- WAR SESSIONS  (deep focus blocks)
-- ----------------------------------------------------------------------------
create table if not exists public.war_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users(id) on delete cascade,
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  category        text not null check (category in ('trading','ecom','learning','admin','build','other')),
  mission         text not null,
  difficulty      smallint check (difficulty between 1 and 5),
  duration_target_min  int not null,
  duration_actual_min  int,
  expected_output text,
  completed       boolean default false,
  quality_score   smallint check (quality_score between 0 and 10),
  focus_score     smallint check (focus_score between 0 and 10),
  distractions    smallint default 0,
  xp_earned       int default 0,
  notes           text
);
create index if not exists war_user_started_idx on public.war_sessions(user_id, started_at desc);

-- ----------------------------------------------------------------------------
-- TRADES
-- ----------------------------------------------------------------------------
create table if not exists public.trades (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users(id) on delete cascade,
  trade_date      timestamptz not null default now(),
  symbol          text not null,
  side            text not null check (side in ('long','short')),
  entry           numeric(14,5),
  exit            numeric(14,5),
  size            numeric(14,5),
  pnl_usd         numeric(14,2),
  rr_planned      numeric(5,2),
  rr_realized     numeric(5,2),
  setup           text,
  rule_respected  boolean,
  emotional_trade boolean default false,
  quality         char(1) check (quality in ('A','B','C','F')),
  checklist_score smallint, -- 0..n items ticked
  notes           text,
  created_at      timestamptz default now()
);
create index if not exists trades_user_date_idx on public.trades(user_id, trade_date desc);

-- ----------------------------------------------------------------------------
-- MONEY SNAPSHOTS  (capital over time)
-- ----------------------------------------------------------------------------
create table if not exists public.money_snapshots (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  snapshot_date date not null,
  total_usd     numeric(14,2) not null,
  source_breakdown jsonb, -- {bank: 1200, broker: 4500, ecom_cash: 800, ...}
  monthly_saving_usd numeric(14,2),
  notes         text,
  created_at    timestamptz default now(),
  unique (user_id, snapshot_date)
);
create index if not exists money_user_date_idx on public.money_snapshots(user_id, snapshot_date desc);

-- ----------------------------------------------------------------------------
-- ECOM PRODUCTS
-- ----------------------------------------------------------------------------
create table if not exists public.ecom_products (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users(id) on delete cascade,
  name            text not null,
  status          text not null check (status in ('idea','testing','scaling','killed','paused')) default 'idea',
  cogs_usd        numeric(10,2),
  sell_price_usd  numeric(10,2),
  margin_usd      numeric(10,2),
  cpa_target_usd  numeric(10,2),
  cpa_actual_usd  numeric(10,2),
  spend_usd       numeric(12,2) default 0,
  revenue_usd     numeric(12,2) default 0,
  units_sold      int default 0,
  ai_verdict      text check (ai_verdict in ('KILL','TEST','SCALE','IMPROVE',null)),
  ai_reason       text,
  notes           text,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);
create index if not exists ecom_user_status_idx on public.ecom_products(user_id, status);

-- ----------------------------------------------------------------------------
-- WEEKLY REVIEWS  (AI-generated reports archived here)
-- ----------------------------------------------------------------------------
create table if not exists public.weekly_reviews (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  week_start    date not null,
  week_end      date not null,
  payload       jsonb not null, -- structured AI output
  summary_md    text,           -- markdown summary for quick read
  next_week_focus text,
  major_errors  text,
  created_at    timestamptz default now(),
  unique (user_id, week_start)
);

-- ----------------------------------------------------------------------------
-- DECISIONS  (decision log + AI engine outputs)
-- ----------------------------------------------------------------------------
create table if not exists public.decisions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  decided_at    timestamptz not null default now(),
  domain        text not null check (domain in ('money','trading','ecom','discipline','health','learning','strategy')),
  mode          text check (mode in ('ATTACK','RECOVERY','MONEY_MODE','TRADING_LOCKDOWN','ECOM_PUSH',null)),
  source        text not null check (source in ('user','ai','rules','hybrid')) default 'user',
  decision      text not null,
  rationale     text,
  outcome       text, -- filled later: WIN / LOSS / NEUTRAL / TBD
  payload       jsonb
);
create index if not exists decisions_user_idx on public.decisions(user_id, decided_at desc);

-- ----------------------------------------------------------------------------
-- AI ANALYSES  (cache of latest AI Commander outputs)
-- ----------------------------------------------------------------------------
create table if not exists public.ai_analyses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users(id) on delete cascade,
  kind        text not null check (kind in ('commander','weekly','decision')),
  payload     jsonb not null,
  raw_text    text,
  tokens_used int,
  created_at  timestamptz default now()
);
create index if not exists ai_user_kind_idx on public.ai_analyses(user_id, kind, created_at desc);

-- ============================================================================
-- ROW LEVEL SECURITY — disabled by default in single-user mode.
-- When you wire Supabase Auth, enable RLS and add policies like:
--
--   alter table public.daily_logs enable row level security;
--   create policy "own rows" on public.daily_logs
--     for all using (auth.uid() = user_id)
--     with check (auth.uid() = user_id);
-- ============================================================================
