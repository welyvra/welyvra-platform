import type { RunResult } from '@/types/api';

const ORDER = [
  'amount_mismatch',
  'customer_mismatch',
  'missing_internal',
  'missing_onchain',
  'matched',
];

/** Differences first; the API order is kept within each outcome. */
export function sortResults(results: RunResult[]): RunResult[] {
  return [...results].sort((a, b) => ORDER.indexOf(a.outcome) - ORDER.indexOf(b.outcome));
}

/**
 * Amount of the internal record, only when the result proves it: equal amounts are part of `matched`,
 * and a mismatch states both. Other outcomes do not say, so nothing is shown.
 */
export function internalAmount(
  r: RunResult,
  onchainAmount: string | undefined,
): string | undefined {
  if (!r.internal_record_id) return undefined;
  if (r.outcome === 'matched') return onchainAmount;
  return r.outcome === 'amount_mismatch'
    ? /^on-chain \d+, internal (\d+)$/.exec(r.detail ?? '')?.[1]
    : undefined;
}
