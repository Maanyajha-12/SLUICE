# Membership tests

Run `make proofs` after setup. The runner `node circuits/primary/scripts/prove.mjs` verified 16 generated proofs with snarkjs. It then rebuilt the tree with a balance of 2^64 (18446744073709551616) so the path and root remained consistent. Witness generation rejected the balance at the range constraint. The independent invalid path failed at the root constraint. The runner requires both failures to exit successfully.

Captured output from the negative controls

```text
ERROR:  4 Error in template Num2Bits_0 line: 38
Error in template Membership_72 line: 18

rejected range
ERROR:  4 Error in template Membership_72 line: 34

rejected path
```

## Point validation

The single-proof test checks infinity, a canonical off-curve G1 input and a malformed G2 input. Each call returns false. Canonical off-curve G1 points are rejected by the on-curve host check before the pairing check. Infinity and malformed G2 inputs are also rejected before pairing. The all-zero infinity encoding fails the local canonical check. G2 uses a local curve predicate. See [check 17](checklist.md).

## Key binding

The contract derives the SHA-256 digest from the XDR encoding of its initialized verifying key. Callers supply proofs, public inputs and a batch ID. There is no caller-supplied digest. The batch test checks that the substituted key produces a different digest, then submits the same proofs and public inputs to an instance initialized with that key. It requires false, no event and no verified record. This tests the public interface without adding a test-only contract argument.

## Console states

With Chrome installed and the project environment active, run `(cd web && node check-states.mjs)`. The test starts its own Vite server. It delays requests, returns empty collections, and fails the API and both fee CSVs. It also checks the holder tree and a failed registry RPC. All six views must remain navigable.

## Baseline receipt

Run `node bench/run.ts --baseline-only` from the repository root. Compare stdout with the baseline row in bench/results.csv. This command reads the published transaction without signing or changing a CSV. The benchmark fails before opening its output if the receipt is unavailable, the call is for another contract or method, or verification did not return true. Run the full benchmark from a disposable checkout to preserve published measurements.

## Wallet connection and disconnect (#74)

The December 25 screenshot supplied by the tester shows a shortened account address in the Stellar Testnet console. The tester identified Freighter as the provider. Check 74 remains open pending a live disconnect check.

Run `(cd web && node check-wallet.mjs)` after sourcing `scripts/env.sh`. Chrome checks all four picker entries and uses a MOCK Rabet extension with a temporary public address to test the shared connection flow. It verifies that clicking the address clears the header and reopens the picker on the next click. This does not verify a live extension.

For the live check, select Freighter on testnet and authorize the connection. Confirm the header matches the selected account, then click the shortened address. Confirm the address disappears, the header returns to “Wallet not yet verified.” and the next click opens the picker. Record the date and outcome without sharing secret keys.

## Phase 7 retry

Use the [pinned source and hashes](../adapters/secondary/manifest.json). The [samples](../adapters/secondary/samples.json) are derived from the upstream test circuit's public data. The upstream [license](../adapters/secondary/LICENSE) and [notice](../adapters/secondary/NOTICE) apply to that data. No proving key is needed.

From the project root after setup, run the following offline checks. The import step is optional and expects a checkout of the pinned source. It checks the SHA-256 digests before reading the proof, public input and verifying key data.

```sh
source scripts/env.sh
node adapters/secondary/import.mjs /path/to/soroban-groth16-verifier
git diff --exit-code -- adapters/secondary/samples.json
cargo test --offline --locked --manifest-path contracts/sluice-verifier/Cargo.toml --test secondary
```

Run `node adapters/secondary/check.mjs` to read the recorded testnet receipts while the RPC retains them. It checks the contract, initialized key, exact proof and input bytes, batch IDs and boolean decisions. No transaction is signed.

For a new live run, set `SLUICE_MULTIPLIER_VERIFIER_ID` to the separate ID in [the deployment record](testnet.md#phase-7-multiplication-test-circuit) and supply a funded testnet identity via `TESTNET_IDENTITY`. Run the following from the repository root. The in-memory test submits only multiplier batches, leaving an interleaved membership proof queued until shutdown.

```sh
source scripts/env.sh
SLUICE_SUBMITTER_SECRET="$(stellar keys secret "$TESTNET_IDENTITY")" node aggregator/tests/secondary.mjs
```

To deploy a fresh instance instead, use `bash scripts/deploy-secondary.sh` with a funded testnet identity. Use its printed verifier ID with a fresh database. Do not replace the membership ID.

### Checklist run on 2026-12-25

| Check | Result | Evidence |
|---|---|---|
| 53 | Applicable | Phase 7 is included in `main` at `127db6e`. The demo enables separate membership and multiplier verifier groups. |
| 54 | PASS | The manifest pins the key and input schema. The offline import reproduced both published encodings. |
| 55 | PASS | The published pair returned true. See the [testnet receipts](testnet.md#phase-7-multiplication-test-circuit). |
| 56 | PASS | The live HTTP test interleaved membership and multiplier requests. The membership request stayed queued. Every submitted group contained only multiplier proofs. |
| 57 | PASS | Changing the second public input rejected the pair. The two child calls returned true and false respectively. See [batch IDs and parent links](../adapters/secondary/testnet.json). |
| 58 | PASS | The README, console disclosure and draft identify a multiplication test circuit, not an external integration. |
