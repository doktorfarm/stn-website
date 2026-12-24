// Scena: jeden mikroskop na całą stronę. Przewijanie rozkłada go na siedem modułów, obraca
// i składa z powrotem, a przewijanie w górę cofa każdy ruch. Początek i koniec oraz tempo ruchu
// pochodzą z choreografii stn-calibre-3d (MicroscopeScrollEngine.ts), środek jest dopasowany do sekcji.
import * as THREE from '../vendor/three.module.js';
import { buildStnMicroscopeAssembly } from './microscope.js';
import { createTextures } from './textures.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

// Klatka: pozycja kamery, punkt patrzenia, obrót modelu, rozsunięcie 0–1, wyróżniony moduł.
const key = (pos, at, yaw, explode, focus) => ({ v: [...pos, ...at, yaw, explode], focus });
const K = {
  hero: key([3.25, 1.98, 3.85], [0, 1.38, .08], -.22, 0),               // plik, 0%
  finale: key([-2.95, 1.88, 3.95], [0, 1.36, .06], .28 + TAU, 0)        // plik, 100%
};
const SECTIONS = {
  hero: [K.hero, key([3.05, 2.2, 3.7], [0, 1.55, .12], -.1, .22)],
  parts: [key([5.3, 2.5, 4.6], [0, 1.62, .28], -.34, 1), // „open” z pliku, dalej od kamery, żeby zmieścił się pod nawigacją
   
    key([2.3, 2.3, 3.3], [0, 1.95, .5], .14, .9, 'nosepiece'),
    key([3.6, 1.7, .9], [0, 1.4, -.5], -.58, .7, 'chassis-arm'),
    key([2.9, 1.5, 3.3], [0, .55, .2], -.2, .85, 'illuminator-base'),
    key([2.4, 3.6, 3.3], [0, 2.8, .3], .2, 1, 'ocular-head')],
  slide: [key([.5, 2.75, 3.1], [0, 1.3, 1.22], 0, 1, 'specimen-slide'), key([-.35, 2.6, 3.0], [0, 1.3, 1.22], 0, 1, 'specimen-slide')],
  guide: [key([5.2, 2.6, 4.6], [0, 1.62, .28], .6, 1), key([4.8, 2.4, 4.3], [0, 1.58, .25], TAU * .42, .75), key([4.2, 2.2, 4.1], [0, 1.5, .2], TAU * .72, .5), key([3.6, 1.95, 3.8], [0, 1.4, .1], TAU - .22, .12)],
  issc: [key([-3.3, 2.9, 4.4], [0, 1.52, .2], TAU - .1, .4), key([-4, 2.5, 4.1], [0, 1.52, .2], TAU + .5, .62)],
  join: [key([-2.95, 2.1, 4.2], [0, 1.4, .1], TAU - .5, .3), K.finale]
};
// Obudowa jest biała na ciemnym tle i petrolowa na jasnym.
const BODY = { hero: '#ffffff', parts: '#0b7088', slide: '#ffffff', guide: '#08687f', issc: '#0b7088', join: '#ffffff' };
for (const k in BODY) BODY[k] = new THREE.Color(BODY[k]);
const N = 8, M = N + 4; // wartości klatki, a po nich miejsce na ekranie: x, y, skala, dolna krawędź

function studio(renderer) { // softboxy ze źródła, rozjaśnione i ochłodzone pod kolory Eventora
  const s = new THREE.Scene(); s.background = new THREE.Color('#5d8792');
  const add = (w, h, pos, color, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 1.4, 0); s.add(m);
  };
  add(14, 2.4, [0, 9.5, 1.5], '#ffffff', 7.5); add(6.5, 5.2, [8.5, 4.6, 6.2], '#f5fafa', 4.4);
  add(5.5, 6.8, [-9, 4.2, -5.5], '#b4dfe6', 3.6); add(10, 1.6, [0, .4, 9.5], '#d8eff3', 1.6);
  add(8, 8, [-7.2, 3.2, 5.2], '#0a2630', 1); add(8, 8, [7.6, 2.8, -5.8], '#0a2630', 1);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .035).texture; g.dispose();
  return t;
}

