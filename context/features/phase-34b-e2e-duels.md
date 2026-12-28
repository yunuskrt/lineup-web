# Phase W34b — E2E Duels

## Status

Completed

## Goals

Two robot browsers play each other on staging: every ending, a lost connection, and both ways to meet.

**Helpers in `e2e/support/`**

- **`duel.ts`:** opens two browsers with a guest each, and brings them into one duel through a private room. Then `name(player, turn)`, and whose turn it is
- **`squad.ts`** gains `lonelyMatch()`: filters that leave exactly one match, with both of its XIs (§ Knowing the match)
- **`connection.ts`:** cuts one browser's connection and lets it back (§ Cutting a connection)

**`duel.spec.ts`,** through a private room

| Test | What it proves |
| --- | --- |
| Draw | The players name all 11 in turns. Both see "Draw", the same 11 players, and each name marked with the right finder. Both profiles count a draw |
| Out of lives | One never answers and loses three lives. "You won" and "You lost". The other names a player on each turn |
| Shared rules | A repeated name says "Already named" and a wrong one "Not in this XI". The turn doesn't change and no life is lost. The waiting player has no input |
| Forfeit | One quits and confirms. The other sees "Opponent left" |
| Reload | One reloads in the middle, and comes back to the same duel with the same names |
| Connection lost and back | One is cut off for about 5 s. It sees the reconnecting screen, the other "Reconnecting". Then play goes on |
| Connection lost for good | One stays away for over 20 s. The other gets "Opponent left". Coming back says that the duel ended |
| Secret squad | As in W34a, but on the messages of the duel's socket too, in both browsers |

**`room.spec.ts`**

- the link and the typed code both join the room, and both players see that the creator's filters are used
- a wrong code says so, and keeps the code in the box
- a third player can't join a full room

**`queue.spec.ts`**

- two players press Find a duel and are paired. Both see the **same** winner of the coin flip, and the match fits that player's filters
- Cancel goes back to step 3 of `/play` with the filters kept

**Docs:** `context/docs/e2e.md` gains the duel part

## Knowing the match

In a duel the server picks the match and the side. In a private room it uses the creator's filters, so the test chooses filters that leave one match only:

- a national team that has a single match in one Euro: 4 or 5 of these exist in each of the four oldest Euros in the pool
- tried on staging on 2026-12-27: those filters offered the same match three times out of three
- the side is still the server's choice, so the test learns both XIs and reads the side from the screen
- found at run time, never written down, because the pool can change

## Cutting a connection

Playwright's offline mode doesn't close an open WebSocket (its own docs, 1.66). So `connection.ts` does both:

1. `page.routeWebSocket` passes everything through to the real server, and can close it from the test
2. Offline mode stops Socket.IO from coming back, by WebSocket or by plain requests, until the test allows it

Check first that the app sees this as a network drop (`dropped`), as in W31b.

## Decisions

- **D1. Rooms for the game, the queue for two tests.** The queue pairs with whoever waits, so a person on staging at that moment could end up in a test
- **D2. If a stranger is paired in,** the test says so by name and leaves. It isn't reported as a bug in the app
- **D3. Two separate browser contexts in one test,** not two tests talking to each other
- **D4. Desktop only, except the draw,** which also runs with one side on the phone project's WebKit. A browser and a phone share one pool, so that pair is worth a test

## Out of Scope

- A server restart during a duel: checked by hand in W35b
- An old app version being refused: unit tested, and the web is always current
- A room that expires: it takes 10 minutes
- Duel sounds, more than two players, load tests

## Notes

- **Scope:** everything that needs two players
- **Depends on:** W34a. **Next:** checklist step 37b
- **Constraints:**
  - the turn, the lives and the result are read from the screens. The test never works them out itself
  - three lives take at least 45 s of real clock. Only one test waits for all three
- **What a run leaves on staging:** the duels, without names. Deleting a player keeps them on purpose (B44b)
- **Learned in W34a** (added at load, 2026-12-28):
  - the tests run four at a time, so the queue tests must run one after the other, or they would be paired with each other
  - `test.ts` watches one browser for crashes and deletes one player. Both must cover the second browser too
  - `visitor`, `scout`, `learnXi` and `removePlayer` are there to build on
- **Verification:**
  1. The whole suite passes three times in a row, with no flaky test. Aim for under 4 minutes, and record the time
  2. **Each test is seen failing once**
  3. `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`
  4. Then checklist step 37 and W34 in `todo.md` are ticked, when the user says so

**Deviations recorded during implementation**

- **`lonelyMatches(api, count)`, not `lonelyMatch()`:** the queue test needs two different matches. The XIs are learned by `startDuel`, so tests that need no names don't wait for them
- **Two fixtures in `test.ts`:** `host` is a guest in the test's own browser, and `newRival()` opens another with its own guest, crash watch and clean-up. The rival is always desktop Chromium, on the phone project too
- **`messages.ts`, a new helper:** the message recorder moved out of `solo.spec.ts`, and now also hears the socket
- **"Cut off for about 5 s" is not a fixed time.** On staging the other player sees the loss only at the server's next ping, up to 10 s later, even when a tab is closed. On localhost it takes 32 ms, so Render's network holds the closed connection back. The tests wait for it, and play on in the next full turn. A forfeit can therefore take 30 s instead of 20 s on Render: not a web bug, and nothing was changed for it
- **The player who stays names someone while the other is away,** and the other finds that name after coming back. This proves the catch-up, not only the return
- **The link test copies the link with the real button** and opens what was copied
- **Unit tests** for `lonelyMatches`, `messages.ts` and the start link (8). 20 faults planted in the helpers, plus one that changes nothing: the unit tests catch 19, and a wrong API address stops the first browser test
- **Found in review:** the "Shared rules" test never looked at the clock, so one that restarts on a wrong name could pass. It now counts the server's two messages that start a clock. The Cancel test didn't check the years. One failed clean-up left the other rivals on staging. All fixed, and seen failing on those faults
- **Verified on staging** (2026-12-28): three passes in a row, 34 of 34, none flaky, 121, 121 and 120 s. All 15 new runs seen failing on a planted fault, most by changing the server's messages on their way to the page. Also seen: a crash in the second browser, a wrong name that costs a life, the stranger's message, and players removed after a test that died offline
