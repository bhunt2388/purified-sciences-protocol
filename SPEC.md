# Purified Sciences Protocol — Full Build Spec

## What It Is
A free research compound tracking app. Users build custom protocols, log doses, get AI assistance, track inventory, and receive reorder prompts. Standalone product separate from Axis Chems. Primary business model: data capture, reorder funneling to Axis Chems, and competitor ad slots in the Shop.

## Stack
- Frontend: React (Vite) — deployed on Vercel
- Backend: Node.js + Express — deployed on Fly.io
- Database + Auth: Supabase (separate project from OXO)
- AI Assistant: OpenAI GPT-4o
- Push/Email notifications: Resend
- Analytics: PostHog (free tier — full event tracking)

## Brand
- Name: Purified Sciences Protocol
- Short: PSP or Protocol
- Colors: Dark navy #060F1A, Electric blue #027fff, Aqua #00E7C3, White #E6EDF3
- Separate from Axis Chems. Axis Chems is a shop destination inside the app, not the brand.

---

## USER FLOW

### 1. ONBOARDING (first time only)
- Sign up: email + password (Supabase Auth)
- Step 1: Basic info — age range, gender, experience level (beginner / intermediate / advanced)
- Step 2: Primary goals (multi-select): recovery, performance, weight loss, longevity, hormone optimization, anti-aging, other
- Step 3: Choose AI mode:
  - Option A: "Research Mode" — AI suggestions based on published research and study data
  - Option B: "Community Mode" — AI suggestions based on what users with similar goals and profiles are running (anonymized aggregate data)
  - User can switch this anytime in settings
- Step 4: Build first protocol OR skip to dashboard

### 2. PROTOCOL BUILDER
- Add compounds: search from compound database (BPC-157, TB-500, Ipamorelin, CJC-1295, Sermorelin, Semaglutide, Tirzepatide, PT-141, GHK-Cu, SS-31, NAD+, etc.)
- For each compound set: dose amount + unit (mcg/mg/IU), frequency (1x daily / 2x daily / EOD / weekly / etc.), route (SubQ / IM / oral / nasal), cycle length (weeks)
- Name the protocol (e.g. "Recovery Stack Q1")
- Multiple protocols allowed — one active at a time
- AI assistant available inside builder: "What dose of BPC-157 do people commonly use for joint recovery?" pulls from research DB (Option A) or community aggregate (Option B)

### 3. TODAY SCREEN (home)
- Next dose due — compound, dose, time
- LOG NOW button — tap, confirm, logged
- Daily schedule — all doses for today, check off as logged
- Streak counter — consecutive days with 100% adherence
- Adherence % — this week
- AI insight card — rotating tip based on user's current stack

### 4. DOSE LOGGING
- Tap to log — modal confirms compound + dose
- Optional: log notes (how you felt, site rotation, etc.)
- Missed dose tracking — if unlogged by end of day, marked missed
- All logs stored in DB with timestamp

### 5. AI ASSISTANT (dedicated tab)
- Chat interface
- Two modes clearly labeled — Research Mode / Community Mode — toggle at top
- Research Mode: queries OpenAI with a curated system prompt built from published peptide research. Suggests protocols based on goals, flags interactions, explains mechanisms. Always adds "for research purposes only" disclaimer.
- Community Mode: same as Research Mode PLUS context injected from anonymized aggregate user data — "users with similar goals running this stack reported X average cycle length, Y common stack partners"
- All conversations logged (for data and model improvement)

### 6. CALCULATOR (same as v1)
- Reconstitution calculator
- Vial mg + BAC water volume + desired dose = mL to draw + syringe units
- Presets for all common compounds
- History of last 5 calculations

### 7. INSIGHTS
- Weekly adherence ring + bar chart
- Per-compound adherence bars
- Streak history
- Total doses logged (all time)
- Cycle completion rate

### 8. INVENTORY + REORDER ENGINE (the money maker)
- User inputs: what they have in stock per compound, vial count or mg remaining
- System calculates: based on protocol dose frequency, days until they run out
- Alert triggers:
  - 14 days out: in-app notification + email — "You have ~14 days of BPC-157 remaining"
  - 7 days out: push + email — "Running low — reorder now"
  - 0 days out: "Out of stock" badge on today screen
- Each reorder alert shows:
  1. Axis Chems (always first, always highlighted)
  2. Two competitor slots (rotating, eventually paid placements)
  - All links tracked (click events sent to PostHog)

