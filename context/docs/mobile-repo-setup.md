# Mobile Repo Setup — `lineup-mobile`

A step-by-step guide to creating the Expo React Native app. Follow it from top to bottom. It ends with an empty but fully wired repo: context files, workflow skills, a mobile `todo.md`, and `/todo current` reporting **Phase M01**. From there, every phase runs through the same loop you use in `lineup-web`.

Each step says who does what:

- **🖐️ By hand:** you copy, paste or create a file yourself, in Finder or in VS Code. No terminal.
- **⌨️ Type in the mobile session:** the exact prompt to paste into Claude Code, opened in `lineup-mobile`.
- **👀 Check:** what you should see before going on.

You never type a terminal command in this guide. Anything that needs one (scaffolding, git, installs) is a prompt, and the mobile session runs it.

---

## Decisions (user, 2026-11-20)

| Topic | Decision |
| --- | --- |
| Backend | **Real backend only.** No mock adapter. The web's mock holds a copy of the rules (matcher, clock), which no client may contain, and the backend is already done for gameplay (B01–B43). |
| Home | **Welcome once, then a play hub.** The first launch shows a short welcome (tagline, the three rules, the demo loop, Continue as guest / Sign in). After that the app opens on Play, with bottom tabs: Play, Archive, Profile. |
| Devices | **Phones, portrait only.** iPad runs the phone layout. Tablets and landscape are deferred. |
| Native touches | **Haptics** (doubling the sound cues), a **share sheet** for room codes beside Copy, and **`lineup://` room links** that open the join with the code filled. |
| Routes | Paths mirror the web: `/`, `/sign-in`, `/play`, `/play/solo`, `/play/duel`, `/profile`, `/archive`, `/pro`, `/dev/*`. Deep links and analytics events then match across platforms (`project-overview.md` § Route Architecture). |
| Look | The web's "Matchday Sticker" style (neubrutalism on cream), built natively so it feels made for phones rather than a shrunk website. |

---

## Read first: what mobile can reuse from web

You expected mobile to copy a lot from web, and it can. But there is one line it can't cross. Here is where that line is, and why.

### Copied word for word: pure TypeScript

These files only use TypeScript, Zod and React hooks. They never touch the browser, so they run unchanged in React Native:

- the contract schemas, `src/lib/api/schemas/`;
- every type, `src/types/`;
- about 35 pure helpers in `src/lib/`: the countdown maths, the duel reducer, formations, feedback mapping, suggestions, summary, lobby, room codes and so on;
- the dev-state samples behind every `?state=` snapshot, `src/lib/dev/`;
- the motion and sound specs, `src/styles/motion.ts` and `src/styles/sound.ts`;
- the data hooks on TanStack Query, `src/hooks/use-auth.ts`, `use-profile.ts`…;
- their Vitest tests, which keep running in the mobile repo.

That's about 180 files. **This doesn't break "no code is shared between repos".** A copy isn't a shared package: once pasted, the file belongs to `lineup-mobile`. It builds with the web deleted, and it changes on its own schedule. The `CLAUDE.md` rule forbids imports across repos, not copies.

### Copied, then adapted by a phase

| File | What changes |
| --- | --- |
| `lib/api/http/transport.ts` | The cookie (`credentials: 'include'`) becomes `Authorization: Bearer <token>`. The token comes from the `set-auth-token` response header and is kept in SecureStore. |
| `lib/api/config.ts` | `NEXT_PUBLIC_API_URL` becomes `EXPO_PUBLIC_API_URL`. The mock flags go. |
| `lib/api/socket/duel-client.ts` | Unchanged handshake. The token fetch now sends the bearer token. |
| `lib/sound/engine.ts`, `render.ts` | The browser's `AudioContext` becomes the same API from a native Web Audio library. |
| `lib/sound/preference.ts`, `lib/practice.ts` | `localStorage` and `sessionStorage` become device storage. |
| `hooks/use-game-sounds.ts` | `motion`'s frame loop becomes a native one. |
| Helpers on `URLSearchParams` (`filters`, `play-steps`, `room-code`, `archive`) | Fed from Expo Router's search params instead of `window.location`. |

### Rebuilt natively: every component and page

Components can't be copied, for four reasons:

- **The building blocks differ.** Web components render `<div>`, `<button>`, `<input>` and DOM `<svg>`. React Native renders `<View>`, `<Pressable>`, `<TextInput>` and `react-native-svg`. Same family, different elements.
- **The styling engine differs.** The web uses Tailwind v4 classes on CSS (`hover:`, `focus-visible:`, `md:`, `color-mix()`). NativeWind understands only part of that, and phones have no hover and no breakpoints to speak of.
- **The kit and motion libraries are DOM-only.** Base UI (the `ui/` kit) and `motion` don't run on native. Mobile uses Reanimated, bottom sheets and native modals.
- **The spec forbids it:** "Port logic across platforms by hand, **never components** — attempting one component tree for web and native is a well-known way to get an app that feels wrong on all three" (`project-overview.md` § Tech Stack).

So every screen is rebuilt, **with the web as its reference.** States, copy, behaviour and layout intent come from the web source; the look follows `context/design-mobile.md` (Step 12).

### How the mobile session reads the web without you copying it

In Step 4 you give the mobile session **read-only** access to `../lineup-web` and `../lineup-backend`. A phase spec can then say "mirror `../lineup-web/src/components/game/CountdownRing.tsx`" in one line, without restating it. That's where most of the token saving comes from. The mobile `todo.md` already names the web files behind every phase.

