# BN254 wire format

CAP-0074 and the [SDK](https://github.com/stellar/rs-soroban-sdk/blob/v30.1.0/soroban-sdk/src/crypto/bn254.rs) use uncompressed affine points. Every base-field limb is exactly 32 unsigned big-endian bytes, left padded with zeros. G1 is X then Y (64 bytes). G2 follows Ethereum EIP-197 order (128 bytes), X imaginary, X real, Y imaginary, Y real. Drop the projective coordinate for affine snarkjs points and reverse each real/imaginary pair exactly once. Reject infinity (all zeros) in proofs.

Cross-check against Stellar's [gnark fixture test](https://github.com/stellar/soroban-examples/blob/main/groth16_verifier/contracts/bn254_verifier/tests/gnark.rs) and [conversion](https://github.com/stellar/soroban-examples/blob/main/groth16_verifier/contracts/bn254_verifier/tests/common/mod.rs) confirms c1,c0 at offsets 0,32 and 64,96. This is a source check. A live conversion test belongs to Phase 3.
