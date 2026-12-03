import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Tabs } from '@/components/ui/Tabs';
import { CASE_PRIORITY, caseDepositId } from '@/lib/cases';
import { CASE_LABELS, displayAmount, formatDate, humanizeDetail } from '@/lib/format';
import { type Case, type Deposit, type List, api } from '@/services/api';
import { getTranslations } from '@/services/locale';

export const dynamic = 'force-dynamic';
const STATUSES = ['open', 'investigating', 'resolved', 'dismissed'];
export default async function Cases({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale, t, tv } = await getTranslations();
  const { status } = await searchParams;
  const valid = status && STATUSES.includes(status) ? status : undefined;
  const [cases, deposits] = await Promise.all([
    api<List<Case>>(`/v1/cases?limit=100${valid ? `&status=${valid}` : ''}`),
    api<List<Deposit>>('/v1/deposits?limit=100'),
  ]);
  const amounts = new Map(deposits.data.map((d) => [d.id, displayAmount(d.amount)]));
  const kinds = [...new Set([...CASE_PRIORITY, ...cases.data.map((c) => c.kind)])];
  const groups = kinds
    .map((kind) => ({ kind, items: cases.data.filter((c) => c.kind === kind) }))
    .filter((g) => g.items.length > 0);
  return (
    <>
      <PageHeader
        title={t('Exception cases')}
        description={t(
          'Unattributed deposits and reconciliation discrepancies. Every change is recorded with who, when and why.',
        )}
      />
      <Tabs
        label={t('Filter')}
        active={valid ?? 'all'}
        items={['all', ...STATUSES].map((s) => ({
          value: s,
          label: tv(s),
          href: s === 'all' ? '/cases' : `/cases?status=${s}`,
        }))}
      />
      {groups.length === 0 ? (
        <EmptyState
          title={t('No cases')}
          description={t('Nothing needs attention with this filter.')}
        />
      ) : (
        <div className="space-y-9">
          {groups.map((g) => (
            <section key={g.kind}>
              <h2 className="mb-2 flex items-baseline gap-2 font-display text-xl font-semibold">
                {tv(CASE_LABELS[g.kind] ?? g.kind)}
                <span className="text-base font-normal tabular-nums text-muted">
                  {g.items.length}
                </span>
              </h2>
              <ul className="divide-y divide-slate-2 border-y border-slate-2">
                {g.items.map((c) => {
                  const amount = amounts.get(caseDepositId(c) ?? '');
                  const summary = c.detail
                    ? humanizeDetail(c.detail, locale)
                    : amount && t('Deposit of {amount}', { amount });
                  return (
                    <li
                      key={c.id}
                      className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded px-2 py-3 text-sm transition-colors hover:bg-slate/50"
                    >
                      <span className="min-w-0">
                        <Link href={`/cases/${c.id}`} className="after:absolute after:inset-0">
                          <span className={summary ? 'sr-only' : undefined}>
                            {tv(CASE_LABELS[c.kind] ?? c.kind)}
                          </span>{' '}
                          {summary}
                        </Link>
                        <span className="block text-xs text-muted">
                          {t('Opened {date}', { date: formatDate(c.created_at) })}
                        </span>
                      </span>
                      <Badge variant={statusVariant(c.status)}>{tv(c.status)}</Badge>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
