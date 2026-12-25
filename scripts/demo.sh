#!/usr/bin/env bash
set -euo pipefail
source scripts/env.sh
export SLUICE_VERIFIER_ID=${SLUICE_VERIFIER_ID:-CAAYAWZJLBAPDC4Z6IZB5CXCKQSFR6GGOYA3MN4EUDGTXJOZ4PMAJ7ZA}
export SLUICE_MULTIPLIER_VERIFIER_ID=${SLUICE_MULTIPLIER_VERIFIER_ID-CAGFFGFXW6U7BECOBFERNFWU5QIBHAEY3W4UV264LE2DNF7BBZCXK4TK}
if [[ -z ${SLUICE_SUBMITTER_SECRET:-} ]]; then
 name=${TESTNET_IDENTITY:-sluice-testnet}
 if ! stellar keys public-key "$name" >/dev/null 2>&1; then
   (umask 077; stellar keys generate "$name" --network testnet --fund)
 fi
 SLUICE_SUBMITTER_SECRET=$(stellar keys secret "$name")
 export SLUICE_SUBMITTER_SECRET
fi
node aggregator/src/main.mjs &
api=$!
trap 'kill "$api" 2>/dev/null || true' EXIT
unset SLUICE_SUBMITTER_SECRET
cd web
npm run dev -- --host 127.0.0.1 --strictPort --port "${SLUICE_WEB_PORT:-5173}"
