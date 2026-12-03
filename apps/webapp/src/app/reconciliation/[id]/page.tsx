import { Equal, EqualNot } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Mono } from '@/components/ui/Table';
import { cn } from '@/lib/cn';
import { displayAmount, formatDate, humanizeDetail, shortAddress } from '@/lib/format';
import { internalAmount, sortResults } from '@/lib/reconciliation';
import {
  ApiError,
  type Customer,
  type Deposit,
  type List,
  type Run,
  type RunResult,
  api,
} from '@/services/api';
import { getTranslations } from '@/services/locale';

export const dynamic = 'force-dynamic';
type Detail = Run & { results: RunResult[] };
export default async function RunDetail({ params }: { params: Promise<{ id: string }> }) {
  const { locale, t, tv } = await getTranslations();
  const { id } = await params;
  const run = await api<Detail>(`/v1/reconciliation-runs/${encodeURIComponent(id)}`).catch((e) => {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  });
  const [deposits, customers] = await Promise.all([
    api<List<Deposit>>('/v1/deposits?limit=100'),
    api<List<Customer>>('/v1/customers?limit=100'),
  ]);
  const byId = new Map(deposits.data.map((d) => [d.id, d]));
  const names = new Map(customers.data.map((c) => [c.id, c.name ?? c.external_ref]));
  return (
    <>
      <PageHeader
        title={t('Reconciliation run')}
        description={t('{date}, by {actor}', {
          date: formatDate(run.created_at),
          actor: run.actor,
        })}
      />
      <ul aria-label={t('Results')} className="space-y-3">
        {sortResults(run.results).map((r, i) => {
          const deposit = r.deposit_id ? byId.get(r.deposit_id) : undefined;
          const matched = r.outcome === 'matched';
          const internal = internalAmount(r, deposit?.amount);
          const customer = deposit?.customer_id ? names.get(deposit.customer_id) : undefined;
          const delay = { animationDelay: `${Math.min(i, 8) * 60}ms` };
          return (
            <li key={i}>
              <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <Badge variant={matched ? 'success' : 'danger'}>
                  {tv(r.outcome.replace('_', ' '))}
                </Badge>
                {!matched && r.detail && (
                  <span className="text-muted">{humanizeDetail(r.detail, locale)}</span>
                )}
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-stretch">
                <Side
                  label={t('On-chain')}
                  style={delay}
                  className="animate-snap-right rounded-l-xl"
                  tone={matched ? 'ok' : 'bad'}
                  missing={!r.deposit_id ? t('No deposit') : undefined}
                  amount={deposit && displayAmount(deposit.amount)}
                  note={customer}
                >
                  {r.deposit_id && (
                    <Link href={`/deposits?deposit=${r.deposit_id}`} className="underline">
                      <Mono title={r.deposit_id}>{shortAddress(r.deposit_id, 5)}</Mono>
                    </Link>
                  )}
                </Side>
                <span
                  aria-hidden="true"
                  style={delay}
                  className={cn(
                    'flex w-9 items-center justify-center border-y md:w-12',
                    matched
                      ? 'border-mint/30 bg-mint/10 text-mint'
                      : 'border-danger/40 bg-danger/10 text-danger',
                  )}
                >
                  {matched ? <Equal className="h-4 w-4" /> : <EqualNot className="h-4 w-4" />}
                </span>
                <Side
                  label={t('Your records')}
                  style={delay}
                  className="animate-snap-left rounded-r-xl"
                  tone={matched ? 'ok' : 'bad'}
                  missing={!r.internal_record_id ? t('No record') : undefined}
                  amount={internal && displayAmount(internal)}
                  differs={r.outcome === 'amount_mismatch'}
                  note={
                    r.outcome === 'customer_mismatch'
                      ? t('Another customer')
                      : matched
                        ? customer
                        : undefined
                  }
                >
                  {r.internal_record_id && (
                    <Mono title={r.internal_record_id}>
                      {shortAddress(r.internal_record_id, 5)}
                    </Mono>
                  )}
                </Side>
              </div>
            </li>
          );
        })}
      </ul>
      {run.results.length === 0 && (
        <p className="text-sm text-muted">{t('There was nothing to compare.')}</p>
      )}
    </>
  );
}

function Side({
  label,
  amount,
  note,
  missing,
  differs,
  tone,
  className,
  style,
  children,
}: {
  label: string;
  amount?: string;
  note?: string;
  missing?: string;
  differs?: boolean;
  tone: 'ok' | 'bad';
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <div
      style={style}
      className={cn(
        'min-w-0 border p-3 text-sm md:p-4',
        tone === 'ok' ? 'border-mint/30' : 'border-danger/40',
        missing ? 'border-dashed' : 'bg-panel',
        className,
      )}
    >
      <p className="text-xs text-muted">{label}</p>
      {missing ? (
        <p className="mt-1 text-danger">{missing}</p>
      ) : (
        <>
          {amount && (
            <p
              className={cn(
                'mt-1 truncate font-display text-lg font-semibold tabular-nums',
                differs && 'text-danger',
              )}
            >
              {amount}
            </p>
          )}
          {note && <p className="truncate text-muted">{note}</p>}
          {children}
        </>
      )}
    </div>
  );
}