---

## Before you start

| Need | Where | Notes |
| --- | --- | --- |
| **Xcode**, with an iOS Simulator | Mac App Store | Open it once, accept the licence and let it install the iOS platform (Settings → Components). |
| **Android Studio**, with one emulator | developer.android.com/studio | Device Manager → create a Pixel phone on a recent Android image. A mid-range model is closest to what the spec asks you to test on. |
| Node, npm, Git, GitHub CLI | Already set up | The same ones `lineup-web` uses. The mobile session checks the versions in Step 2. |
| Claude Code in VS Code | Already set up | The mobile repo gets its own session. |
| The backend running locally | `lineup-backend`, port 8080 | Not needed until M06. |
| A real mid-range Android phone | Optional now | The spec asks for one before shipping (M24). |
| Expo account (free), Apple Developer Program, Google Play Console | Later | Only for M27 and M28. Nothing in setup needs them. |

The four repos sit side by side:

```text
~/Desktop/lineup/
├── lineup-backend/    exists
├── lineup-web/        exists, this guide lives here
├── lineup-scraper/    exists
└── lineup-mobile/     you create this
```

---

## Part 1 — One-time setup

### Step 1 — Create the folder and open a session

1. 🖐️ In Finder, open `~/Desktop/lineup/` and create a new folder named exactly **`lineup-mobile`**.
2. 🖐️ In VS Code: **File → Open Folder…** → `lineup-mobile`.
3. 🖐️ Open Claude Code in that window. This is **the mobile session**: every ⌨️ prompt below goes here, never into the web session.

👀 Claude Code's working directory is `…/lineup/lineup-mobile`, and the folder is empty.

### Step 2 — Scaffold the Expo app

⌨️ Type in the mobile session:

```text
This folder is the new lineup-mobile repo: the Expo React Native client of Lineup, next to ../lineup-web and ../lineup-backend. Scaffold it now:

1. Run create-expo-app (latest) into this folder with the default template (Expo Router + TypeScript) and npm. The folder is empty apart from hidden system files; if the tool refuses it, scaffold into a temporary folder beside this one, move everything in, and delete the temporary folder.
2. Don't run reset-project and don't change any generated code. Phase M01 cleans it up.
3. Check it: npx expo-doctor, npx tsc --noEmit and npm run lint.
4. Report the Node and npm versions, the Expo SDK, React Native and React versions, whether the New Architecture is on, and whether the template made a git repo, an AGENTS.md or a CLAUDE.md.

Don't start the dev server and don't commit.
```

👀 You get back a short report with the versions, and the three checks pass. **Write down** whether an `AGENTS.md` or `CLAUDE.md` was created: Step 8 needs it.

### Step 3 — Git and GitHub

⌨️ Type in the mobile session:

```text
Make this folder a git repo on the main branch (keep the template's repo if it made one), create a private GitHub repo named lineup-mobile with gh, commit everything as "chore: scaffold Expo app" and push. Never add a co-author line to a commit, here or later.
```

👀 The repo is on GitHub with one commit on `main`.

### Step 4 — Give the mobile session read access to web and backend

1. 🖐️ In VS Code's file explorer, create a folder named **`.claude`** at the root of `lineup-mobile`. It starts with a dot, so Finder hides it; VS Code shows it.
2. 🖐️ Inside it, create **`settings.json`** and paste:

   ```json
   {
     "permissions": {
       "additionalDirectories": ["../lineup-web", "../lineup-backend"],
       "deny": [
         "Edit(../lineup-web/**)",
         "Write(../lineup-web/**)",
         "Edit(../lineup-backend/**)",
         "Write(../lineup-backend/**)"
       ],
       "allow": ["WebSearch"]
     },
     "hooks": {
       "Notification": [
         {
           "matcher": "permission_prompt",
           "hooks": [
             {
               "type": "command",
               "command": "osascript -e 'display notification \"Claude senden onay bekliyor!\" with title \"Claude Code\" sound name \"Glass\"'"
             }
           ]
         },
         {
           "matcher": "idle_prompt",
           "hooks": [
             {
               "type": "command",
               "command": "osascript -e 'display notification \"Claude yanıtını tamamladı, senden talimat bekliyor.\" with title \"Claude Code\" sound name \"Glass\"'"
             }
           ]
         }
       ],
       "Stop": [
         {
           "hooks": [
             {
               "type": "command",
               "command": "afplay /System/Library/Sounds/Glass.aiff"
             }
           ]
         }
       ]
     }
   }
   ```

   What it does:

   - `additionalDirectories` lets the session read the other two repos.
   - `deny` stops it from ever writing to them.
   - `hooks` are your web notifications, copied as they are.
   - The web's Playwright permissions are left out: the mobile app doesn't run in a browser.

3. 🖐️ Close the Claude Code session and open a new one in the same window, so it loads the file.

⌨️ Type in the mobile session:

```text
Read ../lineup-web/context/project-overview.md and ../lineup-backend/src/contract/constants.ts. Tell me the first heading of the first file and the value of ROUND_MS in the second. Don't change anything.
```

👀 It answers "Lineup Project Specifications" and `15_000`. If it can't read them, recheck the folder names in `settings.json`.

### Step 5 — Copy the shared context files

🖐️ In Finder, create a folder named `context` in `lineup-mobile`, and inside it three empty folders: `docs`, `features`, `fixes`.

