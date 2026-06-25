/* ============================================================
   杰涵 · 餐料百汇  —  Hero WebGL background
   ------------------------------------------------------------
   A calm, premium "studio" backdrop: a few large, slowly
   drifting soft-glossy forms rendered with a warm procedural
   matcap + fresnel rim, over a transparent canvas so the cream
   page (#F3EEE6) shows through. Sparse warm motes add depth.

   Self-contained vanilla JS. Requires window.THREE (vendored).
   Renders into <canvas id="hero-canvas">. Degrades gracefully:
   no canvas / no WebGL / prefers-reduced-motion  ->  does nothing.
============================================================ */
(function () {
  'use strict';

  // ---- Graceful guards -------------------------------------------------
  if (typeof window === 'undefined') return;

  function init() {
    var THREE = window.THREE;
    if (!THREE) return;

    var canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    // Respect reduced-motion: stay completely transparent & idle.
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (rm && rm.matches) return;

    // WebGL capability probe.
    try {
      var test = document.createElement('canvas');
      var ok = !!(window.WebGLRenderingContext &&
        (test.getContext('webgl') || test.getContext('experimental-webgl')));
      if (!ok) return;
    } catch (e) { return; }

    // ---- Renderer ------------------------------------------------------
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        alpha: true,            // transparent — cream page shows through
        antialias: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance'
      });
    } catch (e) { return; }

    renderer.setClearColor(0x000000, 0);          // clear alpha 0
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

    var DPR_CAP = 1.5;
    function pixelRatio() { return Math.min(window.devicePixelRatio || 1, DPR_CAP); }
    renderer.setPixelRatio(pixelRatio());

    // ---- Scene & camera ------------------------------------------------
    var scene = new THREE.Scene();

    var host = canvas.parentElement || document.body;
    function size() {
      var r = host.getBoundingClientRect();
      return {
        w: Math.max(1, Math.round(r.width)),
        h: Math.max(1, Math.round(r.height || window.innerHeight))
      };
    }
    var s0 = size();

    var camera = new THREE.PerspectiveCamera(34, s0.w / s0.h, 0.1, 100);
    camera.position.set(0, 0, 9);

    // ---- Brand palette -------------------------------------------------
    var C_DARK  = new THREE.Color(0xE55A0A); // warm dark
    var C_BASE  = new THREE.Color(0xFF6B1A); // brand orange
    var C_LIGHT = new THREE.Color(0xFF8C42); // light
    var C_TINT  = new THREE.Color(0xFFE0C4); // tint
    var C_CREAM = new THREE.Color(0xF7F1E8); // near-page highlight

    // ---- Procedural matcap ---------------------------------------------
    // A soft "studio sphere" lit from upper-left, warm amber body with a
    // pale cream highlight and a deeper amber terminator. Generated once
    // into a small canvas texture — no external asset, looks glossy &
    // sits beautifully on a light background.
    function makeMatcap(body, hi, shadow) {
      var S = 256;
      var c = document.createElement('canvas');
      c.width = c.height = S;
      var ctx = c.getContext('2d');

      // base body fill
      ctx.fillStyle = '#' + body.getHexString();
      ctx.fillRect(0, 0, S, S);

      // ambient occlusion toward the rim (darker amber edge)
      var rim = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.20, S * 0.5, S * 0.5, S * 0.52);
      rim.addColorStop(0.0, 'rgba(0,0,0,0)');
      rim.addColorStop(0.78, 'rgba(0,0,0,0)');
      rim.addColorStop(1.0, 'rgba(' + rgb(shadow) + ',0.62)');
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, S, S);

      // soft terminator shadow lower-right
      var term = ctx.createRadialGradient(S * 0.74, S * 0.78, S * 0.05, S * 0.74, S * 0.78, S * 0.62);
      term.addColorStop(0.0, 'rgba(' + rgb(shadow) + ',0.45)');
      term.addColorStop(1.0, 'rgba(' + rgb(shadow) + ',0)');
      ctx.fillStyle = term;
      ctx.fillRect(0, 0, S, S);

      // broad warm highlight upper-left
      var glow = ctx.createRadialGradient(S * 0.36, S * 0.32, S * 0.02, S * 0.40, S * 0.36, S * 0.46);
      glow.addColorStop(0.0, 'rgba(' + rgb(hi) + ',0.95)');
      glow.addColorStop(0.5, 'rgba(' + rgb(hi) + ',0.28)');
      glow.addColorStop(1.0, 'rgba(' + rgb(hi) + ',0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, S, S);

      // tight specular hotspot
      var spec = ctx.createRadialGradient(S * 0.34, S * 0.29, 0, S * 0.34, S * 0.29, S * 0.13);
      spec.addColorStop(0.0, 'rgba(255,250,243,0.95)');
      spec.addColorStop(1.0, 'rgba(255,250,243,0)');
      ctx.fillStyle = spec;
      ctx.fillRect(0, 0, S, S);

      var tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      return tex;
    }
    function rgb(col) {
      return Math.round(col.r * 255) + ',' + Math.round(col.g * 255) + ',' + Math.round(col.b * 255);
    }

    // Body leans to the lighter end of the warm ramp so forms feel like
    // soft studio porcelain (not a heavy solid ball) on the cream page.
    var matcapWarm = makeMatcap(new THREE.Color(0xFF7A28), C_CREAM, C_DARK);
    var matcapTint = makeMatcap(new THREE.Color(0xFFA868), new THREE.Color(0xFFFDF8), new THREE.Color(0xE07016));

    // ---- Forms ---------------------------------------------------------
    // A small, intentional composition: one large hero form, one mid form,
    // one slim ring. Smooth high-subdivision geometry for clean silhouettes.
    var forms = [];

    function addForm(geo, matcap, opts) {
      var mat = new THREE.MeshMatcapMaterial({
        matcap: matcap,
        transparent: true,
        opacity: opts.opacity != null ? opts.opacity : 1
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(opts.x, opts.y, opts.z);
      mesh.rotation.set(opts.rx || 0, opts.ry || 0, opts.rz || 0);
      var sc = opts.scale || 1;
      mesh.scale.set(sc, sc, sc);
      mesh.userData = {
        spin: opts.spin || new THREE.Vector3(0, 0, 0),
        floatAmp: opts.floatAmp != null ? opts.floatAmp : 0.18,
        floatSpeed: opts.floatSpeed != null ? opts.floatSpeed : 0.5,
        phase: opts.phase || 0,
        baseY: opts.y,
        parallax: opts.parallax != null ? opts.parallax : 0.6
      };
      scene.add(mesh);
      forms.push(mesh);
      return mesh;
    }

    // Hero form — a large amber sphere pushed to the lower-right edge so
    // only a soft rising arc enters the frame (a warm "amber moon").
    addForm(
      new THREE.IcosahedronGeometry(1, 24),   // smooth sphere-like
      matcapWarm,
      { x: 4.7, y: -2.0, z: 0.0, scale: 3.05,
        spin: new THREE.Vector3(0.010, 0.014, 0.005),
        floatAmp: 0.16, floatSpeed: 0.36, phase: 0.0, parallax: 0.7, opacity: 0.96 }
    );

    // Mid pebble — a smaller glossy form drifting in the upper-right gap
    // (between headline and the hero sphere), deeper in space. Lighter
    // tint so it recedes and adds dimension without crowding the text.
    addForm(
      new THREE.IcosahedronGeometry(1, 18),
      matcapTint,
      { x: 2.1, y: 2.05, z: -2.4, scale: 0.8,
        spin: new THREE.Vector3(0.014, 0.02, 0.008),
        floatAmp: 0.3, floatSpeed: 0.55, phase: 2.0, parallax: 1.7, opacity: 0.8 }
    );

    // Slim ring — lower-left, tilted, catching warm light. Anchors the
    // composition with one clean line, kept below the text block.
    addForm(
      new THREE.TorusGeometry(1.0, 0.07, 28, 220),
      matcapWarm,
      { x: -4.3, y: -2.5, z: -2.6, scale: 1.45, rx: 1.18, ry: 0.42,
        spin: new THREE.Vector3(0.008, 0.018, 0.004),
        floatAmp: 0.24, floatSpeed: 0.48, phase: 4.1, parallax: 2.1, opacity: 0.6 }
    );

    // ---- Soft motes ----------------------------------------------------
    // Sparse warm specks for depth & "air". Round soft sprites, additive
    // but gentle so they read as warm light, never as a starfield.
    var moteTex = (function () {
      var S = 64, c = document.createElement('canvas');
      c.width = c.height = S;
      var ctx = c.getContext('2d');
      var g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      g.addColorStop(0.0, 'rgba(255,224,196,1)');
      g.addColorStop(0.35, 'rgba(255,160,80,0.65)');
      g.addColorStop(1.0, 'rgba(255,140,66,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
      var t = new THREE.CanvasTexture(c);
      if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();

    var MOTE_COUNT = 46;
    var moteGeo = new THREE.BufferGeometry();
    var mPos = new Float32Array(MOTE_COUNT * 3);
    var mSeed = new Float32Array(MOTE_COUNT);
    for (var i = 0; i < MOTE_COUNT; i++) {
      mPos[i * 3 + 0] = (Math.random() * 2 - 1) * 7.5;
      mPos[i * 3 + 1] = (Math.random() * 2 - 1) * 4.2;
      mPos[i * 3 + 2] = -3.5 + Math.random() * 4.5;
      mSeed[i] = Math.random() * 6.28;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    var moteMat = new THREE.PointsMaterial({
      size: 0.42,
      map: moteTex,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      color: 0xFFB877
    });
    var motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Group everything so mouse parallax can sway the whole field gently.
    var world = new THREE.Group();
    // (forms & motes already added to scene; move them under world)
    scene.remove(motes);
    for (var f = 0; f < forms.length; f++) scene.remove(forms[f]);
    for (var f2 = 0; f2 < forms.length; f2++) world.add(forms[f2]);
    world.add(motes);
    scene.add(world);

    // ---- Mouse parallax (subtle, eased) --------------------------------
    var targetX = 0, targetY = 0, curX = 0, curY = 0;
    function onPointer(clientX, clientY) {
      var nx = (clientX / window.innerWidth) * 2 - 1;
      var ny = (clientY / window.innerHeight) * 2 - 1;
      targetX = nx;
      targetY = ny;
    }
    function onMouseMove(e) { onPointer(e.clientX, e.clientY); }
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    // ---- Resize --------------------------------------------------------
    var resizeRAF = 0;
    function applySize() {
      var d = size();
      renderer.setPixelRatio(pixelRatio());
      renderer.setSize(d.w, d.h, false);
      camera.aspect = d.w / d.h;
      camera.updateProjectionMatrix();
    }
    function onResize() {
      if (resizeRAF) return;
      resizeRAF = requestAnimationFrame(function () {
        resizeRAF = 0;
        applySize();
      });
    }
    window.addEventListener('resize', onResize, { passive: true });
    applySize();

    // ---- Render loop ---------------------------------------------------
    var clock = new THREE.Clock();
    var rafId = 0;
    var running = false;

    function frame() {
      rafId = requestAnimationFrame(frame);
      var t = clock.getElapsedTime();
      var dt = Math.min(clock.getDelta ? 0.016 : 0.016, 0.05); // guard not used; t-based

      // eased parallax — slow & restrained
      curX += (targetX - curX) * 0.035;
      curY += (targetY - curY) * 0.035;

      for (var k = 0; k < forms.length; k++) {
        var m = forms[k], u = m.userData;
        m.rotation.x += u.spin.x * 0.6;
        m.rotation.y += u.spin.y * 0.6;
        m.rotation.z += u.spin.z * 0.6;
        m.position.y = u.baseY + Math.sin(t * u.floatSpeed + u.phase) * u.floatAmp;
      }

      // group sway from pointer — very gentle
      world.rotation.y = curX * 0.12;
      world.rotation.x = -curY * 0.08;
      world.position.x = curX * 0.35;
      world.position.y = -curY * 0.22;

      // motes breathe
      motes.rotation.z = t * 0.012;
      moteMat.opacity = 0.42 + Math.sin(t * 0.5) * 0.08;

      renderer.render(scene, camera);
    }

    function start() {
      if (running) return;
      running = true;
      clock.start();
      frame();
    }
    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    }

    // Pause when tab hidden, resume when visible.
    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }
    document.addEventListener('visibilitychange', onVisibility);

    // ---- Dispose -------------------------------------------------------
    var disposed = false;
    function dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', dispose);
      try {
        forms.forEach(function (m) {
          m.geometry.dispose();
          if (m.material.matcap) m.material.matcap.dispose();
          m.material.dispose();
        });
        moteGeo.dispose();
        moteMat.dispose();
        moteTex.dispose();
        matcapWarm.dispose();
        matcapTint.dispose();
        renderer.dispose();
      } catch (e) { /* noop */ }
    }
    window.addEventListener('pagehide', dispose, { once: true });

    // Go.
    if (!document.hidden) start();
  }

  // Kick off once DOM is ready.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
