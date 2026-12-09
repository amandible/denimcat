import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '@denimcat/shared';
import { buildClonedRoomForHotseat } from '../src/rooms/roomClone';
import type { PersistedRoom } from '../src/rooms/roomRepository';

type TestSeat = 'p1' | 'p2';
type TestState = { value: number };

function makeSource(overrides: Partial<PersistedRoom<TestState, TestSeat>> = {}): PersistedRoom<TestState, TestSeat> {
  return {
    code: 'SRCE',
    roomId: 'room-1',
    gameId: 'test-game',
    gameState: { value: 42 },
    seatOrder: ['p1', 'p2'],
    seats: { p1: { seatToken: 'tok-1', email: 'alice@example.com', name: 'Alice' } },
    knownEmails: { p1: 'alice@example.com', p2: 'bob@example.com' },
    knownAccounts: { p1: 'alice@example.com', p2: 'bob@example.com' },
    knownNames: { p1: 'Alice', p2: 'Bob' },
    chatMessages: [{ id: 'msg-1', seat: 'p1', text: 'gg', at: 123, afterLogIndex: 0 } satisfies ChatMessage],
    recapViewedBy: { 'alice@example.com': true },
    rulesetVersion: 'v1',
    createdAt: 111,
    lastActivityAt: 222,
    ...overrides,
  };
}

describe('buildClonedRoomForHotseat', () => {
  it('copies the game state, seat order, and ruleset version exactly', () => {
    const source = makeSource();
    const clone = buildClonedRoomForHotseat(source, 'NEWC', 'admin@example.com');
    expect(clone.gameState).toEqual({ value: 42 });
    expect(clone.gameState).not.toBe(source.gameState);
    expect(clone.seatOrder).toEqual(['p1', 'p2']);
    expect(clone.rulesetVersion).toBe('v1');
  });

  it('assigns every seat to the admin account, and leaves live seats empty', () => {
    const source = makeSource();
    const clone = buildClonedRoomForHotseat(source, 'NEWC', 'admin@example.com');
    expect(clone.knownAccounts).toEqual({ p1: 'admin@example.com', p2: 'admin@example.com' });
    expect(clone.seats).toEqual({});
  });

  it('copies display names with a " - clone" suffix, but never copies knownEmails', () => {
    const source = makeSource();
    const clone = buildClonedRoomForHotseat(source, 'NEWC', 'admin@example.com');
    expect(clone.knownNames).toEqual({ p1: 'Alice - clone', p2: 'Bob - clone' });
    expect(clone.knownEmails).toEqual({});
  });

  it('copies chat history but resets recapViewedBy', () => {
    const source = makeSource();
    const clone = buildClonedRoomForHotseat(source, 'NEWC', 'admin@example.com');
    expect(clone.chatMessages).toEqual(source.chatMessages);
    expect(clone.recapViewedBy).toEqual({});
  });

  it('mints a fresh room id and the given new code, distinct from the source', () => {
    const source = makeSource();
    const clone = buildClonedRoomForHotseat(source, 'NEWC', 'admin@example.com');
    expect(clone.code).toBe('NEWC');
    expect(clone.roomId).not.toBe(source.roomId);
  });

  it('skips a seat with no known name instead of writing "undefined - clone"', () => {
    const source = makeSource({ knownNames: { p1: 'Alice' } });
    const clone = buildClonedRoomForHotseat(source, 'NEWC', 'admin@example.com');
    expect(clone.knownNames).toEqual({ p1: 'Alice - clone' });
  });
});
