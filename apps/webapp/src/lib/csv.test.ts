import { describe, expect, it } from 'vitest';
import { MAX_ROWS, parseCsv, parseRecords } from './csv';
import { TESTNET_NATIVE_SAC } from './format';

const ALICE = '11111111-1111-4111-8111-111111111111';
const customers = new Map([
  ['alice', ALICE],
  [ALICE, ALICE],
]);
const HASH = 'ab'.repeat(32);

describe('parseCsv', () => {
  it('handles quotes, escaped quotes, CRLF, BOM and blank lines', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\n\n1,2')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['1', '2'],
    ]);
  });
});

describe('parseRecords', () => {
  it('converts decimal amounts to integer minor units without floats', () => {
    const r = parseRecords(
      `external_id,amount,customer,asset,tx_hash\ninv-1,12.5,alice,XLM,${HASH.toUpperCase()}\ninv-2,0.0000001,,,`,
      customers,
    );
    expect(r.errors).toEqual([]);
    expect(r.records).toEqual([
      {
        external_id: 'inv-1',
        amount: '125000000',
        token_contract: TESTNET_NATIVE_SAC,
        customer_id: ALICE,
        tx_hash: HASH,
      },
      { external_id: 'inv-2', amount: '1', token_contract: TESTNET_NATIVE_SAC },
    ]);
  });

  it('keeps precision a float would lose', () => {
    const r = parseRecords('external_id,amount\nbig,92233720368547.7580801', customers);
    expect(r.records[0]?.amount).toBe('922337203685477580801');
  });

  it('reports every bad row with its line number', () => {
    const r = parseRecords(
      [
        'id,amount,customer',
        'a,1.12345678,', // 8 decimals
        'b,0,',
        'c,-3,',
        'd,abc,',
        'e,1,bob',
        'e,1,',
        ',1,',
      ].join('\n'),
      customers,
    );
    // Line 7 repeats line 6's external_id: a duplicate in the file is an error even if line 6 failed.
    expect(r.errors.map((e) => e.line)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(r.errors[4]?.message).toContain('bob');
    expect(r.records).toEqual([]);
  });

  it('rejects files without the required columns or with too many rows', () => {
    expect(parseRecords('amount\n1', customers).errors[0]?.line).toBe(1);
    expect(parseRecords('', customers).errors).toHaveLength(1);
    const big = [
      'external_id,amount',
      ...Array.from({ length: MAX_ROWS + 1 }, (_, i) => `r${i},1`),
    ];
    expect(parseRecords(big.join('\n'), customers).errors[0]?.message).toContain(String(MAX_ROWS));
  });

  it('rejects bad assets and hashes', () => {
    const r = parseRecords('external_id,amount,asset,tx_hash\na,1,USDC,\nb,1,,xyz', customers);
    expect(r.errors.map((e) => e.line)).toEqual([2, 3]);
  });
});
