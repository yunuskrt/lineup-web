# Phase W34a — E2E Base, Accounts and Solo

## Status

Completed

## Goals

`npm run e2e` plays the real app on staging in a robot browser: visiting, signing up, a solo run, deleting the account. It can't be pointed at production, and it leaves no player behind.

**Setup**

- **`@playwright/test` 1.66.x** as a dev dependency, and `"e2e": "playwright test"` in `package.json`
- **`playwright.config.ts`:** tests in `e2e/`, files named `*.spec.ts`
  - `wake`, a setup project that runs first: asks `/api/health` until the server answers, for up to 90 s
  - `desktop`: Chromium, every test
  - `phone`: WebKit as an iPhone, only the tests tagged `@phone`. Safari is the strictest about cookies
  - 2 workers. One retry, with a trace. A test that needed its retry is reported as flaky, not as passed
- **`e2e/support/target.ts`:** the address under test, `E2E_URL` or staging by default. **An allow-list:** staging and `localhost` only. Anything else stops the run before a browser opens
- **`e2e/support/target.test.ts`:** a Vitest test of that list, so `npm test` guards it. `vitest.config.mts` also includes `e2e/**/*.test.ts`
- **`tsconfig.json`:** `@/e2e/*` points to `./e2e/*`, so helpers keep the `@/` rule
- **`.gitignore`:** `test-results/` and `playwright-report/`

**Helpers in `e2e/support/`**

- **`api.ts`:** calls `/api` with the page's own cookies, and reads every answer with the schemas in `src/lib/api/schemas/`. A changed contract fails here, by name
- **`test.ts`:** Playwright's `test`, extended
  - `guest`: a page with a fresh guest. Afterwards the player is deleted, also when the test failed
  - `account`: the same with an account. Handle, email (`…@example.com`) and password are random and made per test
  - a test fails on an uncaught page error, or on an answer of 500 or above
- **`squad.ts`:** learns a real XI at run time (§ How a test knows the answers)
- **`game.ts`:** what a player does: guess, read the lives, wait for the clock

**Tests**

| File | What it proves |
| --- | --- |
| `site.spec.ts` | Home, `/privacy`, `/credits` and the 404 page open. The footer links work. The preview picture loads, and staging asks search engines to stay away. `@phone` |
| `account.spec.ts` | A guest plays, creates an account and keeps the run in the history. Sign out, a wrong password, sign in, a reload that stays signed in (`@phone`). Deleting the account, then a sign-in that is refused |
| `solo.spec.ts` | The four runs below |
| `archive.spec.ts` | A search finds a match, and Play on its row starts that match |

**The four solo runs**

1. **Perfect clear:** all 11 names, one picked from the suggestions by keyboard. "Perfect clear", then the run is on the profile. `@phone`
2. **Mistakes cost nothing:** a wrong name says "Not in this XI", a repeated one "Already named". Three lives and the same round after both
3. **The clock costs lives:** no guess at all. Three lives go one by one, then "Run over" and the full XI on request
4. **The squad stays secret:** see § The secrecy test

**Docs:** `context/docs/e2e.md`, one page: how to run it, how to read a failure, what it leaves behind. One line for `npm run e2e` in `CLAUDE.md`

## How a test knows the answers

No squad is written in the repo. The server tells the test, the same way it tells a player:

1. Pick a match with `GET /catalog/matches`
2. Start a **practice** run on it, pick a side and quit. The summary lists all 11 players missed
3. Play the same match for real with `/play/solo?match=<id>`

Tried on staging on 2026-12-27: both XIs of a match in 1.7 s, and all 22 names were accepted. It works because `PRO_ENABLED=false` makes everyone Pro. If that changes, `squad.ts` stops with a message saying so.

## The secrecy test

Hard Constraint 2 says the squad never reaches the browser. During a real run, the test keeps every answer the page receives and looks for the players not yet named.

