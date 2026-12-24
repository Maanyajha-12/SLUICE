#!/usr/bin/env bash
set -euo pipefail
work=$(mktemp -d /tmp/sluice-clean.XXXXXXXX)
echo "Fresh checkout in $work"
git clone --quiet -- "${1:-.}" "$work"
cd "$work"
git rev-parse HEAD
export SLUICE_API_PORT=18787 SLUICE_WEB_PORT=15173
make setup
setsid make demo >demo.log 2>&1 &
pid=$!
trap 'kill -- -"$pid" 2>/dev/null || true' EXIT
for ((i=0;i<120;i++)); do
 if ! kill -0 "$pid" 2>/dev/null; then cat demo.log; exit 1; fi
 if curl -fsS http://127.0.0.1:15173/ 2>/dev/null |grep -q '<title>SLUICE' &&
    curl -fsS http://127.0.0.1:15173/v1/stats 2>/dev/null |grep -q total_proofs &&
    curl -fsS "http://127.0.0.1:$SLUICE_API_PORT/health" 2>/dev/null |
      .tools/bin/node -e 'const b=require("fs").readFileSync(0,"utf8");if(!b)process.exit(1);const h=JSON.parse(b);if(h.status!=="healthy"||h.rpcReachable!==true)process.exit(1)'; then
   echo 'Fresh demo and API ready'
   exit 0
 fi
 sleep 1
done
cat demo.log
exit 1
