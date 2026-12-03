/**
 * pnpm demo:hackathon [--serve]
 *
 * Live end-to-end demo through the public API: a business registers a smart account, creates
 * three customers, gets a W address for each, receives real payments and sees them attributed
 * exactly once. Network settings come from STELLAR_RPC_URL, FRIENDBOT_URL and
 * STELLAR_NETWORK_PASSPHRASE (default: Stellar testnet). Never mainnet.
 * Keys are generated in memory and never written. Exits non-zero if any check fails.
 */
import { buildApp } from '@welyvra/api';
import { generateApiKey } from '@welyvra/api/security';
import { connect, migrate } from '@welyvra/db';
import { ingestBatch } from '@welyvra/ingestion';
import { RpcEventSource, encodeDepositAddress } from '@welyvra/stellar';
import {
  Address,
  Asset,
  BASE_FEE,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  xdr,
} from '@stellar/stellar-sdk';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { freshDatabase } from './seed.ts';

const RPC_URL = process.env.STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org';
const FRIENDBOT = process.env.FRIENDBOT_URL ?? 'https://friendbot.stellar.org';
const PASSPHRASE = process.env.STELLAR_NETWORK_PASSPHRASE ?? Networks.TESTNET;
if (PASSPHRASE === Networks.PUBLIC) throw new Error('This demo never runs on mainnet');
const isTestnet = PASSPHRASE === Networks.TESTNET;
const adminUrl = process.env.DATABASE_URL ?? 'postgres://welyvra:welyvra@localhost:54329/welyvra';
const VAULT_WASM = new URL(
  '../../apps/contracts/target/wasm32v1-none/release/receiver_vault.wasm',
  import.meta.url,
);

const server = new rpc.Server(RPC_URL, { allowHttp: RPC_URL.startsWith('http://') });
const native = Asset.native().contractId(PASSPHRASE);
const link = (hash: string) =>
  isTestnet ? `https://stellar.expert/explorer/testnet/tx/${hash}` : hash;

async function fund(kp: Keypair) {
  const res = await fetch(`${FRIENDBOT}?addr=${kp.publicKey()}`);
  if (!res.ok) throw new Error(`friendbot HTTP ${res.status}`);
}

async function submit(source: Keypair, op: xdr.Operation) {
  const account = await server.getAccount(source.publicKey());
  const built = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: PASSPHRASE })
    .addOperation(op)
    .setTimeout(60)
    .build();
  const tx = await server.prepareTransaction(built);
  tx.sign(source);
  const sent = await server.sendTransaction(tx);
  if (sent.status === 'ERROR') throw new Error(`send failed: ${JSON.stringify(sent.errorResult)}`);
  const final = await server.pollTransaction(sent.hash, { attempts: 30 });
  if (final.status !== 'SUCCESS') throw new Error(`tx ${sent.hash} ${final.status}`);
  return { hash: sent.hash, ledger: final.ledger, returnValue: final.returnValue };
}

const { protocolVersion, sequence } = await server.getLatestLedger();
console.log(`Network: ${PASSPHRASE} (protocol ${protocolVersion}, ledger ${sequence})`);
if (Number(protocolVersion) < 30) throw new Error('W addresses need protocol 30');

const business = Keypair.random();
const payer = Keypair.random();
await Promise.all([fund(business), fund(payer)]);

console.log('\n1. Deploying the business smart account (receiver vault)…');
const wasm = readFileSync(VAULT_WASM);
await submit(business, Operation.uploadContractWasm({ wasm }));
const me = new Address(business.publicKey());
const deploy = await submit(
  business,
  Operation.createCustomContract({
    address: me,
    wasmHash: createHash('sha256').update(wasm).digest(),
    salt: randomBytes(32),
    constructorArgs: [
      me.toScVal(),
      me.toScVal(),
      me.toScVal(),
      xdr.ScVal.scvVec([new Address(native).toScVal()]),
    ],
  }),
);
const vault = Address.fromScVal(deploy.returnValue!).toString();
console.log(`   ${vault}`);

const databaseUrl = await freshDatabase(adminUrl, 'welyvra_hackathon');
const { sql, close } = connect(databaseUrl);
await migrate(sql);
const [org] = await sql<{ id: string }[]>`
  INSERT INTO organizations (name) VALUES ('Demo Business') RETURNING id`;
const key = generateApiKey();
await sql`INSERT INTO api_keys (org_id, name, prefix, secret_hash, role)
          VALUES (${org!.id}, 'demo', ${key.prefix}, ${key.secretHash}, 'admin')`;
const app = await buildApp({
  sql,
  webhookEncryptionKey: randomBytes(32).toString('hex'),
  urlPolicy: {},
});
async function api<T>(method: 'GET' | 'POST', url: string, payload?: unknown): Promise<T> {
  const r = await app.inject({
    method,
    url,
    payload: payload as never,
    headers: { authorization: `Bearer ${key.key}` },
  });
  if (r.statusCode >= 300) throw new Error(`${method} ${url}: ${r.statusCode} ${r.body}`);
  return r.json() as T;
}

