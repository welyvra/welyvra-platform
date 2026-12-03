# Welyvra Platform

**Payments move. Records match.**

Welyvra is an open-source reconciliation layer for businesses that receive payments on [Stellar](https://stellar.org). It attributes every deposit to the right customer, records it exactly once in a double-entry ledger, reconciles on-chain activity against internal records, and turns every mismatch into a tracked exception.

> **Status: pre-alpha.** The MVP runs end to end on Stellar **testnet**: ingestion, attribution (memo, `M` and `W` addresses), double-entry ledger, reconciliation, exception cases, API, webhooks and dashboard. It has not been audited and is not production-ready. No mainnet use.

## The problem

A business can receive thousands of payments into one shared Stellar account. Settlement on-chain is correct, but the business still has to:

- identify which customer each deposit belongs to (memo, muxed `M…` address, or — with Protocol 30 — muxed contract `W…` address);
- record each deposit once, even when its indexer restarts or receives an event twice;
- reconcile the chain against its own database and explain every difference;
- investigate unidentified deposits and keep an audit trail.

## What the MVP does

| Component      | Purpose                                                                  |
| -------------- | ------------------------------------------------------------------------ |
| Ingestion      | Idempotent, resumable ingestion of Stellar transfer events               |
| Addresses      | Issue one `W` or `M` deposit address per customer on a shared account    |
| Attribution    | Map memo IDs, `M` and `W` muxed IDs to customers                         |
| Ledger         | Append-only double-entry journal                                         |
| Reconciliation | Match on-chain deposits against internal records; classify discrepancies |
| Exceptions     | Case management for unattributed deposits and mismatches                 |
| API & webhooks | REST API with OpenAPI spec; signed webhooks                              |
| Dashboard      | Operations view for finance and support teams                            |

## Who it is for

Teams that receive many customers' payments into shared Stellar accounts: ramps and anchors, payment platforms, wallets, exchanges and products built on smart accounts. No customer is using Welyvra yet; demand is a hypothesis we are validating.

## Why Stellar, why now

[CAP-84](https://github.com/stellar/stellar-protocol/blob/master/core/cap-0084.md) (Protocol 30) lets one contract address represent many off-chain customers through a 64-bit ID. The protocol delivers that ID in the transfer event; it does not say who the customer is, keep the books, or notice what was missed. Welyvra is that layer. A `W` address holds no balance of its own: funds settle in the shared contract, and per-customer balances are accounting records.

## Integrate

```sh
# 1. Register the account that receives payments (admin key)
curl -X POST $API/v1/receiving-accounts -H "authorization: Bearer $KEY" -H 'content-type: application/json' \
  -d '{"network":"testnet","address":"C..."}'
# 2. Create a customer
curl -X POST $API/v1/customers -H "authorization: Bearer $KEY" -H 'content-type: application/json' \
  -d '{"external_ref":"cust-001"}'
# 3. Issue their deposit address. Safe to retry: the same address comes back.
curl -X POST $API/v1/customers/$CUSTOMER/deposit-addresses -H "authorization: Bearer $KEY" \
  -H 'content-type: application/json' -d '{"receiving_account_id":"..."}'
```

Routing IDs are u64 and amounts are integers in the asset's smallest unit. Both are JSON strings; never parse them as JavaScript numbers.

What Welyvra does **not** do: custody, moving funds, KYC, exchange, tokens. It cannot reverse finalized transactions.

## Try it

See [Getting started](docs/getting-started/README.md): `pnpm demo` reproduces the full flow with real testnet events in about two minutes.

`pnpm demo:hackathon` runs the smart account flow live against a Protocol 30 network: deploy a vault, create three customers, issue three `W` addresses, pay them, attribute the payments, replay everything, and compare the shared contract balance with the sum of deposits. It is new and has not yet been verified against a live network. It builds on `apps/contracts`, so run `stellar contract build` there first.

![Overview](docs/images/dashboard-overview.png)

## Current limitations

- Testnet only, not audited, no hosted service.
- Deposits made before an account is registered are not backfilled, and neither are events older than the RPC retention window (about 7 days). The worker detects the second case and stops instead of reporting the account as in sync.
- Outgoing transfers are not recorded, so the shared balance matches deposits only until funds leave.
- One address per customer and account; no rotation.
- `W` addresses work with Stellar Asset Contract transfers and with tokens that accept muxed addresses. Contracts that expect a plain address reject them.

## Roadmap

Backfill beyond RPC retention · outgoing transfers and balance proofs · hosted testnet sandbox · TypeScript SDK · independent review before any mainnet use.

## Documentation

- [Getting started](docs/getting-started/README.md)
- [Project structure](docs/architecture/project-structure.md)
- [Environment variables](docs/deployment/environment-variables.md)
- [Testing](docs/testing/README.md)
- [API reference](docs/api/README.md) and [OpenAPI spec](docs/api/openapi.json)

- [Architecture overview](docs/architecture/overview.md)
- [Stellar integration](docs/architecture/stellar-integration.md)
- [Data model](docs/architecture/data-model.md)
- [Threat model](docs/architecture/threat-model.md)
- [Architecture decision records](docs/adr/)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: [SECURITY.md](SECURITY.md).

## AI assistance

This project is built by a solo founder with AI assistance (Claude Code). Some commits carry a `Co-Authored-By` trailer and others do not; assume AI assistance throughout. Every change is reviewed by a human before merge.

## License

[Apache-2.0](LICENSE)
