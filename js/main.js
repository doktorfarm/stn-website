import { FIELDS, CLUBS } from './clubs.js';
import { emblemSVG } from './logo.js';
import { startScene } from './scene.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
$$('[data-emblem]').forEach(e => { e.innerHTML = emblemSVG; });

// Lista kół
const list = $('#lista'), chips = $('#dziedziny'), search = $('#szukaj'), label = $('#preparat'), empty = $('#brak');
let scene = null, field = -1, chosen = -1;
const fold = s => s.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '');
CLUBS.forEach((c, i) => {
  const li = document.createElement('li'), b = document.createElement('button');
  b.type = 'button'; b.textContent = c.name; b.id = 'kolo-' + i; li.append(b); list.append(li);
  for (const ev of ['pointerenter', 'focus', 'click']) b.addEventListener(ev, () => put(i));
});
['Wszystkie', ...FIELDS.map(f => f[0])].forEach((name, n) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = name; b.id = 'dziedzina-' + n; b.setAttribute('aria-pressed', n === 0);
  b.addEventListener('click', () => {
    field = n - 1; [...chips.children].forEach(x => x.setAttribute('aria-pressed', x === b));
    filter();
  });
  chips.append(b);
});
// Wybrane koło trafia na etykietę preparatu w modelu 3D i do podpisu pod nim
function put(i) {
  if (i === chosen) return;
  chosen = i;
  [...list.children].forEach((li, n) => li.firstChild.classList.toggle('hot', n === i));
  label.textContent = 'Na szkiełku: ' + CLUBS[i].name; scene?.label(CLUBS[i].name);
}
function filter() {
  const q = fold(search.value.trim()); let n = 0;
  CLUBS.forEach((c, i) => {
    const ok = (field < 0 || c.field === field) && fold(c.name).includes(q);
    list.children[i].hidden = !ok; n += ok;
  });
  empty.hidden = n > 0;
}
search.addEventListener('input', filter); filter();

// Pasek nawigacji przejmuje kolor sekcji, nad którą stoi
const nav = $('header'), bands = $$('[data-band]'), steps = $$('[data-step]');
function chrome() {
  const at = bands.findLast(b => b.getBoundingClientRect().top <= 34) || bands[0];
  nav.dataset.on = at.dataset.band;
  const line = innerHeight * (innerWidth < 800 ? .68 : .5);
  for (const s of steps) { const r = s.getBoundingClientRect(); s.classList.toggle('on', r.top <= line && r.bottom > line); }
}
addEventListener('scroll', chrome, { passive: true }); addEventListener('resize', chrome); chrome();

// Krój pisma musi być gotowy, zanim napisy trafią na tekstury modelu
await Promise.race([document.fonts.load('700 50px "Mona Sans"', 'STN ąęłż'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
try {
  scene = startScene({ canvas: $('#scena'), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches });
  document.documentElement.classList.add('gl');
} catch (e) { console.warn('Brak WebGL, zostaje płaskie godło.', e); }
