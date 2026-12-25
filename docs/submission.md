# SLUICE

Many ZK proofs in, one verified batch out.

## Project description

SLUICE verifies BN254 Groth16 proofs on Stellar testnet. It groups membership proofs and [isolates rejected entries](../bench/console.json). A [sample registry](testnet.md) records an administrator's association between a digest and a verified batch.

The batching math is established. SLUICE contributes a shared verification service for applications using the same key and measures its testnet costs, including the extra calls needed to isolate rejected proofs. The project makes no claim of a new cryptographic primitive.

## Evidence for judges

[Two-minute captioned demo](SLUICE.mp4) · [Transaction shown in the video](https://stellar.expert/explorer/testnet/tx/231ff9f53facb1dafc938ae98fb4877162b30c71b0f20fa9974d423cd4a46140)

- [Contracts and calls](testnet.md) include the single-proof baseline, accepted batch, rejected batch and registry event.
- [API evidence](../bench/e2e.json) covers 20 requests including four repeated proofs.
- [Browser run](../bench/console.json) includes one tampered proof and seven valid neighbors in the second eight-proof batch.
- [Measured trials](../bench/results.csv) averaged 5,350.31 stroops per proof at 16, compared with 10,667 for the single verifier. [One bad proof in 16](../bench/isolation.csv) cost 318,783 stroops across nine calls.
- [Reproduction steps and license](../README.md) cover local setup and running the console.

## Scope

SLUICE verified proofs from [JonathanOkz/soroban-groth16-verifier’s published circuit](https://github.com/JonathanOkz/soroban-groth16-verifier/tree/4405f23f7f8b91d03aaa12046345f2e51c8c03c4) on Stellar testnet. This is a **test circuit, not an external integration**. Sealstep links the multiplication demo as a feasibility check. Its proposed gold workflow and Shielded Protocol are outside this demonstration. No partnership is implied.

The membership demo uses simulated holder data, genuine proofs and testnet transactions. The trusted setup has one local circuit-specific contribution. Custodians must authenticate roots and registry administrators must check record associations. The software has not been audited. See the [trust assumptions](trust-model.md) and [implementation decisions](decisions.md).
