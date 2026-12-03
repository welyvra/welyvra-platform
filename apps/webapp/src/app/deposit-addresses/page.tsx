import { IssueAddressForm } from '@/components/Forms';
import { PageHeader } from '@/components/PageHeader';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mono, Table, Td } from '@/components/ui/Table';
import { shortAddress } from '@/lib/format';
import {
  type Customer,
  type DepositAddress,
  type List,
  type ReceivingAccount,
  api,
} from '@/services/api';
import { getTranslations } from '@/services/locale';

export const dynamic = 'force-dynamic';

export default async function DepositAddresses() {
  const { t } = await getTranslations();
  const [addresses, customers, accounts] = await Promise.all([
    api<List<DepositAddress>>('/v1/deposit-addresses?limit=100'),
    api<List<Customer>>('/v1/customers?limit=100'),
    api<List<ReceivingAccount>>('/v1/receiving-accounts'),
  ]);
  const names = new Map(customers.data.map((c) => [c.id, c.name ?? c.external_ref]));
  const labels = new Map(accounts.data.map((a) => [a.id, a.label ?? shortAddress(a.address, 6)]));
  return (
    <>
      <PageHeader
        title={t('Deposit addresses')}
        description={t(
          'One shared account, one address per customer: W for smart accounts, M for classic accounts. They hold no balance of their own; funds settle in the shared account.',
        )}
      />
      {customers.data.length > 0 && accounts.data.length > 0 && (
        <IssueAddressForm
          customers={customers.data.map((c) => ({ id: c.id, label: c.name ?? c.external_ref }))}
          accounts={accounts.data.map((a) => ({
            id: a.id,
            label: t('{account} ({kind} address)', {
              account: labels.get(a.id) ?? '',
              kind: a.address.startsWith('C') ? 'W' : 'M',
            }),
          }))}
        />
      )}
      {addresses.data.length === 0 ? (
        <EmptyState
          title={t('No deposit addresses yet')}
          description={t(
            'Register a receiving account in Settings, create a customer, then issue an address.',
          )}
        />
      ) : (
        <Table caption="Deposit addresses" head={['Customer', 'Account', 'Address', 'Routing ID']}>
          {addresses.data.map((a) => (
            <tr key={a.receiving_account_id + a.routing_id}>
              <Td>{names.get(a.customer_id) ?? shortAddress(a.customer_id)}</Td>
              <Td>{labels.get(a.receiving_account_id)}</Td>
              <Td className="max-w-md">
                <span className="flex items-center justify-between gap-3">
                  <span className="break-all select-all">
                    <Mono>{a.address}</Mono>
                  </span>
                  <CopyButton value={a.address} />
                </span>
              </Td>
              <Td>
                <Mono>{a.routing_id}</Mono>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
