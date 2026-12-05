'use server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOCALE_COOKIE, type MessageKey, isLocale } from '@/lib/i18n';
import { parseDecimal } from '@welyvra/core';
import { parseRecords } from '@/lib/csv';
import { SAC_DECIMALS, TESTNET_NATIVE_SAC } from '@/lib/format';
import { API_KEY_COOKIE, ApiError, type Customer, type List, api } from '@/services/api';

export async function login(formData: FormData) {
  const key = String(formData.get('apiKey') ?? '').trim();
  if (!/^wlv_[a-z0-9]{12}_[a-z0-9]{32}$/.test(key)) redirect('/login?error=format');
  (await cookies()).set(API_KEY_COOKIE, key, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  });
  redirect('/');
}

export async function logout() {
  (await cookies()).delete(API_KEY_COOKIE);
  redirect('/login');
}

export async function setLocale(formData: FormData) {
  const locale = formData.get('locale');
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath('/', 'layout');
}

/** `ok` is translated where it is shown; `error` may be an API message, shown as is when unknown. */
export type ActionState = { error?: string; ok?: MessageKey };

async function run(
  fn: () => Promise<unknown>,
  ok: MessageKey,
  paths: string[],
): Promise<ActionState> {
  try {
    await fn();
  } catch (e) {
    if (e instanceof ApiError) return { error: e.message };
    throw e;
  }
  for (const p of paths) revalidatePath(p);
  return { ok };
}

export async function runReconciliation(_: ActionState): Promise<ActionState> {
  return run(() => api('/v1/reconciliation-runs', { method: 'POST' }), 'Reconciliation completed', [
    '/',
    '/reconciliation',
    '/cases',
  ]);
}

export async function attributeDeposit(_: ActionState, form: FormData): Promise<ActionState> {
  const depositId = String(form.get('depositId'));
  const caseId = String(form.get('caseId') ?? '');
  const result = await run(
    () =>
      api(`/v1/deposits/${depositId}/attribute`, {
        method: 'POST',
        body: { customer_id: String(form.get('customerId')), reason: String(form.get('reason')) },
      }),
    'Deposit attributed',
    ['/', '/deposits', '/cases'],
  );
  // The form unmounts once the case is resolved, so confirm on the case page itself.
  if (result.ok && /^[0-9a-f-]{36}$/.test(caseId)) redirect(`/cases/${caseId}?updated=attributed`);
  return result;
}

export async function transitionCase(_: ActionState, form: FormData): Promise<ActionState> {
  const caseId = String(form.get('caseId'));
  const result = await run(
    () =>
      api(`/v1/cases/${caseId}/transitions`, {
        method: 'POST',
        body: { to: String(form.get('to')), reason: String(form.get('reason')) },
      }),
    'Case updated',
    ['/', '/cases', `/cases/${caseId}`],
  );
  if (result.ok && /^[0-9a-f-]{36}$/.test(caseId)) redirect(`/cases/${caseId}?updated=status`);
  return result;
}

export async function createCustomer(_: ActionState, form: FormData): Promise<ActionState> {
  const name = String(form.get('name') ?? '').trim();
  return run(
    () =>
      api('/v1/customers', {
        method: 'POST',
        body: {
          external_ref: String(form.get('externalRef') ?? '').trim(),
          ...(name ? { name } : {}),
        },
      }),
    'Customer created',
    ['/customers', '/deposit-addresses'],
  );
}

export async function registerAccount(_: ActionState, form: FormData): Promise<ActionState> {
  const label = String(form.get('label') ?? '').trim();
  return run(
    () =>
      api('/v1/receiving-accounts', {
        method: 'POST',
        body: {
          network: 'testnet',
          address: String(form.get('address') ?? '').trim(),
          ...(label ? { label } : {}),
        },
      }),
    'Account registered',
    ['/settings', '/deposit-addresses'],
  );
}

export async function issueDepositAddress(_: ActionState, form: FormData): Promise<ActionState> {
  const customerId = String(form.get('customerId'));
  if (!/^[0-9a-f-]{36}$/.test(customerId)) return { error: 'Select a customer' };
  return run(
    () =>
      api(`/v1/customers/${customerId}/deposit-addresses`, {
        method: 'POST',
        body: { receiving_account_id: String(form.get('accountId')) },
      }),
    'Deposit address ready',
    ['/customers', '/deposit-addresses'],
  );
}

export type ImportState = {
  error?: string;
  rowErrors?: { line: number; message: string }[];
  result?: { created: number; duplicates: number; conflicts: string[]; reconciled: boolean };
};

/** CSV of internal records -> POST /v1/internal-records. Parsed again here: the browser preview is only a preview. */
export async function importRecords(_: ImportState, form: FormData): Promise<ImportState> {
  const text = String(form.get('csv') ?? '');
  if (!text.trim()) return { error: 'Choose a CSV file first.' };
  if (text.length > 1_000_000) return { error: 'The file is larger than 1 MB.' };
  const customers = await api<List<Customer>>('/v1/customers?limit=100');
  const byRef = new Map<string, string>();
  for (const c of customers.data) {
    byRef.set(c.external_ref, c.id);
    byRef.set(c.id, c.id);
  }
  const parsed = parseRecords(text, byRef);
  if (parsed.errors.length) return { rowErrors: parsed.errors };
  if (parsed.records.length === 0) return { error: 'The file has no records.' };
  try {
    const result = await api<{ created: number; duplicates: number; conflicts: string[] }>(
      '/v1/internal-records',
      { method: 'POST', body: { records: parsed.records } },
    );
    const reconcile = form.get('reconcile') === 'on';
    if (reconcile) await api('/v1/reconciliation-runs', { method: 'POST' });
    for (const p of ['/', '/reconciliation', '/cases']) revalidatePath(p);
    return { result: { ...result, reconciled: reconcile } };
  } catch (e) {
    if (e instanceof ApiError) return { error: e.message };
    throw e;
  }
}

/** Manual adjustment (FR-12). The idempotency key comes from the form so a double submit posts once. */
export async function postAdjustment(_: ActionState, form: FormData): Promise<ActionState> {
  const caseId = String(form.get('caseId') ?? '');
  let units: bigint;
  try {
    units = parseDecimal(String(form.get('amount') ?? ''), SAC_DECIMALS);
  } catch {
    return { error: 'Enter an amount with up to 7 decimals.' };
  }
  if (units <= 0n) return { error: 'Enter an amount greater than zero.' };
  const signed = form.get('direction') === 'debit' ? -units : units;
  const result = await run(
    () =>
      api('/v1/adjustments', {
        method: 'POST',
        body: {
          idempotency_key: String(form.get('idempotencyKey') ?? ''),
          customer_id: String(form.get('customerId') ?? ''),
          token_contract: String(form.get('asset') || TESTNET_NATIVE_SAC),
          amount: signed.toString(),
          reason: String(form.get('reason') ?? ''),
          ...(/^[0-9a-f-]{36}$/.test(caseId) ? { case_id: caseId } : {}),
        },
      }),
    'Adjustment recorded',
    ['/', '/cases', '/audit'],
  );
  if (result.ok && /^[0-9a-f-]{36}$/.test(caseId)) redirect(`/cases/${caseId}?updated=adjusted`);
  return result;
}