🖐️ Copy these files. Use Finder copy-paste (⌘C, then ⌘V). Don't drag: dragging between folders can move a file instead of copying it.

| # | Copy from `lineup-web/` | Paste into `lineup-mobile/` | Edit? |
| --- | --- | --- | --- |
| 1 | `context/project-overview.md` | `context/project-overview.md` | **Never.** It must stay identical in all repos. |
| 2 | `context/coding-standards.md` | `context/coding-standards.md` | No. It already names `coding-standards-mobile.md` (Step 11). |
| 3 | `context/ai-interaction.md` | `context/ai-interaction.md` | No. It already says how mobile is tested (simulator, then a real mid-range Android). |
| 4 | `context/monetization.md` | `context/monetization.md` | No. |
| 5 | `context/theme.md` | `context/theme.md` | No. The sound spec, the fairness rules and every screen state apply to both clients. |
| 6 | `context/docs/mobile-todo.md` | `context/todo.md` | **Rename it to `todo.md`** after pasting. It is the mobile build plan, M01–M28. |

**Not copied, and why:**

| Web file | Why not |
| --- | --- |
| `current-feature.md` | It holds the web's history. Mobile starts empty (Step 7). |
| `README.md` | Mobile writes its own (Step 13). |
| `coding-standards-web.md` | Next.js rules. Mobile reads it as a reference to write its own (Step 11). |
| `docs/contract.md` | Out of date. The contract arrives as code (the copied schemas), and the backend's `src/contract/` is readable directly. |
| Everything else in `docs/`, plus `features/`, `fixes/` and `screenshots/` | Web history and references. Readable through Step 4 when a phase needs them. |
| `AGENTS.md` | It points at the Next.js docs. |

### Step 6 — Check the todo file

🖐️ Open `lineup-mobile/context/todo.md`.

👀 It starts with `# Lineup — Mobile Build Phases`, and its first unchecked line is **Phase M01 — Repo & Scaffold**.

### Step 7 — Create `context/current-feature.md`

🖐️ Create `context/current-feature.md` and paste:

```markdown
# Current Feature

<!-- Feature Name -->

## Status

<!-- Not Started|In Progress|Completed -->

Not Started

## Goals

<!-- Goals & requirements -->

## Notes

<!-- Any extra notes -->

## History

<!-- Keep this updated. Earliest to latest -->
```

### Step 8 — Write `CLAUDE.md`

The scaffold may have made its own `CLAUDE.md`, as you noted in Step 2. If so, replace its contents. If not, create the file at the root of `lineup-mobile`.

🖐️ Paste:

````markdown
# Lineup — Mobile

Know the XI. Guess the Squad.

## Architecture

Three separate repositories, one backend:

| Repo             | Stack             | Role                                                    | Deploys to          |
| ---------------- | ----------------- | ------------------------------------------------------- | ------------------- |
| `lineup-backend` | NestJS            | REST, auth, Socket.IO, Prisma, rules engine, ingestion  | Railway / Fly.io    |
| `lineup-web`     | Next.js           | Browser client — renders and transmits input            | Vercel              |
| `lineup-mobile`  | Expo React Native | iOS + Android client — renders and transmits input      | EAS → both stores   |

Both clients talk to the same backend, so a browser player and a mobile player share one matchmaking pool.

**This repo** is the iOS and Android client. It speaks the same two protocols as the web: REST for auth, catalog, solo and profile, and Socket.IO for duels. The backend can't tell the two clients apart.

**No code is shared between repos.** No package, no submodule, no cross-repo import, and this repo must build with the other two deleted. Pure TypeScript the web already has (schemas, types, helpers, their tests) is **copied in** and owned here from then on; every copy is listed in `context/web-carryover.md`. Components are never copied: they are rebuilt natively, with the web as the reference.

**Read-only references.** `../lineup-web` and `../lineup-backend` are readable from this session (`.claude/settings.json`). Read them to mirror behaviour, states, copy and the contract. Never edit them, never import from them. When the web and the backend disagree, the backend's `src/contract/` is right.

Build order: web → backend → **mobile**. Both other repos are far ahead; the backend is done for gameplay.

## Context Files

- @context/project-overview.md
- @context/coding-standards.md
- @context/coding-standards-mobile.md
- @context/ai-interaction.md
- @context/current-feature.md
- @context/monetization.md
- @context/theme.md
- @context/design-mobile.md

`project-overview.md` is the shared spec and must stay identical in all repos. When it changes, it changes everywhere.

@context/todo.md is for developer-side use. **Do not modify the project context based on this file.**

## Commands

Set up in M01:

- **Dev server** (Metro, for the dev build): `npx expo start`
- **iOS dev build**: `npx expo run:ios`
- **Android dev build**: `npx expo run:android`
- **Lint**: `npm run lint`
- **Typecheck**: `npm run typecheck`
- **Test**: `npm test`
- **Build check** (bundles both platforms): `npm run build`

The backend runs at http://localhost:8080 and the web at http://localhost:3000. The iOS Simulator reaches the Mac as `localhost`, the Android emulator as `10.0.2.2`, and a real phone through the Mac's network address.

**IMPORTANT:**

