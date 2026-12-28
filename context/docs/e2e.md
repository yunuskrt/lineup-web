# E2E tests

The tests play the real app **on this computer** in a robot browser: the site, accounts, solo runs, the archive and duels. They never run on the live site.

## Get ready

The tests need the web app on port 3000 in `real` mode, and the backend on port 8080 with real matches.

1. In `lineup-backend/.env`, change three things:
   - `DATABASE_URL`: use the `ingest` line. `dev` only has made-up matches, and the duel tests look for real Euro ones
   - `PRO_ENABLED=false`: the tests learn a line-up through a practice run, and the duels create rooms
   - put `#` before `RESEND_API_KEY`, so test sign-ups send no email
2. In `lineup-backend`, run `npm run db:deploy` to bring `ingest` up to date, then `npm run start`
3. In `lineup-web`, run `npm run dev`

`RATE_LIMITS_ENABLED` must be `false` too. Put the three lines back afterwards.

## Run them

```bash
npm run e2e
```

Run them **before every push that changes the app**: a push goes straight to the live site. GitHub doesn't run them.

`npm run dev` builds each page on its first visit, so a first run can time out. Run it again.

| To do this | Run |
| --- | --- |
| The first time on a computer: download the browsers | `npx playwright install chromium webkit` |
| One file | `npm run e2e -- e2e/solo.spec.ts` |
| One test, by its name | `npm run e2e -- -g "perfect clear"` |
| Only the computer, or only the phone | `npm run e2e -- --project=desktop` or `--project=phone` |
| Watch the browser | `npm run e2e -- --headed --workers=1` |
| Another port | `E2E_URL=http://localhost:3100 npm run e2e` |

Only `http://localhost` is allowed. Any other address stops the run before a browser opens. The check is in `e2e/support/target.ts`.

## How the duels work

One test plays both sides, in two browsers with a guest each. On the phone project one side is the phone and the other a computer.

- **The match:** the server picks the match and the side. So the test looks for a national team with only one match in a Euro, and creates a room with those filters. It learns both line-ups first, then reads the side from the screen.
- **The turn, the lives and the result** are always read from the screens.
- **Most duels start in a private room.** Only `queue.spec.ts` uses Find an opponent, because the queue pairs with whoever is waiting. Its tests run one after the other.
- **Don't run the suite twice at the same time:** the two queue tests could be paired with each other.
- **A lost connection:** `connection.ts` closes the socket and puts the browser offline. The other player sees it at once on this computer, and up to 10 seconds later on Render, so the tests wait for it and never count on when it comes.

## Read a failure

1. The terminal names the test, the line, and what it expected.
2. `npx playwright show-report` opens the report. A failed test has a **trace** of its second try: every step, with a picture of the page and each request.

| It says | It means |
| --- | --- |
| `flaky` | Failed once, passed the second time. Not a pass: open the trace |
| `the server is awake` failed | The backend didn't answer in 90 seconds. Is it running on port 8080? |
| `doesn't match the contract: …` | The backend's answer has changed. The fields are named |
| `503 from /api/…` | The server failed during the test, even if the page looked fine |
| `Uncaught in the page: …` | The page's own code crashed |
| `A stranger was in the queue: …` | Another tab, or a second run, was looking for an opponent. Not a bug: run it again |
| `Only 0 Euro teams have a single match` | The backend uses `dev`, not `ingest`. If it does use `ingest`, the pool has changed: `lonelyMatches` in `squad.ts` needs another way to find one match |
| `these tests need PRO_ENABLED=false` | The Pro switch is on for that server |

Reports and traces hold the test players' passwords, so git ignores them. Don't send them to anyone.

## What it leaves behind

No players, normally. Each test makes its own and deletes them at the end, also when the test fails. Deleting a player deletes their solo runs.

**The duels stay**, without names: deleting a player keeps them on purpose. One run leaves about a dozen.

If you stop a run with Ctrl+C, a player can stay in the database: a guest, or an account named `e2e-…`. It harms nothing.

## Add a test

- Files are `e2e/*.spec.ts`. Take `test` and `expect` from `@/e2e/support/test`.
- Ask for the player you need: `guest`, `account`, or `visitor` for nobody yet. `scout` looks up the answers. For a duel, `host` is a guest in the test's own browser, and `newRival()` opens another.
- Find things by role and name, as a player would. Never wait for a fixed time.
- Add `{ tag: '@phone' }` to run it on the phone too.
- See it fail once before you trust it.