### 9. SHOP TAB
- Axis Chems cards: top of page, highlighted, "Preferred Partner"
- Competitor section: "Other Sources" — 2-3 rotating cards
- Each card: compound name, price point, link out
- All clicks tracked with PostHog events: shop_click {compound, vendor, user_id}
- Eventually: competitor brands pay for placement

### 10. SETTINGS
- Switch AI mode (Research / Community)
- Notification preferences
- Account info
- Privacy: toggle data sharing for Community Mode
- Export my data (GDPR-friendly)

---

## DATA MODEL (Supabase)

### users
id, email, created_at, age_range, gender, experience_level, goals (JSON array), ai_mode (research/community), data_sharing_consent (bool)

### protocols
id, user_id, name, created_at, is_active, cycle_length_weeks, start_date, end_date

### protocol_compounds
id, protocol_id, compound_name, dose_amount, dose_unit, frequency, route, times_per_day, days_of_week

### dose_logs
id, user_id, protocol_compound_id, compound_name, dose_amount, dose_unit, logged_at, status (logged/missed), notes

### inventory
id, user_id, compound_name, quantity_remaining, quantity_unit, vial_count, last_updated, reorder_threshold_days

### ai_conversations
id, user_id, mode (research/community), messages (JSON), created_at

### reorder_events
id, user_id, compound_name, trigger_type (14day/7day/0day), vendor_shown (JSON), clicked_vendor, created_at

### shop_clicks
id, user_id (nullable for anonymous), compound_name, vendor_name, vendor_url, clicked_at

---

## ADMIN / ANALYTICS DASHBOARD (internal only)
- Total users, DAU/WAU/MAU
- Most popular compounds (aggregate)
- Most popular stacks (compound combinations)
- Average cycle lengths per compound
- Reorder alert click-through rates per vendor
- AI conversation topics (keyword clustering)
- Cohort retention: D1, D7, D30

---

## COMPOUND DATABASE (seed data)
BPC-157, TB-500, Ipamorelin, CJC-1295 (no DAC), CJC-1295 (with DAC), GHRP-2, GHRP-6, Sermorelin, GHK-Cu, SS-31, PT-141, Tesamorelin, Hexarelin, AOD-9604, Semaglutide, Tirzepatide, Retatrutide, NAD+, Epithalon, Selank, Semax, Thymosin Alpha-1, Thymulin, LL-37, 5-Amino-1MQ, Methylene Blue, Rapamycin

Each compound has: name, aliases, common dose ranges, common frequencies, common routes, research summary (2-3 sentences), common stacks

---

## FILE STRUCTURE
```
purified-sciences-protocol/
  client/ (React + Vite)
    src/
      components/
        Layout.jsx         — phone shell, nav
        Today.jsx          — home screen
        ProtocolBuilder.jsx
        DoseLogger.jsx
        AIAssistant.jsx
        Calculator.jsx
        Insights.jsx
        Inventory.jsx
        Shop.jsx
        Settings.jsx
        Onboarding.jsx
        Auth.jsx
      lib/
        supabase.js
        openai.js
        posthog.js
      App.jsx
      main.jsx
    index.html
    vite.config.js
  server/ (Express)
    index.js
    routes/
      ai.js              — OpenAI proxy (keeps API key server-side)
      compounds.js       — compound search + data
      analytics.js       — PostHog server events
    lib/
      openai.js
      compoundDB.js      — compound data + research summaries
      communityData.js   — aggregate query functions
  supabase/
    migrations/
      001_schema.sql
  vercel.json            — frontend deploy config
  fly.toml               — backend deploy config
  .env.example
```

---

## BUILD ORDER
1. Supabase schema + auth
2. React shell — phone UI, nav, routing
3. Auth screens — signup, login, onboarding
4. Protocol builder
5. Today screen + dose logging
6. Calculator (port from v1)
7. AI assistant — Research Mode first
8. Inventory + reorder alerts
9. Shop tab + click tracking
10. Insights screen
11. Community Mode AI (needs enough users to seed aggregate data)
12. Admin dashboard
13. Deploy: Vercel (frontend) + Fly.io (backend)

---

## ENVIRONMENT VARIABLES
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
OPENAI_API_KEY
POSTHOG_API_KEY
RESEND_API_KEY
PORT=3001
