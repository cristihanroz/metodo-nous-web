/* Test "¿Estás listo para un déficit calórico?" — interfaz.
   Usa el sistema visual compartido (/assets/nous/ui.js): carga, panel, menú, cursor y botones. */
(function () {
  'use strict';

  var S = window.NousScoring;
  var CFG = window.NOUS_TEST_CONFIG || {};
  var UI = window.NousUI;
  var Q = S.QUESTIONS;
  var STORE_KEY = 'nous-test-v1';
  var view = document.getElementById('app');
  var KEYS = 'ABCDEFGHIJ';

  var ICON = {
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    alert: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>'
  };

  // ======================= Estado (se guarda en la pestaña por si recarga) =======================
  var state = load() || { step: 'intro', answers: {}, contact: {}, utm: readUtm() };
  var lastQuizStep = typeof state.step === 'number' ? state.step : 0;

  function load() { try { return JSON.parse(sessionStorage.getItem(STORE_KEY)); } catch (e) { return null; } }
  function save() { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }
  function readUtm() {
    var out = {};
    try {
      var q = new URLSearchParams(location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 't'].forEach(function (k) {
        if (q.get(k)) out[k] = q.get(k).slice(0, 200);
      });
    } catch (e) {}
    return out;
  }

  // ======================= Helpers de DOM =======================
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v; // solo íconos y textos fijos
      else if (k.indexOf('on') === 0) node.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) node.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return node;
  }
  function cell(span, cls, children, tag, attrs) {
    return el(tag || 'div', Object.assign({ class: 'cell span-' + span + (cls ? ' ' + cls : '') }, attrs || {}), children);
  }
  function roll(text) {
    return el('span', { class: 'roll' }, [el('span', { text: text }), el('span', { 'aria-hidden': 'true', text: text })]);
  }
  function btn(text, cls, attrs) {
    return el('button', Object.assign({ type: 'button', class: 'btn btn-roll ' + (cls || 'btn-gold') }, attrs || {}), [roll(text)]);
  }
  function fmt(n) { return S.formatInt(n); }

  // ======================= Pintar y transiciones =======================
  // mode: 'panel' (el panel se cierra y se abre, para cambios grandes) · 'quick' (entre preguntas)
  function paint(cells, mode) {
    function draw() {
      view.innerHTML = '';
      cells.filter(Boolean).forEach(function (c, i) { c.style.setProperty('--i', i); view.appendChild(c); });
      view.classList.remove('is-in', 'is-out', 'is-quick');
      if (mode === 'quick') view.classList.add('is-quick');
      void view.offsetWidth;
      if (document.body.classList.contains('is-ready')) view.classList.add('is-in');
      var f = view.querySelector('[data-focus]');
      if (f && document.body.classList.contains('is-ready')) f.focus({ preventScroll: true });
    }
    if (mode === 'quick' && !UI.reduceMotion && view.classList.contains('is-in')) {
      view.classList.add('is-out');
      setTimeout(function () { draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); }, 220);
    } else if (mode === 'panel') {
      UI.transition(draw);
    } else {
      draw();
    }
  }

  function go(step, mode) {
    state.step = step;
    if (typeof step === 'number') lastQuizStep = step;
    save();
    markCurrent();
    render(mode || 'panel');
  }

  function markCurrent() {
    var s = state.step;
    var where = s === 'info' ? 'info' : 'quiz';
    document.querySelectorAll('[data-go]').forEach(function (b) {
      b.classList.toggle('is-current', b.getAttribute('data-go') === where);
    });
  }

  // ======================= Pantallas =======================
  function intro() {
    return [
      cell(8, 'cell-title', [
        el('span', { class: 'eyebrow', text: 'Test gratuito · 3 minutos' }),
        el('h1', { tabindex: '-1', 'data-focus': true, text: '¿Estás listo para un déficit calórico?' }),
        el('p', { class: 'lead', text: 'Responde 24 preguntas y descubre cuántas calorías necesitas para bajar grasa sin rebotar, según tu cuerpo, tu rutina y tus hábitos.' })
      ]),
      cell(4, 'intro-mark', [
        el('img', { src: '/assets/nous-carnero.png', alt: '', 'aria-hidden': 'true', width: 600, height: 374 }),
        el('strong', { text: '24' }),
        el('span', { text: 'preguntas · 5 bloques' })
      ]),
      cell(4, 'feature', [el('em', { text: '01' }), el('h3', { text: 'Tu número' }), el('p', { text: 'Las calorías y la proteína exactas para bajar grasa.' })]),
      cell(4, 'feature', [el('em', { text: '02' }), el('h3', { text: 'Tu proyección' }), el('p', { text: 'Cuánto podrías bajar en los próximos 90 días.' })]),
      cell(4, 'feature', [el('em', { text: '03' }), el('h3', { text: 'Tus frenos' }), el('p', { text: 'Qué hábitos te están impidiendo avanzar hoy.' })]),
      cell(12, 'cell-cta', [
        el('p', { text: 'Solo para hombres mayores de 18 años. Tu resultado aparece al instante.' }),
        btn('Empezar el test', 'btn-gold', { onclick: function () { go(0); } })
      ])
    ];
  }

  function info() {
    return [
      cell(12, 'cell-title', [
        el('span', { class: 'eyebrow', text: 'Cómo funciona' }),
        el('h2', { tabindex: '-1', 'data-focus': true, text: 'Un test pensado para hombres ocupados' }),
        el('p', { class: 'lead', text: 'No es un cálculo genérico de calorías: mide qué tan fácil te va a ser sostener el déficit y ajusta el número a tu realidad.' })
      ]),
      cell(6, 'feature', [el('em', { text: '01' }), el('h3', { text: 'Tus datos' }), el('p', { text: 'Edad, peso, altura, tu cuerpo hoy y cuánto te mueves. Con eso calculamos tu gasto diario.' })]),
      cell(6, 'feature', [el('em', { text: '02' }), el('h3', { text: 'Tus hábitos' }), el('p', { text: 'Sueño, estrés, comidas fuera, alcohol y tu historial con dietas: definen qué tan fuerte puede ser tu déficit sin que rebotes.' })]),
      cell(6, 'feature', [el('em', { text: '03' }), el('h3', { text: 'Lo que quieres cambiar' }), el('p', { text: 'Qué te molesta de tu físico y cuándo quieres empezar.' })]),
      cell(6, 'feature', [el('em', { text: '04' }), el('h3', { text: 'Lo que has intentado y tu salud' }), el('p', { text: 'Lo que ya probaste y si tienes alguna condición médica, para darte un resultado responsable.' })]),
      cell(12, 'cell-cta', [
        el('p', { text: 'Tus respuestas se usan solo para tu resultado y para contactarte si lo autorizas.' }),
        btn(typeof lastQuizStep === 'number' && lastQuizStep > 0 ? 'Seguir con el test' : 'Empezar el test', 'btn-gold', {
          onclick: function () { go(lastQuizStep > 0 ? lastQuizStep : 'intro'); }
        })
      ])
    ];
  }

  function underage() {
    return [
      cell(12, 'cell-title', [
        el('span', { class: 'eyebrow', text: 'Test para mayores de edad' }),
        el('h2', { tabindex: '-1', 'data-focus': true, text: 'Este test es solo para mayores de 18 años' }),
        el('p', { class: 'lead', text: 'Gracias por tu interés. No guardamos ninguna de tus respuestas.' })
      ]),
      cell(12, 'cell-cta', [el('p', { text: '' }), btn('Volver al inicio', 'btn-ghost', { onclick: restart })])
    ];
  }

  function head(i) {
    var q = Q[i];
    var pct = Math.round((i / Q.length) * 100);
    return cell(12, 'q-head', [
      el('div', { class: 'q-head-row' }, [
        el('button', { class: 'q-back', type: 'button', 'aria-label': 'Pregunta anterior', html: ICON.back,
          onclick: function () { go(i === 0 ? 'intro' : i - 1, i === 0 ? 'panel' : 'quick'); } }),
        el('span', { class: 'q-block', text: 'Bloque ' + q.block + ' de 5 · ' + S.BLOCKS[q.block] }),
        el('span', { class: 'q-count', html: String(i + 1) + '<small>/' + Q.length + '</small>' })
      ]),
      el('div', { class: 'q-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': Q.length, 'aria-valuenow': i }, [
        el('span', { style: 'width:' + pct + '%' })
      ])
    ]);
  }

  function next(i) { go(i + 1 < Q.length ? i + 1 : 'contact', i + 1 < Q.length ? 'quick' : 'panel'); }

  function question(i) {
    var q = Q[i];
    var cells = [head(i), cell(12, 'q-title', [
      el('h2', { tabindex: '-1', 'data-focus': true, text: q.text }),
      q.hint ? el('p', { text: q.hint }) : null
    ])];
    if (q.type === 'single') return cells.concat(singleCells(q, i));
    if (q.type === 'multi') return cells.concat(multiCells(q, i));
    if (q.type === 'scale') return cells.concat(scaleCells(q, i));
    return cells.concat(numberCells(q, i));
  }

  // Todas las opciones de una pregunta del mismo ancho: 2 columnas si los textos son cortos,
  // 1 si alguno es largo; con cantidad impar, la última ocupa toda la fila (sin huecos en la grilla).
  function sizeOptions(q) {
    var long = q.options.some(function (o) { return o.label.length > 34; });
    q.options.forEach(function (o, k) {
      o.span = long ? 12 : (k === q.options.length - 1 && q.options.length % 2 ? 12 : 6);
    });
  }

  function optionCell(o, idx, selected, onclick, multi) {
    return cell(o.span || 6, 'option' + (multi ? ' is-multi' : '') + (selected ? ' is-selected' : ''), [
      el('span', { class: 'option-key', html: multi && selected ? ICON.check : KEYS[idx] }),
      el('span', { class: 'option-text', text: o.label })
    ], 'button', { type: 'button', 'aria-pressed': selected ? 'true' : 'false', 'data-id': o.id, onclick: onclick });
  }

  function singleCells(q, i) {
    var current = state.answers[q.id];
    sizeOptions(q);
    var list = q.options.map(function (o, idx) {
      return optionCell(o, idx, current === o.id, function (e) {
        state.answers[q.id] = o.id;
        save();
        var me = e.currentTarget;
        list.forEach(function (c) { c.classList.toggle('is-selected', c === me); c.setAttribute('aria-pressed', c === me ? 'true' : 'false'); });
        setTimeout(function () { next(i); }, 260);
      });
    });
    return list;
  }

  function multiCells(q, i) {
    var selected = (state.answers[q.id] || []).slice();
    sizeOptions(q);
    var note = el('p', { class: 'note', text: selected.length ? '' : 'Elige al menos una opción.' });
    var cont = btn('Continuar', 'btn-gold', { disabled: selected.length === 0, onclick: function () { state.answers[q.id] = selected; save(); next(i); } });
    var list = q.options.map(function (o, idx) {
      return optionCell(o, idx, selected.indexOf(o.id) > -1, function () {
        var at = selected.indexOf(o.id);
        if (at > -1) selected.splice(at, 1);
        else if (q.exclusive && o.id === q.exclusive) selected = [o.id];
        else {
          if (q.exclusive) selected = selected.filter(function (x) { return x !== q.exclusive; });
          selected.push(o.id);
        }
        list.forEach(function (c, k) {
          var on = selected.indexOf(c.getAttribute('data-id')) > -1;
          c.classList.toggle('is-selected', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
          c.querySelector('.option-key').innerHTML = on ? ICON.check : KEYS[k];
        });
        cont.disabled = selected.length === 0;
        note.textContent = selected.length ? '' : 'Elige al menos una opción.';
      }, true);
    });
    return list.concat([cell(12, 'cell-actions', [note, cont])]);
  }

  function scaleCells(q, i) {
    var current = state.answers[q.id];
    var row = el('div', { class: 'scale' });
    for (var n = q.min; n <= q.max; n++) {
      (function (n) {
        row.appendChild(el('button', {
          type: 'button', class: 'scale-btn' + (current === n ? ' is-selected' : ''), text: String(n), 'aria-pressed': current === n ? 'true' : 'false',
          onclick: function (e) {
            state.answers[q.id] = n; save();
            Array.prototype.forEach.call(row.children, function (b) { b.classList.remove('is-selected'); });
            e.currentTarget.classList.add('is-selected');
            setTimeout(function () { next(i); }, 260);
          }
        }));
      })(n);
    }
    var wrap = cell(12, '', [row]);
    wrap.style.padding = '0';
    return [wrap, cell(12, 'scale-legend', [el('span', { text: 'Nada importante' }), el('span', { text: 'Lo más importante' })])];
  }

  function numberCells(q, i) {
    var isWeight = q.type === 'weight';
    var stored = state.answers[q.id];
    var unit = isWeight ? ((stored && stored.unit) || state.weightUnit || 'kg') : q.unit;
    var value = isWeight ? (stored && stored.value) : stored;
    var error = el('p', { class: 'error', role: 'alert' });
    var input = el('input', {
      type: 'number', inputmode: isWeight ? 'decimal' : 'numeric', step: isWeight ? '0.1' : '1', id: 'n-' + q.id,
      'aria-label': q.text, placeholder: isWeight ? (unit === 'kg' ? '85' : '190') : (q.id === 'p1' ? '40' : '175'),
      value: value != null ? value : ''
    });
    var unitLabel = el('span', { class: 'number-unit', text: unit });

    function limits() { return !isWeight ? [q.min, q.max] : unit === 'kg' ? [40, 250] : [88, 550]; }
    function submit() {
      var raw = String(input.value).replace(',', '.').trim();
      var n = Number(raw);
      error.textContent = '';
      if (!raw || !isFinite(n)) { error.textContent = 'Escribe un número.'; input.focus(); return; }
      if (q.id === 'p1' && S.isUnderage(n)) { state.answers = {}; go('underage'); return; }
      var lim = limits();
      if (n < lim[0] || n > lim[1]) { error.textContent = 'Revisa el dato: debe estar entre ' + lim[0] + ' y ' + lim[1] + ' ' + unit + '.'; input.focus(); return; }
      state.answers[q.id] = isWeight ? { value: n, unit: unit } : (q.id === 'p1' ? Math.floor(n) : n);
      save();
      next(i);
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });

    var children = [el('div', { class: 'number-wrap' }, [input, unitLabel])];
    if (isWeight) {
      var toggle = el('div', { class: 'units', role: 'group', 'aria-label': 'Unidad de peso' });
      ['kg', 'lb'].forEach(function (u) {
        toggle.appendChild(el('button', {
          type: 'button', class: 'unit' + (u === unit ? ' is-on' : ''), text: u === 'kg' ? 'Kilos' : 'Libras', 'aria-pressed': u === unit ? 'true' : 'false',
          onclick: function (e) {
            unit = u; state.weightUnit = u; save();
            unitLabel.textContent = u;
            input.placeholder = u === 'kg' ? '85' : '190';
            Array.prototype.forEach.call(toggle.children, function (b) { b.classList.toggle('is-on', b === e.currentTarget); b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false'); });
            input.focus();
          }
        }));
      });
      children.push(toggle);
    }
    setTimeout(function () { if (document.body.classList.contains('is-ready')) input.focus({ preventScroll: true }); }, 450);
    return [
      cell(12, 'number-cell', children),
      cell(12, 'cell-actions', [error, btn('Continuar', 'btn-gold', { onclick: submit })])
    ];
  }

  function contact() {
    var c = state.contact || {};
    var error = el('p', { class: 'error', role: 'alert' });
    var name = el('input', { id: 'c-name', name: 'name', autocomplete: 'given-name', placeholder: 'Tu nombre', value: c.name || '' });
    var phone = el('input', { id: 'c-phone', name: 'phone', type: 'tel', autocomplete: 'tel', inputmode: 'tel', placeholder: '+593 99 123 4567', value: c.phone || '' });
    var email = el('input', { id: 'c-email', name: 'email', type: 'email', autocomplete: 'email', inputmode: 'email', placeholder: 'tu@correo.com', value: c.email || '' });
    var consent = el('input', { type: 'checkbox', id: 'c-consent', name: 'consent', checked: !!c.consent });
    var submit = btn('Ver mi resultado', 'btn-gold', { type: 'submit' });
    submit.setAttribute('type', 'submit');

    function fail(msg, input) { error.textContent = msg; input.focus(); }
    function onSubmit(e) {
      e.preventDefault();
      error.textContent = '';
      var data = { name: name.value.trim().slice(0, 80), phone: phone.value.trim().slice(0, 25), email: email.value.trim().slice(0, 120), consent: consent.checked };
      var digits = data.phone.replace(/\D/g, '');
      if (!data.name) return fail('Escribe tu nombre.', name);
      if (!/^\+/.test(data.phone) || digits.length < 8 || digits.length > 15) return fail('Escribe tu WhatsApp con el código de país, por ejemplo +593 99 123 4567.', phone);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) return fail('Revisa tu correo electrónico.', email);
      if (!data.consent) return fail('Para ver tu resultado necesitamos tu autorización.', consent);
      state.contact = data;
      save();
      submit.disabled = true;
      sendResult().then(function () { go('result'); });
    }

    var cells = [
      cell(12, 'q-head', [
        el('div', { class: 'q-head-row' }, [
          el('button', { class: 'q-back', type: 'button', 'aria-label': 'Pregunta anterior', html: ICON.back, onclick: function () { go(Q.length - 1); } }),
          el('span', { class: 'q-block', text: 'Último paso' }),
          el('span', { class: 'q-count', html: '✓' })
        ]),
        el('div', { class: 'q-progress' }, [el('span', { style: 'width:100%' })])
      ]),
      cell(12, 'q-title', [
        el('span', { class: 'eyebrow', text: 'Tu resultado está listo' }),
        el('h2', { tabindex: '-1', 'data-focus': true, text: '¿A dónde te enviamos tu plan?' }),
        el('p', { text: 'Ves tu resultado al instante y te lo enviamos por WhatsApp.' })
      ]),
      cell(12, 'field', [el('label', { for: 'c-name', text: 'Nombre' }), name]),
      cell(6, 'field', [el('label', { for: 'c-phone', text: 'WhatsApp (con código de país)' }), phone]),
      cell(6, 'field', [el('label', { for: 'c-email', text: 'Correo electrónico' }), email]),
      cell(12, '', [el('label', { class: 'consent', for: 'c-consent' }, [
        consent,
        el('span', {}, [
          'Acepto que Cristihan Roz guarde mis respuestas y me contacte por WhatsApp con mi resultado. ',
          el('a', { href: CFG.privacyUrl || '#', target: '_blank', rel: 'noopener', text: 'Política de privacidad' })
        ])
      ])]),
      cell(12, 'cell-actions', [error, submit])
    ];
    // El formulario envuelve las celdas sin romper la grilla
    var form = el('form', { novalidate: true, style: 'display:contents' });
    form.addEventListener('submit', onSubmit);
    cells.slice(2).forEach(function (c, k) { c.style.setProperty('--i', k + 2); form.appendChild(c); });
    return [cells[0], cells[1], form];
  }

  // Siguiente fase: enviar a la función serverless (que recalcula todo y guarda en Kommo).
  function sendResult() {
    if (!CFG.submitUrl) return Promise.resolve();
    return fetch(CFG.submitUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: state.answers, contact: state.contact, utm: state.utm })
    }).catch(function () {});
  }

  function waLink(text) {
    var num = String(CFG.whatsappNumber || '').replace(/\D/g, '');
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(text);
  }

  function result() {
    var r;
    try { r = S.computeResult(state.answers); } catch (e) { return null; }
    if (r.underage) return null;
    var firstName = ((state.contact && state.contact.name) || '').split(' ')[0];
    var cells = [cell(12, 'cell-title result-title', [
      el('span', { class: 'eyebrow', text: firstName ? firstName + ', este es tu resultado' : 'Tu resultado' }),
      el('h1', { tabindex: '-1', 'data-focus': true, text: r.title })
    ])];

    if (r.profile === 'profesional') {
      cells.push(cell(12, '', [el('p', { class: 'lead', text: 'Por lo que nos contaste, antes de hacer un déficit lo más responsable es que te acompañe un profesional de la salud especializado en conducta alimentaria. Tu bienestar está por encima de cualquier número.' })]));
    } else {
      if (r.medicalAlert) cells.push(cell(12, 'alert', [el('span', { html: ICON.alert }), el('span', { text: 'Por tu condición, revisa este número con tu médico antes de empezar.' })]));
      cells.push(stat(6, 'Calorías para bajar grasa', fmt(r.calories), 'kcal al día', true));
      cells.push(stat(2, 'Mantenimiento', fmt(r.maintenance), 'kcal al día'));
      cells.push(stat(2, 'Proteína', fmt(r.protein), 'g al día'));
      cells.push(stat(2, 'En 90 días', '−' + String(r.kg90).replace('.', ','), 'kg aprox.'));
      cells.push(cell(12, '', [el('p', { class: 'note', text: 'Estimación basada en tus respuestas. Tu número exacto se ajusta según cómo responda tu cuerpo las primeras semanas.' })]));
    }
    if (r.brakes.length) {
      cells.push(cell(12, 'brakes', [el('h3', { text: 'Lo que hoy te puede frenar' }), el('ul', {}, r.brakes.map(function (b) { return el('li', { text: b }); }))]));
    }
    cells.push(cta(r));
    cells.push(cell(12, '', [el('button', { type: 'button', class: 'link-btn', text: 'Hacer el test de nuevo', onclick: restart })]));
    return cells;
  }

  function stat(span, label, value, unit, main) {
    return cell(span, 'stat' + (main ? ' stat-main' : ''), [
      el('span', { class: 'stat-label', text: label }),
      el('strong', { text: value }),
      el('span', { class: 'stat-unit', text: unit })
    ]);
  }

  function linkBtn(text, href, newTab) {
    var a = el('a', { class: 'btn btn-roll btn-gold', href: href }, [roll(text)]);
    if (newTab) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  function cta(r) {
    var text, button, extra = null;
    if (r.profile === 'profesional') {
      // Con TCA no se empuja a una llamada de venta: solo un contacto opcional.
      text = 'Si quieres, escríbenos y te orientamos sobre los siguientes pasos.';
      button = linkBtn('Escríbenos por WhatsApp', waLink('Hola Cristihan, hice el test.'), true);
    } else if (r.level === 'A') {
      text = 'Tu perfil encaja con el acompañamiento 1:1. Revisemos tu caso juntos y armemos tu plan.';
      button = linkBtn('Agenda tu llamada de diagnóstico gratis', CFG.agendaUrl || '/#agenda-section', false);
    } else if (r.level === 'B') {
      text = 'Escríbenos y te enviamos tu plan para empezar con este número.';
      button = linkBtn('Recibe tu plan por WhatsApp', waLink(r.calories ? 'Hola Cristihan, hice el test. Mi resultado: ' + fmt(r.calories) + ' kcal' : 'Hola Cristihan, hice el test.'), true);
    } else {
      text = 'Escríbenos y te enviamos una guía gratis para empezar.';
      button = linkBtn('Recibe tu guía gratis por WhatsApp', waLink('Hola Cristihan, hice el test y quiero la guía gratis.'), true);
      if (CFG.storeUrl) extra = el('a', { class: 'store-link', href: CFG.storeUrl, target: '_blank', rel: 'noopener', text: 'Ver la tienda de suplementos' });
    }
    return cell(12, 'result-cta', [el('div', {}, [el('p', { text: text }), extra]), button]);
  }

  function restart() {
    state = { step: 'intro', answers: {}, contact: state.contact || {}, utm: state.utm || readUtm() };
    lastQuizStep = 0;
    save();
    markCurrent();
    render('panel');
  }

  function render(mode) {
    var s = state.step;
    var cells;
    if (s === 'intro') cells = intro();
    else if (s === 'info') cells = info();
    else if (s === 'underage') cells = underage();
    else if (s === 'contact') cells = contact();
    else if (s === 'result') cells = result();
    else if (typeof s === 'number' && Q[s]) cells = question(s);
    if (!cells) { state.step = 'intro'; save(); cells = intro(); }
    paint(cells, mode);
  }

  // ======================= Menú y acceso "Cómo funciona" =======================
  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () {
      var where = b.getAttribute('data-go');
      if (where === 'info') { if (state.step !== 'info') go('info'); return; }
      if (state.step === 'info' || state.step === 'underage') go(lastQuizStep > 0 ? lastQuizStep : 'intro');
    });
  });
  document.querySelectorAll('[data-action="restart"]').forEach(function (b) { b.addEventListener('click', restart); });

  markCurrent();
  render('none');
  UI.onReady(function () {
    view.classList.add('is-in');
    var f = view.querySelector('[data-focus]');
    if (f) f.focus({ preventScroll: true });
  });
})();
