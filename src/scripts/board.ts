/* The board: its load flip, the clock and role line, and the tickets it prints. */
import { $, $$, announce, hhmm, sleep } from './util';
import { isReduced, onMotionChange } from './motion';
import { Seg, sound, TEMPO } from './flap';

const BOARDING = '#F5B83D';
const root = document.documentElement;

/* ---------- Hydrate the server-rendered board ---------- */

const segIn = (name: string, scope: ParentNode = document) => new Seg($(`[data-seg="${name}"]`, scope));

const name1 = segIn('name-1');
const nameGap = segIn('name-gap');
const name2 = segIn('name-2');
const roleEl = $('.b-role');
const ROLES: string[] = JSON.parse(roleEl.dataset.roles ?? '[]');
const roleSeg = segIn('role', roleEl);
const clockSeg = segIn('clock');

interface Row {
  id: string;
  btn: HTMLButtonElement;
  time: Seg;
  dest: Seg;
  via: Seg;
  status: Seg;
  lamp: HTMLElement;
  target: { time: string; dest: string; via: string; status: string; color: string };
}

const rows: Row[] = $$<HTMLButtonElement>('.dep').map((btn) => {
  const time = segIn('time', btn);
  const dest = segIn('dest', btn);
  const via = segIn('via', btn);
  const status = segIn('status', btn);
  return {
    id: btn.dataset.id ?? '',
    btn,
    time,
    dest,
    via,
    status,
    lamp: $('.lamp', btn),
    target: { time: time.initial, dest: dest.initial, via: via.initial, status: status.initial, color: status.color },
  };
});
const rowById = new Map(rows.map((r) => [r.id, r]));

/* ---------- Every status is real: the Daily Brain Brief is "on time" when today's edition is out ---------- */

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function refreshBrief() {
  const row = rows.find((r) => r.btn.dataset.latest);
  if (!row) return;
  const latest = new Date(row.btn.dataset.latest ?? '');
  if (Number.isNaN(latest.getTime())) return;
  const today = sameDay(latest, new Date());
  row.target.status = today ? 'ON TIME' : 'DAILY';
  const ticket = document.getElementById(`t-${row.id}`);
  if (!ticket) return;
  $('[data-status]', ticket).textContent = today ? 'On time' : 'Daily';
  const note = ticket.querySelector('[data-note]');
  const text = today ? row.btn.dataset.noteToday : row.btn.dataset.noteLater;
  if (note && text) note.textContent = text;
}

/* ---------- The one orchestrated load moment ---------- */

const allSegs = () => [name1, nameGap, name2, roleSeg, clockSeg, ...rows.flatMap((r) => [r.time, r.dest, r.via, r.status])];

function setBoardInstantly() {
  name1.set(name1.initial);
  nameGap.set('');
  name2.set(name2.initial);
  roleSeg.set(ROLES[0] ?? roleSeg.initial);
  clockSeg.set(hhmm(new Date()));
  rows.forEach((r) => {
    r.time.set(r.target.time);
    r.dest.set(r.target.dest);
    r.via.set(r.target.via);
    r.status.set(r.target.status, r.target.color);
  });
}

// Every cell runs through a few glyphs and lands, left to right and row by row.
function flipBoardIn() {
  const nameStep = 24;
  const jobs: Promise<unknown>[] = [
    name1.flip(name1.initial, { per: nameStep, steps: [2, 3], wake: true }),
    nameGap.flip('', { delay: name1.cells.length * nameStep, wake: true }),
    name2.flip(name2.initial, { delay: (name1.cells.length + 1) * nameStep, per: nameStep, steps: [2, 3], wake: true }),
    clockSeg.flip(hhmm(new Date()), { delay: 140, per: 30, steps: [2, 3] }),
    roleSeg.flip(ROLES[0] ?? roleSeg.initial, { delay: 200, per: 14, steps: [1, 2] }),
  ];
  rows.forEach((r, i) => {
    const d = 330 + i * 90;
    jobs.push(r.time.flip(r.target.time, { delay: d, per: 14 }));
    jobs.push(r.dest.flip(r.target.dest, { delay: d + 50, per: 12, wake: true }));
    jobs.push(r.via.flip(r.target.via, { delay: d + 230, per: 12, wake: true }));
    jobs.push(r.status.flip(r.target.status, { delay: d + 360, per: 12, color: r.target.color }));
  });
  return Promise.all(jobs);
}

