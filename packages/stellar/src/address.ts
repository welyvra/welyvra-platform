import { MuxedAccount, StrKey, Account } from '@stellar/stellar-sdk';
import { parseRoutingId } from '@welyvra/core';

export interface DepositAddress {
  /** Receiving account: `G…` or `C…`. */
  base: string;
  /** u64 as a decimal string: it does not fit in a JavaScript number. */
  id: string;
}

/** True for a `G…` or `C…` address with a valid checksum. */
export function isReceivingAddress(address: string): boolean {
  return StrKey.isValidEd25519PublicKey(address) || StrKey.isValidContract(address);
}

/** `C…` + id gives a `W…` address (CAP-84); `G…` + id gives an `M…` address (CAP-27). */
export function encodeDepositAddress({ base, id }: DepositAddress): string {
  const parsed = parseRoutingId(id);
  const u64 = parsed.kind === 'id' ? parsed.value : '';
  if (StrKey.isValidContract(base)) {
    const payload = new Uint8Array(40);
    payload.set(StrKey.decodeContract(base), 0);
    new DataView(payload.buffer).setBigUint64(32, BigInt(u64), false);
    return StrKey.encodeMuxedContract(payload);
  }
  if (StrKey.isValidEd25519PublicKey(base))
    return new MuxedAccount(new Account(base, '0'), u64).accountId();
  throw new RangeError('Receiving address must be a valid G… or C… address');
}

/** Splits a `W…` or `M…` address into its receiving account and id. Throws on a bad checksum. */
export function decodeDepositAddress(address: string): DepositAddress {
  if (address.startsWith('W')) {
    let payload: Uint8Array;
    try {
      payload = StrKey.decodeMuxedContract(address);
    } catch {
      throw new RangeError('Invalid W address');
    }
    if (payload.length !== 40) throw new RangeError('Invalid W address');
    const copy = Uint8Array.from(payload);
    return {
      base: StrKey.encodeContract(copy.subarray(0, 32) as never),
      id: new DataView(copy.buffer).getBigUint64(32, false).toString(),
    };
  }
  if (StrKey.isValidMed25519PublicKey(address)) {
    const m = MuxedAccount.fromAddress(address, '0');
    return { base: m.baseAccount().accountId(), id: m.id() };
  }
  throw new RangeError('Deposit address must be a valid W… or M… address');
}
