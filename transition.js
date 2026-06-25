/* ============================================================
   杰涵·餐料百汇 — Premium Page Transition (vanilla, zero-config)

   Include on any page:
     <link rel="stylesheet" href="transition.css">
     <script src="transition.js"></script>

   What it does:
   - Builds its own overlay DOM on load (no required markup).
   - Auto-plays a REVEAL on initial load (curtain starts covering,
     wipes away) so there is never a white flash handing off from
     the previous page's COVER.
   - Intercepts clicks on internal same-site .html links, plays a
     COVER wipe, then navigates after the curtain finishes.
   - Skips: hash/anchor links, external links, target=_blank,
     download links, modified clicks, and prefers-reduced-motion.
   ============================================================ */
(function () {
  "use strict";

  // Guard against double-inclusion.
  if (window.__jhTransition) return;

  var DOC = document;
  var LOGO_SRC = "images/logos/logo-jiehan.png";
  var COVER_MS = 720;   // keep in sync with --jh-tr-dur in transition.css
  var SAFETY_MS = 1200; // hard fallback so navigation can never hang

  var prefersReducedMotion = (function () {
    try {
      return window.matchMedia &&
             window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) { return false; }
  })();

  /* ---------- Overlay construction ---------- */

  var overlay, panel, mark;

  function buildOverlay() {
    overlay = DOC.createElement("div");
    overlay.className = "jh-transition";
    overlay.setAttribute("aria-hidden", "true");

    panel = DOC.createElement("div");
    panel.className = "jh-transition__panel";

    var seam = DOC.createElement("i");
    seam.className = "jh-transition__seam";
    panel.appendChild(seam);

    mark = DOC.createElement("div");
    mark.className = "jh-transition__mark";

    var img = DOC.createElement("img");
    img.className = "jh-transition__logo";
    img.src = LOGO_SRC;
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    // If the logo path is wrong on some page, fail silently (no broken icon).
    img.addEventListener("error", function () {
      img.style.display = "none";
    });
    mark.appendChild(img);

    var word = DOC.createElement("span");
    word.className = "jh-transition__word";
    word.textContent = "JIE HAN · MEAL PARKWAY";
    mark.appendChild(word);

    panel.appendChild(mark);
    overlay.appendChild(panel);

    var parent = DOC.body || DOC.documentElement;
    parent.appendChild(overlay);
  }

  /* ---------- Animation helpers ---------- */

  function clearPhase() {
    overlay.classList.remove("is-covering", "is-revealing", "is-active");
  }

  // Play the entrance reveal: curtain covers, then wipes upward away.
  function playReveal() {
    if (prefersReducedMotion) {
      overlay.setAttribute("hidden", "");
      return;
    }
    clearPhase();
    // Force a reflow so the animation restarts cleanly.
    void overlay.offsetWidth;
    overlay.classList.add("is-revealing", "is-active");

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      clearPhase();
      // Park the panel below-screen again, ready for a future cover.
      overlay.setAttribute("hidden", "");
    }
    panel.addEventListener("animationend", finish, { once: true });
    window.setTimeout(finish, COVER_MS + 200);
  }

  // Play the exit cover, then run `after()` once the screen is covered.
  var navigating = false;
  function playCover(after) {
    if (navigating) return;
    navigating = true;

    overlay.removeAttribute("hidden");
    clearPhase();
    void overlay.offsetWidth;
    overlay.classList.add("is-covering", "is-active");

    var done = false;
    function go() {
      if (done) return;
      done = true;
      after();
    }
    panel.addEventListener("animationend", go, { once: true });
    // Hard fallback in case animationend never fires.
    window.setTimeout(go, SAFETY_MS);
  }

  /* ---------- Link interception ---------- */

  function shouldIntercept(anchor, event) {
    // Modified clicks (new tab/window, middle-click) -> let browser handle.
    if (event.defaultPrevented) return false;
    if (event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;

    if (!anchor) return false;
    if (anchor.hasAttribute("download")) return false;

    var target = anchor.getAttribute("target");
    if (target && target.toLowerCase() !== "_self") return false;

    // Explicit opt-out hook.
    if (anchor.hasAttribute("data-no-transition")) return false;

    var rawHref = anchor.getAttribute("href");
    if (!rawHref) return false;
    rawHref = rawHref.trim();
    if (!rawHref) return false;

    // Pure hash / same-page anchors.
    if (rawHref.charAt(0) === "#") return false;

    // Non-navigational schemes.
    var lower = rawHref.toLowerCase();
    if (lower.indexOf("javascript:") === 0) return false;
    if (lower.indexOf("mailto:") === 0) return false;
    if (lower.indexOf("tel:") === 0) return false;

    // Resolve against current location to compare origin & path.
    var url;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch (e) {
      return false;
    }

    // Same-origin only.
    if (url.origin !== window.location.origin) return false;

    // Must point at an .html document (real page navigation).
    var path = url.pathname.toLowerCase();
    if (!/\.html?$/.test(path)) return false;

    // Same path + only a hash change -> not a page navigation.
    if (url.pathname === window.location.pathname &&
        url.search === window.location.search &&
        url.hash && url.hash !== window.location.hash) {
      return false;
    }
    // Identical URL -> nothing to transition to.
    if (url.href === window.location.href) return false;

    return url.href;
  }

  function onClick(event) {
    // Find the nearest anchor ancestor.
    var node = event.target;
    while (node && node !== DOC && node.nodeName !== "A") {
      node = node.parentNode;
    }
    if (!node || node.nodeName !== "A") return;

    var dest = shouldIntercept(node, event);
    if (!dest) return;

    if (prefersReducedMotion) {
      // Navigate normally; no animation.
      return;
    }

    event.preventDefault();
    playCover(function () {
      window.location.href = dest;
    });
  }

  /* ---------- Init ---------- */

  function init() {
    buildOverlay();
    // Bind once on document; works for links added later too.
    DOC.addEventListener("click", onClick, false);
    // Defer reveal one frame so initial styles/layout settle.
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(playReveal);
      });
    } else {
      playReveal();
    }
  }

  // pageshow handles back/forward cache restores: a page restored
  // from bfcache won't re-run DOMContentLoaded, so replay the reveal
  // (and reset the navigating lock) to avoid a stuck/blank overlay.
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && overlay) {
      navigating = false;
      playReveal();
    }
  });

  if (DOC.readyState === "loading") {
    DOC.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  // Public handle (mostly for debugging / external control).
  window.__jhTransition = {
    cover: function (cb) { playCover(cb || function () {}); },
    reveal: playReveal,
    get overlay() { return overlay; }
  };
})();
