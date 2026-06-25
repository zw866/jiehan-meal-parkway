/* ============================================================
   杰涵 · Premium layer (lean)
   Marquee · magnetic buttons · hero figure count-up · hero reveal.
   (Preloader and custom cursor removed — they read as gimmicky on
   a B2B site. Motion is handled by motion.js / GSAP.)
============================================================ */
(function () {
  'use strict';
  var body = document.body;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(pointer: fine)').matches && matchMedia('(hover: hover)').matches;

  /* ---- Marquee: fill viewport, then duplicate for a seamless -50% loop ---- */
  document.querySelectorAll('.marquee-track').forEach(function (track) {
    var marquee = track.parentElement;
    var base = track.innerHTML;
    var guard = 0;
    while (track.scrollWidth < marquee.offsetWidth && guard < 12) { track.innerHTML += base; guard++; }
    track.innerHTML = track.innerHTML + track.innerHTML;
  });

  /* ---- Magnetic buttons (subtle) ---- */
  if (finePointer && !reduce) {
    document.querySelectorAll('[data-magnetic]').forEach(function (el) {
      var strength = parseFloat(el.getAttribute('data-magnetic')) || 0.3;
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * strength;
        var y = (e.clientY - (r.top + r.height / 2)) * strength;
        el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---- Hero figure count-up ---- */
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    var t0 = null;
    function tick(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / 1600);
      el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---- Reveal hero on load (no preloader) ---- */
  function reveal() {
    body.classList.add('loaded');
    document.querySelectorAll('.hero [data-count]').forEach(animateCount);
  }
  if (document.readyState !== 'loading') reveal();
  else document.addEventListener('DOMContentLoaded', reveal);
})();
