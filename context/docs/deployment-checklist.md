# Deployment Checklist

From here to a shared link, without a custom domain. The build phases (B45, W35 and so on) are described in `context/todo.md`; this file adds the manual steps around them.

**How to use it:** the first unticked line is the next thing to do. The steps are done one at a time, in this order. Each open line starts with where it happens: **[backend]**, **[web]** and **[scraper]** are the repos, and **[me]** is work I do myself, mostly in a dashboard.

Never write a password, key or connection string in this file.

## A. Prepare

- [x] 1. Commit and push the `todo.md` changes in both repos.
- [x] 2. Reset the Neon password on `production`, `dev` and `ingest`, then update the `.env` files of `lineup-backend` and `lineup-scraper`.
- [x] 3. Decide whether `lineup-scraper` stays public: made private.
- [x] 4. Create Vercel and Render accounts, both on the free plan, and pick the Vercel project name: `play-lineup`.

## B. Backend code

- [x] 5. B26: the matches stay in memory and load at startup.
- [x] 6. B45a, B45b and B45c: production config and `/health`, real client IPs, games saved on shutdown. The last part, B45d, is steps 18–22.

## C. Data and images into `production`

The data is loaded from the scraper's dataset, not copied from the `ingest` branch, so no test accounts or games come with it.

- [x] 7. **Compare:** in `lineup-scraper`, still set to `ingest`, run `npm run load`. It should report 0 changes.
- [x] 8. [backend] **Tables:** run `npm run db:deploy` with the `production` connection string, the direct one without `-pooler`. Run it in your own terminal, never in a chat.
- [x] 9. [me] **Bucket:** in Neon, create a public bucket named `images` on `production`, and a storage credential for that branch.
- [x] 10. [scraper] **Switch the target:** in `.env`, set `LOAD_TARGET=production` plus the `production` database and storage values.
- [x] 11. [scraper] **Upload images:** `npm run images -- --upload --target production --confirm`
- [x] 12. [scraper] **Dry run:** `npm run load -- --target production --confirm`
- [x] 13. [scraper] **Real load:** `npm run load -- --apply --target production --confirm`
- [x] 14. [scraper] **Check:** `npm run verify -- --target production --confirm`
- [x] 15. [scraper] Switch `.env` back to `ingest`.

For later data changes, load and check them on `ingest` first, then repeat steps 10–15. **Then restart the Render service:** the backend reads the matches once at startup, so new ones don't show until it restarts. Before the next load, copy the backend's `schema.prisma` into the scraper and deploy the backend's migrations to `ingest`: account deletion (step 33) changed the schema, so `db:check` fails until both are done.

## D. Backend online

- [x] 16. [backend] **Security updates:** a fix branch for the 23 `npm audit --omit=dev` findings and the random e2e failures, before the server is public.
- [x] 17. [me] Pick a second Vercel name for staging: `play-lineup-staging`. Staging's `WEB_APP_URL` is `https://play-lineup-staging.vercel.app`.
- [x] 18. [backend] **Start B45d:** `/feature load phase-b45d-render-hosting`, confirm its decisions, then `/feature start`. It writes `context/docs/deployment.md` with the exact settings. Needs steps 8–15.
- [x] 19. [me] In Neon, create the branch `staging` from `ingest`, with current data. See `deployment.md`, The signing key.
  - untick "Automatically delete branch after". Neon ticks it by default, and the branch would be gone after a day
  - on `staging`, run `DELETE FROM auth_jwks;` once. Without it nobody can play a duel there
  - save its connection string: pooling off (no `-pooler`), with `sslmode=verify-full`
- [x] 20. [me] On Render, create two free web services in Frankfurt from `main`: `play-lineup-api-staging` first, and `play-lineup-api` once staging works. `../lineup-backend/context/docs/deployment.md` has every setting and variable, and wins where this list differs.
  - build command: `npx --yes npm@11.21.0 ci --include=dev && npm run build && npm run db:deploy`
  - start command: `node dist/main`. Health check path: `/health`
  - auto-deploy: On Commit for staging, Off for production
  - `BETTER_AUTH_SECRET` and `PROXY_SECRET`: new, and different for each service. Keep both `PROXY_SECRET` values for steps 24 and 26
  - `TRUST_PROXY_HOPS=1`
  - `DATABASE_URL` and `ASSET_BASE_URL`: production uses the `production` branch and bucket, never the `ingest` ones
  - `BETTER_AUTH_URL`: compare it with the address Render really gave the service
  - leave out `PORT`, `NODE_VERSION`, `COOKIE_DOMAIN`, `RESEND_API_KEY` and `MAIL_FROM`
