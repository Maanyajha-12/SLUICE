#!/usr/bin/env bash
set -euo pipefail
source scripts/env.sh
cd circuits/primary
mkdir -p build inputs
circom membership.circom --r1cs --wasm --O2 -o build
cd build
hash=ded2694169b7b08e898f736d5de95af87c3f1a64594013351b1a796dbee393bd825f88f9468c84505ddd11eb0b1465ac9b43b9064aa8ec97f2b73e04758b8a4a
if [[ ! -f pot.ptau ]]; then
 curl -fsSL --retry 3 https://circom.info/powersOfTau28_hez_final_12.ptau -o pot.ptau
fi
echo "$hash  pot.ptau" | b2sum -c
umask 077
if [[ ! -f final.zkey ]]; then
 snarkjs groth16 setup membership.r1cs pot.ptau initial.zkey
 node -e 'console.log(require("crypto").randomBytes(64).toString("hex"))' | snarkjs zkey contribute initial.zkey final.zkey --name=Foldgate | tee contribution.log
fi
snarkjs zkey export verificationkey final.zkey local-vk.json
