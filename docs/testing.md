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

The single-proof test checks infinity, a canonical off-curve G1 input and a malformed G2 input. Each call returns false. G1 uses the Soroban on-curve host predicate before pairing. This is a pre-pairing check, not rejection before every host call.