- [x] 21. [me] On both services: `/health` answers, `/config` says `proEnabled: false`, `/catalog/overview` shows real numbers, and `ASSET_BASE_URL` plus `/crests/real-madrid/0263e5b16373.webp` opens.
- [x] 22. [backend] **Finish B45d:** its checks on the real servers, then `/feature complete` and tick B45 in `todo.md`.

## E. Web online

- [x] 23. [web] **W35:** build `phase-35a-vercel-proxy.md`, then `phase-35b-sleeping-server.md`, both in `context/features/`. They cover:
  - the proxy sends `x-origin-secret` with the value of `PROXY_SECRET`, and overwrites it and `x-forwarded-for`, never passing on what a visitor sent. The secret is never in a `NEXT_PUBLIC_` variable
  - sockets go straight from the browser to the Render address, not through the proxy
  - the backend accepts one web address, exactly `WEB_APP_URL`, so Vercel's preview addresses are refused
  - a sleeping server: 25 to 31 seconds to wake, measured on staging. The answer may be a loading page instead of JSON, and today's requests give up after 10 seconds
  - a server restart during a duel: on Render the server's own message never reaches the players, so the "The duel ended while you were away" screen mentions a restart
- [x] 24. [me] Import the repo into Vercel as `play-lineup-staging`, set these variables and deploy. `hosting.md` has every setting. Its address must match staging's `WEB_APP_URL` exactly.
  - `NEXT_PUBLIC_API_MODE=real`
  - `NEXT_PUBLIC_API_URL=https://play-lineup-api-staging.onrender.com`
  - `PROXY_SECRET`: staging's own value, the same as on Render
- [x] 25. [web] **Check staging:** a guest's stored `ip_address` is the visitor's own, a first visit while the server sleeps, a server restart in the middle of a duel, and `/api` answers never coming from Vercel's cache (no `x-vercel-cache: HIT`).
- [x] 26. [me] Import the repo into Vercel again as `play-lineup`, set these variables, then deploy.
  - `NEXT_PUBLIC_API_MODE=real`
  - `NEXT_PUBLIC_API_URL=https://play-lineup-api.onrender.com`
  - `PROXY_SECRET`: production's own value, the same as on Render
- [x] 27. [me] Check that `WEB_APP_URL` on Render's production service matches the Vercel address exactly.

## F. Check the real URL

- [x] 28. [me] Guest play and reload, then sign up, sign out and sign in. In Neon `production`, the newest `auth_sessions.ip_address` is your own address.
- [x] 29. [me] A solo run, with crests and photos showing, that then appears on the profile.
- [x] 30. [me] A duel on two devices, then a private room.

## G. Before sharing the link

- [x] 31. [me] Create a Sentry account, on the free plan.
- [x] 32. [backend] B44 Observability. Checked on staging; it goes live on production with step 34.
- [x] 33. [backend] B44b Account deletion. Checked on staging; it goes live on production with step 34.
  - Render doesn't deploy staging by itself after a push, although Auto-Deploy is On Commit. Until that's fixed, after every backend push: staging service, Manual Deploy, Deploy latest commit
- [x] 34. [me] Deploy the backend's `main` to production on Render by hand. Production doesn't deploy by itself, and step 36 needs account deletion live.
- [x] 35. [web] W33 Observability. Live on both; one test report and one visit checked on staging.
  - in the web's own Sentry project (`lineup-web`), switch on "Prevent Storing of IP Addresses"
  - use the backend's names: environments `staging` and `production`, the git commit as the release
  - never send an error's own text, IP or email addresses, cookies, tokens, request bodies, ids, squad names or guesses. Sentry's browser defaults collect more, so check what really leaves the browser
  - don't report expected answers: wrong password, rate limit, not found, not your turn
