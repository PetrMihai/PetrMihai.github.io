/* Portfolio Viewer: the real home page in a browser window. Scroll it natively, zoom into its key
   parts, or switch to the phone version (the default on narrow screens). */
import { $, $$ } from '../util';
import { isReduced } from '../motion';

const NARROW = window.matchMedia('(max-width: 639px)');
type View = 'desktop' | 'phone';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function initHome(root: HTMLElement) {
  const box = $('.pvw', root);
  const scroller = $('.pvw-scroll', root);
  const page = $('.pvw-page', root);
  const live = $('[data-live]', root);
  const hint = $('.pvw-hint', root);
  const viewBtns = $$<HTMLButtonElement>('[data-act="view"]', root);
  const zoomBtns = $$<HTMLButtonElement>('[data-act="zoom"]', root);
  const W = Number(box.dataset.w) || 1440;
  const H = Number(box.dataset.h) || 1352;
  /** 0 means "fit the window's width". */
  let scale = 0;
  let zoomId = 'page';
  let chosen: View | null = null;
  let lastWidth = 0;

  if (window.matchMedia('(pointer: coarse)').matches) hint.textContent = 'Swipe inside the window, or zoom into a part of the page.';

  // Where a zoom lands: big enough to fill the window with that part, never past the screenshot's own size.
  function target(id: string) {
    const vw = scroller.clientWidth;
    const vh = scroller.clientHeight;
    const fit = vw / W;
    const rect = zoomBtns.find((b) => b.dataset.zoom === id)?.dataset.rect?.split(' ').map(Number);
    if (!rect || rect.length !== 4) return { s: fit, x: 0, y: 0, fit: true };
    const [rx, ry, rw, rh] = rect;
    const s = clamp(Math.min(vw / rw, vh / rh), fit, 1);
    return {
      s,
      x: clamp((rx + rw / 2) * s - vw / 2, 0, W * s - vw),
      y: clamp((ry + rh / 2) * s - vh / 2, 0, H * s - vh),
      fit: false,
    };
  }

  function zoom(id: string, animate: boolean) {
    const img = page.querySelector('img');
    const s0 = scale || scroller.clientWidth / W;
    const x0 = scroller.scrollLeft;
    const y0 = scroller.scrollTop;
    const t = target(id);
    zoomId = id;
    scale = t.fit ? 0 : t.s;
    page.style.width = t.fit ? '' : `${W * t.s}px`;
    scroller.scrollTo({ left: t.x, top: t.y, behavior: 'instant' });
    zoomBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.zoom === id)));
    lastWidth = scroller.clientWidth;
    if (!animate || !img || isReduced()) return;
    // FLIP: start from how the page looked before, then settle into the new size and position.
    img.animate(
      [
        { transform: `translate(${scroller.scrollLeft - x0}px, ${scroller.scrollTop - y0}px) scale(${s0 / t.s})` },
        { transform: 'none' },
      ],
      { duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)' },
    );
  }

  function show(view: View, announce: boolean) {
    box.dataset.view = view;
    viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === view)));
    if (view === 'desktop') zoom(zoomId, false);
    if (!announce) return;
    live.textContent = view === 'phone' ? 'Showing the phone version, in dark mode.' : 'Showing the desktop version.';
    if (!isReduced()) $(view === 'phone' ? '.pvw-phone' : '.pvw-desk', root).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }

  show(NARROW.matches ? 'phone' : 'desktop', false);
  NARROW.addEventListener('change', () => {
    if (!chosen) show(NARROW.matches ? 'phone' : 'desktop', false);
  });

  viewBtns.forEach((b) =>
    b.addEventListener('click', () => {
      chosen = b.dataset.show === 'phone' ? 'phone' : 'desktop';
      show(chosen, true);
    }),
  );
  zoomBtns.forEach((b) =>
    b.addEventListener('click', () => {
      zoom(b.dataset.zoom ?? 'page', true);
      live.textContent = b.dataset.rect ? `Zoomed in on the ${(b.textContent ?? '').toLowerCase()}.` : 'Showing the whole page.';
    }),
  );

  // Keep the same zoom when the window changes width (rotation, resizing).
  new ResizeObserver(() => {
    if (box.dataset.view !== 'desktop' || !scroller.clientWidth || scroller.clientWidth === lastWidth) return;
    zoom(zoomId, false);
  }).observe(scroller);
}
