// Genom wokół mikroskopu: ideogramy 24 chromosomów i gęstość genów jako jedna siatka kostek (InstancedMesh).
// Każda sekcja ma swój układ. Przewijanie zmienia wagi układów, a każdy chromosom dogania je we własnym tempie.
import * as THREE from '../vendor/three.module.js';
import { CHROMOSOMES, GENES, FIELD_GENES } from './genomeData.js';

const TAU = Math.PI * 2, LAYOUTS = ['ring', 'helix', 'karyo', 'zoom', 'orbit', 'globe'];
const total = CHROMOSOMES.reduce((s, c) => s + c[1], 0), GAP = 14, span = total + GAP * CHROMOSOMES.length;
const longest = CHROMOSOMES[0][1], ZOOM = 10; // chromosom 11
const offset = []; CHROMOSOMES.reduce((s, c, i) => { offset[i] = s; return s + c[1] + GAP; }, 0);
const front = z => 1 - .72 * Math.min(1, Math.max(0, z * 2.2 + .3)); // przed mikroskopem genom jest cienką linią
const HBB_AT = GENES.HBB[1];

// Układ zwraca punkt na chromosomie `c` w miejscu `mb` oraz styczną, normalną i skalę. Jednostka: połowa wysokości pola.
// out: [x, y, z, tx, ty, tz, nx, ny, nz, skala długości na Mb, grubość]
const F = {
  ring(c, mb, P, o) {
    const a = Math.PI / 2 - (offset[c] + mb) / span * TAU + P.spin, r = P.radius, x = Math.cos(a), y = Math.sin(a);
    set(o, r * x, r * y, -.35, y, -x, 0, x, y, 0, r * TAU / span, .075);
  },
  helix(c, mb, P, o) { // dwie nici: chromosomy parzyste i nieparzyste
    const half = c % 2, u = (offset[c] + mb) / span, a = u * TAU * 3.5 + half * Math.PI + P.spin * 1.6, r = .95, x = Math.cos(a), z = Math.sin(a);
    const L = Math.hypot(r * TAU * 3.5, 1.9);
    set(o, r * x, .95 - 1.9 * u, r * z, -z * r * TAU * 3.5 / L, -1.9 / L, x * r * TAU * 3.5 / L, 0, 1, 0, L / span, .052 * front(z));
  },
  karyo(c, mb, P, o) { // kariogram: dwa rzędy po dwanaście
    const row = c < 12 ? 0 : 1, col = c % 12, k = .8 / longest;
    set(o, (col - 5.5) * .19, (row ? -.12 : .92) - mb * k, -1.1, 0, -1, 0, 1, 0, 0, k, .06);
  },
  zoom(c, mb, P, o) { // sam chromosom 11; gen HBB wjeżdża na oś optyczną
    const k = 5.4 / CHROMOSOMES[ZOOM][1], at = HBB_AT + (1 - P.pan) * CHROMOSOMES[ZOOM][1] * .24;
    if (c === ZOOM) set(o, (mb - at) * k, P.level, 0, 1, 0, 0, 0, 1, 0, k, .13);
    else set(o, ((c * 7) % 24 - 12) * .03, P.level, -1.5, 1, 0, 0, 0, 1, 0, 0, 0);
  },
  orbit(c, mb, P, o) { // pierścień położony wokół mikroskopu
    const a = -(offset[c] + mb) / span * TAU + P.spin * 1.4, r = .98, x = Math.cos(a), z = Math.sin(a), t = .3;
    set(o, r * x, -.1 + r * z * -t + x * .16, r * z, z, x * t - z * .16, -x, 0, 1, 0, r * TAU / span, .075 * front(z));
  },
  globe(c, mb, P, o) { // chromosomy jako południki
    const a = c / 24 * TAU + P.spin * 1.2, u = (mb - CHROMOSOMES[c][1] / 2) / longest * 2.5, r = .98;
    const cu = Math.cos(u), su = Math.sin(u), x = Math.cos(a), z = Math.sin(a);
    set(o, r * cu * x, -r * su, r * cu * z, -su * x, -cu, -su * z, -z, 0, x, 2.5 * r / longest, .05 * front(z));
  }
};
function set(o, ...v) { for (let i = 0; i < 11; i++) o[i] = v[i]; }

function plate(text, bold) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'), font = `${bold ? 700 : 600} 56px "Mona Sans", sans-serif`;
  x.font = font; const w = Math.ceil(x.measureText(text).width) + 12;
  cv.width = w; cv.height = 72; x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 6, 38);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 72, 1), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }));
  m.userData.w = w / 72; return m;
}