export function startScene({ canvas, reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  const software = /SwiftShader|llvmpipe|Software|Basic Render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  renderer.shadowMap.enabled = !software; renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 80);
  scene.environment = studio(renderer); scene.environmentIntensity = .8;
  const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(4.5, 6.4, 4.2); sun.castShadow = !software;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .014;
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 4, bottom: -2.6, near: .8, far: 16 });
  const rim = new THREE.DirectionalLight('#d8eff3', 1.8); rim.position.set(-4.8, 4.4, -3.6);
  scene.add(sun, rim);

  const tex = createTextures(Math.min(renderer.capabilities.getMaxAnisotropy(), 8));
  // true: szkło bez osobnego przebiegu refrakcji, bo płótno jest przezroczyste
  const scope = buildStnMicroscopeAssembly(tex, true);
  scene.add(scope.root);

  const sections = [...document.querySelectorAll('[data-pose]')].map(el => ({
    el, name: el.dataset.pose, stage: el.querySelector('[data-stage]'), steps: [...el.querySelectorAll('[data-step]')]
  }));
  const ids = scope.modules.map(m => m.id);
  let W, H, dirty = true, last = 0, start = 0, cur = null;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }, at = new THREE.Vector3();

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 800 ? 2 : 1.75));
    renderer.setSize(W, H, false); cam.aspect = W / H; dirty = true;
    for (const x of sections) { const c = getComputedStyle(x.stage); x.pad = [parseFloat(c.paddingTop) || 0, parseFloat(c.paddingBottom) || 0]; }
  }

  function measure(sec) {
    const r = sec.el.getBoundingClientRect(), b = sec.stage.getBoundingClientRect(), keys = SECTIONS[sec.name];
    let s; // położenie między klatkami sekcji
    if (sec.steps.length) {
      const line = H * (W < 800 ? .68 : .5);
      const c = sec.steps.map(e => { const q = e.getBoundingClientRect(); return q.top + q.height / 2; });
      let i = 0; while (i < c.length - 1 && c[i + 1] < line) i++;
      const f = i < c.length - 1 ? clamp((line - c[i]) / (c[i + 1] - c[i])) : 0;
      s = i + ease(clamp((f - .2) / .6)); // przy akapicie kadr stoi, w połowie drogi przechodzi dalej
    } else s = ease(clamp((H * .5 - r.top) / r.height * 1.3 - .15)) * (keys.length - 1);
    s = Math.min(s, keys.length - 1);
    const i = Math.min(Math.floor(s), keys.length - 2), t = s - i, A = keys[i], B = keys[i + 1];
    const v = A.v.map((x, n) => mix(x, B.v[n], t)), focus = {};
    if (A.focus) focus[A.focus] = 1 - t;
    if (B.focus) focus[B.focus] = (focus[B.focus] || 0) + t;
    const [top, end] = sec.pad;
    v.push(b.left + b.width / 2, b.top + top + (b.height - top - end) / 2, Math.min(b.height - top - end, b.width * 1.15) / H);
    v.push(b.bottom - end);
    for (const id of ids) v.push(focus[id] || 0);
    return v;
  }

  function target() {
    // Granica między sekcjami przesuwa się od `from` do `to` wysokości okna i steruje przejściem.
    const small = W < 800, from = H * (small ? .46 : .9), to = H * (small ? .04 : .1);
    let i = 0;
    while (i < sections.length - 1 && sections[i + 1].el.getBoundingClientRect().top < from) i++;
    const t = i ? clamp((from - sections[i].el.getBoundingClientRect().top) / (from - to)) : 1;
    let v = measure(sections[i]);
    const e = reduced ? +(t > .5) : ease(t), prev = sections[Math.max(0, i - (t < 1))].name;
    if (t < 1) { const a = measure(sections[i - 1]); const low = Math.max(a[N + 3], v[N + 3]); v = v.map((x, n) => mix(a[n], x, e)); v[N + 3] = low; }
    if (reduced) { K.hero.v.forEach((x, n) => { v[n] = x; }); v.fill(0, M); } // bez rozkładania i obrotu
    return { v, prev, name: sections[i].name, t: t < 1 ? e : 1 };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!start) start = now;
    const intro = reduced ? 0 : 1 - clamp((now - start - 200) / 2200);
    if (!dirty && !intro) return;
    const T = target(), k = reduced ? 1 : 1 - Math.exp(-dt * 6.8);
    let moving = !!intro;
    if (!cur) cur = [...T.v];
    T.v.forEach((x, n) => {
      if (n >= N && n < M) { cur[n] = x; return; } // miejsce na ekranie idzie równo z przewijaniem
      const d = x - cur[n]; cur[n] += d * k; if (Math.abs(d) > 3e-4) moving = true;
    });
    mouse.sx += (mouse.x - mouse.sx) * k; mouse.sy += (mouse.y - mouse.sy) * k;
    if (Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 1e-3) moving = true;

    const c = cur, i = ease(intro), small = W < 800, fit = (small ? 1.14 : 1) / c[N + 2];
    scope.setExploded(clamp(c[7] + i)); // na wejściu mikroskop składa się z części
    scope.root.rotation.y = c[6] - i * 1.6;
    scope.turn(c[6] + c[0] * .2, c[7]);
    scope.setFocus(Object.fromEntries(ids.map((id, n) => [id, c[M + n]])));
    for (const m of scope.chassis) m.color.copy(BODY[T.prev]).lerp(BODY[T.name], T.t);
    at.set(c[3], c[4], c[5]);
    cam.position.set(c[0] + mouse.sx * .16, c[1] - mouse.sy * .1, c[2]).sub(at).multiplyScalar(fit).add(at);
    cam.lookAt(at);
    cam.setViewOffset(W, H, W / 2 - c[N], H / 2 - c[N + 1], W, H);
    // Na telefonie model nie wychodzi poza swoje pole, żeby nie zasłaniał tekstu
    const low = small ? clamp(c[N + 3], 0, H) : H;
    renderer.setScissorTest(false); renderer.clear();
    renderer.setScissor(0, H - low, W, low); renderer.setScissorTest(small);
    renderer.render(scene, cam);
    dirty = moving;
  }

  const wake = () => { dirty = true; };
  addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(resize).observe(canvas);
  new ResizeObserver(wake).observe(document.body);
  if (matchMedia('(hover: hover)').matches && !reduced) addEventListener('pointermove', e => {
    mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; dirty = true;
  }, { passive: true });

  resize(); requestAnimationFrame(frame);
  return { label(text) { tex.writeLabel(text); dirty = true; } };
}
