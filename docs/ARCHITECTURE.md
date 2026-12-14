# Petalli — Architecture

> Pretty, private and personal <3

This document is the technical foundation for Petalli. It covers the architecture,
folder structure, data model, prediction-engine interface, privacy/security
strategy and roadmap. It is kept up to date at the end of every milestone.

## 0. Product decisions (kick-off, 2026-11-27)

| Topic | Decision |
|---|---|
| Flower scope | **Current cycle only.** Petals = days 1..N of the current cycle, N = predicted length. Past cycles are browsed in Calendar/History. |
| Late period | Extra petals appear in a neutral "waiting" colour, with a calm, non-medical note that cycles vary. |
| Languages | English + Spanish from day one (lightweight in-house i18n). Spanish copy uses **feminine** grammatical forms ("segura", "Bienvenida"). |
| Onboarding | Optional: last period start date, optional rough cycle length, mascot choice. Everything is skippable. |
| Visual style | "Soft aero": pastel botanical, frosted-glass cards, subtle gloss, sky→mint gradient. |
| Week start | Follows the locale, overridable in Settings. |
| Source control | Local git only for now; no remote. |
| Mascot and health (0.4.0) | The garden friend is decorative and never conveys medical information, **with one exception: on the Wellness screen it says general wellness tips**. It never diagnoses, never comments on what a symptom means, and its expression never reacts to symptoms. "When to get help" notes and precautions sit in a plain "Safety" fold at the end of the tip's More, not the friend's voice. The greeting bank keeps the old rule. |

## 1. Architecture overview

```
┌──────────────────────────── Browser / installed PWA ─────────────────────────────┐
│                                                                                   │
│  UI (React + Tailwind + SVG)                                                      │
│   Today/Flower · Calendar · Insights · Settings · Onboarding · DaySheet            │
│        │  reads via live queries          ▲ derived view model                    │
│        ▼                                  │                                       │
│  Repositories (src/db/*)  ───────────►  Prediction engine (src/domain/engine)     │
│   Dexie / IndexedDB                       pure, deterministic TS functions         │
│   dailyLogs · cycleEvents · prefs ·       observations ─► cycles ─► stats ─►       │
│   customSymptoms · modelSnapshots ·       predictions ─► day timeline              │
│   syncMeta                                                                         │
│        │                                                                          │
│        ▼  (Milestone 6, opt-in only)                                              │
│  Sync module: encrypt (Web Crypto AES-GCM) ─► push/pull encrypted records          │
└────────┼──────────────────────────────────────────────────────────────────────────┘
         ▼ HTTPS, only when the user has signed in AND enabled sync
   Supabase (Auth with Google, Postgres + RLS) — stores ciphertext only
```

Key properties:

* **Local-first.** IndexedDB is the source of truth. Every feature except
  sync/backup works offline and with no account.
* **Pure domain core.** `src/domain` has no React and no storage dependencies.
  It is deterministic, so the model can be rebuilt from the observations and
  unit-tested without a browser.
* **Static hosting only.** The build is a static SPA (`dist/`). Netlify gets a
  `netlify.toml` with an SPA redirect; Cloudflare Pages or any other static host
  works with an equivalent `_redirects`/404 fallback. No server functions.
* **Few dependencies.** Runtime: `react`, `react-dom`, `dexie`,
  `dexie-react-hooks`. Routing and i18n are small in-house modules.
  `@supabase/supabase-js` and a PWA plugin are added only in M6/M7.

## 2. Directory structure

