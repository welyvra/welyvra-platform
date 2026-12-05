import { balances, listAdjustments, postAdjustment } from '@welyvra/reconciliation';
import type { FastifyInstance } from 'fastify';
import type { AppConfig } from '../app.js';
import * as S from '../dto/common.js';
import { auth, guard } from '../middleware/auth.js';
import { listAuditLog, listSyncStatus } from '../repositories/auditLog.js';
import { overviewMetrics } from '../repositories/metrics.js';

/** Ledger balances and adjustments, dashboard metrics, audit log and ingestion sync status. */
export function registerLedgerRoutes(app: FastifyInstance, { sql }: AppConfig): void {
  app.get(
    '/v1/ledger/balances',
    { ...guard.viewer, schema: { tags: ['ledger'] } },
    async (req) => ({
      data: (await balances(sql, auth(req).orgId)).map((b) => ({
        ...b,
        amount: b.amount.toString(),
      })),
    }),
  );

  app.post<{
    Body: {
      idempotency_key: string;
      customer_id: string;
      token_contract: string;
      amount: string;
      reason: string;
      case_id?: string;
    };
  }>(
    '/v1/adjustments',
    {
      ...guard.operator,
      schema: {
        tags: ['ledger'],
        description:
          'Corrects a customer balance with a new balanced entry; existing entries are never edited. Positive amounts credit the customer, negative amounts debit it. Optionally resolves the case it settles.',
        body: {
          type: 'object',
          required: ['idempotency_key', 'customer_id', 'token_contract', 'amount', 'reason'],
          additionalProperties: false,
          properties: {
            idempotency_key: { type: 'string', minLength: 8, maxLength: 200 },
            customer_id: S.uuid,
            token_contract: { type: 'string', pattern: '^C[A-Z2-7]{55}$' },
            amount: S.signedAmount,
            reason: S.reason,
            case_id: S.uuid,
          },
        },
      },
    },
    async (req, reply) => {
      const a = auth(req);
      const b = req.body;
      const result = await postAdjustment(sql, {
        orgId: a.orgId,
        actor: a.actor,
        idempotencyKey: b.idempotency_key,
        customerId: b.customer_id,
        tokenContract: b.token_contract,
        amount: BigInt(b.amount),
        reason: b.reason,
        caseId: b.case_id ?? null,
      });
      return reply.code(result.created ? 201 : 200).send(result);
    },
  );

  app.get<{ Querystring: S.Limit }>(
    '/v1/adjustments',
    { ...guard.viewer, schema: { tags: ['ledger'], querystring: S.listQuery } },
    async (req) => ({ data: await listAdjustments(sql, auth(req).orgId, req.query.limit) }),
  );

  app.get<{ Querystring: { days: number } }>(
    '/v1/metrics/overview',
    {
      ...guard.viewer,
      schema: {
        tags: ['meta'],
        description:
          'Aggregates for dashboards: deposits per UTC day, attribution totals, open cases by kind and top customers by volume.',
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: { days: { type: 'integer', minimum: 1, maximum: 90, default: 14 } },
        },
      },
    },
    async (req) => overviewMetrics(sql, auth(req).orgId, req.query.days),
  );

  app.get<{ Querystring: S.Limit }>(
    '/v1/audit-log',
    { ...guard.viewer, schema: { tags: ['audit'], querystring: S.listQuery } },
    async (req) => ({ data: await listAuditLog(sql, auth(req).orgId, req.query.limit) }),
  );

  app.get('/v1/sync-status', { ...guard.viewer, schema: { tags: ['meta'] } }, async () => ({
    data: await listSyncStatus(sql),
  }));
}
