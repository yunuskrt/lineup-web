# E2E tests

The tests play the real app on **staging** in a robot browser: the site, accounts, solo runs, the archive and duels. They never run on production.

## Run them

```bash
npm run e2e
```

It takes about two minutes. If the server is asleep, the first step (`wake`) waits for it, up to 90 seconds.

Run them **before a release, and after a push** once Vercel and Render have finished deploying. GitHub doesn't run them.

| To do this | Run |
| --- | --- |
| The first time on a computer: download the browsers | `npx playwright install chromium webkit` |
| One file | `npm run e2e -- e2e/solo.spec.ts` |
| One test, by its name | `npm run e2e -- -g "perfect clear"` |
| Only the computer, or only the phone | `npm run e2e -- --project=desktop` or `--project=phone` |
| Watch the browser | `npm run e2e -- --headed --workers=1` |
| Another address | `E2E_URL=http://localhost:3000 npm run e2e` |

Only staging and `http://localhost` are allowed. Any other address stops the run before a browser opens. The list is in `e2e/support/target.ts`.

On your computer:

- The solo, archive and duel tests need a backend with `PRO_ENABLED=false`: they learn a line-up through a practice run, and the duels create rooms.
- `npm run dev` builds each page on its first visit, so a first run can time out. Run it again.

## How the duels work

One test plays both sides, in two browsers with a guest each. On the phone project one side is the phone and the other a computer.

- **The match:** the server picks the match and the side. So the test looks for a national team with only one match in a Euro, and creates a room with those filters. It learns both line-ups first, then reads the side from the screen.
- **The turn, the lives and the result** are always read from the screens.
- **Most duels start in a private room.** Only `queue.spec.ts` uses Find an opponent, because the queue pairs with whoever is waiting. Its tests run one after the other.
- **Don't run the suite twice at the same time:** the two queue tests could be paired with each other.
- **A lost connection:** `connection.ts` closes the socket and puts the browser offline. On Render the other player sees it up to 10 seconds later, so the tests wait for it and never count on when it comes.

## Read a failure

1. The terminal names the test, the line, and what it expected.
2. `npx playwright show-report` opens the report. A failed test has a **trace** of its second try: every step, with a picture of the page and each request.

| It says | It means |
| --- | --- |
| `flaky` | Failed once, passed the second time. Not a pass: open the trace |
| `the server is awake` failed | Staging didn't answer in 90 seconds. Look at Render |
| `doesn't match the contract: …` | The backend's answer has changed. The fields are named |
| `503 from /api/…` | The server failed during the test, even if the page looked fine |
| `Uncaught in the page: …` | The page's own code crashed |
| `A stranger was in the queue: …` | A real visitor, or a second run, was looking for an opponent. Not a bug: run it again |
| `Only 0 Euro teams have a single match` | The pool has changed. `lonelyMatches` in `squad.ts` needs another way to find one match |
| `these tests need PRO_ENABLED=false` | The Pro switch is on for that server |

Reports and traces hold the test players' passwords, so git ignores them. Don't send them to anyone.

## What it leaves behind

No players, normally. Each test makes its own and deletes them at the end, also when the test fails. Deleting a player deletes their solo runs.

**The duels stay**, without names: deleting a player keeps them on purpose. One run leaves about a dozen.

If you stop a run with Ctrl+C, a player can stay on staging: a guest, or an account named `e2e-…`. It harms nothing.

The visits are counted in staging's Vercel numbers.

## Add a test

- Files are `e2e/*.spec.ts`. Take `test` and `expect` from `@/e2e/support/test`.
- Ask for the player you need: `guest`, `account`, or `visitor` for nobody yet. `scout` looks up the answers. For a duel, `host` is a guest in the test's own browser, and `newRival()` opens another.
- Find things by role and name, as a player would. Never wait for a fixed time.
- Add `{ tag: '@phone' }` to run it on the phone too.
- See it fail once before you trust it.
