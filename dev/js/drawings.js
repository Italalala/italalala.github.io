/* Miscellaneous drawings: immediate navigation, small lazy thumbnails and
   automatic discovery of consecutively numbered originals using HEAD requests.
   Replace the old drawings.js; existing HTML, CSS and drawingsData.js can stay.
   No loading message or overlay is added. */
(function () {
  'use strict';
  // A startup hint for the verified existing collection, NOT a discovery limit.
  // Upload MiscDrawing_97.jpg, then _98.jpg, etc. No code/count edits are needed.
  var INITIAL_COUNT = 97;
  var ROOT = '/media/miscDrawings/';
  var CACHE_KEY = 'itai:drawings:catalog:v2';
  var HEAD_BATCH = 8, HEAD_CONCURRENCY = 4, HEAD_TIMEOUT = 4000;

  function ready() {
    var main = document.getElementById('MainDrawing');
    var rails = ['TopBar', 'RightBar', 'BottomBar', 'LeftBar'].map(function (id) { return document.getElementById(id); });
    if (!main || rails.some(function (rail) { return !rail; })) return;
    var metadata = typeof drawingsData === 'object' && drawingsData ? drawingsData : {};
    var items = new Map(), ids = [], current = 0, requested = 0, requestNumber = 0;
    var discoveryRunning = false, resizeTimer;
    var counter = document.querySelector('#Counter h1');
    var title = document.getElementById('ArtTitle'), date = document.getElementById('ArtDate');
    var previous = document.getElementById('LeftArrow'), next = document.getElementById('RightArrow');
    function original(id) { return ROOT + 'MiscDrawing_' + id + '.jpg'; }
    function thumbnail(id) { return ROOT + 'thumbnails/MiscDrawing_' + id + '.webp'; }
    function details(id) { return metadata['Drawing' + id] || {}; }
    function accessibleName(id) {
      var info = details(id);
      return 'View drawing ' + id + (info.title ? ': ' + info.title : '') + (info.date ? ' (' + info.date + ')' : '');
    }
    function paint(item, selected) {
      item.button.setAttribute('aria-pressed', String(selected));
      item.button.style.backgroundImage = 'url("' + ROOT + (selected ? 'selectedBlob.png' : 'selectorBlob.png') + '")';
      item.image.style.opacity = selected ? '0.5' : '1';
    }
    function caption(id) {
      var info = details(id);
      if (counter) counter.textContent = String(id);
      if (title) title.textContent = info.title || '';
      if (date) date.textContent = info.date || '';
      main.alt = info.title || (id === 0 ? 'Miscellaneous drawings' : 'Drawing ' + id);
    }
    function loadThumbnail(image) {
      if (image.dataset.loaded) return;
      image.dataset.loaded = 'true';
      image.src = thumbnail(Number(image.dataset.drawingId));
    }
    var observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { loadThumbnail(entry.target); observer.unobserve(entry.target); }
      });
    }, { rootMargin: '96px' }) : null;

    function add(id) {
      if (!Number.isInteger(id) || id < 0 || id > 100000 || items.has(id)) return;
      var button = document.createElement('button'), preview = document.createElement('img');
      button.type = 'button'; button.id = 'Drawing' + id;
      button.className = 'drawing-icon-container clickable';
      button.setAttribute('aria-label', accessibleName(id));
      button.title = details(id).title || 'Drawing ' + id;
      // Neutralize native button decoration while retaining the original blobs.
      Object.assign(button.style, { padding: '0', border: '0', backgroundColor: 'transparent', flexShrink: '0', cursor: 'pointer' });
      // A new class avoids nested button roles from the earlier mobile.js helper.
      preview.className = 'drawing-preview'; preview.alt = '';
      preview.width = 192; preview.height = 192; preview.decoding = 'async';
      preview.dataset.drawingId = String(id);
      Object.assign(preview.style, { display: 'block', width: '100%', height: '100%', objectFit: 'contain' });
      // Transparent placeholder reserves space without an image request.
      preview.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==';
      preview.addEventListener('error', function () {
        if (!preview.dataset.fallback) {
          preview.dataset.fallback = 'true'; preview.src = original(id);
        } else {
          preview.style.visibility = 'hidden';
          button.title = 'Drawing ' + id + ' — image unavailable';
        }
      });
      button.appendChild(preview);
      var item = { button: button, image: preview }; items.set(id, item); paint(item, id === current);
      button.addEventListener('click', function () { select(id); });
      button.addEventListener('pointerenter', function () { preview.style.opacity = '0.5'; });
      button.addEventListener('pointerleave', function () { preview.style.opacity = id === current ? '0.5' : '1'; });
      button.addEventListener('focus', function () { preview.style.opacity = '0.5'; });
      button.addEventListener('blur', function () { preview.style.opacity = id === current ? '0.5' : '1'; });
      if (observer) observer.observe(preview); else loadThumbnail(preview);
    }

    function layout() {
      ids = Array.from(items.keys()).sort(function (a, b) { return a - b; });
      var n = ids.length, aspect = window.innerWidth / Math.max(1, window.innerHeight);
      var top = Math.max(1, Math.min(n, Math.round(((n + 1) / 2) / (1 + 1 / aspect)) - 3));
      var bottom = Math.min(n - top, top + 3);
      var right = Math.ceil((n - top - bottom) / 2), left = n - top - bottom - right;
      var counts = [top, right, bottom, left], cursor = 0;
      var focused = document.activeElement;
      rails.forEach(function (rail, index) {
        var fragment = document.createDocumentFragment();
        for (var i = 0; i < counts[index]; i++) fragment.appendChild(items.get(ids[cursor++]).button);
        rail.replaceChildren(fragment);
      });
      rails.forEach(function (rail, index) {
        var count = counts[index]; if (!count) return;
        var style = getComputedStyle(rail);
        var w = rail.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        var h = rail.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        var size = Math.max(1, Math.floor(index % 2 === 0 ? Math.min(w / count, h) : Math.min(h / count, w)));
        Array.from(rail.children).forEach(function (button) {
          button.style.width = size + 'px'; button.style.height = size + 'px';
        });
      });
      // The existing mobile stylesheet supplies the 60px scrollable-strip sizes.
      if (focused && rails.some(function (rail) { return rail.contains(focused); })) focused.focus({ preventScroll: true });
    }

    function select(id) {
      if (!items.has(id)) return;
      requested = id; var request = ++requestNumber;
      if (id === current && main.complete && main.naturalWidth) return;
      var candidate = new Image(), settled = false;
      var timeout = setTimeout(fail, 15000);
      function fail() {
        if (settled) return; settled = true; clearTimeout(timeout);
        if (request === requestNumber) requested = current;
        // Retain the current artwork and controls; no loading/error overlay.
      }
      candidate.onerror = fail;
      candidate.onload = function () {
        var decoded = candidate.decode ? candidate.decode().catch(function () {}) : Promise.resolve();
        decoded.then(function () {
          if (settled) return; settled = true; clearTimeout(timeout);
          if (request !== requestNumber) return;
          if (items.has(current)) paint(items.get(current), false);
          current = id; main.src = candidate.src; caption(current); paint(items.get(current), true);
        });
      };
      candidate.src = original(id);
    }
    function move(direction) {
      if (!ids.length) return;
      var index = ids.indexOf(requested); if (index < 0) index = ids.indexOf(current);
      select(ids[(index + direction + ids.length) % ids.length]);
    }
    [[previous, -1], [next, 1]].forEach(function (entry) {
      var arrow = entry[0]; if (!arrow) return;
      arrow.setAttribute('role', 'button'); arrow.tabIndex = 0;
      arrow.setAttribute('aria-label', entry[1] < 0 ? 'Previous artwork' : 'Next artwork');
      arrow.addEventListener('click', function () { move(entry[1]); });
      arrow.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); event.stopPropagation(); move(entry[1]);
        }
      });
    });
    document.addEventListener('keydown', function (event) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });

    // Only header bytes are requested. A transient failure is never treated as
    // the end of the collection; retry it, then leave discovery for the next visit.
    async function probe(id) {
      for (var attempt = 0; attempt < 2; attempt++) {
        var controller = new AbortController();
        var timeout = setTimeout(function () { controller.abort(); }, HEAD_TIMEOUT);
        try {
          var response = await fetch(original(id), { method: 'HEAD', cache: 'no-store', signal: controller.signal });
          if (response.status === 404 || response.status === 410) return false;
          if (response.ok && /^image\//i.test(response.headers.get('content-type') || '')) return true;
        } catch (_) { /* Network/timeout: retry without breaking the gallery. */ }
        finally { clearTimeout(timeout); }
      }
      return null;
    }
    async function probeBatch(start) {
      var results = new Array(HEAD_BATCH), cursor = 0;
      await Promise.all(Array.from({ length: HEAD_CONCURRENCY }, async function () {
        while (cursor < HEAD_BATCH) {
          var slot = cursor++; results[slot] = await probe(start + slot);
        }
      }));
      return results;
    }
    function remember() {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(ids)); } catch (_) { /* Private/storage-disabled browsing still works. */ }
    }
    async function discover() {
      if (discoveryRunning) return; discoveryRunning = true;
      try {
        var start = 0; while (items.has(start)) start++;
        while (start <= 100000) {
          var results = await probeBatch(start), changed = false, stop = false;
          for (var i = 0; i < results.length; i++) {
            if (results[i] !== true) { stop = true; break; }
            if (!items.has(start + i)) { add(start + i); changed = true; }
          }
          if (changed) { layout(); remember(); }
          if (stop) break;
          start += HEAD_BATCH;
        }
      } finally { discoveryRunning = false; }
    }

    for (var id = 0; id < INITIAL_COUNT; id++) add(id);
    Object.keys(metadata).forEach(function (key) {
      if (/^Drawing\d+$/.test(key)) add(Number(key.slice(7)));
    });
    try {
      var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
      if (Array.isArray(cached)) cached.slice(0, 10000).forEach(add);
    } catch (_) { /* Ignore invalid or unavailable stored hints. */ }
    layout(); caption(current);
    window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });
    window.addEventListener('online', discover);
    discover();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
