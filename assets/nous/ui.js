/*
 * Sistema de interacción compartido de los recursos NOUS.
 * Carga (0–100 %) → apertura del panel, menú que se abre al pasar el cursor,
 * cursor personalizado y relleno de botones desde el cursor.
 * Expone window.NousUI = { onReady, transition, setMenu, reduceMotion }.
 */
(function () {
  'use strict';

  var body = document.body;
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var readyCallbacks = [];
  var isReady = false;

  // ---------- Carga y apertura ----------
  var started = performance.now();
  var MIN_LOADING = reduceMotion ? 0 : 1600;
  var loaded = false;
  var progress = 0;
  var numEl = $('#loader-num');

  var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  var page = document.readyState === 'complete' ? Promise.resolve() : new Promise(function (r) { window.addEventListener('load', r); });
  Promise.all([fonts, page]).then(function () { loaded = true; });
  setTimeout(function () { loaded = true; }, 6000); // por si algo externo tarda demasiado

  (function tick() {
    var t = Math.min(1, (performance.now() - started) / Math.max(1, MIN_LOADING));
    var target = Math.min(loaded ? 100 : 90, Math.round(t * 100));
    if (progress < target) progress += Math.max(1, Math.ceil((target - progress) * 0.18));
    if (numEl) numEl.textContent = String(Math.min(progress, 100));
    if (progress >= 100 && loaded) { ready(); return; }
    requestAnimationFrame(tick);
  })();

  function ready() {
    isReady = true;
    body.classList.remove('is-loading');
    body.classList.add('is-ready');
    readyCallbacks.forEach(function (cb) { cb(); });
    document.dispatchEvent(new Event('nous:ready'));
  }

  function onReady(cb) {
    if (isReady) cb();
    else readyCallbacks.push(cb);
  }

  // ---------- Transición del panel (se cierra y se vuelve a abrir como el menú) ----------
  var panel = $('#panel');
  function transition(swap) {
    if (!panel || reduceMotion || !isReady) { swap(); return; }
    panel.classList.remove('is-reopening');
    panel.classList.add('is-closing');
    setTimeout(function () {
      swap();
      panel.classList.remove('is-closing');
      panel.classList.add('is-reopening');
      window.scrollTo({ top: 0, behavior: 'auto' });
      setTimeout(function () { panel.classList.remove('is-reopening'); }, 900);
    }, 480);
  }

  // ---------- Menú ----------
  var menu = $('#menu');
  var trigger = menu && $('.menu-trigger', menu);
  var closeTimer = null;
  function setMenu(open) {
    if (!menu) return;
    clearTimeout(closeTimer);
    menu.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (menu) {
    if (finePointer) {
      menu.addEventListener('mouseenter', function () { setMenu(true); });
      menu.addEventListener('mouseleave', function () { closeTimer = setTimeout(function () { setMenu(false); }, 220); });
    }
    trigger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); trigger.focus(); } });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) setMenu(false); });
    $$('.menu-item', menu).forEach(function (item) {
      if (item.tagName !== 'A') item.addEventListener('click', function () { setMenu(false); });
    });
  }

  // ---------- Cursor personalizado (solo con mouse) ----------
  var cursor = $('.cursor');
  if (cursor && finePointer && !reduceMotion) {
    root.classList.add('has-cursor');
    var label = $('.cursor-label', cursor);
    var mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      cursor.style.setProperty('--dx', mx + 'px');
      cursor.style.setProperty('--dy', my + 'px');
      cursor.classList.remove('is-hidden');
    }, { passive: true });
    document.addEventListener('pointerleave', function () { cursor.classList.add('is-hidden'); });
    window.addEventListener('pointerdown', function () { cursor.classList.add('is-down'); });
    window.addEventListener('pointerup', function () { cursor.classList.remove('is-down'); });
    document.addEventListener('pointerover', function (e) {
      var t = e.target;
      if (!t.closest) return;
      var textField = t.closest('input[type="text"], input[type="number"], input[type="tel"], input[type="email"], textarea');
      var labelled = t.closest('[data-cursor]');
      var interactive = t.closest('a, button, label, .seg, .step');
      cursor.classList.toggle('is-text', !!textField);
      cursor.classList.toggle('is-label', !!labelled && !textField);
      cursor.classList.toggle('is-hover', !!interactive && !labelled && !textField);
      if (label) label.textContent = labelled ? labelled.getAttribute('data-cursor') : '';
    });
    (function follow() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      cursor.style.setProperty('--cx', rx + 'px');
      cursor.style.setProperty('--cy', ry + 'px');
      requestAnimationFrame(follow);
    })();
  }

  // ---------- Relleno de botones desde el punto por donde entra el cursor (también los que se crean después) ----------
  function fillOrigin(e) {
    var b = e.target.closest && e.target.closest('.btn');
    if (!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty('--fx', (e.clientX - r.left) + 'px');
    b.style.setProperty('--fy', (e.clientY - r.top) + 'px');
  }
  document.addEventListener('pointerover', fillOrigin);
  document.addEventListener('pointerout', fillOrigin);

  window.NousUI = { onReady: onReady, transition: transition, setMenu: setMenu, reduceMotion: reduceMotion };
})();
