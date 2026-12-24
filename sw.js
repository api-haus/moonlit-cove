// The page contains its audio kernel, worklet, and illustration. One cache
// entry is enough for offline playback, and can be replaced as a unit. The
// textures follow it, each named after its content.
const cacheName = 'moonlit-cove-page-v1';
const textureCache = 'moonlit-cove-textures-v1';
const pageURL = new URL('./', self.registration.scope);
const canSave = response => response.status === 200
    && response.headers.get('content-type')?.startsWith('text/html');

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(cacheName);
        if (!await cache.match(pageURL.href)) {
            const response = await fetch(pageURL.href, {cache: 'no-cache'});
            if (!canSave(response)) throw new Error('Could not save Moonlit Cove for offline use');
            const page = await response.clone().text();
            await cache.put(pageURL.href, response);
            // The first visit fetched these before there was a worker to keep them.
            for (const path of new Set(page.match(/textures\/[\w.-]+\.avif/g))) {
                await loadTexture(new Request(new URL(path, pageURL))).catch(() => {});
            }
        }
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

let navigationNumber = 0;
let savedNavigation = 0;
let pendingSave = Promise.resolve();

function savePage(response, number) {
    const copy = response.clone();
    // Multiple tabs can refresh together. A slow older response must not
    // overwrite a newer successful navigation in the offline cache.
    pendingSave = pendingSave.then(async () => {
        if (number < savedNavigation) return;
        const cache = await caches.open(cacheName);
        await cache.put(pageURL.href, copy);
        savedNavigation = number;
    }).catch(() => {
        // Storage pressure must not prevent a fresh page from being used.
    });
    return pendingSave;
}

async function loadPage(request, number) {
    let response;
    try {
        response = await fetch(request, {cache: 'no-cache'});
    } catch {
        // Fall back on transport failure or a server error.
    }
    if (response && response.status < 500) {
        if (canSave(response)) await savePage(response, number);
        return response;
    }
    const saved = await caches.match(pageURL.href, {cacheName}).catch(() => undefined);
    return saved ?? response ?? Response.error();
}

async function loadTexture(request) {
    const cache = await caches.open(textureCache);
    const saved = await cache.match(request);
    if (saved) return saved;
    const response = await fetch(request);
    if (response.status === 200) {
        await cache.put(request, response.clone()).catch(() => {});
        // An older edition of the same picture has no more use.
        const stem = request.url.replace(/\.\w+\.avif$/, '.');
        for (const old of await cache.keys()) {
            if (old.url !== request.url && old.url.startsWith(stem)) await cache.delete(old);
        }
    }
    return response;
}

self.addEventListener('fetch', event => {
    const {request} = event;
    if (request.method === 'GET' && request.url.startsWith(pageURL.href + 'textures/')) {
        event.respondWith(loadTexture(request));
        return;
    }
    if (request.mode !== 'navigate' || request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== pageURL.origin || url.pathname !== pageURL.pathname) return;
    event.respondWith(loadPage(request, ++navigationNumber));
});
