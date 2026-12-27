# Phase W35b — Sleeping Server and Restarts

## Status

Completed

## Goals

The free server sleeps after 15 quiet minutes and took 25 to 31 s to answer its first request. Today every request gives up after 10 s, so the first visitor sees an error. After this phase they see a short explanation, and then the app.

- **Two time limits** in `src/lib/api/http/transport.ts`, chosen per request in `api-client.ts`:

| Requests | Limit | Why |
| --- | --- | --- |
| Session, sign-in, sign-up, guest, upgrade, sign-out, token, config, catalog, profile, finding a solo match, allowance | 60 s | Any of them can be the one that wakes the server |
| Solo side pick, guess, sync, quit, summary | 10 s, as today | The server is awake during a run, and a stuck guess must show fast |

- **An answer that isn't JSON with status 502, 503 or 504** becomes code `network`: "Lineup is waking up. Try again in a moment." Other non-JSON answers stay `server_error`
- **A wake notice:** "Waking the server. The first visit can take up to a minute."
  - shows when a request with the 60 s limit has waited 4 s, and goes when none is left waiting
  - `src/lib/api/slow-requests.ts`: a small store with `subscribe` and `isSlow`, fed by the transport and by the first socket connect
  - `src/components/shell/WakeNotice.tsx`, in the site and game layouts: `role="status"`, takes no focus, moves nothing on the page, and never covers the guess input or `/play`'s pinned bar
  - never for a guess, and never in mock mode
- **The duel socket** (`src/lib/api/socket/duel-client.ts`): the **first** connect waits up to 60 s, our timer and Socket.IO's own `timeout` (20 s by default). Once connected, Socket.IO's goes back to 20 s, so a reconnect during a duel behaves as today
- **Restart wording** in `DUEL_GATE_COPY`: the title stays "The duel ended while you were away". `awayUnknown` becomes "We couldn't find its result. If the server restarted, the duel doesn't count."
- **Dev:** the notice on `/dev/components`
- **Tests:** both limits, the 502/503/504 rule, the store with fake timers (4 s, two requests at once, a failure), the socket's first and later limits, and the new copy
- **Docs:** `context/theme.md` § System gains "Server waking" and § Loading points to it; `context/docs/hosting.md` gains "The server sleeps"

## Decisions

D1 confirmed by the user (2026-12-27). D2 and D3 taken as recommended at `/feature load`, no objection:

- **D1. Nothing keeps the server awake.** The two services share 750 free hours a month, and a pinger would use them up
- **D2. The notice waits 4 s.** Early enough to explain the wait, late enough that a normal slow answer doesn't show it
- **D3. A failed sign-in or guest start is still never sent twice by itself.** The longer limit removes the usual cause

## Out of Scope

- Showing "The server restarted, so this duel doesn't count." itself. On Render that message never reaches the players: their connection drops first (B45d). This replaces the earlier plan about `authErrorMessage`
- A solo run cut off by a restart: it is saved as a quit, and the next request gets "That run no longer exists.", which the app already shows with a way back
- Keeping a duel alive over a restart, or a paid server

## Notes

- **Scope:** what a player sees while the server wakes or after it restarts
- **Depends on:** W35a (done, `43cff6d`), whose proxy sends `accept: application/json`. **Next:** checklist step 24
- **Constraints:**
  - the notice explains a wait and decides nothing. The game clock is untouched
  - `coding-standards-web.md`: the component template, comments of at most 75 characters
- **Known facts (B45d, measured on staging):**
  - first answer after 24.8 s and 31.2 s; in the next minute the slowest answer took 1.5 s
  - a request that accepts HTML gets a 503 page at once; a plain API request waits for its real answer
  - after a restart both sockets time out, reconnect, and no `matchReady` follows
- **Verification:**
  - `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`
  - a small local server that waits 30 s before passing requests on: a first visit to `/`, a guest start and Find a duel each show the notice and then work
  - the same server answering 503 with HTML: the "waking up" message with Try again
  - a local backend restarted during a two-browser duel: both players reach a gate with a way back
  - the notice at 320 px and on a desktop width, and read by a screen reader once
  - on Vercel: checklist step 25

**Deviations recorded during implementation:**

- **60 s is the default limit**, and the five requests of a solo run opt into 10 s with `isInRun`. A request added later is then safe by default
- **`authErrorMessage`** (`src/lib/auth.ts`) replaced every `network` message with its own, so it now lets "Lineup is waking up. Try again in a moment." through
- **`WakeNotice` has an optional `isShown`**, only for the preview on `/dev/components`
- **A failed reconnect in the middle of a duel** said "Couldn't start the duel". It now says "Duel connection closed" (`use-duel.ts`). Found by the restart test; on Render it is unlikely, because the restart message never arrives there
- **On `/play` the notice covers the middle of the step indicator** while it shows. Clicks pass through, and the pinned bar and the guess input stay clear
- **The pretend sleep was 26 s for the guest start and the duel**, not 30 s: the local Next server drops a proxied request after 30 s. Vercel allows 120 s, so step 25 checks the real wake-up
- **The restart test used a second local backend**, restarted three ways: a clean stop, a cut connection, and a cut connection with 9 s down. Each time both players reached "The duel ended while you were away" with Play again and View profile, after 4 to 16 s. The clean stop needs one Try again first
- **The token request of a mid-duel reconnect keeps 10 s** and never shows the notice: `getGatewayToken(isInRun)`. Found in review; it had the 60 s limit, so a stuck reconnect could outlast the 20 s window
- **Known limit, left as is:** a side pick or a practice run left alone for over 15 minutes can outlast the server. The next call gives up after 10 s with "Couldn't reach Lineup", and once the server is awake it says the run no longer exists
- **Known limit, left as is:** a page's own requests are tried three times, so a server that never answers at all takes about three minutes to show its error
- **Restart test repeated after that fix:** both players reach the gate after about 6 s, and with a token request that never answers, "Duel connection closed" with Try again after about 13 s. No notice in a duel
- **Not checked with a real screen reader:** the notice is one `role="status"` region that is always on the page, and only its text changes
- **Checked on staging** (2026-12-27, step 25): a first visit to the sleeping server showed the notice from 4.9 to 32 s, then the page and a guest start worked. A Render restart mid-duel: both players reconnected and reached the gate within about 5 s, no notice, and a new duel worked at once

## History
