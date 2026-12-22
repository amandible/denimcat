# Playbook

Step-by-step instructions for recurring command-line tasks — things you'd
otherwise have to ask for again each time. Add a new `##` section per
task; keep each one copy-pasteable on its own, without needing the rest
of the file for context.

## Clone a room to a hotseat room (reproduce a bug report in situ)

Given a room code from a bug report, clones that room's CURRENT state
into a brand-new room with every seat assigned to you, so you can play
out the exact reported position yourself — and confirm a fix — instead
of guessing from a description. See
`docs/guides/rooms-seats-and-identity.md`'s "Cloning a room to reproduce
a bug" section for how it works under the hood.

```sh
cd packages/server
npm run clone-room -- <roomCode>
```

For example:

```sh
npm run clone-room -- 3AJH
```

This prints the new room's code and a ready-to-open URL, e.g.:

```
Cloned "3AJH" -> "D696" (Hyper Bloom), every seat assigned to you@example.com.
Open: http://localhost:26201/hyperbloom/room/D696?hotseat=1&players=2
```

(The port comes from your local `APP_BASE_URL` — see `docs/running-locally.md` for why it's no longer a fixed 5173.)

Open that URL and sign in as yourself — every seat is already yours, so
hotseat play (one browser tab, every seat) works immediately.

Notes:
- **This always runs against production.** `DATABASE_URL`, `OWNER_EMAIL`,
  and `APP_BASE_URL` are read from `packages/server/.env`, which holds the
  real connection string — unlike running the dev server (see
  `docs/running-locally.md`), there's no in-memory fallback here, since
  the whole point is cloning a real room. There's currently no separate
  sandbox database to point this at instead.
- The clone is a one-time snapshot, not a live mirror — the source room
  keeps playing on its own, untouched, and the clone is fully playable
  (not read-only).
- To assign the clone to a different account instead of yourself, add
  `-- --admin-email someone@example.com`.
- `npm run clone-room -- --help` prints full usage.