- **Do not add 'co-authored by Claude'** to any commit message
- History entries in `current-feature.md` must not exceed 75 characters
- Do not edit `todo.md` unless told to via prompt or skill
- When running `/feature complete`, ask once whether to tick the phase in `todo.md` in the same commit (default yes)
- No game logic in this client — the backend is authoritative, always. No mock adapter, no copy of the rules
- The squad is never requested, stored or logged; only revealed players arrive
- Manual steps are mine: `.env.local` edits, starting or restarting the backend, Metro or a simulator, rebuilding the dev build, and store or account set-up. Stop, say exactly what to do, and wait, unless I tell you to do it yourself
- After a `/code-review`, repeats, design points and out-of-scope findings become follow-up notes in the spec; don't suggest running the review again
````

If the scaffold created an **`AGENTS.md`**, add one more line to the Context Files list: `- @AGENTS.md`. Expo writes it to point the AI at its current docs, the way Next.js's does in the web repo.

### Step 9 — Copy the workflow skills and agents

🖐️ In VS Code's explorer, create `.claude/skills/` and `.claude/agents/` inside `lineup-mobile/.claude/`. Then copy:

| # | Copy from `lineup-web/` | Paste into `lineup-mobile/` |
| --- | --- | --- |
| 1 | `.claude/skills/feature/` (the whole folder) | `.claude/skills/feature/` |
| 2 | `.claude/skills/todo/` (the whole folder) | `.claude/skills/todo/` |
| 3 | `.claude/skills/research/` | `.claude/skills/research/` |
| 4 | `.claude/skills/cleanup/` | `.claude/skills/cleanup/` |
| 5 | `.claude/skills/turkish/` | `.claude/skills/turkish/` |
| 6 | `.claude/skills/README.md` | `.claude/skills/README.md` |
| 7 | `.claude/agents/code-scanner.md` | `.claude/agents/code-scanner.md` |
| 8 | `.claude/agents/refactor-scanner.md` | `.claude/agents/refactor-scanner.md` |
| 9 | `.claude/agents/convention-auditor.md` | `.claude/agents/convention-auditor.md` |
| 10 | `.claude/agents/README.md` | `.claude/agents/README.md` |

**Don't copy:**

- `ui-reviewer.md`: it drives a browser with Playwright;
- `settings.json`: Step 4 wrote the mobile one;
- `settings.local.json`: your personal approvals from the web session.

🖐️ Close and reopen the Claude Code session, so it picks up the skills.

### Step 10 — Adapt the skills and agents

⌨️ Type in the mobile session:

```text
Adapt the workflow skills and agents I copied from lineup-web to this Expo repo. Change only what is web-specific; keep everything else word for word.

1. .claude/skills/todo/actions/spec.md: spec files are named phase-m<NN>-<kebab-title>.md (phase-m01-repo-scaffold.md; split specs phase-m13a-…). The Verification line says "run it on the iOS Simulator and the Android emulator, and what to tap" instead of "what to click in the browser". Keep "each spec ends in a state where npm run build passes". Add one rule: a spec names the web files it mirrors (from the Web References table in todo.md) and the copy list the phase starts with, if any.
2. .claude/skills/feature/actions/manual.md: the browser, Incognito, DevTools and Playwright become the iOS Simulator, the Android emulator, a fresh install or cleared app data, React Native DevTools (network and logs) and Maestro. Keep the backend parts (curl, Prisma Studio). Examples use M ids (M14 → m14).
3. .claude/skills/feature/actions/test.md: still Vitest; components are not unit tested.
4. .claude/skills/cleanup/SKILL.md: step 8 compares .env.example with .env.local (EXPO_PUBLIC_ names only). Add a step: check that context/web-carryover.md lists every file that came from the web.
5. .claude/agents/code-scanner.md: an Expo React Native app, not a Next.js app. Add checks: the session token lives only in expo-secure-store; no secret in an EXPO_PUBLIC_ variable; no squad data in logs; no fetch outside src/lib/api/; listeners, timers and sockets cleaned up on unmount and on app background.
6. .claude/agents/convention-auditor.md: the same template rules, without the 'use client' checks. Exempt folders are src/components/ui/, src/components/dev/ and src/app/dev/. Expo Router's _layout.tsx files follow the template too.
7. .claude/agents/README.md and .claude/skills/README.md: list only what is in this repo.
8. Add .claude/skills/turkish/ and context/docs/tr/ to .git/info/exclude, as lineup-web does, so they never reach git.

Show me a short list of what changed in each file. Don't commit.
```

👀 A list of changes, file by file. Skim it: nothing outside the eight points should have changed.

### Step 11 — Write `context/coding-standards-mobile.md`

⌨️ Type in the mobile session:

