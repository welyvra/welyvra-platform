const TX_MASK = 0xfffffn;

/**
 * First ledger an RPC cursor (`<TOID>-<event index>`) still needs. A TOID is ledger (32 bits),
 * transaction (20 bits), operation (12 bits). When the transaction part is saturated the cursor
 * points past its ledger, otherwise the same ledger may still hold unread events.
 */
export function cursorPosition(cursor: string): { ledger: number; nextLedger: number } {
  const m = /^(\d{19})-\d{10}$/.exec(cursor);
  if (!m?.[1]) throw new Error('malformed RPC cursor');
  const toid = BigInt(m[1]);
  const ledger = Number(toid >> 32n);
  const ledgerComplete = ((toid >> 12n) & TX_MASK) === TX_MASK;
  return { ledger, nextLedger: ledgerComplete ? ledger + 1 : ledger };
}
