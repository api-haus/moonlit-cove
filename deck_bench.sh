#!/usr/bin/env bash
# Time the bowl in Chrome on a Steam Deck: processqueue deck:1 bash deck_bench.sh profile|pace [bench_bowl.py options]
set -euo pipefail
cd "$(dirname "$0")"
host=${DECK:-steamdeck} port=${PORT:-9333}
cleanup(){
 # Close this run's browser through its own port. Other sessions keep theirs.
 "$python" bench_bowl.py close --cdp "http://127.0.0.1:$port" 2>/dev/null || true
 kill "${tunnel:-}" 2>/dev/null || true
 ssh "$host" 'rm -rf ~/.var/app/com.google.Chrome/cache/bowl-bench' || true
}
python=${PYTHON:-.venv/bin/python}
trap cleanup EXIT
ssh -L "$port:127.0.0.1:$port" "$host" "flatpak run --user com.google.Chrome --headless=new --remote-debugging-port=$port \
 --user-data-dir=\$HOME/.var/app/com.google.Chrome/cache/bowl-bench --no-first-run --ignore-gpu-blocklist --enable-gpu \
 --use-angle=${ANGLE:-vulkan} --enable-features=Vulkan about:blank" >/dev/null 2>&1 &
tunnel=$!
for _ in $(seq 40); do curl -sf "http://127.0.0.1:$port/json/version" >/dev/null && break; sleep .5; done
mode=${1:-profile}; shift || true
"$python" bench_bowl.py "$mode" --cdp "http://127.0.0.1:$port" "$@"
