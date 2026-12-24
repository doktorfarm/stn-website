import { FIELDS, CLUBS } from './clubs.js';
import { emblemSVG } from './logo.js';
import { startScene } from './scene.js';
import { HBB } from './genomeData.js';
import { linkEventor } from './eventor.js';

linkEventor();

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
    swap(filter); scene?.field(field);
  });
  chips.append(b);
});
// Wybrane koło trafia na etykietę preparatu w modelu 3D i do podpisu pod nim
function put(i) {
  if (i === chosen) return;
  chosen = i;
  [...list.children].forEach((li, n) => li.firstChild.classList.toggle('hot', n === i));
  label.textContent = 'Na szkiełku: ' + CLUBS[i].name; scene?.label(CLUBS[i].name); scene?.field(CLUBS[i].field);
}
function filter() {
  const q = fold(search.value.trim()); let n = 0;
  CLUBS.forEach((c, i) => {
    const ok = (field < 0 || c.field === field) && fold(c.name).includes(q);
    list.children[i].hidden = !ok; n += ok;
  });
  empty.hidden = n > 0;
}
// Przy zmianie dziedziny nazwy kół przejeżdżają na nowe miejsca (View Transitions)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function swap(change) {
  if (still || !document.startViewTransition) return change();
  [...list.children].forEach((li, i) => { li.style.viewTransitionName = 'kolo-' + i; });
  document.startViewTransition(change).finished.finally(() => [...list.children].forEach(li => { li.style.viewTransitionName = ''; }));
}
search.addEventListener('input', filter); filter();

// Nagłówki: każde słowo to osobny kawałek, który CSS rozciąga przy wjeździe w kadr
$$('h2').forEach(h => {
  const words = h.textContent.split(' '); h.textContent = '';
  words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i); s.textContent = w; h.append(s, i < words.length - 1 ? ' ' : ''); });
});

// Sekwencja HBB: kodony z aminokwasami, przewijana do siódmego kodonu
const seq = $('#sekwencja'), strip = document.createElement('div'), pinned = $('#gen');
const AMINO = { ATG: 'Met', GTG: 'Val', CAT: 'His', CTG: 'Leu', ACT: 'Thr', CCT: 'Pro', GAG: 'Glu', AAG: 'Lys', TCT: 'Ser', GCC: 'Ala', GTT: 'Val', TGG: 'Trp', GGC: 'Gly', AAC: 'Asn', GAT: 'Asp', GAA: 'Glu', GGT: 'Gly', AGG: 'Arg', CTC: 'Leu', GTC: 'Val', TAC: 'Tyr', ACC: 'Thr', CCC: 'Pro', CAG: 'Gln', TTC: 'Phe' };
strip.className = 'strip'; seq.append(strip);
HBB.match(/.../g).forEach((c, i) => {
  const e = document.createElement('div'); e.className = i === 6 ? 'codon mut' : 'codon';
  e.innerHTML = i === 6 ? '<b>G<i><span>A</span><span>T</span></i>G</b><small><span>Glu</span><span>Val</span></small>' : `<b>${c}</b><small>${AMINO[c]}</small>`;
  strip.append(e);
});

// Pasek nawigacji przejmuje kolor sekcji, nad którą stoi
const nav = $('header'), bands = $$('[data-band]'), steps = $$('[data-step]');
function chrome() {
  const at = bands.findLast(b => b.getBoundingClientRect().top <= 34) || bands[0];
  nav.dataset.on = at.dataset.band;
  const g = pinned.getBoundingClientRect(), p = still ? 1 : Math.min(1, Math.max(0, -g.top / (g.height - innerHeight)));
  pinned.style.setProperty('--p', Math.min(1, p / .72).toFixed(4)); pinned.classList.toggle('mutated', p > .8);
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
