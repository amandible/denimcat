import { nanoid } from 'nanoid';
import type { PersistedRoom } from './roomRepository';

/**
 * Builds a new, independently-playable room seeded from `source`'s current
 * state — for reproducing a bug report in situ (see
 * scripts/clone-room-to-hotseat.ts) rather than guessing from a description.
 * Pure/no I/O: the caller is responsible for picking a collision-free
 * `newCode` and persisting the result.
 *
 * `gameState`, `seatOrder`, and `rulesetVersion` are copied exactly — the
 * whole point is to reproduce the source room's current position, under
 * the exact rules it's pinned to, not a fresh game. `chatMessages` is
 * copied too, as harmless read-only context for whoever's debugging.
 *
 * Every seat is pre-claimed by `adminEmail` (`knownAccounts`), so opening
 * the result as a hotseat room (one account joining every seat) goes
 * straight through with no race and no risk of a guessed room code letting
 * someone else claim a seat first. `seats` itself (the *live* join
 * records) stays empty — a live record needs an actual socket connection,
 * which only exists once someone actually opens the room.
 *
 * `knownEmails` is deliberately NOT copied, even though `knownNames` is:
 * turn/game-end notifications (see roomNotifications.ts) email whoever's
 * in `knownEmails` unconditionally, regardless of live connection state.
 * Copying it would email the source room's real players about moves made
 * in a debug clone they're not part of. `knownNames` is copied (suffixed
 * " - clone" per seat) purely for display — RoomInfo's seat name falls
 * back to `knownNames` whenever there's no live connection yet (see
 * roomBroadcast.ts), so this is what shows before anyone's joined.
 *
 * `recapViewedBy` resets to {} — a fresh room has no recap history of its
 * own yet, regardless of what accounts had seen the source's.
 */
export function buildClonedRoomForHotseat<TState, TSeat extends string>(
  source: PersistedRoom<TState, TSeat>,
  newCode: string,
  adminEmail: string,
): PersistedRoom<TState, TSeat> {
  const now = Date.now();
  const knownAccounts: Partial<Record<TSeat, string>> = {};
  const knownNames: Partial<Record<TSeat, string>> = {};
  for (const seat of source.seatOrder) {
    knownAccounts[seat] = adminEmail;
    const name = source.knownNames?.[seat];
    if (name) knownNames[seat] = `${name} - clone`;
  }

  return {
    code: newCode,
    roomId: nanoid(),
    gameId: source.gameId,
    gameState: structuredClone(source.gameState),
    seatOrder: [...source.seatOrder],
    seats: {},
    knownEmails: {},
    knownAccounts,
    knownNames,
    chatMessages: source.chatMessages ? [...source.chatMessages] : [],
    recapViewedBy: {},
    rulesetVersion: source.rulesetVersion,
    createdAt: now,
    lastActivityAt: now,
  };
}