/* ---------- Clock, role line and the pause control ---------- */

let paused = false;
let roleIndex = 0;
let roleTimer: number | undefined;

function tickClock() {
  const s = hhmm(new Date());
  if (s === clockSeg.text) return;
  if (isReduced() || paused) clockSeg.set(s);
  else clockSeg.flip(s, { per: 70, steps: [0, 0], dur: 80, jitter: 0 });
}

function startClock() {
  tickClock();
  const d = new Date();
  setTimeout(() => {
    tickClock();
    setInterval(tickClock, 60_000);
  }, (60 - d.getSeconds()) * 1000 - d.getMilliseconds() + 40);
}

function stopRole() {
  window.clearInterval(roleTimer);
  roleTimer = undefined;
}

function startRole() {
  stopRole();
  if (isReduced() || paused || ROLES.length < 2) return;
  roleTimer = window.setInterval(() => {
    if (document.hidden) return;
    roleIndex = (roleIndex + 1) % ROLES.length;
    roleSeg.flip(ROLES[roleIndex], { per: 26, steps: [1, 2] });
  }, 6000);
}

const pauseBtn = $<HTMLButtonElement>('#pause-board');
pauseBtn.addEventListener('click', () => {
  paused = !paused;
  $('span', pauseBtn).textContent = paused ? 'Resume board' : 'Pause board';
  $('use', pauseBtn).setAttribute('href', paused ? '#i-play' : '#i-pause');
  if (paused) stopRole();
  else startRole();
});

const soundBtn = $<HTMLButtonElement>('#flap-sound');
soundBtn.addEventListener('click', () => {
  sound.on = !sound.on;
  if (sound.on) {
    sound.init();
    void sound.ctx?.resume();
  }
  soundBtn.setAttribute('aria-pressed', String(sound.on));
  $('use', soundBtn).setAttribute('href', sound.on ? '#i-sound-on' : '#i-sound-off');
  if (sound.on && !isReduced()) roleSeg.flip(ROLES[roleIndex] ?? roleSeg.initial, { per: 20, steps: [1, 1] });
});

onMotionChange((reduced) => {
  if (reduced) stopRole();
  else startRole();
});

/* ---------- Tickets: choosing a departure prints one ---------- */

const bay = $('#bay');
const tickets = new Map($$('.ticket', bay).map((t) => [t.dataset.id ?? '', t]));
let current: string | null = null;
let openToken = 0;
const flashTimers = new Map<string, number>();

// The ticket feeds out of the slot on the board's bottom edge: it slides down from behind the
// board, and the bay clips whatever is still "inside" (see .bay in tickets.css).
const feed = (pct: number): Keyframe => ({ transform: `translateY(-${pct}%)` });
const PRINT: Keyframe[] = [feed(100), { ...feed(64), offset: 0.36 }, { ...feed(60), offset: 0.46 }, { ...feed(12), offset: 0.84 }, feed(0)];
const PRINT_MS = 1470;
const RETRACT_MS = 650;
/** A beat between taking one ticket back and printing the next. */
const SWAP_GAP_MS = 160;

// Pull a ticket back into the slot from wherever it is now (it may still be printing). It stays
// inside (fill: forwards) until choose() hides it.
async function retract(ticket: HTMLElement) {
  const now = getComputedStyle(ticket).transform;
  const y = now && now !== 'none' ? new DOMMatrixReadOnly(now).m42 : 0;
  const out = Math.min(1, Math.max(0, 1 + y / (ticket.offsetHeight || 1)));
  ticket.getAnimations().forEach((a) => a.cancel());
  await ticket
    .animate([{ transform: `translateY(${((out - 1) * 100).toFixed(2)}%)` }, feed(100)], {
      duration: RETRACT_MS * out,
      easing: 'cubic-bezier(.5,0,.75,.35)',
      fill: 'forwards',
    })
    .finished.catch(() => {});
}

type From = 'board' | 'map' | 'load' | 'deeplink';

function setCurrentRow(id: string) {
  rows.forEach((r) => {
    if (r.id === id) r.btn.setAttribute('aria-current', 'true');
    else r.btn.removeAttribute('aria-current');
  });
}