```
petalli/
├─ docs/                      ARCHITECTURE.md, SECURITY.md (threat model), milestone notes
├─ public/                    favicon, icons, manifest (M7)
├─ e2e/                       Playwright tests
├─ supabase/migrations/       SQL migrations (M6)
├─ src/
│  ├─ main.tsx                entry
│  ├─ app/                    App shell, router, providers, bottom navigation
│  ├─ components/             design-system primitives (GlassCard, Button, Chip, Sheet…)
│  ├─ features/
│  │  ├─ flower/              Flower SVG component + pure geometry
│  │  ├─ mascot/              mascot registry, SVG characters, animation logic
│  │  ├─ today/               Today screen
│  │  ├─ day/                 Day sheet (daily tracking)
│  │  ├─ calendar/            Calendar / history
│  │  ├─ insights/            Insights
│  │  ├─ settings/            Settings
│  │  ├─ wellness/            Wellness chat: buttons, bubbles, saved tips, lazy content
│  │  ├─ tour/                guided tour: steps, spotlight, narrator, "?" bubble
│  │  └─ onboarding/          First-run flow
│  ├─ domain/
│  │  ├─ dates.ts             timezone-safe ISO-date helpers (YYYY-MM-DD)
│  │  ├─ types.ts             observation & preference types
│  │  ├─ engine/              prediction engine (pure)
│  │  └─ wellness/            tip engine (pure) + content/ (bundled tips database)
│  ├─ db/                     Dexie schema, migrations, repositories
│  ├─ i18n/                   en.ts, es.ts, provider, hook
│  ├─ hooks/                  shared hooks (useToday, useReducedMotion, useCycleModel)
│  ├─ styles/                 Tailwind entry + design tokens
│  └─ test/                   test setup
├─ index.html
├─ netlify.toml
└─ vite.config.ts / vitest config / playwright.config.ts
```

## 3. Data model

### 3.1 Dates

All calendar dates are **local ISO date strings** (`"2026-11-27"`), never `Date`
objects or UTC timestamps. This prevents the classic off-by-one bug when a
timezone or DST changes. Timestamps (`updatedAt`) are epoch ms.

### 3.2 Local schema (Dexie, IndexedDB `floue`, the app's former name, kept for existing data)

```ts
type Flow = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';

interface DailyLog {               // table: dailyLogs, PK: date
  date: IsoDate;
  flow?: Flow;                     // undefined = not recorded (≠ 'none')
  physical?: PhysicalSymptom[];    // cramps, pain, bloating, headache, breastTenderness, acne
  intimate?: IntimateObservation[];// sensitivity, discharge, dryness, other
  mood?: Mood[];                   // happy, calm, sad, anxious, irritable, other
  energy?: 'low' | 'normal' | 'high';
  discharge?: DischargeType;       // optional detail when intimate includes 'discharge'
  bbt?: { value: number; unit: 'C' | 'F' };
  lhTest?: 'negative' | 'positive' | 'invalid';
  medication?: string[];
  sleepHours?: number;
  sexualActivity?: { protected?: boolean };
  customSymptoms?: string[];       // ids from customSymptoms
  notes?: string;
  updatedAt: number;
  rev: number;                     // local revision counter (sync)
}

interface CycleEvent {             // table: cycleEvents, PK: id
  id: string;
  type: 'period_start';            // extensible: 'period_end', 'pregnancy', ...
  date: IsoDate;
  source: 'onboarding' | 'user';   // never 'estimated': estimates live in the model
  updatedAt: number; rev: number;
}

interface CustomSymptom { id: string; label: string; category: string; createdAt: number; archived?: boolean }

interface Preferences {            // table: prefs, PK: 'prefs' (singleton)
  id: 'prefs';
  onboarded: boolean;
  locale: 'en' | 'es';
  weekStart: 'locale' | 'monday' | 'sunday';
  mascot: { kind: MascotKind; tint?: string };
  phaseColors: Record<PhaseKey, string>;
  reducedMotion: 'system' | 'on' | 'off';
  typicalCycleLength?: { min: number; max: number }; // onboarding hint (weak prior)
  updatedAt: number;
}

interface SavedTip {               // table: savedTips, PK: tipId (Dexie v3, 0.4.0)
  tipId: string;                   // only the id: text always comes from the bundled content
  savedAt: number;
  updatedAt: number;               // sync: latest save or unsave wins, per tip
}

interface ModelSnapshot { ... }    // table: modelSnapshots — see §4.4
interface SyncMeta { ... }         // table: syncMeta — M6
```

**Missing ≠ negative.** An absent field means "not recorded". "No flow" is
stored explicitly as `flow: 'none'`, and only that counts as a negative
observation.

**How period starts are found.** A period start is either an explicit
`CycleEvent` (onboarding or "my period started") or a derived one: the first
day with flow `light | medium | heavy` that comes after at least
`MIN_GAP_DAYS` (default 10) days without such flow. Spotting alone never starts
a cycle. Explicit events win over derived ones within ±3 days.

### 3.3 Cloud schema (Supabase, Milestone 6 — draft)

