# Decisions on 2026-12-23

- Applied the Foldgate fallback due to the [GitHub name collision](https://github.com/Risingtell/sluice). Retain the local directory and SLUICE_* configuration for compatibility. Searches of DoraHacks and Stellar Community Fund did not establish availability. Remote creation pending authenticated GitHub access.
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
- GitHub destination changed to Maanyajha-12/SLUICE.com as supplied by the owner. The application label remains Foldgate.
- The demo is a two-minute captioned walkthrough assembled from browser captures, with waiting time shortened and no audio track. It includes a rendered README excerpt and the actual Stellar Expert transaction page.
- GitHub HTTPS required a login and SSH rejected the local public key. Retain a local Git bundle and source archive for handoff pending authenticated publication.

## Release review on 2026-12-25

- The three `node-mock-http` matches in web/package-lock.json identify a dependency requirement, the installed package entry and its tarball URL. These are dependency metadata. No application route uses it to provide a verifier result.
- SIMULATED labels cover example holder inputs, their tree and real proofs derived from those records in circuit, conversion, contract, API, benchmark and browser checks. MOCK labels identify test doubles for authorization, verifier calls, HTTP transport, RPC failures and the resulting bisection call counts. Mentions of these search terms in audit documentation describe those categories.
