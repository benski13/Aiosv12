# Life OS V12 — AI Execution System

> Brutal personal operating system. Next.js 14 + Supabase + OpenAI.
> One operator. Built to push capital from now → $68k by March 2028.

## What this is

A **single-user** dashboard that:
- Runs an **AI Commander** that reads your full state (capital, trades, daily logs, ecom products) and tells you *the one thing to do today*.
- Logs trades with discipline checklist + auto-locks trading when rules are breached (rule respect <70%, emotional trades >3/30d, or 30d drawdown >5%).
- Tracks capital snapshots over time with linear projection vs the 2028 target.
- Runs deep-focus War Sessions with a real countdown timer + scoring.
- Generates a brutal Weekly Review every Sunday.
- Logs every decision (yours, AI's, or rules-engine).

Stack:
- **Next.js 14** App Router · TypeScript · Tailwind
- **Supabase** Postgres (8 tables, schema in `supabase/schema.sql`)
- **OpenAI** `gpt-4o-mini` by default (configurable)
- **Geist** font (via `geist` package)

## 5-minute setup

### 1. Install
```bash
npm install
```

### 2. Set up Supabase
1. Create a free project at <https://supabase.com>.
2. Open the **SQL Editor** in your Supabase dashboard.
3. Paste the entire contents of `supabase/schema.sql` and run.
   - This creates all 8 tables + seeds a mock user with id `00000000-0000-0000-0000-000000000001`.
4. From **Settings → API**, copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY` *(server-side only)*

### 3. Get an OpenAI key
1. Create one at <https://platform.openai.com/api-keys>.
2. Set a $5–10 hard budget cap on the org (Billing → Limits) — `gpt-4o-mini` is cheap but caps protect you.

### 4. Configure `.env.local`
```bash
cp .env.local.example .env.local
# then edit .env.local with your real keys
```

> ⚠ **Why it's safe to "hardcode" your key here:**
> `.env.local` is loaded server-side only and is git-ignored. The OpenAI client lives inside Next.js API routes (`app/api/ai/*`), which run on the server. Your key is **never** sent to the browser. This is the standard production pattern.

### 5. Run
```bash
npm run dev
```
Open <http://localhost:3000>. You'll be redirected to `/dashboard`.

### 6. First moves (in this order)
1. **Settings** → set your `Starting capital`, `Capital target`, `Deadline`, `Timezone`.
2. **Money** → save your first capital snapshot.
3. **Daily** → log today (energy, focus, mission done?).
4. **Trading** → log any open/closed trades from the last 30 days.
5. **Dashboard** → hit **⚡ Generate AI Analysis**. Read the brutal diagnosis.

## Architecture

```
lifeos-v12/
├── app/
│   ├── (app)/                  # Authenticated app shell with nav
│   │   ├── dashboard/          # AI Commander + KPIs
│   │   ├── war/                # Deep focus sessions + timer
│   │   ├── money/              # Capital tracker
│   │   ├── trading/            # Trade journal + auto-lock
│   │   ├── ecom/               # Product KILL/TEST/SCALE
│   │   ├── daily/              # Daily log
│   │   ├── weekly/             # Weekly AI review
│   │   └── settings/           # User profile
│   └── api/
│       ├── ai/analyze/         # POST → AI Commander; GET → cached
│       ├── ai/weekly/          # POST → Weekly review
│       ├── decision/           # POST/GET decisions
│       └── data/snapshot/      # GET full user snapshot
├── lib/
│   ├── ai/
│   │   ├── engine.ts           # OpenAI adapter
│   │   ├── prompts.ts          # System prompts
│   │   └── decision-engine.ts  # Local rules (cheap, deterministic)
│   ├── store/snapshot.ts       # Aggregates user state
│   ├── supabase/{client,server}.ts
│   ├── types.ts                # All domain types
│   └── utils.ts
├── components/
│   ├── ai/                     # AI Commander, Weekly Review
│   ├── ui/                     # Card, KPI, Badge
│   ├── shell/                  # Nav
│   ├── war/, money/, trading/, ecom/, daily/, settings/
└── supabase/schema.sql
```

## How the AI Commander works

```
User snapshot (DB)  →  Local rules engine  ────┐
                                                ├──→  OpenAI gpt-4o-mini
                                                │     (JSON mode)
                                                ↓
                                          CommanderPayload
                                                ↓
                                    UI renders mode + plan
                                                ↓
                              Cached in `ai_analyses` table
```

**Safety override**: if `decision-engine.ts` flags a trading lockdown (rule respect <70%, etc.), the API route forces `mode = TRADING_LOCKDOWN` regardless of what the AI returns. Discipline rules trump AI suggestions.

## Cost model

- `gpt-4o-mini` typical Commander call: ~3-5k input + ~800 output tokens ≈ **$0.001 – $0.003** per analysis.
- Run it once per morning + once per Sunday review = **<$1/month** at typical usage.
- Set a hard cap in OpenAI billing for safety.

## Roadmap (V12.1 +)

The build is intentionally V12.0 — testable today. Don't add features until you've used it for a week. Then in priority order:
1. Supabase Auth + RLS (multi-device).
2. Backtest tracker (table + charts).
3. Prop firm tracker (account state, drawdown rules).
4. PWA install + offline-first (cache snapshot in IDB).
5. Charts on Money + Trading (recharts).
6. Decision Log dedicated page.

## Troubleshooting

**"User not found" / snapshot error**
→ The schema seed didn't run. Re-run `supabase/schema.sql` from the SQL Editor.

**"OPENAI_API_KEY is missing"**
→ `.env.local` doesn't exist or wasn't loaded. Restart `npm run dev` after editing.

**RLS blocks writes**
→ Schema disables RLS by default for single-user mode. If you enabled it, either disable it on those tables or wire up Supabase Auth and add policies (template in the SQL file).

**iPad usage**
→ Run on a Mac with `npm run dev`, then access on iPad via your local IP (`http://192.168.x.x:3000`). For real mobile access, deploy to Vercel.

## Deploy to Vercel (optional)

1. Push to GitHub.
2. Import project in Vercel.
3. Add the same env vars from `.env.local` in Vercel project settings.
4. Deploy.

The OpenAI key stays server-side. Your phone/iPad gets a clean PWA-ready URL.

---

Built for one operator. No bullshit. Ship, log, iterate.
