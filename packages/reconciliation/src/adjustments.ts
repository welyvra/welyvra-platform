import { type CaseStatus, assertTransition } from '@welyvra/core';
import { inTransaction } from '@welyvra/db';
import type { Sql } from 'postgres';
import { accounts, audit } from './ledger.js';
import { ConflictError, NotFoundError } from './operations.js';
import { enqueueWebhook } from './webhooks.js';

/** Counterpart of every manual adjustment: one account per organization. */
export const adjustmentAccount = (orgId: string) => `adjustment:${orgId}`;

export interface AdjustmentInput {
  orgId: string;
  actor: string;
  /** Client-chosen key: the same key with the same content is a no-op, with other content a conflict. */
  idempotencyKey: string;
  customerId: string;
  tokenContract: string;
  /** Signed minor units. Positive: the organization owes the customer more. Never zero. */
  amount: bigint;
  reason: string;
  /** Optional open case this adjustment settles; it is resolved in the same transaction. */
  caseId?: string | null;
}

export interface AdjustmentResult {
  id: string;
  created: boolean;
}

/**
 * Corrects a customer balance with a new balanced journal entry. Existing entries are never edited
 * (FR-12): the correction is always a new entry with a mandatory reason, audited, in one transaction.
 */
export async function postAdjustment(sql: Sql, p: AdjustmentInput): Promise<AdjustmentResult> {
  const reason = p.reason.trim();
  if (!reason) throw new ConflictError('a reason is required');
  if (p.amount === 0n) throw new RangeError('an adjustment cannot be zero');
  const amount = p.amount.toString();
  const negated = (-p.amount).toString();

  return inTransaction(sql, async (tx) => {
    const [customer] =
      await tx`SELECT 1 FROM customers WHERE id = ${p.customerId} AND org_id = ${p.orgId}`;
    if (!customer) throw new NotFoundError('customer not found');

    const [entry] = await tx<{ id: string }[]>`
      INSERT INTO journal_entries (org_id, kind, source_ref, memo)
      VALUES (${p.orgId}, 'adjustment', ${p.idempotencyKey}, ${reason})
      ON CONFLICT (org_id, kind, source_ref) DO NOTHING RETURNING id`;
    if (!entry) return sameOrConflict(tx, p, reason, negated);

    await tx`
      INSERT INTO postings (entry_id, org_id, account, asset, amount) VALUES
        (${entry.id}, ${p.orgId}, ${adjustmentAccount(p.orgId)}, ${p.tokenContract}, ${amount}),
        (${entry.id}, ${p.orgId}, ${accounts.customer(p.customerId)}, ${p.tokenContract}, ${negated})`;

    let caseStatus: CaseStatus | null = null;
    if (p.caseId) {
      const [c] = await tx<{ status: CaseStatus }[]>`
        SELECT status FROM exception_cases WHERE id = ${p.caseId} AND org_id = ${p.orgId} FOR UPDATE`;
      if (!c) throw new NotFoundError('case not found');
      assertTransition(c.status, 'resolved');
      caseStatus = c.status;
      await tx`UPDATE exception_cases SET status = 'resolved' WHERE id = ${p.caseId}`;
      await tx`INSERT INTO case_events (case_id, org_id, actor, from_status, to_status, reason)
               VALUES (${p.caseId}, ${p.orgId}, ${p.actor}, ${c.status}, 'resolved', ${reason})`;
      await enqueueWebhook(tx, p.orgId, 'case.updated', {
        case_id: p.caseId,
        from: c.status,
        to: 'resolved',
      });
    }
    await audit(tx, {
      orgId: p.orgId,
      actor: p.actor,
      action: 'ledger.adjust',
      subject: `entry:${entry.id}`,
      before: caseStatus ? { caseId: p.caseId, caseStatus } : undefined,
      after: {
        customerId: p.customerId,
        asset: p.tokenContract,
        amount,
        reason,
        ...(p.caseId ? { caseId: p.caseId, caseStatus: 'resolved' } : {}),
      },
    });
    return { id: entry.id, created: true };
  });
}

async function sameOrConflict(
  tx: Sql,
  p: AdjustmentInput,
  reason: string,
  negated: string,
): Promise<AdjustmentResult> {
  const [existing] = await tx<{ id: string; memo: string | null; asset: string; amount: string }[]>`
    SELECT je.id, je.memo, p.asset, p.amount::text AS amount
    FROM journal_entries je JOIN postings p ON p.entry_id = je.id AND p.org_id = je.org_id
    WHERE je.org_id = ${p.orgId} AND je.kind = 'adjustment' AND je.source_ref = ${p.idempotencyKey}
      AND p.account = ${accounts.customer(p.customerId)}`;
  const same =
    existing &&
    existing.memo === reason &&
    existing.asset === p.tokenContract &&
    existing.amount === negated;
  if (!same) throw new ConflictError('idempotency key already used for a different adjustment');
  return { id: existing.id, created: false };
}

export interface Adjustment {
  id: string;
  customer_id: string;
  token_contract: string;
  amount: string;
  reason: string | null;
  created_at: string;
}

/** Newest first. `amount` is signed from the customer's point of view (positive = credited). */
export async function listAdjustments(
  sql: Sql,
  orgId: string,
  limit: number,
): Promise<Adjustment[]> {
  return sql<Adjustment[]>`
    SELECT je.id, substr(p.account, 10)::uuid AS customer_id, p.asset AS token_contract,
           (-p.amount)::text AS amount, je.memo AS reason, je.created_at
    FROM journal_entries je JOIN postings p ON p.entry_id = je.id AND p.org_id = je.org_id
    WHERE je.org_id = ${orgId} AND je.kind = 'adjustment' AND p.account LIKE 'customer:%'
    ORDER BY je.created_at DESC, je.id LIMIT ${limit}`;
}
