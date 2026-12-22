import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { projectPort } from '../../scripts/dev-port';

// Same repo-root seed as packages/server/src/index.ts's own computation, so
// the two dev servers land on coordinated (not just independently hashed)
// ports and the client can find the server without VITE_SERVER_URL being
// set — see the port convention noted in ~/code/CLAUDE.md.
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const serverPort = projectPort(repoRoot);
const clientPort = serverPort + 1;

// Vite's `define` doesn't apply to client code in dev (build-only — see
// vite:define's isBuild check), so the computed server port is passed
// through process.env instead, which Vite's own env loading picks up as
// import.meta.env.VITE_SERVER_URL (see socket.ts). An explicit
// VITE_SERVER_URL in the environment always wins.
if (!process.env.VITE_SERVER_URL) {
  process.env.VITE_SERVER_URL = `http://localhost:${serverPort}`;
}

export default defineConfig({
  plugins: [react()],
  server: { port: clientPort },
});
