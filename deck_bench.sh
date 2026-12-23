#!/usr/bin/env bash
# Time the bowl in Chrome on a Steam Deck: processqueue deck:1 bash deck_bench.sh profile|pace [bench_bowl.py options]
set -euo pipefail
cd "$(dirname "$0")"
host=${DECK:-steamdeck}
# A free port for this run. A fixed one may already lead to somebody else's browser.
port=${PORT:-$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])')}
cleanup(){
 # Close this run's browser, and only through this run's own live tunnel.
 [[ -n "${ours:-}" ]] && kill -0 "$tunnel" 2>/dev/null && "$python" bench_bowl.py close --cdp "http://127.0.0.1:$port" 2>/dev/null || true
 kill "${tunnel:-}" 2>/dev/null || true
 ssh "$host" 'rm -rf ~/.var/app/com.google.Chrome/cache/bowl-bench' || true
}
python=${PYTHON:-.venv/bin/python}
trap cleanup EXIT
ssh -o ExitOnForwardFailure=yes -L "$port:127.0.0.1:$port" "$host" "timeout 240 flatpak run --user com.google.Chrome --headless=new --remote-debugging-port=$port \
 --user-data-dir=\$HOME/.var/app/com.google.Chrome/cache/bowl-bench --no-first-run --ignore-gpu-blocklist --enable-gpu \
 --use-angle=${ANGLE:-vulkan} --enable-features=Vulkan about:blank" >/dev/null 2>&1 &
tunnel=$!
# The limit above ends the browser on the Deck even if this script is killed.
for _ in $(seq 40); do curl -sf "http://127.0.0.1:$port/json/version" >/dev/null && ours=1 && break; kill -0 "$tunnel"; sleep .5; done
kill -0 "$tunnel"
[[ -n "${ours:-}" ]]
mode=${1:-profile}; shift || true
"$python" bench_bowl.py "$mode" --cdp "http://127.0.0.1:$port" "$@"
