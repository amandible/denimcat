#!/usr/bin/env -S npx tsx
/**
 * Clones an in-progress room's CURRENT state into a brand-new room, with
 * every seat pre-assigned to one admin account — so a reported bug can be
 * reproduced (and a fix confirmed) in situ, by actually playing out the
 * exact position, rather than guessing from a description. See
 * packages/platform/src/rooms/roomClone.ts for exactly what is and isn't
 * copied (notably: never the source room's player emails, so the clone
 * can't trigger a turn/game-end notification to the real players).
 *
 * The clone is NOT frozen — once you open it, you can make moves in it
 * the same as any normal room. It's a one-time snapshot, not a live
 * mirror of the source room (which keeps playing on its own, untouched).
 *
 * Usage:
 *   DATABASE_URL=... npx tsx packages/server/src/scripts/clone-room-to-hotseat.ts <roomCode> [--admin-email you@example.com]
 *
 * Arguments:
 *   <roomCode>            The source room's code, e.g. "3AJH".
 *
 * Options:
 *   --admin-email <email> Who every seat is assigned to. Defaults to
 *                         OWNER_EMAIL (the same env var the real server
 *                         uses to recognize its own owner/admin).
 *   --help                Show this message.
 */
import 'dotenv/config';
import { createDefaultRoomRepository, buildClonedRoomForHotseat, generateRoomCode, type GameModule } from '@denimcat/platform';
import { hyperBloomModule } from '../../../../private-games/other-games/server-hyperbloom/module';
import { mintConditionModule } from '../games/mint-condition/module';
import { loveTrianglesModule } from '../games/love-triangles/module';
import { tashKalarModule } from '../../../../private-games/other-games/server-tashkalar/module';
import { kingsGateModule } from '../../../../private-games/other-games/server-kingsgate/module';
import { detourModule } from '../games/detour/module';

// Every game this server knows about, by id — see registerGame in
// src/index.ts, which this mirrors (minus the socket/RoomStore wiring
// this script has no need for).
const ALL_MODULES: GameModule<any, any, any>[] = [
  hyperBloomModule,
  mintConditionModule,
  loveTrianglesModule,
  detourModule,
  tashKalarModule,
  kingsGateModule,
];

function printHelp() {
  console.log(`Usage: DATABASE_URL=... npx tsx packages/server/src/scripts/clone-room-to-hotseat.ts <roomCode> [--admin-email you@example.com]

Clones a room's current state into a new room with every seat assigned
to one admin account, for reproducing a bug report in situ. Not frozen —
the clone is fully playable, same as any normal room.

Arguments:
  <roomCode>             The source room's code, e.g. "3AJH".

Options:
  --admin-email <email>  Who every seat is assigned to. Defaults to
                          OWNER_EMAIL.
  --help                 Show this message.`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const adminEmailFlagIndex = args.indexOf('--admin-email');
  const adminEmail = adminEmailFlagIndex !== -1 ? args[adminEmailFlagIndex + 1] : process.env.OWNER_EMAIL;
  // Positional args: anything that isn't a flag, and isn't the value right after --admin-email.
  const [sourceCode] = args.filter((arg, i) => !arg.startsWith('-') && args[i - 1] !== '--admin-email');

  if (!sourceCode) {
    console.error('Error: missing <roomCode>.\n');
    printHelp();
    process.exitCode = 1;
    return;
  }
  if (!adminEmail) {
    console.error('Error: no admin email given, and OWNER_EMAIL is not set. Pass --admin-email <email> or set OWNER_EMAIL.');
    process.exitCode = 1;
    return;
  }
  if (!process.env.DATABASE_URL) {
    console.error('Error: DATABASE_URL is not set — there is no real room store to clone from.');
    process.exitCode = 1;
    return;
  }

  const repository = createDefaultRoomRepository<any, string>();
  const source = await repository.get(sourceCode);
  if (!source) {
    console.error(`Error: no room found with code "${sourceCode}".`);
    process.exitCode = 1;
    return;
  }

  const module = ALL_MODULES.find((m) => m.id === source.gameId);
  if (!module) {
    console.error(`Error: room "${sourceCode}" belongs to unknown game "${source.gameId}".`);
    process.exitCode = 1;
    return;
  }

  let newCode = generateRoomCode();
  while (await repository.get(newCode)) {
    newCode = generateRoomCode();
  }

  const clone = buildClonedRoomForHotseat(source, newCode, adminEmail);
  await repository.save(clone);

  const path = module.roomUrlPath?.(newCode) ?? '';
  const url = `${process.env.APP_BASE_URL ?? ''}${path}?hotseat=1&players=${clone.seatOrder.length}`;
  console.log(`Cloned "${sourceCode}" -> "${newCode}" (${module.displayName}), every seat assigned to ${adminEmail}.`);
  console.log(`Open: ${url}`);
}

main().catch((error) => {
  console.error('clone-room-to-hotseat failed:', error);
  process.exitCode = 1;
});
