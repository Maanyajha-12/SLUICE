NATIVE := $(if $(wildcard .tools/native-cache/CACHEDIR.TAG),$(CURDIR)/.tools/native-cache,$(CURDIR)/parity/target)
.PHONY: setup test demo bench clean-check
setup:
	bash scripts/setup.sh
demo:
	bash scripts/demo.sh
bench:
	bash scripts/bench.sh
clean-check:
	bash scripts/clean-check.sh
SHELL := /bin/bash
test:
	source scripts/env.sh && node bench/check.mjs && node web/test.mjs
	source scripts/env.sh && node aggregator/tests/settle.mjs
	source scripts/env.sh && node aggregator/tests/queue.mjs
	source scripts/env.sh && cd web && npm run build
	source scripts/env.sh && circom parity/check2.circom --wasm -o .tools && circom parity/check3.circom --wasm -o .tools && node parity/test.mjs
	source scripts/env.sh && CARGO_TARGET_DIR="$(NATIVE)" cargo test --locked --manifest-path parity/Cargo.toml
	source scripts/env.sh && CARGO_TARGET_DIR="$(NATIVE)" cargo test --locked --manifest-path contracts/sluice-verifier/Cargo.toml
	source scripts/env.sh && CARGO_TARGET_DIR="$(NATIVE)" cargo test --locked --manifest-path contracts/sample-registry/Cargo.toml
.PHONY: proofs
proofs:
	bash circuits/primary/scripts/setup.sh
	source scripts/env.sh && node circuits/primary/scripts/prove.mjs
