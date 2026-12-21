// The page contains its audio kernel, worklet, and illustration. One cache
// entry is enough for offline playback, and can be replaced as a unit.
const cacheName = 'moonlit-cove-page-v1';
const pageURL = new URL('./', self.registration.scope);
const canSave = response => response.status === 200
    && response.headers.get('content-type')?.startsWith('text/html');

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(cacheName);
        if (!await cache.match(pageURL.href)) {
            const response = await fetch(pageURL.href, {cache: 'no-cache'});
            if (!canSave(response)) throw new Error('Could not save Moonlit Cove for offline use');
            await cache.put(pageURL.href, response);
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

self.addEventListener('fetch', event => {
    const {request} = event;
    if (request.mode !== 'navigate' || request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== pageURL.origin || url.pathname !== pageURL.pathname) return;
    event.respondWith(loadPage(request, ++navigationNumber));
});
