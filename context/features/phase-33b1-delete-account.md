# Phase W33b1 — Delete Account

## Status

Completed

## Goals

A player can delete their account, or their guest profile, from `/profile`. Someone who forgot their password learns what they can do.

- **Contract:** `deleteAccount(request)` on `AuthApi`, for `POST /auth/delete-account`
  - an account sends `{ password }`, a guest sends `{}`
  - `deleteAccountRequestSchema` in `src/lib/api/schemas/auth.ts`: the password is optional, at most 128 characters. No minimum, because the server decides if it's right
  - in the HTTP client and the mock. The mock refuses its usual rejected password with `invalid_input`, "That password is incorrect."
  - `context/docs/contract.md` § 4 gains the row
- **`useDeleteAccount`** in `src/hooks/use-auth.ts`:
  - success forgets the session with `clearSession`, and clears the open-run mark in `src/lib/practice.ts`
  - a 401 means the session is already gone, so the normal sign-out rule applies. A wrong password is `invalid_input`: **no** `isCredentialCheck`
  - after `network`, the request may still have worked. It asks for the session again: none means deleted, otherwise the error shows
- **`src/components/profile/DeleteAccount.tsx`:** the last section of `/profile`, for accounts and guests
- **`src/components/profile/DeleteAccountDialog.tsx`:** built on `ui/alert-dialog`
- **After deleting:** `/profile` shows "Your account is deleted." with Play and Home, and focus moves to it
- **`src/lib/site.ts`:** the contact link, `https://github.com/yunuskrt` (D4), in one place
- **`/sign-in`, sign-in mode:** a line under the form (see Words)
- **Dev:** the section and the dialog's states on `/dev/components`
- **`context/theme.md` § System:** a "Delete account" row

## Words

| Where | Account | Guest |
| --- | --- | --- |
| Section title | Delete account | Delete guest profile |
| Section text | Deletes your account and your games for good. | The same, with "guest profile" |
| Dialog title | Delete your account? | Delete your guest profile? |
| Dialog text | This happens at once and can't be undone. We don't send an email. | The same |
| Deleted | Your email, name and password, your sign-ins on every device, your stats and your solo games | Your guest name, your sign-in, your stats and your solo games |
| Kept | Your duels, without your name or what you typed, so your opponents keep their results | The same |
| In a duel | If you're in a duel, you forfeit it. | The same |
| Field | Password | None |
| Buttons | Keep account, Delete account | Keep profile, Delete profile |

**Under the sign-in form:** "Forgot your password? It can't be reset yet. Contact us, and we can delete the account so you can start again." "Contact us" links to the GitHub profile, in a new tab.

## States

| State | Behaviour |
| --- | --- |
| Open | Focus on Keep, the safe choice. Escape closes it |
| No password typed | "Enter your password." Nothing is sent |
| Deleting | The buttons and the field lock, "Deleting…". It can't be closed |
| Wrong password | "That password is incorrect.", the field cleared and focused |
| Too many tries | The server's wait, as on `/sign-in`. 5 tries per 15 minutes |
| No connection | Checks the session first, then "Couldn't reach Lineup…", or the deleted notice |
| Signed out meanwhile | The dialog closes and `/profile` shows its signed-out notice |

## Decisions

- **D1. It lives on `/profile`,** not on a settings page. It would be the only setting
- **D2. The danger button is the plain one,** and Keep is the strong one, as in the quit dialog
- **D3. A forgotten password is handled by hand.** Someone asking isn't proof that the account is theirs. So you write to the account's own email address, and delete the account in the database only after a yes from there. It needs a script from the backend, or nobody can keep that promise
- **D4. The contact is the GitHub profile** (user, 2026-12-27), not an email address. The profile shows no email, only a website, so people reach you through that site

## Out of Scope

- Password reset, changing an email or a name, downloading your data
- The script for D3: a backend task, written with step 37c's script. Until it exists, the sentence is still true but slower to honour
- Privacy page and credits: W33b2

## Notes

- **Scope:** deleting, and the way out for a forgotten password
- **Depends on:** B44b, live on both servers. **Next:** W33b2
- **Constraints:**
  - `coding-standards-web.md`: the component template, one component per file, comments of at most 75 characters
  - the password is never logged, stored or part of a report
  - no field asks for the handle or "type DELETE": the password is the check
- **Verification:**
  1. **Unit:** the call and its label, both request shapes, the mock's answers, each error's message, the hook's caches after success, and the network case with and without a session left
  2. **In the browser, mock:** every state above, at 320 px and desktop, by keyboard only
  3. **Local backend:** an account and a guest made for this are deleted. The email and name can be used again. A second browser signed in to the same account is signed out. A duel in another tab ends as a forfeit
  4. **Staging, after the push:** the same with one account and one guest made for it
  5. `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`
- `AGENTS.md`, rewritten by Next.js 16.5, goes into this commit (user, 2026-12-27)
- **Deviations recorded during implementation:**
  - A long wait is said in minutes from one minute up ("Try again in 15 minutes."), on `/sign-in` too. It read "873 seconds"; the backend's own message already did this
  - A guest reads "Your guest profile is deleted.", not "Your account is deleted."
  - The words, the password check and where an error shows live in `src/lib/delete-account.ts`, so they can be tested
  - On opening, Keep takes focus without scrolling, or a very short screen hid the title
  - `?state=deleted` and `?state=deleted-guest` added to `/profile`; the loading placeholders of `/profile` and `/sign-in` hold room for the new parts
  - Before deleting, the server is asked who is signed in (found in review). Another tab could have changed the player: the server then deleted that one, and the page said the account was gone. Now nothing is sent, and the dialog says "You're playing as {name} now, so nothing was deleted." The page catches up when the dialog closes
  - "Too many tries" was checked on a second local backend with its limits on (2026-12-27): five refusals, then "Try again in 15 minutes." Staging keeps its limits off for testing, so it can't show this
  - Checked on staging after the push: a wrong password, deleting an account, deleting a guest during a duel, and the opponent's forfeit win
