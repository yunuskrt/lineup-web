# Deployment Checklist

From here to a shared link, without a custom domain. The build phases (B45, W35 and so on) are described in `context/todo.md`; this file adds the manual steps around them.

**How to use it:** the first unticked line is the next thing to do. The steps are done one at a time, in this order. Each open line starts with where it happens: **[backend]**, **[web]** and **[scraper]** are the repos, and **[me]** is work in a dashboard.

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

For later data changes, load and check them on `ingest` first, then repeat steps 10–15. **Then restart the Render service:** the backend reads the matches once at startup, so new ones don't show until it restarts.

## D. Backend online

- [ ] 16. [backend] **Security updates:** a fix branch for the 23 `npm audit --omit=dev` findings and the random e2e failures, before the server is public.
- [ ] 17. [me] Pick a second Vercel name for staging, for example `play-lineup-staging`, and check that it's free. Render needs it in `WEB_APP_URL`.
- [ ] 18. [backend] **Start B45d:** `/feature load phase-b45d-render-hosting`, confirm its decisions, then `/feature start`. It writes `context/docs/deployment.md` with the exact settings. Needs steps 8–15.
- [ ] 19. [me] In Neon, create the branch `staging` from `ingest`.
- [ ] 20. [me] On Render, create two free web services in Frankfurt, staging first, then production. Set the variables as `deployment.md` says, then deploy. For production:
  - `DATABASE_URL`: Neon `production`
  - `ASSET_BASE_URL`: the `production` bucket, not the `ingest` one
  - `BETTER_AUTH_SECRET`: a new one, not the local one
  - `BETTER_AUTH_URL`
  - `WEB_APP_URL=https://play-lineup.vercel.app`, with no slash at the end
  - `NODE_ENV=production`, `PRO_ENABLED=false`, `MATCH_POOL_INCLUDE_UNSCORED=false`, `RATE_LIMITS_ENABLED=true`
  - `TRUST_PROXY_HOPS`: the value B45 settles on
  - leave `COOKIE_DOMAIN`, `RESEND_API_KEY` and `MAIL_FROM` unset
- [ ] 21. [me] On both services, open `/health` and `/config`, and one image link from the bucket each one uses.
- [ ] 22. [backend] **Finish B45d:** its checks on the real servers, then `/feature complete` and tick B45 in `todo.md`.

## E. Web online

- [ ] 23. [web] **W35:** `/todo spec W35`, then build it. The spec must cover:
  - the proxy sends `x-origin-secret` with the value of `PROXY_SECRET`, and overwrites it and `x-forwarded-for`, never passing on what a visitor sent. The secret is never in a `NEXT_PUBLIC_` variable
  - a sleeping server: about a minute to wake, then slow while it warms up. The answer may be a loading page instead of JSON, and today's requests give up after 10 seconds
  - the restart message, "The server restarted, so this duel doesn't count.", shown to both players instead of the generic error
- [ ] 24. [me] Import the repo into Vercel under the staging name, set the variables W35 defines with staging's own `PROXY_SECRET`, and deploy. Its address must match staging's `WEB_APP_URL` exactly.
- [ ] 25. [web] **Check staging:** a guest's stored `ip_address` is the visitor's own, a first visit while the server sleeps, and a server restart in the middle of a duel.
- [ ] 26. [me] Import the repo into Vercel again as `play-lineup`, set `NEXT_PUBLIC_API_MODE=real`, the API and socket URLs as W35 defines them and production's `PROXY_SECRET`, then deploy.
- [ ] 27. [me] Check that `WEB_APP_URL` on Render's production service matches the Vercel address exactly.

## F. Check the real URL

- [ ] 28. [me] Guest play and reload, then sign up, sign out and sign in. In Neon `production`, the newest `auth_sessions.ip_address` is your own address.
- [ ] 29. [me] A solo run, with crests and photos showing, that then appears on the profile.
- [ ] 30. [me] A duel on two devices, then a private room.

## G. Before sharing the link

- [ ] 31. [me] Create a Sentry account, on the free plan.
- [ ] 32. [backend] B44 Observability.
- [ ] 33. [backend] B44b Account deletion.
- [ ] 34. [me] Deploy the backend's `main` to production on Render by hand. Production doesn't deploy by itself, and step 36 needs account deletion live.
- [ ] 35. [web] W33 Observability.
- [ ] 36. [web] W33b Launch basics. The privacy page must say that IP addresses are stored.
- [ ] 37. [web] W34 E2E tests, run on staging. Never run them against `production`.
- [ ] 38. [me] Check that production on Render runs the newest backend commit, then share the link.
