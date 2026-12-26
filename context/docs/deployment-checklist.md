# Deployment Checklist

From here to a shared link, without a custom domain. The build phases (B45, W35 and so on) are described in `context/todo.md`; this file adds the manual steps around them.

Never write a password, key or connection string in this file.

## A. Prepare

- [x] 1. Commit and push the `todo.md` changes in both repos.
- [x] 2. Reset the Neon password on `production`, `dev` and `ingest`, then update the `.env` files of `lineup-backend` and `lineup-scraper`.
- [x] 3. Decide whether `lineup-scraper` stays public: made private.
- [x] 4. Create Vercel and Render accounts, both on the free plan, and pick the Vercel project name: `play-lineup`.

## B. Backend code

- [ ] 5. In `lineup-backend`: `/todo spec B26`, then build it. It comes first because Render's free server is small.
- [ ] 6. In `lineup-backend`: `/todo spec B45`, including a small health check, then build it.

## C. Data and images into `production`

The data is loaded from the scraper's dataset, not copied from the `ingest` branch, so no test accounts or games come with it.

- [x] 7. **Compare:** in `lineup-scraper`, still set to `ingest`, run `npm run load`. It should report 0 changes.
- [ ] 8. **Tables:** in `lineup-backend`, run `npm run db:deploy` with the `production` connection string.
- [ ] 9. **Bucket:** in Neon, create a public bucket named `images` on `production`, and a storage credential for that branch.
- [ ] 10. **Switch the scraper:** in its `.env`, set `LOAD_TARGET=production` plus the `production` database and storage values.
- [ ] 11. **Upload images:** `npm run images -- --upload --target production --confirm`
- [ ] 12. **Dry run:** `npm run load -- --target production --confirm`
- [ ] 13. **Real load:** `npm run load -- --apply --target production --confirm`
- [ ] 14. **Check:** `npm run verify -- --target production --confirm`
- [ ] 15. Switch the scraper's `.env` back to `ingest`.

For later data changes, load and check them on `ingest` first, then repeat steps 10–15.

## D. Backend online

- [ ] 16. On Render, create a free web service in Frankfurt, set the variables, then deploy:
  - `DATABASE_URL`: Neon `production`
  - `ASSET_BASE_URL`: the `production` bucket, not the `ingest` one
  - `BETTER_AUTH_SECRET`: a new one, not the local one
  - `BETTER_AUTH_URL`
  - `WEB_APP_URL=https://play-lineup.vercel.app`, with no slash at the end
  - `NODE_ENV=production`, `PRO_ENABLED=false`, `MATCH_POOL_INCLUDE_UNSCORED=false`, `RATE_LIMITS_ENABLED=true`
  - `TRUST_PROXY_HOPS`: the value B45 settles on
  - leave `COOKIE_DOMAIN`, `RESEND_API_KEY` and `MAIL_FROM` unset
- [ ] 17. Open the health page and `/config`, and open one image link from the `production` bucket.

## E. Web online

- [ ] 18. In `lineup-web`: `/todo spec W35`, then build it.
- [ ] 19. Import the repo into Vercel as `play-lineup`, set `NEXT_PUBLIC_API_MODE=real` and the API and socket URLs as W35 defines them, then deploy.
- [ ] 20. Check that `WEB_APP_URL` on Render matches the Vercel address exactly.

## F. Check the real URL

- [ ] 21. Guest play and reload, then sign up, sign out and sign in.
- [ ] 22. A solo run, with crests and photos showing, that then appears on the profile.
- [ ] 23. A duel on two devices, then a private room.

## G. Before sharing the link

- [ ] 24. Backend: B44 Observability (needs a Sentry account)
- [ ] 25. Backend: B44b Account deletion
- [ ] 26. Web: W33 Observability
- [ ] 27. Web: W33b Launch basics
- [ ] 28. **Staging:** set up a separate copy of the app for the E2E tests, as B45 defines it: a Neon branch made from `ingest`, a second free Render service and its own Vercel address. Never run the tests against `production`.
- [ ] 29. Web: W34 E2E tests, run on staging
- [ ] 30. Share the link.
