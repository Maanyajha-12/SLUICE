# Poseidon parity

CAP-0075 accepts caller-supplied constants. For two and three message elements respectively, use state widths 3 and 4, BN254 scalar field, exponent 5, eight full rounds and 57 or 56 partial rounds. Prepend a zero capacity word and read state element zero. The exact MDS matrices and round keys are M[t-2] and C[t-2] in circomlibjs 0.1.7 src/poseidon_constants.json, in row-major order. The package integrity is locked in package-lock.json.

Run `node parity/generate.mjs` to replace the vectors with fresh random 248-bit inputs and reference outputs. Run `make test` to compare the circomlib circuit and the native Soroban host with the saved vectors and negative controls.
