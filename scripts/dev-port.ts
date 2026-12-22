/**
 * Derives a deterministic dev-server port from a seed (normally a repo's
 * absolute path), so each local project claims its own port instead of
 * colliding with other projects' defaults (3000, 5173, 8080, ...). See the
 * convention noted in ~/code/CLAUDE.md.
 */

const PORT_RANGE_START = 20000;
const PORT_RANGE_SIZE = 9000; // ports 20000-28999

export function projectPort(seed: string): number {
  let hash = 2166136261; // FNV-1a offset basis
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return PORT_RANGE_START + (Math.abs(hash) % PORT_RANGE_SIZE);
}

// Run directly with `npx tsx scripts/dev-port.ts <seed>` to check a port by hand.
if (import.meta.url === `file://${process.argv[1]}`) {
  const seed = process.argv[2];
  if (!seed || seed === '--help') {
    console.log(
      "Usage: npx tsx scripts/dev-port.ts <seed>\n\nPrints a deterministic port derived from <seed> (typically a repo's\nabsolute path), so each local project claims its own port without\ncolliding with others on this machine.",
    );
    process.exit(seed === '--help' ? 0 : 1);
  }
  console.log(projectPort(seed));
}