Health data is end-to-end encrypted, so the server stores opaque records:

```sql
create table public.encrypted_records (
  user_id     uuid not null references auth.users(id) on delete cascade,
  record_id   text not null,          -- hashed/opaque id (no dates in clear text)
  kind        text not null,          -- 'daily_log' | 'cycle_event' | 'prefs' | 'custom_symptom' | 'saved_tip' (0003)
  ciphertext  bytea not null,         -- AES-GCM(payload)
  iv          bytea not null,
  key_version int  not null,
  rev         bigint not null,        -- monotonically increasing per user
  deleted     boolean not null default false,  -- tombstone for sync
  updated_at  timestamptz not null default now(),
  primary key (user_id, record_id)
);
create table public.user_keys (       -- wrapped data key, never the raw key
  user_id     uuid primary key references auth.users(id) on delete cascade,
  wrapped_key bytea not null, salt bytea not null, kdf_params jsonb not null,
  created_at  timestamptz not null default now()
);
create table public.sync_metadata (
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null, last_pulled_rev bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, device_id)
);
-- RLS on every table: using (auth.uid() = user_id) with check (auth.uid() = user_id)
```

The spec suggests separate `cycle_events`, `daily_logs`, `model_snapshots` …
tables. Because every payload is encrypted client-side, the server cannot use
per-table columns anyway, and separate tables would leak extra metadata (for
example *how many* daily logs exist per date range). One record table with a
`kind` column keeps the schema minimal. Row dates are never stored in clear
text: `record_id` is an HMAC of the local key.

## 4. Prediction engine

### 4.1 Pipeline (pure functions in `src/domain/engine`)

```
observations (logs + events + prefs hint)
  → detectPeriodStarts()        IsoDate[]
  → buildCycles()               Cycle[] { start, length?, periodLength?, complete }
  → computeStats()              CycleStats
  → ovulationEvidence(cycle)    LH (+1 day) / BBT 3-over-6 (−1 day) per cycle
  → lutealModel + backtest      personal luteal length; walk-forward accuracy
  → predict(stats, …, opts)     Predictions (calendar mode, or evidence mode mid-cycle)
  → buildTimeline(...)          DayInfo[] for the current cycle (flower)
  → buildCalendar(...)          CalendarMap: past cycles + current + 3 forecast cycles
```

### 4.2 Statistics (`CycleStats`)

* `count`, `mean`, `median`, `min`, `max`, `stdDev`
* `weightedMedian`: a rolling, recency-weighted median over the last ≤12
  complete cycles (weight decays by 0.85 per older cycle)
* `trend`: slope in days per cycle over recent cycles (least squares), reported
  only when n ≥ 4
* `periodLength`: median bleeding length of *complete* cycles
* Outlier handling: cycles under 15 or over 90 days are kept as history but
  excluded from the central estimate (likely a missed log). They are flagged,
  never silently deleted.

### 4.3 Predictions and uncertainty

* **Cycle length estimate** = weighted median. With no complete cycles, the
  onboarding hint is used as a weak prior. With no hint either, the
  population-level prior (28 days, wide ±7 uncertainty) applies and is shown as
  **"low confidence"**. This is the only place a typical value appears, and the
  UI always says it is a general estimate.
* **Uncertainty**: half-width = ⌈max(MAD × 1.4826, prior spread ÷ (n+1), 1)⌉
  days, where the prior spread is half the onboarding range (min 2) or 7 for the
  population prior. The next period is always shown as a *range*.
* **Confidence**: `low | medium | high` from n and spread (n<3 or spread>4 → low;
  n≥6 and spread≤2 → high; otherwise medium). Calibration in M5 compares past
  predictions with what actually happened (stored in snapshots).
* **Ovulation window (estimate)**: calendar methods anchor on the *next*
  period, not day 14. The estimated ovulation day = predicted next start − 14
  (clamped to after the estimated period), shown as a window of ±2 days (±3 when
  confidence is low). A positive LH test (M4) shifts
  the estimate to LH+1 and is marked as `confirmed-test` evidence, while the UI
  still says it does not confirm ovulation.
