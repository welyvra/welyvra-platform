import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { SidePanel } from '@/components/ui/SidePanel';
import { Mono } from '@/components/ui/Table';
import { displayAmount, formatDate, shortAddress } from '@/lib/format';
import { type Case, type Deposit, type List, type Run, api } from '@/services/api';
import { getTranslations } from '@/services/locale';
import { type Step, Timeline } from './Timeline';

type RunDetail = Run & { results: { outcome: string; deposit_id: string | null }[] };

/** What can be proven about one deposit, in the order it happened. */
export async function DepositDetails({
  deposit: d,
  customer,
  closeHref,
}: {
  deposit: Deposit;
  customer: string | undefined;
  closeHref: string;
}) {
  const { t, tv } = await getTranslations();
  const [runs, cases] = await Promise.all([
    api<List<Run>>('/v1/reconciliation-runs?limit=1'),
    d.status === 'unattributed' ? api<List<Case>>('/v1/cases?limit=100') : null,
  ]);
  const last = runs.data[0];
  const run = last ? await api<RunDetail>(`/v1/reconciliation-runs/${last.id}`) : null;
  const outcome = run?.results.find((r) => r.deposit_id === d.id)?.outcome;
  const caseId = cases?.data.find((c) => c.subject_ref === `deposit:${d.id}`)?.id;
  const attributed = d.status === 'attributed';

  const steps: Step[] = [
    {
      key: 'received',
      state: 'done',
      title: t('Received on-chain'),
      body: t('Ledger {ledger}, {date}', {
        ledger: d.ledger,
        date: formatDate(d.ledger_closed_at),
      }),
    },
    {
      key: 'attributed',
      state: attributed ? 'done' : 'problem',
      title: attributed
        ? t('Attributed to {customer}', { customer: customer ?? '' })
        : t('No customer found'),
      body: attributed ? (
        d.routing_kind ? (
          <Mono>{`${d.routing_kind}:${d.routing_value}`}</Mono>
        ) : (
          t('Assigned by a person. The reason is in the audit log.')
        )
      ) : caseId ? (
        <Link href={`/cases/${caseId}`} className="text-white underline underline-offset-4">
          {t('Open the case')}
        </Link>
      ) : undefined,
    },
    {
      key: 'posted',
      state: 'done',
      title: t('Posted to the ledger'),
      body: t(
        attributed
          ? 'Credited to the customer with a balanced entry.'
          : 'Held in the unattributed account until it has an owner.',
      ),
    },
    {
      key: 'reconciled',
      state: !outcome ? 'waiting' : outcome === 'matched' ? 'done' : 'problem',
      title: outcome ? t('Compared with your records') : t('Not reconciled yet'),
      body:
        outcome && last ? (
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={outcome === 'matched' ? statusVariant(outcome) : 'warning'}>
              {tv(outcome.replace('_', ' '))}
            </Badge>
            {formatDate(last.created_at)}
          </span>
        ) : (
          t('Run a reconciliation to compare it.')
        ),
    },
  ];
  return (
    <SidePanel title={displayAmount(d.amount)} closeHref={closeHref} key={d.id}>
      <Timeline steps={steps} />
      <h3 className="mt-8 font-display text-lg font-semibold">{t('Evidence')}</h3>
      <dl className="mt-3 space-y-3 text-sm">
        {(
          [
            ['Transaction', d.tx_hash],
            ['From', d.from_address],
            ['Token contract', d.token_contract],
            ['Event', d.event_id],
          ] as const
        ).map(
          ([label, value]) =>
            value && (
              <div key={label} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <dt className="text-muted">{t(label)}</dt>
                  <dd>
                    <Mono title={value}>{shortAddress(value, 10)}</Mono>
                  </dd>
                </div>
                <CopyButton value={value} />
              </div>
            ),
        )}
      </dl>
      <a
        href={`https://stellar.expert/explorer/testnet/tx/${d.tx_hash}`}
        target="_blank"
        rel="noreferrer noopener"
        className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-2 px-3.5 py-2 text-sm hover:bg-slate"
      >
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
        {t('View on Stellar Expert')}
      </a>
    </SidePanel>
  );
}
