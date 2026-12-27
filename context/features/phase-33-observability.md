# Phase W33 — Observability

Find out about a failure in the browser from Sentry instead of from a player, show a real error screen when a page breaks, and see how many people visit. Nothing private leaves the browser.

## Status

Completed

## Goals

Today a crash in the browser shows Next's plain error page and nobody hears about it. An answer that doesn't match the contract is worse: `reportDrift` says nothing at all in production.

**Reports to Sentry**

- **`src/lib/observability/error-report.ts`**, pure and unit tested:
  - turns any thrown value into a safe report (What is sent)
  - decides whether to send it: the same error at most once an hour, and at most 10 reports per page load
- **`src/lib/observability/reporter.ts`:** `reportError(where, error)`. It never throws, never delays the page, and does nothing without a DSN
- **`src/lib/observability/sentry.ts`:** `@sentry/browser` 11.x, downloaded **only when there is a first report**, with every integration and every kind of data collection off
- **Reported:**

| What | Where it is caught |
| --- | --- |
| A page that crashes while rendering | The error screens below |
| An uncaught error or rejected promise in our own code | `src/instrumentation-client.ts` |
| An answer or a duel event that doesn't match the contract | `reportDrift` in `transport.ts`, which also covers the socket |
| A failure of our own that a screen would hide behind "Unexpected client error." | `failureOf` in `use-auth.ts`, and the query and mutation caches in `query-client.ts` |

- **Not reported:**
  - any answer the backend gave on purpose: wrong password, rate limit, not found, not your turn, `server_error` (the backend reports its own)
  - no connection, a timeout, a sleeping server
  - errors with no frame from our own files: browser extensions, "Script error."
  - a page file that no longer exists because a new version was deployed

**Error screens**

- **`src/app/(site)/error.tsx`** keeps the nav, **`src/app/(game)/error.tsx`** keeps the game frame, and **`src/app/global-error.tsx`** covers the rest. All three use one `src/components/shell/ErrorView.tsx`
- **Words:** "Something went wrong" and "It's our fault, not yours." Actions: **Reload** and Home. In a game: "In a duel, reload now: your place is held for a few seconds."
- **Reload loads the page again,** instead of Next's `retry()`: it also fixes a page left open over a deploy, and a duel already resumes after a reload (W31a)
- A preview of the view on `/dev/components`

**Visits**

- **`@vercel/analytics`** in the root layout, on Vercel only: page views, with everything after `?` or `#` removed first. A room code is in the address, and it lets anyone join

**Settings**

- **`NEXT_PUBLIC_SENTRY_DSN`**, optional. Unset: nothing is downloaded or sent
- **`NEXT_PUBLIC_SENTRY_ENVIRONMENT`**, `staging` or `production`. Vercel calls both projects "production", so it has to be told
- `assertDeployEnv` stops a build with a DSN that isn't an `https` address, or a DSN without a valid environment. It names the variable, never its value
- **Release:** the git commit, from Vercel's `VERCEL_GIT_COMMIT_SHA`
- **`productionBrowserSourceMaps: true`** in `next.config.ts`, so Sentry shows our real files and lines (D3)

**Documents**

- `context/docs/hosting.md`: both variables, visits, and "Where to look when something breaks"
- `.env.example`: both names, empty
- `context/theme.md` § System: a "Page crashed" row

## What is sent

Built from an allowlist, like the backend's, so a new Sentry version can't add a field.

| Sent to Sentry | Example |
| --- | --- |
| Error class | `TypeError` |
| Stack: file, function, line, column | `/_next/static/chunks/1a2b.js`, `t`, 1, 4210 |
| Where it was caught | `Page`, `Window`, `Contract`, `Hidden` |
| Page, only if it is one of our routes, else `other` | `/play/duel` |
| For a contract problem: the call and the field names | `POST /solo/sessions/:sessionId/guesses`, `session.round.endsAt` |
| Next's error digest, for a crash on the server | `2338461201` |
| Environment, release, time, the Sentry package's name and version, random event ids | `staging`, `c2e049a` |

**Never sent by us:** the error's own text, email or IP addresses, cookies, tokens, request or answer bodies, address parameters, room codes, user, match or game ids, handles, squad names, guesses, clicks, console lines.

**What any request reveals:** the browser itself tells Sentry its name and version and connects from the player's IP address. We tell Sentry not to use the address (`infer_ip: never`), and the project's "Prevent Storing of IP Addresses" is the second lock.

**Sent to Vercel for visits,** per its documentation: page, the site they came from, rough location (country, region, city), browser, system, device type. No third-party cookies; a visitor is a hash that is dropped after 24 hours. Vercel hosts the site, so it isn't a new company.

## Decisions

Taken as proposed at `/feature load` (2026-12-27): the user loaded the spec with no changes.

- **D1. `@sentry/browser`, not `@sentry/nextjs`.** The Next package adds tracing, server code and build steps, and we use none of them. No Sentry on the web's server either: it only serves pages and passes `/api` on. If that breaks, the browser reports it
- **D2. The error's own text is never sent,** as in the backend's B44. The cost is the same: `TypeError` at a file and line, not the full sentence
- **D3. Source maps are public.** They let Sentry show `use-duel.ts` line 143 instead of one unreadable line. The repo is already public, so they reveal nothing new
  - alternative: upload them privately, which needs one more secret on Vercel
- **D4. No tracking of what players do in a game.** The phase asks for "gameplay analytics events", but Vercel's free plan has no custom events, and every finished game is already in Postgres: solo against duel, results, accuracy, who comes back
  - reading those numbers is a query, like the backend's `draw-rate.sql`. It belongs to the backend and can come later
