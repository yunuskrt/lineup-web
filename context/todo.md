# Lineup — Build Phases

Three repositories, built in order: **web → backend → mobile.**

Phase IDs are prefixed by repo (`W`, `B`, `M`). Line order is build order within a part; the current phase is the first `- [ ]` line in the file. When a repo is created, copy its part into that repo's own `context/todo.md`.

Workflow per phase: `/todo spec` → `/feature load <spec>` → `/feature start` → `/feature test` → `/feature complete`.

This todo file is for developer-side use. It is also only generated for the web application.

**Cross-repo dependencies** are marked `→ needs <ID>`. Phases W01–W26 have none: the entire web app is built against a mock API adapter before the backend exists. W27 onward is the wiring, and cannot start until the named backend phases are done.

**Real data is done:** `lineup-scraper` built B15–B22 and loads its output into Neon. The live backend order is in `lineup-backend/context/todo.md`; Part 2 below is a copy.

---

## Part 1 — Web (Next.js)

- [x] **Phase W01 — Repo & Scaffold**: Next.js App Router, strict TS, eslint and prettier, `@/` alias.
- [x] **Phase W02 — Tokens & Types**: Local tokens file from `theme.md`, plus base domain types and schemas.
- [x] **Phase W03 — Theme Setup**: Tailwind v4 `@theme` fed from tokens, dark-mode-first globals.
- [x] **Phase W04 — Theme Preview Route**: Internal `/dev/theme` rendering palette, type scale and spacing.
- [x] **Phase W05 — API Client Interface**: Typed contract for auth, solo, duel and profile, no implementation.
- [x] **Phase W06 — Mock API Adapter**: In-memory implementation of that interface, selected by env flag.
- [x] **Phase W07 — Mock Fixtures**: Hand-built matches, starting XIs, players and alias sets.
- [x] **Phase W08 — App Shell & Layout**: Nav and footer per route; game routes carry no chrome, quit chip only.
- [x] **Phase W09 — Pitch & Squad Grid**: CSS/SVG pitch with 11 outlined slots in formation, no raster assets.
- [x] **Phase W10 — Countdown Ring**: 64px tabular numeral, linear sweep, three-stage colour escalation.
- [x] **Phase W11 — Lives & Turn Indicator**: Three-pip lives display and the amber/blue turn indicator pair.
- [x] **Phase W12 — Reveal Card**: Found-player card with turf flash and a 320ms spring settle.
- [x] **Phase W13 — Guess Input**: Live, pending, locked and shake states with an inline spinner.
- [x] **Phase W14 — Feedback Channels**: Already-found grid pulse vs not-in-XI input shake, each with a toast.
- [x] **Phase W15 — Skeletons & Overlays**: Shape-matched skeletons and the dim-the-canvas gate overlay.
- [x] **Phase W16 — Game Canvas Shell**: Composes grid, ring, lives and input with a `?state=` dev override.
- [x] **Phase W17 — Home Page**: `/` statement fold, Play CTA, sign-in entry and a closing line.
- [x] **Phase W18 — Auth Screens**: Sign in, sign up and continue-as-guest against the mock adapter.
- [x] **Phase W19 — Mode & Filter Screen**: `/play` diptych with competition, club and era filter controls.
- [x] **Phase W20 — Solo Loop (Mock)**: `/play/solo` full 15s loop, lives and reveals off the mock adapter.
- [x] **Phase W21 — Run Summary**: Named vs missed, accuracy, streak, perfect clear and run-over states.
- [x] **Phase W22 — Duel Lobby (Mock)**: Searching, opponent found, filter submit and coin-flip reveal.
- [x] **Phase W23 — Duel Loop (Mock)**: Alternating rounds, shared found-pool and terminal states, faked.
- [x] **Phase W24 — Profile Screen (Mock)**: History, win/loss/draw, accuracy and favourite-club stats.
- [x] **Phase W25 — System States**: Protocol refused, empty filter pool, rate limited and connection lost.
- [x] **Phase W26 — Motion & A11y Pass**: Per-component reduced motion, focus order and contrast checks.
- [x] **Phase W27 — Real API Client**: Point the client at NestJS; env config and credentialed requests. → needs B14
- [x] **Phase W28 — Auth Wiring**: Real Better Auth session, guest identity and the upgrade flow. → needs B13
- [x] **Phase W29 — Solo Wiring**: Solo loop on real endpoints; the squad never reaches the browser. → needs B33
- [x] **Phase W32 — Profile Wiring**: Real history and stats with guest-to-account upgrade preserved. → needs B34
- [x] **Phase W30 — Socket Client**: Real Socket.IO connection, protocol version and reconnect handling. → needs B36
- [x] **Phase W31 — Duel Wiring**: Browser vs browser duel, end to end on real server events. → needs B41
- [x] **Phase W35 — Deployment**: Vercel without a custom domain: `/api` rewrite to the backend, a separate socket URL, and a production build that refuses mock mode. → needs B45
- [ ] **Phase W33 — Observability**: Sentry, error boundaries and gameplay analytics events.
- [ ] **Phase W33b — Launch Basics**: Account deletion screen, privacy page, credits, favicon and link preview image. → needs B44b
- [ ] **Phase W34 — E2E Suite**: Playwright flows on staging, including a two-browser-context duel. → needs B45, W35

