import type { Sql } from 'postgres';

export interface DailyPoint {
  date: string;
  deposits: number;
  attributed: number;
  volume: { token_contract: string; amount: string }[];
}

export interface OverviewMetrics {
  days: DailyPoint[];
  deposits: { attributed: number; unattributed: number };
  open_cases: { kind: string; count: number }[];
  top_customers: {
    customer_id: string;
    token_contract: string;
    amount: string;
    deposits: number;
  }[];
}

/**
 * Aggregates for the dashboard charts, computed in SQL so they cover every row, not a page.
 * Days are UTC calendar days ending today; amounts are integer strings summed per asset.
 */
export async function overviewMetrics(
  sql: Sql,
  orgId: string,
  days: number,
): Promise<OverviewMetrics> {
  const [daily, volume, totals, cases, top] = await Promise.all([
    sql<{ date: string; deposits: number; attributed: number }[]>`
      WITH days AS (
        SELECT generate_series(
          (now() AT TIME ZONE 'UTC')::date - ${days - 1}::int,
          (now() AT TIME ZONE 'UTC')::date,
          interval '1 day')::date AS day)
      SELECT to_char(days.day, 'YYYY-MM-DD') AS date,
             count(d.id)::int AS deposits,
             (count(d.id) FILTER (WHERE d.status = 'attributed'))::int AS attributed
      FROM days
      LEFT JOIN chain_events ce ON (ce.ledger_closed_at AT TIME ZONE 'UTC')::date = days.day
      LEFT JOIN deposits d ON d.chain_event_id = ce.id AND d.org_id = ${orgId}
      GROUP BY days.day ORDER BY days.day`,
    sql<{ date: string; token_contract: string; amount: string }[]>`
      SELECT to_char((ce.ledger_closed_at AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD') AS date,
             d.token_contract, sum(d.amount)::text AS amount
      FROM deposits d JOIN chain_events ce ON ce.id = d.chain_event_id
      WHERE d.org_id = ${orgId}
        AND ce.ledger_closed_at >= ((now() AT TIME ZONE 'UTC')::date - ${days - 1}::int) AT TIME ZONE 'UTC'
      GROUP BY 1, 2 ORDER BY 1, 2`,
    sql<{ status: 'attributed' | 'unattributed'; count: number }[]>`
      SELECT status, count(*)::int AS count FROM deposits WHERE org_id = ${orgId} GROUP BY status`,
    sql<{ kind: string; count: number }[]>`
      SELECT kind::text AS kind, count(*)::int AS count FROM exception_cases
      WHERE org_id = ${orgId} AND status IN ('open', 'investigating')
      GROUP BY kind ORDER BY count(*) DESC, kind`,
    sql<OverviewMetrics['top_customers']>`
      SELECT customer_id, token_contract, sum(amount)::text AS amount, count(*)::int AS deposits
      FROM deposits WHERE org_id = ${orgId} AND customer_id IS NOT NULL
      GROUP BY customer_id, token_contract ORDER BY sum(amount) DESC, customer_id LIMIT 5`,
  ]);
  const byDay = new Map<string, DailyPoint['volume']>();
  for (const v of volume) {
    const list = byDay.get(v.date) ?? [];
    list.push({ token_contract: v.token_contract, amount: v.amount });
    byDay.set(v.date, list);
  }
  const count = (s: string) => totals.find((r) => r.status === s)?.count ?? 0;
  return {
    days: daily.map((d) => ({ ...d, volume: byDay.get(d.date) ?? [] })),
    deposits: { attributed: count('attributed'), unattributed: count('unattributed') },
    open_cases: cases,
    top_customers: top,
  };
}
