/* The line map on the poster: follow a line, or choose a project stop to print its ticket. */
import { $, $$ } from './util';
import { choose } from './board';

export function initMap() {
  $$<SVGSVGElement>('.tmap').forEach((svg) => {
    let pinned: string | null = null;
    const lineEls = $$<SVGGElement>('.ln', svg);
    const stEls = $$<SVGGElement>('.st', svg);

    const show = (ids: string[] | null) => {
      if (!ids || !ids.length) {
        delete svg.dataset.focus;
        [...lineEls, ...stEls].forEach((el) => el.classList.remove('on'));
        return;
      }
      svg.dataset.focus = ids.join(' ');
      lineEls.forEach((el) => el.classList.toggle('on', ids.includes(el.dataset.line ?? '')));
      stEls.forEach((el) => el.classList.toggle('on', (el.dataset.lines ?? '').split(' ').some((l) => ids.includes(l))));
    };
    const rest = () => show(pinned ? [pinned] : null);

    // The focus ring hugs the line's label and bullet, or the stop and its name.
    const sizeRing = (g: SVGGElement) => {
      const ring = $<SVGRectElement>('.ring', g);
      if (ring.dataset.sized) return;
      const boxes = $$<SVGGraphicsElement>('text, .bul, .st-mark', g).map((el) => el.getBBox());
      if (!boxes.length || !boxes[0].width) return;
      const x0 = Math.min(...boxes.map((b) => b.x)) - 5;
      const y0 = Math.min(...boxes.map((b) => b.y)) - 4;
      const x1 = Math.max(...boxes.map((b) => b.x + b.width)) + 5;
      const y1 = Math.max(...boxes.map((b) => b.y + b.height)) + 4;
      ring.setAttribute('x', String(x0));
      ring.setAttribute('y', String(y0));
      ring.setAttribute('width', String(x1 - x0));
      ring.setAttribute('height', String(y1 - y0));
      ring.dataset.sized = '1';
    };

    const press = (el: Element, fn: () => void) => {
      el.addEventListener('click', fn);
      el.addEventListener('keydown', (e) => {
        const key = (e as KeyboardEvent).key;
        if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          fn();
        }
      });
    };

    lineEls.forEach((el) => {
      const id = el.dataset.line ?? '';
      el.addEventListener('pointerenter', () => show([id]));
      el.addEventListener('pointerleave', rest);
      el.addEventListener('focus', () => {
        sizeRing(el);
        show([id]);
      });
      el.addEventListener('blur', rest);
      press(el, () => {
        pinned = pinned === id ? null : id;
        lineEls.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.line === pinned)));
        show(pinned ? [pinned] : [id]);
      });
    });

    stEls.forEach((el) => {
      const ids = (el.dataset.lines ?? '').split(' ');
      el.addEventListener('pointerenter', () => show(ids));
      el.addEventListener('pointerleave', rest);
      if (el.classList.contains('st-static')) return;
      el.addEventListener('focus', () => {
        sizeRing(el);
        show(ids);
      });
      el.addEventListener('blur', rest);
      press(el, () => void choose(el.dataset.st ?? '', { from: 'map' }));
    });
  });
}
