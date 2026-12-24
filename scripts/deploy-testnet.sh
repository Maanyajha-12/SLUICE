#!/usr/bin/env bash
set -euo pipefail
source scripts/env.sh
name=${TESTNET_IDENTITY:-sluice-testnet}
admin=$(stellar keys public-key "$name")
flags=(--source-account "$name" --network testnet)
mkdir -p "$TOOLS"
log=$(mktemp "$TOOLS/deployment.XXXXXXXX")
echo "Transaction log: $log"

# Capture the CLI receipt only after the transaction command succeeds.
transact() {
  local action=$1 trace
  shift
  trace=$(mktemp "$TOOLS/receipt.XXXXXXXX")
  if ! result=$(stellar contract "$@" 2>"$trace"); then
    cat "$trace" >&2
    return 1
  fi
  cat "$trace" >&2
  tx=$(sed -nE 's|.*stellar.expert/explorer/testnet/tx/([0-9a-f]{64}).*|\1|p' "$trace" | tail -1)
  [[ -n "$tx" ]] || { echo "Missing receipt for $action" >&2; return 1; }
  printf '%s_tx=%s\n' "$action" "$tx" | tee -a "$log"
}
deploy() {
  (cd "contracts/$1" && stellar contract build --out-dir "$TOOLS")
  transact "$2" deploy "${flags[@]}" --wasm "$TOOLS/${1//-/_}.wasm" -- --admin "$admin"
  [[ $result =~ ^C[A-Z0-9]{55}$ ]]
  printf '%s_id=%s\n' "$2" "$result" | tee -a "$log"
}
invoke() {
  local action=$1 contract=$2
  shift 2
  transact "$action" invoke "${flags[@]}" --contract-id "$contract" --send=yes -- "$@"
}
if [[ ${REGISTRY_ONLY:-0} == 1 ]]; then
  verifier=${SLUICE_VERIFIER_ID:?Set SLUICE_VERIFIER_ID}
  batch=${BATCH_ID:?Set BATCH_ID}
else
  case ${SLUICE_FIXTURE:-published} in
    published) encoded=./contracts/sluice-verifier/tests/simulated.json; fixture=./contracts/sluice-verifier/tests/batch.json ;;
    local) node scripts/convert.mjs; encoded=./.tools/encoded.json; fixture=./.tools/batch.json ;;
    *) echo "Choose published or local fixtures" >&2; exit 1 ;;
  esac
  field() { node -e 'process.stdout.write(JSON.stringify(require(process.argv[1])[process.argv[2]]))' "$encoded" "$1"; }
  verifier=${SLUICE_VERIFIER_ID:-}
  if [[ -z $verifier ]]; then
    deploy sluice-verifier verifier
    verifier=$result
    echo "$verifier" >"$TOOLS/testnet-id"
    invoke verifier_init "$verifier" initialize --admin "$admin" --vk "$(field key)"
  fi
  if [[ ${BATCH_ONLY:-0} != 1 ]]; then
    for p in proof bad; do
      invoke "$p" "$verifier" verify_one --proof "$(field "$p")" --public_inputs "$(field inputs)"
      if [[ $p == proof ]]; then test "$result" = true; else test "$result" = false; fi
    done
  fi
  for variant in valid tampered; do
    id=$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')
    proofs=$(node -e 'const a=require(process.argv[1]).proofs.slice(0,5);if(process.argv[2]==="tampered")a[0].c=a[1].c;console.log(JSON.stringify(a))' "$fixture" "$variant")
    inputs=$(node -e 'console.log(JSON.stringify(require(process.argv[1]).inputs.slice(0,5)))' "$fixture")
    invoke "$variant" "$verifier" verify_batch --proofs "$proofs" --public_inputs "$inputs" --batch_id "$id"
    if [[ $variant == valid ]]; then
      test "$result" = true
      batch=$id
      printf 'batch_id=%s\nbatch_tx=%s\n' "$batch" "$tx" | tee -a "$log"
    else
      test "$result" = false
    fi
  done
fi
[[ $batch =~ ^[a-f0-9]{64}$ ]]
digest=$(printf '%s' "$batch" | sha256sum | cut -d' ' -f1)
deploy sample-registry registry
registry=$result
echo "$registry" >"$TOOLS/registry-id"
invoke registry_init "$registry" initialize --admin "$admin" --verifier_id "$verifier"
invoke record "$registry" record --batch_id "$batch" --record_digest "$digest"
test "$(stellar contract invoke "${flags[@]}" --contract-id "$registry" -- is_recorded --record_digest "$digest")" = true
printf 'verifier_id=%s\nregistry_id=%s\nrecord_digest=%s\n' "$verifier" "$registry" "$digest" | tee -a "$log"