- **The one exception is `/catalog/players`:** the list for suggestions holds every player, and marks none of them
- It checks names and `directoryKey`s, after the side is picked and after each of three correct guesses
- The names come from another guest's practice run, so this browser never asked for them

## Decisions

- **D1. Staging only, by an allow-list.** A list of forbidden addresses would miss a new one
- **D2. Real screens for what is tested, the API for the rest.** Making a guest or learning an XI through the screens would only be slower
- **D3. Elements are found by role and name,** as a screen reader finds them. No test ids in the app
- **D4. No fixed waits.** A test waits for what a player would see. The clock tests wait for the lives to change
- **D5. Run by hand, before a release and after a push.** GitHub doesn't run them for now: a run after every push would often hit staging in the middle of its own deploy. A button on GitHub is a small addition later. Recommended in the spec, and kept at `/feature load` (2026-12-27)

## Out of Scope

- Duels: W34b
- `production`, in any form
- Pro locks and the daily cap: staging has the switch off. Unit tests cover them
- Rate limits: off on staging
- Comparing screenshots, Firefox, load tests

## Notes

- **Scope:** the base, and everything one player does alone
- **Depends on:** W35 and B45, both live. **Next:** W34b
- **Constraints:**
  - never production data (`coding-standards.md`, checklist step 37)
  - no password, key or connection string in the repo. Reports and traces hold the test players' own, so they stay out of git
  - each test makes its own player and never depends on another test
- **What a run leaves on staging:** nothing from solo, as deleting a player deletes their runs. Visits are counted in staging's Vercel numbers
- **Vercel's build type-checks `e2e/` too,** as it does the unit tests today
- **Verification:**
  1. `npm run e2e` passes three times in a row, with no flaky test. Record how long it takes
  2. **Each test is seen failing once,** by changing an answer on its way to the page or what the test expects
  3. `E2E_URL=https://play-lineup.vercel.app npm run e2e` stops at once, and sends nothing
  4. A run started while the server sleeps
  5. No test player is left: a sign-in with a used email is refused
  6. `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`

**Deviations recorded during implementation**

- **4 workers, not 2:** a full run takes 66 s instead of 95 s. The clock test alone needs 50 s of it
- **Two more fixtures in `test.ts`:** `visitor` is nobody yet, and whoever the page becomes is deleted. `scout` is a guest with no browser who learns the XI in every solo test, not only in the secrecy test
- **The secrecy test reads pages and data answers,** not the build's own script files: those are the same for every match. After each correct guess it first finds the named player, which proves the search works
- **The rule for answers of 500 or above** covers the app's own address, not outside services
- **`eslint.config.mjs` ignores `playwright-report/` and `test-results/`:** ESLint read the generated report
- **Found by the planted faults:** the account test read the history from the page's memory, so a lost run could pass. It now reloads first
- **Found in review:** "Mistakes cost nothing" never looked at the round from before the mistakes, so a clock that restarts on a wrong name could pass. The secrecy test could look before the side's answer was in. Both fixed, and seen failing on those faults. With Pro on, the archive refused before the clear message could show; it now covers both
- **`player.ts`, a new helper with the clean-up,** and unit tests for `api.ts`, `squad.ts` and `player.ts` (19). The clean-up took any failed sign-in for "already deleted", so a server error could leave a player behind unseen. Only `unauthorized` means that now; anything else fails the test
- **The Solo card is found by its text:** its radio is hidden, and a player taps the card
- **Tried on localhost** (2026-12-28, Pro on): the site and account tests pass there, and a solo test stops with the clear message. One phone test timed out once, on the dev server's first visit to a page, then passed 4 of 4 there and 10 of 10 on staging
- **Verified on staging** (2026-12-27): three passes in a row (68, 66 and 66 s), 19 of 19, none flaky. All 13 tests seen failing on a planted fault, and the crash check on a 503 and on an uncaught error. Production's address stops the run at once. After each test, no session was left and the used email was refused. With the server asleep, `wake` waited 29 s and all 19 passed, in 108 s
