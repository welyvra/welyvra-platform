import Link from 'next/link';
import { cn } from '@/lib/cn';
import { PageHeader } from '@/components/PageHeader';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { DepositDetails } from '@/components/DepositDetails';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mono, Table, Td } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { type Customer, ApiError, type Deposit, type List, api } from '@/services/api';
import { displayAmount, formatDate, shortAddress } from '@/lib/format';
import { getTranslations } from '@/services/locale';

export const dynamic = 'force-dynamic';

export default async function Deposits({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; deposit?: string }>;
}) {
  const { t, tv } = await getTranslations();
  const { status, deposit: selectedId } = await searchParams;
  const filter = status === 'attributed' || status === 'unattributed' ? `&status=${status}` : '';
  const [deposits, customers] = await Promise.all([
    api<List<Deposit>>(`/v1/deposits?limit=100${filter}`),
    api<List<Customer>>('/v1/customers?limit=100'),
  ]);
  const names = new Map(customers.data.map((c) => [c.id, c.name ?? c.external_ref]));
  const listHref = filter ? `/deposits?status=${status}` : '/deposits';
  // A shared link may point to a deposit outside the current list.
  const selected = /^[0-9a-f-]{36}$/.test(selectedId ?? '')
    ? (deposits.data.find((d) => d.id === selectedId) ??
      (await api<Deposit>(`/v1/deposits/${selectedId}`).catch((e) => {
        if (e instanceof ApiError && e.status === 404) return undefined;
        throw e;
      })))
    : undefined;
  return (
    <>
      <PageHeader
        title={t('Deposits')}
        description={t('Every deposit to your receiving accounts, newest first.')}
      />
      <Tabs
        label={t('Filter')}
        active={filter ? (status ?? '') : ''}
        items={[
          { value: '', label: t('All'), href: '/deposits' },
          { value: 'attributed', label: t('Attributed'), href: '/deposits?status=attributed' },
          {
            value: 'unattributed',
            label: t('Unattributed'),
            href: '/deposits?status=unattributed',
          },
        ]}
      />
      {deposits.data.length === 0 ? (
        <EmptyState
          title={t('No deposits yet')}
          description={t(
            'Deposits appear here once the ingestion worker sees payments to a registered receiving account.',
          )}
        />
      ) : (
        <Table
          caption="Deposits"
          head={['Status', 'Customer', 'Amount', 'Routing key', 'Transaction', 'Ledger time']}
        >
          {deposits.data.map((d) => (
            <tr key={d.id} className={cn('relative', d.id === selected?.id && 'bg-slate/60')}>
              <Td>
                <Badge variant={statusVariant(d.status)}>{tv(d.status)}</Badge>
              </Td>
              <Td>
                {d.customer_id ? (
                  (names.get(d.customer_id) ?? shortAddress(d.customer_id))
                ) : (
                  <span className="text-muted">—</span>
                )}
              </Td>
              <Td className="text-right tabular-nums">
                <Link
                  href={`${listHref}${filter ? '&' : '?'}deposit=${d.id}`}
                  scroll={false}
                  className="font-medium after:absolute after:inset-0"
                >
                  {displayAmount(d.amount)}
                </Link>
              </Td>
              <Td>
                {d.routing_kind ? (
                  <Mono>{`${d.routing_kind}:${d.routing_value}`}</Mono>
                ) : (
                  <span className="text-muted">{t('none')}</span>
                )}
              </Td>
              <Td>
                <a
                  href={`https://stellar.expert/explorer/testnet/tx/${d.tx_hash}`}
                  className="relative z-10 underline decoration-slate-2 underline-offset-4 hover:decoration-mint"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <Mono title={d.tx_hash}>{shortAddress(d.tx_hash, 6)}</Mono>
                </a>
              </Td>
              <Td className="text-xs text-muted">{formatDate(d.ledger_closed_at)}</Td>
            </tr>
          ))}
        </Table>
      )}
      {selected && (
        <DepositDetails
          deposit={selected}
          customer={selected.customer_id ? names.get(selected.customer_id) : undefined}
          closeHref={listHref}
        />
      )}
    </>
  );
}
