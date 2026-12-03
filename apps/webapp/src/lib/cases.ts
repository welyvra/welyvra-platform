import type { Case } from '@/types/api';

/** Most urgent first: money without an owner, then records that disagree, then missing ones. */
export const CASE_PRIORITY = [
  'unattributed_deposit',
  'amount_mismatch',
  'customer_mismatch',
  'missing_onchain',
  'missing_internal',
];

export function byPriority(a: Case, b: Case): number {
  const rank = (c: Case) => {
    const i = CASE_PRIORITY.indexOf(c.kind);
    return i === -1 ? CASE_PRIORITY.length : i;
  };
  return rank(a) - rank(b);
}

export function caseDepositId(c: Case): string | undefined {
  return /^deposit:([0-9a-f-]{36})/.exec(c.subject_ref)?.[1];
}