export function buildGenome() {
  const items = [];
  CHROMOSOMES.forEach(([, len, bands, genes], c) => {
    let from = 0;
    for (const [to, stain] of bands) { items.push({ c, mid: (from + to) / 2, len: to - from, stain, bar: 0 }); from = to; }
    genes.forEach((n, i) => { const a = i * 5, b = Math.min(len, a + 5); if (n && b - a > .5) items.push({ c, mid: (a + b) / 2, len: (b - a) * .72, stain: 0, bar: Math.min(1, n / (b - a) / 32) }); });
  });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), items.length);
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const group = new THREE.Group(); group.add(mesh);

  const labels = [];
  CHROMOSOMES.forEach(([name, len], c) => labels.push({ m: plate(name), c, mb: len / 2, on: { ring: 1, karyo: 1, orbit: 0 }, size: .062, gene: null }));
  for (const [name, [c, mb, band]] of Object.entries(GENES)) labels.push({ m: plate(`${name}  ${band}`, true), c, mb, on: { karyo: 1, zoom: +(name === 'HBB') }, size: .078, gene: name });
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), labels.length);
  pins.frustumCulled = false; group.add(pins);
  for (const l of labels) { l.m.renderOrder = 6; l.a = 0; group.add(l.m); }

  const w = CHROMOSOMES.map(() => Object.fromEntries(LAYOUTS.map(n => [n, 0]))), wake = CHROMOSOMES.map(() => 0);
  let lit = new Set(FIELD_GENES.map(g => g[0]));
  const o = new Float64Array(11), acc = new Float64Array(11), mtx = new THREE.Matrix4(), col = new THREE.Color();
  const T = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), Pp = new THREE.Vector3();

  function place(c, mb, P) { // średnia ważona układów, z lekkim rozrzutem w połowie przejścia
    acc.fill(0); let top = 0;
    for (const n of LAYOUTS) {
      const k = w[c][n]; if (k < .002) continue; if (k > top) top = k;
      F[n](c, mb, P, o); for (let i = 0; i < 11; i++) acc[i] += o[i] * k;
    }
    const s = 1 + (1 - top) * (.35 + .25 * Math.sin(c * 2.4)) + P.intro * (1.2 + Math.sin(c * 5.1));
    Pp.set(acc[0] * s, acc[1] * s, acc[2] * s);
    T.set(acc[3], acc[4], acc[5]); if (T.lengthSq() < 1e-6) T.set(1, 0, 0); T.normalize();
    Nn.set(acc[6], acc[7], acc[8]).addScaledVector(T, -Nn.dot(T)); if (Nn.lengthSq() < 1e-6) Nn.set(T.y, -T.x, .01); Nn.normalize();
    B.crossVectors(T, Nn);
  }

  // target: wagi układów, dt: czas klatki, P: {spin, radius, pan, level, intro}, tone: kolory sekcji
  function update(target, dt, P, tone, instant) {
    let moving = false;
    CHROMOSOMES.forEach((_, c) => {
      const k = instant ? 1 : 1 - Math.exp(-dt * (3.2 + 5 * ((c * 7) % 24) / 24));
      for (const n of LAYOUTS) { const d = (target[n] || 0) - w[c][n]; w[c][n] += d * k; if (Math.abs(d) > 1e-3) moving = true; }
    });
    items.forEach((it, i) => {
      place(it.c, it.mid, P);
      const long = Math.max(1e-5, it.len * acc[9] * 1.03), thick = acc[10];
      let h = thick, at = 0;
      if (it.bar) { h = Math.max(1e-5, it.bar * thick * 2.6); at = thick * .72 + h / 2; }
      else if (it.stain === -1) h = thick * .5; else if (it.stain === -3) h = thick * .4;
      h = Math.max(1e-5, h);
      const deep = Math.max(1e-5, thick * (it.bar ? .3 : .45));
      mtx.set(T.x * long, Nn.x * h, B.x * deep, Pp.x + Nn.x * at, T.y * long, Nn.y * h, B.y * deep, Pp.y + Nn.y * at, T.z * long, Nn.z * h, B.z * deep, Pp.z + Nn.z * at, 0, 0, 0, 1);
      mesh.setMatrixAt(i, mtx);
      if (it.bar) col.copy(tone.bar); else if (it.stain === -1) col.copy(tone.cen); else col.copy(tone.lo).lerp(tone.hi, it.stain < 0 ? .5 : it.stain / 100);
      mesh.setColorAt(i, col);
    });
    labels.forEach((l, i) => {
      let a = 0; for (const n in l.on) a += l.on[n] * w[l.c][n];
      if (l.gene && !(l.gene === 'HBB' && w[l.c].zoom > .5)) a *= +lit.has(l.gene) * (1 - w[l.c].zoom);
      const d = a - l.a; l.a += instant ? d : d * (1 - Math.exp(-dt * 9)); if (Math.abs(d) > 4e-3) moving = true;
      const show = Math.max(0, l.a * 1.6 - .6);
      l.m.visible = show > .01; mtx.makeScale(0, 0, 0);
      if (l.m.visible) {
        place(l.c, l.mb, P);
        const th = acc[10], ring = w[l.c].ring, big = 1 + .8 * w[l.c].zoom, size = l.size * big;
        l.m.scale.setScalar(size); l.m.material.opacity = show; l.m.material.color.copy(l.gene ? tone.pin : tone.text);
        if (l.gene) {
          const z = l.gene === 'HBB' && w[l.c].zoom > .5, tip = l.mb * acc[9] + .06 + .26 * P.pan; // podpis HBB stoi przed końcem chromosomu
          l.m.position.set(Pp.x - (z ? tip + l.m.userData.w * size / 2 : 0), Pp.y, Pp.z + .12);
          if (!z) l.m.position.x += th / 2 + .02 + l.m.userData.w * size / 2;
          const h = z ? th * 1.7 : .02; // wskaźnik miejsca na chromosomie
          mtx.makeScale(z ? .022 : th * 1.5, h, .03).setPosition(Pp.x, Pp.y, Pp.z + .05);
        } else if (ring > .5) l.m.position.copy(Pp).addScaledVector(Nn, -th * 1.25);
        else { const [, len] = CHROMOSOMES[l.c]; place(l.c, len, P); l.m.position.set(Pp.x, Pp.y - .055, Pp.z); }
      }
      pins.setMatrixAt(i, mtx); pins.setColorAt(i, tone.pin);
    });
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = pins.instanceMatrix.needsUpdate = pins.instanceColor.needsUpdate = true;
    return moving;
  }
  return { group, update, highlight(field) { lit = new Set(field < 0 ? FIELD_GENES.map(g => g[0]) : FIELD_GENES[field]); } };
}
