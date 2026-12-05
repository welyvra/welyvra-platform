import { InvalidTransitionError } from '@welyvra/core';
import { createTestDatabase } from '@welyvra/db/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ConflictError,
  NotFoundError,
  accounts,
  adjustmentAccount,
  balances,
  listAdjustments,
  openCase,
  postAdjustment,
} from './index.js';

let t: Awaited<ReturnType<typeof createTestDatabase>>;
let orgId: string;
let otherOrg: string;
let alice: string;
let mallory: string;
const TOKEN = 'C' + 'A'.repeat(55);

async function insertId(query: Promise<unknown>): Promise<string> {
  const [row] = (await query) as { id: string }[];
  if (!row) throw new Error('insert returned no row');
  return row.id;
}

beforeEach(async () => {
  t = await createTestDatabase();
  orgId = await insertId(t.sql`INSERT INTO organizations (name) VALUES ('Acme') RETURNING id`);
  otherOrg = await insertId(t.sql`INSERT INTO organizations (name) VALUES ('Other') RETURNING id`);
  alice = await insertId(
    t.sql`INSERT INTO customers (org_id, external_ref) VALUES (${orgId}, 'alice') RETURNING id`,
  );
  mallory = await insertId(
    t.sql`INSERT INTO customers (org_id, external_ref) VALUES (${otherOrg}, 'mallory') RETURNING id`,
  );
});
afterEach(async () => {
  await t?.close();
});

const base = () => ({
  orgId,
  actor: 'key:test',
  idempotencyKey: 'adj-0001',
  customerId: alice,
  tokenContract: TOKEN,
  amount: 15_000_000n,
  reason: 'fee refunded by support',
});

const entryCount = async () =>
  Number(
    (
      await t.sql<{ n: string }[]>`
      SELECT count(*) AS n FROM journal_entries WHERE kind = 'adjustment'`
    )[0]?.n,
  );

describe('manual adjustments (FR-12)', () => {
  it('records a new balanced entry that credits the customer', async () => {
    const r = await postAdjustment(t.sql, base());
    expect(r.created).toBe(true);
    const postings = await t.sql<{ account: string; amount: string }[]>`
      SELECT account, amount::text FROM postings WHERE entry_id = ${r.id} ORDER BY account`;
    expect(postings).toEqual([
      { account: adjustmentAccount(orgId), amount: '15000000' },
      { account: accounts.customer(alice), amount: '-15000000' },
    ]);
    const total = postings.reduce((s, p) => s + BigInt(p.amount), 0n);
    expect(total).toBe(0n);
    expect(await balances(t.sql, orgId)).toContainEqual({
      account: accounts.customer(alice),
      asset: TOKEN,
      amount: -15_000_000n,
    });
    const [log] = await t.sql<{ action: string; actor: string }[]>`
      SELECT action, actor FROM audit_log WHERE subject = ${'entry:' + r.id}`;
    expect(log).toEqual({ action: 'ledger.adjust', actor: 'key:test' });
  });

  it('negative amounts debit the customer and are listed signed', async () => {
    await postAdjustment(t.sql, { ...base(), amount: -2_500_000n });
    const [row] = await listAdjustments(t.sql, orgId, 10);
    expect(row).toMatchObject({ customer_id: alice, amount: '-2500000', token_contract: TOKEN });
  });

  it('is idempotent: the same key and content is a no-op', async () => {
    const first = await postAdjustment(t.sql, base());
    const again = await postAdjustment(t.sql, base());
    expect(again).toEqual({ id: first.id, created: false });
    expect(await entryCount()).toBe(1);
  });

  it('rejects the same key with different content and writes nothing', async () => {
    await postAdjustment(t.sql, base());
    await expect(postAdjustment(t.sql, { ...base(), amount: 1n })).rejects.toThrow(ConflictError);
    expect(await entryCount()).toBe(1);
  });

  it('concurrent retries with one key create one entry', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => postAdjustment(t.sql, base())),
    );
    expect(results.every((r) => r.status === 'fulfilled')).toBe(true);
    expect(await entryCount()).toBe(1);
  });

  it('requires a reason and a non-zero amount', async () => {
    await expect(postAdjustment(t.sql, { ...base(), reason: '  ' })).rejects.toThrow(ConflictError);
    await expect(postAdjustment(t.sql, { ...base(), amount: 0n })).rejects.toThrow(RangeError);
    expect(await entryCount()).toBe(0);
  });

  it("never touches another organization's customer", async () => {
    await expect(postAdjustment(t.sql, { ...base(), customerId: mallory })).rejects.toThrow(
      NotFoundError,
    );
    expect(await entryCount()).toBe(0);
  });

  it('resolves the case it settles, in the same transaction', async () => {
    const caseId = await t.sql.begin((tx) =>
      openCase(tx as never, {
        orgId,
        kind: 'amount_mismatch',
        subjectRef: 'record:x',
        actor: 'system',
      }),
    );
    await postAdjustment(t.sql, { ...base(), caseId });
    const [c] = await t.sql<{ status: string }[]>`
      SELECT status FROM exception_cases WHERE id = ${caseId}`;
    expect(c?.status).toBe('resolved');
    const events = await t.sql<{ to_status: string; reason: string }[]>`
      SELECT to_status, reason FROM case_events WHERE case_id = ${caseId} ORDER BY at`;
    expect(events.at(-1)).toEqual({ to_status: 'resolved', reason: 'fee refunded by support' });
  });

  it('rolls back the entry when the case is already closed', async () => {
    const caseId = await t.sql.begin((tx) =>
      openCase(tx as never, {
        orgId,
        kind: 'amount_mismatch',
        subjectRef: 'record:y',
        actor: 'system',
      }),
    );
    await t.sql`UPDATE exception_cases SET status = 'dismissed' WHERE id = ${caseId}`;
    await expect(postAdjustment(t.sql, { ...base(), caseId })).rejects.toThrow(
      InvalidTransitionError,
    );
    expect(await entryCount()).toBe(0);
  });
});
