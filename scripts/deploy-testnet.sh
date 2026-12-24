#!/usr/bin/env bash
set -euo pipefail
source scripts/env.sh
node scripts/convert.mjs
field() { node -e 'process.stdout.write(JSON.stringify(require("./.tools/encoded.json")[process.argv[1]]))' "$1"; }
name=${TESTNET_IDENTITY:-foldgate-testnet}
admin=$(stellar keys public-key "$name")
flags=(--source-account "$name" --network testnet)
if [[ -z ${SLUICE_VERIFIER_ID:-} ]]; then
 (cd contracts/sluice-verifier && stellar contract build --out-dir "$TOOLS")
 id=$(stellar contract deploy "${flags[@]}" --wasm "$TOOLS/sluice_verifier.wasm" -- --admin "$admin")
 echo "$id" | tee .tools/testnet-id
 stellar contract invoke "${flags[@]}" --contract-id "$id" -- initialize --admin "$admin" --vk "$(field key)"
else
 id=$SLUICE_VERIFIER_ID
fi
if [[ ${BATCH_ONLY:-0} != 1 ]]; then
for p in proof bad; do
 result=$(stellar contract invoke "${flags[@]}" --contract-id "$id" --cost --send=yes -- verify_one --proof "$(field "$p")" --public_inputs "$(field inputs)")
 echo "$p $result"
 if [[ $p = proof ]]; then test "$result" = true; else test "$result" = false; fi
done
fi
for variant in ${SCENARIOS:-valid tampered}; do
 batch_id=$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')
 proofs=$(node -e 'const a=require("./.tools/batch.json").proofs.slice(0,5);if(process.argv[1]==="tampered")a[0].c=a[1].c;console.log(JSON.stringify(a))' "$variant")
 inputs=$(node -e 'console.log(JSON.stringify(require("./.tools/batch.json").inputs.slice(0,5)))')
 result=$(stellar contract invoke "${flags[@]}" --contract-id "$id" --cost --send=yes -- verify_batch --proofs "$proofs" --public_inputs "$inputs" --batch_id "$batch_id")
 echo "$batch_id $variant $result"
 if [[ $variant = valid ]]; then test "$result" = true; else test "$result" = false; fi
done
