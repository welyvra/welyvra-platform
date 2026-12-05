import { parseDecimal } from '@welyvra/core';
import { SAC_DECIMALS, TESTNET_NATIVE_SAC } from './format';

export const MAX_ROWS = 1000;

/** RFC 4180 subset: commas, double-quoted fields with "" escapes, LF or CRLF line ends. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''));
}

export interface RecordRow {
  external_id: string;
  amount: string;
  token_contract: string;
  customer_id?: string;
  tx_hash?: string;
}
export interface RowError {
  /** 1-based line in the file, header included. */
  line: number;
  message: string;
}
export interface ParsedRecords {
  records: RecordRow[];
  /** What each record looked like in the file, for the preview. */
  preview: { line: number; external_id: string; amount: string; customer: string }[];
  errors: RowError[];
}

const ALIASES: Record<string, string> = {
  external_id: 'external_id',
  id: 'external_id',
  reference: 'external_id',
  amount: 'amount',
  customer: 'customer',
  customer_ref: 'customer',
  customer_id: 'customer',
  asset: 'asset',
  token_contract: 'asset',
  tx_hash: 'tx_hash',
  transaction: 'tx_hash',
};

/**
 * Turns a CSV of internal records into API records. Amounts are decimal (7 places, like XLM) and
 * become integer minor units without floats. Nothing is sent while any row has an error.
 */
export function parseRecords(text: string, customers: Map<string, string>): ParsedRecords {
  const out: ParsedRecords = { records: [], preview: [], errors: [] };
  const rows = parseCsv(text);
  const [header, ...body] = rows;
  if (!header) {
    out.errors.push({ line: 1, message: 'The file is empty.' });
    return out;
  }
  const cols = header.map((h) => ALIASES[h.trim().toLowerCase()] ?? null);
  const at = (name: string) => cols.indexOf(name);
  if (at('external_id') < 0 || at('amount') < 0) {
    out.errors.push({ line: 1, message: 'The header needs the columns external_id and amount.' });
    return out;
  }
  if (body.length > MAX_ROWS) {
    out.errors.push({ line: 1, message: `At most ${MAX_ROWS} rows per file.` });
    return out;
  }
  const seen = new Set<string>();
  body.forEach((cells, i) => {
    const line = i + 2;
    const get = (name: string) => (at(name) < 0 ? '' : (cells[at(name)] ?? '').trim());
    const fail = (message: string) => out.errors.push({ line, message });
    const externalId = get('external_id');
    if (!externalId || externalId.length > 200) return fail('external_id is missing or too long.');
    if (seen.has(externalId)) return fail(`external_id ${externalId} appears twice.`);
    seen.add(externalId);

    let units: bigint;
    try {
      units = parseDecimal(get('amount'), SAC_DECIMALS);
    } catch {
      return fail(`amount "${get('amount')}" is not a number with up to 7 decimals.`);
    }
    if (units <= 0n) return fail('amount must be greater than zero.');

    const asset = get('asset');
    const token = !asset || asset.toUpperCase() === 'XLM' ? TESTNET_NATIVE_SAC : asset;
    if (!/^C[A-Z2-7]{55}$/.test(token))
      return fail(`asset "${asset}" is not XLM or a C… contract.`);

    const ref = get('customer');
    const customerId = ref ? customers.get(ref) : undefined;
    if (ref && !customerId) return fail(`customer "${ref}" does not exist.`);

    const txHash = get('tx_hash').toLowerCase();
    if (txHash && !/^[0-9a-f]{64}$/.test(txHash))
      return fail('tx_hash must be 64 hexadecimal characters.');

    out.records.push({
      external_id: externalId,
      amount: units.toString(),
      token_contract: token,
      ...(customerId ? { customer_id: customerId } : {}),
      ...(txHash ? { tx_hash: txHash } : {}),
    });
    out.preview.push({ line, external_id: externalId, amount: get('amount'), customer: ref });
  });
  return out;
}
