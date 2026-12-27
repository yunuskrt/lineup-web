# Phase W34b — E2E Duels

## Status

Not Started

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
- **Verification:**
  1. The whole suite passes three times in a row, with no flaky test. Aim for under 4 minutes, and record the time
  2. **Each test is seen failing once**
  3. `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`
  4. Then checklist step 37 and W34 in `todo.md` are ticked, when the user says so
