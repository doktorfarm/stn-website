// Obiekty, które zastępują mikroskop tam, gdzie mowa o czymś innym: książka (poradnik), stół badacza,
// artykuł i mównica z ekranem (ISSC). Każdy stoi wokół punktu (0, 1.4, 0) i mieści się w polu mikroskopu.
import * as THREE from '../vendor/three.module.js';

const BLUE = '#2b45e6', INK = '#0f1a3a', NAVY = '#1c2857', SOFT = '#93a3ff', PALE = '#dfe5fb', WHITE = '#ffffff';
const mat = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .04, ...more });
const LIT = { emissive: '#dfe5fb', emissiveIntensity: .35 }; // biel, która przy tym oświetleniu nie szarzeje
const glass = () => new THREE.MeshPhysicalMaterial({ color: '#eef1ff', roughness: .06, transparent: true, opacity: .34, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });

function add(parent, geo, material, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material); m.position.set(...pos); m.rotation.set(...rot);
  m.castShadow = !material.transparent; m.receiveShadow = true; parent.add(m); return m;
}
function slab(w, h, d, r = .04) { // płyta o zaokrąglonych rogach, środek w (0, 0, 0)
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const b = Math.min(.012, d / 4);
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, b - d / 2);
}
// Zadrukowana powierzchnia: `draw` dostaje kontekst 2D z jednostką 1/100 szerokości.
function print(parent, w, h, pos, draw, rot) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w);
  const x = cv.getContext('2d'); x.scale(10.24, 10.24); x.textBaseline = 'alphabetic';
  draw({
    fill(c, ...r) { x.fillStyle = c; x.fillRect(...r); },
    text(s, px, py, size, c = INK, weight = 700, stretch = 'expanded') { x.fontStretch = stretch; x.font = `${weight} ${size}px "Mona Sans", sans-serif`; x.fillStyle = c; x.fillText(s, px, py); },
    lines(px, py, len, n, c = '#b9c2dd', gap = 5) { for (let i = 0; i < n; i++) { x.fillStyle = c; x.fillRect(px, py + i * gap, i === n - 1 ? len * .6 : len - (i * 7 % 5), 1.5); } }
  }, 100 * h / w);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = add(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }), pos, rot); m.castShadow = false; return m;
}

function book() { // zamknięta pokazuje okładkę, set(1) otwiera ją na pierwszych stronach
  const root = new THREE.Group(), W = 1.2, H = 1.72, cover = mat(BLUE, { roughness: .4 }), page = mat('#f4f6ff', { roughness: .9, ...LIT });
  const half = side => {
    const g = new THREE.Group(); root.add(g);
    add(g, slab(W + .06, H + .1, .04), cover, [side * (W / 2 + .01), 0, -.13]);
    add(g, slab(W, H, .1, .02), page, [side * W / 2, 0, -.055]);
    return g;
  };
  const left = half(-1), right = half(1);
  const spine = add(root, slab(.05, H + .1, .26, .02), cover, [0, 0, 0]);
  print(left, W + .02, H + .06, [-W / 2 - .01, 0, -.1515], (p, h) => {
    p.fill(BLUE, 0, 0, 100, h); p.fill(SOFT, 0, h - 30, 100, 1.2);
    ['Pomysł.', 'Badanie.', 'Publikacja.'].forEach((s, i) => p.text(s, 9, 28 + i * 16, 14, WHITE, 780));
    p.text('Poradnik naukowy dla studentów', 9, h - 17, 5, PALE, 600, 'normal'); p.text('kierunków medycznych', 9, h - 10, 5, PALE, 600, 'normal');
  }, [0, Math.PI, 0]);
  print(left, W - .02, H - .02, [-W / 2, 0, .0005], p => {
    p.fill('#fbfcff', 0, 0, 100, 150); p.text('Pytanie', 10, 24, 12); p.text('badawcze', 10, 37, 12); p.text('?', 34, 112, 74, BLUE, 800); p.lines(10, 124, 78, 3);
  });
  print(right, W - .02, H - .02, [W / 2, 0, .0005], p => {
    p.fill('#fbfcff', 0, 0, 100, 150); p.text('Co już', 10, 24, 12); p.text('wiadomo', 10, 37, 12);
    for (let i = 0; i < 4; i++) { p.fill(i ? SOFT : BLUE, 10, 50 + i * 23, 7, 7); p.lines(22, 50 + i * 23, 66, 3); }
  });
  return { root, set(open) {
    left.rotation.y = Math.PI * (1 - open) + .16 * open; right.rotation.y = -.16 * open;
    spine.position.z = -.13 * open; spine.visible = open < .5;
    root.position.set(-W / 2 * (1 - open), 1.4, 0); root.scale.setScalar(1.2 - .14 * open);
  } };
}

