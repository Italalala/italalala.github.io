/* Replacement homepage.js. Works with the original and mobile-update HTML.
   Each menu pair owns its state; touch, hover and keyboard use the same pair. */
(function () {
  'use strict';
  function ready() {
    var menu = document.getElementById('Menu');
    var pairs = [], navigating = false, navigationTimer, generation = 0;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function preload(src) {
      return new Promise(function (resolve) {
        var image = new Image();
        image.onload = function () {
          if (image.decode) image.decode().catch(function () {}).then(resolve);
          else resolve();
        };
        image.onerror = resolve;
        image.src = src;
      });
    }
    function paint(pair, on) {
      pair.icon.src = on ? pair.iconOn : pair.iconOff;
      pair.label.src = on ? pair.labelOn : pair.labelOff;
    }
    if (menu) {
      menu.querySelectorAll('.menuIcon').forEach(function (icon) {
        var label = document.getElementById(icon.id.replace(/Icon$/, 'Label'));
        if (!label) return;
        var pair = { icon: icon, label: label,
          iconOff: icon.getAttribute('src'), labelOff: label.getAttribute('src') };
        pair.iconOn = pair.iconOff.replace(/\.png$/i, '2.png');
        pair.labelOn = pair.labelOff.replace(/\.png$/i, '-Highlit.png');
        pair.loaded = Promise.all([preload(pair.iconOn), preload(pair.labelOn)]);
        pairs.push(pair);
        [icon.closest('a'), label.closest('a')].forEach(function (link) {
          if (!link) return;
          link.addEventListener('pointerenter', function (event) {
            if (!navigating && finePointer.matches && event.pointerType === 'mouse') paint(pair, true);
          });
          link.addEventListener('pointerleave', function () {
            if (!navigating && document.activeElement !== link) paint(pair, false);
          });
          link.addEventListener('focus', function () { if (!navigating) paint(pair, true); });
          link.addEventListener('blur', function () { if (!navigating) paint(pair, false); });
          link.addEventListener('click', function (event) {
            // Preserve new tabs, downloads, browser shortcuts, and other targets.
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
                event.shiftKey || event.altKey || link.hasAttribute('download') ||
                (link.target && link.target !== '_self')) return;
            var destination = link.href;
            if (!destination) return;
            event.preventDefault();
            if (navigating) return;
            navigating = true;
            var token = ++generation;
            pairs.forEach(function (other) { paint(other, other === pair); });
            // On a cold connection, briefly wait for alternate artwork. A failed
            // image can never trap navigation. Cached artwork proceeds immediately.
            Promise.race([pair.loaded, new Promise(function (resolve) { setTimeout(resolve, 600); })])
              .then(function () {
                if (token !== generation) return;
                navigationTimer = setTimeout(function () {
                  if (token === generation) window.location.assign(destination);
                }, reducedMotion.matches ? 0 : 250);
              });
          });
        });
      });
      window.addEventListener('pageshow', function (event) {
        if (!event.persisted) return;
        generation++; navigating = false; clearTimeout(navigationTimer);
        pairs.forEach(function (pair) { paint(pair, false); });
      });
    }

    // Preserve the homepage's animation viewer and changing collage portrait.
    var overlay = document.getElementById('LoveWinsBackground');
    var canvas = document.getElementById('LoveWinsContainer');
    var heart = document.getElementById('Heart');
    var close = document.getElementById('CloseGif');
    var next = document.getElementById('NextGif');
    var gifs = ['/media/homepage/DonQuixoteStreetFighterOptimized.gif',
      '/media/homepage/BirdBomb.gif', '/media/homepage/smokeGif.gif'];
    var gif = 0;
    if (heart && overlay && canvas && close && next) {
      heart.addEventListener('click', function () { overlay.style.display = 'block'; });
      close.addEventListener('click', function () {
        gif = 0; overlay.style.display = 'none'; canvas.style.backgroundImage = 'url("' + gifs[0] + '")';
      });
      next.addEventListener('click', function () {
        gif = (gif + 1) % gifs.length; canvas.style.backgroundImage = 'url("' + gifs[gif] + '")';
      });
    }
    var avatar = document.getElementById('Avatar');
    if (avatar) {
      var previous = Number((avatar.src.match(/Avatar_(\d+)/) || [0, 1])[1]);
      (function schedule() {
        setTimeout(function () {
          if (!document.hidden && !reducedMotion.matches) {
            var number;
            do { number = 1 + Math.floor(Math.random() * 26); } while (number === previous);
            previous = number; avatar.src = '/media/homepage/Avatar/Avatar_' + number + '.png';
          }
          schedule();
        }, 1000 + Math.random() * 7000);
      })();
    }
    document.querySelectorAll('.hover-grow').forEach(function (element) {
      var originalWidth;
      element.addEventListener('pointerenter', function (event) {
        if (!finePointer.matches || event.pointerType !== 'mouse') return;
        originalWidth = element.style.width;
        element.style.width = (element.getBoundingClientRect().width * 1.2) + 'px';
      });
      element.addEventListener('pointerleave', function () {
        if (originalWidth !== undefined) element.style.width = originalWidth;
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
