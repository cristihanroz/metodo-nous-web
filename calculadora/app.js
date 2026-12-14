/* Calculadora de peso — interfaz */
(function () {
  'use strict';

  var C = window.NousCalc;
  var STORE = 'nous-calc-v1';
  var reduceMotion = window.NousUI.reduceMotion;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // ======================= Estado =======================
  var state = load() || { unit: 'kg', exercise: '', oneRM: '', reps: '', rir: 2, aWeight: '', aReps: '', aRir: '' };

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
  }

  // Índice de cada celda para la entrada escalonada
  $$('.view').forEach(function (view) {
    $$('.cell', view).forEach(function (cell, i) { cell.style.setProperty('--i', i); });
  });

  // ======================= Vistas =======================
  var panel = $('#panel');
  function currentView() { return $('.view:not([hidden])', panel); }

  function showView(name) {
    var next = $('.view[data-view="' + name + '"]', panel);
    var cur = currentView();
    $$('.menu-item[data-view]').forEach(function (b) { b.classList.toggle('is-current', b.getAttribute('data-view') === name); });
    $$('.side-link').forEach(function (b) { b.classList.toggle('is-current', b.getAttribute('data-view-go') === name); });
    if (!next || next === cur) return;
    window.NousUI.transition(function () {
      cur.hidden = true;
      cur.classList.remove('is-in');
      next.hidden = false;
      void next.offsetWidth; // reinicia la animación de las celdas
      next.classList.add('is-in');
    });
  }

  $$('[data-view-go]').forEach(function (b) {
    b.addEventListener('click', function () { showView(b.getAttribute('data-view-go')); });
  });

  // ======================= Menú (abrir/cerrar en ui.js; aquí las acciones) =======================
  $$('.menu-item').forEach(function (item) {
    item.addEventListener('click', function () {
      var view = item.getAttribute('data-view');
      var action = item.getAttribute('data-action');
      if (item.tagName === 'A') return;
      if (view) showView(view);
      if (action) runAction(action);
    });
  });
  $$('.cell [data-action]').forEach(function (b) {
    b.addEventListener('click', function () { runAction(b.getAttribute('data-action')); });
  });

  function runAction(action) {
    if (action === 'example') {
      var ex = C.EXAMPLE;
      var f = state.unit === 'lb' ? 1 / 0.4536 : 1;
      state.exercise = ex.exercise;
      state.oneRM = roundHalf(ex.plan.oneRM * f);
      state.reps = ex.plan.reps;
      state.rir = ex.plan.rir;
      state.aWeight = roundHalf(ex.actual.weight * f);
      state.aReps = ex.actual.reps;
      state.aRir = ex.actual.rir;
      fill();
      render(true);
      showView('calc');
    } else if (action === 'reset') {
      state = { unit: state.unit, exercise: '', oneRM: '', reps: '', rir: 2, aWeight: '', aReps: '', aRir: '' };
      fill();
      render(true);
      showView('calc');
    }
  }

  // ======================= Campos =======================
  var inputs = {
    exercise: $('#exercise'), oneRM: $('#oneRM'), reps: $('#reps'), aWeight: $('#aWeight'), aReps: $('#aReps')
  };

  Object.keys(inputs).forEach(function (key) {
    inputs[key].addEventListener('input', function () {
      state[key] = inputs[key].value;
      render();
    });
  });

  // Segmentos RIR 0–5
  $$('.segment').forEach(function (seg) {
    var name = seg.getAttribute('data-name');
    for (var n = 0; n <= 5; n++) {
      seg.appendChild(Object.assign(document.createElement('button'), {
        type: 'button', className: 'seg', textContent: String(n), role: 'radio'
      }));
    }
    $$('.seg', seg).forEach(function (b, i) {
      b.setAttribute('role', 'radio');
      b.addEventListener('click', function () { state[name] = i; paintSegments(); render(); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var v = Math.max(0, Math.min(5, (state[name] === '' ? 0 : Number(state[name])) + d));
        state[name] = v; paintSegments(); render();
        seg.children[v].focus();
      });
    });
  });

  function paintSegments() {
    $$('.segment').forEach(function (seg) {
      var v = state[seg.getAttribute('data-name')];
      $$('.seg', seg).forEach(function (b, i) {
        var on = v !== '' && v !== null && Number(v) === i;
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.tabIndex = on || ((v === '' || v === null) && i === 0) ? 0 : -1;
      });
    });
  }

  // Botones − / +
  $$('.step').forEach(function (b) {
    b.addEventListener('click', function () {
      var key = b.getAttribute('data-for');
      var input = inputs[key];
      var step = Number(b.getAttribute('data-step'));
      if (state.unit === 'lb' && Math.abs(step) === 2.5) step = step * 2;
      var cur = Number(String(input.value).replace(',', '.'));
      if (!isFinite(cur) || input.value === '') cur = Number(input.placeholder) || 0;
      var v = Math.max(Number(input.min), Math.min(Number(input.max), cur + step));
      v = Math.abs(step) < 1 ? v : roundHalf(v);
      input.value = v;
      state[key] = v;
      render();
    });
  });

  // Unidad kg / lb (convierte los pesos ya escritos)
  $$('.unit').forEach(function (b) {
    b.addEventListener('click', function () {
      var u = b.getAttribute('data-unit');
      if (u === state.unit) return;
      var f = u === 'lb' ? 1 / 0.4536 : 0.4536;
      ['oneRM', 'aWeight'].forEach(function (k) {
        var n = Number(String(state[k]).replace(',', '.'));
        if (state[k] !== '' && isFinite(n)) state[k] = roundHalf(n * f);
      });
      state.unit = u;
      fill();
      render(true);
    });
  });

  function roundHalf(n) { return Math.round(n * 2) / 2; }

  function fill() {
    Object.keys(inputs).forEach(function (k) { inputs[k].value = state[k] === null ? '' : state[k]; });
    $$('.unit').forEach(function (b) {
      var on = b.getAttribute('data-unit') === state.unit;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.unit-label').forEach(function (el) { el.textContent = state.unit; });
    paintSegments();
  }

  // ======================= Cálculo y resultados =======================
  var out = {
    planRtf: $('#o-plan-rtf'), planWeight: $('#o-plan-weight'), planNote: $('#o-plan-note'),
    actRtf: $('#o-act-rtf'), act1rm: $('#o-act-1rm'), diff: $('#o-diff'), adjust: $('#o-adjust'),
    adjustCell: $('#adjust'), next: $('#o-next')
  };
  var ADJUST = { subir: 'Subir peso', bajar: 'Bajar peso', mantener: 'Mantener peso' };

  function fmt(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return String(n).replace('.', ',');
  }

  function set(el, text, animate) {
    if (el.textContent === text) return;
    el.textContent = text;
    var bumpEl = el.classList.contains('out-value') ? el : el.closest('.out-value');
    if (animate !== false && bumpEl && !reduceMotion) {
      bumpEl.classList.remove('is-bump');
      void bumpEl.offsetWidth;
      bumpEl.classList.add('is-bump');
    }
  }

  function render() {
    save();
    var r = C.compute({
      plan: { oneRM: state.oneRM, reps: state.reps, rir: state.rir },
      actual: { weight: state.aWeight, reps: state.aReps, rir: state.aRir }
    });
    var u = state.unit;
    var name = (state.exercise || '').trim();

    set(out.planRtf, r.plan ? String(r.plan.repsToFailure) : '—');
    set(out.planWeight, r.plan ? fmt(r.plan.weight) : '—');
    out.planNote.textContent = !r.plan
      ? 'Completa tu 1RM, reps y RIR.'
      : r.plan.lowAccuracy
        ? 'Ojo: por encima de 15 reps al fallo la estimación pierde precisión.'
        : 'Con este peso podrías hacer ' + r.plan.repsToFailure + ' reps como máximo' + (name ? ' en ' + name.toLowerCase() : '') + '.';

    set(out.actRtf, r.actual ? String(r.actual.repsToFailure) : '—');
    set(out.act1rm, r.actual ? fmt(r.actual.oneRM) : '—');
    set(out.diff, r.compare ? (r.compare.diff > 0 ? '+' : '') + r.compare.diff : '—');
    set(out.adjust, r.compare ? ADJUST[r.compare.adjust] : '—');
    out.adjustCell.setAttribute('data-adjust', r.compare ? r.compare.adjust : '');

    out.next.textContent = '';
    if (r.compare) {
      var why = r.compare.adjust === 'subir' ? 'Te sobraron repeticiones: puedes cargar más.'
        : r.compare.adjust === 'bajar' ? 'Llegaste más cerca del fallo de lo planeado: baja un poco.'
        : 'Estuviste en el objetivo: sigue con este rango.';
      out.next.appendChild(document.createTextNode(why + ' Para tu próxima serie' + (name ? ' de ' + name.toLowerCase() : '') + ': '));
      var strong = document.createElement('strong');
      strong.textContent = fmt(r.compare.nextWeight) + ' ' + u + ' × ' + Number(state.reps) + ' reps con RIR ' + Number(state.rir);
      out.next.appendChild(strong);
      out.next.appendChild(document.createTextNode('.'));
    } else {
      out.next.textContent = r.plan
        ? 'Haz tu serie y anota lo que realmente hiciste para saber si subir, mantener o bajar el peso.'
        : 'Completa los dos bloques y te digo con qué peso hacer tu próxima serie.';
    }
  }

  fill();
  render();

  // Al terminar la carga entran las celdas de la vista actual
  window.NousUI.onReady(function () {
    var v = currentView();
    if (v) v.classList.add('is-in');
  });
})();