function lab() { // kolba i probówki; słupki płynu rosną jak wykres
  const root = new THREE.Group(), g = glass(), fluid = [mat(BLUE, { roughness: .25 }), mat(SOFT, { roughness: .25 }), mat('#4d64ee', { roughness: .25 })];
  const turn = (pts, m, pos) => add(root, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 48), m, pos);
  const F = [-.62, .5, .25]; // kolba stożkowa
  turn([[0, 0], [.52, 0], [.58, .05], [.55, .16], [.2, .98], [.17, 1.08], [.17, 1.5], [.215, 1.53], [.2, 1.56]], g, F).renderOrder = 2;
  turn([[0, .03], [.5, .03], [.545, .08], [.52, .16], [.36, .56], [0, .56]], fluid[0], F);
  for (let i = 0; i < 4; i++) add(root, new THREE.TorusGeometry(.5 - i * .072, .006, 6, 40, 1.1), mat(WHITE), [F[0], F[1] + .28 + i * .17, F[2]], [Math.PI / 2, 0, .9]);
  const R = [.55, .5, -.1], dark = mat(NAVY, { roughness: .4 }); // statyw
  add(root, slab(1.5, .5, .1, .06), dark, [R[0], R[1] + .05, R[2]], [Math.PI / 2, 0, 0]);
  add(root, slab(1.5, .5, .07, .06), dark, [R[0], R[1] + 1.02, R[2]], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) add(root, new THREE.CylinderGeometry(.03, .03, 1, 16), mat(SOFT, { metalness: .3, roughness: .3 }), [R[0] + s * .67, R[1] + .53, R[2]]);
  [.35, .55, .8, 1.12].forEach((h, i) => {
    const p = [R[0] - .48 + i * .32, R[1] + .12, R[2]];
    turn([[0, 0], [.07, .02], [.11, .09], [.115, .14], [.115, 1.42], [.14, 1.44], [.13, 1.46]], g, p).renderOrder = 2;
    turn([[0, .02], [.06, .035], [.098, .1], [.1, .14], [.1, h], [0, h]], fluid[i % 3], p);
  });
  root.position.y = .08;
  return { root, set() {} };
}

function paper() { // trzy strony artykułu, na wierzchu pierwsza
  const root = new THREE.Group(), W = 1.62, H = 2.16;
  [[.34, -.05, -.2, -.17], [.17, -.02, -.1, -.085]].forEach(([x, y, z, r], i) => add(root, slab(W, H, .02), mat(i ? '#eef1ff' : SOFT, i ? LIT : {}), [x, y, z], [0, 0, r]));
  const top = new THREE.Group(); root.add(top); add(top, slab(W, H, .02), mat(WHITE, LIT));
  print(top, W - .03, H - .03, [0, 0, .0115], p => {
    p.fill('#ffffff', 0, 0, 100, 140); p.fill(BLUE, 8, 9, 22, 2.4); p.text('Wyniki badania', 8, 24, 10); p.lines(8, 30, 84, 3, '#7d8fff', 4.6);
    p.fill('#eef1ff', 8, 50, 84, 40); [12, 18, 25, 21, 31].forEach((h, i) => p.fill(i === 4 ? BLUE : SOFT, 17 + i * 14, 86 - h, 9, h)); p.fill(INK, 13, 86, 74, .7);
    p.lines(8, 97, 39, 8); p.lines(53, 97, 39, 8);
  });
  root.position.set(-.1, 1.4, 0);
  return { root, set() {} };
}

function podium() { // mównica z mikrofonem przed ekranem konferencji
  const root = new THREE.Group(), blue = mat(BLUE, { roughness: .4 }), dark = mat(INK, { roughness: .4 }), metal = mat(SOFT, { metalness: .4, roughness: .3 });
  add(root, slab(2.5, 1.5, .07, .05), dark, [0, 1.95, -.5]);
  print(root, 2.38, 1.38, [0, 1.95, -.463], (p, h) => {
    p.fill(BLUE, 0, 0, 100, h); p.fill(SOFT, 7, 38.5, 22, .9);
    p.text('ISSC', 7, 32, 24, WHITE, 800); p.text('International Student', 7, 46, 5, PALE, 600); p.text('Scientific Conference', 7, 52.4, 5, PALE, 600);
  });
  for (const s of [-1, 1]) { add(root, new THREE.CylinderGeometry(.03, .03, 1.1, 16), metal, [s * .95, .7, -.52]); add(root, slab(.09, .7, .05, .02), dark, [s * .95, .16, -.4], [Math.PI / 2, 0, 0]); }
  const L = new THREE.Group(); L.position.set(.62, .13, .45); root.add(L);
  add(L, slab(.86, .56, .08, .05), dark, [0, .04, 0], [Math.PI / 2, 0, 0]);
  const front = new THREE.Shape([[-.27, 0], [.27, 0], [.37, .98], [-.37, .98]].map(p => new THREE.Vector2(...p)));
  add(L, new THREE.ExtrudeGeometry(front, { depth: .3, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }), mat(WHITE, { roughness: .4, ...LIT }), [0, .08, -.15]);
  add(L, slab(.92, .6, .06, .04), blue, [0, 1.12, .02], [-Math.PI / 2 + .3, 0, 0]);
  print(L, .4, .2, [0, .68, .1635], p => { p.fill(BLUE, 0, 0, 100, 50); p.text('STN', 13, 38, 36, WHITE, 800); });
  const neck = new THREE.CatmullRomCurve3([[.12, 1.14, -.1], [.12, 1.38, -.12], [.06, 1.55, -.02], [0, 1.6, .1]].map(p => new THREE.Vector3(...p)));
  add(L, new THREE.TubeGeometry(neck, 24, .013, 8), dark);
  add(L, new THREE.CapsuleGeometry(.045, .09, 8, 20), metal, [-.02, 1.61, .15], [Math.PI / 2 - .2, 0, 0]);
  return { root, set() {} };
}

export function buildProps() {
  return { book: book(), lab: lab(), paper: paper(), podium: podium() };
}
