# Submission checklist

Run in order and record evidence for each applicable item. The search terms in this checklist are audit instructions.

1. [CRITICAL] Repository is public and contains README.md, LICENSE (MIT), .env.example, .gitignore, and Makefile.
2. [CRITICAL] git log -p | grep -iE "secret|private_key|S[A-Z0-9]{55}" returns no real keys. Only placeholders in .env.example are allowed.
3. .env is listed in .gitignore, and no .env file is tracked (git ls-files | grep -E "^\.env$" is empty).
4. No *.zkey, *.ptau, or proving key files are tracked. circuits/primary/build/vk.json is tracked.
5. Naming is consistent: a case-insensitive search for the previous name returns nothing unless it's in a "renamed from" note. The tagline "Many ZK proofs in, one verified batch out" appears at the top of README.md.
6. docs/versions.md lists exact versions for Rust, Stellar CLI, Soroban SDK, Node, Circom, snarkjs, and pnpm or npm.
7. docs/sources.md lists every documentation URL used, with an access date.
8. [CRITICAL] make setup completes on a clean machine without manual edits and exits 0.
9. make setup does not require a funded account or network access beyond the documented dependencies.
10. Contracts build to WASM: stellar contract build (or the documented equivalent) exits 0 for sluice-verifier and sample-registry.
11. Circuit compiles, and the constraint count is recorded in docs/architecture.md.
12. [CRITICAL] Poseidon parity: the test suite compares circuit output against Soroban host function output for all 20 vectors in docs/vectors/poseidon.json. All pass.
13. Non-vacuity check: a deliberately corrupted vector fails both tests. Evidence: the failing test output is recorded.
14. [CRITICAL] All 16 valid proofs verify locally with snarkjs.
15. The out-of-range input is rejected, either at proof generation or at verification. The outcome is recorded in docs/testing.md.
16. Point encoding matches the conversion script output. A known-good proof round-trips through the encoding conversion and still verifies.
17. Canonical off-curve G1 points are rejected by the on-curve host check before the pairing check. Infinity and malformed G2 inputs are also rejected before pairing.
18. [CRITICAL] Single-proof verify_one: valid proof returns true; tampered proof returns false.
19. [CRITICAL] verify_batch with a valid batch of 2, 5, and 16 returns true.
20. [CRITICAL] verify_batch with one tampered proof in a batch of 5 returns false.
21. verify_batch with one altered public input returns false.
22. verify_batch with a wrong verifying key digest returns false.
23. Empty batch is rejected.
24. Batch above MAX_BATCH (32) is rejected.
25. Mismatched proof and public input counts are rejected.
26. Duplicate proof in a batch: behavior is consistent and documented.
27. initialize cannot be called twice.
28. A rejected batch writes no state and emits no batch_verified event.
29. A passing batch stores verified[batch_id] = true and emits exactly one event.
30. sample-registry.record panics for an unverified batch, and succeeds for a verified one.
31. sample-registry.record requires admin authorization.
32. [CRITICAL] Bisection unit tests with a fake verifier pass for: bad proof at position 0, middle, and last; batch sizes 2, 8, and 16.
33. Two bad proofs in the same batch are both identified.
34. All-bad and no-bad cases are both handled correctly.
35. No valid proof is ever marked invalid in any test. Check bench/bisection.csv for the chain-call counts.
36. Any unresolved proof shows status unresolved, not valid or invalid.
37. [CRITICAL] The service starts with make run-aggregator (or the documented command) and reports healthy on its status endpoint.
38. POST /v1/proofs accepts a valid payload and returns a proof ID with status queued.
39. POST /v1/proofs rejects malformed input with HTTP 400.
40. GET /v1/proofs/:id, GET /v1/batches/:id, and GET /v1/stats return the documented fields.
41. A batch flushes when it reaches the size limit, and separately when the time window elapses.
42. A network error triggers retries, and exhausting retries sets status error.
43. A proof rejection triggers bisection and sets correct statuses.
44. Restart mid-batch resumes without duplicate submission. Evidence: the attempts table shows no duplicate batch submission.
45. [CRITICAL] End-to-end: 20 proofs submitted through the API against testnet all reach a terminal status (valid or invalid). None remain in queued or batching. Transaction hashes are recorded.
46. [CRITICAL] scripts/deploy-testnet.sh deploys both contracts and prints their IDs.
47. [CRITICAL] docs/testnet.md lists: both contract IDs, at least five transaction hashes, and the explorer link for each.
48. Each transaction hash resolves on the Stellar testnet explorer and shows the expected result (success, or the expected rejection).
49. The single-proof baseline transactions (valid and tampered) are recorded with CPU instructions and fee.
50. The batch of 5 with one bad proof is recorded.
51. The registry flow is recorded: a verified batch, then a record call, with both hashes.
52. If Phase 7 was cut: README, docs, and UI all state Sluice is single-app. Search for "two apps" or "multi-app" and confirm no claim contradicts the single-app scope.
53. If Phase 7 was kept:
54. adapters/secondary/manifest.json names the source of the second verifying key and its proof format.
55. The second app's proofs verify under their own key on testnet, with a transaction hash.
56. Batches never mix apps. A mixed batch is rejected or split.
57. Failure isolation works for the second app's batch.
58. README states plainly whether the second integration is a real external app or a test circuit.
59. [CRITICAL] bench/results.csv has rows for batch sizes 1, 2, 4, 8, and 16, with 5 trials each, and the columns specified: batch_size, trial, tx_hash, cpu_instructions, fee_stroops, cost_per_proof_stroops, source.
60. Every row's transaction hash resolves on testnet.
61. The baseline single-proof row is included.
62. bench/chart.png matches the CSV. Re-render it and compare.
63. The README states where savings flatten and why.
64. make bench regenerates the CSV from a funded testnet account without manual edits.
65. Where fees varied across trials, the README reports the spread, not a single number.
66. [CRITICAL] make run-web (or the documented command) starts the console, and it loads without console errors.
67. [CRITICAL] Intake view: submitting a pre-generated proof creates an aggregator entry and shows its status.
68. Batch builder view: shows the batch filling, then submitting, with a transaction link that resolves.
69. Failure view: a batch with one tampered proof shows the isolated bad proof and the reason.
70. Cost panel: shows values consistent with bench/results.csv.
71. Holder check: runs entirely in the browser (verify in network tab that no proof data leaves the browser), and returns inclusion true for a valid leaf and false for a changed balance.
72. Registry view: lists recorded entries and finds one by record digest.
73. Every seeded or pre-generated data source is labeled as demo data on screen.
74. Wallet connection works with Stellar Wallets Kit on testnet.
75. Loading and error states exist for every view.
76. [CRITICAL] scripts/clean-check.sh clones the repo into a new directory, runs only the README commands, and passes. No manual edits, no files copied from the working directory.
77. make test in the fresh clone exits 0.
78. make demo in the fresh clone runs the demo end to end.
79. Any step that required a file not in the repo is documented or fixed.
80. [CRITICAL] Every number in the README matches bench/results.csv or a testnet transaction.
81. Every contract ID in the README matches docs/testnet.md and resolves on testnet.
82. The README has these sections in order: title and tagline, what it is, who it's for, architecture, how to run, testnet IDs and hashes, benchmarks, trust model, limitations, status, license.
83. Status section lists what is complete, what is mocked, and what is roadmap.
84. docs/trust-model.md lists: the Powers of Tau source and hash, the single-contribution setup, the custodian or input-data assumption, and "not audited."
85. The innovation claim says the batching math is established, and that the contribution is the shared service and the measured costs. No claim of a new cryptographic primitive.
86. No claim of "first" or "only" unless the search is documented in docs/sources.md.
87. [CRITICAL] grep -rniE "MOCK|SIMULATED|SEEDED|TODO|FIXME" . returns only labeled items. Each hit is explained in the README or docs/decisions.md.
88. docs/decisions.md records every deviation from the spec, with date and reason.
89. No test is skipped or marked ignored without a documented reason.
90. No benchmark number is hand-entered. Every row comes from bench/run.ts output.
91. [CRITICAL] DoraHacks submission includes: repository link, README, demo video (2 minutes or less), and testnet contract IDs.
92. The demo video shows the working flow, not slides. Check that the video matches the demo script in the spec.
93. The submission description matches the README and does not claim features that are roadmap.
94. The repository is public at the time of submission (check from a logged-out browser).
