// Scena: mikroskop, a w Poradniku i ISSC obiekty z props.js. Zasada: w danej chwili rusza się jedna rzecz.
// Obiekt stoi w stałym miejscu okna, cały pod nawigacją; przewija się tło i tekst. Na granicy jeden maleje, a po nim rośnie następny.
// Przy kolejnych akapitach wysuwa się jedna część, a kamera prawie stoi. Mapa genomu jest tylko tam,
// gdzie o niej mowa, i między sekcjami gaśnie, zanim pojawi się następna.
import * as THREE from '../vendor/three.module.js';
import { buildStnMicroscopeAssembly } from './microscope.js';
import { createTextures } from './textures.js';
import { buildGenome } from './genome.js';
import { buildProps } from './props.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

// Klatka: pozycja kamery, punkt patrzenia, obrót modelu, rozsunięcie 0–1, wysunięta część, obiekt.
const key = (pos, at, yaw, explode, focus, kind = 'scope') => ({ v: [...pos, ...at, yaw, explode], focus, kind });
const prop = (kind, yaw, open = 0) => key([1.1, 1.95, 5.3], [0, 1.4, 0], yaw, open, undefined, kind);
const K = {
  hero: key([3.25, 1.98, 3.85], [0, 1.38, .08], -.22, 0),
  finale: key([-2.95, 1.88, 3.95], [0, 1.36, .06], .28, 0)
};
const PARTS_CAM = [[4.7, 2.3, 4.5], [0, 1.4, .1]];
const SECTIONS = {
  hero: [K.hero, K.hero],
  parts: [key(...PARTS_CAM, -.3, .55), ...['nosepiece', 'chassis-arm', 'illuminator-base', 'ocular-head'].map(id => key(...PARTS_CAM, -.3, 0, id))],
  slide: [key([.5, 2.5, 5], [0, 1.36, .3], .1, 0, 'specimen-slide'), key([.5, 2.5, 5], [0, 1.36, .3], .1, 0, 'specimen-slide')],
  gene: [key([.7, 1.75, 5.2], [0, 1.36, .1], -.15, 0), key([.7, 1.75, 5.2], [0, 1.36, .1], -.15, 0)],
  guide: [prop('book', .1), prop('book', .1, 1), prop('lab', .1), prop('paper', .1)],
  issc: [prop('podium', -.15), prop('podium', .15)],
  join: [K.finale, K.finale]
};
// Obudowa jest biała na ciemnym tle i kobaltowa na jasnym.
const BODY = { hero: '#ffffff', parts: '#2b45e6', slide: '#ffffff', gene: '#ffffff', join: '#ffffff' };
for (const k in BODY) BODY[k] = new THREE.Color(BODY[k]);
// Układ genomu w sekcji i jego kolory: jasne prążki, ciemne prążki, centromer, słupki gęstości genów, podpisy, geny.
const COBALT = ['#4d64ee', '#dfe5ff', '#93a3ff', '#93a3ff', '#ffffff', '#ffffff'];
const GENOME = { // sekcje bez wpisu pokazują sam mikroskop
  hero: ['ring', COBALT], slide: ['karyo', ['#1c2857', '#7d8fff', '#48546f', '#303b60', '#93a3ff', '#ffffff']], gene: ['zoom', COBALT], join: ['ring', COBALT]
};
const PARTS = ['lo', 'hi', 'cen', 'bar', 'text', 'pin'];
for (const k in GENOME) GENOME[k][1] = GENOME[k][1].map(c => new THREE.Color(c));
const N = 8, M = N + 6; // wartości klatki, a po nich miejsce na ekranie: x, y, skala, dolna krawędź, wysokość, szerokość

