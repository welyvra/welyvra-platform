import Link from 'next/link';
import { RunReconciliationButton } from '@/components/Forms';
import { MoneyFlow } from '@/components/MoneyFlow';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { byPriority, caseDepositId } from '@/lib/cases';
import { CASE_LABELS, displayAmount, formatDate, humanizeDetail } from '@/lib/format';
import {
  type Case,
  type Customer,
  type Deposit,
  type List,
  type Run,
  type SyncStatus,
  api,
} from '@/services/api';
import { getTranslations } from '@/services/locale';

export const dynamic = 'force-dynamic';
const LIMIT = 100;

export default async function Overview() {
  const { locale, t, tv } = await getTranslations();
  const [deposits, unattributed, cases, runs, sync, customers] = await Promise.all([
    api<List<Deposit>>(`/v1/deposits?limit=${LIMIT}`),
    api<List<Deposit>>(`/v1/deposits?status=unattributed&limit=${LIMIT}`),
    api<List<Case>>(`/v1/cases?status=open&limit=${LIMIT}`),
    api<List<Run>>('/v1/reconciliation-runs?limit=1'),
    api<List<SyncStatus>>('/v1/sync-status'),
    api<List<Customer>>(`/v1/customers?limit=${LIMIT}`),
  ]);
  const names = new Map(customers.data.map((c) => [c.id, c.name ?? c.external_ref]));
  const amounts = new Map(deposits.data.map((d) => [d.id, displayAmount(d.amount)]));
  const lastRun = runs.data[0];
  const waiting = unattributed.data.length;
  const waitingLabel = waiting === LIMIT ? `${LIMIT}+` : String(waiting);
  const depositCase = cases.data.find((c) => c.kind === 'unattributed_deposit');
  const gap = sync.data.some((s) => s.status !== 'ok');
  const sentence =
    waiting === 1
      ? t('1 deposit needs a customer.')
      : waiting > 1
        ? t('{count} deposits need a customer.', { count: waitingLabel })
        : deposits.data.length === 0
          ? t('No deposits yet.')
          : cases.data.length > 0
            ? t('Every deposit has a customer, but some cases are open.')
            : t('Every deposit has a customer.');
  return (
    <>
      <header className="mb-10">
        <h1 className="text-sm text-muted">{t('Overview')}</h1>
        <p className="mt-2 max-w-3xl text-balance font-display text-4xl font-semibold leading-[1.1] tracking-tight md:text-5xl">
          {sentence}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {depositCase && (
            <Link
              href={`/cases/${depositCase.id}`}
              className="inline-flex items-center rounded-lg bg-iris px-3.5 py-2 text-sm font-medium text-midnight transition-[background-color,transform] duration-150 hover:bg-iris/90 active:scale-[0.97]"
            >
              {t('Find its owner')}
            </Link>
          )}
          <RunReconciliationButton variant={depositCase ? 'secondary' : 'primary'} />
        </div>
      </header>

      <section aria-label={t('How deposits reach their owners')} className="mb-12">
        <MoneyFlow deposits={deposits.data} names={names} unattributed={waitingLabel} />
      </section>

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="font-display text-xl font-semibold">{t('Needs attention')}</h2>
          {cases.data.length === 0 ? (
            <p className="mt-3 text-sm text-muted">{t('No open cases.')}</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-2 border-y border-slate-2">
              {[...cases.data]
                .sort(byPriority)
                .slice(0, 5)
                .map((c) => {
                  const amount = amounts.get(caseDepositId(c) ?? '');
                  const summary = c.detail
                    ? humanizeDetail(c.detail, locale)
                    : amount && t('Deposit of {amount}', { amount });
                  return (
                    <li key={c.id}>
                      <Link
                        href={`/cases/${c.id}`}
                        className="flex items-center justify-between gap-4 rounded px-2 py-3 text-sm transition-colors hover:bg-slate/50"
                      >
                        <span className="min-w-0">
                          <span className="block font-medium">
                            {tv(CASE_LABELS[c.kind] ?? c.kind)}
                          </span>
                          {summary && <span className="block truncate text-muted">{summary}</span>}
                        </span>
                        <Badge variant={statusVariant(c.status)}>{tv(c.status)}</Badge>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          )}
          {cases.data.length > 5 && (
            <Link href="/cases?status=open" className="mt-3 inline-block text-sm underline">
              {t('See all open cases')}
            </Link>
          )}
        </section>

        <div className="space-y-8">
          <section>
            <h2 className="font-display text-xl font-semibold">{t('Last reconciliation')}</h2>
            {lastRun ? (
              <p className="mt-3 text-sm text-muted">
                <Link
                  href={`/reconciliation/${lastRun.id}`}
                  className="font-medium text-white underline decoration-slate-2 underline-offset-4 hover:decoration-mint"
                >
                  {t('{count} matched', { count: lastRun.summary.matched ?? 0 })}
                </Link>
                <span className="block">{formatDate(lastRun.created_at)}</span>
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted">{t('never')}</p>
            )}
          </section>
          <section>
            <h2 className="font-display text-xl font-semibold">{t('Ingestion')}</h2>
            {sync.data.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                {t('The ingestion worker has not run yet.')}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {sync.data.map((s) => (
                  <li
                    key={s.network + s.source}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-muted">
                      {s.network}, {t('ledger')}{' '}
                      <span className="tabular-nums text-white">{s.last_ledger}</span>
                    </span>
                    <Badge variant={statusVariant(s.status)}>
                      {t(s.status === 'ok' ? 'in sync' : 'gap detected')}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            {gap && (
              <Link href="/settings" className="mt-3 inline-block text-sm underline">
                {t('See what is missing')}
              </Link>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
