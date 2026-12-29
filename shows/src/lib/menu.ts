/* Filter menus (components/Menu.astro). Choosing something fires "change" on the menu's select. */

const menus = [...document.querySelectorAll<HTMLElement>('.menu')].map((el) => ({
  el, button: el.querySelector('button')!, select: el.querySelector('select')!, list: el.querySelector('ul')!,
  options: [...el.querySelectorAll<HTMLElement>('[role=option]')], at: 0,
}));
type Menu = (typeof menus)[number];

export function setMenu(name: string, value: string) {
  const m = menus.find((x) => x.el.dataset.menu === name);
  if (!m) return;
  m.select.value = value;
  m.options.forEach((o) => o.setAttribute('aria-selected', String(o.dataset.value === value)));
  m.el.querySelector('.now')!.textContent = m.options.find((o) => o.dataset.value === value)!.querySelector('span')!.textContent;
  m.el.classList.toggle('on', !!value);
}

// On touch screens the select does the work, so screen readers should only find that one
const touch = matchMedia('(hover: none), (pointer: coarse)');
const pick = () => menus.forEach((m) => { m.button.tabIndex = touch.matches ? -1 : 0; if (touch.matches) m.button.setAttribute('aria-hidden', 'true'); else m.button.removeAttribute('aria-hidden'); });
touch.addEventListener('change', pick);
pick();

const isOpen = (m: Menu) => !m.list.hidden;
function highlight(m: Menu, i: number) {
  m.at = Math.min(m.options.length - 1, Math.max(0, i));
  m.options.forEach((o, j) => o.classList.toggle('at', j === m.at));
  m.options[m.at].scrollIntoView({ block: 'nearest' });
  m.button.setAttribute('aria-activedescendant', m.options[m.at].id);
}
function open(m: Menu) {
  menus.forEach((x) => { if (x !== m) close(x); });
  m.list.hidden = false;
  m.button.setAttribute('aria-expanded', 'true');
  highlight(m, m.options.findIndex((o) => o.getAttribute('aria-selected') === 'true'));
}
function close(m: Menu) {
  m.list.hidden = true;
  m.button.setAttribute('aria-expanded', 'false');
  m.button.removeAttribute('aria-activedescendant');
}
function choose(m: Menu, i: number) {
  close(m);
  m.select.value = m.options[i].dataset.value!;
  m.select.dispatchEvent(new Event('change', { bubbles: true }));
}

for (const m of menus) {
  m.button.addEventListener('click', () => { if (isOpen(m)) close(m); else open(m); });
  m.button.addEventListener('blur', () => close(m));
  m.list.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus on the button
  m.options.forEach((o, i) => { o.addEventListener('mousemove', () => { if (m.at !== i) highlight(m, i); }); o.addEventListener('click', () => choose(m, i)); });
  m.button.addEventListener('keydown', (e) => {
    const move = { ArrowDown: m.at + 1, ArrowUp: m.at - 1, Home: 0, End: m.options.length - 1 }[e.key];
    if (move !== undefined) { e.preventDefault(); if (isOpen(m)) highlight(m, move); else open(m); }
    else if ((e.key === 'Enter' || e.key === ' ') && isOpen(m)) { e.preventDefault(); choose(m, m.at); }
    else if (e.key === 'Escape' && isOpen(m)) { e.preventDefault(); close(m); }
    else if (/^\p{L}$/u.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) { // a letter jumps to the next match
      if (!isOpen(m)) open(m);
      const n = m.options.length, hit = Array.from({ length: n }, (_, i) => (m.at + 1 + i) % n).find((i) => m.options[i].textContent!.trim().toLowerCase().startsWith(e.key.toLowerCase()));
      if (hit !== undefined) highlight(m, hit);
    }
  });
}
