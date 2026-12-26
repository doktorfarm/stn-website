// Genom wokół mikroskopu: ideogramy 24 chromosomów i gęstość genów jako jedna siatka kostek (InstancedMesh).
// Każdy układ stoi w miejscu; między sekcjami cała mapa gaśnie i zapala się w nowym układzie.
import * as THREE from '../vendor/three.module.js';
import { CHROMOSOMES, GENES, FIELD_GENES } from './genomeData.js';

const TAU = Math.PI * 2;
const total = CHROMOSOMES.reduce((s, c) => s + c[1], 0), GAP = 14, span = total + GAP * CHROMOSOMES.length;
const longest = CHROMOSOMES[0][1], ZOOM = 10; // chromosom 11
const offset = []; CHROMOSOMES.reduce((s, c, i) => { offset[i] = s; return s + c[1] + GAP; }, 0);
const HBB_AT = GENES.HBB[1];

// Układ zwraca punkt na chromosomie `c` w miejscu `mb` oraz styczną, normalną i skalę. Jednostka: połowa wysokości pola.
// out: [x, y, z, tx, ty, tz, nx, ny, nz, skala długości na Mb, grubość]
const F = {
  ring(c, mb, P, o) {
    const a = Math.PI / 2 - (offset[c] + mb) / span * TAU, r = P.radius, x = Math.cos(a), y = Math.sin(a);
    set(o, r * x, r * y, -.35, y, -x, 0, x, y, 0, r * TAU / span, .075);
  },
  karyo(c, mb, P, o) { // kariogram po obu stronach mikroskopu, żeby go nie zasłaniał: cztery rzędy po 3 + 3, nad szkiełkiem
    const row = Math.floor(c / 6), col = c % 6, k = .27 / longest;
    set(o, (col < 3 ? -.86 + col * .17 : .5 + (col - 3) * .17), .9 - row * .35 - mb * k, -.2, 0, -1, 0, 1, 0, 0, k, .045);
  },
  zoom(c, mb, P, o) { // sam chromosom 11; gen HBB wjeżdża na oś optyczną
    const k = 5.4 / CHROMOSOMES[ZOOM][1], at = HBB_AT + (1 - P.pan) * CHROMOSOMES[ZOOM][1] * .24;
    if (c === ZOOM) set(o, (mb - at) * k, P.level, 0, 1, 0, 0, 0, 1, 0, k, .13);
    else set(o, ((c * 7) % 24 - 12) * .03, P.level, -1.5, 1, 0, 0, 0, 1, 0, 0, 0);
  },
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
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }), items.length);
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const group = new THREE.Group(); group.add(mesh);

  const labels = [];
  CHROMOSOMES.forEach(([name, len], c) => labels.push({ m: plate(name), c, mb: len / 2, on: { ring: 1, karyo: 1 }, size: .062, gene: null }));
  for (const [name, [c, mb, band]] of Object.entries(GENES)) labels.push({ m: plate(name, true), c, mb, on: { karyo: 1 }, size: .078, gene: name });
  labels.sort((a, b) => a.c - b.c || a.mb - b.mb); // od góry chromosomu, żeby podpisy sąsiednich genów dało się rozsunąć
  labels.push({ m: plate(`HBB  ${GENES.HBB[2]}`, true), c: GENES.HBB[0], mb: HBB_AT, on: { zoom: 1 }, size: .078, gene: 'HBB' });
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }), labels.length);
  pins.frustumCulled = false; group.add(pins);
  for (const l of labels) { l.m.renderOrder = 6; l.a = 0; group.add(l.m); }

  let lit = new Set(FIELD_GENES.map(g => g[0]));
  const o = new Float64Array(11), mtx = new THREE.Matrix4(), col = new THREE.Color();
  const T = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), Pp = new THREE.Vector3();

  let now = 'ring';
  function place(c, mb, P) {
    F[now](c, mb, P, o);
    Pp.set(o[0], o[1], o[2]); T.set(o[3], o[4], o[5]); Nn.set(o[6], o[7], o[8]);
    B.crossVectors(T, Nn);
  }

  // layout: układ sekcji, show: krycie całej mapy 0–1, dt: czas klatki, P: {radius, pan, level}, tone: kolory sekcji
  function update(layout, show, dt, P, tone, instant) {
    let moving = false; const zoom = +(layout === 'zoom'), fresh = layout !== now;
    now = layout; mesh.material.opacity = pins.material.opacity = show;
    items.forEach((it, i) => {
      place(it.c, it.mid, P);
      const long = Math.max(1e-5, it.len * o[9] * 1.03), thick = o[10];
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
    let row = -1, floor = 0; // najniższy podpis na bieżącym chromosomie
    labels.forEach((l, i) => {
      let a = l.on[layout] || 0;
      if (l.gene) a *= zoom ? Math.max(0, P.pan * 2 - 1) : +lit.has(l.gene); // HBB podpisujemy, gdy dojedzie pod obiektyw
      const d = a - l.a; l.a += instant || fresh ? d : d * (1 - Math.exp(-dt * 9)); if (Math.abs(d) > 4e-3) moving = true;
      const on = Math.max(0, l.a * 1.6 - .6);
      l.m.visible = on > .01; mtx.makeScale(0, 0, 0);
      if (l.m.visible) {
        place(l.c, l.mb, P);
        const th = o[10], size = l.size * (1 + .8 * zoom);
        l.m.scale.setScalar(size); l.m.material.opacity = on * show; l.m.material.color.copy(l.gene ? tone.pin : tone.text);
        if (l.gene) {
          const z = zoom, tip = l.mb * o[9] + .06 + .26 * P.pan; // podpis HBB stoi przed końcem chromosomu
          l.m.position.set(Pp.x - (z ? tip + l.m.userData.w * size / 2 : 0), Pp.y, Pp.z + .12);
          if (!z) {
            l.m.position.x += th / 2 + .02 + l.m.userData.w * size / 2;
            if (l.c === row) l.m.position.y = Math.min(l.m.position.y, floor - size); // odstęp od podpisu wyżej
            row = l.c; floor = l.m.position.y;
          }
          const h = z ? th * 1.7 : .02; // wskaźnik miejsca na chromosomie
          mtx.makeScale(z ? .022 : th * 1.5, h, .03).setPosition(Pp.x, Pp.y, Pp.z + .05);
        } else if (layout === 'ring') l.m.position.copy(Pp).addScaledVector(Nn, -th * 1.25);
        else { const [, len] = CHROMOSOMES[l.c]; place(l.c, len, P); l.m.position.set(Pp.x, Pp.y - .055, Pp.z); }
      }
      pins.setMatrixAt(i, mtx); pins.setColorAt(i, tone.pin);
    });
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = pins.instanceMatrix.needsUpdate = pins.instanceColor.needsUpdate = true;
    return moving;
  }
  return { group, update, highlight(field) { lit = new Set(field < 0 ? FIELD_GENES.map(g => g[0]) : FIELD_GENES[field]); } };
}
