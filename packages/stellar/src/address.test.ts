import { readFileSync } from 'node:fs';
import { U64_MAX } from '@welyvra/core';
import { describe, expect, it } from 'vitest';
import { decodeDepositAddress, encodeDepositAddress, isReceivingAddress } from './address.js';

const { accounts } = JSON.parse(
  readFileSync(
    new URL('../../../tests/fixtures/stellar/p30-testnet-events.json', import.meta.url),
    'utf8',
  ),
) as { accounts: Record<string, string> };

describe('deposit addresses', () => {
  it('reproduces the W and M addresses that received real testnet payments', () => {
    expect(encodeDepositAddress({ base: accounts.receivingContract!, id: '3003' })).toBe(
      accounts.muxedContract,
    );
    expect(encodeDepositAddress({ base: accounts.receiver!, id: '2002' })).toBe(
      accounts.muxedAccount,
    );
  });

  it.each(['0', '1', '9007199254740993', U64_MAX.toString()])('round-trips id %s exactly', (id) => {
    for (const base of [accounts.receivingContract!, accounts.receiver!])
      expect(decodeDepositAddress(encodeDepositAddress({ base, id }))).toEqual({ base, id });
  });

  it('rejects ids outside u64, bad bases and altered addresses', () => {
    const base = accounts.receivingContract!;
    for (const id of ['-1', '1.5', '', (U64_MAX + 1n).toString()])
      expect(() => encodeDepositAddress({ base, id })).toThrow(RangeError);
    expect(() => encodeDepositAddress({ base: 'C'.repeat(56), id: '1' })).toThrow(RangeError);
    const w = accounts.muxedContract!;
    const typo = w.slice(0, 10) + (w[10] === 'A' ? 'B' : 'A') + w.slice(11);
    expect(() => decodeDepositAddress(typo)).toThrow(RangeError);
    expect(() => decodeDepositAddress(base)).toThrow(RangeError);
  });

  it('validates receiving address checksums', () => {
    expect(isReceivingAddress(accounts.receiver!)).toBe(true);
    expect(isReceivingAddress(accounts.receivingContract!)).toBe(true);
    expect(isReceivingAddress('G' + 'A'.repeat(55))).toBe(false);
    expect(isReceivingAddress(accounts.muxedContract!)).toBe(false);
  });
});
