import { FIELDS, CLUBS } from './clubs.js';
import { emblemSVG } from './logo.js';
import { startScene } from './scene.js';
import { HBB } from './genomeData.js';
import { linkEventor } from './eventor.js';

linkEventor();

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
$$('[data-emblem]').forEach(e => { e.innerHTML = emblemSVG; });

// Katalog kół: dziedziny rozwijają się pojedynczo, a szukanie otwiera wszystkie, w których coś jest
const list = $('#lista'), search = $('#szukaj'), label = $('#preparat'), result = $('#wynik');
let scene = null, open = 0, chosen = -1;
const fold = s => s.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '');
const kola = n => n === 1 ? '1 koło' : `${n} ${n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'koła' : 'kół'}`;
const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const clubs = CLUBS.map((c, i) => {
  const b = make('button', { type: 'button', textContent: c.name, id: 'kolo-' + i });
  for (const ev of ['pointerenter', 'focus', 'click']) b.addEventListener(ev, () => put(i));
  return make('li', {}, b);
});
const groups = FIELDS.map(([name], f) => {
  const count = make('span', { className: 'ile' });
  const head = make('button', { type: 'button', id: 'dziedzina-' + f }, make('span', { textContent: name }), count);
  const body = make('ul', { id: 'kola-' + f }, ...clubs.filter((_, i) => CLUBS[i].field === f));
  head.setAttribute('aria-controls', body.id);
  head.addEventListener('click', () => {
    if (search.value.trim()) return;
    open = open === f ? -1 : f; scene?.field(open);
    swap(() => { // naciśnięty nagłówek zostaje pod palcem, choć lista nad nim się zwija
      const top = head.getBoundingClientRect().top;
      filter(); scrollBy({ top: head.getBoundingClientRect().top - top, behavior: 'instant' });
    });
  });
  const box = make('div', { className: 'dziedzina' }, make('h3', {}, head), body);
  list.append(box);
  return { name, box, head, body, count };
});
// Wybrane koło trafia na etykietę preparatu w modelu 3D i do podpisu pod nim
function put(i) {
  if (i === chosen) return;
  chosen = i;
  clubs.forEach((li, n) => li.firstChild.classList.toggle('hot', n === i));
  label.textContent = 'Na szkiełku: ' + CLUBS[i].name; scene?.label(CLUBS[i].name); scene?.field(CLUBS[i].field);
}
function filter() {
  const q = fold(search.value.trim()); let all = 0;
  groups.forEach((g, f) => {
    const whole = fold(g.name).includes(q); let n = 0;
    CLUBS.forEach((c, i) => {
      if (c.field !== f) return;
      const ok = whole || fold(c.name).includes(q);
      clubs[i].hidden = !ok; n += ok;
    });
    const shown = q ? n > 0 : open === f;
    g.box.hidden = n === 0; g.body.hidden = !shown; g.head.setAttribute('aria-expanded', shown);
    g.head.toggleAttribute('data-stala', !!q); g.count.textContent = n; g.count.ariaLabel = kola(n); all += n;
  });
  result.textContent = all ? (q ? 'Pasuje: ' : 'W bazie: ') + kola(all)
    : 'Nie ma koła o takiej nazwie. Spróbuj krótszego słowa.';
}
// Przy zmianie dziedziny wszystko poniżej przejeżdża na nowe miejsce (View Transitions)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function swap(change) {
  if (still || !document.startViewTransition) return change();
  const moving = [...groups.map(g => g.head), ...clubs];
  moving.forEach((e, i) => { e.style.viewTransitionName = 'kolo-' + i; });
  document.startViewTransition(change).finished.finally(() => moving.forEach(e => { e.style.viewTransitionName = ''; }));
}
search.addEventListener('input', filter); filter();

// Menu na telefonie
const menu = $('#menu'), links = $('#linki');
function toggleMenu(on) {
  menu.setAttribute('aria-expanded', on); menu.ariaLabel = on ? 'Zamknij menu' : 'Menu';
  document.documentElement.classList.toggle('menu', on);
}
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
links.addEventListener('click', e => { if (e.target.closest('a')) toggleMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.documentElement.classList.contains('menu')) { toggleMenu(false); menu.focus(); } });
matchMedia('(min-width:800px)').addEventListener('change', () => toggleMenu(false));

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
// Zbliżenie jest przyklejone tylko wtedy, gdy cała jego treść mieści się w oknie
function roomy() {
  pinned.classList.add('flow');
  pinned.classList.toggle('flow', pinned.firstElementChild.offsetHeight > innerHeight);
}
function chrome() {
  const at = bands.findLast(b => b.getBoundingClientRect().top <= 34) || bands[0];
  nav.dataset.on = at.dataset.band;
  for (const a of links.children) a.toggleAttribute('aria-current', a.hash === '#' + at.id);
  const g = pinned.getBoundingClientRect(), flow = pinned.classList.contains('flow');
  const p = still ? 1 : flow ? .38 + .52 * (.95 - seq.getBoundingClientRect().top / innerHeight) / .6 : Math.min(1, Math.max(0, -g.top / (g.height - innerHeight)));
  pinned.style.setProperty('--p', Math.min(1, Math.max(0, (p - .38) / .42)).toFixed(4)); pinned.classList.toggle('mutated', p > .86);
  const line = innerHeight * (innerWidth < 800 ? .68 : .5);
  // Mikroskop stoi w oknie, a podpis szkiełka i kodony odjeżdżają z sekcją: gasną, zanim na niego wjadą
  const phone = innerWidth < 800;
  for (const [e, edge] of [[label, phone ? .46 : .98], [seq, phone || flow ? 0 : .94]]) {
    const r = e.closest('section').getBoundingClientRect(); // na telefonie podpis czeka, aż mikroskop znajdzie się nad nim
    e.classList.toggle('gone', r.bottom < innerHeight * edge || (phone && e === label && r.top > innerHeight * .06));
  }
  for (const s of steps) { const r = s.getBoundingClientRect(); s.classList.toggle('on', r.top <= line && r.bottom > line); }
}
addEventListener('scroll', chrome, { passive: true }); addEventListener('resize', () => { roomy(); chrome(); }); roomy(); chrome();
document.fonts.ready.then(() => { roomy(); chrome(); });

// Krój pisma musi być gotowy, zanim napisy trafią na tekstury modelu
await Promise.race([document.fonts.load('700 50px "Mona Sans"', 'STN ąęłż'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
try {
  scene = startScene({ canvas: $('#scena'), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches });
  document.documentElement.classList.add('gl');
} catch (e) { console.warn('Brak WebGL, zostaje płaskie godło.', e); }