- **D5. Count visits with Vercel Web Analytics.** Free up to 50,000 page views a month. It answers the one thing the database can't: how many people opened the link and never played
  - alternative: no visitor counting. Then the package and the "Visits" goal are dropped, and the privacy page gets shorter
- **D6. Reports go straight to Sentry.** Ad blockers stop some of them, so a few errors never arrive. Sending them through our own address would avoid that, but our rules allow only the `/api` proxy

## Your part

I give the exact clicks when we get there, one at a time. The DSN is never pasted here or written in a file.

1. **At `/feature load`:** confirm or change D1 to D6. Done
2. **In Sentry, `lineup-web` project:** "Prevent Storing of IP Addresses" on, "Enable JavaScript source fetching" on (it is by default), and new issues emailed to you
3. **On Vercel, both projects:** add the two variables, and switch on Web Analytics (D5)
4. **After the push:** I cause one error on staging, and you read the report in Sentry for anything private

## Out of Scope

- Tracing, session replay, Sentry logging, user feedback forms
- Sentry on the web's server, and any change in the backend
- The privacy page: W33b. It must name Sentry for the web's reports too, and Vercel's visit counting if D5 stays
- A cookie banner: nothing here sets a cookie of ours. W33b's privacy page says what is collected
- Automatic tests on staging: W34

## Notes

- **Scope:** errors in the browser, the screens for them, and visits
- **Depends on:** W35 and B44, both done. **Next:** W33b
- **Constraints:**
  - `coding-standards.md` § Security: no squad, guess or token in a report. Anything in the bundle is public, the DSN included
  - Sentry being slow, blocked or down never affects a player
  - mock mode, local runs and tests send nothing
  - `coding-standards-web.md`: the component template, comments of at most 75 characters
- **Tried before writing** (2026-12-27), without sending anything:
  - `@sentry/browser` 11.29.0 has no known vulnerabilities. The part we need is 21 KB compressed, downloaded only after an error
  - version 11 collects cookies, headers, bodies and address parameters unless told not to
  - with everything switched off it still sends the error's own text, hence the allowlist
- **Known limit:** a report is lost if the connection is gone, or if the Sentry file itself can't be downloaded
- **Verification:**
  1. **Unit:** reports from errors full of planted private text (email, token, guess, player name, room code) hold none of it; the hourly limit and the cap of 10; the routes; every `ApiClient` call leaves ids out of its label; expected answers aren't reported; both variables in `assertDeployEnv`
  2. **Production build against a fake Sentry on this Mac:** one report each for a crashed page, an uncaught error, a wrong answer from the API and a wrong duel event. None for a wrong password, a 404, a 429 or no connection. Every byte that leaves the browser is searched for the planted text
  3. **Same build:** an ordinary visit downloads nothing from Sentry. With the fake Sentry frozen or blocked, the game plays as before
  4. **Error screens** at 320 px and desktop, by keyboard, and Reload in the middle of a duel resumes it
  5. **Source maps** hold no secret, and `PROXY_SECRET` is in none of the published files
  6. **Staging:** one real report, marked `staging` with the right commit, showing our real file names. The user reads it through. A page view arrives without the room code
  7. `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`

**Deviations recorded during implementation:**

- **The duel hint shows only on the duel page,** so it lost its "In a duel": "Reload now: your place in the duel is held for a few seconds."
- **The transport takes the path as a pattern** (`/solo/sessions/:sessionId/side`) and fills in the id itself. A report's label is then the pattern by construction, not a cleaned-up address
- **Duel commands and the connection are covered too:** a bad ack or a bad refusal used to become "Something went wrong" without a word, now each is reported by its event name
- **An answer that isn't JSON is reported with its status** (`not JSON (500)`). That is how a broken `/api` proxy shows up
- **"No frame from our own files" applies to uncaught errors only.** A crashed page is always reported: the player saw the error screen
- **The same bug is one report however it was caught,** so an error seen by two hooks isn't sent twice
- **More files than planned:** `sentry-event.ts` (the allowlist) and `visits.ts` in `src/lib/observability/`, `src/components/providers/VisitCounter.tsx`, and `src/styles/fonts.ts`, because the global error page needs the same fonts as the root layout
- **The limits count per open page:** the once-an-hour rule is kept in memory, so a reload starts it again
- **Found in the review:** in Firefox and Safari an error with a very short text could lose stack lines, or its whole report. Fixed, with a test
- **Vercel refused the source maps at first (403).** Its Protected Source Maps option had to be switched off in both projects
- **Vercel's counter ignores automated browsers,** so on staging the visit check needs a person, not Playwright

**Results on this Mac** (2026-12-27; production build in a copy, a stand-in backend and a fake Sentry):

- One report each for a crashed site page, a crashed layout, a crashed duel page, an uncaught error, a wrong answer, an HTML answer with 500, and a wrong duel event sent twice. None held any planted private text, in the address and headers either
- No report for a 401, 404, 429 or `server_error`, no connection, or an error from outside our files
- An ordinary visit to `/`, `/play`, `/profile` and `/play/duel` downloads nothing from Sentry. Its file is 22 KB compressed
- With Sentry frozen or blocked, the duel goes on. After a crash in a duel, Reload brings the player back into it
- The source maps lead to the real file and line, and `PROXY_SECRET`'s value is in no published file
- Vercel's own script, run locally, sends `/play/duel` for `/play/duel?room=K7QM2X#top`

**Results on staging** (2026-12-27, commit `8f18476`):

- A home page broken on purpose sent one report. It arrived as `staging` with the right commit, and Sentry showed `landing.ts` line 30
- The planted player name, email and room code were not in it. The user read the report in Sentry and found nothing private, and the email came
- A visit to `/?room=K7QM2X` was counted as `/`, without the code
- Both sites: `staging` and `production` are the right way round, and all source maps on the home page open

## History
