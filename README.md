# Lineup Web

A real-time football trivia game built with Next.js, React and TypeScript, for fans who can still name a starting XI.

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![React](https://img.shields.io/badge/React-19-149eca)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
[![Live demo](https://img.shields.io/badge/demo-live-brightgreen)](https://play-lineup.vercel.app)

## Overview

Lineup shows a real historical match, and players name one team's starting XI against a 15-second clock, solo or in a live 1v1 duel. It was built to learn how to keep a real-time game fair when two players compete from different browsers. This repository is the **Next.js** and **TypeScript** front end: it uses a **REST API** and **WebSocket** events from a separate [NestJS backend](https://github.com/yunuskrt/lineup-backend), which makes every game decision.

## Demo

**[play-lineup.vercel.app](https://play-lineup.vercel.app)**: play as a guest, no sign-up needed. The backend sleeps when nobody is playing, so the first visit can take up to a minute.

![A live duel on AC Milan's XI from the 2005 Champions League final: five of eleven players named, two in blue by you and three in orange by the opponent](context/docs/duel.png)

_A live duel on AC Milan's XI from the 2005 Champions League final. Crests and photos belong to their owners._

## Features

- **Runs live 1v1 duels** over **WebSocket (Socket.IO)**, through matchmaking or a private room with a 6-character code.
- **Resumes a duel** after a page reload or a lost connection, with a countdown to the forfeit.
- **Integrates a REST API** for accounts, solo games, match search and profiles, and validates each response with **Zod** schemas.
- **Manages server state** with **TanStack Query** and live duel state with a tested **React** reducer.
- **Supports accessibility (a11y)** with keyboard-friendly controls, screen reader labels, reduced motion and automated colour contrast tests.
- **Adapts to phones and desktops** with a **responsive design** in **Tailwind CSS**, built on design tokens.
- **Works without a backend**: a mock API with a scripted opponent plays full games locally.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| Styling / UI | Tailwind CSS 4, Base UI, Motion, Lucide |
| Data / Real-time | TanStack Query, Socket.IO client, Zod |
| Audio | Web Audio API |
| Testing | Vitest, Playwright |
| Code quality | ESLint, Prettier |
| Monitoring / Hosting | Sentry, Vercel Analytics, Vercel |

## Architecture

```mermaid
flowchart LR
  UI[React components] --> Hooks[Hooks and TanStack Query]
  Hooks --> Client[Typed API client]
  Client -->|mock mode| Mock[In-memory mock API]
  Client -->|REST via /api| Proxy[Next.js proxy]
  Proxy --> API[NestJS backend]
  Client -->|Socket.IO| API
```

- **One interface, two implementations:** screens never know if they use the mock or the real API.
- **Same-origin REST:** the browser calls `/api` on this site, and the proxy forwards it to the backend.
- **No game logic in the live client:** the server owns the clock, the lives, the turns and the answers.

## Getting Started

**Prerequisites:** Node.js 22.12 or newer, and npm.

```bash
git clone https://github.com/yunuskrt/lineup-web.git
cd lineup-web
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No configuration is needed: the app starts in mock mode, with made-up matches.

To use the real backend, run [lineup-backend](https://github.com/yunuskrt/lineup-backend), copy the example file with `cp .env.example .env.local`, and set `NEXT_PUBLIC_API_MODE` to `real`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_MODE` | Chooses the mock API or the real one |
| `NEXT_PUBLIC_API_URL` | Address of the backend, needed in real mode |
| `PROXY_SECRET` | Proves to the backend that a request came through the proxy (server only) |
| `NEXT_PUBLIC_SENTRY_DSN` | Where browser errors are sent; none are sent without it |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | Names the environment in error reports |
| `NEXT_PUBLIC_MOCK_TIER` | Plan that new mock players get |
| `NEXT_PUBLIC_MOCK_PRO_ENABLED` | Turns the Free and Pro split on or off in mock mode |

## Testing

```bash
npm test        # unit tests (Vitest)
npm run lint    # ESLint
npm run build   # production build

npx playwright install chromium webkit   # first time only
npm run e2e     # end-to-end tests (Playwright)
```

- **Unit testing:** more than 1,800 tests cover the API clients, reducers, validation and utilities.
- **End-to-end testing:** Playwright drives two browsers through full duels, including a phone against a desktop. It runs against your local app and needs the real backend with real match data.

## Project Structure

```text
src/
  app/          Routes, layouts and error pages
  components/   UI, grouped by feature
  hooks/        Data fetching and game state
  lib/          API clients, reducers and utilities
  styles/       Design tokens, motion and contrast checks
  types/        Shared TypeScript types
e2e/            Playwright tests and helpers
```

## Deployment

Vercel builds and deploys every push to `main`. The build stops if the backend settings are missing or wrong, so a misconfigured version never goes live.

## License and Author

© Yunus Kerestecioglu. All rights reserved: you may read the code, but not reuse it.

[GitHub](https://github.com/yunuskrt) · [Website](https://yunuskerestecioglu.com)
