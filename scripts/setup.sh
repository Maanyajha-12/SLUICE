#!/usr/bin/env bash
set -euo pipefail
source scripts/env.sh
mkdir -p "$TOOLS/bin"
cd "$TOOLS"
fetch() { curl --retry 3 -fsSL "$1" -o "$2"; }
node_setup() {
 if [[ ! -x bin/npm ]]; then
 fetch https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-x64.tar.xz node.tar.xz
 tar xf node.tar.xz --strip-components=1
 fi
 cd ..
 if [[ -f package-lock.json ]]; then npm ci --ignore-scripts; else npm install --ignore-scripts; fi
}
rust_setup() {
 if [[ ! -x cargo/bin/rustup ]]; then
 fetch https://sh.rustup.rs rustup.sh
 sh rustup.sh -y --no-modify-path --profile minimal --default-toolchain none
 fi
 rustup toolchain install 1.100.1 --profile minimal --target wasm32-unknown-unknown,wasm32v1-none
}
cli_setup() {
 if [[ ! -x bin/stellar ]]; then
 fetch https://github.com/stellar/stellar-cli/releases/download/v30.1.0/stellar-cli-30.1.0-x86_64-unknown-linux-gnu.tar.gz cli.tar.gz
 tar xf cli.tar.gz -C bin
 fi
 if [[ ! -x bin/circom ]]; then
 fetch https://github.com/iden3/circom/releases/download/v2.2.3/circom-linux-amd64 bin/circom
 chmod +x bin/circom
 fi
}
node_setup & n=$!
rust_setup & r=$!
cli_setup & c=$!
wait "$n"
wait "$r"
wait "$c"
cd ..
rustc --version
stellar --version
circom --version
node --version
npm --version
npm ls --depth=0
cargo fetch --locked --manifest-path parity/Cargo.toml --target x86_64-unknown-linux-gnu
cargo fetch --locked --manifest-path contracts/sluice-verifier/Cargo.toml --target x86_64-unknown-linux-gnu --target wasm32v1-none
(cd web && npm ci --ignore-scripts)
