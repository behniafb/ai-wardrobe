/* Disposable local thumbnails and incremental image collections. Originals stay in v1 state. */
(function (root) {
  'use strict';
  const BATCH = 8, MAX_URLS = 32, MAX_CACHE = 128;
  const assets = new Map(), sources = new Map(), collections = new Map(), byKey = new Map(), counts = new Map();
  const observed = new Set(), waiting = [];
  let serial = 0, active = 0, maximumActive = 0, clock = 0, dbPromise, cacheDisabled = false;
  let scrollVersion = 0, lastScroll = root.scrollY || 0, frame = false;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function assetFor(src) {
    if (typeof src !== 'string') return null;
    let asset = sources.get(src);
    if (asset) return asset;
    if (!root.WardrobeCore.safeImage(src)) return null;
    asset = {id: 'photo-' + (++serial), src, users: new Set(), touched: ++clock, url: null, promise: null};
    sources.set(src, asset); assets.set(asset.id, asset);
    return asset;
  }

  function markup(src, label, placeholderHTML = '', personal = false) {
    const asset = assetFor(src);
    return `<div class="photo${personal ? ' personal' : ''}${asset ? '' : ' placeholder'}">${asset ? `<img data-photo="${asset.id}" alt="${escape(label || 'Clothing photo')}" loading="lazy" decoding="async">` : placeholderHTML}</div>`;
  }
  function source(img) { return assets.get(img?.dataset?.photo)?.src || img?.getAttribute('src') || ''; }

  function openCache() {
    if (cacheDisabled) return Promise.resolve(null);
    if (!dbPromise) dbPromise = new Promise(resolve => {
      try {
        const request = indexedDB.open('ai-wardrobe-thumbnails-v1', 1);
        request.onupgradeneeded = () => {
          const store = request.result.createObjectStore('thumbnails', {keyPath: 'key'});
          store.createIndex('used', 'used');
        };
        request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
        request.onerror = request.onblocked = () => { cacheDisabled = true; resolve(null); };
      } catch { cacheDisabled = true; resolve(null); }
    });
    return dbPromise;
  }
  async function cacheRead(key) {
    const db = await openCache();
    if (!db || !key) return null;
    return new Promise(resolve => {
      try {
        const request = db.transaction('thumbnails').objectStore('thumbnails').get(key);
        request.onsuccess = () => {
          const blob = request.result?.blob;
          resolve(blob instanceof Blob && blob.size < 300000 && ['image/webp','image/png'].includes(blob.type) ? blob : null);
        };
        request.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  async function cacheWrite(key, blob) {
    if (!key || blob.size >= 300000) return;
    const db = await openCache();
    if (!db) return;
    try {
      const tr = db.transaction('thumbnails', 'readwrite'), store = tr.objectStore('thumbnails');
      store.put({key, blob, used: Date.now()});
      const count = store.count();
      count.onsuccess = () => {
        let remove = count.result - MAX_CACHE;
        if (remove > 0) {
          const cursor = store.index('used').openCursor();
          cursor.onsuccess = () => { if (remove > 0 && cursor.result) { cursor.result.delete(); remove--; cursor.result.continue(); } };
        }
      };
      tr.onerror = tr.onabort = () => { cacheDisabled = true; };
    } catch { cacheDisabled = true; }
  }
  async function cacheKey(asset) {
    if (asset.hash !== undefined) return asset.hash;
    if (!root.crypto?.subtle) return (asset.hash = null);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(asset.src));
    return (asset.hash = 'webp-320-v1-' + Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join(''));
  }
  function dataBlob(src) {
    const comma = src.indexOf(','), type = src.slice(5, src.indexOf(';'));
    const bytes = atob(src.slice(comma + 1)), array = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i);
    return new Blob([array], {type});
  }
  async function thumbnail(asset) {
    const key = await cacheKey(asset), cached = await cacheRead(key);
    if (cached) return cached;
    const blob = dataBlob(asset.src);
    let image, temporary;
    try {
      if (root.createImageBitmap) image = await createImageBitmap(blob);
      else image = await new Promise((resolve, reject) => {
        const img = new Image(); temporary = URL.createObjectURL(blob);
        img.onload = () => resolve(img); img.onerror = () => reject(Error('Photo unavailable')); img.src = temporary;
      });
      const width = image.width || image.naturalWidth, height = image.height || image.naturalHeight;
      const scale = Math.min(1, 320 / Math.max(width, height)), canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(Error('Thumbnail unavailable')), 'image/webp', .8));
      void cacheWrite(key, result);
      return result;
    } finally { image?.close?.(); if (temporary) URL.revokeObjectURL(temporary); }
  }
  function trimURLs() {
    const urls = [...assets.values()].filter(a => a.url).sort((a, b) => a.touched - b.touched);
    let remove = urls.length - MAX_URLS;
    for (const asset of urls) if (remove > 0 && !asset.users.size) { URL.revokeObjectURL(asset.url); asset.url = null; remove--; }
  }
  function pump() {
    while (active < 2 && waiting.length) {
      const {asset, resolve, reject} = waiting.shift();
      active++; maximumActive = Math.max(active, maximumActive);
      thumbnail(asset).then(resolve, reject).finally(() => { active--; pump(); });
    }
  }
  async function show(asset, img) {
    asset.users.add(img); asset.touched = ++clock;
    if (!asset.url) {
      if (!asset.promise) {
        asset.promise = new Promise((resolve, reject) => { waiting.push({asset, resolve, reject}); pump(); })
          .then(blob => { asset.url = URL.createObjectURL(blob); trimURLs(); return asset.url; })
          .finally(() => { asset.promise = null; });
      }
      try { await asset.promise; }
      catch { if (img.isConnected) img.alt = 'Photo preview unavailable; open to view original'; return; }
    }
    if (img.isConnected && asset.users.has(img) && asset.url) img.src = asset.url;
  }
  function hide(img) {
    const asset = assets.get(img.dataset.photo);
    if (asset) asset.users.delete(img);
    img.removeAttribute('src');
    trimURLs();
  }
  const imageObserver = root.IntersectionObserver ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const asset = assets.get(entry.target.dataset.photo);
      if (!asset) continue;
      if (entry.isIntersecting) void show(asset, entry.target); else hide(entry.target);
    }
  }, {rootMargin: '350px 0px'}) : null;

  function collection(key, records, renderRow) {
    const old = byKey.get(key);
    if (old) collections.delete(old.id);
    const entry = {id: 'collection-' + (++serial), key, records, renderRow, count: Math.min(counts.get(key) || BATCH, records.length), scroll: scrollVersion};
    collections.set(entry.id, entry); byKey.set(key, entry);
    const html = records.slice(0, entry.count).map(renderRow).join('') + (records.length > entry.count ? `<div class="image-more" data-collection="${entry.id}" style="grid-column:1/-1"><button type="button" class="secondary wide" data-image-more="${entry.id}">Load more (${entry.count} of ${records.length})</button></div>` : '');
    if (records.length <= entry.count) { collections.delete(entry.id); byKey.delete(key); }
    return html;
  }
  function append(entry) {
    const sentinel = entry.sentinel;
    if (!sentinel?.isConnected || entry.count >= entry.records.length) return;
    const parent = sentinel.parentElement;
    const end = Math.min(entry.count + BATCH, entry.records.length);
    sentinel.insertAdjacentHTML('beforebegin', entry.records.slice(entry.count, end).map(entry.renderRow).join(''));
    entry.count = end;
    counts.delete(entry.key); counts.set(entry.key, end);
    if (counts.size > 64) counts.delete(counts.keys().next().value);
    if (entry.count >= entry.records.length) sentinel.remove();
    else sentinel.querySelector('button').textContent = `Load more (${entry.count} of ${entry.records.length})`;
    mount(parent);
    document.dispatchEvent(new CustomEvent('wardrobe-collection-append', {detail: {scope: parent}}));
  }
  function checkCollections() {
    frame = false;
    for (const entry of collections.values()) {
      const sentinel = entry.sentinel;
      if (!sentinel?.isConnected || scrollVersion <= entry.scroll) continue;
      const bounds = sentinel.getBoundingClientRect();
      if (bounds.top < innerHeight + 180 && bounds.bottom >= 0) append(entry);
    }
  }
  root.addEventListener('scroll', () => {
    if (root.scrollY !== lastScroll) { scrollVersion++; lastScroll = root.scrollY; }
    if (!frame) { frame = true; requestAnimationFrame(checkCollections); }
  }, {passive: true});
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-image-more]');
    if (button) { event.preventDefault(); const entry = collections.get(button.dataset.imageMore); if (entry) append(entry); }
  });
  function mount(scope = document) {
    for (const img of observed) if (!img.isConnected) { imageObserver?.unobserve(img); hide(img); observed.delete(img); }
    scope.querySelectorAll('img[data-photo]').forEach(img => {
      if (observed.has(img)) return;
      observed.add(img);
      const asset = assets.get(img.dataset.photo);
      if (!asset) return;
      if (imageObserver) imageObserver.observe(img); else void show(asset, img);
    });
    scope.querySelectorAll('[data-collection]').forEach(sentinel => {
      const entry = collections.get(sentinel.dataset.collection);
      if (entry) entry.sentinel = sentinel;
    });
    const live = new Set([...document.querySelectorAll('img[data-photo]')].map(img => img.dataset.photo));
    for (const [id, asset] of assets) {
      for (const img of asset.users) if (!img.isConnected) asset.users.delete(img);
      if (!live.has(id) && !asset.promise) {
        if (asset.url) URL.revokeObjectURL(asset.url);
        assets.delete(id); sources.delete(asset.src);
      }
    }
    for (const [id, entry] of collections) if (entry.sentinel && !entry.sentinel.isConnected) { collections.delete(id); if (byKey.get(entry.key) === entry) byKey.delete(entry.key); }
  }
  root.WardrobeImages = {markup, mount, source, collection, reset: key => counts.delete(key), stats: () => ({assets: assets.size, urls: [...assets.values()].filter(a => a.url).length, active, maximumActive})};
})(globalThis);
