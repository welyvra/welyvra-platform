'use client';
import { useActionState, useState } from 'react';
import {
  type ActionState,
  attributeDeposit,
  createCustomer,
  issueDepositAddress,
  postAdjustment,
  registerAccount,
  runReconciliation,
  transitionCase,
} from '@/app/actions';
import { useTranslations } from './LocaleProvider';
import { Button } from './ui/Button';
import { CheckMark } from './ui/CheckMark';

function Feedback({ state }: { state: ActionState }) {
  const { t, tv } = useTranslations();
  if (state.error)
    return (
      <p role="alert" className="text-sm text-danger">
        {tv(state.error)}
      </p>
    );
  if (state.ok)
    return (
      <p role="status" className="inline-flex animate-settle items-center gap-2 text-sm text-mint">
        <CheckMark />
        {t(state.ok)}
      </p>
    );
  return null;
}

const field =
  'w-full rounded-lg border border-slate-2 bg-midnight px-3 py-2 text-sm text-white transition-colors placeholder:text-muted hover:border-muted';

export function RunReconciliationButton({
  variant = 'primary',
}: {
  variant?: 'primary' | 'secondary';
}) {
  const { t } = useTranslations();
  const [state, action, pending] = useActionState(runReconciliation, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <Button variant={variant} disabled={pending}>
        {t(pending ? 'Running…' : 'Run reconciliation')}
      </Button>
      <Feedback state={state} />
    </form>
  );
}

export function AttributeForm({
  caseId,
  depositId,
  customers,
}: {
  caseId: string;
  depositId: string;
  customers: { id: string; label: string }[];
}) {
  const { t } = useTranslations();
  const [state, action, pending] = useActionState(attributeDeposit, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="depositId" value={depositId} />
      <input type="hidden" name="caseId" value={caseId} />
      <div>
        <label htmlFor="customerId" className="mb-1 block text-xs text-muted">
          {t('Customer')}
        </label>
        <select id="customerId" name="customerId" required className={field}>
          <option value="">{t('Select a customer')}</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="attr-reason" className="mb-1 block text-xs text-muted">
          {t('Reason (recorded in the audit log)')}
        </label>
        <input
          id="attr-reason"
          name="reason"
          required
          minLength={3}
          className={field}
          placeholder={t('e.g. customer sent the receipt')}
        />
      </div>
      <Button disabled={pending}>{t('Attribute deposit')}</Button>
      <Feedback state={state} />
    </form>
  );
}

