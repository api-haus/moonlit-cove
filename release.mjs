// Package the approved standalone mix. The readable sources stay in the repo.
import {readFile, mkdir, writeFile, copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {brotliCompressSync, constants, gzipSync} from 'node:zlib';
import {transform} from 'esbuild';
import {minify} from 'html-minifier-terser';

const root = new URL('.', import.meta.url);
const standalone = await readFile(new URL('Moonlit Cove.html', root), 'utf8');
const worklet = /(<script type="text\/plain" id="processor">)([\s\S]*?)(<\/script>)/;
const wasm = /<script[^>]*id=\x22instrument\x22[^>]*>([^<]+)<\/script>/;
const license = 'Moonlit Cove · All rights reserved.';
const buildOptions = {minify: true, target: 'es2022', legalComments: 'none'};

const processor = await transform(standalone.match(worklet)[2], buildOptions);
let page = standalone.replace(worklet, (_, start, source, end) => start + processor.code.trim() + end);
page = page.replace('</title>', `</title>
<meta name="description" content="A tropical night by the sea. Listen to an endless soundscape of soft surf and slowly shifting harmonics.">
<meta name="robots" content="noindex">
<meta name="copyright" content="${license}">
<link rel="canonical" href="https://api.haus/">
<meta property="og:type" content="website">
<meta property="og:title" content="Moonlit Cove">
<meta property="og:description" content="The sand is still warm beneath the palms.">
<meta property="og:url" content="https://api.haus/">
<meta property="og:image" content="https://api.haus/cover.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A moonlit tropical cove and floating wooden beads in blue and violet shallows.">
<link rel="icon" href="data:,">`);

const [player, surface] = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
// Keep the GLSL version directive on its own line.
const shaderBlocks = /\/\* glsl \*\/\s*`([\s\S]*?)`/g;
const compactSurface = surface.replace(shaderBlocks, (_, shader) => {
    const [version, ...lines] = shader.split('\n');
    const body = lines.join('\n').replace(/\/\/[^\n]*/g, '').trim().replace(/\s+/g, ' ')
        .replace(/\s*([{}(),;=])\s*/g, '$1');
    return '`' + version + '\n' + body + '`';
});
const offline = `
if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).catch(() => {});
    }, {once: true});
}`;
const bundle = await transform([player, compactSurface, offline].join('\n'), {...buildOptions, format: 'iife'});
page = page.replace(/<script>[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/,
    () => '<script>' + bundle.code.trim() + '</script>');

const html = await minify(page, {
    collapseWhitespace: true,
    conservativeCollapse: true,
    removeComments: true,
    removeAttributeQuotes: true,
    removeRedundantAttributes: true,
    useShortDoctype: true,
    minifyCSS: true,
});
const kernel = Buffer.from(html.match(/id=(?:\x22instrument\x22|instrument)[^>]*>([^<]+)<\/script>/)[1], 'base64');
if (!kernel.equals(Buffer.from(standalone.match(wasm)[1], 'base64'))) {
    throw new Error('Release build changed the approved audio kernel');
}
const dist = new URL('dist/', root);
await mkdir(dist, {recursive: true});
await writeFile(new URL('index.html', dist), html);
await copyFile(new URL('cover.jpg', root), new URL('cover.jpg', dist));
await copyFile(new URL('sw.js', root), new URL('sw.js', dist));
await writeFile(new URL('_headers', dist), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
https://moonlit.zori.is/*
  X-Robots-Tag: noindex
/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/sw.js
  Cache-Control: no-cache
/cover.jpg
  Cache-Control: public, max-age=86400
`);
const brotli = brotliCompressSync(html, {
    params: {[constants.BROTLI_PARAM_QUALITY]: 11}
});
console.log(JSON.stringify({
    standalone: Buffer.byteLength(standalone),
    html: Buffer.byteLength(html),
    gzip: gzipSync(html, {level: 9}).length,
    brotli: brotli.length,
    kernelSha256: createHash('sha256').update(kernel).digest('hex')
}, null, 2));
