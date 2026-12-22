# Running denimcat locally

## First-time setup

The private games (Hyper Bloom, Tash-Kalar, King's Gate) live in a git
submodule, and the public server/client import them directly — nothing
builds or installs without it.

```sh
git clone --recurse-submodules https://github.com/amandible/denimcat.git
# or, after a plain clone:
git submodule update --init --recursive

npm install   # from the repo root — sets up every workspace
```

## Dev servers (two terminals)

```sh
# Terminal 1 — socket/HTTP server
cd packages/server
DATABASE_URL="" npm run dev

# Terminal 2 — Vite client
cd packages/client
npm run dev
```

Each prints the port it actually bound — watch the terminal and open that
URL. Neither defaults to the common 3000/5173/8080/etc.: both derive a
port deterministically from this repo's absolute path on disk (see
`scripts/dev-port.ts` and the convention noted in `~/code/CLAUDE.md`), so
they don't collide with some *other* local project's dev server. The port
is stable across restarts (it only changes if you move or re-clone the
repo), and the client and server always land one apart from each other
(server's port, then server's port + 1).

**Always pass `DATABASE_URL=""` to the dev server.** `packages/server/.env`
may hold the real Neon connection string, and the server would otherwise
read and write production rooms and accounts. The empty value wins over
`.env` (dotenv never overrides a variable that's already set) and switches
to in-memory storage; the startup line confirms it with
`persistence: in-memory only`. In-memory means every restart (including
`tsx watch` reloading on a file save) wipes all rooms and sessions — you'll
need to sign in again.

The client auto-discovers the server's port in dev (`vite.config.ts` sets
`VITE_SERVER_URL` from the same computation unless it's already set) — no
manual wiring needed. Set `VITE_SERVER_URL` yourself only to point the
client at some other server (see `docs/environment-and-deploy.md`).

## Signing in locally

With no Resend email configured and `NODE_ENV` not `production`, the
sign-in screen shows a **"Sign in now (dev)"** button after you request a
link, instead of "check your email". The link is also printed in the
server log (`[email:noop] would send ...`). For that link to point at your
local client, set `APP_BASE_URL` in `packages/server/.env` to match the
client's printed port (see above) — e.g. `APP_BASE_URL=http://localhost:26201`.
Since that port is stable for this repo on this machine, you only need to
set this once.

This shortcut is deliberately impossible in production — see
`shouldExposeDevLinks` in `packages/platform/src/auth/authService.ts`.

## Tests and typechecks

```sh
npm test                               # every workspace, from the repo root
npm run test:engine-mint-condition     # one engine (see root package.json)
cd packages/server && npx vitest run test/auth.test.ts   # one file
```

Typecheck a package with `npx tsc --noEmit -p tsconfig.json` from inside it.
Note that each package's `tsconfig.json` covers `src/` only, and vitest
strips types without checking them — so type errors in test files go
unnoticed unless they cause a runtime failure.

The client's vitest tests (`packages/client/test/`) cover only pure
logic such as route parsing; there are no component tests. Verify client
work with `npx tsc -p tsconfig.json --noEmit` and `npx vite build` in
`packages/client`, then a real pass in a browser.

To check a running server has every game registered:
`node scripts/smoke-test-server.js <baseUrl>` — pass the server's printed
port (see above); defaults to `http://localhost:4000` if omitted.
