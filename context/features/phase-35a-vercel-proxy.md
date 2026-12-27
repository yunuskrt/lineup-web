# Phase W35a — Vercel Proxy and Production Config

## Status

Completed

## Goals

The browser talks to one site. REST goes to `/api/*` on the web app, which passes it to the backend on Render. Sockets go straight to Render.

- **`src/proxy.ts`** (Next 16's name for middleware), `matcher: '/api/:path*'`:
  - drops the `/api` prefix, keeps the path and query, and rewrites to the backend's origin
  - **always overwrites or removes** `x-origin-secret` and `x-forwarded-for`, whatever the visitor sent
  - `x-origin-secret` is `PROXY_SECRET`. Unset (local dev): the header is removed
  - `x-forwarded-for` is the visitor's address as Vercel saw it (`x-real-ip`). Without one: the header is removed
  - sends `accept: application/json`, so a sleeping server never answers with Render's HTML page
  - in mock mode, answers 404
- **`src/lib/api/proxy-request.ts`**: the pure half, `targetUrl()` and `forwardedHeaders()`, so both rules are unit tested without Next
- **REST base:** `createHttpApiClient` gets the page's own origin plus `/api`. `urlOf` in `src/lib/api/http/transport.ts` keeps a base path; today `new URL(path, baseUrl)` drops it
- **Socket address:** `createSocketDuelClient` keeps the backend's origin (D1)
- **`isProSwitchOff`** (`src/lib/api/pro-switch.ts`) runs on the server, so it keeps calling the backend directly, now with `accept: application/json`
- **A deploy that can't be wrong:** `src/lib/api/deploy-env.ts`, called from `next.config.ts`. On Vercel (`VERCEL=1`) the build stops, naming the variable and never its value, when:
  - `NEXT_PUBLIC_API_MODE` isn't `real`
  - `NEXT_PUBLIC_API_URL` is missing, isn't a bare origin or isn't `https`
  - `PROXY_SECRET` is missing or shorter than 32 characters
  - A local `npm run build` in mock mode still works
- **`vercel.json`**: only `main` deploys (`git.deploymentEnabled`). The backend accepts one web address, so a preview could never sign anyone in
- **Tests:** `proxy-request`, `deploy-env`, the base path in `transport.test.ts`, and the two different addresses in `register.test.ts`
- **Docs:**
  - `context/docs/hosting.md`: both Vercel projects, every setting and variable, never a value that is secret
  - `.env.example`: what `NEXT_PUBLIC_API_URL` now feeds, and `PROXY_SECRET`
  - `context/docs/contract.md`: REST through `/api`, sockets direct
  - `context/docs/deployment-checklist.md`: steps 24 and 26 list the exact variables

## Variables

| Variable | Local | Staging | Production |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_MODE` | `mock` or `real` | `real` | `real` |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | `https://play-lineup-api-staging.onrender.com` | `https://play-lineup-api.onrender.com` |
| `PROXY_SECRET` | Unset | The value on Render staging, secret | The value on Render production, secret |

`NEXT_PUBLIC_MOCK_TIER` and `NEXT_PUBLIC_MOCK_PRO_ENABLED` are for mock mode and stay unset on Vercel.

## Decisions

D1 and D3 confirmed by the user (2026-12-27). D2 taken as recommended at `/feature load`, no objection:

- **D1. One address variable, not two.** `todo.md` says "a separate socket URL". REST in the browser now always uses the site's own `/api`, so only the backend's origin is left to configure, and the proxy and the socket both need that same value. Proposed: keep `NEXT_PUBLIC_API_URL` for both. Two variables could point staging's sockets at production by mistake. The address isn't a secret: sockets show it to every browser anyway
- **D2. Local dev uses the proxy too.** The same path everywhere, so what works locally works on Vercel. Local sign-ins survive: the cookie belongs to `localhost` on any port
- **D3. Both Vercel projects deploy on every push to `main`.** Simple, but production's backend deploys by hand. So a web change that needs new backend code waits until that code is live on Render production

## Out of Scope

- The slow first answer of a sleeping server, and the restart wording: **W35b**
- Creating the Vercel projects: checklist steps 24 and 26, by the user
- Security headers, Sentry, the README, a custom domain

## Notes

- **Scope:** the path from browser to backend, and the build guard. Ends with the app working locally through `/api`
- **Depends on:** backend B45 (done, `d629c6e`). **Next:** W35b, then checklist step 24
- **Constraints:**
  - `PROXY_SECRET` is never in a `NEXT_PUBLIC_` variable, a log, an error text or a commit
  - read `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` first
  - no game logic, and no change to a request or response body
- **Known facts:**
  - the backend trusts the first address in `x-forwarded-for` only with the right secret (`lineup-backend/src/config/client-ip.ts`). A wrong secret fails silently: everyone shares one rate limit
  - same-site GETs send no `Origin`. Checked on staging (2026-12-27): `/auth/session` and `/config` answer 200 without one
  - the session cookie has no `Domain`, so through the proxy it belongs to the web address
  - Vercel gives a proxied request 120 s
- **Risk:** Vercel sets `x-forwarded-for` itself on rewrites to another origin. Its docs say the value is the visitor's address, so both ways should agree, but only step 25 proves it. If it fails: a route handler at `src/app/api/[...path]/route.ts` using the same pure functions
- **Verification:**
  - `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`
  - a build with `VERCEL=1` fails once for each bad variable, and passes with good ones
  - real mode against a local backend: every REST request in the network panel goes to `localhost:3000/api`, the socket to `localhost:8080`; guest, sign-up, sign-out, sign-in, a solo run, a two-browser duel, the profile
  - `curl` to `/api` with a made-up `x-origin-secret` and `x-forwarded-for`, against a small local echo server: neither made-up value arrives
  - after a production build, a search of `.next/static` for the secret's value finds nothing
- **Deviations recorded during implementation:**
  - **The build guard is in `src/lib/api/config.ts`,** not its own `deploy-env.ts`. Next can't follow our `@/` imports from a second file while it loads `next.config.ts`; the guard's tests are in `config.test.ts`
  - **The REST base is the path `/api`,** not the page's origin plus `/api`. The browser resolves it the same way, and nothing has to read `window`
  - **The proxy also sets `host`** to the backend's own, so Render never gets Vercel's name
  - **`targetUrl` sets the path on the backend's URL** instead of resolving it. Otherwise `/api//other-host/x` could send the secret to another host; the tests cover six such paths
  - **`vercel.json`** uses `**`, as `*` doesn't match a branch with a slash (`feature/…`)
  - **Added:** `coding-standards-web.md` and `mock-to-backend-map.md` describe the proxy
  - **Added in testing:** `src/proxy.test.ts`, and tests for `isProSwitchOff`'s own call to the backend
  - **Added in review: `vercel.json` turns off caching for `/api`** (`x-vercel-enable-rewrite-caching: 0`). Vercel projects made since April 2026 cache a proxied answer when the backend allows it. Today only `/config` does (5 minutes), but no player's answer may ever be shared. To confirm on staging in step 25: no `x-vercel-cache: HIT` on `/api`
- **Checked on staging** (2026-12-27, step 25): the stored `ip_address` is the visitor's own, and no `/api` answer came from Vercel's cache

## History
