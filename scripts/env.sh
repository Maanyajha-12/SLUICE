export TOOLS="$PWD/.tools"
export CARGO_HOME="$TOOLS/cargo" RUSTUP_HOME="$TOOLS/rustup"
export PATH="$TOOLS/bin:$CARGO_HOME/bin:$PWD/node_modules/.bin:$PATH"
export CARGO_PROFILE_DEV_DEBUG=0 CARGO_BUILD_JOBS=2 CARGO_INCREMENTAL=0