```text
Write context/coding-standards-mobile.md, the Expo stack file that context/coding-standards.md already points to. Model it on ../lineup-web/context/coding-standards-web.md: same section order, same tone, and keep every rule that still applies. Read CLAUDE.md, context/project-overview.md and context/coding-standards.md first. It must say:

1. Structure: src/app/ with Expo Router, paths mirroring the web routes (/, /sign-in, /play, /play/solo, /play/duel, /profile, /archive, /pro, /dev/*); src/components/[feature]/; src/hooks/; src/lib/api/ (the only place fetch appears); src/lib/api/socket/; src/types/; src/styles/. A file copied from the web keeps its web path.
2. The API client: the ApiClient and DuelClient interfaces with one real implementation and no mock; every response parsed with this repo's Zod schemas; the base URL from EXPO_PUBLIC_API_URL; the session token read from the set-auth-token response header, kept in expo-secure-store and sent as Authorization: Bearer; no cookies.
3. Data: TanStack Query, with focusManager wired to AppState and onlineManager to NetInfo. The live duel is the useDuel reducer, as on web; no store library. Never poll for state the socket pushes.
4. Components: the web's template word for word (React imported first, type Props, an arrow const, a default export) and the web's split rules (one component per file, parts in a kebab-case subfolder, shared parts top-level, styles.ts and shared.ts, props types other files import). src/components/ui/, src/components/dev/ and src/app/dev/ are exempt the same way. No 'use client': it means nothing in React Native.
5. Styling: NativeWind classes on the theme from context/design-mobile.md. style= or StyleSheet only for values known at run time, Reanimated styles, and what NativeWind can't express, with a one-line comment saying which. No hard-coded colours.
6. Motion: Reanimated. Reduced motion is applied per component through one hook. The clock's sweep is linear and never stops under reduced motion.
7. Native rules: portrait only; safe areas on every screen; game screens disable the back swipe and send Android's back button to the quit or forfeit dialog; the guess input and the pitch stay visible above the keyboard; 44pt minimum touch targets; text scaling capped (maxFontSizeMultiplier) only on fixed-size game pieces; haptics and sound only double what the screen already shows.
8. Realtime: socket.io-client, connected once per duel; the handshake sends the gateway token and PROTOCOL_VERSION. The socket can drop when the app goes to the background, and the server's 20-second reconnect window still applies.
9. The reference rule: ../lineup-web and ../lineup-backend are read-only references. Never import from them. A file this repo needs is copied in, owned here, and listed in context/web-carryover.md.
10. Testing: Vitest in Node for lib/ and hook helpers; the copied *.test.ts files stay. No component tests. Maestro for flows. Claude's own visual checks use simulator screenshots (xcrun simctl io booted screenshot, adb exec-out screencap -p), read back as images.
11. Checks every phase passes: npm run lint, npm run typecheck, npm test, npm run build, npx expo-doctor.
12. Current APIs: Expo and React Native change quickly. Check the current docs (Context7) before using an API, and install native packages with npx expo install, so the versions match the SDK.

Keep it under about 170 lines. Show me the file when it's written, and don't commit.
```

👀 The file is about the length of the web's `coding-standards-web.md` and covers the 12 points. Read it properly: every phase spec reads it.

### Step 12 — Write `context/design-mobile.md`

This is the design brief every UI phase reads. Most of "look more professional than the web on a phone" is decided here.

⌨️ Type in the mobile session:

```text
Write context/design-mobile.md: how the web's "Matchday Sticker" look becomes a native iOS and Android app that feels made for phones, not a shrunk website. Every UI phase reads it. context/theme.md stays the behaviour reference; this file decides the look.

Read first, all in ../lineup-web (read-only):
- src/styles/tokens.css and src/styles/theme.css: the palette and colour roles
- src/styles/classes.ts: type roles, buttons, tiles, chips, the press-into-shadow effect
- src/app/layout.tsx and src/app/globals.css: Archivo widths and Inter
- src/components/ui/: the kit
- context/screenshots/notes.md, and the reference images in context/screenshots/ it names

The file must cover:
1. The look: light only, cream base, pastel blocks (lavender, mint, butter, coral), 2px ink outlines, hard offset shadows with no blur, tilted stickers, chunky Archivo headings, Lucide icons (lucide-react-native).
2. Tokens: every web colour and role under the same name, with hex values (work out the color-mix() roles), the type roles at phone sizes (the web's base sizes, not the md: ones), spacing, radii and shadow offsets.
3. The user's standing preferences from the web:
   - pages are open columns of ruled sections, never one box around the page;
   - the game is one united board (scoreboard, turf, rail), with no separate white cards;
   - actions are buttons (secondary), not underlined text links;
   - the pitch is always upright;
   - you are blue and the opponent orange, never red against green;
   - the clock goes normal → warning amber (thicker) → critical red (thicker, pulsing);
   - new colours are the user's call: suggest, don't decide.
4. Native patterns that make it look professional: a bottom tab bar in the sticker style; screen headers; bottom sheets in place of the web's popovers and selects; native-feeling dialogs; press feedback that sinks into the shadow with a light haptic; pull to refresh on lists; skeletons the size of their content; safe areas; keyboard handling on the game screen (the rail becomes a band above the keyboard and the pitch stays in view); 8pt spacing; 44pt targets; one screen-transition style.
5. How hard shadows are drawn on both platforms (React Native's boxShadow on the New Architecture, or a fallback), and how Archivo's widths are loaded (the static files in assets/fonts/).
6. A screen-by-screen sketch (ASCII is fine): Welcome, the Play steps, the solo and duel game, Summary, Lobby, Profile, Archive, Pro and Sign in. Say what sits where on a 390×844 phone, and what changes on a 375×667 one.

Keep it practical, under about 250 lines, with no code. Show me the file and wait; I'll review it before anything is built.
```

👀 Review it as you reviewed the web redesign specs: palette and type match the web, and the sketches read as an app rather than a website. Ask for changes until you're happy. Every UI phase builds on this file.

### Step 13 — Write `context/README.md`

⌨️ Type in the mobile session:

