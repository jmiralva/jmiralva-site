/* The folding timeline.

   Every show is laid out at full size. The page keeps the length of that fully open
   list, so scrolling is ordinary scrolling. A reading line sits mid-screen: shows near
   it are open, shows further away shrink into a compact line per month.

   While folding, the list is pinned to the window and this script alone moves it.
   If the browser scrolled it too, each correction for folding would land a frame
   late and the page would visibly jump. */

import { setMenu } from './menu';

const QUIET = 5;   // years with fewer shows share one folded line instead of one per month
const FEW = 25;    // lists this short are simply shown open
const LINE = 25;   // height of a folded line
const FOLDED = 16; // text size in the folded timeline
const SMALLEST = .64; // a long name shrinks to this much of full size to stay on one line; longer still, it wraps
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Name { el: HTMLElement; dx: number; from: number; fy: number; oy: number; k: number }
interface Row { el: HTMLElement; names: Name[]; e: number; y: number; h: number; top: number; oy: number; line: number; o: number; f: number; own: number }
interface Month { el: HTMLElement; box: HTMLElement; key: string; rows: Row[]; top: number }

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const list = $('#list'), search = $<HTMLInputElement>('#q'), allButton = $('#all'), count = $('#count');
const nodes = [...list.querySelectorAll<HTMLElement>('.row')];
const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o');
const words = new Map(nodes.map((n) => [n, plain(n.dataset.words!)]));
const still = matchMedia('(prefers-reduced-motion: reduce)');

let city = '', kind = '', query = '', all = still.matches;
let months: Month[] = [], shown = nodes;
// The window's size. Not innerWidth/innerHeight: phones inflate those if anything is briefly too wide while loading
const page = document.documentElement;
let listTop = 0, length = 0, vh = page.clientHeight, vw = page.clientWidth;
const stage = document.createElement('div'), flow = document.createElement('div'), glow = document.createElement('div');
stage.id = 'stage'; flow.id = 'flow'; glow.id = 'glow';
stage.append(flow);
let headings: { el: HTMLElement; section: HTMLElement; height: number; stick: number }[] = [];

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const folding = () => shown.length > FEW;
const live = () => folding() && !all;

/* ---------- Building the list for the current filters ---------- */

