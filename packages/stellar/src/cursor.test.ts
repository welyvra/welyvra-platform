import { describe, expect, it } from 'vitest';
import { cursorPosition } from './cursor.js';

describe('cursorPosition', () => {
  const cursor = (low: bigint) =>
    `${((1000n << 32n) | low).toString().padStart(19, '0')}-0000000001`;
  it('stays on the ledger for a mid-ledger cursor and moves past a finished one', () => {
    expect(cursorPosition(cursor(1n << 12n))).toEqual({ ledger: 1000, nextLedger: 1000 });
    expect(cursorPosition(cursor(0xfffff000n))).toEqual({ ledger: 1000, nextLedger: 1001 });
    expect(cursorPosition(cursor(0xffffffffn))).toEqual({ ledger: 1000, nextLedger: 1001 });
  });
  it('rejects malformed cursors', () => expect(() => cursorPosition('abc')).toThrow());
});