---

## Part 2 — Backend (NestJS) **All Disabled To Modify**

Copied from `lineup-backend/context/todo.md` on 2026-12-26. That file is the live one.

- [x] **Phase B01 — Repo & Scaffold**: NestJS, strict TS, eslint and prettier, `bodyParser: false` at bootstrap.
- [x] **Phase B02 — Config Module**: Zod-validated environment schema parsed at boot, failing fast on gaps.
- [x] **Phase B03 — Contract & OpenAPI**: Zod schema conventions, `PROTOCOL_VERSION`, Swagger doc at a fixed path.
- [x] **Phase B04 — Prisma & Neon**: Prisma 7 with the Neon adapter, `PrismaService`, migration workflow.
- [x] **Phase B05 — Club & Competition Schema**: competitions, seasons, clubs and club_aliases with migration.
- [x] **Phase B06 — Player & Alias Schema**: players and player_aliases, plus `pg_trgm` and `unaccent`.
- [x] **Phase B07 — Match & Lineup Schema**: matches, match_teams, match_events and lineups with migration.
- [x] **Phase B08 — Scoring & Session Schema**: memorability_scores, game_sessions, game_rounds, guesses, stats.
- [x] **Phase B09 — Seed Script**: Idempotent seed loading the web mock fixtures into a Neon dev branch.
- [x] **Phase B10 — Auth Module**: Better Auth in NestJS with email/password sign-up and sign-in.
- [x] **Phase B11 — Guest & Linking**: Anonymous plugin, guest-to-account linking, email verification.
- [x] **Phase B12 — Guards & JWT**: Route guards, session resolution and JWT issuance for the gateway.
- [x] **Phase B13 — CORS & Cookies**: Credentialed CORS, parent-domain cookie scope, bearer for mobile.
- [x] **Phase B14 — Users Module**: Profile, stats and guest-upgrade endpoints over the users schema.
- [x] **Phase B25 — Match Selector**: Stratified sampling across league, era and club for filtered retrieval.
- [x] **Phase B25b — Catalog Endpoint**: Filter options (competitions, clubs, era range) from the pool.
- [x] **Phase B27 — Name Normalization**: Unicode pipeline in `game/` with Turkish and diacritic handling.
- [x] **Phase B28 — Alias Matching**: Exact and fuzzy resolution with a tuned threshold, fully unit tested.
- [x] **Phase B29 — Squad Collision Rules**: Resolve ambiguous bare surnames within the current XI only.
- [x] **Phase B30 — Rules Engine**: Lives, turn order and round resolution state machine, pure and tested.
- [x] **Phase B31 — Server Timer Model**: Server-owned 15s rounds with timestamps and a fixed grace window.
- [x] **Phase B32 — Team Side Selection**: Server-weighted home/away pick by guessability and star power.
- [x] **Phase B33 — Solo Endpoints**: Start, guess and end-run REST endpoints validating server-side only.
- [x] **Phase B34 — Solo Persistence**: Persist sessions, rounds, guesses and the derived per-user stats.
- [x] **Phase B35 — REST Rate Limiting**: Throttler on guess and auth routes with an explained lockout.
- [x] **Phase B36 — Socket Gateway**: Socket.IO gateway with a JWT handshake and protocol version gate.
- [x] **Phase B37 — FIFO Matchmaking**: In-memory queue pairing the first two waiting clients into a room.
- [x] **Phase B38 — Duel Orchestration**: Filter coin flip, squad resolution and the alternating round loop.
- [x] **Phase B39 — Duel Events**: Typed emit and ack payloads for every state the duel screen can be in.
- [x] **Phase B40 — Disconnect Handling**: 20s reconnect window, running clock, forfeit and result routing.
- [x] **Phase B41 — Duel Persistence**: Write duel sessions, rounds, guesses and results from the gateway.
- [x] **Phase B42 — Socket Rate Limiting**: Per-connection guess throttling outside the HTTP pipeline.
- [x] **Phase B43 — Duel Integration Harness**: Two simulated clients covering win, loss, draw and forfeit.
- [x] **Phase B15 — Ingestion Harness**: Built in the scraper repo as S06.
- [x] **Phase B16 — Match Metadata Ingest**: Built in the scraper repo as S07.
- [x] **Phase B17 — Entity Resolution**: Built in the scraper repo as S08 (clubs, matches, players) and S12 (aliases).
- [x] **Phase B19 — Memorability Engine**: Built in the scraper repo as S10.
- [x] **Phase B20 — Lineup Ingest**: Built in the scraper repo as S11.
- [x] **Phase B21 — Guessability Gate**: Built in the scraper repo as S13.
- [x] **Phase B22 — Pool QA Report**: Built in the scraper repo, inside the S19 dashboard.
- [x] **Phase B26 — Indexes & Performance**: Measure the pool query, which reloads every match per solo start, on real data; cache or index it.
- [x] **Phase B44 — Observability**: Sentry, structured logs, health checks and draw-rate instrumentation.
- [ ] **Phase B44b — Account Basics**: Account deletion. Password reset waits for a custom domain (Deferred).
- [x] **Phase B45 — Deployment**: No custom domain: `COOKIE_DOMAIN` unset, `WEB_APP_URL` on Vercel, real client IPs behind the web proxy. Email off without a key: `RESEND_API_KEY` optional in production, `MAIL_FROM` required only with it, and a no-op mailer that logs no address or link. Host with `migrate deploy` before start, staging env, `production` data load with its own public `images` bucket and `ASSET_BASE_URL` pointing at it (real crests, photos and logos shown), unsaved games flushed on shutdown.
- [ ] **Phase B46 — Redis Swap**: Move queue, sessions and rate limits to Upstash behind the same interfaces. Optional: only for a second instance.

---

## Prerequisite

- [x] **Phase P01 — Data Provider Trial**: Done in the scraper repo as S02. The 2000–01 to 2025–26 range holds.

---

## Dropped

- **B18 Cultural Footprint Signal** (2026-10-27, scraper S09): Wikipedia isn't part of the pipeline; scores come from match data.

---

## Deferred

Not phases yet — promoted into a part above only when scoped.

- Custom domain and password reset (user, 2026-12-26: launch without a domain): new web and API addresses, password reset screens. The move signs everyone out once, and guests lose their history
- Monetization: Pro subscription, RevenueCat entitlements
- Compliance: minors and COPPA decision
- Leaderboards, friend invites and private lobbies, ranked ELO, daily challenge, achievements
- Pro solo features: exact match selection, archive browse, practice mode, full post-game review
- Social sharing, push notifications, spectating