function element(tag: string, className: string, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

function draw() {
  const terms = plain(query).split(/\s+/).filter(Boolean);
  shown = nodes.filter((n) => (!city || n.dataset.city === city) && (!kind || n.dataset.kind === kind) && terms.every((t) => words.get(n)!.includes(t)));
  const filtered = !!(city || kind || query), fold = folding();
  const years = [...new Set(shown.map((n) => n.dataset.date!.slice(0, 4)))];
  const parts: HTMLElement[] = [];

  for (const year of years) {
    const mine = shown.filter((n) => n.dataset.date!.startsWith(year)), quiet = fold && mine.length < QUIET;
    const section = element('section', quiet ? 'year quiet' : 'year'), heading = element('h2', ''), spine = element('div', 'spine');
    if (fold) {
      const b = element('button', '', year) as HTMLButtonElement;
      b.type = 'button'; b.dataset.year = year;
      heading.append(b);
    } else heading.textContent = year;

    const month = (key: string, rows: HTMLElement[]) => {
      const m = element('div', 'month has'), ul = element('ul', 'rows');
      ul.setAttribute('role', 'list');
      m.dataset.key = key;
      if (!quiet) { const tag = element('span', 'tag', MONTHS[+key.slice(5) - 1]); tag.setAttribute('aria-hidden', 'true'); m.append(tag); }
      ul.append(...rows); m.append(ul); spine.append(m);
    };
    if (quiet) month(year, mine);
    else for (let i = 12; i; i--) {
      const key = `${year}-${String(i).padStart(2, '0')}`, rows = mine.filter((n) => n.dataset.date!.startsWith(key));
      if (rows.length) month(key, rows);
    }
    section.append(heading, spine); parts.push(section);
    if (year === '2021' && !filtered) {
      const gap = element('section', 'year gap');
      const pause = element('div', 'spine');
      pause.append($<HTMLTemplateElement>('#masks').content.cloneNode(true));
      gap.append(element('div', ''), pause); parts.push(gap);
    }
  }
  flow.replaceChildren(...parts, glow);
  list.replaceChildren(stage);
  $('#none').hidden = shown.length > 0;
  const first = years.at(-1), last = years[0];
  count.textContent = !filtered ? count.dataset.all! : shown.length ? `${shown.length} ${shown.length === 1 ? 'show' : 'shows'}, ${first === last ? first : `${first} to ${last}`}` : 'No shows';
  document.querySelectorAll<HTMLElement>('[data-kind][aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));
  setMenu('kind', kind); setMenu('city', city);
  allButton.hidden = !fold;
  allButton.textContent = all ? 'Fold everything' : 'Open everything';
  measure();
}

/* ---------- Measuring: where each name sits open, and where it goes folded ---------- */

function measure() {
  list.style.cssText = flow.style.transform = '';
  list.classList.remove('live');
  list.querySelectorAll<HTMLElement>('.year > h2').forEach((h) => { h.style.transform = ''; });
  const found = [...list.querySelectorAll<HTMLElement>('.month.has')].map((el): Month => {
    const box = el.querySelector<HTMLElement>('.rows')!;
    box.style.height = '';
    const rows = [...box.children].map((r) => {
      const row = r as HTMLElement;
      row.style.transform = ''; row.classList.remove('folded');
      const names = [...row.querySelectorAll<HTMLElement>('.name')].map((n) => { n.style.transform = ''; return { el: n, dx: 0, from: 0, fy: 0, oy: 0, k: 1 }; });
      return { el: row, names, e: -1, y: 1, h: 0, top: 0, oy: 0, line: 0, o: 0, f: 0, own: LINE };
    });
    return { el, box, key: el.dataset.key!, rows, top: 0 };
  });

  // Each name keeps to one line: if it's too long for the column, its text shrinks to fit
  const nameEls = found.flatMap((m) => m.rows.flatMap((r) => r.names.map((n) => n.el)));
  nameEls.forEach((el) => { el.style.fontSize = ''; el.classList.remove('wraps'); });
  const fits = nameEls.map((el) => {
    const lead = el.parentElement!, style = getComputedStyle(lead), range = document.createRange();
    range.selectNodeContents(el.querySelector('.n')!);
    const comma = el.querySelector('.comma')?.getBoundingClientRect().width ?? 0;
    return (lead.clientWidth - parseFloat(style.paddingLeft)) / (range.getBoundingClientRect().width + comma + 2);
  });
  nameEls.forEach((el, i) => { if (fits[i] < SMALLEST) el.classList.add('wraps'); else if (fits[i] < 1) el.style.fontSize = `${fits[i]}em`; });

  // The line beside each date, level with the middle of its text
  const ticks = found.flatMap((m) => m.rows.map((r) => {
    const date = r.el.querySelector('.date')!.getBoundingClientRect(), middle = date.top + date.height / 2;
    return { r, m, inRow: middle - r.el.getBoundingClientRect().top, inMonth: middle - m.el.getBoundingClientRect().top };
  }));
  ticks.forEach((t) => {
    t.r.el.style.setProperty('--tick', `${t.inRow}px`);
    if (t.r === t.m.rows[0]) t.m.el.style.setProperty('--tick', `${t.inMonth}px`);
  });

  for (const m of found) {
    const box = m.box.getBoundingClientRect(), left = 42, room = box.width - left;
    let x = 0, y = 0, tall = LINE;
    const tops = m.rows.map((r, i) => i ? r.el.getBoundingClientRect().top - box.top : 0);
    m.rows.forEach((r, i) => {
      r.oy = tops[i];
      r.names.forEach((n, j) => {
        const text = n.el.querySelector<HTMLElement>('.n')!, icon = n.el.querySelector('.icon:not(.icon-music)');
        const at = n.el.getBoundingClientRect(), size = parseFloat(getComputedStyle(text).fontSize), range = document.createRange();
        range.selectNodeContents(text);
        n.k = FOLDED / size;
        const pad = icon ? (at.left - icon.getBoundingClientRect().left) * n.k : 0;
        const w = (Math.max(...[...range.getClientRects()].map((q) => q.right)) - at.left) * n.k, h = at.height * n.k;
        if (x && x + pad + w > room) { x = 0; y += tall; tall = LINE; }
        if (!j) r.line = y;
        if (h > LINE) tall = Math.max(tall, h + 8);
        r.own = Math.max(r.own, h + 10);
        n.from = y + (LINE - Math.min(h, FOLDED * 1.06)) / 2;
        n.oy = at.top - box.top - r.oy;
        n.dx = left + x + pad - (at.left - box.left);
        x += pad + w + 16;
      });
    });
    m.rows.forEach((r, i) => { // each row owns the space down to the next one
      const next = m.rows[i + 1];
      r.o = (next ? next.oy : box.height) - r.oy;
      r.f = (next ? next.line : y + tall) - r.line;
      r.names.forEach((n) => { n.fy = n.from - r.line; });
    });
  }

  const on = live();
  if (!on) for (const m of found) { m.rows.forEach((r) => setRow(r, 1)); stack(m); }
  months = found;
  const box = flow.getBoundingClientRect();
  listTop = box.top + scrollY; length = box.height;
  months.forEach((m) => { m.top = m.el.getBoundingClientRect().top - box.top; m.rows.forEach((r) => { r.top = m.top + r.oy; }); });
  headings = [...list.querySelectorAll<HTMLElement>('.year > h2')].map((el) => ({ el, section: el.parentElement!, height: el.getBoundingClientRect().height, stick: parseFloat(getComputedStyle(el).top) || 0 }));

  const spine = list.querySelector('.spine');
  if (spine) glow.style.left = `${spine.getBoundingClientRect().left - box.left - 3}px`;
  glow.classList.toggle('fade', on);
  list.classList.toggle('live', on);
  if (on) { list.style.height = `${length + vh * .25}px`; place(); }
  else { list.style.marginBottom = '80px'; glow.style.height = `${length}px`; glow.style.transform = ''; }
}

/* ---------- Moving with the scroll ---------- */

/* How open a row is, 0 to 1: names drop into rows first, then slide left and grow, then details appear */
function setRow(r: Row, e: number) {
  if (r.e === e) return false;
  r.e = e;
  const y = r.y = smooth(e / .65), x = smooth((e - .25) / .75), size = smooth((e - .3) / .7), details = smooth((e - .6) / .4);
  for (const n of r.names) n.el.style.transform = e === 1 ? '' : `translate(${n.dx * (1 - x)}px, ${(n.fy - n.oy) * (1 - y)}px) scale(${mix(n.k, 1, size)})`;
  r.el.style.setProperty('--in', String(details));
  r.el.classList.toggle('folded', details === 0);
  return true;
}

/* Names that share a folded line only join it once the next one has folded too, so they don't cross */
function stack(m: Month) {
  let y = 0;
  m.rows.forEach((r, i) => {
    const next = m.rows[i + 1];
    r.h = mix(r.f || (next ? r.own * next.y : 0), r.o, r.y);
    r.el.style.transform = Math.abs(y - r.oy) < .05 ? '' : `translateY(${y - r.oy}px)`;
    y += r.h;
  });
  m.box.style.height = `${y}px`;
  m.el.style.setProperty('--open', String(m.rows[0].e));
}

/* The reading line starts at the top of the list, moves to mid-screen, and drops near the end */
const lineAt = (s: number) => {
  const end = length + listTop - vh * .75;
  return mix(mix(Math.min(listTop, vh * .8), vh * .5, smooth(s / 700)), vh * .75, smooth((s - end + 1200) / 1200));
};

let keys = false; // someone is moving through the list by keyboard

function place() {
  if (!live()) return;
  // Past the end of the list the footer scrolls in as usual, and the timeline stays as it is
  const s = Math.min(Math.max(0, scrollY), listTop + length - vh * .75), past = Math.max(0, scrollY - s), at = Math.max(0, s + lineAt(s) - listTop);
  // The first shows stay open longer, so they get their moment before folding
  const near = vh * mix(.75, .1, smooth(s / 1400)), fall = Math.max(vh * .26, 210);
  // At the top of the page everything is folded; the open stretch then grows downward from the first show.
  // By keyboard it's open from the start, or the first links would be reached while invisible
  const fallBelow = Math.max(vh * .36, 290), nearBelow = mix(-fallBelow, vh * .12, keys ? 1 : smooth(s / 650));
  const most = clamp(1 + nearBelow / fallBelow);
  for (const m of months) {
    let changed = false;
    for (const r of m.rows) {
      const above = at > r.top + r.o, d = above ? at - r.top - r.o : Math.max(0, r.top - at);
      const e = Math.min(most, 1 - clamp((d - (above ? near : nearBelow)) / Math.max(above ? fall : fallBelow, (r.o - r.f) * 3.5))); // tall rows fold more gently, or they'd push others backwards
      changed = setRow(r, e < .002 ? 0 : e > .998 ? 1 : e) || changed;
    }
    if (changed) stack(m);
  }
  // Where a point in the open list sits now, given everything folded before it
  const now = (v: number) => {
    let sum = 0;
    for (const m of months) for (const r of m.rows) { if (r.top >= v) return v - sum; sum += (r.o - r.h) * Math.min(1, (v - r.top) / r.o); }
    return v - sum;
  };
  const shift = listTop - s + at - now(at); // where the top of the list belongs on screen
  flow.style.transform = `translateY(${shift - Math.max(0, listTop - s)}px)`;

  const a = now(Math.max(0, at - near - fall * .6)), b = now(Math.min(length, at + nearBelow + fallBelow * .6)), tall = Math.max(0, b - a);
  glow.style.transform = `translateY(${a}px)`;
  glow.style.height = `${tall}px`;
  glow.style.setProperty('--fade', `${Math.min(70, tall / 3)}px`);

  // Year headings stay put at the top until their year has gone past
  const tops = headings.map((h) => { const y = h.section.getBoundingClientRect(); return [y.top + past, y.height]; });
  headings.forEach((h, i) => { h.el.style.transform = `translateY(${Math.min(Math.max(0, h.stick - tops[i][0]), Math.max(0, tops[i][1] - h.height))}px)`; });
}

let queued = 0;
const queue = () => { queued ||= requestAnimationFrame(() => { queued = 0; place(); }); };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', () => { // ignore phone toolbars sliding in and out
  if (page.clientWidth === vw && Math.abs(page.clientHeight - vh) < 130) return;
  vw = page.clientWidth; vh = page.clientHeight; measure();
});

