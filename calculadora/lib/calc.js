/*
 * Calculadora de peso para entrenar con intensidad — lógica (fórmula de Epley).
 * Replica la hoja "Calculadora para entrenar como hombre":
 *   Reps al fallo = reps + RIR
 *   Peso recomendado = ROUND(1RM / (1 + reps_al_fallo / 30); 0)
 *   1RM real = ROUND(peso * (1 + reps_al_fallo_reales / 30); 1)
 *   Diferencia = reps_al_fallo_reales - reps_al_fallo_objetivo
 *   Ajuste: > 1 subir · < -1 bajar · si no, mantener
 * Funciona en el navegador (window.NousCalc) y en Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NousCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LIMITS = {
    oneRM: [1, 600],
    weight: [1, 600],
    reps: [1, 30],
    rir: [0, 5]
  };

  // Ejemplo de la hoja (entrenamiento de Cristihan)
  var EXAMPLE = {
    exercise: 'Press banca',
    plan: { oneRM: 140, reps: 8, rir: 2 },
    actual: { weight: 110, reps: 8, rir: 0 }
  };

  function num(v) {
    if (v === '' || v === null || v === undefined) return NaN;
    return typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  }

  function valid(v, key) {
    var n = num(v);
    return isFinite(n) && n >= LIMITS[key][0] && n <= LIMITS[key][1];
  }

  function round(n, d) {
    var f = Math.pow(10, d || 0);
    return Math.round(n * f) / f;
  }

  // Bloque 1: lo que planeas hacer
  function plan(p) {
    if (!p || !valid(p.oneRM, 'oneRM') || !valid(p.reps, 'reps') || !valid(p.rir, 'rir')) return null;
    var repsToFailure = Math.round(num(p.reps)) + Math.round(num(p.rir));
    return {
      repsToFailure: repsToFailure,
      weight: round(num(p.oneRM) / (1 + repsToFailure / 30), 0),
      lowAccuracy: repsToFailure > 15
    };
  }

  // Bloque 2: lo que realmente hiciste
  function actual(a) {
    if (!a || !valid(a.weight, 'weight') || !valid(a.reps, 'reps') || !valid(a.rir, 'rir')) return null;
    var repsToFailure = Math.round(num(a.reps)) + Math.round(num(a.rir));
    return {
      repsToFailure: repsToFailure,
      oneRM: round(num(a.weight) * (1 + repsToFailure / 30), 1)
    };
  }

  // Comparación y ajuste (como la hoja). Además sugiere el peso para la próxima sesión
  // con el 1RM real y el mismo objetivo de reps + RIR.
  function compare(planRes, actualRes) {
    if (!planRes || !actualRes) return null;
    var diff = actualRes.repsToFailure - planRes.repsToFailure;
    var adjust = diff > 1 ? 'subir' : diff < -1 ? 'bajar' : 'mantener';
    return {
      diff: diff,
      adjust: adjust,
      nextWeight: round(actualRes.oneRM / (1 + planRes.repsToFailure / 30), 0)
    };
  }

  function compute(input) {
    input = input || {};
    var p = plan(input.plan);
    var a = actual(input.actual);
    return { plan: p, actual: a, compare: compare(p, a) };
  }

  return { LIMITS: LIMITS, EXAMPLE: EXAMPLE, plan: plan, actual: actual, compare: compare, compute: compute, valid: valid };
});