* **Ovulation becomes predictive (M4).** The 14-day luteal value is only the
  starting prior. The engine will learn a *personal luteal length* from cycles
  that have evidence: a positive LH test (ovulation ≈ LH+1) or a sustained BBT
  rise (3-over-6 rule, ovulation ≈ day before the shift). Ovulation estimate =
  next start − personal luteal median, and the window narrows as the evidence
  grows. It is still labelled an estimate and is never presented as confirmed.
* **Fertile window (estimate)**: ovulation estimate −5 … +1. Always labelled as
  an estimate, with a "not contraception" disclaimer.
* **Phases** per day: `menstruation` (observed bleeding or predicted period
  length), `follicular`, `ovulation` (estimated window), `luteal`, `late`
  (past the predicted end, before a new start).

### 4.4 Public interface

```ts
interface EngineInput {
  logs: DailyLog[];
  events: CycleEvent[];
  hint?: { min: number; max: number };
  today: IsoDate;
}
interface CycleModel {
  modelVersion: string;                 // e.g. "1.0.0"
  inputHash: string;                    // hash of normalized inputs → skip recompute
  computedAt: number;
  cycles: Cycle[];
  stats: CycleStats;
  current: CurrentCycle | null;         // start, dayNumber, phase, isLate, daysLate
  predictions: Predictions | null;      // nextStart {date, earliest, latest}, ovulation, fertile, confidence
  timeline: DayInfo[];                  // current cycle days for the flower
}
interface DayInfo {
  date: IsoDate; dayNumber: number;
  phase: PhaseKey;
  source: 'observed' | 'estimated' | 'test';
  isToday: boolean; isFuture: boolean;
}
function runEngine(input: EngineInput): CycleModel;
```

Snapshot (`modelSnapshots` table) = `CycleModel` + `syncRevision` + references
(`logsCount`, `lastLogUpdatedAt`). At startup: load the latest snapshot →
compute `inputHash` → recompute only if the hash or `modelVersion` differ →
persist. Snapshots are a cache, never the source of truth; deleting them is
always safe. A `MIGRATIONS` map keyed by model version handles algorithm
upgrades by recomputing.

## 4b. Wellness tips (0.4.0)

The garden friend gives cycle-aware wellness tips as chat bubbles. Four
buttons (Food, Move, Comfort, Calm), nothing to type.

* **Content** ships with the app in `src/domain/wellness/content/`: `sources`,
  `foods` and `tips` tables with stable ids (never reused; withdrawn tips go
  to `retiredTipIds`), both languages side by side in each tip, and
  `CONTENT_VERSION`. It's loaded with `import()` the first time the screen
  asks for a tip, so it's its own chunk (about 49 kB, 17 kB gzipped),
  precached for offline like every built file. No fetching, no content API.
* **Rules enforced by `content.test.ts`:** both languages, real sources and
  foods, food tips with vegan and vegetarian options and allergens derived
  from the foods table, movement tips with duration, difficulty and when to
  stop, no certainty words, no USDA, NHS, BEDCA or A.D.A.M. pages.
* **Engine** (`src/domain/wellness/pick.ts`, pure and deterministic):
  safety filter first (retired tips, `avoidWhen`), then logged symptoms (100),
  moods (60), energy (40) and the estimated phase (10); fresh tips before
  repeats; a stable hash of tip id + date breaks ties. The context
  (`context.ts`) is today's log, else the two days before. "When to get
  help" notes (`safety.ts`) join a tip only when their trigger was logged;
  they sit with the precautions in a "Safety" fold at the end of the tip's More.
* **Saved tips:** Dexie v3 `savedTips` table, synced as their own encrypted
  kind `saved_tip` (migration `0003`); included in backups.
* **Screen:** the user's own friend, cropped from the bust up (`MascotBust`),
  talks while a tip types out; the chat lives for the session only.

## 4c. Guided tour (0.4.0)

A short tour of where everything is, narrated by the user's own friend
(`MascotBust`, or a small avatar when space is tight).

* **Steps** are data (`src/features/tour/steps.ts`): screen, `data-tour`
  target, optional fallback target and wording, gesture, and a `when`
  condition. Reorder or add stops there; mark new targets with `data-tour`.
* **Spotlight** (`spotlight.ts`): finds the target once the screen has
  rendered (falls back after a moment, or shows no spotlight), scrolls it
  just below the top, and tracks it on resize, scroll and rotation. The
  narrator goes below or above it, never over it.