function boardingFlash(id: string) {
  const r = rowById.get(id);
  if (!r) return;
  window.clearTimeout(flashTimers.get(id));
  r.status.flip('NOW BOARDING', { color: BOARDING, per: 12, steps: [1, 2] });
  r.lamp.style.setProperty('--lamp-c', BOARDING);
  r.lamp.classList.remove('blink');
  void r.lamp.offsetWidth;
  if (!isReduced()) r.lamp.classList.add('blink');
  flashTimers.set(
    id,
    window.setTimeout(() => {
      r.status.flip(r.target.status, { color: r.target.color, per: 12, steps: [1, 2] });
      r.lamp.style.setProperty('--lamp-c', r.target.color);
      r.lamp.classList.remove('blink');
    }, 2300 * TEMPO),
  );
}

function bringIntoView(from: From) {
  const rect = bay.getBoundingClientRect();
  const vh = window.innerHeight;
  const behavior: ScrollBehavior = isReduced() ? 'auto' : 'smooth';
  if (from === 'map' || from === 'deeplink') {
    window.scrollTo({ top: window.scrollY + rect.top - Math.min(140, vh * 0.16), behavior });
  } else if (rect.top > vh * 0.74) {
    window.scrollTo({ top: window.scrollY + rect.top - vh * 0.42, behavior });
  }
}

type MiniInit = (root: HTMLElement, ticket: HTMLElement) => void;
const minis = new Map<string, MiniInit>();
export const registerMini = (name: string, init: MiniInit) => {
  minis.set(name, init);
};

function mountMini(ticket: HTMLElement) {
  const el = ticket.querySelector<HTMLElement>('[data-mini]');
  if (!el || el.dataset.ready) return;
  el.dataset.ready = '1';
  minis.get(el.dataset.mini ?? '')?.(el, ticket);
}

const titleOf = (ticket: HTMLElement) => $('.t-title', ticket).textContent?.trim() ?? '';

export async function choose(id: string, { from = 'board', instant = false }: { from?: From; instant?: boolean } = {}) {
  const ticket = tickets.get(id);
  if (!ticket) return;
  const token = ++openToken;
  setCurrentRow(id);
  if (from !== 'load' && location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`);
  if (from !== 'load') boardingFlash(id);

  if (current === id && !ticket.hidden) {
    bringIntoView(from);
    if (from === 'map') $('.t-title', ticket).focus({ preventScroll: true });
    return;
  }
  const previous = current ? tickets.get(current) : undefined;
  current = id;
  if (from !== 'load') announce(`Ticket printed: ${titleOf(ticket)}.`);

  if (previous && !previous.hidden && !instant && !isReduced()) {
    await retract(previous);
    if (token !== openToken) return;
    await sleep(SWAP_GAP_MS);
    if (token !== openToken) return;
  }
  tickets.forEach((t) => {
    t.getAnimations().forEach((a) => a.cancel());
    if (t !== ticket) t.hidden = true;
  });
  ticket.hidden = false;
  bay.classList.add('has-ticket');
  $$('.issued', ticket).forEach((el) => {
    el.textContent = `Printed ${hhmm(new Date())}`;
  });
  mountMini(ticket);
  if (from !== 'load') bringIntoView(from);
  if (!instant && !isReduced()) {
    await ticket.animate(PRINT, { duration: PRINT_MS, easing: 'cubic-bezier(.33,.6,.4,1)' }).finished.catch(() => {});
    if (token !== openToken) return;
  }
  if (from === 'map') $('.t-title', ticket).focus({ preventScroll: true });
}

rows.forEach((r) => r.btn.addEventListener('click', () => void choose(r.id, { from: 'board' })));

window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if (tickets.has(id) && id !== current) void choose(id, { from: 'map' });
});

/* ---------- Boot ---------- */

export async function boot() {
  refreshBrief();
  tickets.forEach((t) => {
    t.hidden = true;
  });
  bay.classList.add('is-ready');
  const hashId = location.hash.slice(1);
  const deep = tickets.has(hashId);
  const first = deep ? hashId : rows[0].id;
  const from: From = deep ? 'deeplink' : 'load';

  if (isReduced()) {
    setBoardInstantly();
    root.classList.remove('flip-pending');
    if (!current) await choose(first, { from, instant: true });
  } else {
    allSegs().forEach((s) => s.set(''));
    root.classList.remove('flip-pending');
    await Promise.race([document.fonts.ready, sleep(1600)]);
    await flipBoardIn();
    // A visitor may already have picked a departure during the flip.
    if (!current) await choose(first, { from });
  }
  startClock();
  startRole();
  root.dataset.board = 'ready';
}
