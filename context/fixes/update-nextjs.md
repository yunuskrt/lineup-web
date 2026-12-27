# Fix — Update Next.js

## Status

Completed

## Goals

- `next` and `eslint-config-next` from 16.3.6 to **16.5.3**, the newest release (17 December 2026)
- Remove the security problems `npm audit` lists for Next.js 16.3.6: two critical (image optimization with SVG files, `use cache`) and a high one in its image library, `sharp`

## Notes

- **Our code never used the two critical features.** 16.5.2 also fixes a way around `proxy.ts` with duplicate parameters, and our `/api` runs through that file
- **Breaking changes in 16.4 and 16.5:** only two experimental options were removed, and we use neither. No code had to change
- **Checked on this Mac** (2026-12-27), old and new side by side in copies of the repo:
  - 1,790 tests, lint, types, a production build and a Vercel-style build. The build guard still stops a wrong address
  - the `/api` proxy gives the same answers for 13 kinds of request: faked headers, duplicate parameters, `//` in the path, cookies, 401, 429, 503
  - in the browser with mock data: ten page checks at 1280 and 320 px, a solo run to its summary, a duel, Back and Forward on `/play`, the error screen and Reload
- **Then the other packages,** as a second fix the same day with `npm audit fix`: `zod`, `ws`, `engine.io-client`, `source-map-js` and the development tools. Only `package-lock.json` changed, and `npm audit` lists nothing
  - the same checks passed, and the new `engine.io-client` reached the staging server over WebSocket and polling
  - two packages are new, both only for development: `@isaacs/nonrecursive-glob-match` (from `minimatch`'s author) and `napi-windows-process-start-time` (from a Vite team member)
