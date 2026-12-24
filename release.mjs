// Package the approved standalone mix. The readable sources stay in the repo.
import {readFile, readdir, mkdir, writeFile, copyFile, cp, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {brotliCompressSync, constants, gzipSync} from 'node:zlib';
import {transform} from 'esbuild';
import {minify} from 'html-minifier-terser';
import obfuscator from 'javascript-obfuscator';

// Make the shipped scripts a real disassembly challenge, not just minified.
// `serialised` marks code that the page re-emits through Function.toString()
// into a Worker or AudioWorklet: such code must stay self-contained, so it
// gets name and expression mangling but no hoisted string array (the array
// would live outside the serialised source and break at runtime).
function obscure(code, {serialised = false} = {}) {
    const result = obfuscator.obfuscate(code, {
        compact: true,
        target: 'browser',
        identifierNamesGenerator: 'mangled-shuffled',
        numbersToExpressions: true,
        simplify: true,
        // The texture-hashing step below rewrites literal `textures/NAME`
        // paths after this runs, so those strings must survive intact.
        reservedStrings: ['textures/'],
        splitStrings: true,
        splitStringsChunkLength: 6,
        transformObjectKeys: !serialised,
        stringArray: !serialised,
        stringArrayEncoding: serialised ? [] : ['base64'],
        stringArrayThreshold: serialised ? 0 : 1,
        stringArrayRotate: !serialised,
        stringArrayShuffle: !serialised,
        stringArrayWrappersCount: serialised ? 0 : 2,
        stringArrayWrappersType: 'function',
        unicodeEscapeSequence: true,
    });
    return result.getObfuscatedCode();
}

const root = new URL('.', import.meta.url);
const standalone = await readFile(new URL('Moonlit Cove.html', root), 'utf8');
const worklet = /(<script type="text\/plain" id="processor">)([\s\S]*?)(<\/script>)/;
const wasm = /<script[^>]*id=\x22instrument\x22[^>]*>([^<]+)<\/script>/;
const license = 'Moonlit Cove · All rights reserved.';
const buildOptions = {minify: true, target: 'es2022', legalComments: 'none'};

const processor = await transform(standalone.match(worklet)[2], buildOptions)
    .then(out => ({code: obscure(out.code)}));
let page = standalone.replace(worklet, (_, start, source, end) => start + processor.code.trim() + end);
// A shared link keeps its picture for weeks unless the address changes.
const cover = createHash('sha256').update(await readFile(new URL('cover.jpg', root))).digest('hex').slice(0, 10);
page = page.replace('</title>', `</title>
<meta name="description" content="A tropical night by the sea. Listen to an endless soundscape of soft surf and slowly shifting harmonics.">
<meta name="copyright" content="${license}">
<link rel="canonical" href="https://api.haus/">
<meta property="og:type" content="website">
<meta property="og:title" content="Moonlit Cove">
<meta property="og:description" content="The sand is still warm beneath the palms.">
<meta property="og:url" content="https://api.haus/">
<meta property="og:image" content="https://api.haus/cover.jpg?${cover}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Smiling, glittering slimes and glowing lanterns adrift in coloured mist.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/icon.png">
<link rel="apple-touch-icon" href="/icon.png">`);

const [player, surface] = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
// Split a script into its code and the text of its templates, however deeply
// they nest. Every shader lives in a template, and nothing else long does.
function parts(source) {
    const found = [], open = [];
    let from = 0, inText = false;
    const cut = to => {
        if (to > from) found.push({text: inText, value: source.slice(from, to)});
        from = to;
    };
    for (let i = 0; i < source.length; i++) {
        const c = source[i];
        if (inText) {
            if (c === '\\') i++;
            else if (c === '`') { cut(i); inText = false; open.pop(); }
            else if (c === '$' && source[i + 1] === '{') { cut(i); inText = false; open.push(0); i++; }
        } else if (c === '/' && source[i + 1] === '/') i = source.indexOf('\n', i);
        else if (c === '/' && source[i + 1] === '*') i = source.indexOf('*/', i) + 1;
        else if (c === '"' || c === "'") { while (source[++i] !== c) if (source[i] === '\\') i++; }
        else if (c === '`') { cut(i + 1); inText = true; open.push('`'); }
        else if (c === '{' && open.length) open[open.length - 1]++;
        else if (c === '}' && open.length && --open[open.length - 1] < 0) { open.pop(); cut(i + 1); inText = true; }
    }
    cut(source.length);
    return found;
}
// Drop what a shader does not need, and give its own names short ones. A name
// that JavaScript also uses, a uniform and a varying keep theirs.
function compactShaders(source) {
    const pieces = parts(source).map(p => p.text ? {...p, value: p.value.replace(/\/\/[^\n]*/g, '')
        .replace(/[ \t]*\n\s*/g, '\n').replace(/[ \t]+/g, ' ').replace(/ ?([{}(),;=+*\/<>?:&|-]) ?/g, '$1')} : p);
    const text = pieces.filter(p => p.text).map(p => p.value).join('\n');
    const code = new Set(pieces.filter(p => !p.text).flatMap(p => p.value.match(/[A-Za-z_]\w*/g) ?? []));
    const fixed = new Set([...text.matchAll(/\b(?:uniform|in|out|varying|attribute|struct|#define)\b([^;(){\n]*)/g)]
        .flatMap(m => m[1].match(/[A-Za-z_]\w*/g) ?? []));
    const type = '(?:void|float|int|uint|bool|[iub]?vec[234]|mat[234])', names = new Set();
    for (const [, name] of text.matchAll(new RegExp(`\\b${type} ([A-Za-z_]\\w{2,})\\b`, 'g'))) names.add(name);
    const used = new Set(text.match(/[A-Za-z_]\w*/g)), short = new Map();
    let n = 0;
    for (const name of names) {
        if (code.has(name) || fixed.has(name) || name === 'main' || /^[xyzwrgba]+$/.test(name)
            || new RegExp(`\\.${name}\\b`).test(text)) continue;
        let next;
        do next = 'q' + (n++).toString(36); while (used.has(next) || code.has(next));
        short.set(name, next);
    }
    return pieces.map(p => p.text ? p.value.replace(/[A-Za-z_]\w*/g, w => short.get(w) ?? w) : p.value).join('');
}
const offline = `
if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).catch(() => {});
    }, {once: true});
}`;
const bundle = await transform([compactShaders(player), compactShaders(surface), offline].join('\n'), {...buildOptions, format: 'iife'})
    .then(out => ({code: obscure(out.code, {serialised: true})}));
page = page.replace(/<script>[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/,
    () => '<script>' + bundle.code.trim() + '</script>');

let html = await minify(page, {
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
await rm(new URL('textures/', dist), {recursive: true, force: true});
await mkdir(new URL('textures/', dist), {recursive: true});
// A texture is named after its content, so a browser may keep it for good.
for (const name of await readdir(new URL('textures/', root))) {
    const bytes = await readFile(new URL('textures/' + name, root));
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 10);
    const named = name.replace(/\.(\w+)$/, `.${hash}.$1`);
    if (!html.includes('textures/' + name)) throw new Error('Nothing asks for ' + name);
    html = html.replaceAll('textures/' + name, 'textures/' + named);
    await writeFile(new URL('textures/' + named, dist), bytes);
}
await writeFile(new URL('index.html', dist), html);
await cp(new URL('days/', root), new URL('days/', dist), {recursive: true});
for (const name of ['cover.jpg', 'icon.png']) await copyFile(new URL(name, root), new URL(name, dist));
const worker = await transform(await readFile(new URL('sw.js', root), 'utf8'), buildOptions);
await writeFile(new URL('sw.js', dist), obscure(worker.code));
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
/textures/*
  Cache-Control: public, max-age=31536000, immutable
/cover.jpg
  Cache-Control: public, max-age=86400
/days/*
  Cache-Control: public, max-age=604800
/icon.png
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
