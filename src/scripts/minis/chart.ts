/* Portfolio Viewer: the chart draws itself once in view; scrub it with a pointer or the arrow keys. */
import { $ } from '../util';
import { isReduced } from '../motion';
import { PV, PV_DATA, pvX, pvY, pvReadout } from '../../lib/chart';

export function initChart(root: HTMLElement, ticket: HTMLElement) {
  const { W, L, R } = PV;
  const n = PV_DATA.length;
  const svg = $<SVGSVGElement>('.pv-plot svg', root);
  const revealRect = $<SVGRectElement>('[data-reveal]', svg);
  const endLabel = $<SVGGElement>('[data-end]', svg);
  const line = $<SVGLineElement>('[data-scrub]', svg);
  const dotV = $<SVGCircleElement>('[data-dot="v"]', svg);
  const dotP = $<SVGCircleElement>('[data-dot="p"]', svg);
  const out = { m: $('[data-r="m"]', root), v: $('[data-r="v"]', root), p: $('[data-r="p"]', root), r: $('[data-r="r"]', root) };
  const read = $('.pv-read', root);
  const hint = $('.pv-hint', root);
  let index = n - 1;
  if (window.matchMedia('(pointer: coarse)').matches) hint.textContent = 'Drag along the chart to read each month.';

  function setIndex(i: number) {
    index = Math.max(0, Math.min(n - 1, i));
    const [, , put, value] = PV_DATA[index];
    const r = pvReadout(index);
    const x = String(pvX(index));
    line.setAttribute('x1', x);
    line.setAttribute('x2', x);
    dotV.setAttribute('cx', x);
    dotV.setAttribute('cy', String(pvY(value)));
    dotP.setAttribute('cx', x);
    dotP.setAttribute('cy', String(pvY(put)));
    out.m.textContent = r.short;
    out.v.textContent = r.value;
    out.p.textContent = r.put;
    out.r.textContent = r.ret;
    // Text greens are a shade darker than the app's #1F8A5B so they keep 4.5:1 on white.
    read.style.setProperty('--pv-r', r.negative ? '#B23A26' : '#17724B');
    svg.setAttribute('aria-valuenow', String(index));
    svg.setAttribute('aria-valuetext', r.spoken);
  }

  let drawn = false;
  let raf = 0;
  function draw() {
    drawn = true;
    cancelAnimationFrame(raf);
    if (isReduced()) {
      revealRect.setAttribute('width', String(W));
      endLabel.setAttribute('opacity', '1');
      setIndex(n - 1);
      return;
    }
    endLabel.setAttribute('opacity', '0');
    const start = performance.now();
    const dur = 1700;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      const edge = L + e * (W - L - R);
      revealRect.setAttribute('width', String(edge + 6));
      setIndex(Math.max(0, Math.min(n - 1, Math.floor(((edge - L) / (W - L - R)) * (n - 1) + 0.02))));
      if (k < 1) raf = requestAnimationFrame(tick);
      else {
        revealRect.setAttribute('width', String(W));
        setIndex(n - 1);
        endLabel.setAttribute('opacity', '1');
      }
    };
    revealRect.setAttribute('width', String(L));
    raf = requestAnimationFrame(tick);
  }

  if (!isReduced()) {
    revealRect.setAttribute('width', String(L));
    endLabel.setAttribute('opacity', '0');
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !drawn && !ticket.hidden) {
          draw();
          io.disconnect();
        }
      });
    },
    { threshold: 0.45 },
  );
  io.observe(svg);
  $('[data-act="replay"]', root).addEventListener('click', draw);

  const fromPointer = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * W;
    setIndex(Math.round(((sx - L) / (W - L - R)) * (n - 1)));
  };
  svg.addEventListener('pointermove', (e) => {
    if (drawn || isReduced()) fromPointer(e);
  });
  svg.addEventListener('pointerdown', fromPointer);
  svg.addEventListener('keydown', (e) => {
    const keys: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };
    if (e.key in keys) {
      setIndex(index + keys[e.key]);
      e.preventDefault();
    } else if (e.key === 'Home') {
      setIndex(0);
      e.preventDefault();
    } else if (e.key === 'End') {
      setIndex(n - 1);
      e.preventDefault();
    }
  });
}
