'use client';
import { FileUp } from 'lucide-react';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { type ImportState, importRecords } from '@/app/actions';
import { parseRecords } from '@/lib/csv';
import { useTranslations } from './LocaleProvider';
import { Button } from './ui/Button';
import { CheckMark } from './ui/CheckMark';

const SAMPLE = 'external_id,amount,customer,asset,tx_hash\ninv-1001,12.5,alice,XLM,\n';

/**
 * Upload internal records as CSV. The file is read in the browser for a preview (nothing is sent
 * until the operator confirms); the server parses and validates it again before calling the API.
 */
export function ImportRecords({ customers }: { customers: { id: string; ref: string }[] }) {
  const { t, tv } = useTranslations();
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [state, action, pending] = useActionState<ImportState, FormData>(importRecords, {});
  const byRef = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of customers) {
      m.set(c.ref, c.id);
      m.set(c.id, c.id);
    }
    return m;
  }, [customers]);
  const input = useRef<HTMLInputElement>(null);
  async function load(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setText(file.size > 1_000_000 ? '' : await file.text());
  }
  // A file picked before the page finished loading fired its change event before React listened.
  useEffect(() => {
    void load(input.current?.files?.[0]);
  }, []);
  const preview = useMemo(() => (text ? parseRecords(text, byRef) : null), [text, byRef]);
  // The server parses again; its row errors only matter when the preview found none.
  const rowErrors = preview?.errors.length ? preview.errors : (state.rowErrors ?? []);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="csv" value={text} />
      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-2 px-4 py-6 text-center text-sm text-muted transition-colors hover:border-iris hover:text-white">
        <FileUp aria-hidden className="h-6 w-6" />
        <span>{fileName || t('Choose a CSV file')}</span>
        <span className="text-xs">
          {t('Columns: external_id, amount (e.g. 12.5), customer, asset (XLM or C…), tx_hash')}
        </span>
        <input
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          ref={input}
          onChange={(e) => void load(e.target.files?.[0])}
        />
      </label>
      <a
        className="inline-block text-xs text-muted underline hover:text-white"
        download="welyvra-records-sample.csv"
        href={`data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE)}`}
      >
        {t('Download a sample file')}
      </a>

      {preview && preview.records.length > 0 && rowErrors.length === 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-2">
          <table className="w-full text-left text-xs">
            <caption className="px-3 py-2 text-left text-muted">
              {t('{count} records ready to send', { count: preview.records.length })}
            </caption>
            <thead className="text-muted">
              <tr>
                <th className="px-3 py-1 font-medium">external_id</th>
                <th className="px-3 py-1 text-right font-medium">{t('Amount')}</th>
                <th className="px-3 py-1 font-medium">{t('Customer')}</th>
              </tr>
            </thead>
            <tbody>
              {preview.preview.slice(0, 8).map((r) => (
                <tr key={r.line} className="border-t border-slate-2">
                  <td className="px-3 py-1 font-mono">{r.external_id}</td>
                  <td className="px-3 py-1 text-right font-mono tabular-nums">{r.amount}</td>
                  <td className="px-3 py-1">{r.customer || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {preview.records.length > 8 && (
            <p className="border-t border-slate-2 px-3 py-1 text-xs text-muted">
              {t('and {count} more', { count: preview.records.length - 8 })}
            </p>
          )}
        </div>
      )}

      {rowErrors.length > 0 && (
        <ul
          role="alert"
          className="space-y-1 rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          {rowErrors.slice(0, 6).map((e) => (
            <li key={`${e.line}-${e.message}`}>
              {t('Line {line}', { line: e.line })}: {e.message}
            </li>
          ))}
          {rowErrors.length > 6 && (
            <li>{t('and {count} more', { count: rowErrors.length - 6 })}</li>
          )}
        </ul>
      )}

      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" name="reconcile" defaultChecked className="accent-iris" />
        {t('Run a reconciliation right after')}
      </label>
      <Button
        disabled={pending || !preview || preview.records.length === 0 || preview.errors.length > 0}
      >
        {t(pending ? 'Sending…' : 'Send records')}
      </Button>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {tv(state.error)}
        </p>
      )}
      {state.result && (
        <p role="status" className="flex animate-settle items-start gap-2 text-sm text-mint">
          <CheckMark className="mt-0.5 shrink-0" />
          <span>
            {t('{created} new, {duplicates} already sent', {
              created: state.result.created,
              duplicates: state.result.duplicates,
            })}
            {state.result.conflicts.length > 0 && (
              <span className="block text-warning">
                {t('Rejected, already sent with other values: {ids}', {
                  ids: state.result.conflicts.join(', '),
                })}
              </span>
            )}
            {state.result.reconciled && (
              <span className="block text-muted">{t('Reconciliation completed')}</span>
            )}
          </span>
        </p>
      )}
    </form>
  );
}
