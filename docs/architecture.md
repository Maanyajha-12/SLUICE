# Protocol interfaces

CAP-0074 exposes bn254_multi_pairing_check via pairing_check(Vec<Bn254G1Affine>, Vec<Bn254G2Affine>) returning bool. CAP-0080 exposes bn254_g1_msm via g1_msm(Vec<Bn254G1Affine>, Vec<Bn254Fr>) returning Bn254G1Affine. CAP-0075 exposes poseidon_permutation with caller-provided parameters. SDK sha256 takes &Bytes and returns Hash<32>.

## Membership

Circom 2.2.3 --O2 reported 2,240 nonlinear and zero linear constraints, 2,250 wires and one public root. The first 16 slots hold SIMULATED records. Remaining leaf hashes are zero. For the range negative control the entire tree is rebuilt around the invalid amount so its path is otherwise correct.

## Batch verification

The transcript starts with the deployed v1 domain bytes (hex `466f6c64676174652f47726f746831362f424e3235342f7631`), SHA-256 of the XDR-encoded verifying key, then XDR of the full proofs vector and XDR of the public input matrix. Append a zero-based u32 big-endian index for each SHA-256 challenge. Reduce modulo BN254 Fr and reject a zero challenge.

Each weighted A keeps its own B. The remaining three terms pair the negative weighted alpha, IC and C sums with beta, gamma and delta. IC is evaluated per proof first. The IC and C reductions use G1 MSM. There are b + 3 pairing terms, while input validation and IC computation grow with b. Duplicate valid proofs pass because each position has its own challenge. There is no uniqueness claim.

The contract accepts 1 through 32 entries. Native tests cover valid sizes 2, 5 and 16. This limit does not guarantee that a network transaction fits at all sizes.

## Aggregator

Use a single worker per SQLite database. A root groups the original ordered proof IDs. Each subtree gets a deterministic batch ID derived from its member IDs. Store signed envelopes before sending. Recovery reads the transaction by hash before resubmitting the same envelope and reuses any final decisions. Retries use exponential backoff. After exhaustion, a failed subtree receives error while successful siblings keep their decisions. Late confirmation after timeout requires operator reconciliation. The service listens only on loopback and has no production authentication or rate limiting.

## Fee measurement

`make bench` uses the testnet verification key and the same 16 fixture proofs on each trial. It selects the first b proofs and generates a fresh random batch ID, forcing a new storage write. It records the RPC simulation resource budget before signing and the charged fee from the successful transaction result. A false contract return still incurs fees. The Phase 3 baseline is retained from the original deployment and does not include batch storage or events.

The benchmark runner tests 16 first and works down to 1 so resource limitations surface early. The separate isolation run changes C at zero-based index 1. It uses the aggregator's bisection logic and includes both accepted and rejected calls. Do not run other submitters with the same identity concurrently.

### Observations on 2026-12-23

[Trials](../bench/results.csv) first beat the single-proof fee per proof at four proofs. The drop in mean fee per proof from four to eight is larger than from eight to sixteen. This is consistent with amortizing the three shared pairing terms and the fixed submission costs. Per-proof A/B terms, point checks, transcript bytes and IC computations still grow. Sixteen is the largest measured batch. No plateau beyond that size has been established.
An independent checkout of 97acb2e reused installed dependencies and ran make bench. See [repeat trials](../bench/repeat/results.csv) and [repeat isolation](../bench/repeat/isolation.csv). The change was 11 stroops per successful batch.

### Incomplete isolation

By default the service splits a rejected group down to individual proofs. Set SLUICE_MAX_ISOLATION_DEPTH to limit recursive splits per path. A limit of zero stops before the first split. An unsplit rejected group leaves each member `unresolved`. Its batch remains rejected. An explicit rejection of a singleton is `invalid`, and exhausting network retries yields `error`. The proof list, detail endpoint and event stream expose these statuses. Stats count them separately as unresolved_count and error_count.