```text
Write context/README.md for this repo, modelled on ../lineup-web/context/README.md.
- Loaded on startup: project-overview.md, coding-standards.md, coding-standards-mobile.md, ai-interaction.md, current-feature.md, monetization.md, theme.md, design-mobile.md, todo.md.
- Read on demand: web-carryover.md (from M02), docs/, features/, fixes/, research/.
- Say that ../lineup-web and ../lineup-backend are readable references that are never edited.
- Don't mention screenshots/ or coding-standards-web.md. Mention AGENTS.md only if this repo has one.
```

### Step 14 — Match the formatting with the web

1. 🖐️ Copy `lineup-web/.prettierrc` to `lineup-mobile/.prettierrc`. It's a hidden file, so use VS Code's explorer: right-click → Copy, then Paste in the mobile window.
2. 🖐️ Create `lineup-mobile/.prettierignore` and paste:

   ```text
   node_modules
   .expo
   dist
   ios
   android
   package-lock.json

   # Project docs are maintained by hand, not formatted
   context
   .claude
   *.md
   ```

M01 installs Prettier and adds the `format` script. This step only puts the config in place.

### Step 15 — Download the fonts

The web loads Archivo as one variable font and stretches its width (`font-stretch-semi-expanded`, `font-stretch-expanded`). React Native can't vary a font's width, so mobile ships one file per width and weight. Inter needs no download: M03 installs it as a package.

1. 🖐️ Open https://fonts.google.com/specimen/Archivo → **Get font** → **Download all**, and unzip it.
2. 🖐️ In Finder, create `lineup-mobile/assets/fonts/` (the scaffold already made `assets/`).
3. 🖐️ From the unzipped `static/` folder, copy these four files into `assets/fonts/`:

   | File | Used for (web class) |
   | --- | --- |
   | `Archivo_SemiExpanded-ExtraBold.ttf` | Titles, section and card titles, stickers, the room code (`TYPE_TITLE`, `TYPE_SECTION`, `TYPE_CARD_TITLE`, `TYPE_STICKER`, `TYPE_ROOM_CODE`) |
   | `Archivo_Expanded-Black.ttf` | Every number: the clock, the score, the stats (`TYPE_NUMBER`) |
   | `Archivo_Expanded-ExtraBold.ttf` | The large display headline (`TYPE_DISPLAY` at large sizes) |
   | `Archivo-Bold.ttf` | Titles over ~20 characters (`TYPE_TITLE_LONG`) |

4. 🖐️ Copy `OFL.txt` from the zip's top folder into `assets/fonts/` too. It's the font's licence, and shipping it with the files is enough.

If a file name differs slightly in the download, pick the one with the same width (SemiExpanded, Expanded, or none) and weight. M03 wires them up and may drop one it doesn't need.

### Step 16 — Review and commit the setup

⌨️ Type in the mobile session:

```text
Check this repo against ../lineup-web/context/docs/mobile-repo-setup.md § Checklist and tell me anything missing. Then run npm run lint and npx tsc --noEmit, commit everything as "chore: add context, workflow skills and project docs" with no co-author line, and push to main.
```

⌨️ Then type:

```text
/todo current
```

👀 It reports **Phase M01 — Repo & Scaffold**. Setup is done.

---

## Part 2 — The per-phase loop

Every phase, exactly as in `lineup-web`:

| Step | You type | What happens |
| --- | --- | --- |
| 1 | `/todo current` | Names the next phase: the first `- [ ]` line. |
| 2 | `/todo spec` | Writes `context/features/phase-mNN-….md`. Read it, and change it before loading. |
| 3 | `/feature load <spec>` | Copies the spec into `current-feature.md`. |
| 4 | `/feature start` | Creates `feature/<name>` and implements, then runs the checks. |
| 5 | `/feature review` | Checks the goals, code quality and scope. |
| 6 | `/feature test` | Adds Vitest tests where there is real logic. |
| 7 | `/feature complete` | Commits (after you approve), merges to `main`, deletes the branch and pushes. It asks to tick the phase in `todo.md` in the same commit. |

`/code-review medium` fits between 6 and 7 as on web, with the same rule: one run, and repeats become follow-ups.

### A phase marked `(copy list X)`

Do the copy **after `/feature load` and before `/feature start`**. The pasted files then land on the phase's branch. Each list is in Part 3 below, with the exact from → to paths.

