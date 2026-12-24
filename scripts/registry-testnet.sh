#!/usr/bin/env bash
set -euo pipefail
source scripts/env.sh
name=${TESTNET_IDENTITY:-foldgate-testnet}
admin=$(stellar keys public-key "$name")
flags=(--source-account "$name" --network testnet)
verifier=${SLUICE_VERIFIER_ID:?Set verifier contract ID}
batch=${BATCH_ID:?Set verified batch ID}
digest=$(printf '%s' "$batch" | sha256sum | cut -d' ' -f1)
(cd contracts/sample-registry && stellar contract build --out-dir "$TOOLS")
id=$(stellar contract deploy "${flags[@]}" --wasm "$TOOLS/sample_registry.wasm" -- --admin "$admin")
echo "$id" | tee .tools/registry-id
invoke() { stellar contract invoke "${flags[@]}" --contract-id "$id" -- "$@"; }
invoke initialize --admin "$admin" --verifier_id "$verifier"
invoke record --batch_id "$batch" --record_digest "$digest"
echo "$digest"
test "$(invoke is_recorded --record_digest "$digest")" = true
