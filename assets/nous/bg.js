/*
 * Fondo animado: ondas tipo marea con degradado granulado y la palabra NOUS.
 * WebGL; si no está disponible queda el degradado CSS de respaldo (.bg-fallback).
 */
(function () {
  'use strict';

  var canvas = document.getElementById('bg');
  if (!canvas) return;
  var gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) { document.documentElement.classList.add('no-webgl'); return; }

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';

  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes; uniform float uTime; uniform sampler2D uText; uniform float uDim; uniform vec2 uMouse;',
    'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }',
    // Altura de la "marea" en x
    'float tide(vec2 uv, float t){',
    '  float y = 0.0;',
    '  y += sin(uv.x * 2.3 + t * 0.55) * 0.09;',
    '  y += sin(uv.x * 4.7 - t * 0.38 + 1.7) * 0.045;',
    '  y += sin(uv.x * 9.1 + t * 0.9 + 0.4) * 0.018;',
    '  y += (noise(vec2(uv.x * 3.0 + t * 0.2, t * 0.15)) - 0.5) * 0.08;',
    '  return y; }',
    'void main(){',
    '  vec2 uv = gl_FragCoord.xy / uRes;',
    '  vec2 st = vec2(uv.x * uRes.x / uRes.y, uv.y);',
    '  float t = uTime;',
    '  st += (uMouse - 0.5) * 0.04;',
    // Bandas de marea: varias capas desplazadas
    '  float v = st.y + tide(st, t);',
    '  float bands = v * 5.5 + tide(st * 1.7 + 3.0, t * 0.8) * 2.5;',
    '  float w = 0.5 + 0.5 * sin(bands * 3.14159);',
    '  w = smoothstep(0.1, 0.95, w);',
    // Paleta: negro, bronce, dorado, champaña
    '  vec3 c0 = vec3(0.039, 0.039, 0.043);',
    '  vec3 c1 = vec3(0.30, 0.20, 0.08);',
    '  vec3 c2 = vec3(0.79, 0.64, 0.36);',
    '  vec3 c3 = vec3(0.95, 0.85, 0.62);',
    '  float h = clamp(uv.y * 0.9 + w * 0.55 - 0.25, 0.0, 1.0);',
    '  vec3 col = mix(c0, c1, smoothstep(0.0, 0.45, h));',
    '  col = mix(col, c2, smoothstep(0.45, 0.8, h) * w);',
    '  col = mix(col, c3, smoothstep(0.82, 1.0, h) * w * 0.8);',
    // Máscara de las letras NOUS: dentro se ve la marea brillante, fuera muy tenue
    '  float m = texture2D(uText, vec2(uv.x, 1.0 - uv.y)).a;',
    '  vec3 outside = mix(c0, col, 0.16);',
    '  vec3 inside = col * 1.15 + vec3(0.04, 0.03, 0.01);',
    '  vec3 color = mix(outside, inside, m * (1.0 - uDim * 0.55));',
    '  color = mix(color, outside, uDim * 0.35);',
    // Grano
    '  float g = hash(gl_FragCoord.xy + fract(t * 7.0) * 100.0);',
    '  color += (g - 0.5) * 0.09;',
    // Viñeta
    '  vec2 q = uv - 0.5; color *= 1.0 - dot(q, q) * 0.9;',
    '  gl_FragColor = vec4(color, 1.0);',
    '}'
  ].join('\n');

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  var uRes = gl.getUniformLocation(prog, 'uRes');
  var uTime = gl.getUniformLocation(prog, 'uTime');
  var uDim = gl.getUniformLocation(prog, 'uDim');
  var uMouse = gl.getUniformLocation(prog, 'uMouse');

  // Textura con la palabra NOUS
  var textCanvas = document.createElement('canvas');
  var tctx = textCanvas.getContext('2d');
  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  function drawText() {
    var w = Math.max(2, Math.floor(canvas.width / 2));
    var h = Math.max(2, Math.floor(canvas.height / 2));
    textCanvas.width = w;
    textCanvas.height = h;
    tctx.clearRect(0, 0, w, h);
    var size = Math.min(h * 0.62, w * 0.36);
    tctx.font = '600 ' + size + 'px Oswald, "Arial Narrow", sans-serif';
    tctx.textAlign = 'center';
    tctx.textBaseline = 'middle';
    // Ajusta el tamaño para ocupar ~88 % del ancho
    var measured = tctx.measureText('NOUS').width;
    if (measured > 0) {
      size = Math.min(size * (w * 0.88) / measured, h * 0.8);
      tctx.font = '600 ' + size + 'px Oswald, "Arial Narrow", sans-serif';
    }
    tctx.fillStyle = '#fff';
    tctx.fillText('NOUS', w / 2, h * 0.52);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.floor(window.innerWidth * dpr);
    var h = Math.floor(window.innerHeight * dpr);
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    drawText();
  }

  var mouse = [0.5, 0.5], target = [0.5, 0.5];
  window.addEventListener('pointermove', function (e) {
    target = [e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight];
  }, { passive: true });

  // Atenuación del fondo cuando aparece la interfaz (la controla app.js con data-dim)
  var dim = 0;

  window.addEventListener('resize', resize);
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawText);
  document.documentElement.classList.add('bg-ready');

  var start = performance.now();
  var visible = true;
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (visible) loop(); });

  function frame(now) {
    var want = document.body && document.body.classList.contains('is-ready') ? 1 : 0;
    dim += (want - dim) * 0.04;
    mouse[0] += (target[0] - mouse[0]) * 0.05;
    mouse[1] += (target[1] - mouse[1]) * 0.05;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, reduceMotion ? 12.0 : (now - start) / 1000);
    gl.uniform1f(uDim, dim);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  var raf = null;
  function loop() {
    if (raf) return;
    raf = requestAnimationFrame(function tick(now) {
      raf = null;
      frame(now);
      if (visible && !reduceMotion) loop();
      else if (reduceMotion && Math.abs(dim - (document.body.classList.contains('is-ready') ? 1 : 0)) > 0.01) loop();
    });
  }
  loop();
  if (reduceMotion) document.addEventListener('nous:ready', loop);
})();
