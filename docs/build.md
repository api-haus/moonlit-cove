# Build and deploy

Use Node 22.19 or newer (Node 24 in `.nvmrc`), npm, Python 3, Bash and LLVM's `clang` with the WebAssembly target and `wasm-ld` on your PATH. The live release was reproduced with LLVM/LLD 20.1.8. On macOS, use an upstream LLVM toolchain such as Homebrew LLVM and LLD.

```sh
npm ci
npm run build
npm run preview
```

Open the localhost URL printed by Wrangler. `npm run build:standalone` builds `Moonlit Cove.html` for offline playback. `build.sh` cross-compiles the freestanding C kernel and embeds it in the HTML alongside the worklet source. `release.mjs` then bundles and minifies the scripts, styles and HTML, verifies the embedded Wasm byte for byte, and writes the page, preview image and headers to `dist/`. It prints the bundle sizes and the SHA-256 of the embedded kernel. Toolchain changes can change the compiled bytes.

## Manual Cloudflare deployment

```sh
npx wrangler login
npm run deploy
```

Deploy from the Cloudflare account that manages `zori.is`. The checked-in configuration targets the `moonlit-cove` Worker and the `moonlit.zori.is` custom domain. For a separate domain, edit the Worker name and route in `wrangler.toml` before deploying. The deploy command rebuilds the assets before handing them to Wrangler. [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)

## Local browser checks

From the repository root, use a virtual environment with Playwright and its matching Chromium. The scripts exercise activation and recovery, resize and renderer fallback, stirring by mouse and touch, and background playback under simulated visibility and media controls.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install playwright
python -m playwright install chromium
npm run build
python test_page.py
python test_resize.py
python test_dive.py
python test_bowl.py dist/index.html
python test_background.py dist/index.html
```

Use `COVE_RENDERER=webgl2` or `COVE_RENDERER=canvas2d` with the resize check to exercise each renderer. Physical screen lock and system audio interruptions require device testing.
