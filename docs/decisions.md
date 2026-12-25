# Decisions on 2026-12-23

- Single-app scope. Semaphore is a candidate with published Groth16 unpacking documentation. A matched depth-specific key and proof have not been obtained and verified together. Mark Phase 7 as a cut candidate.
- Use a workspace-local Linux toolchain to avoid changes to global defaults. Use a local contributor identity for commits because Git has no configured author.
- Switched from the retired Google storage endpoint (403) to circom.info with the identical published power-12 digest. Local regeneration exports local-vk.json to avoid overwriting the committed key. The 16 proofs verified and both negative controls failed witness generation, at Num2Bits and the root assertion respectively.
- Updated the npm lock and constrained ws to patched 8.x versions after the audit. The install reported 15 low-severity findings.
- Use wasm32v1-none for the Stellar CLI build alongside the requested wasm32-unknown-unknown target. Enable SDK alloc for Arkworks G2 curve checking. Native G1 checks and pairing use the SDK. The contract passes scalar inputs as checked 32-byte big-endian values so it can reject noncanonical values before constructing Fr.
- Bind admin in the constructor to prevent another account claiming initialize between deployment and setup. The administrator must authorize initialization.
- Use a separate testnet instance for batching to keep the baseline contract reproducible. One key per instance for single-app scope. Accept duplicates and reject zero challenges. Keep the batch ID outside the Fiat-Shamir transcript per the supplied algorithm.
- Testnet RPC returned preflight queue full before signing the tampered batch. Retry only that scenario on the same contract. Treat RPC capacity failures separately from proof rejection.
- Phase 7 skipped under its precondition. The external depth-specific Semaphore proof and key pair is unconfirmed. Retain single-app mode.
- Registry initialization uses the same constructor-bound administrator. The demo record digest is SHA-256 of the lowercase ASCII batch ID. This is an example of an administrator-controlled association.
- Scaffolded the frontend from stellar-scaffold/ui templates/react (Apache 2.0). Adapted the HTML shell, Vite configuration, scripts and dependency list for this existing repository. Used stellar-js generate for both WASMs because the Rust CLI TypeScript generator is deprecated.
- Demo transactions use a local funded testnet submitter. The wallet button is for connection only. Chrome showed the Freighter installation option, so testing did not include signing in a wallet. Registry list uses the known testnet event and checks status live. No general historical event index.
- npm reported 51 frontend dependency findings including 32 high after applying the protobufjs override. This is a local testnet demo. Keep production keys out of this environment.
- Label the single-proof row with trial baseline. Its CPU field is the transaction envelope budget from Phase 3. Other rows use simulation budgets. A size-one batch includes the persistent write and event and is measured separately.
- The demo is a two-minute captioned walkthrough assembled from browser captures, with waiting time shortened and no audio track. It includes a rendered README excerpt and the actual Stellar Expert transaction page.

## Release review on 2026-12-25

- The three `node-mock-http` matches in web/package-lock.json identify a dependency requirement, the installed package entry and its tarball URL. These are dependency metadata. No application route uses it to provide a verifier result.
- SIMULATED labels cover example holder inputs, their tree and real proofs derived from those records in circuit, conversion, contract, API, benchmark and browser checks. MOCK labels identify test doubles for authorization, verifier calls, HTTP transport, RPC failures and the resulting bisection call counts. Mentions of these search terms in audit documentation describe those categories.
- SLUICE was renamed from Foldgate to match the public repository. The deployed verifier’s v1 domain bytes remain fixed for compatibility. The archived walkthrough still shows the previous interface.
- GET /health reports aggregator availability separately from upstream RPC health. It returns HTTP 200 with a degraded status on timeout so operators can distinguish a running process from a healthy dependency. Clean startup requires both.
- Failure isolation is unlimited by default. The optional depth budget limits testnet calls. If it prevents another split, an unresolved proof has no individual verdict. Exhausted RPC retries still produce error. Both outcomes are excluded from valid and invalid counts.

## Point validation review on 2026-12-25

Check 17 now distinguishes the Soroban G1 on-curve predicate from the pairing operation. The previous wording excluded the host predicate that performs the validation. Infinity fails the local encoding check first. The verifier and deployed contracts are unchanged. Search terms in the [checklist](checklist.md) identify audit checks.

## Phase 7 feasibility review on 2026-12-25

The initial review kept SLUICE single-app. The [external Multiplier2 example](https://github.com/zk-examples/zk-soroban-examples/blob/645138e4df143a4aed709425761736e44a4f0637/data/circom/README.md) publishes a Groth16 key, a proof and the public product `c`. The [rejected candidate manifest](../adapters/secondary/manifest.json) pins the source and hashes. Running `snarkjs groth16 verify verification_key.json public.json proof.json` returned `OK!` for the upstream artifacts.

Both files declare `bls12381`. SLUICE uses BN254 (`bn128` in snarkjs). The example's first G1 coordinate needs 381 bits, while [the converter](../scripts/convert.mjs) accepts at most 256 bits per coordinate. The curves also use different pairing operations. Step 1 stopped at this mismatch. No second verifier was deployed and no secondary proofs were submitted.

## Phase 7 retry on 2026-12-25

The retry branch supersedes the earlier cut only for the published multiplication example. SLUICE verified proofs from [JonathanOkz/soroban-groth16-verifier’s published circuit](https://github.com/JonathanOkz/soroban-groth16-verifier/tree/4405f23f7f8b91d03aaa12046345f2e51c8c03c4) on Stellar testnet. This is a **test circuit, not an external integration**. Sealstep links the multiplication demo as a feasibility check. Its proposed gold workflow and Shielded Protocol are outside this demonstration. No partnership is implied.

Shielded's sample calls itself a placeholder and has fewer signals than its withdrawal circuit. No matching key was located. The [manifest](../adapters/secondary/manifest.json) records these exclusions. Both published multiplier proofs matched the expected encoding and passed the offline SLUICE verifier before a separate deployment. The [testnet run](testnet.md#phase-7-multiplication-test-circuit) isolated the altered sibling. An interleaved membership proof stayed queued. No membership call was submitted during this check.

## Wallet test isolation on 2026-12-25

[The browser test](../web/check-wallet.mjs) injects a MOCK Rabet extension into its Playwright page. Its connect method returns a temporary public address so the test can check that disconnect clears the header. The test double is absent from the submitted verification path and never signs transactions or supplies proof results.