console.log('\n2. Registering the account, three customers and their W addresses…');
const account = await api<{ id: string }>('POST', '/v1/receiving-accounts', {
  network: 'testnet',
  address: vault,
  label: 'Smart account',
});
const people = [
  { ref: 'cust-001', name: 'Alice Mora', units: 125_000_000n },
  { ref: 'cust-002', name: 'Bob Rojas', units: 73_500_001n },
  { ref: 'cust-003', name: 'Carol Vega', units: 1n },
];
const expected: { id: string; name: string; address: string; units: bigint; hash: string }[] = [];
for (const p of people) {
  const c = await api<{ id: string }>('POST', '/v1/customers', {
    external_ref: p.ref,
    name: p.name,
  });
  const a = await api<{ address: string }>('POST', `/v1/customers/${c.id}/deposit-addresses`, {
    receiving_account_id: account.id,
  });
  expected.push({ id: c.id, name: p.name, address: a.address, units: p.units, hash: '' });
  console.log(`   ${p.name.padEnd(11)} ${a.address}`);
}

console.log('\n3. Sending payments on-chain (three known addresses, one unknown id)…');
const transfer = (to: string, units: bigint) =>
  submit(
    payer,
    Operation.invokeContractFunction({
      contract: native,
      function: 'transfer',
      args: [
        new Address(payer.publicKey()).toScVal(),
        Address.fromString(to).toScVal(),
        nativeToScVal(units, { type: 'i128' }),
      ],
    }),
  );
const ledgers: number[] = [];
for (const e of expected) {
  const r = await transfer(e.address, e.units);
  e.hash = r.hash;
  ledgers.push(r.ledger);
  console.log(`   ${e.name.padEnd(11)} ${link(r.hash)}`);
}
const unknownUnits = 20_000_000n;
// Even ids are never issued (the allocator always sets the lowest bit).
const unknown = await transfer(encodeDepositAddress({ base: vault, id: '424242' }), unknownUnits);
ledgers.push(unknown.ledger);
console.log(`   unknown id  ${link(unknown.hash)}`);

console.log('\n4. Ingesting from Stellar RPC…');
const startLedger = Math.min(...ledgers);
const cfg = {
  sql,
  source: new RpcEventSource({ url: RPC_URL }),
  network: 'testnet' as const,
  sourceName: 'hackathon',
  tokenContracts: [native],
  startLedger,
};
interface Dep {
  tx_hash: string;
  customer_id: string | null;
  amount: string;
  status: string;
}
const deposits = async () => (await api<{ data: Dep[] }>('GET', '/v1/deposits?limit=100')).data;
async function ingestUntil(n: number) {
  for (let i = 0; i < 60; i++) {
    const r = await ingestBatch(cfg);
    if (r.status === 'gap_detected') throw new Error('retention gap');
    if ((await deposits()).length >= n) return;
    await new Promise((res) => setTimeout(res, 1_000));
  }
  throw new Error('deposits did not arrive in time');
}
await ingestUntil(4);

const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  console.log(`   ${ok ? 'ok  ' : 'FAIL'} ${label}`);
  if (!ok) failures.push(label);
};
const ledgerRows = async () =>
  (await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM postings`)[0]!.n;
const first = await deposits();
console.log('\n5. Checks');
for (const e of expected) {
  const d = first.find((x) => x.tx_hash === e.hash);
  check(
    d?.customer_id === e.id && d.amount === e.units.toString(),
    `${e.name}: ${e.units} stroops attributed`,
  );
}
const u = first.find((x) => x.tx_hash === unknown.hash);
check(u?.status === 'unattributed', 'unknown id is kept as unattributed');
const cases = (await api<{ data: { kind: string }[] }>('GET', '/v1/cases')).data;
check(cases.filter((c) => c.kind === 'unattributed_deposit').length === 1, 'and opens one case');

const postingsBefore = await ledgerRows();
await sql`DELETE FROM ingestion_cursors WHERE source = 'hackathon'`; // force a full replay
let replayed = 0;
const latest = (await server.getLatestLedger()).sequence;
for (let i = 0; i < 60; i++) {
  const r = await ingestBatch(cfg);
  replayed += r.fetched;
  const [c] = await sql<{ last_ledger: number }[]>`
    SELECT last_ledger FROM ingestion_cursors WHERE source = 'hackathon'`;
  if (c && c.last_ledger >= Math.max(...ledgers) && r.fetched < 200) break;
  if (c && c.last_ledger >= latest) break;
}
check(replayed >= 4, `replayed ${replayed} events from RPC`);
check((await deposits()).length === 4, 'replay adds no deposits');
check((await ledgerRows()) === postingsBefore, 'replay adds no ledger postings');

const balance = await server.getSACBalance(vault, Asset.native(), PASSPHRASE);
const held = BigInt(balance.balanceEntry?.amount ?? -1);
const total = expected.reduce((s, e) => s + e.units, unknownUnits);
check(held === total, `shared contract balance ${held} equals the sum of deposits ${total}`);

mkdirSync('.evidence', { recursive: true });
writeFileSync(
  '.evidence/hackathon.json',
  JSON.stringify(
    {
      capturedAt: new Date().toISOString(),
      networkPassphrase: PASSPHRASE,
      protocolVersion,
      vault,
      deployTx: deploy.hash,
      deposits: expected.map((e) => ({ ...e, units: e.units.toString() })),
      unknownDeposit: { hash: unknown.hash, units: unknownUnits.toString() },
      failures,
    },
    null,
    2,
  ) + '\n',
);
console.log(
  failures.length
    ? `\n${failures.length} check(s) FAILED`
    : '\nAll checks passed. Evidence: .evidence/hackathon.json',
);

if (process.argv.includes('--serve') && !failures.length) {
  await app.listen({ port: 3001, host: '127.0.0.1' });
  console.log(`API on http://127.0.0.1:3001 · dashboard login key: ${key.key}`);
} else {
  await app.close();
  await close();
  process.exit(failures.length ? 1 : 0);
}