export function TransitionForm({ caseId, options }: { caseId: string; options: string[] }) {
  const { t, tv } = useTranslations();
  const [state, action, pending] = useActionState(transitionCase, {});
  if (options.length === 0)
    return <p className="text-sm text-muted">{t('This case is closed.')}</p>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="caseId" value={caseId} />
      <div>
        <label htmlFor="to" className="mb-1 block text-xs text-muted">
          {t('New status')}
        </label>
        <select id="to" name="to" required className={field}>
          {options.map((o) => (
            <option key={o} value={o}>
              {tv(o)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="case-reason" className="mb-1 block text-xs text-muted">
          {t('Reason')}
        </label>
        <input id="case-reason" name="reason" required minLength={3} className={field} />
      </div>
      <Button variant="secondary" disabled={pending}>
        {t('Update case')}
      </Button>
      <Feedback state={state} />
    </form>
  );
}

function TextField(props: { id: string; label: string } & React.ComponentProps<'input'>) {
  const { label, ...input } = props;
  return (
    <div className="min-w-48 flex-1">
      <label htmlFor={input.id} className="mb-1 block text-xs text-muted">
        {label}
      </label>
      <input {...input} name={input.id} className={field} />
    </div>
  );
}

export function CreateCustomerForm() {
  const { t } = useTranslations();
  const [state, action, pending] = useActionState(createCustomer, {});
  return (
    <form action={action} className="mb-6 space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        <TextField id="externalRef" label={t('Your reference')} required maxLength={200} />
        <TextField id="name" label={t('Name (optional)')} maxLength={200} />
        <Button disabled={pending}>{t('Create customer')}</Button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function RegisterAccountForm() {
  const { t } = useTranslations();
  const [state, action, pending] = useActionState(registerAccount, {});
  return (
    <form action={action} className="mt-4 space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        <TextField
          id="address"
          label={t('Testnet account (G… or C…)')}
          required
          pattern="[GC][A-Z2-7]{55}"
        />
        <TextField id="label" label={t('Label (optional)')} maxLength={200} />
        <Button disabled={pending}>{t('Register account')}</Button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function IssueAddressForm({
  customers,
  accounts,
}: {
  customers: { id: string; label: string }[];
  accounts: { id: string; label: string }[];
}) {
  const { t } = useTranslations();
  const [state, action, pending] = useActionState(issueDepositAddress, {});
  return (
    <form action={action} className="mb-6 space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        {(
          [
            ['customerId', 'Customer', customers],
            ['accountId', 'Receiving account', accounts],
          ] as const
        ).map(([id, label, options]) => (
          <div key={id} className="min-w-48 flex-1">
            <label htmlFor={id} className="mb-1 block text-xs text-muted">
              {t(label)}
            </label>
            <select id={id} name={id} required className={field}>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        ))}
        <Button disabled={pending}>{t('Issue address')}</Button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function AdjustmentForm({
  caseId,
  customers,
  defaultCustomerId,
  defaultAmount,
  defaultDirection = 'credit',
  asset,
}: {
  caseId?: string;
  customers: { id: string; label: string }[];
  defaultCustomerId?: string;
  defaultAmount?: string;
  defaultDirection?: 'credit' | 'debit';
  asset?: string;
}) {
  const { t } = useTranslations();
  // One key per form instance: a double click or a retry posts the adjustment once.
  const [key] = useState(() => crypto.randomUUID());
  const [state, action, pending] = useActionState(postAdjustment, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="idempotencyKey" value={key} />
      {caseId && <input type="hidden" name="caseId" value={caseId} />}
      {asset && <input type="hidden" name="asset" value={asset} />}
      <div>
        <label htmlFor="adj-customer" className="mb-1 block text-xs text-muted">
          {t('Customer')}
        </label>
        <select
          id="adj-customer"
          name="customerId"
          required
          defaultValue={defaultCustomerId ?? ''}
          className={field}
        >
          <option value="">{t('Select a customer')}</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-3">
        <div className="w-32 shrink-0">
          <label htmlFor="adj-direction" className="mb-1 block text-xs text-muted">
            {t('Direction')}
          </label>
          <select
            id="adj-direction"
            name="direction"
            defaultValue={defaultDirection}
            className={field}
          >
            <option value="credit">{t('Credit')}</option>
            <option value="debit">{t('Debit')}</option>
          </select>
        </div>
        <div className="flex-1">
          <label htmlFor="adj-amount" className="mb-1 block text-xs text-muted">
            {t('Amount')}
          </label>
          <input
            id="adj-amount"
            name="amount"
            required
            inputMode="decimal"
            pattern="[0-9]+(\.[0-9]{1,7})?"
            defaultValue={defaultAmount}
            placeholder="0.0000000"
            className={`${field} font-mono tabular-nums`}
          />
        </div>
      </div>
      <div>
        <label htmlFor="adj-reason" className="mb-1 block text-xs text-muted">
          {t('Reason (recorded in the audit log)')}
        </label>
        <input
          id="adj-reason"
          name="reason"
          required
          minLength={3}
          className={field}
          placeholder={t('e.g. bank fee absorbed by us')}
        />
      </div>
      <Button variant="secondary" disabled={pending}>
        {t('Record adjustment')}
      </Button>
      <Feedback state={state} />
    </form>
  );
}
