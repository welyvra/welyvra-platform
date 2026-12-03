import { inTransaction, one } from '@welyvra/db';
import { NotFoundError, audit } from '@welyvra/reconciliation';
import { encodeDepositAddress } from '@welyvra/stellar';
import { randomBytes } from 'node:crypto';
import type { Sql } from 'postgres';

export const listCustomers = (sql: Sql, orgId: string, limit: number) => sql`
  SELECT c.id, c.external_ref, c.name, c.created_at,
    COALESCE(json_agg(json_build_object('receiving_account_id', k.receiving_account_id, 'kind', k.kind, 'value', k.value))
      FILTER (WHERE k.id IS NOT NULL), '[]') AS routing_keys
  FROM customers c LEFT JOIN routing_keys k ON k.customer_id = c.id AND k.org_id = c.org_id
  WHERE c.org_id = ${orgId} GROUP BY c.id ORDER BY c.created_at LIMIT ${limit}`;

export async function insertCustomer(
  sql: Sql,
  orgId: string,
  input: { external_ref: string; name?: string },
) {
  return one(
    await sql`
      INSERT INTO customers (org_id, external_ref, name) VALUES (${orgId}, ${input.external_ref}, ${input.name ?? null})
      RETURNING id, external_ref, name, created_at`,
  );
}

/** Composite foreign keys reject another tenant's account or customer (mapped to 404). */
export async function insertRoutingKey(
  sql: Sql,
  orgId: string,
  input: { customerId: string; receivingAccountId: string; kind: string; value: string },
) {
  return one(
    await sql`
      INSERT INTO routing_keys (org_id, receiving_account_id, kind, value, customer_id)
      VALUES (${orgId}, ${input.receivingAccountId}, ${input.kind}::routing_kind, ${input.value}, ${input.customerId})
      RETURNING id, receiving_account_id, kind, value, customer_id`,
  );
}

interface DepositAddressRow {
  customer_id: string;
  receiving_account_id: string;
  network: string;
  base_address: string;
  routing_id: string;
  created_at: Date;
}

/** The W/M string is derived from the stored (account, id) pair, never stored, so it cannot drift. */
const withAddress = (r: DepositAddressRow) => ({
  ...r,
  address: encodeDepositAddress({ base: r.base_address, id: r.routing_id }),
});

export async function listDepositAddresses(sql: Sql, orgId: string, limit: number) {
  const rows = await sql<DepositAddressRow[]>`
    SELECT k.customer_id, k.receiving_account_id, a.network, a.address AS base_address,
      k.value AS routing_id, k.created_at
    FROM routing_keys k JOIN receiving_accounts a ON a.id = k.receiving_account_id AND a.org_id = k.org_id
    WHERE k.org_id = ${orgId} AND k.kind = 'id' ORDER BY k.created_at, k.id LIMIT ${limit}`;
  return rows.map(withAddress);
}

/** Random and non-zero, so an address reveals neither customer order nor count; 63 bits fit a signed BIGINT. */
const randomRoutingId = () => ((randomBytes(8).readBigUInt64BE() >> 1n) | 1n).toString();

/**
 * Returns the customer's address on a receiving account, issuing one if there is none. The row lock
 * makes retries and concurrent calls return the same address; the unique constraint on
 * (account, kind, value) makes two customers sharing an id impossible.
 */
export async function issueDepositAddress(
  sql: Sql,
  orgId: string,
  actor: string,
  input: { customerId: string; receivingAccountId: string },
) {
  return inTransaction(sql, async (tx) => {
    const [customer] = await tx`
      SELECT id FROM customers WHERE id = ${input.customerId} AND org_id = ${orgId} FOR UPDATE`;
    if (!customer) throw new NotFoundError('customer not found');
    const [account] = await tx<{ network: string; address: string }[]>`
      SELECT network, address FROM receiving_accounts
      WHERE id = ${input.receivingAccountId} AND org_id = ${orgId}`;
    if (!account) throw new NotFoundError('receiving account not found');
    const base = {
      customer_id: input.customerId,
      receiving_account_id: input.receivingAccountId,
      network: account.network,
      base_address: account.address,
    };
    const [existing] = await tx<{ routing_id: string; created_at: Date }[]>`
      SELECT value AS routing_id, created_at FROM routing_keys
      WHERE org_id = ${orgId} AND receiving_account_id = ${input.receivingAccountId}
        AND customer_id = ${input.customerId} AND kind = 'id'
      ORDER BY created_at, id LIMIT 1`;
    if (existing) return { created: false, row: withAddress({ ...base, ...existing }) };
    for (let attempt = 0; attempt < 5; attempt++) {
      const [key] = await tx<{ routing_id: string; created_at: Date }[]>`
        INSERT INTO routing_keys (org_id, receiving_account_id, kind, value, customer_id)
        VALUES (${orgId}, ${input.receivingAccountId}, 'id', ${randomRoutingId()}, ${input.customerId})
        ON CONFLICT (receiving_account_id, kind, value) DO NOTHING
        RETURNING value AS routing_id, created_at`;
      if (!key) continue;
      const row = withAddress({ ...base, ...key });
      await audit(tx, {
        orgId,
        actor,
        action: 'deposit_address.issue',
        subject: `customer:${input.customerId}`,
        after: row,
      });
      return { created: true, row };
    }
    throw new Error('could not allocate a routing id');
  });
}
