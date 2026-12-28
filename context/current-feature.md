# Current Feature

## Status

<!-- Not Started|In Progress|Completed -->

Not Started

## Goals

<!-- Goals & requirements -->

## Notes

<!-- Any extra notes -->

## History

<!-- Keep this updated. Earliest to latest -->

- W01 Repo & Scaffold: prettier, cleared CNA boilerplate.
- W02a Design Tokens: tokens.css primitives, motion.ts constants.
- W02b Domain Types & Schemas: zod schemas, z.infer types.
- W03 Theme Setup: role layer, Tailwind @theme, Inter + Archivo.
- W04 Theme Preview Route: /dev/theme palette, type, spacing, radius.
- W05a REST Contract: result envelope, schemas, ApiClient interface.
- W05b Duel Contract: duel schemas, event map, DuelClient interface.
- W06a Mock Engine: vitest, normalize, matcher, clock, rules core.
- W06b Mock REST Adapter: store, ApiClient impl, env-flag registry.
- W06c Mock Duel Adapter: emitter, scripted opponent, scenarios.
- W07a Fixture Dataset: fictional XIs, schemas, loader, pool selector.
- W07b Adapters on Fixtures: solo and duel mocks on dataset, seed removed.
- W08 App Shell & Layout: route groups, nav, footers, no-chrome game frame.
- W09 Pitch & Squad Grid: SVG pitch, formation layout, 11-slot grid.
- W10 Countdown Ring: pure timing helpers, linear SVG ring, /dev/ring.
- W11 Lives & Turn Indicator: shirt pips, red flash, turn pair, /dev/lives.
- W12 Reveal Card: initials badge, spring-in, turf flash, /dev/reveal.
- W13 Guess Input: live/pending/locked, shake, inline spinner, /dev/guess.
- W14 Feedback Channels: grid pulse, verdict mapping, toast, /dev/feedback.
- W15 Skeletons & Overlays: skeleton grid, canvas gate, /dev/loading.
- W16 Game Canvas Shell: canvas + rail, match header, ?state= snapshots.
- W17 Home Page: statement fold, rules strip, footer line, /sign-in stub.
- W18a Session Layer: TanStack Query, auth hooks, unwrap, mock rejections.
- W18b Auth Screens: /sign-in forms, guest and upgrade, nav account.
- W19 Mode & Filter Screen: /play diptych, URL filters, guest on start.
- W20 Solo Loop (Mock): side-pick gate, 15s loop, sync at 0, quit dialog.
- W21a Summary Panel: rail summary, turf takeover, missed slots, snapshots.
- W21b Summary Wiring: summary fetch, quit to summary, play again, focus.
- W22a Lobby Panels: lobby gate steps, filter cards, coin flip, snapshots.
- W22b Lobby Wiring: lobby reducer, queue hook, flip beat, match handoff.
- W23a Duel Result Panel: result card, tally, reconnect badge, snapshots.
- W23b Duel Loop Wiring: turns, guesses, forfeit dialog, result, replay.
- W24a Profile Panels: record, stats, history rows, guest strip, snapshots.
- W24b Profile Wiring: shared mock store, profile hooks, paging, upgrade.
- W25a Empty Pool & Rate Limit: widen gate, cooldown input, ?scenario=.
- W25b Connection States: reconnect gate, disconnected result, update page.
- W26a Reduced Motion: motion policy, useMotionPolicy, kill-switch guard.
- W26b Focus & Contrast: contrast suite, focus-ring guard, one tab order.
- Fix Control Rail Layout: one ring, Lives card, dot toggle, compact band.
- Fix Pitch Match Header: full scoreline, crests, headshots, mock SVGs.
- W27 Real API Client: HTTP transport, env URL, cookies, retry policy.
- W28 Auth Wiring: emailVerified, handle rule, 401 sign-out, fresh guest.
- W29 Solo Wiring: server clock, lost-run gate, solo 401 sign-out.
- W32 Profile Wiring: stale-cursor restart, mock streak rule, guest note.
- W30 Socket Client: token handshake, version gate, takeover, reconnects.
- W31a Duel Play Live: resume on reload, rate-limit countdown, called off.
- W31b Duel Reconnect: drop overlay, resume, ended-away gate, lobby drops.
- Sound Effects A: Web Audio cue engine, mute toggle by quit, /dev/sound.
- Sound Effects B: cue diff, clock ticks and beeps, 300ms late stings.
- Fix Match Filters A: one competition, its clubs and seasons, club search.
- Fix Match Filters B: chip crests, logos, kind icons, required logoUrl.
- Fix Gameplay Visuals A: scoreboard logo, CompetitionLogo, kind fallback.
- Fix Gameplay Visuals B: side-pick match card, crest tiles, busy pick.
- Fix Gameplay Visuals C: named-order list, order/elapsedMs, duel resync.
- Reveal Missed XI: Pro reveal button, locked free, stagger-in, mock tier.
- Guess Suggestions A: directory, local search, combobox popup, Named rows.
- Guess Suggestions B: no-cache directory, ETag revalidation, real checks.
- Private Rooms A: create, join by code, waiting room, Friend tag, mock.
- Private Rooms B: R6 shapes required, full room not_found, two-browser.
- Fix Landing A: six sections, overview numbers, showcase still, count-up.
- Fix Landing B: demo turn loop, typed picks, miss shake, pause, still.
- Fix Landing C: R7 overview live, dev and ingest checks, pool excluded.
- Fix Landing D: demo without the clock, centred input, eight reveals.
- Fix Landing E: archive tiles, rule marks, mode buttons, entrances.
- Pro A: tier and switch, /config, ProLock, /pro page, plan line.
- Pro B: Pro-only room hosting, locked Create and New room, Pro gate.
- Pro C: solo daily cap, runs-left line, cap gate, Play a duel at summary.
- Pro D: /archive page, word-prefix search, folded filters, Archive nav.
- Pro E: Play on archive rows, ?match= runs, pick gates, Play it again.
- Pro F: practice toggle, Practice card, Practise again, open-run warning.
- Pro Polish A: practice quit copy, card at side pick, archive back link.
- Pro Polish B: focus after dialog, cap and clear, room gate See Pro link.
- Pro Polish C: archive rows by width, bare shirts at 320, nav icon.
- Pro Polish D: /pro 404, cap check first, URL leftovers, no nickname hits.
- Pro Polish E: last Show more keeps focus, cap line on pick gates.
- Redesign A1 Theme: light palette, text shades, hard shadows, type roles.
- Redesign A2 Components: Base UI kit in ui/, stickers, AlertDialog quit.
- Redesign A3 Layout: nav, footer, ProLock badge, StateNotice, game icons.
- Redesign B1 Pitch: one board, ink scoreboard, checked turf, big discs.
- Redesign B2 Rail: open-arc clock, lives section, combobox, ink rules.
- Redesign B3 Summary: peach gate, crest tiles, stats, results table.
- Redesign C1 Play Board: one peach board, sections, icon mode cards.
- Redesign C2 Play Controls: search icon, season selects, 6-box room code.
- Redesign D1 Home Fold: new tagline, butter block, browser-frame demo.
- Redesign D2 Home Sections: colour bands, rule blocks, logo marquee.
- Redesign E1 Duel Lobby: code card boxes, versus cards, filter stickers.
- Redesign E2 Duel Result: summary sections, reconnect sticker, join Alert.
- Redesign F1 Profile Board: one board, avatar header, stickers, Alert.
- Fix Play and Profile Layout: no box, Practice mode card, no fav club.
- Redesign F2 Profile Sections: lavender record, stat tiles, history list.
- Redesign G1 Archive: open sections, fixture rows, filter count, Pro lock.
- Redesign H1 Sign In: open sections, pill switch, icon errors, form Alert.
- Redesign H2 Pro and System: Pro table, 404 page, update notice.
- Fix Play Steps A: /play stepper, step in URL, join on 1, summary on 3.
- Fix Play Steps B: entry links by origin, Change filters to 2, join row.
- Fix Cleanup A: one-line comments, web standards, agents, B5 and B7 rules.
- Fix Cleanup B: unused types, one ROUND_MS, reconnect import, marquee class.
- Fix Refactor A: pluralOf, utcDateLabel, wait, seconds copy, config max-age.
- Fix Refactor B: SECTION_LABEL, ICON_TILE reuse, BOARD_LIST, actor fills.
- Fix Refactor C: shared withToast and applyFeedback for solo and duel.
- Fix Refactor D: useStartNavigation, StartError, RetryNotice, no room hook.
- Fix Refactor E: useCooldownEnd replaces the solo and duel unlock timers.
- Fix Conventions A: shell and provider components on the template.
- Fix Conventions B: home on the template, 16 parts split, RuleMarks gone.
- Fix Conventions C: auth to pitch on template, 14 parts out, React first.
- Fix Conventions G: play on the template, 14 parts out, filter classes.
- Fix Conventions H: lobby panel split into 14 parts, styles.ts, template.
- Fix Conventions I: game on the template, 23 parts out, use-seconds-left.
- Fix Conventions J: ui, dev and app pages on the template, no splits.
- Fix Audit F.1: HEADSHOT_SIZE moved to pitch/styles.ts.
- Fix Play Steps C: pick to advance, room code on step 1, pinned actions.
- W35a Vercel Proxy: /api to Render, secret header, build guard, no cache.
- W35b Sleeping Server: 60 s wake limit, wake notice, restart wording.
- W33 Observability: Sentry error reports, error screens, visit counter.
- Fix Update Next.js: 16.3.6 to 16.5.3, security fixes, no code changes.
- Fix Update Packages: npm audit fix, zod, ws, dev tools, 0 problems left.
- W33b1 Delete Account: /profile dialog, session check, forgot password.
- W33b2 Launch Pages: /privacy, /credits, icon, link preview, noindex.
- W34a E2E Base: Playwright on staging, site, accounts, solo, archive.
- W34b E2E Duels: two browsers, all endings, rooms, queue, lost network.
- Fix E2E Local: tests run on localhost, staging out of the guides.
