#!/usr/bin/env bash
set -euo pipefail
source scripts/env.sh
export SLUICE_VERIFIER_ID=${SLUICE_VERIFIER_ID:-CAAYAWZJLBAPDC4Z6IZB5CXCKQSFR6GGOYA3MN4EUDGTXJOZ4PMAJ7ZA}
if [[ -z ${SLUICE_SUBMITTER_SECRET:-} ]]; then
 SLUICE_SUBMITTER_SECRET=$(stellar keys secret "${TESTNET_IDENTITY:-foldgate-testnet}")
 export SLUICE_SUBMITTER_SECRET
fi
node bench/run.ts
unset SLUICE_SUBMITTER_SECRET
node bench/chart.ts
node bench/check.mjs
