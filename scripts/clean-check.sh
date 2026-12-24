#!/usr/bin/env bash
set -euo pipefail
work=$(mktemp -d /tmp/foldgate-clean.XXXXXXXX)
echo "Fresh checkout in $work"
git clone --quiet . "$work"
cd "$work"
export FOLDGATE_API_PORT=18787 FOLDGATE_WEB_PORT=15173
make setup
setsid make demo >demo.log 2>&1 &
pid=$!
trap 'kill -- -"$pid" 2>/dev/null || true' EXIT
for ((i=0;i<120;i++)); do
 if ! kill -0 "$pid" 2>/dev/null; then cat demo.log; exit 1; fi
 if curl -fsS http://127.0.0.1:15173/ 2>/dev/null |grep -q 'Foldgate' &&
    curl -fsS http://127.0.0.1:15173/v1/stats 2>/dev/null |grep -q total_proofs; then
   echo 'Fresh demo and API ready'
   exit 0
 fi
 sleep 1
done
cat demo.log
exit 1
