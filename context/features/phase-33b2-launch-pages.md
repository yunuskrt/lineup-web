# Phase W33b2 — Privacy, Credits, Icon and Link Preview

## Status

Completed

## Goals

A visitor can read what Lineup stores, and who owns the pictures and the parts it's made with. The tab has an icon, and a shared link shows a picture.

- **`/privacy`:** `src/app/(site)/(pages)/privacy/page.tsx`. Content in § Privacy facts
- **`/credits`:** `src/app/(site)/(pages)/credits/page.tsx`. Content in § Credits
  - both are static, with no session and no client code, and readable while the server sleeps
  - both share one `src/components/shell/TextPage.tsx` for headings, text and lists
- **Links to both** in `SiteFooter`, both variants. A Privacy link under the sign-up form
- **Icon:** `src/app/icon.svg`, `src/app/favicon.ico` (32 px, for older browsers) and `src/app/apple-icon.png` (180 px)
- **Link preview:** `src/app/opengraph-image.png` (1200×630) with `opengraph-image.alt.txt`
  - no real player, crest or photo in it
  - `metadataBase` from Vercel's `VERCEL_PROJECT_PRODUCTION_URL`, `http://localhost:3000` without it
  - `openGraph` and `twitter` (`summary_large_image`) in the root layout. Each page keeps its own title
- **`robots`:** staging asks search engines to stay away (D4)
- **`pageOf` in `error-report.ts`** learns both pages
- **`context/theme.md`:** nothing. These pages have no states

## Privacy facts

Each line comes from the code, `../lineup-backend` or the checklist (step 36). **Lines marked "check" are confirmed again before the page is written.**

| Topic | What the page says |
| --- | --- |
| Who | Lineup is a personal project, not a company. The contact link, the GitHub profile |
| Account | Email, name and password. The password is stored only as a hash. No emails are sent |
| Guest | A made-up name and a sign-in, nothing else about you |
| Games | Your matches, guesses, times and results. Opponents see your name, and keep it in their history until you delete the account |
| Sign-ins | IP address and browser name, for 30 days from the last renewal. Expired ones are deleted when the server starts, then every 24 hours |
| Guests who never played | Deleted once the sign-in has expired |
| Guests who played | Kept until deleted. Once the sign-in has expired only we can delete it, so contact us with the guest name |
| Cookie | One, to keep you signed in. No advertising or tracking cookies, so there is no banner |
| On your device | The sound setting, and a mark for an unfinished run until the tab closes |
| Error reports | Sentry: kind of error, place in our code, page. Never names, emails or guesses. It sees the browser and IP address of the request, and is told not to store the address |
| Visits | Vercel: page, the site you came from, rough location, browser, system, device type. No cookies. A visitor's code is dropped after 24 hours |
| Services | Vercel (website), Render (server, Frankfurt), Neon (database and pictures, Frankfurt), Sentry (error reports, EU). **Check:** each region, and what Vercel and Render keep in their logs |
| Deleting | On your profile, at once. Duels stay without your name or guesses. Traces can remain up to 6 hours in the database's restore history and 7 days in the server's logs |
| Selling | Nothing is sold, and there are no ads |
| Children | See D3 |
| Date | "Last changed" and the day |

## Credits

- **Match data:** no credit and no source named (D5). The page doesn't claim the data is ours or licensed
- **Crests, competition logos and photos** belong to their owners. Lineup isn't connected to any club, league or player. "Is something yours? Contact us and we take it down."
- **Made with:** Inter and Archivo (SIL Open Font License), Lucide icons (ISC), parts of the interface from neobrutalism.dev and Base UI (MIT). **Check** each licence in the installed package
- **Who made it:** the GitHub link

## Decisions

- **D1. Two short pages in plain English,** no legal template. Every sentence must be true of the code today
- **D2. No cookie banner.** The only cookie is needed for signing in
- **D3. Children:** one sentence, "Lineup isn't made for children under 13", and no age check. The full decision stays deferred in `todo.md`
- **D4. Staging is hidden from search engines, production isn't.** Otherwise people could find the test site
- **D5. The match data isn't credited** (user, 2026-12-27). The data, photos and crests were saved from Transfermarkt, and `project-overview.md` says it "must be licensed or replaced before release". That risk stays open, with or without a credit
- **D6. The contact is the GitHub profile** (user, 2026-12-27), as in W33b1
- **D7. Icon 1, the shirt, and preview A, the board** (user, 2026-12-27), from the options page drawn that day

## Out of Scope

- Terms of use, a cookie banner, an age check, other languages
- A different preview picture for each page or match
- Adding both routes to `project-overview.md`: it must change in all four repos at once, so it goes with the READMEs (step 37b)

## Notes

- **Scope:** pages, icon, link preview
- **Depends on:** W33b1, for `src/lib/site.ts` and the deletion it describes. **Next:** W34
- **Constraints:** this isn't legal advice, and nobody with legal training has read it
- **Verification:**
  1. **Unit:** the site address and robots rule for staging, production and a local build; `pageOf` for both pages
  2. **In the browser:** both pages at 320 px and desktop, by keyboard, with the heading order right, and with the backend stopped
  3. The icon at 16 px on a light and a dark tab
  4. **Every privacy line** compared once more with the code it describes
  5. **Staging, after the push:** the preview tags name the right address, and the picture shows when the link is pasted into a chat app
  6. `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`

**Deviations recorded during implementation**

- **`TextPage.tsx` has a partner, `TextSection.tsx`:** one component per file. `FooterLinks`, `PrivacyNote` and `NewTabLink` are new too, and `ForgotPassword` now uses `NewTabLink`
- **The Privacy link under the sign-up form opens in a new tab,** so a half-filled form isn't lost
- **`apple-icon.png` fills its whole square,** without the tab icon's outline: iOS rounds the corners itself
- **`NEXT_PUBLIC_SITE_HOST` in `next.config.ts`** copies `VERCEL_PROJECT_PRODUCTION_URL` at build. Read at run time, pages rendered on request could name the wrong address
- **The staging rule reads `NEXT_PUBLIC_SENTRY_ENVIRONMENT`,** which already says `staging` there. No new setting
- **Two lines the table lacked:** the server remembers IP addresses and the email tried at sign-in for up to an hour, in memory only (rate limits). Practice runs aren't saved
- **The checked lines:** Vercel's log keeps a request for 1 hour on Hobby, with the page and browser. Its firewall page also groups the past day's requests by IP address, so the page says that (found in review). Render's keeps 7 days, and our own lines in it hold no address; its request log, which does, needs a Pro workspace. Render and Neon are in Frankfurt, Sentry in the EU, and Vercel serves worldwide. No service sets a cookie of its own. All six licences match
- **Checked on staging after the push** (2026-12-27): both pages, the icons, the preview address and the rule for search engines. The user saw the picture in a chat app and the icon in the tab. Production has the same tags without that rule
