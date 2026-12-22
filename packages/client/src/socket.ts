import { io, type Socket } from 'socket.io-client';

// In dev, vite.config.ts sets VITE_SERVER_URL from the server's own hashed
// port (see scripts/dev-port.ts) when it isn't already set, so this literal
// is only a last-resort fallback. Always overridden in production builds
// (see docs/environment-and-deploy.md).
export const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:4000';

export function createSocket(namespace: string, token: string): Socket {
  return io(`${SERVER_URL}${namespace}`, { transports: ['websocket'], auth: { token } });
}