* **It never changes data**: a full-screen layer swallows taps; swipes are
  off because a dialog is open; screen changes replace the history entry;
  at the end it returns to the starting screen, scroll and focus.
* **When it shows**: `Preferences.tourSeen` (optional field, synced with the
  prefs row, no schema change). Onboarding saves `0` → the tour starts once
  on Today. Absent (had Petalli before, or restored a garden) → a one-time
  "new" toast that waits for other toasts. Finishing, skipping or being
  offered it stores `TOUR_VERSION`. A device joining an existing account
  adopts that account's `tourSeen`, because onboarding saves before sign-in.
  Replay: the "?" bubble beside the title pill on Settings, or Settings ›
  About.

## 5. Privacy and security strategy

Full threat model: [`docs/SECURITY.md`](SECURITY.md). Summary:

* No account, no network calls in private mode. No analytics, no third-party
  scripts, no remote fonts that could identify the user (fonts are self-hosted
  or system fonts).
* Strict CSP via `netlify.toml` headers (`default-src 'self'`;
  `connect-src` adds only the project's Supabase origin).
* **Cloud sync (M6, as built)**: optional and off by default. Google sign-in
  only, by the owner's decision. A random 256-bit data key per account lives
  in the RLS-protected `user_keys` table; records are AES-256-GCM encrypted
  on the device with opaque HMAC ids. **Not end-to-end**: the operator could
  technically read the key. Merge rules: per field for daily logs, latest
  wins for everything else. Code lives in `src/sync/` (crypto, merge, engine,
  Supabase adapter, manager); details in SECURITY.md and MILESTONES.md.
* IndexedDB is **not** encrypted by Petalli at rest in M1–M5. It relies on OS
  disk encryption and the browser profile's isolation. An optional app lock
  (passcode → WebAuthn/PRF where available) is considered for M7 and
  documented as a limitation until then.
* Export (JSON/CSV) and "delete everything" are first-class settings.
* GDPR: health data is a special category (Art. 9). Before a public launch,
  sync needs explicit consent, a DPA with Supabase (EU region) and a privacy
  notice.

## 6. Roadmap

| Milestone | Scope | Status |
|---|---|---|
| M1 Foundation | Vite/React/TS/Tailwind, design tokens, layout + nav, Dexie schema, i18n, onboarding, initial flower, engine v0 (period starts, stats, prediction range), tests | **done** (see MILESTONES.md) |
| M2 Flower experience | Petal interactions, refined phase rendering, all mascots with crawl/hover/sleep, colour customization, calendar month view | **done** |
| M3 Tracking | Full day sheet (all categories), custom symptoms, edit/delete, history review, JSON/CSV export + restore | **done** |
| M4 Prediction engine | Trend, calibration, LH/BBT evidence, **personal luteal length → predictive ovulation**, versioned snapshots + migrations | **done** (see MILESTONES.md) |
| M5 Insights | Stats, cycle-length chart, recurring symptom patterns, prediction accuracy | **done** |
| M6 Cloud | Supabase, Google OAuth, client-side encryption (server-held key, by decision), per-field sync + conflicts, delete cloud data/account | **done** |
| M7 Production | PWA/offline, Netlify, perf, a11y audit, security audit, cross-browser | |

## 7. Milestone 1 implementation tasks

1. Scaffold Vite + React + TS + Tailwind v4 and configure Vitest, RTL and Playwright.
2. Add design tokens (phase colours, glass surfaces, radii, shadows) and base components.
3. Build the app shell: a mobile-first layout, bottom nav (Today · Calendar · Insights · Settings) and a small router.
4. Add the i18n provider with en/es dictionaries and a test that checks key parity.
5. Write the date utilities with tests.
6. Set up the Dexie schema v1 and the repositories (logs, events, prefs), tested against fake-indexeddb.
7. Build engine v0: period-start detection, cycles, stats, next-period range, phase timeline, with tests.
8. Build the onboarding flow (last period date, optional length range, mascot).
9. Build the Flower SVG component (dynamic petals, phase colours, today highlight, estimated vs observed styling).
10. Add a minimal day sheet: flow logging from a petal or "log today", enough for a real cycle to progress.
11. Add `netlify.toml`, the README, and git init.
