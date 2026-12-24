# Trust model

Used [Hermez power 12](https://circom.info/powersOfTau28_hez_final_12.ptau). Checked BLAKE2b-512 against [snarkjs](https://github.com/iden3/snarkjs/blob/v0.7.6/README.md).

`ded2694169b7b08e898f736d5de95af87c3f1a64594013351b1a796dbee393bd825f88f9468c84505ddd11eb0b1465ac9b43b9064aa8ec97f2b73e04758b8a4a`

The committed verification key uses one local Groth16 contribution with hash

`2d4a246871fcec33268f8fb326a5848b666a96eff367a094eb62de44b904328046156ffd54529e09135ca82eafd0743379d04a92278ee634139da05c1a09b3aa`

Soundness depends on the public ceremony and destruction of secret randomness by the sole local contributor. Use a reviewed multi-party setup for production. A custodian must authenticate the root and supply accurate records. Membership alone proves neither ownership nor uniqueness. This code is unaudited.

The caller supplies a batch ID. A positive lookup records that some valid batch was submitted under that ID. It does not authenticate a particular record digest or enforce freshness. Downstream administrators must check that mapping before recording anything. The verifier checks G2 curve membership locally and delegates subgroup enforcement to the host. An invalid subgroup may cause a transaction error. Persistent keys require TTL maintenance.
