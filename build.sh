#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compile(){
 clang --target=wasm32 -O3 -ffreestanding -nostdlib -ffp-contract=off -c water.c -o "$out/kernel.o" "$@"
 wasm-ld --no-entry --export-dynamic --export-all --strip-all "$out/kernel.o" -o "$out/kernel.wasm"
}
compile
if [[ -z "${KERNEL_ONLY:-}" ]];then
python3 - "$out/kernel.wasm" <<'PY'
import base64,sys
from pathlib import Path
s=Path('page.html.in').read_text()
for key,code in [('KERNEL',base64.b64encode(Path(sys.argv[1]).read_bytes()).decode()),('SURFACE',Path('surface.js').read_text()),('PLAYER','\n'.join(Path(name+'.js').read_text() for name in
    ['seasons','tides','bead-art','merging','stencils','characters','sweets','mixing','occasions','flip','suds','bowl-gl','radiance','shore-shading','fluff-shading','ascend','bird','festive-shading','air','bath','burning','bursts','rays','sprinkles','vapor','flyby','hair-shading','bowl-shading','bowl-frame','bowl-view','toybox','fire','upgrades','gadgets','way','controls','calendar','album','dresser','stickers','sandbox','player']))]:
    s=s.replace('%%'+key+'%%',code)
Path('Moonlit Cove.html').write_text(s)
PY
fi
if [[ -n "${CHECK_OUT:-}" ]];then
 mkdir -p "$CHECK_OUT"
 cp "$out/kernel.wasm" "$CHECK_OUT/live.wasm"
 compile -DCHECK
 cp "$out/kernel.wasm" "$CHECK_OUT/check.wasm"
fi
