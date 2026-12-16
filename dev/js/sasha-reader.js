/* Sasha reader: load on demand, preserve the current page on failure,
   ignore stale responses, and support an accessible native dialog. */
(function () {
  'use strict';
  var total = 36, current = 0, requested = 0, ticket = 0, failedPage = 0;
  var image = document.getElementById('book-page');
  if (!image) return;
  var sheet = document.getElementById('reader-sheet');
  var status = document.getElementById('reader-status');
  var retry = document.getElementById('retry-page');
  var count = document.getElementById('page-count');
  var previous = document.getElementById('previous-page');
  var next = document.getElementById('next-page');
  var dialog = document.getElementById('book-dialog');
  var large = document.getElementById('large-page');
  var dialogCount = document.getElementById('dialog-count');
  var dialogStatus = document.getElementById('dialog-status');
  var dialogPrevious = document.getElementById('dialog-previous');
  var dialogNext = document.getElementById('dialog-next');
  var zoom = document.getElementById('zoom-page');
  var canvas = document.getElementById('dialog-canvas');
  var oldOverflow = '';
  var mobileView = window.matchMedia('(max-width: 700px)');
  function url(page) { return '/media/sasha/SashaWeb-' + page + '.jpg'; }
  function label(page) {
    return 'Page ' + (page + 1) + ' of ' + total;
  }
  function message(text) { status.textContent = text; dialogStatus.textContent = text; }
  function controls() {
    previous.disabled = dialogPrevious.disabled = requested === 0;
    next.disabled = dialogNext.disabled = requested === total - 1;
  }
  function resetZoom() {
    canvas.classList.remove('is-zoomed'); zoom.setAttribute('aria-pressed', 'false'); zoom.textContent = 'Zoom in';
    canvas.scrollLeft = 0; canvas.scrollTop = 0;
  }
  function syncDialog() {
    large.src = image.src; large.alt = image.alt; dialogCount.textContent = label(current); resetZoom();
  }
  function warmNeighbors(page) {
    [page - 1, page + 1].forEach(function (neighbor) {
      if (neighbor >= 0 && neighbor < total) { var warm = new Image(); warm.src = url(neighbor); }
    });
  }
  function show(page) {
    page = Math.max(0, Math.min(total - 1, page));
    requested = page; var request = ++ticket;
    controls(); retry.hidden = true; sheet.setAttribute('aria-busy', 'true');
    message('Opening ' + label(page).toLowerCase() + '…');
    var candidate = new Image(), settled = false;
    var timeout = setTimeout(fail, 15000);
    function fail() {
      if (settled) return; settled = true; clearTimeout(timeout);
      if (request !== ticket) return;
      failedPage = page; requested = current; controls(); sheet.setAttribute('aria-busy', 'false');
      message('This page could not load. Please try again.'); retry.hidden = false;
    }
    candidate.onerror = fail;
    candidate.onload = function () {
      var decoded = candidate.decode ? candidate.decode().catch(function () {}) : Promise.resolve();
      decoded.then(function () {
        if (settled) return; settled = true; clearTimeout(timeout);
        if (request !== ticket) return;
        current = page; image.src = candidate.src;
        image.alt = 'Sasha and the City of Whispers — ' + label(current);
        count.textContent = label(current); sheet.setAttribute('aria-busy', 'false');
        message(''); if (dialog.open) syncDialog(); warmNeighbors(current);
      });
    };
    candidate.src = url(page);
  }
  previous.addEventListener('click', function () { show(requested - 1); });
  next.addEventListener('click', function () { show(requested + 1); });
  dialogPrevious.addEventListener('click', function () { show(requested - 1); });
  dialogNext.addEventListener('click', function () { show(requested + 1); });
  retry.addEventListener('click', function () { show(failedPage); });
  document.getElementById('enlarge-page').addEventListener('click', function () {
    if (mobileView.matches) return;
    if (typeof dialog.showModal !== 'function') { window.open(image.src, '_blank', 'noopener'); return; }
    syncDialog(); oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; dialog.showModal();
  });
  document.getElementById('close-reader').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('close', function () { document.body.style.overflow = oldOverflow; resetZoom(); });
  // Release the modal and scroll lock when a desktop window becomes mobile-sized.
  mobileView.addEventListener('change', function () {
    if (mobileView.matches && dialog.open) dialog.close();
  });
  zoom.addEventListener('click', function () {
    var active = canvas.classList.toggle('is-zoomed');
    zoom.setAttribute('aria-pressed', String(active)); zoom.textContent = active ? 'Fit page' : 'Zoom in';
  });
  document.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (!dialog.open && !event.target.closest('#read-book')) return;
    if (event.key === 'ArrowRight' && requested < total - 1) { event.preventDefault(); show(requested + 1); }
    if (event.key === 'ArrowLeft' && requested > 0) { event.preventDefault(); show(requested - 1); }
  });
  document.getElementById('reader-controls').hidden = false;
  show(0);
})();
