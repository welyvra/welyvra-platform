import { RegisterAccountForm } from '@/components/Forms';
import { PageHeader } from '@/components/PageHeader';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { Card, CardTitle } from '@/components/ui/Card';
import { Mono } from '@/components/ui/Table';
import { type List, type ReceivingAccount, type SyncStatus, api } from '@/services/api';
import { formatDate, shortAddress } from '@/lib/format';
import { getTranslations } from '@/services/locale';

export const dynamic = 'force-dynamic';

export default async function Settings() {
  const { t } = await getTranslations();
  const [accounts, sync] = await Promise.all([
    api<List<ReceivingAccount>>('/v1/receiving-accounts'),
    api<List<SyncStatus>>('/v1/sync-status'),
  ]);
  return (
    <>
      <PageHeader
        title={t('Settings')}
        description={t(
          'Receiving accounts and ingestion status. API keys and webhooks are managed through the API (admin role).',
        )}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>{t('Receiving accounts')}</CardTitle>
          {accounts.data.length === 0 ? (
            <p className="mt-3 text-sm text-muted">
              {t("None yet. Register the account that receives your customers' payments.")}
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {accounts.data.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3">
                  <span>
                    {a.label ?? t('Unnamed')} <span className="text-muted">· {a.network}</span>
                  </span>
                  <Mono title={a.address}>{shortAddress(a.address, 6)}</Mono>
                </li>
              ))}
            </ul>
          )}
          <RegisterAccountForm />
        </Card>
        <Card>
          <CardTitle>{t('Ingestion streams')}</CardTitle>
          {sync.data.length === 0 ? (
            <p className="mt-3 text-sm text-muted">{t('The worker has not run yet.')}</p>
          ) : (
            <ul className="mt-3 space-y-3 text-sm">
              {sync.data.map((s) => (
                <li key={s.network + s.source}>
                  <div className="flex items-center justify-between gap-3">
                    <span>
                      {s.network} · {s.source}
                    </span>
                    <Badge variant={statusVariant(s.status)}>
                      {t(s.status === 'ok' ? 'in sync' : 'gap detected')}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted">
                    {t('Ledger {ledger} · updated {date}', {
                      ledger: s.last_ledger,
                      date: formatDate(s.updated_at),
                    })}
                  </p>
                  {s.status_detail && <p className="text-xs text-danger">{s.status_detail}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
