# Demo audit, 2026-12-23

- Reviewed Git-tracked MOCK, SIMULATED and SEEDED matches. The README explains simulated holders, test doubles and the distinction between counted calls and testnet fees. The active console displays a demo banner.
- Reviewed `git log -p | grep -i secret`. Hits covered environment variable names, CLI calls, dependency metadata and setup documentation. No Stellar secret-key pattern matched the patch history. Git ignores .env. No proving keys, ceremony files or witness files are tracked.
- [Trust assumptions](trust-model.md) cover the ceremony source and hash, contribution, data and administrator trust, and unaudited status. There is no second-app claim.
- [CSV checks](../bench/check.mjs) cover trial counts, unique transaction hashes, per-proof arithmetic and bisection size order. [Repeat trials](../bench/repeat/results.csv) ran from checkout 97acb2e using the installed tools.
- The complete make test command passed. A fresh clone at 2431f5c ran make setup and make demo. Its frontend and proxied stats endpoint responded. The temporary checkout used isolated ports.
- A headless Chrome session reached all six views. The wallet modal opened with no extension installed. A real wallet connection remains untested. npm audit findings remain. This is not a security audit.
- GitHub and DoraHacks publication require account access. No public submission is claimed.
