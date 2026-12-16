/* Small companion for keyboard access to the existing click controls.
   Load with defer, after the original scripts. Gallery navigation remains
   owned by the original scripts; this file does not replace their handlers. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  function labelControls() {
    document.querySelectorAll('.drawing-icon, .thumbnail, .painting-container').forEach(function (el) {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      var label = el.dataset.title || (el.id || 'artwork').replace('Drawing', 'Drawing ');
      el.setAttribute('aria-label', 'View ' + label);
    });
  }
  labelControls();
  // Drawings are inserted asynchronously by the original gallery loader.
  if (document.body.dataset.page === 'drawings') {
    var observer = new MutationObserver(labelControls);
    ['TopBar', 'LeftBar', 'RightBar', 'BottomBar'].forEach(function (id) {
      var rail = document.getElementById(id);
      if (rail) observer.observe(rail, { childList: true });
    });
  }
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    var control = event.target.closest('[role="button"]');
    if (!control || control.matches('button, a, input')) return;
    event.preventDefault();
    control.click();
  });
});
