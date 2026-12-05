import Link from 'next/link';
import { RunReconciliationButton } from '@/components/Forms';
import { ImportRecords } from '@/components/ImportRecords';
import { StackedBars } from '@/components/charts/StackedBars';
import { Card, CardTitle } from '@/components/ui/Card';
import { CHART } from '@/lib/chart';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Table, Td } from '@/components/ui/Table';
import { cn } from '@/lib/cn';
import { type Customer, type List, type Run, api } from '@/services/api';
import { formatDate } from '@/lib/format';
import { getTranslations } from '@/services/locale';

export const dynamic = 'force-dynamic';
const OUTCOMES = [
  'matched',
  'amount_mismatch',
  'customer_mismatch',
  'missing_internal',
  'missing_onchain',
] as const;

export default async function Reconciliation() {
  const { t } = await getTranslations();
  const [runs, customers] = await Promise.all([
    api<List<Run>>('/v1/reconciliation-runs?limit=50'),
    api<List<Customer>>('/v1/customers?limit=100'),
  ]);
  const recent = runs.data.slice(0, 12).reverse();
  return (
    <>
      <PageHeader
        title={t('Reconciliation')}
        description={t(
          'On-chain deposits compared with your internal records. Runs are deterministic and safe to repeat.',
        )}
        action={<RunReconciliationButton />}
      />
      <div className="mb-10 grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Card>
          <CardTitle>{t('Import internal records')}</CardTitle>
          <p className="mb-4 mt-1 text-xs text-muted">
            {t(
              'Upload what your system says was paid. Records are idempotent by external_id: sending a file twice changes nothing.',
            )}
          </p>
          <ImportRecords
            customers={customers.data.map((c) => ({ id: c.id, ref: c.external_ref }))}
          />
        </Card>
        <Card>
          <StackedBars
            title={t('Results of the last runs')}
            tableLabel={t('Show as table')}
            emptyLabel={t('No runs yet')}
            series={[
              { key: 'matched', label: t('Matched'), color: CHART.matched },
              { key: 'differences', label: t('With differences'), color: CHART.differences },
            ]}
            points={recent.map((r) => ({
              key: r.id,
              label: formatDate(r.created_at).slice(5, 16),
              values: {
                matched: r.summary.matched ?? 0,
                differences: OUTCOMES.reduce(
                  (n, o) => n + (o === 'matched' ? 0 : (r.summary[o] ?? 0)),
                  0,
                ),
              },
            }))}
          />
        </Card>
      </div>
      {runs.data.length === 0 ? (
        <EmptyState
          title={t('No runs yet')}
          description={t(
            'Import a CSV above or send internal records (POST /v1/internal-records), then run a reconciliation.',
          )}
        />
      ) : (
        <>
          <LatestRun run={runs.data[0]} />
          <Table
            caption="Reconciliation runs"
            head={[
              'When',
              'By',
              'Matched',
              'Amount',
              'Customer',
              'Missing internal',
              'Missing on-chain',
            ]}
          >
            {runs.data.map((r) => (
              <tr key={r.id}>
                <Td>
                  <Link href={`/reconciliation/${r.id}`} className="hover:text-iris">
                    {formatDate(r.created_at)}
                  </Link>
                </Td>
                <Td className="text-xs text-muted">{r.actor}</Td>
                {OUTCOMES.map((o) => (
                  <Td
                    key={o}
                    className={cn(
                      o === 'amount_mismatch' && 'text-right',
                      o === 'matched'
                        ? 'tabular-nums text-mint'
                        : (r.summary[o] ?? 0) > 0
                          ? 'tabular-nums text-danger'
                          : 'tabular-nums text-muted',
                    )}
                  >
                    {r.summary[o] ?? 0}
                  </Td>
                ))}
              </tr>
            ))}
          </Table>
        </>
      )}
    </>
  );
}

/** How much of the latest run agrees, as one bar. */
async function LatestRun({ run }: { run: Run | undefined }) {
  const { t } = await getTranslations();
  if (!run) return null;
  const total = OUTCOMES.reduce((sum, o) => sum + (run.summary[o] ?? 0), 0);
  const matched = run.summary.matched ?? 0;
  if (total === 0) return null;
  return (
    <Link href={`/reconciliation/${run.id}`} className="group mb-8 block">
      <p className="font-display text-2xl font-semibold tabular-nums md:text-3xl">
        {t('{matched} of {total} match', { matched, total })}
      </p>
      <span aria-hidden="true" className="mt-3 flex h-2 overflow-hidden rounded-full bg-danger/70">
        <span
          key={run.id}
          className="h-full origin-left animate-fill bg-mint"
          style={{ width: `${(matched / total) * 100}%` }}
        />
      </span>
      <span className="mt-2 block text-sm text-muted underline decoration-slate-2 underline-offset-4 group-hover:text-white">
        {t('Compare both sides of the latest run')}
      </span>
    </Link>
  );
}
