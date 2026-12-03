import { describe, expect, it } from 'vitest';
import type { RunResult } from '@/types/api';
import { internalAmount, sortResults } from './reconciliation';

const result = (over: Partial<RunResult>): RunResult => ({
  outcome: 'matched',
  deposit_id: 'd',
  internal_record_id: 'r',
  detail: null,
  ...over,
});

describe('internalAmount', () => {
  it('shows the internal amount only when the result proves it', () => {
    expect(internalAmount(result({}), '100')).toBe('100');
    expect(
      internalAmount(
        result({ outcome: 'amount_mismatch', detail: 'on-chain 100, internal 90' }),
        '100',
      ),
    ).toBe('90');
    expect(internalAmount(result({ outcome: 'customer_mismatch' }), '100')).toBeUndefined();
    expect(internalAmount(result({ internal_record_id: null }), '100')).toBeUndefined();
  });
});

describe('sortResults', () => {
  it('puts differences before matches without mutating the input', () => {
    const input = [result({}), result({ outcome: 'missing_internal' })];
    expect(sortResults(input).map((r) => r.outcome)).toEqual(['missing_internal', 'matched']);
    expect(input[0]?.outcome).toBe('matched');
  });
});