/* ---------- Controls ---------- */

/* Scroll so that a row near this point in the open list is at the reading line */
function goTo(point: number) {
  let s = point;
  for (let i = 0; i < 40; i++) s = (s + point + listTop - lineAt(s)) / 2;
  scrollTo({ top: Math.max(0, s), behavior: still.matches ? 'auto' : 'smooth' });
}
/* New filters start from the top of the list, keeping the search bar where it is */
const restart = () => {
  scrollTo(0, Math.min(scrollY, Math.max(0, listTop - $('.tools').offsetHeight - 18)));
  draw();
};
document.addEventListener('change', (event) => {
  const s = event.target as HTMLSelectElement, menu = s.closest<HTMLElement>('.menu')?.dataset.menu;
  if (menu === 'city') city = s.value; else if (menu === 'kind') kind = s.value; else return;
  restart();
});
// Once the drawings have scrolled away, the bar offers the kinds as a menu instead
const swap = () => $('.tools').classList.toggle('stuck', scrollY > listTop - $('.tools').offsetHeight - 40);
addEventListener('scroll', swap, { passive: true });

document.addEventListener('click', (event) => {
  const b = (event.target as HTMLElement).closest('button');
  if (!b) return;
  const { year } = b.dataset;
  if (year) {
    const section = b.closest<HTMLElement>('.year')!;
    if (live()) goTo(months.find((m) => m.key.startsWith(year))!.top + vh * .12);
    else scrollTo({ top: section.getBoundingClientRect().top + scrollY - 70, behavior: still.matches ? 'auto' : 'smooth' });
  } else if (b === allButton) { all = !all; restart(); }
  else if (b.dataset.kind) { kind = kind === b.dataset.kind ? '' : b.dataset.kind; restart(); }
});
search.addEventListener('input', () => { query = search.value.trim(); restart(); });
list.addEventListener('toggle', () => measure(), true); // "and 12 more" makes a row taller
list.addEventListener('focusin', (event) => { // keyboard: bring a folded show to the reading line
  const target = event.target as HTMLElement, el = target.closest('.row');
  keys = target.matches(':focus-visible');
  if (!live() || !el || !keys) return;
  place();
  for (const m of months) for (const r of m.rows) if (r.el === el && r.e < 1) goTo(r.top + r.o / 2);
});

list.addEventListener('focusout', (event) => { if (keys && !list.contains(event.relatedTarget as Node | null)) { keys = false; queue(); } });

/* ---------- Coming back from an artist, venue or festival page: same filters, same spot ---------- */

const store = (() => { try { return sessionStorage; } catch { return null; } })();
addEventListener('pagehide', () => store?.setItem('list', JSON.stringify({ city, kind, query, all, y: scrollY })));
const viaBrowser = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward';
const saved = viaBrowser || store?.getItem('return') ? JSON.parse(store?.getItem('list') ?? 'null') : null;
store?.removeItem('return');
let resume: number | null = null;
if (saved) {
  ({ city, kind, query, all } = saved);
  search.value = query;
  resume = saved.y;
  history.scrollRestoration = 'manual';
}

draw();
if (resume !== null) scrollTo(0, resume);
document.fonts.ready.then(() => {
  const settled = resume !== null && Math.abs(scrollY - resume) < 2; // unless they've already scrolled on
  measure();
  if (settled) scrollTo(0, resume!);
});
