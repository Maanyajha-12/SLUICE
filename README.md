# SLUICE

**Many ZK proofs in, one verified batch out.**

## What it is

SLUICE verifies BN254 Groth16 proofs on Stellar testnet. It groups membership proofs and [isolates rejected entries](bench/console.json). A [sample registry](docs/testnet.md) records an administrator's association between a digest and a verified batch.

The batching math is established. SLUICE contributes a shared verification service for applications using the same key and measures its testnet costs, including the extra calls needed to isolate rejected proofs. The project makes no claim of a new cryptographic primitive.

## Who it's for

Issuers and registries that check many proofs against one public verifying key. The membership circuit proves membership of a key and a 64-bit balance under a public Merkle root.

### Phase 7 scope

SLUICE verified proofs from [JonathanOkz/soroban-groth16-verifier’s published circuit](https://github.com/JonathanOkz/soroban-groth16-verifier/tree/4405f23f7f8b91d03aaa12046345f2e51c8c03c4) on Stellar testnet. This is a **test circuit, not an external integration**. Sealstep links the multiplication demo as a feasibility check. Its proposed gold workflow and Shielded Protocol are outside this demonstration. No partnership is implied.

The demo routes `membership` and `multiplier` to distinct verifier contracts. Each batch uses one key. Holder checks, the sample registry and the published cost measurements concern membership. The multiplier uses public witnesses and a single-party setup. See [source and exclusions](adapters/secondary/manifest.json) and [testnet evidence](docs/testnet.md#phase-7-multiplication-test-circuit).

## Architecture

```text
Circom → snarkjs → HTTP intake → SQLite queue → Stellar RPC → Soroban verifier
                       ↑             │                ↑             ↑
                  React console ← events       retry or bisect   registry
                       └── local holder check
```

See [protocol and data flow](docs/architecture.md), [encoding](docs/vectors/encoding.md), [sources](docs/sources.md) and [decisions](docs/decisions.md).

## How to run

Use Linux x86-64 with Bash, Git, make, curl, tar, xz, gzip, a C linker, internet access and several GB free. The [pinned toolchain](docs/versions.md) installs locally.

```bash
make setup
make demo
```

Open http://127.0.0.1:5173 and select **Launch Console**, or go directly to http://127.0.0.1:5173/console. Use **Submit 8 proofs**, then **Test a bad proof** and open **Failure isolation**. Under **Holder check**, select **Use demo holder** and **Check inclusion**. The registry page checks the published event and supports digest lookup. The default submitter is a Friendbot-funded Stellar CLI identity named sluice-testnet, created if absent. Only use testnet credentials. The optional wallet picker lists Freighter, xBull, LOBSTR and Rabet. Click the connected address in the header to disconnect from SLUICE. The submitter signs batch transactions.

- Run `make test` for [parity](docs/vectors/poseidon.md), [verifier](contracts/sluice-verifier/tests/single.rs), [registry](contracts/sample-registry/src/lib.rs), [isolation](aggregator/tests/settle.mjs), [API](aggregator/tests/queue.mjs), [frontend](web/test.mjs), TypeScript build and [benchmark checks](bench/check.mjs).
- Run `source scripts/env.sh` for interactive tools. With Chrome installed and a verified batch in the running demo, run `node web/check.mjs` for all six views. Run `make clean-check` to check setup and startup from a new clone.
- Run `make proofs` for [16 fresh proofs and two invalid witnesses](circuits/primary/scripts/prove.mjs). This generates a new local key on first use. The published contracts accept the committed key. Run `bash scripts/deploy-testnet.sh` with a funded testnet identity to deploy and initialize both contracts, verify a batch and record its digest. It defaults to the tracked proof set. Use `SLUICE_FIXTURE=local bash scripts/deploy-testnet.sh` after `make proofs` to deploy with the new local key. The output includes both IDs, the verified batch ID, its transaction hash and the record hash. To deploy just the registry, export SLUICE_VERIFIER_ID and BATCH_ID and run `bash scripts/registry-testnet.sh`.
- For the standalone API, export the variables in [.env.example](.env.example) and run `node aggregator/src/main.mjs`. POST to /v1/proofs with app_id membership, proof containing hex a, b and c and public_inputs containing one 64-digit hex root. See [conversion](scripts/convert.mjs). Use GET /v1/proofs/:id, /v1/batches/:id, /v1/stats and /v1/events. Run `node aggregator/tests/e2e.mjs` with a fresh SLUICE_DB_PATH or leave it unset for an in-memory queue. It reads `contracts/sluice-verifier/tests/batch.json` directly for the published batch verifier and writes `.tools/e2e.json`. For a local-key deployment, set SLUICE_VERIFIER_ID to its printed ID and run `node aggregator/tests/e2e.mjs .tools/batch.json` after conversion. No manual file staging is required.

- Check the aggregator with `curl -fsS http://127.0.0.1:8787/health`. GET /health returns HTTP 200 with `{"status":"healthy","rpcReachable":true}` when the configured Stellar RPC reports healthy. A timeout, error or unhealthy upstream returns `degraded` and `false` so clients can distinguish an upstream outage from a stopped service.

For the standalone API, set `SLUICE_MULTIPLIER_VERIFIER_ID=CAGFFGFXW6U7BECOBFERNFWU5QIBHAEY3W4UV264LE2DNF7BBZCXK4TK` to enable the second group. Leave it empty for membership only. Use a separate database per deployment configuration. `make demo` enables the published test circuit by default. To try both published samples while the demo is running, use the following commands in another terminal.

```sh
source scripts/env.sh
for index in 0 1; do
  node -p "JSON.stringify(require('./adapters/secondary/samples.json').samples[$index])" |
    curl -fsS -H 'Content-Type: application/json' --data-binary @- http://127.0.0.1:8787/v1/proofs
done
```

## Testnet

| Contract | ID | Evidence |
|---|---|---|
| Single | [CBEZNJK5YALLRJEER2ZEYFTJIPOKOELJA2ITEUSLUTWVFEZIQMKJVKA7](docs/testnet.md) | [Valid](https://stellar.expert/explorer/testnet/tx/e1e6b1ff078474fcb7a5f4f5cc3d98f75374744d0133b651b3d0cae72eb99786) |
| Batch | [CAAYAWZJLBAPDC4Z6IZB5CXCKQSFR6GGOYA3MN4EUDGTXJOZ4PMAJ7ZA](docs/testnet.md) | [Valid](https://stellar.expert/explorer/testnet/tx/772c185ea392b7954ae31c7640cdccdabafc2709fc90e53707c4f491fe8578ac) · [Tampered](https://stellar.expert/explorer/testnet/tx/775c938d0a5623d3a41a3d871468562db6dc7d07859dd138ff4ae468172dae16) |
| Registry | [CCRIV5U7PDMGBYSVQQOE6YRFIIZZ4DN4PERMM6FDMDMOKZJ77QELUESW](docs/testnet.md) | [Record](https://stellar.expert/explorer/testnet/tx/de5e6184140b8f075b5f326178ee6cb07ef5daf8f70525c8bbe1e791657a400e) |

[Deployment log](docs/testnet.md) · [20 API submissions](bench/e2e.json), including four repeats.

## Benchmarks

Run `make bench` with Chrome installed and an idle funded testnet submitter. This submits 25 batches and nine isolation calls. The baseline comes from the separate single-proof deployment. CPU budgets come from simulation and fees from transaction results.

| Proofs | Mean stroops per proof in [run one](bench/results.csv) | [Repeat](bench/repeat/results.csv) |
|---|---:|---:|
| Single baseline | 10,667 | Same baseline |
| 1 | 29,182 | 29,193 |
| 2 | 16,426 | 16,431.5 |
| 4 | 10,057.75 | 10,060.5 |
| 8 | 6,893.25 | 6,894.625 |
| 16 | 5,350.3125 | 5,351 |

Incremental savings shrank in the last measured doubling. Moving from 4 to 8 proofs saved 3,164.5 stroops per proof on average. Moving from 8 to 16 saved 1,542.9375. This is consistent with spreading fixed transaction costs across more proofs while each proof still requires verification work. We measured no sizes above 16.

![Testnet mean fees per proof](bench/chart.png)

Each batch size had five trials per run. One bad proof in 16 cost [318,783](bench/isolation.csv) and [318,827](bench/repeat/isolation.csv) stroops respectively. See [analysis](docs/architecture.md).

## Trust model

The [trust model](docs/trust-model.md) documents the public Powers of Tau, sole local contributor, custodian and admin assumptions. This software is unaudited.

## Limitations

The demo uses depth 8. Production depth should be the ceiling of log2 of maximum holder count, with a new setup for any change. Repeated proofs are accepted. Administrators must validate record associations. Testnet resets and storage expiry can invalidate deployed fixtures. Use a single local worker. No production access control or rate limiting. See [dependency and wallet limitations](docs/decisions.md).

### Dependency audit

The following packages still have npm advisories, including findings inherited from dependencies. A further dry run of `npm audit fix` on a copy of the web lockfile increased high-severity findings from 9 to 22. Other proposed fixes require breaking changes. The web wallet connection remains unverified. Run `npm audit` in each directory to recheck.

| Install | Severity | Packages |
|---|---|---|
| Root | Low | `@ethersproject/abi`, `@ethersproject/abstract-provider`, `@ethersproject/abstract-signer`, `@ethersproject/contracts`, `@ethersproject/hash`, `@ethersproject/hdnode`, `@ethersproject/json-wallets`, `@ethersproject/providers`, `@ethersproject/signing-key`, `@ethersproject/transactions`, `@ethersproject/wallet`, `@ethersproject/wordlists`, `circomlibjs`, `elliptic`, `ethers` |
| Web | High | `@creit.tech/stellar-wallets-kit`, `@reown/appkit`, `@reown/appkit-controllers`, `@reown/appkit-pay`, `@reown/appkit-scaffold-ui`, `@reown/appkit-ui`, `@reown/appkit-utils`, `@reown/appkit-wallet`, `zod` |
| Web | Moderate | `@hot-wallet/sdk`, `@solana/wallet-adapter-base`, `@solana/web3.js`, `jayson`, `stream-json`, `uuid` |
| Web | Low | `@near-js/accounts`, `@near-js/crypto`, `@near-js/keystores`, `@near-js/keystores-browser`, `@near-js/keystores-node`, `@near-js/providers`, `@near-js/signers`, `@near-js/transactions`, `@near-js/wallet-account`, `browserify-sign`, `create-ecdh`, `crypto-browserify`, `elliptic`, `near-api-js`, `node-stdlib-browser`, `secp256k1`, `vite-plugin-node-polyfills` |

## Status

[Archived walkthrough of the previous interface](docs/SLUICE.mp4) · [Audit notes](docs/audit.md)

### Complete

- Separate membership and multiplication test circuit verification, queued submissions, retry handling and recursive failure isolation.
- Registry writes with administrator authorization, browser membership checks and measured fee comparisons.

### Simulated

- SIMULATED holder records underlie the genuine pre-generated proofs used by the console, circuit, contract tests, aggregator and benchmarks.
- MOCK verification is limited to isolation, queue and registry tests, including the [call counts](bench/bisection.csv). Native contract tests use MOCK authorization. Testnet transactions use actual proofs and signatures.

### Planned

- Evaluate a production application with its maintainers.
- Freighter connection verified on testnet: pending.
- Add production access controls and an independent audit before considering production use.

## License

[MIT](LICENSE). The adapted Stellar Scaffold template retains its [Apache license](web/LICENSE-scaffold).
