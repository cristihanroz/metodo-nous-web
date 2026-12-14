// Ejecutar con: node --test calculadora/lib/calc.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./calc.js');

test('ejemplo de la hoja: Press banca 140 kg, 8 reps, RIR 2', () => {
  const r = C.compute(C.EXAMPLE);
  assert.equal(r.plan.repsToFailure, 10);
  assert.equal(r.plan.weight, 105);
  assert.equal(r.actual.repsToFailure, 8);
  assert.equal(r.actual.oneRM, 139.3);       // la hoja lo muestra como "139 kg"
  assert.equal(r.compare.diff, -2);
  assert.equal(r.compare.adjust, 'bajar');
  assert.equal(r.compare.nextWeight, 104);
});

test('ejemplos de la nota de la hoja (reps + RIR = reps máximas)', () => {
  assert.equal(C.plan({ oneRM: 100, reps: 8, rir: 2 }).repsToFailure, 10);
  assert.equal(C.plan({ oneRM: 100, reps: 10, rir: 3 }).repsToFailure, 13);
  assert.equal(C.plan({ oneRM: 100, reps: 6, rir: 1 }).repsToFailure, 7);
});

test('umbrales del ajuste: > 1 subir, < -1 bajar, entre -1 y 1 mantener', () => {
  const p = C.plan({ oneRM: 100, reps: 8, rir: 2 }); // 10 al fallo
  const at = (reps, rir) => C.compare(p, C.actual({ weight: 75, reps, rir })).adjust;
  assert.equal(at(8, 4), 'subir');    // +2
  assert.equal(at(8, 3), 'mantener'); // +1
  assert.equal(at(8, 2), 'mantener'); //  0
  assert.equal(at(8, 1), 'mantener'); // -1
  assert.equal(at(8, 0), 'bajar');    // -2
});

test('acepta texto con coma decimal', () => {
  assert.equal(C.plan({ oneRM: '140,0', reps: '8', rir: '2' }).weight, 105);
});

test('datos incompletos o fuera de rango no calculan', () => {
  assert.equal(C.plan({ oneRM: '', reps: 8, rir: 2 }), null);
  assert.equal(C.plan({ oneRM: 140, reps: 0, rir: 2 }), null);
  assert.equal(C.plan({ oneRM: 140, reps: 8, rir: 6 }), null);
  assert.equal(C.actual({ weight: 110, reps: 8 }), null);
  const r = C.compute({ plan: C.EXAMPLE.plan, actual: {} });
  assert.ok(r.plan && !r.actual && !r.compare);
});

test('avisa cuando la estimación pierde precisión (más de 15 reps al fallo)', () => {
  assert.equal(C.plan({ oneRM: 100, reps: 12, rir: 3 }).lowAccuracy, false);
  assert.equal(C.plan({ oneRM: 100, reps: 14, rir: 3 }).lowAccuracy, true);
});