### How a mobile phase proves it works

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npx expo-doctor` all pass.
- The phase runs on **both** the iOS Simulator and the Android emulator.
- Claude takes screenshots of the simulators and reads them back, the mobile counterpart of the web's B5 checks.
- From M16, a duel is proven **cross-platform**: one player is the web app in a browser at http://localhost:3000, the other is the simulator. That is the spec's milestone.
- Before shipping (M24), a real mid-range Android phone.

### When the phases need you

| Phase | What you do, when Claude asks |
| --- | --- |
| M01 | Open the iOS Simulator and the Android emulator, and let the first dev build install. Optionally, approve installing Maestro, so Claude can tap through screens itself. |
| Any phase that adds a native package (M03 fonts, M06 secure storage, M08 SVG, M12 audio and haptics…) | Rebuild the dev build. A JavaScript-only change reloads by itself; a native one doesn't. |
| M06 | Create `.env.local` with the `EXPO_PUBLIC_API_URL` line Claude gives you, and start the backend (`lineup-backend`, port 8080). |
| M07, M19 | Check your mailbox, or the backend log, for the verification mail. The link opens the web's `/profile`, which is expected. |
| M16–M18 | Be the second player: the web app in a browser, or a second simulator. |
| M23 | Turn on VoiceOver (iOS) and TalkBack (Android). |
| M24 | A real Android phone with USB debugging on. |
| M27 | An Expo account, the Apple Developer Program and the Google Play Console. |
| M28 | The backend deployed (B45) and the web on the shared domain (W35). |

### What M01 should settle

`/todo spec` writes M01. Make sure its spec decides these, because every later phase builds on them:

1. **Template cleared:** the example screens, components, hooks and `constants/` go, and `src/app/` is ready for the web's paths.
2. **`@/` points to `src/`**, in `tsconfig.json` and in Vitest (M02 adds Vitest).
3. **Scripts:** `lint`, `typecheck` (`tsc --noEmit`), `test`, `format`, and `build` as an `expo export` for iOS and Android. The copied skills then keep saying "npm run build passes".
4. **ESLint** matches the web's two template rules: an empty `Props` type is allowed, and an unused `React` import is ignored.
5. **A development build** (`expo-dev-client`), not Expo Go: the audio library in M12 needs one, and so does every professional app. Native folders are generated (`ios/`, `android/`) and kept out of git.
6. **`app.json`:**
   - name "Lineup", scheme `lineup`, portrait, light interface style;
   - `ios.supportsTablet: false`, so iPad runs the phone layout;
   - the New Architecture on;
   - the bundle ids, for example `gg.lineup.app` (your call).
7. **Verification:** the blank app opens on both simulators, with a screenshot of each.

---

## Part 3 — Copy lists

**General rule: every file keeps its path.** A file at `lineup-web/src/lib/countdown.ts` is pasted at `lineup-mobile/src/lib/countdown.ts`. Create any missing folder first. Copy with ⌘C / ⌘V in Finder, never by dragging.

### Copy list A — Core (phase M02), 139 files

| # | From `lineup-web/` | To `lineup-mobile/` | Copy | Leave out |
| --- | --- | --- | --- | --- |
| A1 | `src/lib/api/schemas/` | `src/lib/api/schemas/` | all 18 others | `catalog.test.ts` (it reads the web mock) |
| A2 | `src/types/` | `src/types/` | all 28 others | `theme-preview.ts` (web dev page only) |
| A3 | `src/lib/` (files directly in it, **not** its subfolders) | `src/lib/` | all 65 others | `entrance.ts` and `entrance.test.ts` (they use `motion`), and four tests that read the web mock: `duel-session.test.ts`, `landing.test.ts`, `landing-demo.test.ts`, `match-header.test.ts` |
| A4 | `src/lib/api/` (files directly in it) | `src/lib/api/` | these 11: `client.ts`, `duel-client.ts`, `duel-emitter.ts`, `duel-emitter.test.ts`, `protocol.ts`, `retry.ts`, `retry.test.ts`, `session-loss.ts`, `session-loss.test.ts`, `unwrap.ts`, `unwrap.test.ts` | the rest. `config*` and `pro-switch*` come in list B; `register*` and `index.ts` select the mock, and mobile writes its own `index.ts` in M06 |
| A5 | `src/lib/dev/` | `src/lib/dev/` | these 7: `samples.ts`, `canvas-states.ts`, `canvas-states.test.ts`, `profile-states.ts`, `profile-states.test.ts`, `archive-states.ts`, `archive-states.test.ts` | `route.ts`, `route.test.ts` (Next.js), `landing-states.ts` (the web mock) |
| A6 | `src/styles/` | `src/styles/` | these 4: `motion.ts`, `sound.ts`, `sound.test.ts`, `contrast.ts` | `classes.ts` and its test (web Tailwind), `tokens.css`, `theme.css` (rebuilt in M03), `motion.test.ts` and `contrast.test.ts` (they scan web CSS files) |
| A7 | `src/components/game/` | `src/components/game/` | `competition-kind.ts`, `competition-kind.test.ts`, `shirt.ts` | every `.tsx` |
| A8 | `src/components/pitch/person.ts` | `src/components/pitch/person.ts` | this one file | — |
| A9 | `src/components/play/filter-icons.ts` | `src/components/play/filter-icons.ts` | this one file | — |
| A10 | `vitest.config.mts` (repo root) | `vitest.config.mts` (repo root) | this one file | — |

A7–A9 are plain SVG path data and lookup tables, with no markup. M08 and M13 draw them with `react-native-svg`.

**What M02 does with them:**

- installs what they import (`zod`, `clsx`, `tailwind-merge`, Vitest);
- moves two types that the web keeps inside components into `src/types/`: `GuessInputStatus` from `GuessInput.tsx` and `QuitDialogCopy` from `QuitDialog.tsx` (four copied files import them);
- checks that `URL`, `URLSearchParams` and `Intl` work on Hermes, the React Native engine;
- creates `context/web-carryover.md`, the ledger of every copied file.

### Copy list B — API and data hooks (phase M06), 24 files

| # | From `lineup-web/` | To `lineup-mobile/` | Copy | Leave out |
| --- | --- | --- | --- | --- |
| B1 | `src/lib/api/http/` | `src/lib/api/http/` | `api-client.ts`, `transport.ts`, `transport.test.ts` | `api-client.test.ts` (it reads the web mock) |
| B2 | `src/lib/api/` (files directly in it) | `src/lib/api/` | `config.ts`, `config.test.ts`, `pro-switch.ts`, `pro-switch.test.ts` | — |
| B3 | `src/hooks/` | `src/hooks/` | these 15: `use-auth.ts`, `use-auth.test.ts`, `use-archive.ts`, `use-catalog-overview.ts`, `use-filter-options.ts`, `use-player-directory.ts`, `use-player-directory.test.ts`, `use-pro.ts`, `use-profile.ts`, `use-solo-allowance.ts`, `use-changed-since-mount.ts`, `use-cooldown-end.ts`, `use-image-fallback.ts`, `use-seconds-left.ts`, `use-today.ts` | the rest. They come in later lists, or are rebuilt (`use-motion-policy`, `use-entrance`, `use-demo-playback`, `use-start-navigation`) |
| B4 | `src/components/providers/` | `src/components/providers/` | `query-client.ts`, `query-client.test.ts` | `QueryProvider.tsx` (rebuilt) |

M06 then turns the cookie into the bearer token, renames the env variable, drops the mock flags and writes a real-only `src/lib/api/index.ts`.

### Copy list C — Sound (phase M12), 8 files

| # | From `lineup-web/` | To `lineup-mobile/` |
| --- | --- | --- |
| C1 | `src/lib/sound/` (all 6 files) | `src/lib/sound/` |
| C2 | `src/hooks/use-sound.ts` | `src/hooks/use-sound.ts` |
| C3 | `src/hooks/use-game-sounds.ts` | `src/hooks/use-game-sounds.ts` |

M12 points the engine at a native Web Audio library (Software Mansion's `react-native-audio-api` is the likely choice; the spec confirms it). The cues stay synthesized, as `theme.md` § Sound requires.

### Copy list D — Solo run (phase M14), 1 file

| # | From `lineup-web/` | To `lineup-mobile/` |
| --- | --- | --- |
| D1 | `src/hooks/use-solo-run.ts` | `src/hooks/use-solo-run.ts` |

### Copy list E — Socket client (phase M16), 4 files

| # | From `lineup-web/` | To `lineup-mobile/` |
| --- | --- | --- |
| E1 | `src/lib/api/socket/` (all 4 files) | `src/lib/api/socket/` |

### Copy list F — Duel hook (phase M17), 1 file

| # | From `lineup-web/` | To `lineup-mobile/` |
| --- | --- | --- |
| F1 | `src/hooks/use-duel.ts` | `src/hooks/use-duel.ts` |

### Never copied

- `src/lib/api/mock/`: it holds the rules, and mobile has no mock.
- Every `.tsx` file, `src/app/`, `src/components/ui/`, `globals.css`, `tokens.css`, `theme.css` and `classes.ts`: rebuilt natively.
- `public/mock/`: the mock's images. The real backend sends absolute image URLs.

---

## Keeping the copies honest later

The web and mobile copies drift unless someone moves them together:

- **Contract changes** go backend → web → mobile, as three separate tasks (`ai-interaction.md` § Working Across Repos). `context/web-carryover.md` shows which mobile file mirrors which web file.
- **A breaking socket change** bumps `PROTOCOL_VERSION` in all three repos. Mobile users stay on old builds for weeks, so the backend accepts N and N-1.
- **A web fix in a copied helper** is a one-line follow-up in mobile: paste the new version and run `npm test`.

---

## Final repo shape

```text
lineup-mobile/
├── CLAUDE.md
├── AGENTS.md                        only if the scaffold made one
├── app.json  package.json  tsconfig.json  vitest.config.mts
├── .prettierrc  .prettierignore
├── .claude/
│   ├── settings.json                reads web and backend, writes neither
│   ├── skills/  feature  todo  research  cleanup  turkish (git-excluded)
│   └── agents/  code-scanner  refactor-scanner  convention-auditor
├── assets/
│   └── fonts/                       Archivo widths + OFL.txt
├── context/
│   ├── project-overview.md          identical in all repos
│   ├── coding-standards.md          shared
│   ├── coding-standards-mobile.md   Step 11
│   ├── design-mobile.md             Step 12
│   ├── ai-interaction.md
│   ├── monetization.md
│   ├── theme.md                     sound, rules, screen states
│   ├── current-feature.md
│   ├── todo.md                      M01–M28
│   ├── README.md                    Step 13
│   ├── web-carryover.md             from M02
│   ├── docs/
│   ├── features/                    phase specs land here
│   └── fixes/
└── src/                             grows phase by phase
    ├── app/                         Expo Router, web paths
    ├── components/
    ├── hooks/
    ├── lib/   api/  api/http/  api/socket/  dev/  sound/
    ├── styles/
    └── types/
```

## Checklist

- [ ] Xcode with a simulator, Android Studio with an emulator
- [ ] `lineup-mobile` created and scaffolded; expo-doctor, tsc and lint pass (Step 2)
- [ ] GitHub repo created, first commit pushed (Step 3)
- [ ] `.claude/settings.json` written; the session reads web and backend (Step 4)
- [ ] Five context files copied unchanged, `mobile-todo.md` pasted as `context/todo.md` (Steps 5–6)
- [ ] `current-feature.md` and `CLAUDE.md` written (Steps 7–8)
- [ ] Skills and agents copied and adapted; turkish git-excluded (Steps 9–10)
- [ ] `coding-standards-mobile.md`, `design-mobile.md` and `context/README.md` written and reviewed (Steps 11–13)
- [ ] `.prettierrc` and `.prettierignore` in place (Step 14)
- [ ] Four Archivo files and `OFL.txt` in `assets/fonts/` (Step 15)
- [ ] Setup committed and pushed; `/todo current` reports M01 (Step 16)
