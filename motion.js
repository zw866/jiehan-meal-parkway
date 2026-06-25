/* ============================================================
   杰涵 · Motion (GSAP ScrollTrigger)
   Native scroll — NO inertia hijack. Professional, eased,
   staggered scroll reveals + image scale-ins + counters.
   Degrades safely: if GSAP is absent or reduced-motion is on,
   nothing is hidden and the page is fully visible.
============================================================ */
(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var toArray = gsap.utils.toArray;

  function build() {
    // Failsafe: if the viewport can't be measured (rare headless/embedded
    // contexts), skip all reveals so every element stays fully visible.
    if (!(window.innerHeight > 100)) return;

    // ---- Section headers ----
    toArray('.section-head').forEach(function (el) {
      gsap.from(el, {
        opacity: 0, y: 48, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%' }
      });
    });

    // ---- Intro / text blocks ----
    toArray('.about-paragraph, .about-services, .capability-intro, .trends-intro, .pain-intro, .prospect-intro')
      .forEach(function (el) {
        gsap.from(el, {
          opacity: 0, y: 26, duration: 0.9, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%' }
        });
      });

    // ---- Cards: staggered batch reveal ----
    var cardSel = '.stat-card, .office-item, .tl-item, .prospect-card, .pain-item, .cat-card, ' +
      '.warehouse-card, .factory-card, .cap-card, .opt-card, .quali-card, .report-img, .sys-card, ' +
      '.trend-card, .client-tile, .culture-card, .dept-card, .timeline-item, .ls-stat, ' +
      '.contact-list li, .about-tags .tag';
    var cards = toArray(cardSel);
    gsap.set(cards, { opacity: 0, y: 36 });
    ScrollTrigger.batch(cards, {
      start: 'top 90%',
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, overwrite: true });
      }
    });

    // ---- Image scale-in (clipped zoom, premium) ----
    toArray('.wh-img img, .cap-img img, .factory-img img, .trend-img img, .office-item img, .opt-img img')
      .forEach(function (img) {
        gsap.from(img, {
          scale: 1.18, duration: 1.3, ease: 'power3.out',
          scrollTrigger: { trigger: img.parentElement, start: 'top 90%' }
        });
      });

    // ---- Large feature blocks ----
    toArray('.products-app, .system-app, .ls-map, .contact-form').forEach(function (el) {
      gsap.from(el, {
        opacity: 0, y: 52, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 86%' }
      });
    });

    ScrollTrigger.refresh();
  }

  // Start after the preloader has revealed the page (layout settled)
  function start() {
    build();
    // safety refreshes — images/fonts can shift layout after first paint
    requestAnimationFrame(function () { ScrollTrigger.refresh(); });
  }

  if (document.body.classList.contains('loaded')) {
    start();
  } else {
    var tries = 0;
    var iv = setInterval(function () {
      if (document.body.classList.contains('loaded') || ++tries > 70) { clearInterval(iv); start(); }
    }, 60);
  }
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
