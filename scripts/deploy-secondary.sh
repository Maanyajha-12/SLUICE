#!/usr/bin/env bash
set -euo pipefail
source scripts/env.sh
identity=${TESTNET_IDENTITY:?Set TESTNET_IDENTITY to a funded Stellar testnet identity}
admin=$(stellar keys public-key "$identity")
flags=(--network testnet --source-account "$identity")
key=$(node -p 'JSON.stringify(require("./adapters/secondary/samples.json").key)')
(cd contracts/sluice-verifier && stellar contract build --out-dir "$TOOLS")
id=$(stellar contract deploy "${flags[@]}" --wasm "$TOOLS/sluice_verifier.wasm" -- --admin "$admin")
[[ $id =~ ^C[A-Z2-7]{55}$ ]]
printf 'verifier_id=%s\n' "$id"
stellar contract invoke "${flags[@]}" --contract-id "$id" --send=yes -- initialize --admin "$admin" --vk "$key"
