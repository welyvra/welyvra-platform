import { notFound } from 'next/navigation';
import { AdjustmentForm, AttributeForm, TransitionForm } from '@/components/Forms';
import { PageHeader } from '@/components/PageHeader';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { Timeline } from '@/components/Timeline';
import { CheckMark } from '@/components/ui/CheckMark';
import { Card, CardTitle } from '@/components/ui/Card';
import { Mono } from '@/components/ui/Table';
import { ApiError, type Case, type Customer, type Deposit, type List, api } from '@/services/api';
import { CASE_LABELS, displayAmount, formatDate, humanizeDetail, shortAddress } from '@/lib/format';
import { getTranslations } from '@/services/locale';

export const dynamic = 'force-dynamic';
type Detail = Case & {
  events: {
    actor: string;
    from_status: string | null;
    to_status: string;
    reason: string;
    at: string;
  }[];
};
const NEXT: Record<string, string[]> = {
  open: ['investigating', 'resolved', 'dismissed'],
  investigating: ['resolved', 'dismissed'],
  resolved: [],
  dismissed: [],
};

export default async function CaseDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ updated?: string }>;
}) {
  const { locale, t, tv } = await getTranslations();
  const { id } = await params;
  const { updated } = await searchParams;
  const c = await api<Detail>(`/v1/cases/${encodeURIComponent(id)}`).catch((e) => {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  });
  const depositId = /^deposit:([0-9a-f-]{36})/.exec(c.subject_ref)?.[1];
  const [deposit, customers] = await Promise.all([
    depositId ? api<Deposit>(`/v1/deposits/${depositId}`).catch(() => null) : null,
    api<List<Customer>>('/v1/customers?limit=100'),
  ]);
  const customerOptions = customers.data.map((x) => ({
    id: x.id,
    label: x.name ?? x.external_ref,
  }));
  const isOpen = c.status === 'open' || c.status === 'investigating';
  const canAdjust = isOpen && c.kind !== 'unattributed_deposit';
  // "on-chain 20000000, internal 19000000": suggest the difference, debiting when the chain shows more.
  const [, onchain, internal] = /^on-chain (\d+), internal (\d+)$/.exec(c.detail ?? '') ?? [];
  const diff = onchain && internal ? BigInt(onchain) - BigInt(internal) : null;
  const canAttribute = c.kind === 'unattributed_deposit' && deposit?.status === 'unattributed';

  return (
    <>
      <PageHeader
        title={tv(CASE_LABELS[c.kind] ?? c.kind)}
        description={t('Opened {date}', { date: formatDate(c.created_at) })}
        action={
          <Badge
            key={c.status}
            className={updated ? 'animate-stamp' : undefined}
            variant={statusVariant(c.status)}
          >
            {tv(c.status)}
          </Badge>
        }
      />
      {updated && (
        <p
          role="status"
          className="mb-4 flex animate-settle items-center gap-3 rounded-lg border border-mint/30 bg-mint/10 px-4 py-3 text-sm text-mint"
        >
          <CheckMark className="h-5 w-5 shrink-0" />
          {updated === 'attributed'
            ? t('Deposit attributed. A new ledger entry was recorded and this case is resolved.')
            : updated === 'adjusted'
              ? t('Adjustment recorded as a new ledger entry. This case is resolved.')
              : t('Case updated.')}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {deposit && (
            <Card>
              <CardTitle>{t('Deposit')}</CardTitle>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted">{t('Amount')}</dt>
                <dd className="font-mono tabular-nums">{displayAmount(deposit.amount)}</dd>
                <dt className="text-muted">{t('Routing key')}</dt>
                <dd>
                  {deposit.routing_kind ? (
                    <Mono>{`${deposit.routing_kind}:${deposit.routing_value}`}</Mono>
                  ) : (
                    t('none')
                  )}
                </dd>
                <dt className="text-muted">{t('From')}</dt>
                <dd>
                  {deposit.from_address ? (
                    <Mono title={deposit.from_address}>
                      {shortAddress(deposit.from_address, 6)}
                    </Mono>
                  ) : (
                    '—'
                  )}
                </dd>
                <dt className="text-muted">{t('Transaction')}</dt>
                <dd>
                  <Mono title={deposit.tx_hash}>{shortAddress(deposit.tx_hash, 8)}</Mono>
                </dd>
              </dl>
            </Card>
          )}
          {c.detail && (
            <Card>
              <CardTitle>{t('Detail')}</CardTitle>
              <p className="mt-2 text-sm text-muted">{humanizeDetail(c.detail, locale)}</p>
            </Card>
          )}
          <Card>
            <CardTitle>{t('History')}</CardTitle>
            <div className="mt-4">
              <Timeline
                steps={c.events.map((e, i) => ({
                  key: String(i),
                  state: e.to_status === 'resolved' ? 'done' : 'problem',
                  title: (
                    <>
                      <span className="first-letter:uppercase inline-block">{tv(e.to_status)}</span>{' '}
                      <span className="font-normal text-muted">
                        {t('by {actor}', { actor: e.actor })}
                      </span>
                    </>
                  ),
                  body: (
                    <>
                      {e.from_status ? e.reason : tv(e.reason)}
                      <span className="block text-xs">{formatDate(e.at)}</span>
                    </>
                  ),
                }))}
              />
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          {canAttribute && depositId && (
            <Card>
              <CardTitle>{t('Attribute to a customer')}</CardTitle>
              <p className="mb-3 mt-1 text-xs text-muted">
                {t(
                  'Creates a new ledger entry and resolves this case. Nothing existing is edited.',
                )}
              </p>
              <AttributeForm caseId={c.id} depositId={depositId} customers={customerOptions} />
            </Card>
          )}
          {canAdjust && (
            <Card>
              <CardTitle>{t('Settle with an adjustment')}</CardTitle>
              <p className="mb-3 mt-1 text-xs text-muted">
                {t(
                  'Records a new balanced ledger entry with your reason and resolves this case. Nothing existing is edited.',
                )}
              </p>
              <AdjustmentForm
                caseId={c.id}
                customers={customerOptions}
                defaultCustomerId={deposit?.customer_id ?? undefined}
                asset={deposit?.token_contract}
                defaultAmount={
                  diff
                    ? displayAmount((diff < 0n ? -diff : diff).toString()).replaceAll(',', '')
                    : undefined
                }
                defaultDirection={diff !== null && diff > 0n ? 'debit' : 'credit'}
              />
            </Card>
          )}
          <Card>
            <CardTitle>{t('Change status')}</CardTitle>
            <div className="mt-3">
              <TransitionForm caseId={c.id} options={NEXT[c.status] ?? []} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
