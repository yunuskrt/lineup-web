# Fix — Play Steps C: Pick to Advance, Pinned Actions

## Status

Completed

## Goals

Follows **Play Steps A** and **B**. Web first; `lineup-mobile` takes the same fix as its own phase afterwards (user, 2026-11-24). Copy, the game routes and the server's checks don't change.

- **Picking a mode card moves to Filters.** A click or tap on Solo, Duel or Practice selects it and opens step 2, as if Next had been pressed. Clicking the card that's already selected moves on too.
  - **Arrow keys only move the choice**, so a keyboard player can look across the cards without leaving the step; Space picks and moves on. Next: filters stays for arrows and for coming back with a mode kept.
  - A locked Practice card stays inert.
- **The room-code row is always on step 1** (user, 2026-11-24), at the top of the step, under "Choose a mode" and above the cards. It no longer waits for Duel to be picked. Joining still skips the filters, and "Play a friend" still lands on it.
- **The step's buttons stay on screen.** Each step's action row is a bar pinned to the bottom of the viewport while the step is taller than the screen, at every width (user, 2026-11-24). When everything fits it sits in place under the step. It holds:
  - step 1: Next: filters;
  - step 2: Back and Next: start;
  - step 3: Back and Start (Start solo run, Start practice, Find an opponent), the runs-left or cap line, and for a duel Create room with its Pro caption.

## Out of Scope

- The stepper, the entry links and the filter panel: **Play Steps A** and **B**.
- `lineup-mobile`: its own fix, from this spec, in its own session.

## Notes

- **Source:** the user's request and answers, 2026-11-24.
- **Bar:** `sticky bottom-0` inside the board, on the page surface, with the board's ink rule on top and the safe-area inset at the bottom. Not `fixed`, so it never covers the footer and needs no spacer.
- **Step 3 order:** the archive line ("Or pick the exact match from the archive") moves up into the summary section, as a link rather than a button. "Play a friend" loses its own section: Create room sits in the bar under Start.
- **History:** a pick replaces the step-1 entry with the mode, then pushes step 2, so Back returns to step 1 with the card selected, as with Next.
- **Docs:** `context/theme.md` § Play setup: Mode, Join by code, and a pinned-actions line. `theme.md` is shared with mobile, so the user copies it there.
- **Constraints:** `@/` imports; no `any`; comments one line, at most 75 characters.
- **Deviations recorded during implementation:**
  - **Enter picks too.** Space on an already-checked radio sends no click in Chromium, so Enter on a focused card picks it and moves on; Space still picks an unpicked card.
  - **A capped Solo stays on step 1**, so its cap line and Play a duel are seen rather than skipped (only with `PRO_ENABLED` on).
  - **The pick commits before the push** (`flushSync`); otherwise the URL-sync effect overwrote the new step-2 entry with step 1.
  - **Join sends `mode=duel`** and drops `practice`, as the row now shows whatever card is picked.
  - **"Play a friend" lost its label** with its section; Create room sits in the bar under Start.
  - **At 320px the Join button wraps** under the code boxes; from 375px the row is one line.
- **Verification:** in the browser at 320, 390 and 1280px: each card advances, the selected card advances, arrows don't, Space does; Back returns to step 1 with the card kept; the bar pins on a long step and sits in place on a short one; join from step 1 without picking Duel; "Play a friend" from home; duel step 3 with Create room; `npm run lint`, `npm run test`, `npm run build`.
