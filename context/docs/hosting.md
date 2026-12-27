# Hosting: lineup-web on Vercel

How the web app is hosted. Two free projects on Vercel, one for staging and one for production, both from this repo. The settings live in Vercel's dashboard, and this file describes them. The backend's side is `lineup-backend/context/docs/deployment.md`.

**Never write a secret in this file.**

## At a glance

| | Staging | Production |
| --- | --- | --- |
| Vercel project name | `play-lineup-staging` | `play-lineup` |
| Address | `https://play-lineup-staging.vercel.app` | `https://play-lineup.vercel.app` |
| Backend | `https://play-lineup-api-staging.onrender.com` | `https://play-lineup-api.onrender.com` |
| Git branch | `main` | `main` |
| Deploys | On every push to `main` | On every push to `main` |

- **The address must match `WEB_APP_URL` on the matching Render service exactly.** The backend accepts one web address and refuses every other one
- **No previews:** `vercel.json` turns off deploys for every branch but `main`. A preview has another address, so nobody could sign in there
- **Backend first:** production's backend deploys by hand. Deploy it before pushing a web change that needs it

## Project settings

Framework preset Next.js. Keep Vercel's defaults for the build command, the output and the install command.

## Variables

Set them for the **Production** environment. That is Vercel's name for whatever `main` deploys, in the staging project too.

| Variable | Staging | Production |
| --- | --- | --- |
| `NEXT_PUBLIC_API_MODE` | `real` | `real` |
| `NEXT_PUBLIC_API_URL` | `https://play-lineup-api-staging.onrender.com` | `https://play-lineup-api.onrender.com` |
| `PROXY_SECRET` | The value on Render staging, **secret** | The value on Render production, **secret** |
| `NEXT_PUBLIC_SENTRY_DSN` | From the Sentry project `lineup-web` | The same |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | `staging` | `production` |

- **No slash at the end** of the address
- **The DSN is optional and not a secret:** every browser can read it, and it can only add reports. Without it nothing is reported. With it, the environment is required
- **Leave out** `NEXT_PUBLIC_MOCK_TIER` and `NEXT_PUBLIC_MOCK_PRO_ENABLED`: mock mode only
- **Never put `NEXT_PUBLIC_` before `PROXY_SECRET`.** That prefix ships a value to every browser
- **A missing or wrong variable stops the build,** and the log names it, never its value. The check is `assertDeployEnv` in `src/lib/api/config.ts`. It can't tell that a secret is the wrong one (see below)
- **After changing a variable,** redeploy. A running deploy keeps the old values

## How a request travels

```text
REST      browser → play-lineup.vercel.app/api/… → src/proxy.ts → Render
Sockets   browser → Render
```

- **Why the proxy:** without a custom domain, the web app and the API are different sites, and browsers refuse the session cookie between them. Through `/api` there is only one site
- **Why sockets go direct:** Vercel can't hold them. They carry a short-lived token from `GET /api/auth/token`, not the cookie
- **What the proxy sets,** replacing anything a visitor sent:
  - `x-origin-secret`: `PROXY_SECRET`, which proves the request came through our proxy
  - `x-forwarded-for`: the visitor's address, from Vercel's `x-real-ip`
  - `accept: application/json`, so a sleeping Render doesn't answer with its HTML page
- **Nothing under `/api` is cached by Vercel.** New projects would cache it by default when the backend allows it, so `vercel.json` turns that off

## The server sleeps

Render's free server sleeps after 15 quiet minutes, and took 25 to 31 seconds to answer its first request.

- **The web app waits:** 60 seconds for any request that may wake the server, and 10 for the calls inside a solo run
- **After 4 seconds** a notice says the server is waking
- **Nothing keeps the server awake.** Both services share 750 free hours a month, and a pinger would use them up
- **A restart ends the duels in play.** Render drops the connections before the server's own message arrives, so players see "The duel ended while you were away"

## Error reports

When something breaks in a player's browser, Sentry gets a report. Nothing is downloaded or sent until then. The backend has its own Sentry project, `lineup-backend`.

- **What you see:** the error's class, our file and line, the page, `staging` or `production`, and the git commit. Never the error's own text, so a report says `TypeError` and where, not the full sentence
- **What it never holds:** emails, addresses, cookies, room codes, ids, names or guesses. Each report is built from a fixed list in `src/lib/observability/`
- **The `where` tag** says how it was caught:

| `where` | Meaning |
| --- | --- |
| `Page` | A page crashed, and the player saw "Something went wrong" |
| `Window` | An error nothing caught. The page may still work |
| `Contract` | The backend's answer or duel event didn't match what the web expects. The report names the call and the fields. Often the two were deployed out of step |
| `Hidden` | The player saw "Unexpected client error." |

- **Not reported:** answers the backend gave on purpose, a lost connection, a sleeping server, browser extensions
- **Limits:** in one open page, the same problem once an hour and 10 reports in all. A reload starts the count again. An ad blocker can stop them all
- **Source maps are public,** so Sentry can show our real files. The repo is public too. In both Vercel projects, **Settings → Deployment Protection → Protected Source Maps** must stay off

## Visits

Vercel Web Analytics counts page views, on Vercel only. Switch it on for each project under **Analytics**. Everything after `?` is removed before it is sent, because a room code there lets anyone join. It ignores automated browsers, and the free plan covers 50,000 page views a month.

## If something is wrong

Look in Sentry first, `lineup-web` for the browser and `lineup-backend` for the server.

| What you see | Cause |
| --- | --- |
| The build stops and names a variable | That variable is missing or wrong |
| Sentry shows names like `0s_cwrfuj-eo9.js` instead of our files | Protected Source Maps is on in Vercel |
| Every sign-in says "Request refused." | The Vercel address and `WEB_APP_URL` on Render differ |
| Players see "Too many attempts" straight away, or `auth_sessions.ip_address` starts with `10.` | `PROXY_SECRET` differs between Vercel and Render |
| Everything works except duels | The backend's signing key was made with another secret. See `deployment.md`, The signing key |
