# Proyecto: Calculadora de peso para entrenar con intensidad — Cristihan Roz

## Qué es
Versión web de la hoja de Google Sheets "Calculadora para entrenar como hombre"
(https://docs.google.com/spreadsheets/d/134mtmiMSdiMkdHiCAsJRDXl6ueEhBl1I2QtIXEdnlPA).
Se publica en `nousmetodo.com/calculadora/` (mismo repo y sitio de Netlify que la landing). Español neutro.

## Lógica (`lib/calc.js`, compartida y con tests: `node --test calculadora/lib/calc.test.js`)
- Reps al fallo = reps objetivo + RIR
- Peso recomendado = ROUND(1RM / (1 + reps_al_fallo / 30); 0)   (Epley)
- Reps reales al fallo = reps hechas + RIR real
- 1RM real = ROUND(peso usado × (1 + reps_reales_al_fallo / 30); 1)
- Diferencia vs objetivo = reps reales al fallo − reps al fallo estimadas
- Ajuste: > 1 "Subir peso" · < −1 "Bajar peso" · si no "Mantener peso"
- Agregado web: peso para la próxima serie = ROUND(1RM real / (1 + reps_al_fallo_objetivo / 30); 0)
- Ejemplo de la hoja: Press banca, 1RM 140, 8 reps, RIR 2 → 105 kg; real 110 kg × 8 RIR 0 → 1RM 139,3, −2, bajar.
- Rangos válidos: peso/1RM 1–600, reps 1–30, RIR 0–5. Aviso si reps al fallo > 15 (Epley pierde precisión).

## Diseño (pautas de Cristihan)
- Fondo (`/assets/nous/bg.js`): WebGL, ondas tipo marea con degradado granulado y la palabra NOUS (inspirado en midu.design).
  Es lo primero que aparece mientras carga; respaldo CSS si no hay WebGL.
- Carga: contador 0–100 % y luego el panel (la grilla) se abre con la misma animación que el menú
  (clip-path de arriba hacia abajo, inspirado en stokt.com).
- Logo: el carnero se transforma en logotipo al pasar el cursor (inspirado en thiswasmajor.com);
  las letras salen recortadas de `/assets/logo-nous.png`.
- Grilla, cursor personalizado y botones con texto que rueda + relleno desde el cursor (inspirado en stokt.com).
- Menú: se abre al pasar el cursor (toque en celular): Calculadora, Cómo usar, Ejemplo de uso, Conceptos,
  Empezar de cero, Agenda tu auditoría.
- Respeta `prefers-reduced-motion`. Los datos del usuario se guardan solo en su navegador (localStorage).

## Archivos
`index.html`, `calc.css` (estilos propios), `app.js` (interfaz), `lib/calc.js` (+ test).
Lo compartido con los demás recursos está en `/assets/nous/`: `ui.css` (fondo, carga, logo, menú, cursor, botones, panel y grilla), `ui.js` (carga → apertura, menú, cursor, transiciones; expone `window.NousUI`) y `bg.js` (fondo WebGL). Los recursos nuevos deben usar esa base.
`/_redirects` bloquea la publicación de este archivo y del test.

## Regla de embudo (decidida por Cristihan)
- Los recursos (test, calculadora y los que vengan) llevan a la landing / a agendar.
- La landing (`/index.html`) y la página de gracias NO enlazan a ningún recurso: la landing solo lleva a agendar, para que nadie se distraiga.
