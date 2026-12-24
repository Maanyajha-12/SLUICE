# Foldgate

Many ZK proofs in, one verified batch out.

## Project description

Issuers and registries checking many proofs against a common verifying key pay for repeated verification. Foldgate accepts Groth16 membership proofs, combines the verification equations in one Soroban call, then splits rejected batches until it isolates invalid entries. An administrator can record a digest against a verified batch. A holder can check a private balance against a tree of hashed leaves in the browser.

The demo uses a depth-eight Circom circuit and a 64-bit balance range check. The Rust verifier uses native BN254 host functions. Fiat-Shamir challenges bind the verifying key, ordered proofs, public inputs and position. A Node service persists signed transactions and proof status in SQLite. The React console streams status updates from the service.

## Evidence for judges

[Two-minute captioned demo](Foldgate.mp4) · [Transaction shown in the video](https://stellar.expert/explorer/testnet/tx/231ff9f53facb1dafc938ae98fb4877162b30c71b0f20fa9974d423cd4a46140)

- [Contracts and calls](testnet.md) include the single-proof baseline, accepted batch, rejected batch and registry event.
- [API evidence](../bench/e2e.json) covers 20 requests including four repeated proofs.
- [Browser run](../bench/console.json) includes one tampered proof and seven valid neighbors in the second eight-proof batch.
- [Measured trials](../bench/results.csv) averaged 5,350.31 stroops per proof at 16, compared with 10,667 for the single verifier. [One bad proof in 16](../bench/isolation.csv) cost 318,783 stroops across nine calls.
- [Reproduction steps and license](../README.md) cover local setup and running the console.

## Scope

One application, simulated holder data, genuine proofs and testnet transactions. The trusted setup has one local circuit-specific contribution. Custodians must authenticate roots and registry administrators must check record associations. The software has not been audited. See the [trust assumptions](trust-model.md) and [implementation decisions](decisions.md).