- [x] 35b. [web] **Update Next.js** from 16.3.6 to 16.5.3 or newer, as its own fix. `npm audit` lists security problems in 16.3.6, two of them critical. Our code doesn't use the features they are in (image optimization, `use cache`), so the risk looks low.
  - update `eslint-config-next` to the same version
  - read the release notes first, then run every check before the push. Staging and production deploy together, so look at both right after
- [x] 36. [web] W33b Launch basics. The privacy page must say that IP addresses are stored, and name Sentry as a service that receives error reports.
  - the route is `POST /auth/delete-account`; see "Deleting an account (B44b)" in `../lineup-backend/context/api-contract.md`. An account sends `{ "password": "..." }`, a guest sends `{}`. Success clears the cookie
  - a wrong password is `invalid_input`, not `unauthorized`, so don't set `isCredentialCheck`. 5 tries per 15 minutes, then `rate_limited`
  - the screen says: immediate, can't be undone, no email is sent. Deleted: account, email, handle, password, sign-ins on every device, stats and solo games. Kept: duels, without the player's name or what they typed. Deleting during a duel forfeits it
  - guests can delete too, with a confirmation instead of a password
  - a forgotten password can't be reset yet, so give a way to contact the owner
  - privacy page, sign-ins: each stores an IP address and the browser's user agent, for 30 days from its last renewal. Expired ones are deleted when the server starts, then every 24 hours
  - privacy page, guests: one who never played is deleted once the sign-in expires. One who played is kept until they delete themselves
  - privacy page, after a deletion: traces can remain up to 6 hours in Neon's restore history and 7 days in Render's logs
  - privacy page, Sentry: gets the backend's error reports, without the error's text or any player data
  - privacy page, Sentry for the web: the browser sends its own reports, with the error's class, our file and line, and the page. The request itself shows Sentry the browser's name and version and the IP address, which it is told not to store
  - privacy page, Vercel: counts page views with the page, the site they came from, rough location, browser, system and device type. No cookies, and a visitor's hash is dropped after 24 hours
- [x] 37. [web] W34 E2E tests, run on staging. Never run them against `production`.
- [x] 37b. [me] **READMEs:** rewrite the `README.md` of `lineup-web`, `lineup-backend`, `lineup-scraper` and `lineup-mobile`. The web and backend ones include their live addresses, from steps 26 and 20.
- [x] 37c. [me] **Clear the test data from production,** before anyone else has the link: later, the same script would delete real visitors too.
  - delete your test account with the app's own Delete account, which also tests it
  - then remove the guests and their games with a script, written after step 33 and tried on staging first
  - Delete account keeps the account's duels, without a name, so the script must remove those too
  - users and their games only. Never matches, players, clubs, competitions or images
- [x] 38. [me] Check that production on Render runs the newest backend code (README changes don't matter), then share the link.

## H. Remove staging

Only after step 38: step 37c tries its script on staging first. From then on there is no practice copy: every push to the web's `main` goes straight to the live site, so test on your computer before pushing.

- [x] 39. [web] **Stop using staging,** before its address is gone. Once deleted, someone else may be able to take the name `play-lineup-staging`.
  - the E2E tests run on `http://localhost:3000` by default, and refuse the staging address. Run the whole suite there once, against a local backend with `PRO_ENABLED=false`
  - remove staging from `README.md` (Testing), `CLAUDE.md`, `e2e.md` and `hosting.md`
  - done 2026-12-28: 32 of 32 passed on `ingest`. The app still accepts `staging` as a Sentry environment, or the staging project's builds would fail until step 40
- [ ] 40. [me] **Delete staging,** in this order. Read the name twice before each delete: production's names differ only by the missing `-staging`.
  - Vercel: the project `play-lineup-staging`. Keep `play-lineup`
  - Render: the service `play-lineup-api-staging`. Keep `play-lineup-api`
  - Neon: the branch `staging`, which only that service used. Keep `production`, `ingest` and `dev`
  - Sentry: delete nothing, production uses the same two projects
  - then open the live site and play one solo run and one duel
- [ ] 41. [backend] Remove staging from `context/docs/deployment.md`, and write there how a change is tested before production without it.