function studio(renderer) { // softboxy ze źródła, rozjaśnione i ochłodzone pod kolory Eventora
  const s = new THREE.Scene(); s.background = new THREE.Color('#6f7fb8');
  const add = (w, h, pos, color, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 1.4, 0); s.add(m);
  };
  add(14, 2.4, [0, 9.5, 1.5], '#ffffff', 7.5); add(6.5, 5.2, [8.5, 4.6, 6.2], '#f6f8fd', 4.4);
  add(5.5, 6.8, [-9, 4.2, -5.5], '#b3c0ff', 3.6); add(10, 1.6, [0, .4, 9.5], '#cdd6ff', 1.6);
  add(8, 8, [-7.2, 3.2, 5.2], '#0f1a3a', 1); add(8, 8, [7.6, 2.8, -5.8], '#0f1a3a', 1);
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
  const rim = new THREE.DirectionalLight('#cdd6ff', 1.8); rim.position.set(-4.8, 4.4, -3.6);
  scene.add(sun, rim);

  const tex = createTextures(Math.min(renderer.capabilities.getMaxAnisotropy(), 8));
  // true: szkło bez osobnego przebiegu refrakcji, bo płótno jest przezroczyste
  const scope = buildStnMicroscopeAssembly(tex, true);
  scene.add(scope.root);
  const models = { scope: { root: scope.root }, ...buildProps() };
  for (const k in models) if (k !== 'scope') { const g = new THREE.Group(); g.add(models[k].root); models[k].root = g; scene.add(g); }
  const genome = buildGenome(), tone = Object.fromEntries(PARTS.map(n => [n, new THREE.Color()])), axis = new THREE.Vector3();
  scene.add(genome.group); let pan = 0;

  const sections = [...document.querySelectorAll('[data-pose]')].map(el => ({
    el, name: el.dataset.pose, stage: el.querySelector('[data-stage]'), steps: [...el.querySelectorAll('[data-step]')]
  }));
  const footer = document.querySelector('footer'), ids = scope.modules.map(m => m.id);
  let W, H, dirty = true, last = 0, start = 0, cur = null, kind = '', size = 0;
  // Narożniki wszystkich brył każdego obiektu: z nich liczymy, ile miejsca naprawdę zajmuje na ekranie
  for (const k in models) {
    models[k].hull = [];
    models[k].root.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.computeBoundingBox(); const { min, max } = o.geometry.boundingBox;
      const pts = []; for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) pts.push(new THREE.Vector3(x, y, z));
      models[k].hull.push([o, pts]);
    });
  }
  const spot = new THREE.Vector3();
  function bounds(root) { // [lewa, górna, prawa, dolna] w pikselach okna
    const r = [1e9, 1e9, -1e9, -1e9]; root.root.updateMatrixWorld(true); cam.updateMatrixWorld();
    for (const [o, pts] of root.hull) if (o.visible) for (const p of pts) {
      spot.copy(p).applyMatrix4(o.matrixWorld).project(cam); const x = (spot.x + 1) / 2 * W, y = (1 - spot.y) / 2 * H;
      r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y);
    }
    return r;
  }
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }, at = new THREE.Vector3();

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 800 ? 2 : 1.75));
    renderer.setSize(W, H, false); cam.aspect = W / H; dirty = true;
    for (const x of sections) { const c = getComputedStyle(x.stage); x.pad = [parseFloat(c.paddingTop) || 0, parseFloat(c.paddingBottom) || 0]; }
  }

  // Pole obiektu w oknie: środek, wysokość i dolna krawędź. Sekcja, która wjeżdża, dostaje od razu miejsce docelowe.
  function field(sec) {
    const b = sec.stage.getBoundingClientRect(), small = W < 800, [pt, pb] = sec.pad;
    const pin = b.top - (sec.el.querySelector('.pin') || sec.stage).getBoundingClientRect().top; // miejsce po przyklejeniu
    let top = pin, end = pin + b.height;
    // Na telefonie hero stoi pod tekstem, a nowy obiekt wjeżdża razem ze swoją sekcją i dopiero u góry staje
    if (small && ['hero', 'guide', 'issc'].includes(sec.name)) top = Math.max(pin, b.top);
    if (small && sec.name === 'join') top = b.top;
    if (sec.name === 'gene' && (small || sec.el.classList.contains('flow'))) top = Math.min(pin, b.top); // tekst jedzie razem z polem
    end = top + b.height;
    if (!small && sec.name === 'join') end = Math.min(end, footer.getBoundingClientRect().top); // nad stopką maleje
    const h = Math.max(1, end - pb - top - pt);
    return [b.left + b.width / 2, top + pt + h / 2, Math.min(h, b.width * 1.15) / H, end - pb, h, b.width];
  }

  function measure(sec) {
    const r = sec.el.getBoundingClientRect(), keys = SECTIONS[sec.name];
    let s; // położenie między klatkami sekcji
    if (sec.steps.length) {
      const line = H * (W < 800 ? .68 : .5);
      const c = sec.steps.map(e => { const q = e.getBoundingClientRect(); return q.top + q.height / 2; });
      let i = 0; while (i < c.length - 1 && c[i + 1] < line) i++;
      const f = i < c.length - 1 ? clamp((line - c[i]) / (c[i + 1] - c[i])) : 0;
      s = i + ease(clamp((f - .2) / .6)); // przy akapicie kadr stoi, w połowie drogi przechodzi dalej
    } else s = ease(clamp((H * .5 - r.top) / r.height * 1.3 - .15)) * (keys.length - 1);
    s = Math.min(s, keys.length - 1); if (reduced) s = Math.round(s);
    const i = Math.min(Math.floor(s), keys.length - 2), t = s - i, A = keys[i], B = keys[i + 1], near = t < .5 ? A : B;
    const same = A.kind === B.kind, focus = {};
    const v = same ? A.v.map((x, n) => mix(x, B.v[n], t)) : [...near.v];
    // Poprzednia część najpierw wraca na miejsce, dopiero potem wysuwa się następna
    if (A.focus === B.focus) { if (A.focus) focus[A.focus] = 1; }
    else { if (A.focus) focus[A.focus] = ease(clamp(1 - 2 * t)); if (B.focus) focus[B.focus] = ease(clamp(2 * t - 1)); }
    v.push(...field(sec));
    for (const id of ids) v.push(focus[id] || 0);
    if (reduced && near.kind === 'scope') { K.hero.v.forEach((x, n) => { v[n] = x; }); v.fill(0, M); } // bez rozkładania
    return { v, kind: near.kind, grow: same ? 1 : Math.abs(2 * t - 1) };
  }

  function target() {
    // Granica między sekcjami przesuwa się od `from` do `to` wysokości okna i steruje przejściem.
    // Na telefonie wymiana obiektu trwa, gdy pole nowej sekcji jest już w oknie, żeby nie zostawało puste.
    const small = W < 800, sort = n => SECTIONS[sections[n].name].at(-1).kind;
    const span = n => !small ? [.92, .3] : n && sort(n - 1) !== SECTIONS[sections[n].name][0].kind ? [.8, .25] : [.46, .04];
    let i = 0;
    while (i < sections.length - 1 && sections[i + 1].el.getBoundingClientRect().top < H * span(i + 1)[0]) i++;
    const [from, to] = span(i).map(x => x * H);
    const t = i ? clamp((from - sections[i].el.getBoundingClientRect().top) / (from - to)) : 1;
    const e = reduced ? +(t > .5) : ease(t), b = measure(sections[i]);
    const edge = i ? sections[i].el.getBoundingClientRect().top / H : 0;
    if (t === 1) return { ...b, prev: sections[i].name, name: sections[i].name, t: 1, edge };
    const a = measure(sections[i - 1]), names = { prev: sections[i - 1].name, name: sections[i].name, t: e, edge };
    if (a.kind === b.kind) {
      const v = b.v.map((x, n) => mix(a.v[n], x, e)); v[N + 3] = Math.max(a.v[N + 3], b.v[N + 3]);
      return { v, kind: b.kind, grow: Math.min(a.grow, b.grow), ...names };
    }
    const c = e < .5 ? a : b;
    return { ...c, grow: c.grow * clamp(Math.abs(2 * e - 1) * 1.15), ...names };
  }

  function tick(now) { requestAnimationFrame(tick); frame(now); }
  function frame(now) {
    if (document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!start) start = now;
    const intro = reduced ? 0 : 1 - clamp((now - start - 150) / 1400);
    if (!dirty && !intro) return;
    const T = target(), k = reduced ? 1 : 1 - Math.exp(-dt * 6.8);
    let moving = !!intro;
    if (kind !== T.kind) { cur = [...T.v]; size = kind ? 0 : 1; kind = T.kind; } // nowy obiekt zaczyna od zera w swoim kadrze
    size += (T.grow - size) * (reduced ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(T.grow - size) > 1e-3) moving = true;
    T.v.forEach((x, n) => {
      if (n >= N && n < M) { cur[n] = x; return; } // miejsce na ekranie idzie równo z przewijaniem
      const d = x - cur[n]; cur[n] += d * k; if (Math.abs(d) > 3e-4) moving = true;
    });
    mouse.sx += (mouse.x - mouse.sx) * k; mouse.sy += (mouse.y - mouse.sy) * k;
    if (Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 1e-3) moving = true;

    const gene = sections.find(x => x.name === 'gene'), box = gene.el.getBoundingClientRect();
    const goal = reduced ? 1 : gene.el.classList.contains('flow') ? clamp(1 - box.top / H * 1.6) : clamp(-box.top / (box.height - H) / .38);
    pan += (goal - pan) * k; if (Math.abs(goal - pan) > 1e-3) moving = true;

    const c = cur, i = ease(intro), small = W < 800, fit = (small ? 1.14 : 1) / c[N + 2];
    at.set(c[3], c[4], c[5]);
    for (const k in models) models[k].root.visible = k === kind && size > .01;
    const model = models[kind].root; // maleje i rośnie wokół środka kadru
    model.scale.setScalar(Math.max(.01, size)); model.position.copy(at).multiplyScalar(1 - size); model.rotation.y = c[6];
    if (kind === 'scope') {
      scope.setExploded(clamp(c[7] + i * .6)); // na wejściu mikroskop składa się z części
      scope.turn(c[6], 0);
      scope.setFocus(Object.fromEntries(ids.map((id, n) => [id, c[M + n]])));
      for (const m of scope.chassis) m.color.copy(BODY[T.prev] || BODY[T.name]).lerp(BODY[T.name] || BODY[T.prev], T.t);
    } else models[kind].set(c[7]);
    const aim = (far, dx, dy) => {
      cam.position.set(c[0] + mouse.sx * .16, c[1] - mouse.sy * .1, c[2]).sub(at).multiplyScalar(fit * far).add(at);
      cam.lookAt(at); cam.setViewOffset(W, H, W / 2 - c[N] - dx, H / 2 - c[N + 1] - dy, W, H);
    };
    aim(1, 0, 0);
    // Cokolwiek wystaje poza pole (niskie okno, wysunięta część), wraca do niego: najpierw dalej od kamery, potem przesunięcie
    const pad = small ? 4 : 12, hi = c[N + 1] - c[N + 4] / 2 + pad, lo = c[N + 1] + c[N + 4] / 2 - pad, le = c[N] - c[N + 5] / 2, ri = c[N] + c[N + 5] / 2;
    let q = bounds(models[kind]), far = 1;
    for (let n = 0; n < 2; n++) {
      const over = Math.max((q[3] - q[1]) / Math.max(1, lo - hi), (q[2] - q[0]) / Math.max(1, ri - le));
      if (over > 1) { far *= over * 1.01; aim(far, 0, 0); q = bounds(models[kind]); }
    }
    aim(far, Math.max(0, le - q[0]) - Math.max(0, q[2] - ri), Math.max(0, hi - q[1]) - Math.max(0, q[3] - lo));
    // Genom stoi w płaszczyźnie kadru, na wysokości modelu. Jednostka to połowa pola sceny.
    const unit = .325 * Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]);
    genome.group.position.copy(at); genome.group.quaternion.copy(cam.quaternion); genome.group.scale.setScalar(unit);
    axis.set(0, 1.12, .28).sub(at).applyQuaternion(cam.quaternion.clone().invert());
    // Stara mapa gaśnie, gdy granica sekcji wjeżdża w okno, nowa zapala się, gdy granica minie pole. Na wejściu czeka na mikroskop.
    const [y1, y2, y3, y4] = small ? [.46, .36, .1, .02] : [.99, .84, .1, .01], old = T.edge > y2;
    const map = GENOME[old ? T.prev : T.name];
    const show = clamp(old ? (T.edge - y2) / (y1 - y2) : (y3 - T.edge) / (y3 - y4)) * clamp(1 - intro / .3) * (kind === 'scope' ? clamp(size) : 0); // bez mikroskopu nie ma mapy
    genome.group.visible = !!map && show > 0;
    if (genome.group.visible) {
      PARTS.forEach((n, j) => tone[n].copy(map[1][j]));
      if (genome.update(map[0], show, dt, { radius: .8, pan: ease(pan), level: axis.y / unit }, tone, reduced)) moving = true;
    }
    dirty = moving;
    // Na telefonie model nie wychodzi poza swoje pole, żeby nie zasłaniał tekstu
    const low = small ? clamp(c[N + 3], 0, H) : H;
    renderer.setScissorTest(false); renderer.clear();
    renderer.setScissor(0, H - low, W, low); renderer.setScissorTest(small);
    renderer.render(scene, cam);
  }

  const wake = () => { dirty = true; };
  addEventListener('scroll', wake, { passive: true });
  // Zmiana rozmiaru czyści płótno, więc rysujemy od razu, inaczej obiekt migałby przy każdym ruchu krawędzi okna
  new ResizeObserver(() => { resize(); if (start) frame(performance.now()); }).observe(canvas);
  new ResizeObserver(wake).observe(document.body);
  if (matchMedia('(hover: hover)').matches && !reduced) addEventListener('pointermove', e => {
    mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; dirty = true;
  }, { passive: true });

  resize(); requestAnimationFrame(tick);
  return { field(n) { genome.highlight(n); dirty = true; }, label(text) { tex.writeLabel(text); dirty = true; } };
}
